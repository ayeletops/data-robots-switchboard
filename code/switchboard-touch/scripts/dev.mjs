#!/usr/bin/env node
/** Dependency-free local runner. Node 24+ strips the backend's TypeScript. */
import http from 'node:http';
import {readFile, realpath, stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {registerHooks} from 'node:module';
import {spawn} from 'node:child_process';
import {createLocalNarrator} from './local-narrator.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = path.join(root, 'public');
const args = process.argv.slice(2);
const portArg = args.indexOf('--port');
const port = Number(portArg >= 0 ? args[portArg + 1] : process.env.PORT || 8810);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Use a valid --port.');

// Load local runtime values without printing them. Environment values win.
for (const name of ['.env.local', '.dev.vars']) {
  try {
    const data = await readFile(path.join(root, name), 'utf8');
    for (const line of data.split(/\r?\n/)) {
      const match = /^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
      if (!match || match[2].startsWith('#') || process.env[match[1]] !== undefined) continue;
      let value = match[2];
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1,-1);
      process.env[match[1]] = value;
    }
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    try { return nextResolve(specifier, context); }
    catch (error) {
      if ((specifier.startsWith('./') || specifier.startsWith('../')) && !path.extname(specifier)) {
        return nextResolve(specifier + '.ts', context);
      }
      throw error;
    }
  },
});

// This host's Node outbound sockets fail while Python's HTTPS transport works.
// Keep this compatibility transport local; deployment uses normal Worker fetch.
// Request headers/bodies travel through stdin, including any provider secret.
const PYTHON_HTTP = String.raw`
import base64, gzip, io, json, sys, urllib.error, urllib.request, zlib
data = json.load(sys.stdin)
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None
try:
    request = urllib.request.Request(data['url'], data=base64.b64decode(data['body']) if data.get('body') else None, headers=data.get('headers', {}), method=data.get('method', 'GET'))
    opener = urllib.request.build_opener(NoRedirect()) if data.get('redirect') == 'error' else urllib.request.build_opener()
    try:
        response = opener.open(request, timeout=35)
    except urllib.error.HTTPError as error:
        response = error
    body = response.read(3100001)
    if len(body) > 3100000:
        raise ValueError('Response exceeded limit')
    headers = dict(response.headers)
    encoding = response.headers.get('Content-Encoding', '').lower().strip()
    if encoding == 'gzip':
        with gzip.GzipFile(fileobj=io.BytesIO(body)) as archive:
            body = archive.read(3100001)
    elif encoding == 'deflate':
        body = zlib.decompressobj().decompress(body, 3100001)
    elif encoding not in ('', 'identity'):
        raise ValueError('Unsupported response encoding')
    if len(body) > 3100000:
        raise ValueError('Decoded response exceeded limit')
    headers = {k:v for k,v in headers.items() if k.lower() not in ('content-encoding','content-length','transfer-encoding')}
    print(json.dumps({'status': response.code, 'headers': headers, 'body': base64.b64encode(body).decode('ascii')}))
except Exception:
    print(json.dumps({'error': 'Network request failed'}))
    sys.exit(1)
`;

async function pythonFetch(input, init = {}) {
  const request = new Request(input, init);
  const url = new URL(request.url);
  if (url.protocol !== 'https:') throw new Error('The local compatibility transport accepts HTTPS only.');
  if (request.signal.aborted) throw new DOMException('Request aborted', 'AbortError');
  const body = request.body ? Buffer.from(await request.arrayBuffer()).toString('base64') : null;
  const payload = JSON.stringify({url: request.url, method: request.method, headers: Object.fromEntries(request.headers), redirect: request.redirect, body});
  return new Promise((resolve, reject) => {
    const child = spawn(process.env.SWITCHBOARD_PYTHON || 'python3', ['-c', PYTHON_HTTP], {stdio: ['pipe', 'pipe', 'pipe']});
    let output = '', bytes = 0, settled = false;
    const timeout = setTimeout(() => { child.kill(); done(new Error('HTTPS request timed out')); }, 40_000);
    const abort = () => {child.kill(); done(new DOMException('Request aborted', 'AbortError'));};
    const done = (error, response) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      request.signal.removeEventListener('abort', abort);
      if (error) reject(error); else resolve(response);
    };
    request.signal.addEventListener('abort', abort, {once:true});
    child.stdout.on('data', chunk => {
      bytes += chunk.length;
      if (bytes > 4_300_000) {child.kill(); done(new Error('HTTPS response exceeded size limit')); return;}
      output += chunk.toString();
    });
    // Never forward upstream diagnostic text, which may contain credentials.
    child.stderr.resume();
    child.on('error', () => done(new Error('Python HTTPS transport could not start.')));
    child.stdin.on('error', () => {});
    child.on('close', code => {
      if (settled) return;
      try {
        const result = JSON.parse(output);
        if (code !== 0 || result.error) throw new Error('HTTPS request failed');
        if (request.redirect === 'error' && result.status >= 300 && result.status < 400) throw new Error('Publisher redirected the request');
        const responseBody = [204,205,304].includes(result.status) ? null : Buffer.from(result.body, 'base64');
        const headers = new Headers(result.headers);
        // urllib returns bytes; do not let Fetch try to decode them twice.
        headers.delete('transfer-encoding');
        done(null, new Response(responseBody, {status:result.status, headers}));
      } catch { done(new Error('HTTPS request failed')); }
    });
    child.stdin.end(payload);
  });
}

if (process.env.SWITCHBOARD_HTTP_TRANSPORT !== 'native') globalThis.fetch = pythonFetch;

const feeds = await import('../app/api/feeds/route.ts');
const voice = await import('../app/api/voice/route.ts');
const health = await import('../app/api/health/route.ts');
const voicesAPI = await import('../app/api/voices/route.ts');
const routes = {'/api/voices':{GET:voicesAPI.GET}, '/api/feeds':{GET:feeds.GET}, '/api/voice':{POST:voice.POST}, '/api/health':{GET:health.GET}};
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.wav':'audio/wav','.mp3':'audio/mpeg','.ttf':'font/ttf'};

function json(res,status,value) {
  const body = JSON.stringify(value);
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(body),'Cache-Control':'no-store'});
  res.end(body);
}

const localNarrator=createLocalNarrator(path.resolve(root,'../../work/runtime-narration'));
const server = http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || `127.0.0.1:${port}`}`);
    if(url.pathname==='/api/local-health'&&req.method==='GET')return json(res,200,{localBridge:false,paired:false,voiceConfigured:await localNarrator.available(),narrator:'Mac Carmit / local preview'});
    if(url.pathname==='/api/local-voice'&&req.method==='POST'){
      const origin=req.headers.origin;if(origin&&origin!==url.origin)return json(res,403,{error:'Local origin required.'});
      let bytes=0;const chunks=[];for await(const chunk of req){bytes+=chunk.length;if(bytes>20000)return json(res,413,{error:'Narration request too large.'});chunks.push(chunk);}
      try{const {text}=JSON.parse(Buffer.concat(chunks).toString('utf8')),audio=await localNarrator.speak(text);res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':audio.length,'Cache-Control':'no-store'});res.end(audio);}catch(error){json(res,error.status||500,{error:error.message||'Local narration failed.'});}return;
    }
    const route = routes[url.pathname];
    if (route) {
      const method = req.method || 'GET';
      if (!route[method]) {res.setHeader('Allow',Object.keys(route).join(', ')); return json(res,405,{error:'Method not allowed'});}
      const chunks = []; let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 65_536) return json(res,413,{error:'Request body exceeds 64 KB'});
        chunks.push(chunk);
      }
      const request = new Request(url, {method, headers:req.headers, ...(['GET','HEAD'].includes(method) ? {} : {body:Buffer.concat(chunks)})});
      const response = await route[method](request);
      const body = Buffer.from(await response.arrayBuffer());
      res.writeHead(response.status,{...Object.fromEntries(response.headers),'Content-Length':body.length,'X-Content-Type-Options':'nosniff'});
      res.end(body);
      return;
    }
    if (url.pathname.startsWith('/api/')) return json(res,404,{error:'Local bridge endpoint unavailable on this port. Open the paired bridge on port 8766.'});
    if (!['GET','HEAD'].includes(req.method || 'GET')) return json(res,405,{error:'Method not allowed'});
    const decoded = decodeURIComponent(url.pathname);
    const candidate = path.resolve(publicRoot, '.' + (decoded === '/' ? '/index.html' : decoded));
    if (!candidate.startsWith(publicRoot + path.sep)) return json(res,403,{error:'Forbidden'});
    let actual;
    try {actual = await realpath(candidate);} catch {return json(res,404,{error:'Not found'});}
    if (!actual.startsWith(publicRoot + path.sep)) return json(res,403,{error:'Forbidden'});
    const info = await stat(actual);
    if (!info.isFile()) return json(res,404,{error:'Not found'});
    const body = await readFile(actual);
    res.writeHead(200,{'Content-Type':types[path.extname(actual)] || 'application/octet-stream','Content-Length':body.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    if (!res.headersSent) json(res,500,{error:'The local server could not handle this request.'});
    else res.end();
  }
});
server.requestTimeout = 50_000;
server.listen(port,'127.0.0.1',() => {
  console.log(`Switchboard local preview: http://127.0.0.1:${port}`);
  console.log(`HTTPS transport: ${process.env.SWITCHBOARD_HTTP_TRANSPORT === 'native' ? 'Node fetch' : 'Python urllib compatibility transport'}`);
  console.log('For the TV, start the paired Mac bridge on port 8766.');
});
for (const signal of ['SIGINT','SIGTERM']) process.on(signal,() => server.close(() => process.exit(0)));

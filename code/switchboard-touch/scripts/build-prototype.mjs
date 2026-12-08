import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import path from 'node:path';
import {OUTLETS} from '../lib/news-feeds.ts';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(path.join(root,p),'utf8');
const strip=p=>stripTypeScriptTypes(read(p),{mode:'strip'}).replace(/[\t ]+$/gm,'');
writeFileSync(path.join(root,'public/outlets.js'),'export const OUTLETS='+JSON.stringify(OUTLETS,null,2)+';\n');
const engine=strip('lib/switchboard.ts');
writeFileSync(path.join(root,'public/engine.js'),engine);
writeFileSync(path.join(root,'public/classification.js'),strip('lib/news-feeds.ts'));
const namespace=(source,exports)=>`(()=>{\n${source.replace(/^export\s+(?=(?:async\s+)?(?:function|const|let|class))/gm,'')}\nreturn {${exports}};\n})()`;
const News=namespace(strip('lib/news-feeds.ts'),'FEEDS,OUTLETS,loadFeeds');
const Voice=namespace(strip('app/api/voice/route.ts'),'voiceHealth,handleVoice,handleVoices');
const assets={};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.wav':'audio/wav','.mp3':'audio/mpeg','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.ttf':'font/ttf'};
function collectAssets(folder,prefix=''){
 for(const entry of readdirSync(folder,{withFileTypes:true})){
  if(entry.name.startsWith('.'))continue;
  const name=path.join(folder,entry.name),url=prefix+'/'+entry.name;
  if(entry.isDirectory()){collectAssets(name,url);continue;}
  if(!entry.isFile())continue;const extension=path.extname(entry.name),type=types[extension];if(!type)continue;
  const binary=!['.html','.js','.mjs','.css','.json','.svg'].includes(extension);
  assets[url]={body:readFileSync(name).toString(binary?'base64':'utf8'),type,...(binary?{binary:true}:{})};
 }
}
collectAssets(path.join(root,'public'));
const worker=`// Built from project sources by scripts/build-prototype.mjs.\nconst News=${News};\nconst Voice=${Voice};\nconst assets=${JSON.stringify(assets)};\nexport default {async fetch(request,env){\nconst url=new URL(request.url);\nif(url.pathname==='/api/local-health')return Response.json({localBridge:false,paired:false,voiceConfigured:false,runtime:'hosted',narration:'browser-or-cloud'});
if(url.pathname==='/api/health'&&request.method==='GET')return Response.json({voice:Voice.voiceHealth(env),feeds:News.FEEDS.map(({id,name})=>({id,name})),outlets:News.OUTLETS},{headers:{'Cache-Control':'no-store'}});\nif(url.pathname==='/api/voices'&&request.method==='GET')return Voice.handleVoices(request,env);\nif(url.pathname==='/api/voice'&&request.method==='POST')return Voice.handleVoice(request,env);\nif(url.pathname==='/api/feeds'&&request.method==='GET'){const requested=url.searchParams.get('sources');const ids=requested===null?News.FEEDS.map(f=>f.id):requested.split(',').map(id=>id.trim()).filter(Boolean);if(!ids.length||ids.some(id=>!News.OUTLETS.some(f=>f.id===id)))return Response.json({error:'Unknown feed source'},{status:400});try{const result=await News.loadFeeds([...new Set(ids)]);return Response.json(result,{status:result.sources.some(source=>source.ok)?200:502,headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'Feed service unavailable'},{status:502});}}\nconst asset=assets[url.pathname==='/'?'/index.html':url.pathname];if(!asset||request.method!=='GET')return new Response('Not found',{status:404});\nreturn new Response(asset.binary?Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)):asset.body,{headers:{'Content-Type':asset.type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}});\n}};\n`;
mkdirSync(path.join(root,'dist/server'),{recursive:true});mkdirSync(path.join(root,'dist/.openai'),{recursive:true});
writeFileSync(path.join(root,'dist/server/index.js'),worker);
if(existsSync(path.join(root,'.openai/hosting.json')))writeFileSync(path.join(root,'dist/.openai/hosting.json'),read('.openai/hosting.json')); 
console.log(JSON.stringify({built:true,engine:true,assets:Object.keys(assets),workerBytes:Buffer.byteLength(worker)}));

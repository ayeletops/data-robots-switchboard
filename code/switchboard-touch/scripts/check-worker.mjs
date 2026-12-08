import assert from 'node:assert/strict';
import {pathToFileURL,fileURLToPath} from 'node:url';
import path from 'node:path';
if(!process.argv.includes('--no-build'))await import('./build-prototype.mjs');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {default:worker}=await import(pathToFileURL(path.join(root,'dist/server/index.js')).href);
const get=url=>worker.fetch(new Request(new URL(url,'https://switchboard.test')),{});
const html=await get('/');assert.equal(html.status,200);const source=await html.text();assert.match(source,/News Switchboard/);
const pending=[...source.matchAll(/(?:src|href)="([^"#]+\.(?:js|css)(?:\?[^" ]*)?)"/g)].map(m=>m[1]),seen=new Set();
while(pending.length){const url=new URL(pending.shift(),'https://switchboard.test');if(seen.has(url.pathname))continue;seen.add(url.pathname);const response=await get(url.pathname);assert.equal(response.status,200,`Missing hosted asset: ${url.pathname}`);const body=await response.text();if(url.pathname.endsWith('.js'))for(const match of body.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)){if(match[1].startsWith('.'))pending.push(new URL(match[1],url).pathname);}}
const {INSTRUMENT_SAMPLES}=await import(pathToFileURL(path.join(root,'public/instrument-samples.js')).href);
for(const sample of INSTRUMENT_SAMPLES){const response=await get(sample.url);assert.equal(response.status,200,sample.url);assert.equal(new TextDecoder().decode((await response.arrayBuffer()).slice(0,4)),'RIFF');}
const health=await (await get('/api/health')).json();assert.equal(health.outlets.length,26);const local=await(await get('/api/local-health')).json();assert.equal(local.voiceConfigured,false);assert.equal((await get('/api/feeds?sources=invalid-source')).status,400);
console.log(JSON.stringify({hostedModulesAndStyles:seen.size,instrumentSamples:INSTRUMENT_SAMPLES.length,outlets:health.outlets.length,hostedApi:true}));

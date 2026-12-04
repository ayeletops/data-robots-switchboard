import test from 'node:test';
import assert from 'node:assert/strict';
import {getNarratorVoices,handleVoices,handleVoice} from '../app/api/voice/route.ts';
import {NARRATOR_AUDITION_TEXT} from '../public/narrator-panel.js';

const voiceRequest=voiceId=>new Request('https://switchboard.test/api/voice',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text:'בדיקת קריין נבחר',voiceId})});
test('an unconnected account returns no invented voices and makes no provider request',async()=>{
  const original=globalThis.fetch;globalThis.fetch=async()=>{throw new Error('must not fetch');};
  try{const catalogue=await getNarratorVoices({});assert.equal(catalogue.configured,false);assert.deepEqual(catalogue.voices,[]);assert.equal((await handleVoices(new Request('https://switchboard.test/api/voices'),{})).status,200);}finally{globalThis.fetch=original;}
});
test('account catalogue preserves supplied language metadata and leaves missing metadata unknown',async()=>{
  const original=globalThis.fetch;globalThis.fetch=async()=>Response.json({voices:[{voice_id:'actual-hebrew',name:'Account voice',labels:{language:'he',gender:'female'},verified_languages:[{language:'he'}],preview_url:'https://example.org/preview.mp3'},{voice_id:'actual-unknown',name:'Unknown language',preview_url:'javascript:alert(1)'}],has_more:false});
  try{const catalogue=await getNarratorVoices({ELEVENLABS_API_KEY:'test-catalogue-metadata'});assert.equal(catalogue.voices.length,2);const known=catalogue.voices.find(v=>v.id==='actual-hebrew'),unknown=catalogue.voices.find(v=>v.id==='actual-unknown');assert.equal(known.language,'he');assert.deepEqual(known.verifiedLanguages,['he']);assert.equal(unknown.language,null);assert.deepEqual(unknown.languages,[]);assert.equal(unknown.previewUrl,null);}finally{globalThis.fetch=original;}
});
test('catalogue follows provider pagination and uses its server-side account key',async()=>{
  const original=globalThis.fetch;let calls=0;
  globalThis.fetch=async(url,options)=>{calls++;assert.equal(options.headers['xi-api-key'],'test-catalogue-pages');const parsed=new URL(url);return Response.json(parsed.searchParams.get('next_page_token')?{voices:[{voice_id:'second',name:'Second'}],has_more:false}:{voices:[{voice_id:'first',name:'First'}],has_more:true,next_page_token:'next-page'});};
  try{const catalogue=await getNarratorVoices({ELEVENLABS_API_KEY:'test-catalogue-pages'});assert.equal(calls,2);assert.deepEqual(catalogue.voices.map(v=>v.id),['first','second']);assert.equal(catalogue.truncated,false);}finally{globalThis.fetch=original;}
});
test('selected narrator must belong to actual connected account before speech is requested',async()=>{
  const original=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;return Response.json({voices:[{voice_id:'allowed',name:'Allowed account voice'}],has_more:false});};
  try{const response=await handleVoice(voiceRequest('unavailable'),{ELEVENLABS_API_KEY:'test-selected-rejection'});assert.equal(response.status,400);assert.equal(calls,1);}finally{globalThis.fetch=original;}
});
test('valid chosen narrator can synthesize without a fixed default voice environment value',async()=>{
  const original=globalThis.fetch;let synthesized=false;
  globalThis.fetch=async(url)=>{if(String(url).includes('/v2/voices'))return Response.json({voices:[{voice_id:'selected-real',name:'Selected account voice'}],has_more:false});assert.match(String(url),/text-to-speech\/selected-real\?/);synthesized=true;return new Response(new Uint8Array([73,68,51,4,5]),{headers:{'content-type':'audio/mpeg'}});};
  try{const response=await handleVoice(voiceRequest('selected-real'),{ELEVENLABS_API_KEY:'test-selected-success'});assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'audio/mpeg');assert.equal(synthesized,true);}finally{globalThis.fetch=original;}
});
test('catalogue errors do not expose provider details or account credentials',async()=>{
  const original=globalThis.fetch;globalThis.fetch=async()=>new Response('private-provider-detail',{status:401});
  try{const response=await handleVoices(new Request('https://switchboard.test/api/voices'),{ELEVENLABS_API_KEY:'test-hidden-catalogue-key'});assert.equal(response.status,502);const value=await response.text();assert.doesNotMatch(value,/private-provider-detail|test-hidden-catalogue-key/);assert.match(value,/voice-read permission/);}finally{globalThis.fetch=original;}
});
test('every narrator audition receives a single fixed Hebrew test with names acronyms and numbers',()=>{assert.match(NARRATOR_AUDITION_TEXT,/יעל/);assert.match(NARRATOR_AUDITION_TEXT,/צה״ל/);assert.match(NARRATOR_AUDITION_TEXT,/עשרים ושש/);});

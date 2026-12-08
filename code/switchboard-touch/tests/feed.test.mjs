import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFeed,plainText,classifyCategory,FEEDS,OUTLETS,getFeeds,MAX_FEED_BYTES} from '../lib/news-feeds.ts';
import {OUTLETS as CLIENT_OUTLETS} from '../public/outlets.js';
import {handleVoice,voiceHealth} from '../app/api/voice/route.ts';

const source = {id:'test',name:'מבחן',url:'https://example.org/rss'};
test('RSS retains Hebrew title/body, decodes entities, removes publisher markup and normalizes date', () => {
  const items = parseFeed(`<?xml version="1.0"?><rss><channel><item><title><![CDATA[הריבית &amp; השקל]]></title><description>&lt;p&gt;דיווח &quot;מלא&quot; &#x5E9;&#1500;&#1493;&#1501;&lt;/p&gt;</description><guid>abc</guid><link>https://example.org/article?a=1&amp;b=2</link><pubDate>Fri, 04 Dec 2026 12:00:00 +0200</pubDate></item></channel></rss>`,source);
  assert.equal(items.length,1); assert.equal(items[0].title,'הריבית & השקל'); assert.equal(items[0].body,'דיווח "מלא" שלום'); assert.equal(items[0].text,items[0].title); assert.equal(items[0].url,'https://example.org/article?a=1&b=2'); assert.equal(items[0].publishedAt,'2026-12-04T10:00:00.000Z'); assert.equal(items[0].inputKind,'rss'); assert.equal(items[0].category,'finance');
});
test('stable guid deduplicates repeated items and retains stable ID across revisions', () => {
  const make = title => `<rss><channel><item><guid>same</guid><title>${title}</title></item></channel></rss>`;
  assert.equal(parseFeed(make('first'),source)[0].id, parseFeed(make('revised'),source)[0].id);
  const two='<rss><channel><item><guid>x</guid><title>first</title></item><item><guid>x</guid><title>revised</title></item></channel></rss>';
  assert.equal(parseFeed(two,source).length,1); assert.equal(parseFeed(two,source)[0].title,'revised');
});
test('Atom alternate URL and publication time work with namespaced elements', () => {
  const items=parseFeed(`<feed xmlns="http://www.w3.org/2005/Atom"><entry><id>tag:1</id><title>מחקר חדש</title><summary type="html">&lt;b&gt;פרטים&lt;/b&gt;</summary><link rel="self" href="https://example.org/api/1"/><link rel="alternate" href="/story"/><published>2026-12-04T10:00:00Z</published><category term="מדע"/></entry></feed>`,source);
  assert.equal(items[0].url,'https://example.org/story'); assert.equal(items[0].category,'science-tech'); assert.equal(items[0].categoryMethod,'publisher'); assert.equal(items[0].body,'פרטים');
});
test('rejects DTD/entity expansion, invalid XML, HTML and oversized feeds', () => {
  for(const xml of ['<!DOCTYPE rss [<!ENTITY a "x">]><rss/>','<html><body>blocked</body></html>','<rss><channel></rss>','<rss><channel><item><title>bad</item></title></channel></rss>','x'.repeat(MAX_FEED_BYTES+1)]) assert.throws(()=>parseFeed(xml,source));
});
test('unsafe article URLs are omitted, missing dates remain null, fallback text still works', () => {
  const result=parseFeed('<rss><channel><item><description><![CDATA[<b>תוכן בלבד</b>]]></description><link>javascript:alert(1)</link><pubDate>invalid</pubDate></item></channel></rss>',source)[0];
  assert.equal(result.url,null);assert.equal(result.publishedAt,null);assert.equal(result.text,'תוכן בלבד');assert.equal(result.category,'unclassified');
});
test('classification is transparent and publisher source categories can override keyword guesses',()=>{
  assert.deepEqual(classifyCategory('הכנסת דנה בתקציב',['ספורט']),{category:'sport',categoryMethod:'publisher'});
  assert.deepEqual(classifyCategory('כותרת עמומה'),{category:'unclassified',categoryMethod:'unclassified'});
  assert.deepEqual(classifyCategory('מחקר',[],undefined),{category:'science-tech',categoryMethod:'keyword-baseline'});
  assert.equal(classifyCategory('מחקר',[], 'science-tech').categoryMethod,'publisher');
});
test('plain text never returns script or styling markup',()=>{assert.equal(plainText('&lt;script&gt;alert(1)&lt;/script&gt;<style>bad</style><p>שלום</p>'),'שלום');});
test('missing article links do not collapse unrelated undated entries to the feed URL',()=>{const rows=parseFeed('<rss><channel><item><title>first</title></item><item><title>second</title></item></channel></rss>',source);assert.equal(rows.length,2);assert.equal(rows[0].url,null);});
test('nested Atom XHTML preserves text order',()=>{const rows=parseFeed('<feed><entry><id>a</id><title>one <b>two</b> three</title></entry></feed>',source);assert.equal(rows[0].title,'one two three');});
test('registry contains the 26 requested brands, with unsupported RSS explicitly disconnected',()=>{
  assert.equal(OUTLETS.length,26);assert.equal(new Set(OUTLETS.map(s=>s.id)).size,26);
  assert.deepEqual(CLIENT_OUTLETS,OUTLETS);
  assert.equal(FEEDS.length,26);assert.equal(FEEDS.find(s=>s.id==='n12').format,'publisher-page');assert.ok(FEEDS.some(s=>s.id==='mako'));
  assert.ok(FEEDS.every(s=>s.url.startsWith('https://')));
  assert.equal(OUTLETS.find(s=>s.id==='haaretz').rssStatus,'blocked');assert.equal(OUTLETS.find(s=>s.id==='channel13').rssStatus,'unverified');
  assert.ok(OUTLETS.every(s=>s.pushStatus==='collector-test-required'));assert.equal(OUTLETS.some(s=>/hayadan|rehearsal|simulated/.test(s.id)),false);
});
test('unavailable indexed inputs return clear per-source errors without fabricated items',async()=>{
  const original=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;return new Response('',{status:403});};
  try{const data=await getFeeds(['haaretz','themarker']);assert.equal(calls,2);assert.equal(data.items.length,0);assert.equal(data.sources.length,2);assert.ok(data.sources.every(s=>!s.ok&&!s.rssAvailable&&s.error.includes('HTTP 403')));}finally{globalThis.fetch=original;}
});
test('one unavailable outlet does not prevent verified outlets delivering real parsed entries',async()=>{
  const original=globalThis.fetch;let calls=0;globalThis.fetch=async url=>{calls++;if(String(url).includes('news.google.com'))return new Response('',{status:403});assert.match(String(url),/ynet\.co\.il/);return new Response('<rss><channel><item><guid>live-test</guid><title>דיווח מהמקור</title></item></channel></rss>');};
  try{const data=await getFeeds(['ynet','haaretz']);assert.equal(calls,2);assert.equal(data.items.length,1);assert.equal(data.items[0].source,'ynet');assert.equal(data.items[0].inputKind,'rss');assert.equal(data.sources.find(s=>s.id==='ynet').ok,true);assert.equal(data.sources.find(s=>s.id==='haaretz').ok,false);}finally{globalThis.fetch=original;}
});

const voiceRequest = (text, headers={}) => new Request('https://switchboard.test/api/voice',{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify({text})});
test('voice configuration is explicit and request validation does not call the provider',async()=>{
  assert.equal(voiceHealth({}).configured,false);
  assert.equal((await handleVoice(voiceRequest('שלום'),{})).status,503);
  assert.equal((await handleVoice(voiceRequest(''),{})).status,400);
  assert.equal((await handleVoice(voiceRequest('א'.repeat(1601)),{})).status,400);
  assert.equal((await handleVoice(voiceRequest('שלום',{origin:'https://other.test'}),{})).status,403);
  assert.equal((await handleVoice(new Request('https://switchboard.test/api/voice',{method:'POST',body:'hello'}),{})).status,415);
});
test('voice endpoint sends Hebrew configuration, deduplicates generation and returns audio only on success',async()=>{
  const original=globalThis.fetch;let calls=0;
  globalThis.fetch=async (url, options)=>{
    calls++;assert.match(url,/https:\/\/api\.elevenlabs\.io\/v1\/text-to-speech\/test-voice/);
    const body=JSON.parse(options.body);assert.equal(body.model_id,'eleven_v3');assert.equal(body.language_code,'he');
    return new Response(new Uint8Array([73,68,51,1,2,3]),{headers:{'content-type':'audio/mpeg'}});
  };
  try {
    const env={ELEVENLABS_API_KEY:'test-only-not-a-real-key',ELEVENLABS_VOICE_ID:'test-voice'};
    const replies=await Promise.all([handleVoice(voiceRequest('בדיקת שמע ייחודית'),env),handleVoice(voiceRequest('בדיקת שמע ייחודית'),env)]);
    assert.equal(calls,1);assert.ok(replies.every(r=>r.status===200));
    assert.equal(replies[0].headers.get('content-type'),'audio/mpeg');assert.equal((await replies[0].arrayBuffer()).byteLength,6);
    await handleVoice(voiceRequest('בדיקת שמע ייחודית'),env);assert.equal(calls,1);
  }finally{globalThis.fetch=original;}
});
test('voice provider errors are sanitized and never return provider response or credentials',async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async()=>new Response('sensitive provider detail',{status:401});
  try {
    const response=await handleVoice(voiceRequest('בדיקת כישלון ייחודית'),{ELEVENLABS_API_KEY:'test-secret',ELEVENLABS_VOICE_ID:'test-voice'});
    assert.equal(response.status,502);const body=await response.text();assert.doesNotMatch(body,/sensitive|test-secret/);assert.match(body,/rejected/);
  }finally{globalThis.fetch=original;}
});

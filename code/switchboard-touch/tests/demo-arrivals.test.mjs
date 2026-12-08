import test from 'node:test';
import assert from 'node:assert/strict';
import {DemoArrivalClock} from '../public/demo-arrivals.js';
import {DemoStream,headlineKey} from '../public/demo-stream.js';

function seeded(seed = 123456) {
  return () => {seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296;};
}
const feed = (id, source, title) => ({id, sourceId:id, source, sourceName:source, title,
  primaryCategory:'health', publishedAt:'2026-12-08T08:00:00Z', inputKind:'rss', url:`https://example.org/${id}`});

test('Demo has irregular individual arrivals, 4–10-item bursts and 8–20-second quiet patches', () => {
  const clock = new DemoArrivalClock({}, {now:0, random:seeded()});
  const gaps = [], bursts = new Map(); let quiet = 0, ordinary = 0, previous = 0;
  for (let n = 0; n < 600; n++) {
    const time = clock.dueAt, event = clock.take(time);
    gaps.push(time - previous); previous = time;
    if (event.kind === 'cluster') bursts.set(event.id, [...(bursts.get(event.id)||[]), event]);
    if (clock.phase === 'quiet') {quiet++; assert.ok(clock.dueAt - time >= 8000 && clock.dueAt - time <= 20000);}
    if (clock.phase === 'ordinary') {ordinary++; assert.ok(clock.dueAt - time >= 1000 && clock.dueAt - time <= 5000);}
    assert.equal(clock.take(time), null, 'a timer tick cannot drain overdue arrivals');
  }
  assert.ok(quiet > 10 && ordinary > 10 && bursts.size > 10);
  assert.ok(new Set(gaps.map(Math.round)).size > 100);
  for (const events of [...bursts.values()].slice(0,-1)) {
    assert.ok(events.length >= 4 && events.length <= 10);
    assert.equal(events.length, events[0].size);
    assert.deepEqual(events.map(e=>e.index), Array.from({length:events.length},(_,i)=>i));
  }
});

test('arrival schedule survives refresh and a late background tick never creates a catch-up flood', () => {
  const original = new DemoArrivalClock({}, {now:0, random:seeded(5)});
  for (let i = 0; i < 30; i++) original.take(original.dueAt);
  const saved = JSON.parse(JSON.stringify(original.snapshot()));
  const restored = new DemoArrivalClock(saved, {now:50, random:seeded(20)});
  assert.deepEqual(restored.snapshot(), saved);
  assert.equal(restored.take(saved.dueAt - 1), null);
  assert.ok(restored.take(3600000)); assert.equal(restored.take(3600000), null);
  assert.ok(restored.dueAt > 3600000);
});

test('fictional story bursts use distinct source positions, unique updates and explicit matching topics', () => {
  const demo = new DemoStream(); demo.startCluster(10, 100, seeded(3));
  const items = Array.from({length:10},()=>demo.nextCluster(100));
  assert.equal(new Set(items.map(i=>i.outletId)).size,10);
  assert.equal(new Set(items.map(headlineKey)).size,10);
  assert.equal(new Set(items.map(i=>i.raw.demoClusterId)).size,1);
  assert.equal(new Set(items.map(i=>i.raw.demoClusterSubject)).size,1);
  assert.equal(new Set(items.map(i=>i.primaryCategory)).size,1);
  for (const item of items) {
    assert.equal(item.raw.generated,true); assert.equal(item.raw.assignedPositionOnly,true);
    assert.equal(item.raw.demoMainTopic,item.primaryCategory);
    assert.doesNotMatch(item.text,/תרחיש דמיוני להדגמה/);
    assert.equal(item.url,undefined);
  }
  demo.startCluster(10, 200, seeded(3));
  const previous = new Set(items.map(headlineKey));
  for (let i=0;i<10;i++) assert.ok(!previous.has(headlineKey(demo.nextCluster(200))));
});

test('publisher story bursts preserve exact headlines/provenance and require related terms across distinct sources', () => {
  const rows = [feed('1','ynet','Hospital workers announce strike tomorrow'),
    feed('2','haaretz','Hospital workers prepare strike over staffing'),
    feed('3','walla','Hospital workers strike talks continue'),
    feed('4','kan','Hospital workers strike mediation begins')];
  const demo = new DemoStream(); demo.observe(rows); demo.startCluster(4, 100, seeded());
  for (let n=0;n<4;n++) {
    const item=demo.nextCluster(100), original=rows.find(r=>r.source===item.outletId);
    assert.equal(item.title,original.title); assert.equal(item.url,original.url);
    assert.equal(item.publishedAt,original.publishedAt); assert.equal(item.raw.synthetic,false);
    assert.equal(item.raw.demoClusterMethod,'shared-headline-terms');
  }
  const unrelated=new DemoStream();unrelated.observe([
    feed('a','ynet','Hospital workers announce strike'),feed('b','walla','Museum opens art exhibition'),
    feed('c','kan','Football players win championship'),feed('d','haaretz','Rain forecast for mountains')]);
  unrelated.startCluster(4,100,seeded());
  assert.equal(unrelated.nextCluster().raw.generated,true);
  assert.equal(unrelated.queue.length,4,'unrelated real headlines remain available for ordinary intake');
});

test('partly delivered clusters persist without repeat headlines or cross-outlet dedup bypass', () => {
  let demo=new DemoStream(); demo.startCluster(6,100,seeded());
  const delivered=demo.nextCluster(), saved=JSON.parse(JSON.stringify(demo.snapshot()));
  demo=new DemoStream(saved);
  const keys=new Set([headlineKey(delivered)]);
  for(let n=0;n<5;n++){const item=demo.nextCluster();assert.equal(item.raw.demoClusterId,delivered.raw.demoClusterId);assert.ok(!keys.has(headlineKey(item)));keys.add(headlineKey(item));}
  assert.equal(demo.cluster.length,0);
  const rows=['ynet','haaretz','walla','kan'].map((source,n)=>feed(String(n),source,`Hospital workers strike update ${n}`));
  demo=new DemoStream();demo.observe(rows);demo.startCluster(4,100,seeded());
  assert.equal(demo.observe(rows),0,'reserved publisher headlines cannot enter twice during a poll');
  demo.nextCluster();demo.cancelCluster();assert.equal(demo.queue.length,3);
});

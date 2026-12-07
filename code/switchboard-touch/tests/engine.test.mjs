import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession, ingest, audioReady, audioError, connect, playbackStarted, finish, disconnect, tick, endSession, restoreSession, counts, exportSession, exportCsv } from '../lib/switchboard.ts';

const raw = (externalId, changes = {}) => ({externalId,source:'rss',outlet:'Example feed',text:'ידיעה לבדיקה',category:'politics', ...changes});
const arrive = (s, externalId, at, changes = {}) => ingest(s, raw(externalId, changes), at);
const ready = (s, externalId, at) => {
  const n = arrive(s, externalId, at);
  return audioReady(n, n.items.at(-1).id, at);
};

test('default session offers twenty sockets before queuing additional ready items', () => {
  let s = createSession(0);
  for (let i = 0; i < 21; i++) s = ready(s, String(i), i + 1);
  assert.equal(s.items.filter(item => item.status === 'pending').length, 20);
  assert.equal(new Set(s.items.filter(item => item.status === 'pending').map(item => item.socket)).size, 20);
  assert.equal(s.items[20].status, 'queued');
});

test('deduplicates by source, outlet and external id; archives revisions without changing narrated text', () => {
  const initial = createSession(100);
  const one = arrive(initial, 'a', 101);
  assert.equal(initial.items.length, 0);
  assert.strictEqual(arrive(one, 'a', 102), one);
  const revised = arrive(one, 'a', 103, {text:'תוכן מתוקן'});
  assert.equal(revised.items.length, 1);
  assert.equal(revised.items[0].text, one.items[0].text);
  assert.equal(revised.items[0].revisions[0].notification.text, 'תוכן מתוקן');
  assert.equal(one.items[0].revisions.length, 0);
  assert.strictEqual(arrive(revised, 'a', 104, {text:'תוכן מתוקן'}), revised);
  assert.equal(arrive(revised, 'a', 105, {outlet:'Other outlet'}).items.length, 2);
});

test('waiting starts at audio readiness, not capture; deadline expires exactly once', () => {
  let s = arrive(createSession(0, {waitingMs:100}), 'a', 1);
  s = tick(s, 1000);
  assert.equal(s.items[0].status, 'processing');
  s = audioReady(s, s.items[0].id, 1000);
  assert.equal(s.items[0].expiresAt, 1100);
  assert.equal(tick(s, 1099).items[0].status, 'pending');
  s = tick(s, 1200);
  assert.equal(s.items[0].status, 'missed');
  assert.equal(s.items[0].endedAt, 1100);
  assert.strictEqual(tick(s, 1300), s);
});

test('switching interrupts previous playback, stale callbacks cannot catch it', () => {
  let s = ready(createSession(0), 'a', 1);
  s = ready(s, 'b', 2);
  const [a,b] = s.items;
  s = connect(s, a.socket, 3);
  assert.equal(finish(s,a.id,4).items[0].status, 'playing', 'no audio-start means no completed playback');
  s = playbackStarted(s,a.id,4);
  s = connect(s,b.socket,5);
  assert.equal(s.items[0].status,'interrupted');
  assert.equal(s.items[0].reason,'switched-socket');
  assert.strictEqual(finish(s,a.id,6),s);
  s = playbackStarted(s,b.id,6);
  s = finish(s,b.id,7);
  assert.equal(s.items[1].status,'caught');
  assert.equal(s.activeId,null);
  assert.equal(counts(s).caught,1);
});

test('playing is protected from deadline; a full board queues ready arrivals without losing them', () => {
  let s = ready(createSession(0,{socketCount:1,waitingMs:10}), 'a',1);
  s = connect(s,0,2);
  s = tick(s,100);
  assert.equal(s.items[0].status,'playing');
  s = ready(s,'b',101);
  assert.equal(s.items.length,2);
  assert.equal(s.items[1].status,'queued');
  assert.equal(s.items[1].readyAt,101);
  assert.equal(s.items[1].offeredAt,null);
  assert.equal(s.items[1].expiresAt,null);
  assert.equal(s.items[1].socket,null);
  assert.equal(counts(s).queued,1);
  assert.equal(counts(s).missed,0);
  s = disconnect(s,102);
  assert.equal(s.items[1].status,'pending');
  assert.equal(s.items[1].offeredAt,102);
  assert.equal(s.items[1].expiresAt,112);
  s = ready(s,'c',103);
  assert.equal(s.items[1].socket,0);
  assert.equal(s.items[2].socket,null);
  assert.equal(s.items[2].status,'queued');
});

test('ending a session leaves waiting and processing separate; infrastructure errors are not missed', () => {
  let s = ready(createSession(0), 'a',1);
  s = arrive(s,'b',2);
  s = arrive(s,'c',3);
  s = audioError(s,s.items[2].id,'voice service unavailable',4);
  s = endSession(s,5);
  assert.equal(s.items[0].status,'pending');
  assert.equal(s.items[1].status,'processing');
  assert.equal(s.items[2].status,'error');
  assert.equal(counts(s).missed,0);
  assert.strictEqual(arrive(s,'d',6),s);
  assert.strictEqual(tick(s,1e6),s);
});

test('restore interrupts active audio, expires stale waiting items, retains exact source text', () => {
  let s = ready(createSession(0,{waitingMs:10}), 'a',1);
  s = ready(s,'b',2);
  s = connect(s,0,3);
  s = playbackStarted(s,s.items[0].id,4);
  const restored = restoreSession(exportSession(s),100);
  assert.equal(restored.activeId,null);
  assert.equal(restored.items[0].status,'interrupted');
  assert.equal(restored.items[0].reason,'page-reloaded');
  assert.equal(restored.items[1].status,'missed');
  assert.equal(s.items[0].status,'playing');
  assert.equal(restored.items[0].text,'ידיעה לבדיקה');
  assert.throws(()=>restoreSession('{"schemaVersion":2}',101));
  const bad=JSON.parse(exportSession(s)); bad.items[1].socket=0;
  assert.throws(()=>restoreSession(bad,101));
});

test('a logical clock can freeze and stale timestamps do not reverse events', () => {
  let s = ready(createSession(100,{waitingMs:50}), 'a',110);
  assert.equal(tick(s,110).items[0].status,'pending');
  assert.equal(tick(s,110).items[0].status,'pending');
  s = connect(s,0,105);
  assert.equal(s.items[0].selectedAt,110);
  assert.ok(s.events.every((e,i,a)=>i===0 || e.at>=a[i-1].at));
});

test('CSV exports escape source quotes, Hebrew and spreadsheet formulas', () => {
  const s = arrive(createSession(1),'a',2,{text:'=FORMULA,"שלום"'});
  const csv=exportCsv(s);
  assert.ok(csv.includes("'=FORMULA,"));
  assert.ok(csv.includes('""שלום""'));
  assert.ok(csv.startsWith('\uFEFF'));
  assert.equal(JSON.parse(exportSession(s)).items[0].text,'=FORMULA,"שלום"');
});

test('backlog promotion is arrival FIFO even when audio becomes ready in a different order', () => {
  let s=ready(createSession(0,{socketCount:1,waitingMs:100}),'a',1);
  s=arrive(s,'b',2);
  const bId=s.items[1].id;
  s=ready(s,'c',3);
  s=audioReady(s,bId,4);
  assert.equal(s.items[1].status,'queued');
  assert.equal(s.items[2].status,'queued');
  s=connect(s,0,5);s=playbackStarted(s,s.activeId,6);s=finish(s,s.activeId,7);
  assert.equal(s.items[1].status,'pending');
  assert.equal(s.items[1].readyAt,4);
  assert.equal(s.items[1].offeredAt,7);
  assert.equal(s.items[1].expiresAt,107);
  assert.equal(s.items[2].status,'queued');
  assert.equal(counts(s).caught,1);
  s=connect(s,0,8);s=playbackStarted(s,s.activeId,9);s=finish(s,s.activeId,10);
  assert.equal(s.items[2].status,'pending');
  assert.equal(s.items[2].offeredAt,10);
  assert.equal(s.items[2].expiresAt,110);
});

test('switching freezes the clicked item and immediately fills the freed prior socket', () => {
  let s=ready(createSession(0,{socketCount:2}),'a',1);
  s=ready(s,'b',2);s=ready(s,'c',3);
  const [a,b,c]=s.items;
  s=connect(s,a.socket,4);s=playbackStarted(s,a.id,5);
  s=connect(s,b.socket,6);
  assert.equal(s.activeId,b.id);
  assert.equal(s.items[0].status,'interrupted');
  assert.equal(s.items[1].status,'playing');
  assert.equal(s.items[2].status,'pending');
  assert.equal(s.items[2].socket,a.socket);
  assert.equal(s.items[2].offeredAt,6);
  assert.equal(c.status,'queued','previous immutable state was not changed');
});

test('a stale click cannot select a different queued item promoted into the same socket', () => {
  let s=ready(createSession(0,{socketCount:2,waitingMs:10}),'a',1);
  s=connect(s,0,2);s=playbackStarted(s,s.activeId,3);
  s=ready(s,'b',4);s=ready(s,'c',5);
  const active=s.activeId;
  s=connect(s,1,14);
  assert.equal(s.activeId,active);
  assert.equal(s.items[1].status,'missed');
  assert.equal(s.items[2].status,'pending');
  assert.equal(s.items[2].socket,1);
  assert.equal(s.items[2].selectedAt,null);
});

test('queue waiting is untimed; expiry promotes at the observation time and starts a fresh response window', () => {
  let s=ready(createSession(0,{socketCount:1,waitingMs:10}),'a',1);
  s=ready(s,'b',2);s=ready(s,'c',3);
  s=tick(s,100);
  assert.equal(s.items[0].status,'missed');
  assert.equal(s.items[0].endedAt,11);
  assert.equal(s.items[1].status,'pending');
  assert.equal(s.items[1].readyAt,2);
  assert.equal(s.items[1].offeredAt,100);
  assert.equal(s.items[1].expiresAt,110);
  assert.equal(s.items[2].status,'queued');
  assert.strictEqual(tick(s,109),s);
  s=tick(s,110);
  assert.equal(s.items[2].offeredAt,110);
  assert.equal(s.items[2].expiresAt,120);
});

test('audio errors remove queued items and offer the oldest remaining ready item when a socket frees', () => {
  let s=ready(createSession(0,{socketCount:1}),'a',1);
  s=ready(s,'b',2);s=ready(s,'c',3);
  s=audioError(s,s.items[1].id,'cached audio corrupt',4);
  assert.equal(s.items[1].status,'error');
  assert.equal(s.items[2].status,'queued');
  s=audioError(s,s.items[0].id,'playback failed',5);
  assert.equal(s.items[2].status,'pending');
  assert.equal(s.items[2].offeredAt,5);
  assert.equal(counts(s).missed,0);
  assert.equal(counts(s).errors,2);
});

test('session end preserves queued and pending separately and does not promote closing-session items', () => {
  let s=ready(createSession(0,{socketCount:2}),'a',1);
  s=ready(s,'b',2);s=ready(s,'c',3);
  s=connect(s,0,4);s=playbackStarted(s,s.activeId,5);
  s=endSession(s,6);
  assert.equal(s.items[0].status,'interrupted');
  assert.equal(s.items[1].status,'pending');
  assert.equal(s.items[2].status,'queued');
  assert.equal(s.items[2].offeredAt,null);
  assert.equal(counts(s).queued,1);
  assert.equal(counts(s).missed,0);
  assert.strictEqual(tick(s,1e6),s);
  const restored=restoreSession(exportSession(s),1e6);
  assert.equal(restored.items[2].status,'queued');
});

test('schema-1 restore supports old snapshots and promotes queued ready items after interrupted playback', () => {
  let s=ready(createSession(0,{socketCount:2,waitingMs:10}),'a',1);
  s=ready(s,'b',2);s=ready(s,'c',3);s=ready(s,'d',4);
  s=connect(s,0,5);s=playbackStarted(s,s.activeId,6);
  const restored=restoreSession(exportSession(s),100);
  assert.equal(restored.items[0].status,'interrupted');
  assert.equal(restored.items[1].status,'missed');
  assert.equal(restored.items[2].status,'pending');
  assert.equal(restored.items[3].status,'pending');
  assert.equal(restored.items[2].offeredAt,100);
  assert.equal(restored.items[3].offeredAt,100);
  assert.equal(restored.activeId,null);
  assert.ok(restored.events.every((e,i,all)=>!i||e.at>=all[i-1].at));
  const old=JSON.parse(exportSession(ready(createSession(200),'old',201)));
  delete old.items[0].offeredAt;
  assert.equal(restoreSession(old,202).items[0].offeredAt,201);
  const invalid=JSON.parse(exportSession(s));invalid.items[2].socket=0;
  assert.throws(()=>restoreSession(invalid,100),/queued/);
});

test('queued statuses and distinct ready/offer times remain present in JSON and CSV archives', () => {
  let s=ready(createSession(0,{socketCount:1}),'a',1);
  s=ready(s,'b',2);
  const json=JSON.parse(exportSession(s));
  assert.equal(json.items[1].status,'queued');
  assert.equal(json.items[1].readyAt,2);
  assert.equal(json.items[1].offeredAt,null);
  assert.ok(json.events.some(event=>event.type==='queued'&&event.itemId===json.items[1].id));
  const csv=exportCsv(s);
  assert.match(csv,/readyAt,offeredAt/);
  assert.match(csv,/"queued"/);
});

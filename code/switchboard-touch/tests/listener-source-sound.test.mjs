import test from 'node:test';
import assert from 'node:assert/strict';
import {createConsole,ingestItem,startShift,nextListener,transition,E,backlogSummary,listenerRecord,combinedRecordSummary,setSoundPalette,exportConsoleCsv,restoreConsole} from '../public/operator-state.js';
import {musicalCue} from '../public/musical-sound.js';
import {OUTLETS,SOUND_PALETTES,sourceSound} from '../public/source-sounds.js';
import {INSTRUMENT_SAMPLES} from '../public/instrument-samples.js';
const raw=(id,outlet='haaretz')=>({externalId:id,source:'publisher',outlet,outletId:outlet,text:'כותרת בדיקה',category:'unclassified'});
function ready(s,id,outlet='haaretz',now=2){s=ingestItem(s,raw(id,outlet),now);return transition(s,E.audioReady(s.board,s.board.items.at(-1).id,now+1));}

test('new listener preserves every tile, source slot, queue item, deadline and intake cursor',()=>{
 let s=startShift(createConsole(0,{slots:2}),1);s=ready(s,'h1','haaretz',2);s=ready(s,'h2','haaretz',4);s=ready(s,'h3','haaretz',6);s=ready(s,'y1','ynet',8);s.sourceMeta.feedVersions={one:'unchanged'};
 const before=s,items=s.board.items,deadline=items[0].expiresAt,id=s.activeShiftId;s=nextListener(s,12);
 assert.equal(s.board.id,before.board.id);assert.strictEqual(s.board.items,items);assert.equal(s.board.items[0].expiresAt,deadline);assert.deepEqual(s.board.items.map(i=>i.status),['pending','pending','queued','pending']);assert.deepEqual(s.sourceMeta.feedVersions,{one:'unchanged'});assert.equal(s.shifts[0].endedAt,12);assert.equal(s.shifts[1].number,2);assert.notEqual(s.activeShiftId,id);assert.equal(s.board.endedAt,null);assert.equal(s.board.events.filter(e=>e.type==='missed'||e.type==='interrupted').length,0);
});
test('shared backlog counts a full Haaretz zone even while other sources have empty slots',()=>{
 let s=createConsole(0,{slots:2});s=ready(s,'h1','haaretz',1);s=ready(s,'h2','haaretz',3);s=ready(s,'h3','haaretz',5);s=ready(s,'y1','ynet',7);s=ready(s,'y2','ynet',9);s=ready(s,'y3','ynet',11);s=ingestItem(s,raw('preparing','walla'),13);
 assert.deepEqual(backlogSummary(s.board),{total:2,ready:2,preparing:0,bySource:{haaretz:1,ynet:1}});
 const first=s.board.items[0],waiting=s.board.items[2];s=transition(s,E.connect(s.board,first.socket,15));s=transition(s,E.playbackStarted(s.board,first.id,16));s=transition(s,E.finish(s.board,first.id,17));assert.equal(s.board.items.find(i=>i.id===waiting.id).socket,first.socket);assert.equal(backlogSummary(s.board).total,1);assert.equal(s.board.items[5].status,'queued');
});
test('listener records separate received, inherited and heard without crediting a later completion twice',()=>{
 let s=startShift(createConsole(0),1);s=ready(s,'one','haaretz',2);const first=s.activeShiftId,item=s.board.items[0];s=nextListener(s,5);const second=s.activeShiftId;s=transition(s,E.connect(s.board,item.socket,6));s=transition(s,E.playbackStarted(s.board,item.id,7));s=transition(s,E.finish(s.board,item.id,8));
 const a=listenerRecord(s,first),b=listenerRecord(s,second);assert.equal(a.summary.incoming,1);assert.equal(a.summary.heard,0);assert.equal(a.items[0].status,'handed-over');assert.equal(b.summary.incoming,0);assert.equal(b.summary.inherited,1);assert.equal(b.summary.heard,1);assert.equal(b.items[0].status,'caught');assert.deepEqual(combinedRecordSummary([s,s]),{incoming:1,heard:1,missed:0,listeners:2});
 const csv=exportConsoleCsv(s,first);assert.match(csv,/receivedByListener,heardByListener/);assert.match(csv,/handed-over/);assert.equal(csv.split('\r\n').length,2);
});
test('each outlet has one fixed instrument per palette; category never selects it and item pitches persist',()=>{
 const names=new Set(INSTRUMENT_SAMPLES.map(s=>s.instrument));for(const palette of SOUND_PALETTES)for(const outlet of OUTLETS)assert.ok(names.has(sourceSound(outlet.id,palette.id).instrument),outlet.id);
 for(const palette of SOUND_PALETTES)assert.equal(new Set(OUTLETS.map(o=>sourceSound(o.id,palette.id).instrument)).size,26,palette.id+' must not reuse an instrument across outlets');
 let s=startShift(createConsole(0),1);s=ingestItem(s,{...raw('a','ynet'),primaryCategory:'health'},2);s=ingestItem(s,{...raw('b','ynet'),primaryCategory:'sport'},3);
 const first=musicalCue(s.board.items[0]),second=musicalCue(s.board.items[1]);assert.equal(first.instrument,'snare drum');assert.equal(first.instrument,second.instrument);assert.notEqual(first.pitchSemitones,second.pitchSemitones);s=nextListener(s,4);assert.deepEqual(musicalCue(s.board.items[0]),first);s=ingestItem(s,raw('c','ynet'),5);assert.equal(s.board.items[2].sourceOrdinal,2);s=ingestItem(s,raw('a','ynet'),6);assert.equal(s.board.items.length,3);assert.deepEqual(musicalCue(s.board.items[0]),first);
});
test('audition palette changes preserve board and listener while retaining the sound-change history',()=>{
 let s=startShift(ready(createConsole(0),'one','ynet',1),3);const before=s,item=s.board.items[0];s=setSoundPalette(s,'metal',5);assert.equal(s.board.id,before.board.id);assert.equal(s.activeShiftId,before.activeShiftId);assert.equal(s.board.items[0].id,item.id);assert.equal(s.board.items[0].expiresAt,item.expiresAt);assert.equal(s.board.items[0].status,'pending');assert.equal(musicalCue(s.board.items[0]).instrument,'vibraphone');assert.equal(s.sourceMeta.soundPaletteChanges[0].palette,'metal');
});

test('refresh restores the same listener; only explicit handover creates the next one',()=>{let s=startShift(ready(createConsole(0),'a','ynet',1),3);const listener=s.activeShiftId;s=restoreConsole(JSON.stringify(s),5);assert.equal(s.activeShiftId,listener);assert.equal(s.shifts.length,1);assert.equal(s.shifts[0].endedAt,null);assert.equal(s.board.items[0].status,'pending');s=nextListener(s,6);assert.equal(s.shifts.length,2);assert.notEqual(s.activeShiftId,listener);});

test('queue meter ignores transient preparation for free sockets but counts preparing overflow at a full source',()=>{let s=createConsole(0,{slots:2});s=ingestItem(s,raw('h1'),1);assert.equal(backlogSummary(s.board).total,0);s=transition(s,E.audioReady(s.board,s.board.items[0].id,2));assert.equal(backlogSummary(s.board).total,0);s=ready(s,'h2','haaretz',3);s=ingestItem(s,raw('h3'),5);assert.deepEqual(backlogSummary(s.board),{total:1,ready:0,preparing:1,bySource:{haaretz:1}});s=transition(s,E.audioReady(s.board,s.board.items.at(-1).id,6));assert.deepEqual(backlogSummary(s.board),{total:1,ready:1,preparing:0,bySource:{haaretz:1}});s=ingestItem(s,raw('h4'),7);s=ingestItem(s,raw('h5'),8);assert.equal(backlogSummary(s.board).total,3);s=ingestItem(s,raw('free-source','walla'),9);assert.equal(backlogSummary(s.board).total,3);});

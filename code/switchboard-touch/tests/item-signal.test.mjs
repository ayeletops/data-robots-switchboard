import test from 'node:test';
import assert from 'node:assert/strict';
import {rhythmForItem,nextSignalPulse,signalIsLit,shuffledBag} from '../public/item-signal.js';
import {createConsole,ingestItem} from '../public/operator-state.js';

test('all 78 simultaneously offered arrivals can have distinct stable recurring rhythms',()=>{
 const rhythms=Array.from({length:78},(_,arrivalIndex)=>rhythmForItem({arrivalIndex}));
 assert.equal(new Set(rhythms.map(r=>JSON.stringify(r))).size,78);
 for(const r of rhythms){assert.equal(r.offsetsMs[0],0);assert.equal(r.offsetsMs.length,3);assert.ok(r.offsetsMs[1]>0&&r.offsetsMs[2]>r.offsetsMs[1]&&r.offsetsMs[2]<r.cycleMs);}
 const item={arrivalIndex:12,offeredAt:10000},r=rhythmForItem(item);
 for(const offset of r.offsetsMs){assert.equal(signalIsLit(item,10000+offset+5),true);assert.equal(signalIsLit(item,10000+r.cycleMs+offset+5),true);}
 assert.equal(nextSignalPulse(item,9999),10000);assert.equal(nextSignalPulse(item,10000),10000+r.offsetsMs[1]);assert.equal(nextSignalPulse(item,10000+r.offsetsMs[2]+1),10000+r.cycleMs);
});
test('rhythm is archived on first arrival and source revisions retain that exact item signal',()=>{
 let s=createConsole(0);const raw={source:'rss',outlet:'ynet',outletId:'ynet',externalId:'one',text:'first',category:'world'};
 s=ingestItem(s,raw,1);const rhythm=s.board.items[0].alertRhythm;
 s=ingestItem(s,{...raw,externalId:'two'},2);s=ingestItem(s,{...raw,text:'revised'},3);
 assert.deepEqual(s.board.items[0].alertRhythm,rhythm);assert.notDeepEqual(s.board.items[1].alertRhythm,rhythm);assert.deepEqual(rhythmForItem(JSON.parse(JSON.stringify(s.board.items[0]))),rhythm);
});
test('rehearsal shuffle bags vary arrival order without losing or duplicating any source/category',()=>{
 const input=Array.from({length:26},(_,i)=>i);const bag=shuffledBag(input,()=>.2);assert.notDeepEqual(bag,input);assert.deepEqual([...bag].sort((a,b)=>a-b),input);assert.deepEqual(input,Array.from({length:26},(_,i)=>i));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {boardSummary,headphoneConnection,headphoneConnectionPath,pulseOn,SOURCE_CODES,outletId,headphoneCablePath} from '../public/board-view.js';
test('board summaries separate completed, abandoned, queued and unresolved items',()=>{
 const statuses=['caught','missed','interrupted','queued','pending','playing','processing','error'];
 const s=boardSummary({items:statuses.map(status=>({status})),events:[{type:'selected'},{type:'arrival'}]});
 assert.equal(s.received,8);assert.equal(s.heard,1);assert.equal(s.missed,2);assert.equal(s.queued,1);assert.equal(s.connections,1);
 assert.equal(s.received,s.heard+s.missed+s.queued+s.offered+s.listening+s.processing+s.errors);
});
test('only the currently playing socket holds the single headphone cord',()=>{
 const session={activeId:'a',items:[{id:'a',socket:1,status:'playing'},{id:'b',socket:2,status:'pending'}],events:[{id:1,type:'selected',itemId:'a'}]};
 assert.deepEqual(headphoneConnection(session,true),{itemId:'a',socket:1});
 session.items[0].status='interrupted';session.items[1].status='playing';session.activeId='b';session.events.push({id:2,type:'selected',itemId:'b'});
 assert.deepEqual(headphoneConnection(session,true),{itemId:'b',socket:2});
 assert.equal(headphoneConnection(session,false),null);session.items[1].status='caught';assert.equal(headphoneConnection(session,true),null);
 session.activeId=null;assert.equal(headphoneConnection(session,true),null);
});
test('a dragged cable path starts at the coil and ends at the selected socket',()=>{
 const path=headphoneConnectionPath({x:900,y:700},{x:300,y:250});
 assert.match(path,/^M 900 700 C /);
 assert.match(path,/ 300 250$/);
});
test('seven real outlets have binary distinct pulse signatures',()=>{
 assert.equal(SOURCE_CODES.length,7);assert.equal(new Set(SOURCE_CODES.map(x=>x.code)).size,7);
 assert.equal(outletId('com.gaiamobile.channel20'),'channel14');assert.equal(outletId('com.applicaster.iReshet'),'channel13');
 for(const x of SOURCE_CODES)for(const t of [0,251,650,1400])assert.equal(typeof pulseOn(x.id,t),'boolean');
 assert.equal(pulseOn('ynet',0),true);assert.equal(pulseOn('ynet',300),false);
});
test('the single headset lead reaches its socket or unplugged rest position',()=>{
 const args={to:{x:100,y:80},width:900,height:430};
 assert.match(headphoneCablePath(args),/^M 468 435 C /);assert.match(headphoneCablePath(args),/100 108$/);
 assert.equal(headphoneCablePath(args),headphoneCablePath({...args,total:9}));
 assert.match(headphoneCablePath({...args,to:{x:162,y:381}}),/162 409$/);
});
test('the headphone cable can form a centered loop in its dedicated panel',()=>{
 const args={to:{x:50,y:36},width:100,height:100,centered:true};
 const path=headphoneCablePath(args);
 assert.match(path,/^M 50 104 C /);
 assert.match(path,/ 63\.5 43\.48$/);
 assert.equal((path.match(/ C /g)||[]).length,5);
});

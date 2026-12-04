import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {classifyCategory} from '../lib/news-feeds.ts';

const source=readFileSync(new URL('../public/switchboard.js',import.meta.url),'utf8');
const adapters=source.split('// BEGIN SOURCE ADAPTERS')[1].split('\n').slice(1).join('\n').split('// END SOURCE ADAPTERS')[0];
const helpers=vm.createContext({classifyCategory});
vm.runInContext(adapters+'\nglobalThis.api={sourceTimestamp,captureNotification,feedFingerprint,recordingItems,sourcePulse};',helpers);
const H=helpers.api;
test('actual collector fields preserve expanded Hebrew text, stable notification identity, and ISO times',()=>{
  const record={cursor:1,eventId:'one',notificationKey:'same-key',packageName:'com.goldtouch.ynet',title:'כותרת',text:'קצר',bigText:'תוכן מורחב',eventType:'posted',postedAt:'2026-12-04T10:00:00Z',capturedAt:1796378400100,inputKind:'push',selectable:true};
  const item=H.captureNotification(record);
  assert.equal(item.text,'כותרת. תוכן מורחב');assert.equal(item.externalId,'same-key');assert.equal(item.source,'push');assert.equal(item.publishedAt,'2026-12-04T10:00:00.000Z');assert.equal(item.raw.originalRecord.eventId,'one');
  assert.equal(H.captureNotification({...record,eventType:'updated',eventId:'two',text:'שינוי'}).externalId,item.externalId);
  assert.equal(H.captureNotification({...record,eventType:'removed'}),null);assert.equal(H.captureNotification({...record,isGroupSummary:true}),null);
});
test('invalid source times do not poison a capture batch',()=>{assert.equal(H.sourceTimestamp('invalid'),null);assert.equal(H.sourceTimestamp(1e308),null);assert.equal(H.captureNotification({notificationKey:'x',text:'שלום',postedAt:1e308}).publishedAt,undefined);});
test('JSONL recordings preserve ISO relative timing and exclude non-selectable lifecycle events',()=>{
  const items=H.recordingItems([
    {notificationKey:'a',text:'ראשון',capturedAt:'2026-12-04T10:00:00Z',inputKind:'push'},
    {notificationKey:'a',text:'עדכון',eventType:'updated',capturedAt:'2026-12-04T10:00:01.500Z',inputKind:'push'},
    {notificationKey:'a',text:'הסרה',eventType:'removed',capturedAt:'2026-12-04T10:00:02Z'},
    {notificationKey:'b',text:'שני',capturedAt:'2026-12-04T10:00:05Z',simulated:true},
  ]);
  assert.deepEqual(Array.from(items,x=>x.offset),[0,1500,5000]);assert.equal(items[0].raw.externalId,items[1].raw.externalId);assert.equal(items[2].raw.source,'simulated');assert.equal(items[0].raw.raw.replay,true);
});
test('pulse mapping distinguishes the supported Android news apps and RSS outlets',()=>{assert.equal(H.sourcePulse('com.goldtouch.ynet'),'single');assert.equal(H.sourcePulse('וואלה'),'double');assert.equal(H.sourcePulse('הידען'),'long');assert.equal(H.sourcePulse('com.channel2.mobile.ui'),'triple');assert.equal(H.sourcePulse('com.haaretz'),'shortlong');});
test('feed fingerprint changes when stable-ID content is revised',()=>{assert.notEqual(H.feedFingerprint({id:'same',title:'old'}),H.feedFingerprint({id:'same',title:'new'}));});

function pollingContext(fetcher){
  const nodes=new Map();const received=[];
  const context=vm.createContext({fetch:fetcher,Date,Symbol,Map,Set,JSON,classifyCategory,receive:item=>received.push(item),save(){},notify(){},$:id=>{if(!nodes.has(id))nodes.set(id,{textContent:''});return nodes.get(id);}});
  vm.runInContext(`let fetching=null,running=true,session={id:'first'},settings={mode:'rss',feeds:['ynet'],backlog:false},feedFirst=true,feedSeen=new Map(),savedInputMeta={},captureCursor=0;\n${adapters}\n${source.slice(source.indexOf('async function pollFeeds(){'),source.indexOf('async function start(){'))}`,context);
  return {context,received,nodes};
}
test('old RSS and capture replies cannot enter a new session or unlock its newer request',async()=>{
  for(const kind of ['rss','push']){
    let release;const response=new Promise(resolve=>release=resolve);const {context,received}=pollingContext(()=>response);
    vm.runInContext(`settings.mode='${kind}';globalThis.result=${kind==='rss'?'pollFeeds':'pollCapture'}();session={id:'new'};fetching=Symbol('newer-request');`,context);
    release({ok:true,json:async()=>({items:[{id:'old',title:'old',sourceName:'ynet'}],sources:[{ok:true,name:'ynet'}],events:[{cursor:1,notificationKey:'old',text:'old'}],nextCursor:1})});
    await context.result;assert.equal(received.length,0);assert.equal(vm.runInContext('fetching.description',context),'newer-request');assert.equal(vm.runInContext('captureCursor',context),0);
  }
});
test('RSS baseline excludes historical headlines but later source revisions reach the log',async()=>{
  let title='old';const {context,received}=pollingContext(async()=>({ok:true,json:async()=>({items:[{id:'one',title,text:title,sourceName:'ynet',category:'politics'}],sources:[{ok:true,name:'ynet'}]})}));
  await vm.runInContext('pollFeeds()',context);assert.equal(received.length,0);assert.equal(vm.runInContext('savedInputMeta.baseline.items[0].title',context),'old');
  title='revised';await vm.runInContext('pollFeeds()',context);assert.equal(received.length,1);assert.equal(received[0].text,'revised');
  await vm.runInContext('pollFeeds()',context);assert.equal(received.length,1);
});
test('capture archive preserves removal and group summary events without offering extra sockets',async()=>{
  const events=[{cursor:1,notificationKey:'a',text:'one',eventType:'posted'},{cursor:2,notificationKey:'a',text:'removed',eventType:'removed'},{cursor:3,notificationKey:'group',text:'summary',isGroupSummary:true}];
  const {context,received}=pollingContext(async()=>({ok:true,json:async()=>({events,nextCursor:3,latestCursor:3})}));
  vm.runInContext("settings.mode='push';settings.backlog=true;",context);await vm.runInContext('pollCapture()',context);
  assert.equal(received.length,1);assert.equal(vm.runInContext('savedInputMeta.captureEvents.length',context),3);assert.equal(vm.runInContext('savedInputMeta.captureCursor',context),3);
});

test('previous sessions and their original settings survive a new session and remain exportable',()=>{
  const storage=new Map();const localStorage={get length(){return storage.size;},key:i=>[...storage.keys()][i],getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)};
  const context=vm.createContext({localStorage,Date,JSON,Map,Set,notify(){},render(){}});
  const functions=source.slice(source.indexOf('function save(){'),source.indexOf('function download('));
  vm.runInContext(`let session={id:'old',startedAt:1,items:[{text:'first'}]},settings={mode:'rss'},sessionSettings={mode:'push'},savedInputMeta={note:'old'},ledgerSessionId=null,storageOK=true;const ARCHIVE_PREFIX='archive:';const STORAGE='current';const audioCache=new Map();\n${functions}\nsave();settings={mode:'simulated'};archiveCurrent();session={id:'new',startedAt:2,items:[]};sessionSettings={mode:'simulated'};savedInputMeta={};save();ledgerSessionId='old';`,context);
  assert.equal(vm.runInContext('sessionRecords().length',context),2);assert.equal(vm.runInContext('snapshot().items[0].text',context),'first');assert.equal(vm.runInContext('snapshot().presentation.mode',context),'push');assert.equal(vm.runInContext('snapshot().presentation.sourceMeta.note',context),'old');
  localStorage.setItem=()=>{throw new Error('quota');};assert.equal(vm.runInContext('archiveCurrent()',context),false);assert.equal(storage.size,3);
});

test('ready arrival sounds receive the actual outlet and category without changing narration',()=>{
  const sounds=[];let stopCalls=0;
  const context=vm.createContext({audioContext:{},settings:{ring:'medium',sound:'ring'},playNotificationSound:(context,options)=>sounds.push(options),stopPlayback(){stopCalls++;}});
  vm.runInContext(source.slice(source.indexOf('function bell('),source.indexOf('async function checkHealth(){')),context);
  vm.runInContext("bell(undefined,'politics','N12')",context);
  assert.equal(sounds[0].outlet,'N12');assert.equal(sounds[0].category,'politics');assert.equal(sounds[0].style,'ring');assert.equal(sounds[0].level,'medium');assert.equal(stopCalls,0);
  context.settings.ring='off';vm.runInContext("bell('loud','finance','ynet')",context);assert.equal(sounds.length,1);
});

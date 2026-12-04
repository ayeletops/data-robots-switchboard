import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../public/switchboard.js',import.meta.url),'utf8');
const selection=source.slice(source.indexOf('async function chooseNarrator('),source.indexOf('async function auditionNarrator('));
const audition=source.slice(source.indexOf('async function auditionNarrator('),source.indexOf('async function getAudio('));

test('choosing a narrator ends only an idle unfinished session and persists new-session voice settings',async()=>{
  const storage=new Map(),nodes=new Map();let stopped=0;
  const context=vm.createContext({Date,Error,JSON,localStorage:{setItem:(k,v)=>storage.set(k,v)},stopPlayback(){stopped++;},E:{endSession:(s,at)=>({...s,endedAt:at})},render(){},notify(){},$:id=>{if(!nodes.has(id))nodes.set(id,{});return nodes.get(id);}});
  vm.runInContext(`let running=false,starting=false,session={id:'old',endedAt:null},settings={voice:'auto',mode:'rss'};function update(next){session=next;}\n${selection}`,context);
  await vm.runInContext("chooseNarrator({engine:'cloud',voiceId:'account-voice',name:'Chosen voice'})",context);
  const saved=JSON.parse(storage.get('data-robots-switchboard-settings-v1'));
  assert.equal(saved.voice,'cloud');assert.equal(saved.narrator.voiceId,'account-voice');assert.equal(saved.mode,'rss');
  assert.equal(nodes.get('voice-mode').value,'cloud');assert.equal(stopped,1);assert.ok(vm.runInContext('session.endedAt',context));
  vm.runInContext('running=true',context);
  await assert.rejects(vm.runInContext("chooseNarrator({engine:'cloud',voiceId:'another',name:'Other'})",context),/End the current session/);
  assert.equal(JSON.parse(storage.get('data-robots-switchboard-settings-v1')).narrator.voiceId,'account-voice');
});

test('a narrator audition sends its explicit voice without changing preferences or session records',async()=>{
  const requests=[],playbacks=[];
  const context=vm.createContext({AbortController,setTimeout,clearTimeout,Error,JSON,fetch:async(url,options)=>{requests.push({url,body:JSON.parse(options.body)});return {ok:true,blob:async()=>({size:5,type:'audio/mpeg'})};},URL:{createObjectURL:()=> 'blob:audition',revokeObjectURL(){}},playReady:audio=>playbacks.push(audio)});
  vm.runInContext(`let running=false,starting=false,settings={voice:'local'},session={id:'existing',items:[]};\n${audition}`,context);
  await vm.runInContext("auditionNarrator({engine:'cloud',voiceId:'different-account-voice'},'שלום')",context);
  assert.equal(requests[0].url,'/api/voice');assert.equal(requests[0].body.voiceId,'different-account-voice');assert.equal(requests[0].body.text,'שלום');
  assert.equal(playbacks[0].temporary,true);assert.equal(playbacks[0].url,'blob:audition');
  assert.equal(vm.runInContext('settings.voice',context),'local');assert.equal(vm.runInContext('session.items.length',context),0);
});

test('temporary audition playback cleans its URL and never records Heard completion',async()=>{
  const revoked=[];let finished=0;
  class Audio {constructor(url){this.url=url;}play(){return Promise.resolve();}pause(){}}
  const context=vm.createContext({Audio,URL:{revokeObjectURL:url=>revoked.push(url)},E:{finish(){finished++;}},window:{},notify(){}});
  vm.runInContext(`let playGeneration=0,currentAudio=null,currentUtterance=null,temporaryAudioUrl=null,session={};\n${source.slice(source.indexOf('function stopPlayback(){'),source.indexOf('function selectSocket('))}`,context);
  vm.runInContext("playReady({engine:'cloud',url:'blob:sample',temporary:true})",context);
  vm.runInContext('currentAudio.onended()',context);
  assert.deepEqual(revoked,['blob:sample']);assert.equal(finished,0);assert.equal(vm.runInContext('temporaryAudioUrl',context),null);
});

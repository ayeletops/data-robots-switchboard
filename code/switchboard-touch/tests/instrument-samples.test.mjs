import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {TOPICS,UNKNOWN} from '../public/codebook.js';
import {INSTRUMENT_SAMPLES} from '../public/instrument-samples.js';
import {prepareInstrumentBank,playMusicalCue,stopMusicalCues} from '../public/musical-sound.js';
import {createConsole,ingestItem,startShift,transition,E} from '../public/operator-state.js';
const manifest=JSON.parse(readFileSync(new URL('../../../references/instruments/manifest.json',import.meta.url)));

test('every category and the unknown signal have a distinct recorded CC0 instrument with intact audio',()=>{
  const instruments=[...TOPICS,UNKNOWN].map(t=>t.instrument);assert.equal(new Set(instruments).size,instruments.length);
  assert.equal(manifest.license,'CC0-1.0');assert.equal(INSTRUMENT_SAMPLES.length,18);
  for(const name of instruments)assert.ok(INSTRUMENT_SAMPLES.some(s=>s.instrument===name),name);
  for(const sample of manifest.samples){
    const file=readFileSync(new URL('../public'+sample.url,import.meta.url));
    assert.equal(createHash('sha256').update(file).digest('hex'),sample.sha256);
    assert.equal(file.subarray(0,4).toString(),'RIFF');const at=file.indexOf(Buffer.from('data'));assert.ok(at>0);
    const data=file.subarray(at+8,at+8+file.readUInt32LE(at+4));assert.ok(data.length>10000);
    let peak=0;for(let i=0;i<data.length-1;i+=2)peak=Math.max(peak,Math.abs(data.readInt16LE(i)));assert.ok(peak>10000&&peak<=27850);
  }
});
function audioContext(){
  const sources=[];const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){}});
  return {currentTime:2,destination:{},sources,decodeAudioData:async()=>({duration:1.6,length:70560}),
    createGain:()=>({gain:param(),connect(){},disconnect(){}}),
    createBufferSource(){const s={playbackRate:{value:1},connect(){},disconnect(){},start(at){this.started=at;},stop(at){this.stopAt=at;if(at===undefined){this.stopped=true;this.onended?.();}}};sources.push(s);return s;}};
}
const fetcher=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)});
test('sampler loads once, transposes the nearest piano anchor, keeps drum pitch and cancels scheduled voices',async()=>{
  const c=audioContext();assert.throws(()=>playMusicalCue(c,{primaryCategory:'politics'}),/not loaded/);
  let loads=0;await Promise.all([prepareInstrumentBank(c,{fetcher:async()=>{loads++;return fetcher();}}),prepareInstrumentBank(c,{fetcher})]);assert.equal(loads,18);
  playMusicalCue(c,{id:'piano-item',primaryCategory:'politics',arrivalIndex:6});assert.ok(Math.abs(c.sources[0].playbackRate.value-2**(2/12))<1e-8);
  const before=c.sources.length;const cue=playMusicalCue(c,{id:'drum-item',primaryCategory:'sport',arrivalIndex:4},{offset:.5});assert.equal(cue.percussive,true);assert.equal(c.sources.length-before,1);
  for(const s of c.sources.slice(before))assert.equal(s.playbackRate.value,1);
  assert.equal(c.sources[before].started,2.5);stopMusicalCues(c,'piano-item');assert.equal(c.sources[0].stopped,true);assert.equal(c.sources[before].stopped,undefined);stopMusicalCues(c);assert.equal(c.sources[before].stopped,true);
});
test('an unavailable sample rejects the bank, stays silent and permits a clean retry',async()=>{
  const c=audioContext();await assert.rejects(prepareInstrumentBank(c,{fetcher:async()=>({ok:false})}),/unavailable/);assert.equal(c.sources.length,0);
  assert.throws(()=>playMusicalCue(c,{primaryCategory:'politics'}),/not loaded/);await prepareInstrumentBank(c,{fetcher});playMusicalCue(c,{primaryCategory:'politics'});assert.equal(c.sources.length,1);
});
test('release before completion stays interrupted even if a late playback completion arrives',()=>{
  let s=createConsole(0);s=ingestItem(s,{source:'simulated',externalId:'hold',outlet:'ynet',outletId:'ynet',text:'Fixture',category:'unclassified'},1);
  const id=s.board.items[0].id;s=transition(s,E.audioReady(s.board,id,2));s=startShift(s,3);s=transition(s,E.connect(s.board,0,4));s=transition(s,E.playbackStarted(s.board,id,5));
  s=transition(s,E.disconnect(s.board,8));s=transition(s,E.finish(s.board,id,9));assert.equal(s.board.items[0].status,'interrupted');assert.equal(E.counts(s.board).caught,0);assert.equal(s.board.activeId,null);
});

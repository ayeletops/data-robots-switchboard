import {noteForArrival} from './codebook.js?v=9';
import {sourceSound,PERCUSSION_PITCH_STEPS,SOUND_REVISION} from './source-sounds.js';
import {rhythmForItem} from './item-signal.js';
import {INSTRUMENT_SAMPLES} from './instrument-samples.js';

const banks=new WeakMap();
export function musicalCue(item){
  const ordinal=Math.max(0,item.sourceOrdinal??item.arrivalIndex??0),sound=sourceSound(item.outletId||item.outlet,item.soundPalette||'drums');
  const instrument=item.soundInstrument||sound.instrument,percussive=INSTRUMENT_SAMPLES.some(s=>s.instrument===instrument&&s.rootMidi===null),pitchSemitones=PERCUSSION_PITCH_STEPS[ordinal%PERCUSSION_PITCH_STEPS.length];
  return {...noteForArrival(ordinal),instrument,outletId:sound.outletId,palette:sound.palette,percussive,pitchSemitones,soundRevision:SOUND_REVISION,rhythm:rhythmForItem(item)};
}
/** Decode local recordings once per audio context. A failed load remains silent and can be retried. */
export async function prepareInstrumentBank(context,{fetcher=globalThis.fetch}={}){
  let bank=banks.get(context);
  if(bank?.ready)return;
  if(bank?.loading)return bank.loading;
  bank={ready:false,buffers:new Map(),voices:new Set()};banks.set(context,bank);
  bank.loading=Promise.all(INSTRUMENT_SAMPLES.map(async sample=>{
    const response=await fetcher(sample.url,{signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new Error(`Instrument recording unavailable: ${sample.instrument}`);
    const buffer=await context.decodeAudioData(await response.arrayBuffer());
    if(!buffer.length||!Number.isFinite(buffer.duration)||buffer.duration<=0)throw new Error(`Empty instrument recording: ${sample.instrument}`);
    bank.buffers.set(sample.url,buffer);
  })).then(()=>{bank.ready=true;}).catch(error=>{banks.delete(context);throw error;});
  return bank.loading;
}
export function stopMusicalCues(context,itemId=null){const bank=banks.get(context);if(!bank)return;for(const source of bank.voices){if(itemId&&source.signalId!==itemId)continue;try{source.stop();}catch{}bank.voices.delete(source);}}
/** Actual acoustic recordings, transposed from the nearest anchor; drum hits vary by a stable relative pitch interval per item. */
export function playMusicalCue(context,item,{level=.2,offset=0,startAt=null,maxDuration=1.1,destination=context.destination}={}){
  const bank=banks.get(context);if(!bank?.ready)throw new Error('Instrument recordings have not loaded');
  const cue=musicalCue(item),anchors=INSTRUMENT_SAMPLES.filter(s=>s.instrument===cue.instrument);
  const sample=anchors.reduce((best,s)=>Math.abs((s.rootMidi??cue.midi)-cue.midi)<Math.abs((best.rootMidi??cue.midi)-cue.midi)?s:best);
  const buffer=bank.buffers.get(sample.url),rate=cue.percussive?2**(cue.pitchSemitones/12):2**((cue.midi-sample.rootMidi)/12);
  const hits=[0];
  let scheduledVoices=0;
  for(const hit of hits){
    if(bank.voices.size>=512)break;
    const start=Math.max(context.currentTime,startAt??context.currentTime+Math.max(0,offset))+hit,duration=Math.min(buffer.duration/rate,maxDuration);
    const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffer;source.playbackRate.value=rate;source.signalId=item.id;
    const amplitude=Math.min(.4,Math.max(0,level))/Math.sqrt(hits.length);
    gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(amplitude,start+.003);gain.gain.setValueAtTime(amplitude,start+Math.max(.003,duration-.09));gain.gain.linearRampToValueAtTime(0,start+duration);
    source.connect(gain);gain.connect(destination);bank.voices.add(source);
    source.onended=()=>{source.disconnect();gain.disconnect();bank.voices.delete(source);};source.start(start);source.stop(start+duration);scheduledVoices++;
  }
  return {...cue,scheduledVoices};
}

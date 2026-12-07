import {topic,noteForArrival} from './codebook.js';
export function musicalCue(item){return {...noteForArrival(item.arrivalIndex||0),instrument:topic(item.primaryCategory).instrument};}
/** Synthesized instrument families, not sampled or authentic military sounds. */
export function playMusicalCue(context,item,{level=.055,offset=0,destination=context.destination}={}){
  const cue=musicalCue(item),start=context.currentTime+offset,duration=.23;
  const voice=context.createGain();voice.gain.setValueAtTime(0,start);voice.gain.linearRampToValueAtTime(level,start+.008);voice.gain.exponentialRampToValueAtTime(.0001,start+duration);voice.connect(destination);
  const modes={reed:['square',1,.18],woodblock:['sine',2.71,.55],bell:['sine',2.76,.6],pluck:['triangle',2,.15],flute:['sine',2,.06],glass:['sine',3.5,.4],marimba:['sine',3.99,.28],'warm keys':['triangle',1,.04],breath:['triangle',2,.08],'soft chime':['sine',2.01,.2],'muted brass':['sawtooth',1,.1],'bass pluck':['triangle',.5,.25],'rounded keys':['sine',2,.17],'hollow bell':['sine',1.5,.3],'neutral sine':['sine',2,.01]};
  const [type,ratio,mix]=modes[cue.instrument]||modes['neutral sine'];
  const first=context.createOscillator(),second=context.createOscillator(),partial=context.createGain();first.type=type;first.frequency.value=cue.frequency;second.type='sine';second.frequency.value=cue.frequency*ratio;partial.gain.value=mix;first.connect(voice);second.connect(partial);partial.connect(voice);first.start(start);second.start(start);first.stop(start+duration);second.stop(start+duration);first.onended=()=>{first.disconnect();second.disconnect();partial.disconnect();voice.disconnect();};return cue;
}

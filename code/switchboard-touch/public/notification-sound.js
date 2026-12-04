import {outletId} from './board-view.js';

// Identifiers only: pitch and rhythm never express importance or priority.
export const OUTLET_PITCHES = [
  {id:'ynet',name:'ynet',frequency:647,label:'647 Hz'},
  {id:'n12',name:'N12',frequency:811,label:'811 Hz'},
  {id:'haaretz',name:'Haaretz',frequency:997,label:'997 Hz'},
  {id:'walla',name:'Walla',frequency:1231,label:'1231 Hz'},
  {id:'maariv',name:'Maariv',frequency:1459,label:'1459 Hz'},
  {id:'channel14',name:'Channel 14',frequency:1733,label:'1733 Hz'},
  {id:'channel13',name:'Channel 13',frequency:2069,label:'2069 Hz'},
];
export const CATEGORY_PATTERNS = [
  {id:'current-affairs',name:'Current affairs',label:'short',code:'·',durations:[.11]},
  {id:'politics',name:'Politics',label:'2 short',code:'··',durations:[.11,.11]},
  {id:'finance',name:'Finance',label:'3 short',code:'···',durations:[.11,.11,.11]},
  {id:'foreign-affairs',name:'World',label:'long',code:'—',durations:[.46]},
  {id:'science-tech',name:'Science & tech',label:'short–long',code:'·—',durations:[.11,.46]},
  {id:'environment',name:'Environment',label:'long–short',code:'—·',durations:[.46,.11]},
  {id:'sport',name:'Sport',label:'2 long',code:'——',durations:[.46,.46]},
  {id:'unclassified',name:'Unclassified',label:'short–long–short',code:'·—·',durations:[.11,.46,.11]},
];
export function notificationCue(outlet,category){
  const pitch=OUTLET_PITCHES.find(x=>x.id===outletId(outlet));
  const pattern=CATEGORY_PATTERNS.find(x=>x.id===category)||CATEGORY_PATTERNS.at(-1);
  let offset=0;
  return {outletId:pitch?.id||null,frequency:pitch?.frequency||503,category:pattern.id,
    pulses:pattern.durations.map(duration=>{const pulse={offset,duration};offset+=duration+.13;return pulse;})};
}
// Render a dry, inharmonic carrier with a transient radio-noise edge. No chords,
// note scale, reverb or musical interval layers; source still sets the register.
export function renderNotificationSamples(cue,sampleRate=44100,style='radar'){
  const total=cue.pulses.at(-1).offset+cue.pulses.at(-1).duration;
  const samples=new Float32Array(Math.ceil((total+.01)*sampleRate));
  let seed=0x51f15e;
  const noise=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/2147483648-1;};
  for(const pulse of cue.pulses){
    const count=Math.round(pulse.duration*sampleRate),offset=Math.round(pulse.offset*sampleRate);
    let phase=0,low=0;
    for(let i=0;i<count;i++){
      const t=i/sampleRate,progress=i/count;
      const frequency=cue.frequency*(style==='telemetry'?1+.007*Math.sin(2*Math.PI*31*t):1.12-.18*progress);
      phase+=2*Math.PI*frequency/sampleRate;
      const raw=noise();low+=.17*(raw-low);const hiss=raw-low;
      const carrier=Math.sin(phase+.48*Math.sin(phase*1.731))*(.78+.22*Math.sin(phase*1.417));
      const grain=style==='telemetry'?.8+.2*Math.sin(2*Math.PI*43*t):1;
      const attack=Math.min(1,t/.002),release=Math.min(1,(pulse.duration-t)/.008);
      const envelope=attack*release*(.5+.5*Math.exp(-t*13));
      samples[offset+i]=(carrier*.76*grain+hiss*.24*Math.exp(-t*32))*envelope;
    }
  }
  return samples;
}
export const SOUND_LEVELS={soft:.025,medium:.065,loud:.11};
export function playNotificationSound(context,{outlet,category,level='medium',style='radar'}={}){
  if(!context||level==='off')return;
  const cue=notificationCue(outlet,category),gain=SOUND_LEVELS[level]||SOUND_LEVELS.medium;
  const samples=renderNotificationSamples(cue,context.sampleRate,style);
  const buffer=context.createBuffer(1,samples.length,context.sampleRate);buffer.getChannelData(0).set(samples);
  const source=context.createBufferSource(),volume=context.createGain();source.buffer=buffer;volume.gain.value=gain;
  source.connect(volume);volume.connect(context.destination);
  source.onended=()=>{source.disconnect();volume.disconnect();};source.start(context.currentTime+.01);
  return cue;
}

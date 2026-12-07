import {OUTLETS} from './outlets.js';
export {OUTLETS};
// One editable codebook drives the face, technical manual, log and sound.
// Colors/instruments are working implementation choices for designer review.
export const CODEBOOK_REVISION='A.3';
export const TOPICS=[
  {id:'politics',name:'Politics & government',color:'#ed8d72',instrument:'piano'},
  {id:'local',name:'Local news',color:'#8ecff0',instrument:'woodblock'},
  {id:'world',name:'World news',color:'#c4adeb',instrument:'harp'},
  {id:'economics',name:'Economics',color:'#e6c96e',instrument:'harpsichord'},
  {id:'health',name:'Health',color:'#a4dcb2',instrument:'recorder'},
  {id:'science-tech',name:'Science & technology',color:'#80d8d5',instrument:'vibraphone'},
  {id:'sport',name:'Sport',color:'#e6a5cf',instrument:'snare drum'},
  {id:'culture',name:'Culture',color:'#e1ba99',instrument:'marimba'},
  {id:'environment',name:'Environment',color:'#85b879',instrument:'kalimba'},
  {id:'weather',name:'Weather',color:'#99b5ee',instrument:'glockenspiel'},
  {id:'security',name:'Security / military',color:'#d99965',instrument:'timpani',proposed:true},
  {id:'justice',name:'Crime / justice',color:'#b3a1ce',instrument:'bass drum',proposed:true},
  {id:'society',name:'Society / education',color:'#c3d4a0',instrument:'saxophone',proposed:true},
  {id:'religion',name:'Religion / faith',color:'#e0d6b8',instrument:'tubular bells',proposed:true},
];
export const UNKNOWN={id:'unclassified',name:'Publisher category unknown',color:'#747971',instrument:'claves'};
export const topic=id=>TOPICS.find(t=>t.id===id)||UNKNOWN;
export const SCALE={name:'C major pentatonic',notes:[60,62,64,67,69,72,74,76,79,81]};
export function noteForArrival(index){const midi=SCALE.notes[Math.max(0,index)%SCALE.notes.length];return {midi,frequency:440*2**((midi-69)/12),name:['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][midi%12]+(Math.floor(midi/12)-1)};}
const PACKAGES={'com.goldtouch.ynet':'ynet','com.channel2.mobile.ui':'n12','com.haaretz':'haaretz','com.walla':'walla','com.globalbit.maariv.app':'maariv','com.gaiamobile.channel20':'channel14','com.applicaster.iReshet':'channel13','com.applicaster.il.ch1':'kan'};
export function identifyOutlet(value=''){const s=String(value).trim(),lower=s.toLowerCase();return PACKAGES[s]||OUTLETS.find(o=>[o.id,o.name,o.hebrewName,o.displayName].some(v=>v.toLowerCase()===lower))?.id||null;}
export function socketLayout(slots=2){return OUTLETS.flatMap(o=>Array.from({length:slots},()=>o.id));}
export function zoneReference(index){return `${String(index+1).padStart(2,'0')}`;}

import {OUTLETS} from './outlets.js';
export {OUTLETS};
// One editable codebook drives the face, technical manual, log and sound.
// Topic colors follow the user's supplied swatches; instrument choices remain editable.
export const CODEBOOK_REVISION='A.7 / R.4';
export const TOPICS=[
  {id:'politics',name:'Politics & government',color:'#2C2D50',instrument:'piano'},
  {id:'local',name:'Local news',color:'#4C92B7',instrument:'woodblock'},
  {id:'world',name:'World news',color:'#A83955',instrument:'harp'},
  {id:'economics',name:'Economics',color:'#465B48',instrument:'harpsichord'},
  {id:'health',name:'Health',color:'#32658A',instrument:'recorder'},
  {id:'science-tech',name:'Science & technology',color:'#D3C44B',instrument:'vibraphone'},
  {id:'sport',name:'Sport',color:'#0C3625',instrument:'snare drum'},
  {id:'culture',name:'Culture',color:'#D57688',instrument:'marimba'},
  {id:'environment',name:'Environment',color:'#7793A8',instrument:'kalimba'},
  {id:'weather',name:'Weather',color:'#E3BC59',instrument:'glockenspiel'},
  {id:'security',name:'Security / military',color:'#86805F',instrument:'timpani',proposed:true},
  {id:'justice',name:'Crime / justice',color:'#942D2A',instrument:'bass drum',proposed:true},
  {id:'society',name:'Society / education',color:'#78818C',instrument:'saxophone',proposed:true},
  {id:'religion',name:'Religion / faith',color:'#DDD094',instrument:'tubular bells',proposed:true},
];
export const UNKNOWN={id:'unclassified',name:'Publisher category unknown',color:'#B3ABA3',instrument:'claves'};
export const INDICATOR_TOPICS=[...TOPICS,UNKNOWN];
export const topic=id=>TOPICS.find(t=>t.id===id)||UNKNOWN;
export function contrastInk(color){
  const hex=/^#([\da-f]{6})$/i.exec(color)?.[1];
  if(!hex)throw new TypeError(`Expected a six-digit hex color, received ${color}`);
  const channels=[0,2,4].map(offset=>parseInt(hex.slice(offset,offset+2),16)/255).map(channel=>channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4);
  const luminance=.2126*channels[0]+.7152*channels[1]+.0722*channels[2];
  return luminance>.179?'#000000':'#ffffff';
}
export const SCALE={name:'C major pentatonic',notes:[60,62,64,67,69,72,74,76,79,81]};
export function noteForArrival(index){const midi=SCALE.notes[Math.max(0,index)%SCALE.notes.length];return {midi,frequency:440*2**((midi-69)/12),name:['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][midi%12]+(Math.floor(midi/12)-1)};}
const PACKAGES={'com.goldtouch.ynet':'ynet','com.channel2.mobile.ui':'n12','com.haaretz':'haaretz','com.walla':'walla','com.globalbit.maariv.app':'maariv','com.gaiamobile.channel20':'channel14','com.applicaster.iReshet':'channel13','com.applicaster.il.ch1':'kan'};
export function identifyOutlet(value=''){const s=String(value).trim(),lower=s.toLowerCase();return PACKAGES[s]||OUTLETS.find(o=>[o.id,o.name,o.hebrewName,o.displayName].some(v=>v.toLowerCase()===lower))?.id||null;}
export function socketLayout(slots=2){return OUTLETS.flatMap(o=>Array.from({length:slots},()=>o.id));}
export function zoneReference(index){return `${String(index+1).padStart(2,'0')}`;}

// Shared tile coordinates: row, column, row span, column span in the 7×7 detail grid.
export const PIXEL_LAYOUT=[[1,1,1,1],[1,2,1,2],[1,4,1,2],[1,6,1,2],[2,7,1,1],[3,7,1,1],[5,7,1,1],[6,7,1,1],[7,7,1,1],[7,5,1,2],[7,3,1,2],[7,1,1,2],[6,1,1,1],[4,1,1,1],[2,1,1,1]];

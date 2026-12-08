import {TOPICS} from './codebook.js';
import {tileColor} from './tile-color.js';
export const RHYTHM_VERSION='independent-raindrops-v4';
export const TOPIC_RHYTHMS={politics:[2,10],local:[6,14],world:[2,6,10,14],economics:[3,11],health:[7,15],'science-tech':[1,7,9,15],sport:[2,6,14],culture:[3,6,11,14],environment:[5,13],weather:[1,5,9,13],security:[2,3,10,11],justice:[6,7,14,15],society:[3,7,11,15],religion:[1,6,9,14]};
export function topicRhythmLabel(id){return TOPIC_RHYTHMS[id]?.map(step=>`${Math.floor(step/4)+1}${['','e','&','a'][step%4]}`).join(' · ')||'No extra beats';}
/** Each item has its own fixed tempo and phase; topic accents add density without a shared clock. */
export function rhythmForItem(item){
 if(['acoustic-item-rhythm-v1','acoustic-steady-beat-v2','topic-groove-4-4-v3',RHYTHM_VERSION].includes(item.alertRhythm?.version))return item.alertRhythm;
 const n=Math.max(0,Math.floor(item.arrivalIndex||0)),beatMs=500+((n*37)%79)*20;
 const main=tileColor(item).category,related=[...new Set(item.relatedTopics||[])].filter(id=>id!==main&&TOPICS.some(t=>t.id===id)),quarterMs=beatMs,stepMs=quarterMs/4;
 const steps=[...new Set([0,4,8,12,...related.flatMap(id=>TOPIC_RHYTHMS[id]||[])])].sort((a,b)=>a-b);
 return {version:RHYTHM_VERSION,bpm:60000/beatMs,beatMs,phaseMs:(n*137)%351,cycleMs:quarterMs*4,mainOffsetsMs:[0,quarterMs,quarterMs*2,quarterMs*3],offsetsMs:steps.map(step=>step*stepMs),topicLayers:related};
}
export function signalAnchor(item,rhythm=rhythmForItem(item)){return (rhythm.anchorAt??item.offeredAt??item.arrivedAt??0)+(rhythm.version===RHYTHM_VERSION?(rhythm.phaseMs||0):0);}
export function signalBeatStrength(item,pulse){const rhythm=rhythmForItem(item),phase=((pulse-signalAnchor(item,rhythm))%rhythm.cycleMs+rhythm.cycleMs)%rhythm.cycleMs;return !rhythm.mainOffsetsMs||rhythm.mainOffsetsMs.some(at=>Math.abs(at-phase)<.1)?1:.55;}
export function nextSignalPulse(item,after){
  const rhythm=rhythmForItem(item),{cycleMs,offsetsMs}=rhythm,anchor=signalAnchor(item,rhythm);
  if(after<anchor)return anchor;
  const cycle=Math.floor((after-anchor)/cycleMs),base=anchor+cycle*cycleMs;
  const next=offsetsMs.find(offset=>base+offset>after);
  return next===undefined?base+cycleMs:base+next;
}
/** Look ahead on the fixed beat grid, avoiding duplicate beats and catch-up bursts after delays. */
export function scheduledSignalPulses(item,now,lastScheduled=null,lookaheadMs=200){
 const pulses=[],after=Math.max(now+20,(lastScheduled??-Infinity)+.01),until=Math.min(now+lookaheadMs,(item.expiresAt??Infinity)-.01);
 let pulse=nextSignalPulse(item,after-.001);
 while(pulse<=until){pulses.push(pulse);pulse=nextSignalPulse(item,pulse+.001);}
 return pulses;
}
export function signalIsLit(item,now){
  const rhythm=rhythmForItem(item),{cycleMs,offsetsMs}=rhythm,elapsed=now-signalAnchor(item,rhythm);
  if(elapsed<0)return false;const phase=elapsed%cycleMs;
  return offsetsMs.some(offset=>phase>=offset&&phase-offset<120);
}
export function shuffledBag(values,random=Math.random){const bag=[...values];for(let i=bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}return bag;}

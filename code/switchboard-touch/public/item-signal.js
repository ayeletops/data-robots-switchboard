/** Each incoming item's rhythm repeats unchanged; different arrivals get different patterns. */
export function rhythmForItem(item){
  if(item.alertRhythm?.version==='acoustic-item-rhythm-v1')return item.alertRhythm;
  const n=Math.max(0,Math.floor(item.arrivalIndex||0));let rank=n%105,first=1,second=2;
  outer:for(let a=1;a<15;a++)for(let b=a+1;b<16;b++){if(rank--===0){first=a;second=b;break outer;}}
  const cycleMs=2800+(n%7)*230;
  return {version:'acoustic-item-rhythm-v1',cycleMs,offsetsMs:[0,first*cycleMs/16,second*cycleMs/16]};
}
export function nextSignalPulse(item,after){
  const {cycleMs,offsetsMs}=rhythmForItem(item),anchor=item.offeredAt??item.arrivedAt??0;
  if(after<anchor)return anchor;
  const cycle=Math.floor((after-anchor)/cycleMs),base=anchor+cycle*cycleMs;
  const next=offsetsMs.find(offset=>base+offset>after);
  return next===undefined?base+cycleMs:base+next;
}
export function signalIsLit(item,now){
  const {cycleMs,offsetsMs}=rhythmForItem(item),elapsed=now-(item.offeredAt??now);
  if(elapsed<0)return false;const phase=elapsed%cycleMs;
  return offsetsMs.some(offset=>phase>=offset&&phase-offset<120);
}
export function shuffledBag(values,random=Math.random){const bag=[...values];for(let i=bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}return bag;}

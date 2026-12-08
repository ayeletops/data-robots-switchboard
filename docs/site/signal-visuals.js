import {rhythmForItem,signalAnchor,TOPIC_RHYTHMS} from './item-signal.js';
const FLASH_SECONDS=.22,MIN_FLASH_GAP_SECONDS=1.2;
const EMPTY={any:false,main:false,topics:[]};
/** Sample actual sound starts into slower visual pulses; audio scheduling is unchanged. */
export class SignalVisuals{
 constructor(){this.pulses=new Map();this.lastFlash=new Map();}
 clear(id=null){if(id===null){this.pulses.clear();this.lastFlash.clear();}else{this.pulses.delete(id);this.lastFlash.delete(id);}}
 record(item,pulse,audioAt,scheduledVoices){if(!scheduledVoices||audioAt-(this.lastFlash.get(item.id)??-Infinity)<MIN_FLASH_GAP_SECONDS-1e-6)return;this.lastFlash.set(item.id,audioAt);const r=rhythmForItem(item),phase=((pulse-signalAnchor(item,r))%r.cycleMs+r.cycleMs)%r.cycleMs,near=at=>Math.abs(at-phase)<.1,main=(r.mainOffsetsMs||r.offsetsMs).some(near),topics=(r.topicLayers||[]).filter(id=>(TOPIC_RHYTHMS[id]||[]).some(step=>near(step*r.cycleMs/16)));const list=this.pulses.get(item.id)||[];list.push({at:audioAt,main,topics});this.pulses.set(item.id,list);}
 at(id,audioTime){const list=this.pulses.get(id);if(!list)return EMPTY;const remaining=list.filter(p=>audioTime<p.at+FLASH_SECONDS);if(remaining.length)this.pulses.set(id,remaining);else this.pulses.delete(id);const active=remaining.filter(p=>p.at<=audioTime);if(!active.length)return EMPTY;return {any:true,main:active.some(p=>p.main),topics:[...new Set(active.flatMap(p=>p.topics))]};}
}
export function audibleContextTime(context,performanceNow){if(!context||context.state!=='running')return -Infinity;const stamp=context.getOutputTimestamp?.();if(stamp?.contextTime>0&&Number.isFinite(stamp.performanceTime))return Math.min(context.currentTime,stamp.contextTime+Math.max(0,performanceNow-stamp.performanceTime)/1000);return Math.max(0,context.currentTime-(context.outputLatency||context.baseLatency||0));}

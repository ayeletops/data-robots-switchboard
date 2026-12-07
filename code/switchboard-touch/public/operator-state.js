import {DEFAULT_ANSWER_WINDOW_SECONDS} from './answer-window.js';
import {assignGeneratedMainTopic} from './demo-topic.js';
import {tileColor} from './tile-color.js';
import * as E from './engine.js';
import {socketLayout,noteForArrival,CODEBOOK_REVISION} from './codebook.js?v=9';
import {rhythmForItem,RHYTHM_VERSION} from './item-signal.js';
import {sourceSound,SOUND_REVISION} from './source-sounds.js';
export {E};
export function createConsole(now,settings={}){return {version:2,board:E.createSession(now,{socketCount:26*(settings.slots||2),waitingMs:(settings.waiting||DEFAULT_ANSWER_WINDOW_SECONDS)*1000,socketOutlets:socketLayout(settings.slots||2)}),shifts:[],activeShiftId:null,mode:settings.mode||'simulated',codebookRevision:CODEBOOK_REVISION,sourceMeta:{soundPalette:settings.soundPalette||'drums',soundRevision:SOUND_REVISION}};}
export function transition(state,board){if(board===state.board)return state;const shift=state.activeShiftId;const events=board.events.map((e,i)=>i<state.board.events.length?e:{...e,shiftId:shift});return {...state,board:{...board,events}};}
export function setResponseWindow(state,waitingMs,now){
 if(!Number.isFinite(waitingMs)||waitingMs<=0)throw new Error('Invalid response window.');
 const board=state.board;
 if(board.endedAt!==null)return state;
 const items=board.items.map(item=>{
  if(item.status!=='pending')return item;
  const deadline=(item.offeredAt??item.readyAt)+waitingMs;
  const expiresAt=deadline;
  return expiresAt===item.expiresAt?item:{...item,expiresAt};
 });
 if(board.config.waitingMs===waitingMs&&!items.some((item,index)=>item!==board.items[index]))return state;
 return transition(state,E.tick({...board,config:{...board.config,waitingMs},items},now));
}
export function ingestItem(state,raw,now){raw=assignGeneratedMainTopic(raw);const sourceOrdinal=state.board.items.filter(i=>(i.outletId||i.outlet)===(raw.outletId||raw.outlet)).length;const sound=sourceSound(raw.outletId||raw.outlet,raw.soundPalette||state.sourceMeta.soundPalette||'drums');const board=E.ingest(state.board,{...raw,...noteForArrival(state.board.items.length),arrivalIndex:state.board.items.length,sourceOrdinal,soundPalette:sound.palette,soundInstrument:sound.instrument,alertRhythm:rhythmForItem({...raw,arrivalIndex:state.board.items.length})},now);return transition(state,board);}
export function startShift(state,now){if(state.activeShiftId)return state;const id=`${state.board.id}-operator-${state.shifts.length+1}`,inherited=state.board.items.filter(i=>['queued','pending','playing','processing'].includes(i.status)).map(i=>i.id);return {...state,activeShiftId:id,shifts:[...state.shifts,{id,number:state.shifts.length+1,startedAt:now,endedAt:null,inherited}],board:{...state.board,events:[...state.board.events,{id:state.board.events.length+1,type:'shift-started',at:now,shiftId:id}],updatedAt:Math.max(now,state.board.updatedAt)}};}
export function endShift(state,now){if(!state.activeShiftId)return state;const changed=transition(state,E.disconnect(state.board,now)),id=state.activeShiftId;return {...changed,activeShiftId:null,shifts:state.shifts.map(s=>s.id===id?{...s,endedAt:now}:s),board:{...changed.board,events:[...changed.board.events,{id:changed.board.events.length+1,type:'shift-ended',at:now,shiftId:id}],updatedAt:Math.max(now,changed.board.updatedAt)}};}
export function shiftSummary(state,id){const s=state.shifts.find(s=>s.id===id);if(!s)return null;const end=s.endedAt??Infinity,events=state.board.events.filter(e=>e.shiftId===id);return {...s,incoming:events.filter(e=>e.type==='arrival').length,heard:events.filter(e=>e.type==='caught').length,expired:events.filter(e=>e.type==='missed').length,interrupted:events.filter(e=>e.type==='interrupted').length,inheritedCount:s.inherited.length};}
export function restoreConsole(raw,now){const s=typeof raw==='string'?JSON.parse(raw):raw;if(s?.version!==2||!s.board||!Array.isArray(s.shifts))throw new Error('Unsupported console archive');const restored=E.restoreSession(s.board,now);return {...s,board:{...restored,events:restored.events.map((event,index)=>index<s.board.events.length?event:{...event,shiftId:s.activeShiftId??null})}};}

export function exportConsoleCsv(state,listenerId=null){
 const fields=['id','outlet','outletId','source','text','primaryCategory','primaryCategoryMethod','relatedTopics','analysisMethod','arrivedAt','offeredAt','selectedAt','playbackStartedAt','endedAt','status','reason','midi','name','alertRhythm','url','sourceOrdinal','soundPalette','soundInstrument','listenerOutcome','receivedByListener','heardByListener','demoKind','demoPaced','synthetic','generator','displayCategory','displayCategoryMethod'];
 const cell=value=>'"'+String(Array.isArray(value)?value.join(' | '):typeof value==='object'&&value?JSON.stringify(value):value??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"';
 const listenerNumber=event=>state.shifts.find(l=>l.id===event?.shiftId)?.number??'';
 const rows=listenerRecord(state,listenerId).items.map(({item,status})=>({...item,listenerOutcome:status,displayCategory:tileColor(item).category,displayCategoryMethod:tileColor(item).method,demoKind:item.raw?.generated?'generated-fictional-filler':item.raw?.demoPaced?'paced-publisher-headline':item.raw?.synthetic?'synthetic-exercise':'',demoPaced:Boolean(item.raw?.demoPaced),synthetic:Boolean(item.raw?.synthetic),generator:item.raw?.generator||'',receivedByListener:listenerNumber(state.board.events.find(e=>e.itemId===item.id&&e.type==='arrival')),heardByListener:listenerNumber(state.board.events.find(e=>e.itemId===item.id&&e.type==='caught'))}));
 return '\uFEFF'+[fields.join(','),...rows.map(item=>fields.map(k=>cell(item[k])).join(','))].join('\r\n');
}

export function nextExerciseIndex(state){const prefix=`exercise-${state.board.id}-`;return state.board.items.reduce((next,item)=>{if(!item.externalId.startsWith(prefix))return next;const n=Number(item.externalId.slice(prefix.length));return Number.isSafeInteger(n)&&n>=0?Math.max(next,n+1):next;},0);}

/** A handover changes the listener only. Items, slots, deadlines, intake cursors and queue persist. */
export function nextListener(state,now){
 let next=state;
 if(state.activeShiftId){const id=state.activeShiftId,at=Math.max(now,state.board.updatedAt);next={...state,activeShiftId:null,shifts:state.shifts.map(s=>s.id===id?{...s,endedAt:at,reason:'listener-handover'}:s),board:{...state.board,events:[...state.board.events,{id:state.board.events.length+1,type:'shift-ended',at,shiftId:id,reason:'listener-handover'}],updatedAt:at}};}
 return startShift(next,Math.max(now,next.board.updatedAt));
}
/** Queue pressure counts items beyond their own source's available tile capacity.
 * Preparing an item for a free tile is not backlog and must not flash the meter. */
export function backlogSummary(board){
 const sources=new Map(),layout=board.config.socketOutlets;
 for(const item of board.items){if(!['pending','playing','processing','queued'].includes(item.status))continue;const id=item.outletId||item.outlet;let counts=sources.get(id);if(!counts){counts={occupied:0,ready:0,preparing:0};sources.set(id,counts);}if(['pending','playing'].includes(item.status))counts.occupied++;else if(item.status==='queued')counts.ready++;else counts.preparing++;}
 const bySource={};let ready=0,preparing=0,sharedFree=Math.max(0,board.config.socketCount-[...sources.values()].reduce((n,c)=>n+c.occupied,0));
 for(const [id,counts] of sources){const free=layout?Math.max(0,layout.filter(source=>source===id).length-counts.occupied):sharedFree;const blocked=Math.max(0,counts.preparing-free),total=counts.ready+blocked;if(!layout)sharedFree=Math.max(0,sharedFree-counts.preparing);if(total)bySource[id]=total;ready+=counts.ready;preparing+=blocked;}
 return {total:ready+preparing,ready,preparing,bySource};
}
export function listenerRecord(state,listenerId=null){
 if(!listenerId)return {items:state.board.items.map(item=>({item,status:item.status})),summary:{incoming:state.board.items.length,heard:E.counts(state.board).caught,expired:E.counts(state.board).missed,interrupted:E.counts(state.board).interrupted,errors:E.counts(state.board).errors,inherited:0,handedOver:0}};
 const listener=state.shifts.find(s=>s.id===listenerId);if(!listener)return {items:[],summary:{incoming:0,heard:0,expired:0,interrupted:0,errors:0,inherited:0,handedOver:0}};
 const events=state.board.events.filter(e=>e.shiftId===listenerId),ids=new Set(listener.inherited),outcomes=new Map();
 const statuses={caught:'caught',missed:'missed',interrupted:'interrupted',error:'error'};
 for(const event of events){if(event.itemId)ids.add(event.itemId);if(statuses[event.type])outcomes.set(event.itemId,statuses[event.type]);}
 const items=state.board.items.filter(i=>ids.has(i.id)).map(item=>({item,status:outcomes.get(item.id)||(listener.endedAt!==null?'handed-over':item.status)}));
 return {listener,items,summary:{incoming:events.filter(e=>e.type==='arrival').length,heard:items.filter(i=>i.status==='caught').length,expired:items.filter(i=>i.status==='missed').length,interrupted:items.filter(i=>i.status==='interrupted').length,errors:items.filter(i=>i.status==='error').length,inherited:listener.inherited.length,handedOver:items.filter(i=>i.status==='handed-over').length}};
}
export function combinedRecordSummary(records){const unique=new Map(records.map(r=>[r.board.id,r]));return [...unique.values()].reduce((total,state)=>{const c=E.counts(state.board);return {incoming:total.incoming+c.total,heard:total.heard+c.caught,missed:total.missed+c.missed+c.interrupted,listeners:total.listeners+state.shifts.length};},{incoming:0,heard:0,missed:0,listeners:0});}

export function setSoundPalette(state,palette,now){const at=Math.max(now,state.board.updatedAt);const items=state.board.items.map(item=>['processing','queued','pending','playing'].includes(item.status)?{...item,soundPalette:palette,soundInstrument:sourceSound(item.outletId||item.outlet,palette).instrument}:item);return {...state,sourceMeta:{...state.sourceMeta,soundPalette:palette,soundRevision:SOUND_REVISION,soundPaletteChanges:[...(state.sourceMeta.soundPaletteChanges||[]),{at,palette,listenerId:state.activeShiftId}]},board:{...state.board,items,updatedAt:at}};}

/** Includes empty listeners and every saved stream; stream IDs disambiguate repeated numbers. */
export function listenerCatalog(records){const unique=new Map(records.map(record=>{const state=record.state||record;return [state.board.id,state];}));return [...unique.values()].flatMap(state=>state.shifts.map(listener=>({streamId:state.board.id,mode:state.mode,listener,summary:listenerRecord(state,listener.id).summary,current:listener.id===state.activeShiftId&&state.board.endedAt===null}))).sort((a,b)=>b.listener.startedAt-a.listener.startedAt||b.listener.id.localeCompare(a.listener.id));}

/** Upgrade unresolved calls only; completed records keep their original recorded rhythm. */
export function upgradeAlertRhythms(state,now){let changed=false;const items=state.board.items.map(item=>{if(!['processing','queued','pending','playing'].includes(item.status)||item.alertRhythm?.version===RHYTHM_VERSION)return item;changed=true;return {...item,alertRhythm:rhythmForItem({...item,alertRhythm:undefined})};});return changed?{...state,sourceMeta:{...state.sourceMeta,rhythmRevision:RHYTHM_VERSION,rhythmChangedAt:now},board:{...state.board,items}}:state;}

/** Repair only unresolved generated offers; real publisher framing and old outcomes stay intact. */
export function repairGeneratedTopics(state){let changed=false;const items=state.board.items.map(item=>{if(!['processing','queued','pending','playing'].includes(item.status))return item;const next=assignGeneratedMainTopic(item);if(next!==item)changed=true;return next;});return changed?{...state,board:{...state.board,items}}:state;}

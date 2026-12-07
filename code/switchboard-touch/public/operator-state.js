import * as E from './engine.js';
import {socketLayout,noteForArrival,CODEBOOK_REVISION} from './codebook.js?v=9';
import {rhythmForItem} from './item-signal.js';
export {E};
export function createConsole(now,settings={}){return {version:2,board:E.createSession(now,{socketCount:26*(settings.slots||2),waitingMs:(settings.waiting||30)*1000,socketOutlets:socketLayout(settings.slots||2)}),shifts:[],activeShiftId:null,mode:settings.mode||'simulated',codebookRevision:CODEBOOK_REVISION,sourceMeta:{}};}
export function transition(state,board){if(board===state.board)return state;const shift=state.activeShiftId;const events=board.events.map((e,i)=>i<state.board.events.length?e:{...e,shiftId:shift});return {...state,board:{...board,events}};}
export function setResponseWindow(state,waitingMs,now){
 if(!Number.isFinite(waitingMs)||waitingMs<=0)throw new Error('Invalid response window.');
 const board=state.board;
 if(board.endedAt!==null)return state;
 const items=board.items.map(item=>{
  if(item.status!=='pending')return item;
  const deadline=(item.offeredAt??item.readyAt)+waitingMs;
  const expiresAt=Math.min(item.expiresAt,deadline);
  return expiresAt===item.expiresAt?item:{...item,expiresAt};
 });
 if(board.config.waitingMs===waitingMs&&!items.some((item,index)=>item!==board.items[index]))return state;
 return transition(state,E.tick({...board,config:{...board.config,waitingMs},items},now));
}
export function ingestItem(state,raw,now){const board=E.ingest(state.board,{...raw,...noteForArrival(state.board.items.length),arrivalIndex:state.board.items.length,alertRhythm:rhythmForItem({arrivalIndex:state.board.items.length})},now);return transition(state,board);}
export function startShift(state,now){if(state.activeShiftId)return state;const id=`${state.board.id}-operator-${state.shifts.length+1}`,inherited=state.board.items.filter(i=>['queued','pending','playing','processing'].includes(i.status)).map(i=>i.id);return {...state,activeShiftId:id,shifts:[...state.shifts,{id,number:state.shifts.length+1,startedAt:now,endedAt:null,inherited}],board:{...state.board,events:[...state.board.events,{id:state.board.events.length+1,type:'shift-started',at:now,shiftId:id}],updatedAt:Math.max(now,state.board.updatedAt)}};}
export function endShift(state,now){if(!state.activeShiftId)return state;const changed=transition(state,E.disconnect(state.board,now)),id=state.activeShiftId;return {...changed,activeShiftId:null,shifts:state.shifts.map(s=>s.id===id?{...s,endedAt:now}:s),board:{...changed.board,events:[...changed.board.events,{id:changed.board.events.length+1,type:'shift-ended',at:now,shiftId:id}],updatedAt:Math.max(now,changed.board.updatedAt)}};}
export function shiftSummary(state,id){const s=state.shifts.find(s=>s.id===id);if(!s)return null;const end=s.endedAt??Infinity,events=state.board.events.filter(e=>e.shiftId===id);return {...s,incoming:events.filter(e=>e.type==='arrival').length,heard:events.filter(e=>e.type==='caught').length,expired:events.filter(e=>e.type==='missed').length,interrupted:events.filter(e=>e.type==='interrupted').length,inheritedCount:s.inherited.length};}
export function restoreConsole(raw,now){const s=typeof raw==='string'?JSON.parse(raw):raw;if(s?.version!==2||!s.board||!Array.isArray(s.shifts))throw new Error('Unsupported console archive');let next={...s,board:E.restoreSession(s.board,now)};if(s.activeShiftId){next={...next,activeShiftId:null,shifts:s.shifts.map(x=>x.id===s.activeShiftId?{...x,endedAt:now,reason:'page-reloaded'}:x)};}return next;}
export function exportConsoleCsv(state){const fields=['id','outlet','outletId','source','text','primaryCategory','primaryCategoryMethod','relatedTopics','analysisMethod','arrivedAt','offeredAt','selectedAt','playbackStartedAt','endedAt','status','reason','midi','name','alertRhythm','url'];const cell=value=>'"'+String(Array.isArray(value)?value.join(' | '):typeof value==='object'&&value?JSON.stringify(value):value??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"';return '\uFEFF'+[fields.join(','),...state.board.items.map(i=>fields.map(k=>cell(i[k])).join(','))].join('\r\n');}

export function nextExerciseIndex(state){const prefix=`exercise-${state.board.id}-`;return state.board.items.reduce((next,item)=>{if(!item.externalId.startsWith(prefix))return next;const n=Number(item.externalId.slice(prefix.length));return Number.isSafeInteger(n)&&n>=0?Math.max(next,n+1):next;},0);}

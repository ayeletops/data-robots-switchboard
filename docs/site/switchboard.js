import * as E from './engine.js?v=3';
import {classifyCategory} from './classification.js';
import {OUTLETS} from './outlets.js';
import {SOURCE_CODES,outletId,pulseOn,boardSummary,headphoneConnection,headphoneConnectionPath,headphoneCablePath} from './board-view.js?v=10';
import {createNarratorPanel} from './narrator-panel.js';
import {OUTLET_PITCHES,CATEGORY_PATTERNS,playNotificationSound} from './notification-sound.js';

const $ = id => document.getElementById(id);
const SOCKET_COUNT=20,SOCKET_COLUMNS=5;
const SVG_NS='http://www.w3.org/2000/svg';
const createSvgElement=(tag,attributes={})=>{const element=document.createElementNS(SVG_NS,tag);for(const [key,value]of Object.entries(attributes))element.setAttribute(key,String(value));return element;};
const cableOverlay=createSvgElement('svg',{class:'patch-cable cable-connection-overlay','aria-hidden':'true',preserveAspectRatio:'none'});
const cableOverlayGroup=createSvgElement('g',{class:'patch-cord cable-connection'});
for(const name of ['cord-shadow','cord-outline','cord-jacket','cord-shade','cord-ridge'])cableOverlayGroup.append(createSvgElement('path',{class:name}));
cableOverlay.append(cableOverlayGroup);cableOverlay.hidden=true;document.body.append(cableOverlay);
let cableDrag=null;
const CATEGORY = {
  'current-affairs':{name:'Current affairs',color:'#ff733e',pulse:2.4},
  politics:{name:'Politics',color:'#ffe45b',pulse:3.0},
  finance:{name:'Finance',color:'#62ec9c',pulse:3.7},
  'foreign-affairs':{name:'World',color:'#60d6f4',pulse:3.3},
  'science-tech':{name:'Science & tech',color:'#c7a0ff',pulse:4.1},
  environment:{name:'Environment',color:'#c8ee66',pulse:4.5},
  sport:{name:'Sport',color:'#ffa7d0',pulse:2.8},
  unclassified:{name:'Unclassified',color:'#fff1c1',pulse:4.0},
};
const EXAMPLES = [
  ['politics','ועדת הכנסת תתכנס מחר בבוקר לדיון נוסף בהצעת החוק. חברי הוועדה ביקשו לקבל פרטים נוספים לפני ההצבעה.'],
  ['finance','בנק ישראל פרסם היום נתונים חדשים על המשק. כלכלנים מעריכים כי השפעת ההחלטה תורגש בהדרגה בחודשים הקרובים.'],
  ['environment','תחזית מזג האוויר: מחר צפויה ירידה בטמפרטורות וגשם מקומי בצפון הארץ. הנהגים מתבקשים לנהוג בזהירות.'],
  ['foreign-affairs','מנהיגי המדינות נפגשים היום לדיונים. בהודעה משותפת נמסר כי השיחות יימשכו גם מחר, וטרם הושג הסכם.'],
  ['science-tech','חוקרים הציגו מערכת חדשה לניתוח מידע. לדבריהם, יידרשו מחקרים נוספים לפני שניתן יהיה להשתמש בה באופן נרחב.'],
  ['sport','המשחק המרכזי יחל הערב בשעה שמונה. מאמן הקבוצה אמר כי ההרכב הסופי ייקבע רק לאחר האימון האחרון.'],
  ['current-affairs','עומסי תנועה מורגשים כעת בכבישים המרכזיים. המשטרה ממליצה לנהגים לבחור בדרכים חלופיות ולהתעדכן בהנחיות.'],
  ['politics','הישיבה נמשכת: נציגי הסיעות מנהלים שיחות בניסיון להגיע להסכמות. הודעה נוספת תימסר בהמשך הערב.'],
  ['science-tech','צוות המחקר דיווח על התקדמות בניסוי. תוצאות ראשוניות פורסמו היום, אך הבדיקה עדיין לא הסתיימה.'],
  ['finance','נתוני המסחר: המדדים ננעלו במגמה מעורבת. המשקיעים ממתינים לפרסום הדוחות הצפוי במהלך השבוע הקרוב.'],
];
const STORAGE='data-robots-switchboard-session-v1';
const ARCHIVE_PREFIX='data-robots-switchboard-archive-v1:';
let settings={mode:'simulated',voice:'auto',waiting:25,interval:6,ring:'medium',sound:'radar',backlog:false,feeds:['ynet','n12','walla','maariv','channel14']};
let session=null,running=false,starting=false,localHealth=null,cloudHealth=null,voices=[],storageOK=true;
let audioContext=null,currentAudio=null,currentUtterance=null,playGeneration=0,activeStarted=0,temporaryAudioUrl=null;
let feedSeen=new Map(),feedFirst=true,fetching=null,nextPoll=0,nextExample=0,exampleIndex=0,captureCursor=0;
let savedInputMeta={},ledgerSessionId=null,recordingMeta=null,sessionSettings=null;
let preparationQueue=[],preparing=0,audioCache=new Map(),imported=[],importStart=0;
const preparationControllers=new Set();
const pad=n=>String(n).padStart(2,'0');
const seconds=t=>`${pad(Math.floor(t/60))}:${pad(Math.floor(t%60))}`;
const notify=message=>{$('notice').textContent=message;$('notice-live').textContent=message;$('notice-button').hidden=!message;$('notice-button').setAttribute('aria-label',message?`System message: ${message}`:'Open system message');};
const category=k=>CATEGORY[k]||CATEGORY.unclassified;
// BEGIN SOURCE ADAPTERS — pure helpers also exercised by integration tests.
const sourcePulse=outlet=>/ynet|yedioth|ידיעות/i.test(outlet||'')?'single':/walla|וואלה/i.test(outlet||'')?'double':/hayadan|הידען/i.test(outlet||'')?'long':/n12|channel2|mako|חדשות 12/i.test(outlet||'')?'triple':/haaretz|הארץ/i.test(outlet||'')?'shortlong':'slow';
function sourceTimestamp(value){
  if(typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=8.64e15)return value;
  if(typeof value!=='string'||!value.trim())return null;
  const number=Number(value);if(Number.isFinite(number)&&number>=0&&number<=8.64e15)return number;
  const parsed=Date.parse(value);return Number.isFinite(parsed)&&parsed>=0?parsed:null;
}
function captureNotification(record,index=0){
  const n=record.notification||record.payload||record;
  if(n.selectable===false||n.isGroupSummary||n.eventType==='removed')return null;
  const body=n.bigText||n.text||n.body||'';
  const text=[n.title,body].filter(Boolean).map(String).filter((part,i,list)=>i===0||part!==list[0]).join('. ').trim();
  if(!text)return null;
  const classification=classifyCategory(text),published=sourceTimestamp(n.postedAt??n.postTime??n.publishedAt);
  return {externalId:String(n.externalId||n.key||n.notificationKey||n.id||record.cursor||n.eventId||index),source:n.simulated||n.inputKind==='simulated'||n.source==='simulated'?'simulated':n.inputKind==='rss'||n.source==='rss'?'rss':'push',outlet:String(n.outlet||n.sourceName||n.packageName||n.package||'Android news app'),text,title:n.title?String(n.title):undefined,category:n.category||classification.category,publishedAt:published===null?undefined:new Date(published).toISOString(),url:n.url||undefined,raw:{originalRecord:record,categoryMethod:classification.categoryMethod}};
}
function feedFingerprint(item){return JSON.stringify([item.title,item.text,item.body,item.category,item.url,item.publishedAt]);}
function recordingItems(rows){
  const timed=rows.map((record,index)=>{const n=record.notification||record.payload||record;return {record,index,time:sourceTimestamp(record.arrivedAt??record.capturedAt??record.receivedAt??record.postTime??n.arrivedAt??n.capturedAt??n.postedAt??n.postTime??n.publishedAt)};});
  const validTimes=timed.map(r=>r.time).filter(t=>t!==null);const first=validTimes.length?Math.min(...validTimes):0;
  return timed.map(({record,index,time})=>{const raw=captureNotification(record,index);return raw?{offset:Math.max(0,(time??first)-first),raw:{...raw,raw:{...raw.raw,replay:true}}}:null;}).filter(Boolean).sort((a,b)=>a.offset-b.offset);
}
// END SOURCE ADAPTERS
const active=()=>session?.items.find(item=>item.id===session.activeId);
const heVoice=()=>voices.find(v=>/^he(?:[-_]|$)/i.test(v.lang));

function save(){
  if(!session)return;
  try{const record=JSON.stringify({session,settings:sessionSettings||settings,sourceMeta:savedInputMeta});localStorage.setItem(ARCHIVE_PREFIX+session.id,record);localStorage.setItem(STORAGE,record);}
  catch{storageOK=false;notify('Browser storage is unavailable or full. Export the session before leaving this screen.');}
}
function archiveCurrent(){if(!session)return true;try{localStorage.setItem(ARCHIVE_PREFIX+session.id,JSON.stringify({session,settings:sessionSettings||settings,sourceMeta:savedInputMeta}));return true;}catch{storageOK=false;notify('The previous session could not be archived because browser storage is full. Export it before clearing it or starting again.');return false;}}
function currentRecord(){return session?{session,settings:sessionSettings||settings,sourceMeta:savedInputMeta}:null;}
function selectedRecord(){if(!ledgerSessionId||ledgerSessionId===session?.id)return currentRecord();try{return JSON.parse(localStorage.getItem(ARCHIVE_PREFIX+ledgerSessionId)||'null');}catch{return null;}}
function sessionRecords(){const records=new Map();try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith(ARCHIVE_PREFIX)){const record=JSON.parse(localStorage.getItem(key)||'null');if(record?.session?.id)records.set(record.session.id,record);}}}catch{storageOK=false;}if(session)records.set(session.id,currentRecord());return [...records.values()].sort((a,b)=>b.session.startedAt-a.session.startedAt);}
function refreshSessionPicker(){const picker=$('log-session');picker.replaceChildren();for(const record of sessionRecords()){const option=document.createElement('option');option.value=record.session.id;option.textContent=`${new Date(record.session.startedAt).toLocaleString()} · ${record.session.items.length} items${record.session.id===session?.id?' · latest':''}`;picker.append(option);}if(!ledgerSessionId||!Array.from(picker.options).some(x=>x.value===ledgerSessionId))ledgerSessionId=session?.id||picker.options[0]?.value||null;if(ledgerSessionId)picker.value=ledgerSessionId;}
function update(next){if(next!==session){session=next;for(const [id,audio] of audioCache){const item=session?.items.find(x=>x.id===id);if(!item||!['queued','pending','playing'].includes(item.status)){if(audio.url)URL.revokeObjectURL(audio.url);audioCache.delete(id);}}save();}render();}
function snapshot(record=selectedRecord()){return record?{...record.session,presentation:{...record.settings,sourceMeta:record.sourceMeta,exportedAt:new Date().toISOString(),meaningOfHeard:'Audio playback completed; comprehension is not measured.',meaningOfMissed:'Expired or abandoned (interrupted) in summary; detailed statuses remain separate.',meaningOfWaiting:'Ready items queued outside the offered sockets.',cableMeaning:'Drag the orange headphone cord to a lit socket, or select the socket directly. One cord follows the currently playing socket and rests unplugged afterward; connection history remains only in the log.'}}:null;}
function download(name,type,content){const u=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);}

for(let i=0;i<SOCKET_COUNT/SOCKET_COLUMNS;i++){const module=document.createElement('div');module.className='socket-module';module.setAttribute('role','group');module.setAttribute('aria-label',`Socket bank ${i+1}`);$('sockets').append(module);}
for(let i=0;i<SOCKET_COUNT;i++){
  const button=document.createElement('button');button.className='socket-cell';button.dataset.socket=i;button.setAttribute('aria-label',`Socket ${i+1}, empty`);
  button.innerHTML=`<span class="lamp" aria-hidden="true"></span><span class="jack" aria-hidden="true"></span><span class="socket-meta sr-only">OPEN LINE</span><span class="call-timer" aria-hidden="true"></span>`;
  button.addEventListener('click',()=>selectSocket(i));$('sockets').children[Math.floor(i/SOCKET_COLUMNS)].append(button);
}
for(const pattern of CATEGORY_PATTERNS){const span=document.createElement('span');span.textContent=`${pattern.name} ${pattern.code}`;span.title=pattern.label;$('category-legend').append(span);const option=document.createElement('option');option.value=pattern.id;option.textContent=`${pattern.name} · ${pattern.label}`;$('test-sound-category').append(option);}
$('outlet-legend').append(Object.assign(document.createElement('strong'),{textContent:'OUTLET / PITCH / BLINK'}));
for(const outlet of OUTLETS){const span=document.createElement('span');const code=SOURCE_CODES.find(x=>x.id===outlet.id)?.code||'.',pitch=OUTLET_PITCHES.find(x=>x.id===outlet.id);span.textContent=`${outlet.displayName} ${pitch?.label||'neutral'} ${code.replaceAll('.','·').replaceAll('-','—')}`;$('outlet-legend').append(span);const option=document.createElement('option');option.value=outlet.id;option.textContent=`${outlet.displayName} · ${pitch?.label||'neutral'}`;$('test-sound-outlet').append(option);}
for(const outlet of OUTLETS){const label=document.createElement('label'),input=document.createElement('input'),name=document.createElement('span'),status=document.createElement('small');input.type='checkbox';input.value=outlet.id;input.disabled=!outlet.rssAvailable;input.checked=outlet.rssAvailable&&settings.feeds.includes(outlet.id);name.textContent=outlet.displayName;status.textContent=outlet.rssAvailable?'RSS available':outlet.rssStatus==='blocked'?'RSS blocked · push capture not yet verified':'RSS not connected · push capture not yet verified';label.append(input,name,status);$('feed-choices').append(label);}
$('outlet-status-help').textContent='Selected outlets: ynet, N12, Haaretz, Walla, Maariv, Channel 14, Channel 13. Only verified RSS connections can be enabled here. All phone-push connections still require a configured publisher app.';
for(let i=0;i<32;i++){const bar=document.createElement('i');bar.style.setProperty('--d',`${(i%7)*-.13}s`);bar.style.setProperty('--h',`${7+(Math.sin(i*1.7)+1)*13}px`);$('wave').append(bar);}

function render(){
  const now=Date.now(),c=session?E.counts(session):{total:0,caught:0,missed:0,pending:0,processing:0,queued:0},summary=boardSummary(session);
  $('incoming-count').textContent=pad(summary.received);$('caught-count').textContent=pad(summary.heard);$('missed-count').textContent=pad(summary.missed);$('log-count').textContent=c.total;
  $('backlog-count').textContent=String(summary.queued);$('backlog-fill').style.width=`${Math.min(100,summary.queued/24*100)}%`;$('backlog-meter').setAttribute('aria-valuenow',String(Math.min(24,summary.queued)));$('backlog-meter').setAttribute('aria-valuetext',`${summary.queued} ready items waiting outside the sockets; ${summary.offered} offered, ${summary.processing} preparing, ${summary.listening} playing. Scale zero to24; count remains exact above24.`);
  $('waiting-count').textContent=running?`${c.pending} waiting${c.processing?` · ${c.processing} becoming voice`:''}`:session?.endedAt?`${c.pending} left waiting · session ended`:'No active calls';
  $('start-button').hidden=running;$('start-button').disabled=starting;$('end-button').hidden=!running;$('settings-button').disabled=running||starting;$('narrator-button').disabled=running||starting;$('reset-button').disabled=starting;
  $('start-button').setAttribute('aria-label',session&&!session.endedAt?'Continue session':session?'New session':'Begin listening');
  $('power-lamp').classList.toggle('on',running);$('power-label').textContent=running?'ON AIR':'STANDBY';$('session-indicator').classList.toggle('on',running);
  $('session-status').textContent=running?'Session in progress':session?.endedAt?'Session ended · your record is saved':session?'Saved session · ready to continue':'Ready for a new session';
  const kind=settings.mode==='rss'?'LIVE RSS · HEADLINES':settings.mode==='push'?'ANDROID · APP NOTIFICATIONS':settings.mode==='recording'?'RECORDING · TIMED REPLAY':'REHEARSAL · SIMULATED';
  $('source-badge').textContent=kind;
  const current=active();
  for(const button of $('sockets').querySelectorAll('.socket-cell')){
    const socket=Number(button.dataset.socket),item=running?session?.items.find(x=>x.socket===socket&&['pending','playing'].includes(x.status)):null;
    button.classList.toggle('live',item?.status==='pending');button.classList.toggle('playing',item?.status==='playing');
    button.classList.toggle('lamp-on',Boolean(item&&(item.status==='playing'||pulseOn(item.outlet,now,item.offeredAt||item.readyAt||0))));button.dataset.pulse=sourcePulse(item?.outlet);
    const remaining=item?.status==='pending'?Math.max(0,(item.expiresAt-now)/session.config.waitingMs)*100:0;
    button.style.setProperty('--remaining',`${remaining}%`);
    button.querySelector('.socket-meta').textContent=item?item.status==='playing'?'CONNECTED':category(item.category).name.toUpperCase():'OPEN LINE';
    button.setAttribute('aria-label',item?`Socket ${socket+1}, ${category(item.category).name}, ${item.outlet}, ${item.status==='playing'?'connected':`waiting, ${Math.ceil(Math.max(0,item.expiresAt-now)/1000)} seconds to answer`}`:`Socket ${socket+1}, empty`);
    button.setAttribute('aria-pressed',String(item?.status==='playing'));
  }
  $('disconnect').disabled=!current;$('wave').classList.toggle('active',Boolean(current?.playbackStartedAt));
  $('playback-label').textContent=current?(current.playbackStartedAt?'CONNECTED':'CONNECTING'):'DISCONNECTED';
  $('channel-label').textContent=current?`LINE ${pad(current.socket+1)}`:'—';
  $('elapsed').textContent=current?.playbackStartedAt?seconds((now-current.playbackStartedAt)/1000):'00:00';
  if(current){$('monitor-copy').textContent='Listen. Other calls are still arriving.';$('monitor-source').textContent=current.outlet;}
  else{$('monitor-copy').innerHTML=running?'A lit socket is an invitation.<br>Choose a line to listen.':'Put on your headphones.<br>Choose what gets through.';$('monitor-source').textContent='';}
  const p=currentAudio?.duration&&Number.isFinite(currentAudio.duration)?currentAudio.currentTime/currentAudio.duration*100:0;
  $('playback-progress').firstElementChild.style.width=`${p}%`;
  updatePatchCable(current);
  if($('ledger').open)renderLog();
}

function updatePatchCable(current){
  const cable=$('patch-cable'),board=cable.parentElement.getBoundingClientRect();if(!board.width||!board.height)return;
  cable.setAttribute('viewBox',`0 0 ${board.width} ${board.height}`);
  const connection=headphoneConnection(session,running),to={x:board.width/2,y:board.height/2-14};
  let group=cable.querySelector('.patch-cord');
  if(!group){
    group=createSvgElement('g',{class:'patch-cord headphone-cord'});
    for(const name of ['cord-shadow','cord-outline','cord-jacket','cord-shade','cord-ridge'])group.append(createSvgElement('path',{class:name}));
    cable.replaceChildren(group);
  }
  group.dataset.active=String(Boolean(connection));cable.dataset.socket=connection?String(connection.socket):'unplugged';
  const d=headphoneCablePath({to,width:board.width,height:board.height,centered:true});for(const path of group.querySelectorAll(':scope > path'))path.setAttribute('d',d);
  cable.removeAttribute('hidden');
  if(cableDrag)drawCableConnection(cableDrag.endpoint);
  else if(connection)drawCableConnection(socketCenter(connection.socket));
  else cableOverlay.hidden=true;
}

function cableOrigin(){
  const rect=$('patch-cable').parentElement.getBoundingClientRect();
  return {x:rect.left+rect.width/2,y:rect.bottom};
}
function socketCenter(index){
  const jack=document.querySelector(`.socket-cell[data-socket="${index}"] .jack`);
  if(!jack)return null;
  const rect=jack.getBoundingClientRect();
  return {x:rect.left+rect.width/2,y:rect.top+rect.height/2};
}
function drawCableConnection(endpoint){
  if(!endpoint){cableOverlay.hidden=true;return;}
  const origin=cableOrigin();
  cableOverlay.setAttribute('viewBox',`0 0 ${window.innerWidth} ${window.innerHeight}`);
  const path=headphoneConnectionPath(origin,endpoint);
  for(const element of cableOverlayGroup.querySelectorAll(':scope > path'))element.setAttribute('d',path);
  cableOverlay.hidden=false;
}
function socketUnderPointer(x,y){return document.elementFromPoint(x,y)?.closest('.socket-cell')||null;}
function moveCableDrag(event){
  if(!cableDrag||event.pointerId!==cableDrag.pointerId)return;
  const socket=socketUnderPointer(event.clientX,event.clientY),index=socket?Number(socket.dataset.socket):null;
  const target=socket&&running&&session?.items.some(item=>item.socket===index&&item.status==='pending')?socket:null;
  cableDrag.target?.classList.remove('cable-target');
  target?.classList.add('cable-target');
  cableDrag.target=target;
  cableDrag.endpoint=target?socketCenter(index):{x:event.clientX,y:event.clientY};
  drawCableConnection(cableDrag.endpoint);
}
function endCableDrag(event,drop){
  if(!cableDrag||event.pointerId!==cableDrag.pointerId)return;
  const target=drop?socketUnderPointer(event.clientX,event.clientY):null;
  const socket=target?Number(target.dataset.socket):null;
  cableDrag.target?.classList.remove('cable-target');
  cableDrag=null;
  headphonePanel.classList.remove('dragging');
  if(Number.isInteger(socket)){
    if(!running||!session)selectSocket(socket);
    else if(!session.items.some(item=>item.socket===socket&&item.status==='pending'))notify('Choose a lit socket with a waiting call.');
    else selectSocket(socket);
  }
  updatePatchCable(active());
}

const headphonePanel=document.querySelector('.headphone-panel');
headphonePanel.setAttribute('aria-label','Orange cable. Drag to a lit socket to connect; sockets are also selectable.');
headphonePanel.addEventListener('pointerdown',event=>{
  if(cableDrag||!event.isPrimary||(event.pointerType==='mouse'&&event.button!==0))return;
  event.preventDefault();
  cableDrag={pointerId:event.pointerId,endpoint:{x:event.clientX,y:event.clientY},target:null};
  headphonePanel.classList.add('dragging');
  headphonePanel.setPointerCapture(event.pointerId);
  drawCableConnection(cableDrag.endpoint);
});
headphonePanel.addEventListener('pointermove',moveCableDrag);
headphonePanel.addEventListener('pointerup',event=>endCableDrag(event,true));
headphonePanel.addEventListener('pointercancel',event=>endCableDrag(event,false));
headphonePanel.addEventListener('lostpointercapture',event=>endCableDrag(event,false));

function bell(level,topic,outlet){
  if(settings.ring==='off')return;
  playNotificationSound(audioContext,{outlet,category:topic,level:level||settings.ring,style:settings.sound});
}
async function checkHealth(){
  const result=await Promise.allSettled([
    fetch('https://switchboard-web-eight.vercel.app/api/health').then(r=>r.ok?r.json():null),
    fetch('https://switchboard-web-eight.vercel.app/api/local-health').then(r=>r.ok?r.json():null)
  ]);
  cloudHealth=result[0].status==='fulfilled'?result[0].value:null;localHealth=result[1].status==='fulfilled'?result[1].value:null;
  refreshVoices();
}
function refreshVoices(){
  voices=window.speechSynthesis?.getVoices()||[];
  const choices=[];if(localHealth?.voiceConfigured)choices.push('Carmit · Mac Hebrew voice · temporary test narrator');if(cloudHealth?.voice?.configured)choices.push(`ElevenLabs · ${settings.narrator?.name||'select a narrator'}`);if(heVoice())choices.push(`Device: ${heVoice().name}`);
  $('voice-status').textContent=choices.length?choices.join(' · '):'No Hebrew voice connected yet. Run the Mac bridge, enable a Hebrew device voice, or configure ElevenLabs on the server.';
}
window.speechSynthesis?.addEventListener('voiceschanged',refreshVoices);
function chosenEngine(){
  if(settings.voice!=='auto')return settings.voice;
  if(localHealth?.voiceConfigured)return 'local';if(cloudHealth?.voice?.configured)return 'cloud';if(heVoice())return 'device';return null;
}
async function chooseNarrator(selection){
  if(running||starting)throw new Error('End the current session before changing narrator.');
  if(selection?.engine!=='cloud'||!selection.voiceId)throw new Error('Choose an available account voice.');
  stopPlayback();
  if(session&&!session.endedAt)update(E.endSession(session,Date.now()));
  settings={...settings,voice:'cloud',narrator:{engine:'cloud',voiceId:selection.voiceId,name:selection.name}};
  try{localStorage.setItem('data-robots-switchboard-settings-v1',JSON.stringify(settings));}catch{notify('Narrator selected for this tab; browser settings could not be saved.');}
  $('voice-mode').value='cloud';render();notify(`${selection.name} selected for new sessions.`);
}
async function auditionNarrator(selection,text){
  if(running||starting)throw new Error('End the current session before auditioning a narrator.');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);
  try{
    const response=await fetch('https://switchboard-web-eight.vercel.app/api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,voiceId:selection.voiceId,language:'he'}),signal:controller.signal});
    if(!response.ok){const details=await response.json().catch(()=>({}));throw new Error(details.error||'Narrator audition could not be generated.');}
    const blob=await response.blob();if(!blob.size||!blob.type.startsWith('audio/'))throw new Error('The narrator service returned no playable audio.');
    const url=URL.createObjectURL(blob);try{playReady({engine:'cloud',url,temporary:true});}catch(error){URL.revokeObjectURL(url);throw error;}
  }finally{clearTimeout(timer);}
}
async function getAudio(text,ownerSignal){
  const engine=chosenEngine();
  if(!engine)throw new Error('No Hebrew voice is connected. Open Setup to choose a working voice engine.');
  if(engine==='device'){if(!heVoice())throw new Error('This browser has no Hebrew voice. Use the Mac bridge or ElevenLabs.');return {engine,text};}
  const endpoint=engine==='local'?'https://switchboard-web-eight.vercel.app/api/local-voice':'https://switchboard-web-eight.vercel.app/api/voice';
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);
  const abort=()=>controller.abort();if(ownerSignal?.aborted)controller.abort();else ownerSignal?.addEventListener('abort',abort,{once:true});
  try{const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,language:'he',...(engine==='cloud'&&settings.narrator?.voiceId?{voiceId:settings.narrator.voiceId}:{})}),signal:controller.signal});
    if(!r.ok){const details=await r.json().catch(()=>({}));throw new Error(details.error||`${engine==='local'?'Mac':'Cloud'} voice unavailable (${r.status}).`);}
    const blob=await r.blob();if(!blob.size||!blob.type.startsWith('audio/'))throw new Error('The voice service did not return playable audio.');
    return {engine,url:URL.createObjectURL(blob)};
  }finally{clearTimeout(timer);ownerSignal?.removeEventListener('abort',abort);}
}
function stopPlayback(){playGeneration++;if(temporaryAudioUrl){URL.revokeObjectURL(temporaryAudioUrl);temporaryAudioUrl=null;}if(currentAudio){currentAudio.pause();currentAudio.onended=null;currentAudio.onerror=null;currentAudio=null;}if(window.speechSynthesis)window.speechSynthesis.cancel();currentUtterance=null;}
function soundStarted(id){if(session)update(E.playbackStarted(session,id,Date.now()));}
function soundEnded(id,generation){if(generation!==playGeneration||!session)return;currentAudio=null;currentUtterance=null;update(E.finish(session,id,Date.now()));}
function soundFailed(id,generation,error){if(generation!==playGeneration||!session)return;stopPlayback();update(E.audioError(session,id,error||'Audio playback failed',Date.now()));notify(error||'Audio could not play. This is logged as a technical error.');}
function playReady(prepared,id=null){
  stopPlayback();const generation=playGeneration;if(prepared.temporary&&prepared.url)temporaryAudioUrl=prepared.url;const releaseTemporary=()=>{if(prepared.temporary&&temporaryAudioUrl===prepared.url){URL.revokeObjectURL(prepared.url);temporaryAudioUrl=null;}};
  if(prepared.engine==='device'){
    const utterance=new SpeechSynthesisUtterance(prepared.text);utterance.voice=heVoice();utterance.lang='he-IL';utterance.rate=.96;currentUtterance=utterance;
    utterance.onstart=()=>{if(id&&generation===playGeneration)soundStarted(id);};utterance.onend=()=>{if(id)soundEnded(id,generation);};utterance.onerror=e=>{if(id&&e.error!=='canceled'&&e.error!=='interrupted')soundFailed(id,generation,`Device voice: ${e.error}`);};
    window.speechSynthesis.speak(utterance);
  }else{
    const player=new Audio(prepared.url);currentAudio=player;player.preload='auto';player.onplaying=()=>{if(id&&generation===playGeneration)soundStarted(id);};player.onended=()=>{if(id)soundEnded(id,generation);else if(generation===playGeneration)currentAudio=null;releaseTemporary();};player.onerror=()=>{if(id)soundFailed(id,generation,'Audio decoding or playback failed.');else notify('Narrator audition could not be decoded or played.');releaseTemporary();};
    player.play().catch(()=>{if(id)soundFailed(id,generation,'The TV browser blocked audio. Touch Begin or test the voice and try a new session.');else notify('The browser blocked audio. Tap the voice test or narrator audition again.');releaseTemporary();});
  }
}
function selectSocket(index){
  if(!running||!session){notify('Begin a session first, then touch a lit socket.');return;}
  const item=session.items.find(x=>x.socket===index&&x.status==='pending');if(!item)return;
  const prepared=audioCache.get(item.id);if(!prepared){notify('This item’s cached audio is unavailable.');update(E.audioError(session,item.id,'Audio cache unavailable',Date.now()));return;}
  stopPlayback();update(E.connect(session,index,Date.now()));if(session.activeId===item.id)playReady(prepared,item.id);
}
function receive(raw){
  if(!running||!session)return;
  try{const before=session.items.length;update(E.ingest(session,raw,Date.now()));if(session.items.length>before){preparationQueue.push(session.items.at(-1).id);prepareNext();}}
  catch(error){notify(`Could not read notification: ${error.message}`);}
}
function prepareNext(){
  while(preparing<2&&preparationQueue.length){
    const id=preparationQueue.shift(),owner=session?.id,item=session?.items.find(x=>x.id===id&&x.status==='processing');if(!item)continue;preparing++;
    const controller=new AbortController();preparationControllers.add(controller);
    getAudio(item.text,controller.signal).then(prepared=>{
      if(!session||session.id!==owner||session.endedAt||!running){if(prepared.url)URL.revokeObjectURL(prepared.url);return;}
      audioCache.set(id,prepared);update(E.audioReady(session,id,Date.now()));if(['pending','queued'].includes(session.items.find(x=>x.id===id)?.status))bell(item.ringLevel,item.category,item.outlet);
    }).catch(error=>{if(session?.id===owner&&!session.endedAt&&running){update(E.audioError(session,id,error.message||'Voice preparation failed',Date.now()));notify(error.message||'Voice preparation failed.');}}).finally(()=>{preparationControllers.delete(controller);preparing--;prepareNext();});
  }
}

async function pollFeeds(){
  if(fetching||!running||settings.mode!=='rss')return;const owner=session.id,requestId=Symbol();fetching=requestId;
  try{const response=await fetch(`https://switchboard-web-eight.vercel.app/api/feeds?sources=${settings.feeds.join(',')}`);const data=await response.json();if(!session||session.id!==owner||!running||settings.mode!=='rss')return;if(!response.ok)throw new Error(data.error||'RSS service unavailable');
    const items=data.items||[];const failed=(data.sources||[]).filter(s=>!s.ok);const ok=(data.sources||[]).filter(s=>s.ok);
    $('feed-status').textContent=`RSS checked ${new Date().toLocaleTimeString()} · ${ok.map(s=>s.name).join(', ')}${failed.length?` · ${failed.map(s=>s.name).join(', ')} unavailable`:''}`;
    const isFirst=feedFirst;feedFirst=false;
    if(isFirst){savedInputMeta.baseline={at:new Date().toISOString(),count:items.length,items,meaning:'Pre-existing RSS headlines; not new phone notifications or visitor misses'};}
    const newItems=items.filter(x=>!feedSeen.has(x.id)||feedSeen.get(x.id)!==feedFingerprint(x));items.forEach(x=>feedSeen.set(x.id,feedFingerprint(x)));savedInputMeta.feedVersions=Object.fromEntries(feedSeen);save();
    if(isFirst&&!settings.backlog){notify(`Live baseline established from ${items.length} existing headlines. Waiting for newly observed RSS entries.`);return;}
    const ordered=newItems.sort((a,b)=>Date.parse(a.publishedAt||0)-Date.parse(b.publishedAt||0));
    const selected=ordered;
    for(const x of selected){receive({externalId:x.id,source:'rss',outlet:x.sourceName,text:x.title||x.text,category:x.category||'unclassified',title:x.title,publishedAt:x.publishedAt||undefined,url:x.url||undefined,raw:{...x,arrivalContext:isFirst?'startup-backlog':'newly-observed-feed-entry',classificationNote:'Publisher category or keyword baseline; may be incorrect.'}});}
    if(isFirst&&settings.backlog)notify('Showing existing RSS headlines as startup backlog, with their original publication times. New entries continue live.');
  }catch(error){if(session?.id===owner&&running){$('feed-status').textContent=`Feed unavailable · ${error.message} · retrying in 30 seconds`;notify('The live feed is unavailable. The demo has not silently switched to simulated content.');}}
  finally{if(fetching===requestId)fetching=null;}
}
async function pollCapture(){
  if(fetching||!running||settings.mode!=='push')return;const owner=session.id,requestId=Symbol();fetching=requestId;
  try{const r=await fetch(`https://switchboard-web-eight.vercel.app/api/capture?after=${captureCursor}`);const data=await r.json();if(!session||session.id!==owner||!running||settings.mode!=='push')return;if(!r.ok)throw new Error(data.error||'Pair this screen with the local Android bridge first.');
    const first=feedFirst;feedFirst=false;if(first&&!settings.backlog){captureCursor=data.latestCursor??data.nextCursor??0;savedInputMeta.captureBaseline={at:new Date().toISOString(),cursor:captureCursor,meaning:'Bridge records before the session; excluded from the visitor score'};savedInputMeta.captureCursor=captureCursor;save();$('feed-status').textContent='Android bridge connected · waiting for new app notifications';return;}
    savedInputMeta.captureEvents=savedInputMeta.captureEvents||[];
    for(const x of data.events||[]){savedInputMeta.captureEvents.push(x);const raw=captureNotification(x);if(raw)receive(raw);}
    captureCursor=data.nextCursor??captureCursor;savedInputMeta.captureCursor=captureCursor;save();$('feed-status').textContent=`Android capture connected · received through record ${captureCursor}`;
  }catch(error){if(session?.id===owner&&running){$('feed-status').textContent=`Android bridge · ${error.message}`;notify('Actual app capture requires the Android collector and paired local bridge. RSS remains available in Setup.');}}
  finally{if(fetching===requestId)fetching=null;}
}

async function start(){
  if(running||starting)return;stopPlayback();starting=true;render();notify('');
  try{
  try{const Context=window.AudioContext||window.webkitAudioContext;if(Context){audioContext=audioContext||new Context();await audioContext.resume();}window.speechSynthesis?.resume();}catch{}
  await checkHealth();
  if(!chosenEngine()){notify('Connect a Hebrew voice before beginning. Open Setup and use Test Hebrew voice.');$('settings').showModal();return;}
  if(!session||session.endedAt){
    if(!archiveCurrent())return;
    for(const a of audioCache.values())if(a.url)URL.revokeObjectURL(a.url);audioCache.clear();
    session=E.createSession(Date.now(),{socketCount:SOCKET_COUNT,waitingMs:settings.waiting*1000});sessionSettings={...settings,feeds:[...settings.feeds]};savedInputMeta={inputKind:settings.mode,startedAt:new Date().toISOString(),ringMapping:'Outlet pitch plus category rhythm; operator-selected level; no importance ranking',soundMapping:{outlets:OUTLET_PITCHES,categories:CATEGORY_PATTERNS},...(settings.mode==='recording'&&recordingMeta?{importedRecording:recordingMeta}:{})};ledgerSessionId=session.id;save();
  }
  running=true;fetching=null;feedSeen=new Map(Object.entries(savedInputMeta.feedVersions||{}));feedFirst=settings.mode==='rss'?!savedInputMeta.baseline:settings.mode==='push'?!savedInputMeta.captureBaseline:true;nextPoll=Date.now()+(settings.mode==='push'?1500:30000);nextExample=Date.now()+700;exampleIndex=0;captureCursor=savedInputMeta.captureCursor||0;importStart=Date.now();
  preparationQueue=session.items.filter(x=>x.status==='processing').map(x=>x.id);
  for(const x of session.items.filter(x=>['pending','queued'].includes(x.status)&&!audioCache.has(x.id)))session=E.audioError(session,x.id,'Page reloaded: audio cache unavailable',Date.now());
  save();prepareNext();render();
  $('feed-status').textContent=settings.mode==='simulated'?'Synthetic Hebrew examples · invented, with no publisher attribution':settings.mode==='recording'?'Recorded notifications replayed at original relative timing':'Connecting input…';
  if(settings.mode==='rss')pollFeeds();if(settings.mode==='push')pollCapture();
  }finally{starting=false;render();}
}
function stop(){if(!session||!running)return;stopPlayback();running=false;preparationQueue=[];for(const controller of preparationControllers)controller.abort();update(E.endSession(session,Date.now()));notify('Session ended. Open the log to see what you caught, interrupted, or missed. Waiting items remain separately recorded.');}

function resetBoard(){
  if(starting)return;
  if(running)stop();
  if(!archiveCurrent())return;
  stopPlayback();running=false;preparationQueue=[];
  for(const controller of preparationControllers)controller.abort();
  for(const audio of audioCache.values())if(audio.url)URL.revokeObjectURL(audio.url);
  audioCache.clear();session=null;savedInputMeta={};sessionSettings=null;ledgerSessionId=null;
  fetching=null;feedSeen=new Map();feedFirst=true;captureCursor=0;exampleIndex=0;
  try{localStorage.removeItem(STORAGE);}catch{notify('The board was reset, but its last-session pointer could not be removed from browser storage.');}
  render();notify('Board reset. Previous session logs are preserved. Begin a new session when ready.');
}
function renderLog(){
  const list=$('log-list');list.replaceChildren();const filter=$('log-filter').value,record=selectedRecord();
  $('log-storage-note').textContent=storageOK?'Sessions are retained in this browser on this device. Choose a session above; export to keep a separate copy.':'Browser storage unavailable or full. Export now to keep the record.';
  const items=(record?.session?.items||[]).filter(x=>filter==='all'||x.status===filter||filter==='missed'&&x.status==='interrupted'||filter==='pending'&&x.status==='processing').slice().reverse();
  if(!items.length){const p=document.createElement('p');p.className='empty-log';p.textContent='No notifications in this view yet.';list.append(p);return;}
  for(const item of items){const row=document.createElement('article');row.className='log-entry';const time=document.createElement('div');time.className='log-time';time.textContent=new Date(item.arrivedAt).toLocaleTimeString();
    const state=document.createElement('div'),badge=document.createElement('span');badge.className=`log-state ${item.status}`;badge.textContent=item.status==='playing'?'Listening':item.status==='pending'?'Offered':item.status==='queued'?'Queued':item.status==='caught'?'Heard':item.status;state.append(badge);
    const content=document.createElement('div'),p=document.createElement('p');p.dir='auto';p.textContent=item.text;content.append(p);const meta=document.createElement('small');meta.textContent=`${item.outlet} · ${category(item.category).name} · ${item.source}${item.raw?.arrivalContext==='startup-backlog'?' · startup backlog':''}${item.reason?` · ${item.reason}`:''}`;content.append(meta);
    if(item.url){try{const url=new URL(item.url);if(['http:','https:'].includes(url.protocol)){const a=document.createElement('a');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=' Source';content.append(a);}}catch{}}
    row.append(time,state,content);list.append(row);
  }
}
function openLog(){if(running){notify('End the session to review its headlines. During listening, choose through the board.');return;}refreshSessionPicker();$('ledger').showModal();renderLog();}
$('reset-button').addEventListener('click',resetBoard);
$('log-button').addEventListener('click',openLog);$('close-log').addEventListener('click',()=>$('ledger').close());$('log-filter').addEventListener('change',renderLog);
$('log-session').addEventListener('change',()=>{ledgerSessionId=$('log-session').value;renderLog();});
$('start-button').addEventListener('click',start);$('end-button').addEventListener('click',stop);
$('disconnect').addEventListener('click',()=>{stopPlayback();if(session)update(E.disconnect(session,Date.now()));});
$('settings-button').addEventListener('click',()=>{checkHealth();$('settings').showModal();});
$('test-notification-sound').addEventListener('click',async()=>{
  const button=$('test-notification-sound');button.disabled=true;
  try{const Context=window.AudioContext||window.webkitAudioContext;if(!Context)throw new Error('This browser cannot play notification tones.');audioContext=audioContext||new Context();await audioContext.resume();
    const level=$('ring-level').value;if(level==='off'){$('sound-test-status').textContent='Arrival sound is set to Silent. Choose a sound level to preview.';return;}
    const outlet=$('test-sound-outlet').value,topic=$('test-sound-category').value;
    playNotificationSound(audioContext,{outlet,category:topic,level,style:$('notification-sound').value});
    $('sound-test-status').textContent=`${OUTLET_PITCHES.find(x=>x.id===outlet).name} radar signal · ${CATEGORY_PATTERNS.find(x=>x.id===topic).label}. Test only; notification counts unchanged.`;
  }catch(error){$('sound-test-status').textContent=error.message;}finally{button.disabled=false;}
});
$('notice-button').addEventListener('click',()=>$('status-dialog').showModal());
$('apply-settings').addEventListener('click',event=>{
  if(running){event.preventDefault();return;}
  settings={...settings,mode:$('input-mode').value,voice:$('voice-mode').value,waiting:Number($('waiting-seconds').value),interval:Number($('arrival-seconds').value),ring:$('ring-level').value,sound:$('notification-sound').value,backlog:$('start-backlog').checked,feeds:Array.from(document.querySelectorAll('#feed-choices input:checked')).map(x=>x.value)};
  if(settings.mode==='rss'&&!settings.feeds.length){event.preventDefault();notify('Select at least one RSS feed.');return;}
  try{localStorage.setItem('data-robots-switchboard-settings-v1',JSON.stringify(settings));}catch{}
  if(session&&!session.endedAt){session=E.endSession(session,Date.now());save();}render();notify('Setup applied. Start a new session to use these conditions.');
});
$('test-voice').addEventListener('click',async()=>{
  $('test-voice').disabled=true;const old=settings.voice;settings.voice=$('voice-mode').value;notify('Preparing Hebrew voice test…');
  try{await checkHealth();const prepared=await getAudio('ספרייה שכונתית חדשה תיפתח השבוע לציבור, עם חללי לימוד וסדנאות תרבות.');playReady(prepared);notify('Hebrew test is playing. Verify it through the TV and headphones.');}
  catch(error){notify(error.message);}finally{settings.voice=old;$('test-voice').disabled=false;}
});
$('fullscreen').addEventListener('click',()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>notify('Full screen is controlled by this TV browser. Use its display controls.'));});
$('export-json').addEventListener('click',()=>download(`switchboard-${selectedRecord()?.session?.id||'empty'}.json`,'application/json',JSON.stringify(snapshot(),null,2)));
$('export-csv').addEventListener('click',()=>{const selected=selectedRecord()?.session;if(selected)download(`switchboard-${selected.id}.csv`,'text/csv;charset=utf-8',E.exportCsv(selected));});
$('clear-log').addEventListener('click',()=>{const selected=selectedRecord()?.session;if(!selected||!confirm('Delete this selected session from this browser? Export it first if you want to keep it. Other sessions will remain.'))return;try{localStorage.removeItem(ARCHIVE_PREFIX+selected.id);if(session?.id===selected.id){stopPlayback();running=false;session=null;savedInputMeta={};localStorage.removeItem(STORAGE);}}catch{notify('The selected session could not be deleted.');return;}ledgerSessionId=null;refreshSessionPicker();render();renderLog();});
$('import-button').addEventListener('click',()=>$('import-file').click());
$('import-file').addEventListener('change',async event=>{
  const file=event.target.files[0];if(!file)return;
  try{if(file.size>5000000)throw new Error('Choose a recording smaller than 5 MB.');const text=await file.text();let data;try{data=JSON.parse(text);}catch{data=text.trim().split(/\r?\n/).map(line=>JSON.parse(line));}
    const rows=Array.isArray(data)?data:data.items||data.session?.items||data.events;if(!Array.isArray(rows)||!rows.length||rows.length>2000)throw new Error('The recording must contain 1–2000 notification records.');
    imported=recordingItems(rows);if(!imported.length)throw new Error('This recording contains no selectable notification text.');
    recordingMeta={fileName:file.name,records:rows,selectableCount:imported.length,meaning:'Raw recording preserved including summaries and removal events'};
    if(!$('input-mode').querySelector('[value=recording]')){const option=document.createElement('option');option.value='recording';option.textContent='Imported recording · original relative timing';$('input-mode').append(option);}$('input-mode').value='recording';notify(`${imported.length} notifications loaded. Apply setup, then begin. Replay preserves supplied relative timing.`);
  }catch(error){notify(`Import failed: ${error.message}`);}finally{event.target.value='';}
});
document.addEventListener('keydown',event=>{
  if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)||document.querySelector('dialog[open]'))return;
  const buttons=Array.from(document.querySelectorAll('.socket-cell'));
  const columns=document.activeElement?.closest('.socket-module')?getComputedStyle(document.activeElement.closest('.socket-module')).gridTemplateColumns.split(' ').length:SOCKET_COLUMNS;
  const index=buttons.indexOf(document.activeElement);const directions={ArrowRight:1,ArrowLeft:-1,ArrowDown:columns,ArrowUp:-columns};
  if(event.key in directions){event.preventDefault();buttons[(Math.max(0,index)+directions[event.key]+buttons.length)%buttons.length].focus();}
  if(event.key==='Escape'&&running&&active()){$('disconnect').click();event.preventDefault();}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){stop();notify('The session ended because the screen was hidden. Its log is saved.');}});
window.addEventListener('resize',()=>updatePatchCable(active()));
window.addEventListener('beforeunload',()=>save());

try{
  const config=JSON.parse(localStorage.getItem('data-robots-switchboard-settings-v1')||'null');if(config)settings={...settings,...config,mode:config.mode==='recording'?'simulated':config.mode};if(!config?.outletListVersion){settings.feeds=OUTLETS.filter(x=>x.rssAvailable).map(x=>x.id);settings.outletListVersion=2;}
  const saved=JSON.parse(localStorage.getItem(STORAGE)||'null');if(saved?.session){session=E.restoreSession(saved.session,Date.now());savedInputMeta=saved.sourceMeta||{};sessionSettings=saved.settings||{...settings};if(!session.endedAt&&saved.settings?.mode==='recording')session=E.endSession(session,Date.now());if(!session.endedAt&&saved.settings)settings={...settings,...saved.settings};save();notify('Previous session restored. Earlier sessions remain in the session log. Any interrupted playback is recorded separately.');}
}catch{notify('A saved session could not be restored. No new session has started.');}
if(!['radar','telemetry'].includes(settings.sound))settings.sound='radar';
$('input-mode').value=settings.mode;$('voice-mode').value=settings.voice;$('waiting-seconds').value=String(settings.waiting);$('arrival-seconds').value=String(settings.interval);$('ring-level').value=settings.ring;$('notification-sound').value=settings.sound;$('start-backlog').checked=settings.backlog;
for(const checkbox of document.querySelectorAll('#feed-choices input'))checkbox.checked=settings.feeds.includes(checkbox.value);
settings.feeds=settings.feeds.filter(id=>OUTLETS.some(x=>x.id===id&&x.rssAvailable));if(!settings.feeds.length)settings.feeds=OUTLETS.filter(x=>x.rssAvailable).map(x=>x.id);
// Sessions created for a different socket count remain archived and reviewable.
if(session&&!session.endedAt&&session.config.socketCount!==SOCKET_COUNT){session=E.endSession(session,Date.now());save();}
const narratorPanel=createNarratorPanel({initialSelection:settings.narrator||null,onSelect:chooseNarrator,onAudition:auditionNarrator});
$('narrator-button').addEventListener('click',()=>{if(running||starting)return;narratorPanel.setSelection(settings.narrator||null);narratorPanel.open();});
checkHealth();render();
setInterval(()=>{
  if(!running||!session)return;const now=Date.now();update(E.tick(session,now));
  if(settings.mode==='simulated'&&now>=nextExample){const example=EXAMPLES[exampleIndex%EXAMPLES.length];receive({externalId:`example-${session.id}-${exampleIndex}`,source:'simulated',outlet:'Synthetic rehearsal',text:example[1],category:example[0],raw:{invented:true,noPublisherAttribution:true}});exampleIndex++;nextExample=now+settings.interval*1000;}
  if(settings.mode==='recording'){while(exampleIndex<imported.length&&now-importStart>=imported[exampleIndex].offset){receive(imported[exampleIndex].raw);exampleIndex++;}if(exampleIndex===imported.length)$('feed-status').textContent='Recording delivery complete · remaining calls can still be answered';}
  if(now>=nextPoll){nextPoll=now+(settings.mode==='push'?1500:30000);if(settings.mode==='rss')pollFeeds();if(settings.mode==='push')pollCapture();}
},250);

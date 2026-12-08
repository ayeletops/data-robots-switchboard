/** Board summaries and cable geometry. Counts come from recorded events only. */
export const SOURCE_CODES = [
  {id:'ynet',name:'ynet',code:'.'},
  {id:'n12',name:'N12',code:'..'},
  {id:'haaretz',name:'Haaretz',code:'.-'},
  {id:'walla',name:'Walla',code:'...'},
  {id:'maariv',name:'Maariv',code:'-.'},
  {id:'channel14',name:'Channel 14',code:'.-.'},
  {id:'channel13',name:'Channel 13',code:'--'},
];
export function outletId(value=''){
  const s=String(value);
  if(/ynet|goldtouch|yedioth|ידיעות/i.test(s))return 'ynet';
  if(/n12|channel2\.|mako|חדשות 12/i.test(s))return 'n12';
  if(/haaretz|הארץ/i.test(s))return 'haaretz';
  if(/walla|וואלה/i.test(s))return 'walla';
  if(/maariv|מעריב/i.test(s))return 'maariv';
  if(/channel\s*14|channel20|c14|now14|עכשיו 14/i.test(s))return 'channel14';
  if(/channel\s*13|news13|ireshet|reshet|חדשות 13/i.test(s))return 'channel13';
  return null;
}
export function pulseOn(outlet,now,startedAt=0){
  const code=SOURCE_CODES.find(x=>x.id===outletId(outlet))?.code||'.';
  const pieces=[];let end=0;
  for(const c of code){const duration=c==='-'?650:250;pieces.push([end,end+duration]);end+=duration+250;}
  const phase=((now-startedAt)%(end+1250)+(end+1250))%(end+1250);
  return pieces.some(([a,b])=>phase>=a&&phase<b);
}
export function boardSummary(session){
  const c={received:0,heard:0,missed:0,queued:0,offered:0,listening:0,processing:0,errors:0,connections:0};
  for(const item of session?.items||[]){
    c.received++;
    if(item.status==='caught')c.heard++;
    else if(item.status==='missed'||item.status==='interrupted')c.missed++;
    else if(item.status==='queued')c.queued++;
    else if(item.status==='pending')c.offered++;
    else if(item.status==='playing')c.listening++;
    else if(item.status==='processing')c.processing++;
    else if(item.status==='error')c.errors++;
  }
  c.connections=(session?.events||[]).filter(x=>x.type==='selected').length;
  return c;
}
export function headphoneConnection(session,running){
  if(!running||!session?.activeId)return null;
  const item=session.items.find(x=>x.id===session.activeId&&x.status==='playing');
  return item&&Number.isInteger(item.socket)?{itemId:item.id,socket:item.socket}:null;
}
export function headphoneConnectionPath(from,to){
  const dx=to.x-from.x,dy=to.y-from.y;
  const bend=Math.min(150,Math.max(32,Math.abs(dx)*.16)),lift=Math.min(150,Math.max(32,Math.abs(dy)*.25));
  const side=Math.sign(from.x-to.x)||1;
  return `M ${from.x} ${from.y} C ${from.x+side*bend} ${from.y-lift}, ${to.x+side*bend} ${to.y+lift}, ${to.x} ${to.y}`;
}
export function headphoneCablePath({to,width,height,centered=false}){
  if(centered){
    const centerX=to.x,centerY=height*.4,loopX=Math.min(43,width*.3),loopY=Math.min(29,height*.3),bottom=height+4;
    return `M ${centerX} ${bottom} C ${centerX-loopX*.18} ${bottom-19}, ${centerX-loopX*1.03} ${centerY+loopY*.7}, ${centerX-loopX*.9} ${centerY+loopY*.18} C ${centerX-loopX*.75} ${centerY-loopY*.64}, ${centerX+loopX*.94} ${centerY-loopY*.84}, ${centerX+loopX*.86} ${centerY-loopY*.15} C ${centerX+loopX*.8} ${centerY+loopY*.45}, ${centerX+loopX*.23} ${centerY+loopY*.72}, ${centerX+loopX*.45} ${centerY+loopY*.12} C ${centerX+loopX*.64} ${centerY+loopY*.42}, ${centerX+loopX*.4} ${centerY+loopY*.54}, ${centerX+loopX*.18} ${centerY+loopY*.25} C ${centerX+loopX*.02} ${centerY+loopY*.04}, ${centerX+loopX*.31} ${centerY-loopY*.08}, ${centerX+loopX*.45} ${centerY+loopY*.12}`;
  }
  const origin=width*.52,bottom=height-12,mid=(origin+to.x)/2;
  return `M ${origin} ${height+5} C ${origin} ${bottom-14}, ${mid} ${bottom}, ${to.x} ${bottom} C ${to.x-34} ${bottom}, ${to.x} ${to.y+80}, ${to.x} ${to.y+28}`;
}

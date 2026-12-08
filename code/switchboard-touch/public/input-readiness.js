/** Connectivity and narrator availability are independent; neither implies fresh news. */
export function inputReadiness({mode,voice='auto',localHealth=null,cloudHealth=null,voices=[],feedCount=0}){
  const issues=[],local=Boolean(localHealth?.voiceConfigured),cloud=Boolean(cloudHealth?.voice?.configured),device=voices.some(v=>/^(he|iw)(?:[-_]|$)/i.test(v.lang));
  if(mode==='push'&&(!localHealth?.localBridge||!localHealth?.paired))issues.push('Android capture is unavailable here. Open and pair the Mac collector bridge, or choose Live RSS on this preview.');
  if(mode==='rss'&&!feedCount)issues.push('Select at least one connected publisher source.');
  {
    if(voice==='local'&&!local)issues.push('The Mac narrator is unavailable here. Choose Automatic or connect its bridge.');
    if(voice==='cloud'&&!cloud)issues.push('ElevenLabs is not configured. Choose Automatic to use an available Hebrew device voice, or connect the account.');
    if(voice==='device'&&!device)issues.push('No Hebrew device narrator is available. Connect a supported narrator before starting live listening.');
    if(voice==='auto'&&!local&&!cloud&&!device)issues.push('No Hebrew narrator is available. Demo and Live both need speech for new text. Use a Hebrew browser voice, the full Mac app server, or a configured cloud narrator.');
  }
  return {ready:issues.length===0,issues,androidAvailable:Boolean(localHealth?.localBridge&&localHealth?.paired),local,cloud,device};
}
export function liveFeedSummary(health){
  if(!health)return 'Not checked for this stream yet. Apply Live news to connect. The first snapshot is a baseline; older items are excluded unless startup backlog is selected.';
  if(health.error)return `Input unavailable: ${health.error}`;
  const checked=new Date(health.checkedAt).toLocaleTimeString();
  if(health.kind==='push')return `Collector checked ${checked}. ${health.newTotal||0} selectable notifications received since this stream started.`;
  return `${health.working}/${health.total} publisher inputs responding. Last successful poll ${checked}. ${health.baselineCount} pre-existing headlines in the startup snapshot; ${health.baselineExcluded?'excluded':'included and labelled startup backlog'}. ${health.newTotal||0} newly observed headlines since connection. ${health.newCount||0} new in the last poll. Polling every 30 seconds.`;
}

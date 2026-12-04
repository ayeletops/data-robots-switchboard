export const NARRATOR_AUDITION_TEXT='שלום. זו בדיקת קריינות למרכזיית החדשות. יעל ויונתן נפגשו בתל אביב. צה״ל, בג״ץ ובנק ישראל. בשעה שמונה ושלושים, חמישה עשר אחוזים, ואלפיים עשרים ושש.';

const selectionKey=selection=>selection?.engine==='cloud'&&selection.voiceId?`cloud:${selection.voiceId}`:'';
const isHebrew=value=>/^(he|heb)(?:[-_]|$)|hebrew|עברית/i.test(String(value||''));
const button=(label,handler,className='')=>{const node=document.createElement('button');node.type='button';node.className=className;node.textContent=label;node.addEventListener('click',handler);return node;};
const text=(tag,value,className='')=>{const node=document.createElement(tag);node.textContent=value;node.className=className;return node;};

/** The caller owns selection persistence and audio; auditions never enter a news session. */
export function createNarratorPanel({initialSelection=null,onSelect=()=>{},onAudition=()=>{}}={}){
  let selected=initialSelection?.engine==='cloud'?{...initialSelection}:null,catalogue=null,loading=false,loadVersion=0,auditioning=false,destroyed=false,showOther=false;
  const dialog=document.createElement('dialog');dialog.className='narrator-panel';dialog.setAttribute('aria-label','Choose an ElevenLabs narrator');
  const header=document.createElement('header');header.className='narrator-heading';const heading=document.createElement('div');heading.append(text('span','ELEVENLABS / CONNECTED ACCOUNT','narrator-eyebrow'),text('h2','Pick the narrator'));
  const close=button('Close',()=>dialog.close(),'narrator-close');header.append(heading,close);
  const intro=text('p','Choose from the voices available in your ElevenLabs account. Provider language labels are shown as supplied; an unknown language is not presented as verified Hebrew.','narrator-intro');
  const status=text('p','','narrator-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const toolbar=document.createElement('div');toolbar.className='narrator-toolbar';
  const refresh=button('Refresh catalogue',()=>load(),'narrator-refresh');
  const checkLabel=document.createElement('label');checkLabel.className='narrator-other';const check=document.createElement('input');check.type='checkbox';check.addEventListener('change',()=>{showOther=check.checked;render();});checkLabel.append(check,document.createTextNode('Include other account voices'));
  toolbar.append(refresh,checkLabel);
  const list=document.createElement('div');list.className='narrator-list';list.setAttribute('role','list');
  const sample=document.createElement('section');sample.className='narrator-sample';sample.append(text('h3','Same Hebrew audition for every narrator'));const sampleText=text('p',NARRATOR_AUDITION_TEXT);sampleText.lang='he';sampleText.dir='rtl';sample.append(sampleText,text('p','Auditions use the selected cloud voice and may consume your voice-provider allowance. They do not count as caught notifications.','narrator-note'));
  const footer=document.createElement('footer');footer.className='narrator-footer';const current=text('p','','narrator-current');footer.append(current);
  dialog.append(header,intro,status,toolbar,list,sample,footer);document.body.append(dialog);
  function errorMessage(error){return error instanceof Error?error.message:'The narrator action could not be completed.';}
  async function audition(voice){
    if(auditioning||destroyed)return;auditioning=true;status.textContent=`Preparing ${voice.name} in Hebrew…`;render();
    try{await onAudition({engine:'cloud',voiceId:voice.id,name:voice.name},NARRATOR_AUDITION_TEXT);if(!destroyed)status.textContent=`Audition requested for ${voice.name}. Listen before choosing this narrator.`;}
    catch(error){if(!destroyed)status.textContent=errorMessage(error);}
    finally{auditioning=false;if(!destroyed)render();}
  }
  async function choose(voice){
    const next={engine:'cloud',voiceId:voice.id,name:voice.name};
    try{await onSelect(next);if(destroyed)return;selected=next;status.textContent=`${voice.name} selected. It will be used for new narration.`;render();}
    catch(error){if(!destroyed)status.textContent=errorMessage(error);}
  }
  function render(){
    if(destroyed)return;list.replaceChildren();refresh.disabled=loading||auditioning;check.disabled=loading||!catalogue?.configured;
    current.textContent=selected?`Selected narrator: ${selected.name}`:'No ElevenLabs narrator selected.';
    if(loading){list.append(text('p','Loading voices from the connected account…','narrator-empty'));return;}
    if(!catalogue?.configured){list.append(text('p','ElevenLabs is not connected. Connect the account on the server, then refresh this catalogue. No placeholder voices are shown.','narrator-empty'));checkLabel.hidden=true;return;}
    const all=catalogue.voices||[],hebrew=all.filter(voice=>(voice.verifiedLanguages||[]).some(isHebrew)||(voice.languages||[]).some(isHebrew)||isHebrew(voice.language));
    checkLabel.hidden=!all.some(voice=>!hebrew.includes(voice));
    const visible=showOther?all:hebrew;
    if(!visible.length){list.append(text('p',all.length?'No voices in this account are explicitly labelled Hebrew in the provider metadata. Include other account voices to audition a multilingual narrator; Hebrew pronunciation still needs listening checks.':'The connected account returned no available voices. Add a voice in ElevenLabs, then refresh.','narrator-empty'));return;}
    for(const voice of visible){
      const row=document.createElement('article');row.className='narrator-card';row.setAttribute('role','listitem');if(selectionKey(selected)===`cloud:${voice.id}`)row.classList.add('is-selected');
      const copy=document.createElement('div');copy.className='narrator-card-copy';copy.append(text('h3',voice.name));
      const verified=(voice.verifiedLanguages||[]).filter(Boolean),languages=(voice.languages||[]).filter(Boolean);
      const languageLabel=verified.length?`Provider-verified language: ${verified.join(', ')}`:languages.length?`Provider language label: ${languages.join(', ')}`:'Language metadata: unknown';copy.append(text('p',languageLabel,'narrator-language'));
      const labels=Object.entries(voice.labels||{}).filter(([key])=>key!=='language').slice(0,4).map(([key,value])=>`${key}: ${value}`).join(' · ');if(labels)copy.append(text('p',labels,'narrator-note'));
      if(voice.description)copy.append(text('p',voice.description,'narrator-description'));
      if(voice.previewUrl){try{const url=new URL(voice.previewUrl);if(url.protocol==='https:'){const link=text('a','Provider’s original preview','narrator-preview-link');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';copy.append(link);}}catch{}}
      const actions=document.createElement('div');actions.className='narrator-card-actions';const listen=button('Audition Hebrew',()=>audition(voice),'narrator-audition');listen.disabled=auditioning;listen.setAttribute('aria-label',`Audition ${voice.name} reading the Hebrew test sentence`);
      const use=button(selectionKey(selected)===`cloud:${voice.id}`?'Selected':'Use this narrator',()=>choose(voice),'narrator-use');use.disabled=auditioning;use.setAttribute('aria-pressed',String(selectionKey(selected)===`cloud:${voice.id}`));actions.append(listen,use);row.append(copy,actions);list.append(row);
    }
    if(catalogue.truncated)list.append(text('p','Showing the first account catalogue pages. Some additional account voices were not loaded.','narrator-note'));
  }
  async function load(){
    if(loading||destroyed)return;loading=true;const version=++loadVersion;status.textContent='';render();
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),25000);
    try{const response=await fetch('/api/voices',{headers:{Accept:'application/json'},signal:controller.signal,cache:'no-store'});const data=await response.json();if(destroyed||version!==loadVersion)return;if(!response.ok)throw new Error(data.error||'The account catalogue could not be loaded.');if(!data||!Array.isArray(data.voices))throw new Error('The server returned an invalid voice catalogue.');catalogue=data;status.textContent=data.configured?`${data.voices.length} actual account voices loaded. Hebrew labels come from provider metadata.`:'No ElevenLabs account is connected.';}
    catch(error){if(!destroyed&&version===loadVersion){catalogue=null;status.textContent=errorMessage(error);}}
    finally{clearTimeout(timeout);if(!destroyed&&version===loadVersion){loading=false;render();}}
  }
  render();
  return {open(){if(destroyed)return;if(!dialog.open)dialog.showModal();load();},close(){if(dialog.open)dialog.close();},setSelection(selection){selected=selection?.engine==='cloud'?{...selection}:null;render();},destroy(){destroyed=true;loadVersion++;dialog.remove();}};
}

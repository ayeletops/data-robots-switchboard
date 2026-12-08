import {assignGeneratedMainTopic} from './demo-topic.js';

/** Live and generated text use the same verified narration path, including the setup test. */
export const isHebrewVoice=voice=>/^(he|iw)(?:[-_]|$)/i.test(voice.lang||'');
export class NarrationUnavailable extends Error{constructor(message,attempts=[]){super(message);this.name='NarrationUnavailable';this.retryable=true;this.attempts=attempts;}}
export function waitForHebrewVoices(speech,{signal,timeoutMs=2500}={}){
 if(signal?.aborted)return Promise.reject(new DOMException('Aborted','AbortError'));
 if(!speech)return Promise.resolve([]);const initial=speech.getVoices()||[];if(initial.some(isHebrewVoice))return Promise.resolve(initial);
 return new Promise((resolve,reject)=>{let timer;const cleanup=()=>{clearTimeout(timer);speech.removeEventListener?.('voiceschanged',changed);signal?.removeEventListener('abort',aborted);};const finish=()=>{cleanup();resolve(speech.getVoices()||[]);};const changed=()=>{if((speech.getVoices()||[]).some(isHebrewVoice))finish();};const aborted=()=>{cleanup();reject(new DOMException('Aborted','AbortError'));};speech.addEventListener?.('voiceschanged',changed);signal?.addEventListener('abort',aborted,{once:true});timer=setTimeout(finish,timeoutMs);changed();});
}
export async function prepareNarration(item,{voice='auto',localHealth=null,cloudHealth=null,speech=globalThis.speechSynthesis,voices=[],fetcher=globalThis.fetch,signal,createObjectURL=blob=>URL.createObjectURL(blob),voiceWaitMs=2500}={}){
 item=assignGeneratedMainTopic(item);
 if(item.raw?.demoAudio&&item.source==='simulated')return {engine:'file',url:item.raw.demoAudio};
 const hebrew=/[\u0590-\u05ff]/.test(item.text),routes=voice==='auto'?[...(localHealth?.voiceConfigured?['local']:[]),...(cloudHealth?.voice?.configured?['cloud']:[]),'device']:[voice],attempts=[];
 for(const engine of routes){
  if(signal?.aborted)throw new DOMException('Aborted','AbortError');
  try{
   if(engine==='device'){
    if(!speech)throw new Error('This browser has no speech synthesis.');
    let available=voices.length?voices:speech.getVoices()||[];if(hebrew&&!available.some(isHebrewVoice))available=await waitForHebrewVoices(speech,{signal,timeoutMs:voiceWaitMs});
    const deviceVoice=hebrew?available.find(isHebrewVoice):available.find(v=>/^en(?:[-_]|$)/i.test(v.lang))||available[0];
    if(hebrew&&!deviceVoice)throw new Error('No Hebrew browser voice is installed.');
    return {engine:'device',text:item.text,deviceVoice};
   }
   if(!['local','cloud'].includes(engine))throw new Error('Unknown narrator selection.');
   if(engine==='local'&&!localHealth?.voiceConfigured)throw new Error('The local speech server is not available on this address.');
   if(engine==='cloud'&&!cloudHealth?.voice?.configured)throw new Error('The cloud narrator is not configured.');
   const response=await fetcher(engine==='local'?'https://switchboard-web-eight.vercel.app/api/local-voice':'https://switchboard-web-eight.vercel.app/api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:item.text,language:'he',...(item.narratorVoiceId?{voiceId:item.narratorVoiceId}:{})}),signal});
   if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error||`Speech server returned ${response.status}.`);}
   const blob=await response.blob();if(!blob.type.startsWith('audio/')||!blob.size)throw new Error('Speech server returned no playable audio.');
   return {engine,url:createObjectURL(blob),temporary:true};
  }catch(error){if(error.name==='AbortError')throw error;attempts.push(`${engine}: ${error.message}`);if(voice!=='auto')break;}
 }
 throw new NarrationUnavailable('Narration unavailable. Use a Hebrew browser voice or run the full app with npm run dev on a Mac; a hosted site needs a configured speech provider. '+attempts.join(' '),attempts);
}

/** Test the actual headline route, never a canned greeting or legacy recording. */
export function narrationTestHeadline(items,fallback){const source=[...items].reverse().find(item=>typeof item.text==='string'&&item.text.trim())||fallback;const item=assignGeneratedMainTopic(source);return {...item,raw:{...item.raw,demoAudio:undefined}};}

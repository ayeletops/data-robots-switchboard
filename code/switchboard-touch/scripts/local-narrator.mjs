import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdir,mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import path from 'node:path';
const run=promisify(execFile);
/** Local-only preview narrator. Fixed executable arguments; text is never shell code. */
export function createLocalNarrator(workRoot){
 let availability,checkedAt=0;const cache=new Map();let active=0;
 async function available(){if(!availability||Date.now()-checkedAt>10000){checkedAt=Date.now();availability=(async()=>{if(process.platform!=='darwin')return false;try{const {stdout}=await run('/usr/bin/say',['-v','?'],{timeout:5000});return /^Carmit\s+he_IL/m.test(stdout);}catch{return false;}})();}return availability;}
 async function speak(text){if(typeof text!=='string'||!text.trim()||text.length>4000)throw Object.assign(new Error('Provide 1–4000 characters of narration.'),{status:400});if(!await available())throw Object.assign(new Error('Local Hebrew narrator is unavailable.'),{status:503});if(cache.has(text))return cache.get(text);if(active>=2)throw Object.assign(new Error('Local narrator is busy; retry shortly.'),{status:503});active++;
 const task=(async()=>{let dir;try{await mkdir(workRoot,{recursive:true});dir=await mkdtemp(path.join(workRoot,'speech-'));const input=path.join(dir,'input.txt'),aiff=path.join(dir,'voice.aiff'),wav=path.join(dir,'voice.wav');await writeFile(input,text);await run('/usr/bin/say',['-v','Carmit','-r','190','-f',input,'-o',aiff],{timeout:20000});await run('/usr/bin/afconvert',['-f','WAVE','-d','LEI16',aiff,wav],{timeout:10000});return await readFile(wav);}finally{active--;if(dir)await rm(dir,{recursive:true,force:true});}})();cache.set(text,task);try{const result=await task;while(cache.size>64)cache.delete(cache.keys().next().value);return result;}catch(error){cache.delete(text);throw error;}}
 return {available,speak};
}

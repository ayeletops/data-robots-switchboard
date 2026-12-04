import {writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {OUTLET_PITCHES,notificationCue,renderNotificationSamples,SOUND_LEVELS} from '../public/notification-sound.js';

const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const rate=44100,parts=[];
for(const outlet of OUTLET_PITCHES){parts.push(renderNotificationSamples(notificationCue(outlet.id,'politics'),rate),new Float32Array(rate*.3));}
for(const category of ['foreign-affairs','science-tech','environment','sport'])parts.push(renderNotificationSamples(notificationCue('walla',category),rate),new Float32Array(rate*.3));
const count=parts.reduce((sum,part)=>sum+part.length,0),file=Buffer.alloc(44+count*2);
file.write('RIFF',0);file.writeUInt32LE(36+count*2,4);file.write('WAVEfmt ',8);file.writeUInt32LE(16,16);file.writeUInt16LE(1,20);file.writeUInt16LE(1,22);file.writeUInt32LE(rate,24);file.writeUInt32LE(rate*2,28);file.writeUInt16LE(2,32);file.writeUInt16LE(16,34);file.write('data',36);file.writeUInt32LE(count*2,40);
let offset=44;
for(const part of parts)for(const value of part){file.writeInt16LE(Math.round(Math.max(-1,Math.min(1,value*SOUND_LEVELS.medium))*32767),offset);offset+=2;}
const output=path.join(project,'outputs/switchboard-demo/radar-alerts-preview.wav');mkdirSync(path.dirname(output),{recursive:true});writeFileSync(output,file);
console.log(JSON.stringify({output,seconds:count/rate,order:'Seven outlets with two-short rhythm, then Walla long / short-long / long-short / two-long',level:'Same medium gain as prototype'}));

import test from 'node:test';
import assert from 'node:assert/strict';
import {createAudioControl} from '../public/audio-control.js';

test('master stop silences alerts and narration even with no active headline',async()=>{
 const calls=[];const audio=createAudioControl({prepare:async()=>{},stopAlerts:()=>calls.push('alerts'),stopNarration:()=>calls.push('speech')});
 await audio.enable();assert.equal(audio.enabled,true);audio.stop();assert.equal(audio.enabled,false);assert.deepEqual(calls,['alerts','speech']);audio.stop();assert.deepEqual(calls,['alerts','speech','alerts','speech']);
});
test('Stop wins over an instrument load/unlock that completes later',async()=>{
 let complete;const audio=createAudioControl({prepare:()=>new Promise(resolve=>complete=resolve),stopAlerts(){},stopNarration(){}});
 const pending=audio.enable();audio.stop();complete();assert.equal(await pending,false);assert.equal(audio.enabled,false);
});
test('mute preserves speech and a new explicit enable can resume after Stop',async()=>{
 let speech=0;const audio=createAudioControl({prepare:async()=>{},stopAlerts(){},stopNarration(){speech++;}});
 await audio.enable();audio.mute();assert.equal(speech,0);audio.stop();assert.equal(speech,1);await audio.enable();assert.equal(audio.enabled,true);
});

test('switching streams cancels old sounds but preserves enabled alerts in both directions',async()=>{
 const calls=[];const audio=createAudioControl({prepare:async()=>{},stopAlerts:()=>calls.push('alerts'),stopNarration:()=>calls.push('speech')});
 await audio.enable();audio.resetStream();assert.equal(audio.enabled,true);audio.resetStream();assert.equal(audio.enabled,true);assert.deepEqual(calls,['alerts','speech','alerts','speech']);
});
test('switching streams preserves an intentional mute',async()=>{
 const audio=createAudioControl({prepare:async()=>{},stopAlerts(){},stopNarration(){}});
 await audio.enable();audio.mute();audio.resetStream();assert.equal(audio.enabled,false);
});
test('switching streams cancels an unfinished unlock without enabling the new stream later',async()=>{
 let complete;const audio=createAudioControl({prepare:()=>new Promise(resolve=>complete=resolve),stopAlerts(){},stopNarration(){}});
 const pending=audio.enable();audio.resetStream();complete();assert.equal(await pending,false);assert.equal(audio.enabled,false);
});

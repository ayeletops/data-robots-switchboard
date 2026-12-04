import test from 'node:test';
import assert from 'node:assert/strict';
import {OUTLET_PITCHES,CATEGORY_PATTERNS,notificationCue,playNotificationSound,renderNotificationSamples} from '../public/notification-sound.js';
import {createSession,ingest,audioReady,counts} from '../lib/switchboard.ts';

test('pitch identifies seven outlets independently of category; capture package aliases match RSS names',()=>{
  assert.equal(OUTLET_PITCHES.length,7);
  assert.equal(new Set(OUTLET_PITCHES.map(x=>x.frequency)).size,7);
  for(const outlet of OUTLET_PITCHES){
    assert.equal(new Set(CATEGORY_PATTERNS.map(c=>notificationCue(outlet.id,c.id).frequency)).size,1);
    assert.equal(notificationCue(outlet.name,'politics').outletId,outlet.id);
  }
  assert.equal(notificationCue('com.channel2.mobile.ui','finance').frequency,notificationCue('N12','finance').frequency);
  assert.equal(notificationCue('com.gaiamobile.channel20','sport').outletId,'channel14');
  assert.equal(notificationCue('Synthetic rehearsal','politics').outletId,null);
  assert.ok(!OUTLET_PITCHES.some(x=>x.frequency===notificationCue('Unknown','politics').frequency));
});
test('all categories have distinct rhythms with gaps, preserved across outlets',()=>{
  assert.equal(new Set(CATEGORY_PATTERNS.map(x=>JSON.stringify(notificationCue('ynet',x.id).pulses))).size,8);
  for(const category of CATEGORY_PATTERNS){
    const pulses=notificationCue('ynet',category.id).pulses;
    assert.deepEqual(pulses,notificationCue('Walla',category.id).pulses);
    pulses.forEach((pulse,i)=>{assert.ok(pulse.duration>=.1);if(i)assert.ok(pulse.offset>pulses[i-1].offset+pulses[i-1].duration);});
  }
  assert.equal(notificationCue('ynet','politics').pulses.length,2);
  assert.ok(notificationCue('ynet','foreign-affairs').pulses[0].duration>3*notificationCue('ynet','current-affairs').pulses[0].duration);
  assert.deepEqual(notificationCue('ynet','no-such-category').pulses,notificationCue('ynet','unclassified').pulses);
});
test('radar synthesis preserves silent category gaps, stays bounded and has a distinct source register',()=>{
 const cue=notificationCue('Walla','politics'),rate=22050;
 const samples=renderNotificationSamples(cue,rate),other=renderNotificationSamples(notificationCue('ynet','politics'),rate);
 assert.ok(samples.some(x=>Math.abs(x)>.1));assert.ok(samples.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
 const gap=samples.slice(Math.ceil(cue.pulses[0].duration*rate),Math.floor(cue.pulses[1].offset*rate));assert.ok(gap.length>0&&gap.every(x=>x===0));
 assert.notDeepEqual(samples,other);assert.notDeepEqual(samples,renderNotificationSamples(cue,rate,'telemetry'));
 assert.deepEqual(samples,renderNotificationSamples(cue,rate));
});
test('buffer playback respects silent, schedules one composite alert and releases nodes',()=>{
 const sounds=[];let disconnected=0;
 const context={currentTime:10,sampleRate:22050,destination:{},createBuffer(channels,length,rate){const samples=new Float32Array(length);return {getChannelData(){return samples;}};},createGain(){return {gain:{value:0},connect(){},disconnect(){disconnected++;}};},createBufferSource(){return {connect(){},start(at){this.at=at;sounds.push(this);},disconnect(){disconnected++;}};}};
 playNotificationSound(context,{outlet:'Walla',category:'politics',style:'radar'});
 assert.equal(sounds.length,1);assert.equal(sounds[0].at,10.01);assert.ok(sounds[0].buffer.getChannelData(0).some(x=>x!==0));
 sounds[0].onended();assert.equal(disconnected,2);
 playNotificationSound(context,{outlet:'N12',category:'sport',level:'off'});assert.equal(sounds.length,1);
});
test('twelve offered sockets preserve a separate backlog for additional ready arrivals',()=>{
  let session=createSession(0,{socketCount:12,waitingMs:25000});
  for(let i=0;i<15;i++){
    session=ingest(session,{externalId:String(i),source:'simulated',outlet:'Synthetic rehearsal',category:'politics',text:`Test ${i}`},i+1);
    session=audioReady(session,session.items.at(-1).id,i+1);
  }
  assert.equal(counts(session).pending,12);assert.equal(counts(session).queued,3);assert.equal(counts(session).missed,0);
  assert.equal(new Set(session.items.filter(x=>x.status==='pending').map(x=>x.socket)).size,12);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {inputReadiness,liveFeedSummary} from '../public/input-readiness.js';
const he=[{lang:'he-IL'}];
test('a disconnected Android collector and unconfigured narrator are separate actionable failures',()=>{
 const r=inputReadiness({mode:'push',voice:'cloud',voices:he});assert.equal(r.ready,false);assert.equal(r.androidAvailable,false);assert.equal(r.issues.length,2);assert.match(r.issues.join(' '),/Android.*ElevenLabs/);
 const paired=inputReadiness({mode:'push',voice:'auto',voices:he,localHealth:{localBridge:true,paired:true}});assert.equal(paired.ready,true);
});
test('real RSS can use an available Hebrew device voice without a cloud account',()=>{
 assert.equal(inputReadiness({mode:'rss',feedCount:12,voices:he}).ready,true);
 assert.equal(inputReadiness({mode:'rss',feedCount:0,voices:he}).ready,false);
 assert.equal(inputReadiness({mode:'rss',feedCount:12,voices:[]}).ready,false);
 assert.equal(inputReadiness({mode:'simulated',voice:'cloud'}).ready,false);
 assert.equal(inputReadiness({mode:'simulated',voice:'auto',voices:he}).ready,true);
});
test('connected but quiet RSS reports its excluded baseline and actual new arrivals',()=>{
 const text=liveFeedSummary({kind:'rss',checkedAt:1,working:12,total:12,baselineCount:429,baselineExcluded:true,newCount:0,newTotal:0});assert.match(text,/12\/12 publisher/);assert.match(text,/429.*excluded/);assert.match(text,/0 newly observed/);assert.match(liveFeedSummary({error:'Collector not connected'}),/unavailable/);
});

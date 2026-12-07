import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeAnswerWindow,requiresNewStream,ANSWER_WINDOWS} from '../public/answer-window.js';
test('answer window choices validate persisted values; changing only time preserves the stream',()=>{assert.deepEqual(ANSWER_WINDOWS.map(o=>o.seconds),[10,30,60,120]);for(const seconds of [10,30,60,120])assert.equal(normalizeAnswerWindow(String(seconds)),seconds);assert.equal(normalizeAnswerWindow(15),60);const settings={mode:'simulated',slots:2,cadence:1800,sound:'instruments',voice:'auto',loadExisting:false,feeds:['ynet','haaretz'],waiting:60};assert.equal(requiresNewStream(settings,{...settings,waiting:10,feeds:['haaretz','ynet']}),false);assert.equal(requiresNewStream(settings,{...settings,mode:'rss'}),true);});

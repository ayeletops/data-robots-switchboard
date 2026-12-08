import test from 'node:test';
import assert from 'node:assert/strict';
import api from '../api/index.mjs';
const origin='https://ayeletops.github.io';
test('Pages reads source health without cross-site cookies',async()=>{
  const response=await api.fetch(new Request('https://board.test/api/health',{headers:{Origin:origin}}));
  assert.equal(response.status,200);assert.equal(response.headers.get('Access-Control-Allow-Origin'),origin);
  assert.equal(response.headers.get('Access-Control-Allow-Credentials'),null);
  assert.equal((await response.json()).outlets.length,26);
});
test('Pages narration preflight is supported and unrelated origins are refused',async()=>{
  const request=who=>new Request('https://board.test/api/voice',{method:'OPTIONS',headers:{Origin:who,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}});
  assert.equal((await api.fetch(request(origin))).status,204);
  const denied=await api.fetch(request('https://unrelated.example'));assert.equal(denied.status,403);
  assert.equal(denied.headers.get('Access-Control-Allow-Origin'),null);
});
test('direct website access and unknown-source validation remain available',async()=>{
  assert.equal((await api.fetch(new Request('https://board.test/'))).status,200);
  const response=await api.fetch(new Request('https://board.test/api/feeds?sources=invalid',{headers:{Origin:origin}}));
  assert.equal(response.status,400);assert.equal(response.headers.get('Access-Control-Allow-Origin'),origin);
});

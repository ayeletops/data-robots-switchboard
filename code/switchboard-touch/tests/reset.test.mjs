import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../public/switchboard.js',import.meta.url),'utf8');
const reset=source.slice(source.indexOf('function resetBoard(){'),source.indexOf('function renderLog(){'));

test('board reset stops input/audio and clears only the current pointer while preserving archived records',()=>{
  const stored=new Map([['current','active'],['archive:older','prior source record']]);
  const removed=[],revoked=[];
  const context=vm.createContext({Map,Set,Symbol,JSON,stored,URL:{revokeObjectURL:url=>revoked.push(url)},localStorage:{removeItem:key=>{removed.push(key);stored.delete(key);}},render(){},notify(){}});
  vm.runInContext(`let session={id:'active',items:[{text:'original source'}]},running=true,starting=false,preparationQueue=['pending'],savedInputMeta={},sessionSettings={},ledgerSessionId='active',fetching=null,feedSeen=new Map(),feedFirst=false,captureCursor=2,exampleIndex=3,aborts=0,stops=0,audioStops=0;const STORAGE='current';const audioCache=new Map([['one',{url:'blob:one'}]]);const preparationControllers=new Set([{abort(){aborts++;}}]);function stop(){running=false;stops++;}function stopPlayback(){audioStops++;}function archiveCurrent(){stored.set('archive:active',JSON.stringify(session));return true;}\n${reset}\nresetBoard();`,context);
  assert.deepEqual(removed,['current']);assert.equal(stored.get('archive:older'),'prior source record');
  assert.equal(JSON.parse(stored.get('archive:active')).items[0].text,'original source');
  assert.deepEqual(revoked,['blob:one']);assert.equal(vm.runInContext('session',context),null);
  assert.equal(vm.runInContext('running',context),false);assert.equal(vm.runInContext('aborts',context),1);
  assert.equal(vm.runInContext('preparationQueue.length',context),0);assert.equal(vm.runInContext('audioCache.size',context),0);
  assert.equal(vm.runInContext('stops',context),1);assert.equal(vm.runInContext('audioStops',context),1);
});

test('reset keeps the current record when browser archive persistence fails',()=>{
  let removed=false;
  const context=vm.createContext({localStorage:{removeItem(){removed=true;}},archiveCurrent:()=>false});
  vm.runInContext(`let starting=false,running=false,session={id:'unsaved'};\n${reset}\nresetBoard();`,context);
  assert.equal(removed,false);assert.equal(vm.runInContext('session.id',context),'unsaved');
});

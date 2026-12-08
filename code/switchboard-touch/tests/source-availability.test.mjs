import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceAvailability} from '../public/source-availability.js';
const source={rssAvailable:true};
test('source selection requires a current successful check with headlines',()=>{
 for(const report of [undefined,{pending:true},{ok:false,count:0},{ok:true,count:0}])assert.equal(sourceAvailability(source,report).disabled,true);
 assert.deepEqual(sourceAvailability(source,{ok:true,count:3}),{disabled:false,label:'RSS'});
 assert.equal(sourceAvailability({}, {ok:true,count:3}).disabled,true);
});
test('a recovered input becomes selectable and indexed inputs retain their route label',()=>{
 const indexed={indexedAvailable:true};assert.equal(sourceAvailability(indexed,{ok:false}).disabled,true);
 assert.deepEqual(sourceAvailability(indexed,{ok:true,count:1}),{disabled:false,label:'Indexed'});
});

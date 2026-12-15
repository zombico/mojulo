import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {kernel} from './wake.mjs';
const {mountWake,vayoEnvelope,powerWake}=runInNewContext(kernel+'\n;({mountWake,vayoEnvelope,powerWake})');
const item={kind:'dust',pos:[2,0,.1],mass:1,phase:1,k:.5};
function at(t,mode,spin=1,pair=false,blocked=false){
 const f=mountWake(vayoEnvelope,[item],{colliders:blocked?[{min:[1,-1,0],max:[1.2,1,2]}]:[]});
 f.emit([0,0,.1],1,0,mode?powerWake({mode:pair?'twin':mode,spin,hold:2.2,leaves:0}):null);
 return f.sample(item,t);
}
assert(at(.46).x>0);
assert.equal(at(2,'burst').x,0);
assert(at(2,'gather').x<0);
assert(at(2.8,'gather').x>0);
assert(at(2.8,'burst').x>0);
assert(at(2,'spiral').y>0);
assert.equal(at(2,'spiral').y,-at(2,'spiral',-1).y);
assert.notEqual(at(2,'spiral').y,at(2,'spiral',1,true).y);
for(const mode of ['burst','gather','spiral']){
 const p=at(2.8,mode,1,false,true);
 assert.equal(Math.hypot(p.x,p.y,p.z),0);
}
console.log('Pulse, charge, release, spin, pair and barrier checks passed.');

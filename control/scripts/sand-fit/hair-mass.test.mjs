import test from 'node:test';
import assert from 'node:assert/strict';
import {hairline,latitude,hairVolume} from './hair-mass.mjs';
const spec={age:37,seed:627};
test('hairline meets the sampled scalp around the entire head',()=>{
 const scalp=(a,e)=>101+4*Math.sin(a)*Math.cos(e);
 for(const mode of [0,1,2,3,4])for(let i=-80;i<=80;i++){
  const a=i*Math.PI/80,h=hairline(a,mode,spec),e=latitude(a,h,scalp);
  assert.ok(Math.abs(10+scalp(a,e)*Math.sin(e)-h)<.1);
 }
});
test('recession affects the temple more than the nape',()=>{
 const shift=a=>hairline(a,3,{...spec,hairRecession:1})-hairline(a,3,{...spec,hairRecession:0});
 assert.ok(shift(.68)>10&&shift(Math.PI)<.01);
});
test('continuous mass triangles use valid indices and finite samples',()=>{
 for(const mode of [0,1,2,3,4]){
  let count=0,faces=0,roots=0;
  hairVolume(mode,spec,()=>100,()=>.37,
    (...p)=>{assert.ok(p.every(Number.isFinite));return count++},
    (...ids)=>{assert.ok(ids.every(k=>k>=0&&k<count));faces++},
    (j,...p)=>{if(!j)roots++;assert.ok(p.slice(0,-1).every(Number.isFinite))});
  assert.equal(roots,444);
  assert.equal(faces,[1,2].includes(mode)?6536:3952);
 }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { fabricOffset } from './fabric-tension.js';
import { poseBuffer } from './wardrobe-skin.js';

const fit={style:'sundress',span:.16,waist:1,height:.25,poses:[[0,0],[135,0],[20,28]]};
const depth=(u,h,pose,style=fit.style)=>fabricOffset(u*fit.span,.085,fit.waist+h*fit.height,{...fit,style},fit.poses[pose]);

test('waist gathers on compression and smooths overhead',()=>{
  const total=n=>Array.from({length:40},(_,j)=>depth(.55,j*.01-.2,n)).reduce((a,b)=>a+b);
  assert.ok(total(2)>total(0));
  assert.ok(total(0)>total(1));
  assert.ok(depth(.6,.45,0,'suit')<depth(.6,.45,0));
});
test('no displacement on plackets, neckline or skirt',()=>{
  for(let n=0;n<3;n++) {
    assert.equal(depth(0,0,n,'blouse'),0);
    assert.equal(depth(.5,.95,n),0);
    assert.equal(depth(.4,-.5,n),0);
    for(let j=0;j<100;j++) {
      const d=depth(.5,j*.01-.2,n);
      assert.ok(d>=0 && d<.015);
    }
  }
});
test('pose changes leave pinned edges fixed and never accumulate',()=>{
  const xyz=Int16Array.of(900,850,10150,900,850,10150);
  const p={xyz,bones:new Uint8Array(8),weights:[65535,0,0,0,65535,0,0,0],
    panels:[0,4],corrections:[[],[],[]]};
  const frames=fit.poses.flatMap(()=>[1,0,0,0,0,1,0,0,0,0,1,0]);
  const {pos,applyPose}=poseBuffer(p,frames,fit);
  applyPose(0);
  const start=pos.slice();
  assert.ok(pos[0]>pos[3]);
  applyPose(1);
  assert.notEqual(pos[0],start[0]);
  assert.deepEqual(pos.slice(3),start.slice(3));
  applyPose(0);
  assert.deepEqual(pos,start);
});

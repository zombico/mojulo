import test from 'node:test';
import assert from 'node:assert/strict';
import {legOffset,relaxKnees} from './leg-fit.js';
const path=[800,0,9000,0];
const rig={knee:[.08,0,.47],ankle:[.08,0,.035],paths:[path,path]};
const all=['leggings','training','jogger','tapered','straight','relaxed'];
test('cuts leave the seat fixed and mirror the leg at rest',()=>{
  for(const cut of all) {
    assert.deepEqual(legOffset(.12,.05,.78,rig,cut,0),[0,0,0]);
    for(let h=80;h<700;h+=4) {
      const [x,y,z]=legOffset(.12,.03,h/1000,rig,cut,0);
      assert.ok(Math.hypot(x,y)<.04);
      assert.deepEqual(legOffset(-.12,.03,h/1000,rig,cut,0),[-x,y,z]);
    }
  }
});
test('knee flexion gathers the back and releases the front',()=>{
  for(const cut of all) {
    const depth=(y,bend)=>legOffset(.08,y,.512,rig,cut,bend)[2];
    assert.ok(depth(-.06,90)>depth(-.06,0));
    assert.ok(depth(.06,90)<depth(.06,0));
  }
});
test('sport hems retain clearance and joggers gather above the cuff',()=>{
  const outward=(z,cut)=>legOffset(.12,0,z,rig,cut,0)[0];
  assert.ok(Math.abs(outward(.08,'leggings'))<1e-8);
  assert.ok(outward(.08,'straight')>outward(.08,'tapered'));
  assert.ok(outward(.16,'jogger')>outward(.08,'jogger')+.01);
  assert.ok(outward(.32,'leggings')<outward(.32,'training'));
});
test('crease relaxation preserves heights, boundaries and the input buffer',()=>{
  const xyz=Int16Array.of(100,0,4600,150,0,4700,100,0,4800);
  const out=relaxKnees({xyz,indices:[0,1,2,2,1,0],panels:[2,2,2]},rig.knee);
  assert.ok(out[3]<110);
  assert.equal(xyz[3],150);
  assert.equal(out[5],4700);
  assert.equal(out[0],100);
});

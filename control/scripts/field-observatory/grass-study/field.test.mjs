import test from 'node:test';
import assert from 'node:assert/strict';
import {field,mesh,height,svg} from './field.js';
import {walker,pose} from './walker.js';

test('reproducible placement, roots and four atlas slots',()=>{
  const roots=field();
  assert.deepEqual(field(),roots);
  assert.equal(roots.length,8500*8);
  for(let i=0;i<roots.length;i+=8){
    const [x,y,z,h,a,b,,layer]=roots.subarray(i,i+8);
    assert.ok(Math.abs(z+.025-height(x,y))<1e-5);
    assert.ok(h>0 && Math.abs(Math.hypot(a,b)-1)<1e-5);
    assert.ok([0,1,2,3].includes(layer));
  }
  assert.equal(new Set([0,1,2,3].map(svg)).size,4);
});
test('submitted grass budgets and finite vertices',()=>{
  for(const [mode,count] of [272000,17000,51000,102000].entries()){
    const v=mesh(mode);
    assert.ok(v.every(Number.isFinite));
    assert.equal(v.length/24*8500,count);
    for(let j=3;j<v.length;j+=8)assert.equal(v[j],mode);
  }
});
test('walker keeps one buffer size and follows terrain',()=>{
  const length=walker(0).length;
  for(const t of [0,.5,2,4,7,9,10]){
    const [x,y,z]=pose(t),v=walker(t);
    assert.equal(height(x,y),z);
    assert.ok(v.every(Number.isFinite));
    assert.equal(v.length,length);
  }
});

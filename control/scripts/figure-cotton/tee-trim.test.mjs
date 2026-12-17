import test from 'node:test';
import assert from 'node:assert/strict';
import { trimCoordinates } from './tee-trim.js';

test('tee edges use physical distance to segments, including mirrored sleeves',()=>{
  const xyz=Int16Array.from([
    -200,0,0, 200,0,0, 0,160,0, 0,-60,0,
    -2000,-100,0, -2000,100,0, -2000,0,120,
    2000,-100,0, 2000,100,0, 2000,0,120,
  ]);
  const panels=[0,0,0,0,1,1,1,1,1,1];
  const indices=[0,1,2, 1,0,3, 4,5,6, 7,8,9];
  const trim={neck:[0,1],inside:[3],sleeves:[[4,5],[7,8]]};
  const {coords,refit}=trimCoordinates({xyz,panels,indices},trim);
  assert.equal(coords[8],16);
  assert.equal(coords[12],0);
  const pose=Float32Array.from(xyz,x=>x/10000);
  pose[20]=.021;
  refit(pose);
  assert.ok(Math.abs(coords[25]-21)<.001);
  pose[20]=.012;
  refit(pose);
  for(const i of [6,9]) {
    assert.equal(coords[i*4],60);
    assert.equal(coords[i*4+1],12);
    assert.equal(coords[i*4+2],0);
  }
});

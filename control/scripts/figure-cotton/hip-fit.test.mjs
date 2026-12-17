import test from 'node:test';
import assert from 'node:assert/strict';
import {hipProfile,hipRest,rearJoin} from './hip-fit.js';

test('rear yokes differ by cut and meet the side panel without a front seam',()=>{
  const drops=['leggings','training','jogger'].map(cut=>{
    const [edge,line]=hipProfile(0,-140,900,1000,cut);
    for(const y of [0,130]) {
      const [a,b,reach]=hipProfile(95,y,900,1000,cut);
      assert.equal(a,b);
      assert.equal(reach,0);
    }
    return line-edge;
  });
  assert.ok(drops[0]>drops[1] && drops[1]>drops[2] && drops[2]>0);
});

test('hip fit mirrors across the centre and leaves the top fixed',()=>{
  for(const x of [0,20,90,150]) {
    assert.deepEqual(hipProfile(x,-110,900,1000,'training'),hipProfile(-x,-110,900,1000,'training'));
    assert.ok(Math.abs(hipProfile(x,-110,1000,1000,'leggings')[3])<.001);
  }
});

test('rest smoothing preserves station height and rear correction stays local',()=>{
  const xyz=Int16Array.of(1600,0,8500,1800,0,8600,1600,0,8700,0,-1100,8100,0,-900,8200,0,-900,8000);
  const p={xyz,indices:[0,1,2,3,4,5]};
  const out=hipRest(p,1000);
  assert.ok(out[3]<xyz[3]);
  for(let i=2;i<xyz.length;i+=3) assert.equal(out[i],xyz[i]);
  const original=out.slice();
  rearJoin(p,1000)(out);
  assert.deepEqual(out.slice(0,9),original.slice(0,9));
  assert.ok(out[10]>original[10]);
  assert.equal(xyz[3],1800);
});

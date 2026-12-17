import assert from 'node:assert/strict';
import test from 'node:test';
import {profile} from './growth.js';
import {grove} from './grove.js';
import {leaves} from './spray.js';

function apex(sprays){
  let top=0;
  for(const [,,z,,pitch,size] of sprays)for(const leaf of leaves){
    top=Math.max(top,z+leaf.point(0,1)[1]*size*Math.sin(pitch));
  }
  return top;
}
test('highest resting midrib tip meets each stage target without scaling leaves',()=>{
  let previous=0;
  for(const [i,height] of [2,7,20,28].entries()){
    const p=profile(i);
    assert.ok(Math.abs(apex(p.sprays)-height)<1e-6);
    assert.equal(p.keys.length,new Set(p.keys).size);
    assert.equal(p.keys.length,p.sprays.length);
    assert.ok(p.diameter>previous);
    previous=p.diameter;
    for(let j=2;j<p.wood.length;j+=8)assert.ok(p.wood[j]>=0&&p.wood[j]<=height);
    for(const spray of p.sprays)assert.ok(spray[5]>=.36&&spray[5]<=.44);
  }
});
test('forest instances retain reference heights through placement and yaw',()=>{
  const {trees}=grove();
  const counts=[0,0,0,0];
  for(const t of trees){
    counts[t.stage]++;
    assert.ok(Math.abs(apex(t.sprays)-t.model.height)<1e-6);
  }
  assert.deepEqual(counts,[12,18,14,4]);
});
test('first fork and underside of lateral branches clear the design limits',()=>{
  for(const [i,fork] of [.45,2.5,4.5,6].entries()){
    const p=profile(i);
    assert.ok(Math.abs(p.fork-fork)<1e-6);
    assert.ok(p.underside>=[.4,2.4,4.3,5.5][i]&&p.underside<=fork);
  }
});

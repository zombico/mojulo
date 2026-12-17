import test from 'node:test';
import assert from 'node:assert/strict';
import {grove} from './grove.js';
import {field,mesh,height} from '../grass-study/field.js';
test('single-card meadow and shared grove geometry',()=>{
  const [tree,instances]=grove();
  assert.equal(field().length*mesh(1).length/192,17000);
  assert.equal(instances.length/8,12);
  assert.equal(tree.length*instances.length/192,45684);
  assert.ok(tree.every(Number.isFinite));
  for(let i=0;i<instances.length;i+=8){
    const [x,y,z]=instances.subarray(i,i+3);
    assert.ok(Math.abs(height(x,y)-.09-z)<1e-5);
  }
  for(let i=0;i<tree.length;i+=8){
    assert.ok(tree[i+3]===6||tree[i+3]===7);
    if(tree[i+3]===7){
      assert.ok(tree[i+2]>2);
      assert.ok([0,1].includes(tree[i+4])&&[0,1].includes(tree[i+5]));
    }
  }
});
test('oak keeps a high crown without overextending its lateral limbs',()=>{
  const [tree]=grove();
  let reach=0,top=0,left=0,right=0;
  for(let i=0;i<tree.length;i+=8){
    const x=tree[i],y=tree[i+1],z=tree[i+2];
    if(tree[i+3]===6)reach=Math.max(reach,Math.hypot(x,y));
    top=Math.max(top,z);
    left=Math.min(left,x);
    right=Math.max(right,x);
  }
  assert.ok(top>7 && top<7.6);
  assert.ok(reach/top<.43);
  assert.ok((right-left)/top<.9 && (right-left)/top>.7);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {sites,branches} from './oak.js';
import {grove} from './grove.js';
import {leaves,mesh} from './spray.js';
import {hiker} from './reference.js';

test('individual mesh and cutout have identical midrib lengths',()=>{
  const m=mesh(1);
  for(const [j,l] of leaves.entries()){
    const p=(i,k)=>m[48*j+8*i+k];
    const length=Math.hypot(...[0,1,2].map(k=>(p(2,k)+p(5,k)-p(0,k)-p(1,k))*.5));
    assert.ok(Math.abs(length-l.L)<1e-6);
  }
  const z=hiker(0,0).filter((_,i)=>i%8===2);
  assert.equal(Math.max(...z)-Math.min(...z),1.75);
});
test('all 48 crowns and the standalone tree respect blade limits',()=>{
  const trees=grove().trees;
  for(const [name,groups] of [['oak',[sites]],['grove',trees.map(t=>t.sprays)]]){
    const lens=[],heights=[];
    for(const group of groups){
      let top=0;
      for(const [,,z,,b,s] of group)for(const l of leaves){
        lens.push(s*l.L);
        const [,y]=l.point(0,1);
        top=Math.max(top,z+y*s*Math.sin(b));
      }
      heights.push(top);
    }
    lens.sort((a,b)=>a-b);
    assert.ok(lens[0]>=.1&&lens.at(-1)<=.2);
    console.log(name,lens.length,lens[0],lens[lens.length>>1],lens.at(-1),Math.min(...heights),Math.max(...heights));
  }
  const old=branches.flatMap(p=>leaves.map(l=>l.L*p[5])).sort((a,b)=>a-b);
  console.log('Previous median',old[old.length>>1]);
});

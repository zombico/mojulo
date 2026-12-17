import test from 'node:test';
import assert from 'node:assert/strict';
import {valley,step,surface,displace,launch,travel,waterHeights} from './whitecap.mjs';
import {fluidVolume} from '../../lib/graph/rupa/fluid.js';

test('dry ground has no splash or displacement',()=>{
  const s=valley();
  assert.deepEqual(launch(s,10,12,'heavy',1),[]);
  assert.equal(displace(s,10,12,'heavy'),0);
  assert.equal(surface(s,0,12),null);
});

test('waterline extends under a dry cliff instead of scaling the wall',()=>{
  const s=valley(),k=825,out=new Float32Array(3600);
  s.field.fluid.d[k]=.3;
  s.field.h[k+1]=50;
  waterHeights(s.field,out);
  assert.equal(out[k+1],out[k]);
  assert.equal(s.field.h[k+1],50);
});

test('impact strength, water budget, droplets and secondary contacts',()=>{
  const s=valley();
  for(let i=0;i<730;i++)step(s);
  const x=10.5,y=12.7;
  const drops=launch(s,x,y,'heavy',42);
  assert.deepEqual(drops,launch(s,x,y,'heavy',42));
  assert.ok(drops.length>launch(s,x,y,'step',42).length);
  const before=fluidVolume(s.field);
  const small=displace(s,x,y,'step');
  assert.ok(small>0&&displace(s,x,y,'heavy')>small);
  assert.ok(Math.abs(before-fluidVolume(s.field))<1e-9);
  let landed=0;
  for(const d of drops){
    for(let i=0;i<125;i++){
      const p=travel(s,d,1/60);
      if(!p)break;
      if(p.landed){
        assert.equal(p.z,surface(s,p.x,p.y).z);landed++;break;
      }
    }
  }
  assert.ok(landed>drops.length/2);
});

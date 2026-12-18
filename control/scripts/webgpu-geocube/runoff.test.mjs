import test from 'node:test';
import assert from 'node:assert/strict';
import {valley,step,edit} from './runoff.mjs';

function run(s,opts){
  for(let i=0;i<600;i++)step(s,opts);
  assert.ok(Math.abs(s.input-s.stored-s.out)<1e-7);
  assert.ok(s.field.fluid.d.every(x=>Number.isFinite(x)&&x>=0));
  return s;
}
test('Cascades pool fills, spills south and responds to the same bed edits',()=>{
  const plain=run(valley(),{}),rock=valley(),hole=valley();
  edit(rock,'rock',14.25,11.25);
  edit(hole,'crater',14.25,11.25);
  run(rock,{});run(hole,{});
  const k=22*80+28;
  assert.ok(plain.out>.1&&rock.out<plain.out&&hole.out<rock.out);
  assert.ok(hole.field.fluid.d[k]>plain.field.fluid.d[k]+.5);
  assert.equal(rock.field.fluid.d[k],0);
  assert.equal(plain.input,hole.input);
});
test('rain and finite snow can each reach the river without the waterfall',()=>{
  const s=valley(),initial=s.snowLeft;
  run(s,{spring:false,thaw:true});
  assert.ok(s.out>0&&Math.abs(s.melt-initial)<1e-7);
  assert.ok(s.snow.every(x=>x===0));
  const r=run(valley(),{spring:false,rain:true});
  assert.ok(r.out>0&&Math.abs(r.rain-81)<1e-7);
});
test('combined inputs and a live bed change preserve volume',()=>{
  const s=valley();
  for(let i=0;i<300;i++)step(s,{spring:true,rain:true,thaw:true});
  edit(s,'crater',12,10);edit(s,'rock',9,12);
  run(s,{spring:false});
});

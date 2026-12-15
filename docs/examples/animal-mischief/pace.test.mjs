import test from 'node:test';
import assert from 'node:assert/strict';
import {cycle,stance,pawStep} from './pace.mjs';

test('loaded pads hold the same world print across different step sizes',()=>{
 for(const side of [-1,1])for(const front of [false,true]){
  for(const hz of [24,30,60,120]){
   let print,checked=0;
   for(let i=0;i<hz;i++){
    const d=i*2.6/hz,p=pawStep(d,side,front);
    if(p.lift>1e-10){print=undefined;continue}
    if(print!==undefined){assert.ok(Math.abs(print-d-p.forward)<1e-8);checked++}
    print=d+p.forward;
   }
   assert.ok(checked>6);
  }
 }
});
test('same-side feet recover together with a slight hind lead and no airborne beat',()=>{
 for(let i=0;i<100;i++){
  const d=cycle*i/100;
  for(const front of [false,true]){
   const l=pawStep(d,-1,front),r=pawStep(d,1,front);
   assert.equal(l.lift*r.lift,0);
   assert.ok(Math.abs(l.forward-pawStep(d+cycle/2,1,front).forward)<1e-9);
  }
 }
 const d=cycle*(stance+.035);
 assert.ok(pawStep(d,1,false).lift>0);
 assert.equal(pawStep(d,1,true).lift,0);
});
test('swing closes continuously at the next paw plant',()=>{
 for(const front of [false,true]){
  const t=cycle*(front?1.06:1);
  for(const k of ['forward','out','curl','lift']){
   assert.ok(Math.abs(pawStep(t-1e-7,1,front)[k]-pawStep(t+1e-7,1,front)[k])<1e-6);
  }
 }
});

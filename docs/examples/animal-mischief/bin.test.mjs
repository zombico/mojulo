import test from 'node:test';
import assert from 'node:assert/strict';
import {startDial,warmth,turn,listen,rummage} from './bin.mjs';

test('two distinct clicks are required, and a miss keeps the first click',()=>{
 for(const dt of [1/60,1/24,.07]){
  const d=startDial();
  assert.equal(listen(d),false);
  for(const direction of [1,-1]){
   for(let t=0;t<3&&warmth(d)<.92;t+=dt)turn(d,direction,dt);
   assert.ok(listen(d));
   assert.ok(!listen(d));
  }
  assert.equal(d.stage,2);
  const angle=d.angle;
  turn(d,1,dt);
  assert.equal(d.angle,angle);
  assert.equal(d.time,dt);
 }
});
test('the lid clears the dive, feet alternate and the bin settles after the reveal',()=>{
 let left=false,right=false;
 for(let i=0;i<=640;i++){
  const p=rummage(i/100);
  if(p.dive>.1)assert.equal(p.lid,1);
  if(p.wiggle>.9){left||=p.kick<-.85;right||=p.kick>.85}
  if(p.prize>.5)assert.ok(i>320);
  assert.ok(Math.abs(p.rock)<.16);
 }
 assert.ok(left&&right);
 assert.equal(rummage(4.9).prize,1);
 const done=rummage(6.4);
 assert.ok(done.done&&!done.rock&&!done.dive&&!done.lid&&!done.prize);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {listeningStand} from './standing.mjs';

test('the listening stand plants both feet and respects calibrated shoulder spacing',()=>{
  const shoulders={shL:{yaw:-5,roll:0},shR:{yaw:8,roll:0}};
  const fit=(_,base)=>({...base,...shoulders});
  const at=x=>listeningStand({joints:{hipR:[x,0,0],hipL:[-x,0,0]}},fit);
  const p=at(.1);
  assert.equal(p.support,'both');
  assert.equal(p.shift.x*2,at(.2).shift.x);
  assert.ok(Math.abs(p.shift.x)<.1 && p.stagger>0);
  assert.ok(p.shL.yaw>shoulders.shL.yaw && p.shR.yaw<shoulders.shR.yaw);
  assert.notEqual(p.elbowL,p.elbowR);
  assert.equal(shoulders.shL.yaw,-5);
});

import {settle} from './standing.mjs';
test('settling preserves locomotion, planted targets and explicit gestures',()=>{
 const pose={support:'both',shift:{x:0,y:.002},fingersL:{thumb:0,index:0,middle:0,ring:0,little:0},fingersR:'fist',head:{yaw:12},stagger:.09};
 assert.equal(settle(pose,-1,.2),pose);
 const p=settle(pose,2.1,.2);
 assert.equal(p.fingersR,'fist');
 assert.ok(p.fingersL.little>p.fingersL.index);
 assert.ok(p.spine.arch>0 && Math.abs(p.shift.x)<.007);
 assert.equal(p.head,pose.head);
 assert.equal(p.stagger,pose.stagger);
 assert.equal(pose.shift.x,0);
});

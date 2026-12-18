import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPerformance} from '../../lib/graph/jigsaw-sand/performance.js';
import {CLAVICLE_IN} from '../../lib/graph/polygonizer/figure-vajra.js';

function sample(angle,sideways=false){
 const zero=[0,0,0],rig=[];
 function joint(id,parentId,role,s,at){
  rig.push({id,parentId,role,s,at,offset:zero,apart:zero});
 }
 joint('body',null,'torso',0,zero);
 for(const s of [-1,1]){
  joint('cap'+s,'body','shoulder',s,[300*s,500,0]);
  joint('arm'+s,'body','upperArm',s,[300*s,500,0]);
  joint('wrist'+s,'arm'+s,'forearm',s,[0,-370,0]);
 }
 const st={height:0,turn:0,shift:0,torso:zero,head:zero,armL:sideways?[0,0,angle]:[-angle,0,0],armR:zero,elbowL:zero,elbowR:zero};
 return createPerformance({rig,motion:'biped',performanceRig:{stances:{lift:st},attacks:{}}}).sample('lift',0);
}
test('Vajra collarbone pivot carries the bell and the entire arm in either raise plane',()=>{
 for(const angle of [0,15,30,60,90,105,130,155])for(const lateral of [false,true]){
  const r=sample(angle,lateral),a=r.arm1.pivot,b=r.wrist1.pivot;
  const reach=600*CLAVICLE_IN,theta=Math.min(25,Math.max(0,(angle-30)/3))*Math.PI/180;
  assert.ok(Math.abs(a[1]-500-reach*Math.sin(theta))<1e-6);
  assert.ok(Math.abs(a[0]-300-reach*(Math.cos(theta)-1))<1e-6);
  assert.deepEqual(a,r.cap1.pivot);
  assert.deepEqual(r['arm-1'].pivot,[-300,500,0]);
  assert.ok(Math.abs(Math.hypot(...b.map((v,j)=>v-a[j]))-370)<1e-6);
  assert.ok(Math.abs(a[1]-b[1]-370*Math.cos(angle*Math.PI/180))<1e-6);
 }
});
test('the bell follows forward elevation continuously across horizontal',()=>{
 const a=sample(89.9).cap1.rotation,b=sample(90.1).cap1.rotation;
 assert.ok(Math.abs(a[5])>.5);
 assert.ok(a.every((v,j)=>Math.abs(v-b[j])<.003));
});

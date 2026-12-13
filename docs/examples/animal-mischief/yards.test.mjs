import test from 'node:test';
import assert from 'node:assert/strict';
import {railWidth,stride,footfall,cap,rails,nearRail,along,landing,yardAt,spots} from './yards.mjs';

test('lane to front walk stays on the cap across corners at different frame rates',()=>{
 for(const step of [.035,.158,.249]){
  let p=nearRail(18.82,4.8);
  for(const [a,b,x,y] of [[0,-1,18,3.5],[-1,0,2.43,3.5],[0,1,2.43,6]]){
   for(let i=0;i<Math.ceil(18/step);i++){
    const q=along(p.x,p.y,a,b,step);
    if(!q)break;
    assert.ok(nearRail(q.x,q.y).d<1e-6);
    assert.ok(Math.hypot(q.x-p.x,q.y-p.y)<=step+1e-6);
    p=q;
   }
   assert.ok(Math.hypot(p.x-x,p.y-y)<1e-6);
  }
 }
});
test('the T junction accepts early or late turns without jumping across the corner',()=>{
 for(const y of [9.76,10,10.21]){
  let p={x:18,y};
  for(let i=0;i<10;i++)p=along(p.x,p.y,-1,0,.12);
  assert.equal(p.y,10);
  assert.ok(p.x<17.2);
 }
});
test('drops reach the indicated yard and never switch sides when obstructed',()=>{
 const clear=()=>true;
 for(const [dir,name] of [[1,'Laundry court'],[-1,'Pumpkin patch']]){
  const p=landing(16,10,0,dir,clear);
  assert.equal(yardAt(p.x,p.y),name);
 }
 assert.equal(landing(18,6,-1,0,x=>x>18),undefined);
 assert.ok(landing(18,6,-1,0,x=>x<17).x<17);
});
test('ground sightings respect facing, solid cover, height and clock',()=>{
 const chef={x:17,y:16.6,angle:0,task:'check'};
 assert.ok(spots(chef,17,14,0,[]));
 assert.ok(!spots(chef,17,14,cap,[]));
 assert.ok(!spots(chef,17,14,0,[[16.4,16,1.6,.08]]));
 assert.ok(!spots(chef,17,19,0,[]));
 assert.ok(!spots({...chef,task:'inside'},17,14,0,[]));
 assert.ok(rails.every(r=>r.length>0));
});

test('quiet walk keeps at least three paw targets down and inside the cap',()=>{
 const lifts=new Set();
 for(let i=0;i<200;i++){
  const distance=i*stride/200;
  let down=0;
  for(const side of [-1,1])for(const front of [false,true]){
   const step=footfall(distance,side,front);
   assert.ok(Math.abs(step.lateral)<railWidth/2);
   if(step.lift<1e-8)down++;
   else lifts.add([side,front].join());
  }
  assert.ok(down>=3);
 }
 assert.equal(lifts.size,4);
});

test('planted steps hold their world position as Grande advances',()=>{
 for(const side of [-1,1])for(const front of [false,true]){
  const start=stride*((side<0 ? .5 : 0)+(front ? .25 : 0));
  const print=start+footfall(start,side,front).forward;
  for(let i=1;i<75;i++){
   const d=start+stride*i/100;
   const foot=footfall(d,side,front);
   assert.ok(foot.lift<1e-8);
   assert.ok(Math.abs(d+foot.forward-print)<1e-8);
  }
 }
});

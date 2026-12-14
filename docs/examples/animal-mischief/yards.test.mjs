import test from 'node:test';
import assert from 'node:assert/strict';
import {supports,roofHeight} from './climb.mjs';
import {gardenAt,gardens,rear,highRoutes,highStep,supportPoint,onRoof,railWidth,stride,footfall,cap,rails,nearRail,along,landing,yardAt,spots} from './yards.mjs';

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

test('the elevated paths meet real fence, maple and roof surfaces',()=>{
 const paths=highRoutes(supports.filter(s=>s.branch),roofHeight);
 const forks=paths.filter(r=>r.kind==='fork');
 assert.equal(forks.length,2);
 for(const r of paths){
  if(r.z===cap)assert.equal(nearRail(r.x,r.y).d,0);
  if(r.h===roofHeight)assert.ok(onRoof(r.u,r.v));
  if(r.kind==='fork'||r.kind==='arbor'){
   const x=r.kind==='fork'?r.x:r.u;
   const b=paths.find(p=>p.kind==='branch'&&p.y===r.y);
   const join=supportPoint(b,x,r.y);
   assert.ok(join.d<1e-6);
   assert.equal(join.z,r.kind==='fork'?r.z:r.h);
  }
 }
 for(let y=9.86;y<=24.18;y+=.02)assert.ok(onRoof(24.8,y));
 assert.ok(!onRoof(21,16)&&!onRoof(25,24.6));
});
test('each sloped support can be walked both ways with bounded steps',()=>{
 const paths=highRoutes(supports.filter(s=>s.branch),roofHeight);
 for(const r of paths)for(const dir of [-1,1])for(const dt of [1/120,1/60,1/15]){
  let p=dir>0?{x:r.x,y:r.y,z:r.z}:{x:r.u,y:r.v,z:r.h};
  const step=dt*1.62;
  for(let i=0;i<Math.ceil(8/step);i++){
   const q=highStep([r],p.x,p.y,p.z,dir*r.dx,dir*r.dy,step);
   if(!q)break;
   assert.ok(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<=step+1e-6);
   assert.ok(q.z>=cap-1e-6&&q.z<=roofHeight+1e-6);
   p=q;
  }
  assert.ok(Math.abs(p.z-(dir>0?r.h:r.z))<1e-6);
  assert.ok(Math.abs(p.s-(dir>0?r.length:0))<1e-6);
 }
});
test('a turn can start near a junction but cannot pull Grande up from the lane',()=>{
 const paths=highRoutes(supports.filter(s=>s.branch),roofHeight);
 for(const z of [0,.73,2.24])assert.equal(highStep(paths,18,6,z,1,0,.08),null);
 assert.equal(highStep(paths,18,6.51,cap,1,0,.08),null);
 const p=highStep(paths,18,6.2,cap,1,0,.08);
 assert.equal(p.x,18);
 assert.ok(Math.abs(p.y-6.12)<1e-6);
 assert.equal(p.z,cap);
});

test('the shared rear fence reaches six distinct gardens without a lane',()=>{
 const names=new Set();
 let x=gardens[0].left;
 for(const g of gardens){
  const mid=(g.left+g.right)/2;
  while(x<mid-.001){
   const next=along(x,rear,1,0,Math.min(.09,mid-x));
   assert.ok(next&&next.x>x);
   assert.equal(next.y,rear);
   x=next.x;
  }
  for(const side of [-1,1]){
   const p=landing(x,rear,0,side,(u,v)=>!!gardenAt(u,v));
   assert.ok(p&&side*(p.y-rear)>0);
   names.add(gardenAt(p.x,p.y));
  }
  assert.equal(gardenAt(x,g.south-.1),'');
  assert.equal(gardenAt(x,g.north+.1),'');
 }
 assert.equal(names.size,6);
});
test('neighbour openings alternate sides and the west entrance meets the lane',()=>{
 assert.ok(nearRail(27.2,1.58).d>.6);
 for(const [x,y] of [[33.4,4.85],[39.6,-4.85]]){
  assert.ok(nearRail(x,y).d>.65);
  assert.ok(nearRail(x,-y).d<.01);
  assert.ok(nearRail(x,rear).d<.01);
 }
});

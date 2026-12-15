import test from 'node:test';
import assert from 'node:assert/strict';
import {cap} from './yards.mjs';
import {trunkPose,transfer,roofHeight,jumpPose,leapPlan,fenceGrip,fencePose,footHeight,canClimb,supports,shaftPose,anchorHeight} from './climb.mjs';

const grande={hand:1.34,step:.366,wrap:.2};
test('the first brace brings the cap within reach',()=>{
 assert.equal(fenceGrip.top,cap);
 assert.ok(grande.hand<cap);
 assert.ok(canClimb(fenceGrip,grande));
 assert.ok(!canClimb(fenceGrip,{...grande,hand:1.2}));
 assert.ok(!canClimb({...fenceGrip,top:1.62},grande));
 assert.ok(!canClimb({...fenceGrip,steps:[.31,.94,1.2]},grande));
});
test('a reachable height alone cannot enable a smooth surface',()=>{
 assert.ok(!canClimb({...fenceGrip,kind:'wall'},grande));
 for(const s of supports){
  assert.ok(canClimb(s,grande));
  assert.ok(!canClimb({...s,steps:[]},grande));
  assert.ok(!canClimb({...s,steps:s.steps.slice(1)},grande));
  assert.ok(!canClimb(s,{...grande,hand:1.22}));
 }
 assert.ok(!canClimb({...supports.find(s=>s.kind==='pipe'),radius:.35},grande));
});
test('fence animation starts on the ground and transfers both paws to the cap',()=>{
 assert.equal(fencePose(0).rise,0);
 assert.equal(fencePose(1).rise,cap);
 for(const side of [-1,1]){
  assert.equal(footHeight(0,side),0);
  assert.equal(footHeight(1,side),cap);
  const heights=Array.from({length:201},(_,i)=>footHeight(i/200,side));
  for(const hold of fenceGrip.steps.slice(0,2))assert.ok(heights.includes(hold));
  // Backing down still uses all four crosspieces.
  const descent=heights.map((_,i)=>footHeight(1-i/200,side,true));
  for(const hold of fenceGrip.steps)assert.ok(descent.some(h=>Math.abs(h-hold)<1e-6));
 }
});
test('a diagonal pair stays braced on every shaft step, in either direction',()=>{
 const steps=[.26,.56,.88];
 for(let i=300;i>=0;i--){
  const {left,right,rise}=shaftPose(i/100,steps.length);
  assert.ok(Number.isInteger(left)||Number.isInteger(right));
  assert.ok(anchorHeight(steps,rise)>=0&&anchorHeight(steps,rise)<=.88);
 }
 for(let i=0;i<=steps.length;i++)assert.equal(anchorHeight(steps,i),steps[i-1]??0);
});

test('only fixed ladders and secured pipes lead to the roof',()=>{
 const routes=supports.filter(s=>s.roof);
 assert.deepEqual(routes.map(s=>s.kind).sort(),['ladder','pipe']);
 for(const s of routes){
  assert.ok(!canClimb({...s,secured:false},grande));
  assert.ok(!canClimb({...s,steps:s.steps.slice(0,5)},grande));
  assert.equal(transfer(s,.76).rise,s.steps.at(-1));
  assert.equal(transfer(s,1).rise,roofHeight);
 }
});
test('trees finish at a braced branch, poles stop at a hold',()=>{
 for(const s of supports.filter(s=>s.kind==='bark')){
  assert.ok(s.branch>1);
  assert.equal(transfer(s,1).rise,s.steps.at(-1));
 }
 const pole=supports.find(s=>s.kind==='timber');
 assert.ok(!pole.branch&&!pole.roof);
});
test('short jumps load first, fall under gravity and settle on the ground',()=>{
 for(const height of [cap,2.24,roofHeight]){
  assert.equal(jumpPose(height,.1).u,0);
  assert.ok(jumpPose(height,.1).dip>0);
  let prev=0,impact=false;
  for(let i=0;i<=150;i++){
   const p=jumpPose(height,i/100);
   assert.ok(p.u>=prev&&p.u<=1);
   assert.ok(p.z>=0&&p.z<height+.03);
   if(p.u===1&&p.dip>.1)impact=true;
   prev=p.u;
  }
  assert.ok(impact);
  const end=jumpPose(height,1.5);
  assert.ok(end.done&&end.u===1&&end.z<1e-6&&end.dip<1e-6);
 }
});

test('both feet load, launch and tuck together after the reach',()=>{
 assert.equal(fencePose(.39).reach,1);
 assert.ok(fencePose(.5).dip>.07);
 assert.equal(footHeight(.5,1),.63);
 assert.ok(fencePose(.7).tuck>.9);
 for(let i=0;i<=100;i++)assert.equal(footHeight(i/100,1),footHeight(i/100,-1));
 for(const s of supports.filter(s=>s.roof)){
  assert.ok(transfer(s,.8).dip>.06);
  assert.ok(transfer(s,.88).tuck>.9);
 }
});
test('trunk grips pass each other while one diagonal pair remains fixed',()=>{
 for(const s of supports.filter(s=>['bark','timber'].includes(s.kind))){
  const n=s.steps.length,beats=n*2+1;
  for(let i=0;i<beats;i++){
   const at=u=>trunkPose(n*(i+u)/beats,n);
   const fixed=i%2?'left':'right',free=i%2?'right':'left';
   assert.equal(at(.08)[fixed],at(.92)[fixed]);
   assert.ok(at(.08)[free]<at(.92)[free]);
   assert.ok(at(.5).arc>.99);
   if(i&&i<beats-1){
    assert.ok(at(.08)[free]<at(.08)[fixed]);
    assert.ok(at(.92)[free]>at(.92)[fixed]);
   }
  }
  for(const k of [0,n]){
   const p=trunkPose(k,n);
   assert.equal(p.left,k);assert.equal(p.right,k);assert.equal(p.rise,k);
  }
 }
});

test('leap carries measured movement and ends before blocked ground',()=>{
 const plan=(velocity,limit=10)=>leapPlan(1,0,velocity,0,0,0,(x,y)=>y<limit);
 assert.equal(plan(0).dy,.54);
 assert.ok(plan(2.6).dy>plan(0).dy&&plan(2.6).dy<plan(4.6).dy);
 assert.equal(plan(6).dy,1.3);
 assert.ok(plan(4.6,.8).dy<.8);
 assert.equal(plan(4.6,.25),null);
 assert.ok(leapPlan(1,4,0,-1,0,0,()=>true).dx>0);
});
test('forepaws stay planted as the chest brakes and the hind paws follow',()=>{
 for(const [height,speed,distance] of [[0,0,.57],[0,1,1.37],[cap,0,.87],[roofHeight,0,.98]]){
  let previous=0,front=false,rear=false;
  for(let i=0;i<=150;i++){
   const p=jumpPose(height,i/100,speed,distance);
   assert.ok(p.run>=previous&&p.run<=1);
   previous=p.run;
   if(p.u<1)continue;
   assert.ok(Math.abs(p.run*distance+p.fore-distance)<1e-6);
   if(!front)assert.ok(p.rear>.13&&p.pitch<0);
   front=true;
   if(p.land>.15){assert.ok(p.rear<1e-6);rear=true}
  }
  assert.ok(front&&rear);
 }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {ledges,verticalRoute,ascent} from './vertical.mjs';

const reach={body:1.055,step:.367,hand:1.321,toe:.073};
const cases=ledges.map(c=>({...c,toe:reach.toe,mode:verticalRoute(c,reach)}));
test('stand, heel lift and secured step are different limits',()=>{
 assert.deepEqual(cases.map(c=>c.mode),['stand','tiptoe','hop',null]);
 const [,bank,shed]=cases;
 assert.equal(verticalRoute(bank,{...reach,toe:0}),null);
 assert.equal(verticalRoute({...bank,ground:[0,.17]},reach),null);
 assert.equal(verticalRoute({...shed,rail:0},reach),null);
 assert.equal(verticalRoute({...shed,rail:.6},reach),null);
});
test('both feet keep separate ground heights while the heels lift',()=>{
 const bank=cases[1];
 for(const t of [.84,1,1.15,1.21,1.28]){
  const p=ascent(bank,t);
  assert.deepEqual(p.pads.map(a=>a.z),bank.ground);
  assert.ok(p.pads.every(a=>a.roll>0));
  assert.ok(p.up>.13&&p.up<=.13+reach.toe);
 }
});
test('hold the lip through the pull, clear it with the hind toes, then land',()=>{
 for(const c of cases.slice(0,-1)){
  for(const t of [1.59,1.81,2.03]){
   const p=ascent(c,t);
   assert.ok(p.pads.every(a=>a.grip===1&&a.handY===-.012&&a.handZ===c.height+.025));
  }
  for(let i=0;i<=335;i++){
   const p=ascent(c,i/100);
   for(const a of p.pads)if(a.foot>=0)assert.ok(a.z>=c.height-1e-6);
  }
  const end=ascent(c,3.2);
  assert.ok(end.pads.every(a=>a.hand===1&&a.foot>0&&a.z===c.height));
  assert.equal(end.stand,0);
 }
});
test('wooden rail takes the hind feet one after another',()=>{
 const c=cases[2];
 const [a,b]=ascent(c,1.61).pads;
 assert.equal(a.z,c.rail);
 assert.ok(b.z<c.rail);
 assert.ok(ascent(c,1.72).pads.every(p=>p.z===c.rail));
});
test('the smooth wall never gives Grande purchase',()=>{
 const wall=cases[3];
 for(let i=0;i<330;i++){
  const p=ascent(wall,i/100);
  assert.equal(p.clasp,0);
  assert.ok(p.hip<0&&p.up<=reach.toe);
 }
 assert.deepEqual(ascent(wall,3.2),ascent(wall,0));
});
test('bench drive starts with knee flexion and keeps the toes above ground',()=>{
 const c=cases[0],low=ascent(c,1.28),drive=ascent(c,1.39);
 assert.ok(low.up<-.06&&drive.up>low.up);
 assert.ok(drive.pads.every(a=>a.roll>.5&&Math.abs(a.z)<1e-8));
 for(let i=120;i<170;i++)assert.ok(ascent(c,i/100).pads.every(a=>a.z>=0));
});
test('ankles roll on the rail before the two rear paws release in sequence',()=>{
 const c=cases[2],catchPose=ascent(c,1.7),push=ascent(c,1.78);
 assert.ok(push.up>catchPose.up+.1);
 for(const [i,a] of push.pads.entries()){
  assert.equal(a.z,c.rail);
  assert.equal(a.foot,catchPose.pads[i].foot);
  assert.ok(a.roll>catchPose.pads[i].roll+.5);
 }
 const [first,last]=ascent(c,1.82).pads;
 assert.ok(first.z>c.rail&&last.z===c.rail);
});
test('hind legs recover in turn and compress on landing without sliding',()=>{
 for(const c of cases.slice(0,3)){
  const [lead,trail]=ascent(c,2.4).pads;
  assert.ok(lead.fold>trail.fold&&lead.foot>trail.foot);
  const low=ascent(c,2.91),rest=ascent(c,3.2);
  assert.ok(low.up<rest.up-.06);
  assert.deepEqual(low.pads,rest.pads);
 }
});

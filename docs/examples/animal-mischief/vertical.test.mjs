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

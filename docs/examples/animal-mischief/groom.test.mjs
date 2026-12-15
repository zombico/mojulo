import test from 'node:test';
import assert from 'node:assert/strict';
import { guide, coatResponse, shakePose, lowShake } from './groom.mjs';

test('keep eyes, central muzzle and feet clear',()=>{
 for(const side of [-1,1]){
  assert.equal(guide(2,side*.07,.146,.885),null);
  assert.equal(guide(2,side*.02,.2,.8),null);
 }
 assert.equal(guide(1,.1,.1,.09),null);
 assert.equal(guide(0,0,0,.4),null);
});

test('cheeks fan outward symmetrically and crown lifts',()=>{
 const right=guide(2,.185,.09,.824);
 assert.ok(right[0]>0 && right[1]<0 && right[3]>0);
 assert.deepEqual(guide(2,-.185,.09,.824),[-right[0],...right.slice(1)]);
 assert.ok(guide(2,.05,.01,.97)[2]>0);
});

test('fur falls down the body and turns with the tail',()=>{
 assert.ok(guide(1,.2,.1,.4)[2]<0);
 assert.ok(guide(3,0,-.2,.2)[2]<0);
 assert.ok(guide(3,0,-.55,.2)[2]>0);
});

test('soaked coat dries gradually and wetness stays bounded',()=>{
 const coat=coatResponse();
 coat.raining=true;
 coat.update(1,0);
 assert.ok(coat.wet>0 && coat.wet<1);
 coat.update(4,0);
 assert.equal(coat.wet,1);
 coat.raining=false;
 coat.update(1,0);
 assert.ok(coat.wet>.52 && coat.wet<1);
 coat.update(6,0);
 assert.equal(coat.wet,0);
});

test('landing settles first, bin rumple fades and speed response is frame independent',()=>{
 for(const fps of [30,60]){
  const coat=coatResponse();
  coat.impact=coat.mess=1;
  for(let i=0;i<fps;i++)coat.update(1/fps,1);
  assert.equal(coat.impact,0);
  assert.ok(Math.abs(coat.mess-8/9)<1e-6);
  assert.ok(Math.abs(coat.speed-(1-Math.exp(-10)))<1e-6);
  for(let i=0;i<9*fps;i++)coat.update(1/fps,0);
  assert.equal(coat.mess,0);
  assert.ok(coat.speed<1e-6);
 }
});

test('shake travels from head to tail after the eyes close',()=>{
 const first=shakePose(.29);
 assert.equal(first.shut,1);
 assert.ok(first.head>first.shoulders);
 assert.equal(Math.abs(first.hips),0);
 assert.equal(Math.abs(first.brush),0);
 assert.ok(Math.abs(shakePose(.51).brush)>.01);
 assert.equal(Math.abs(shakePose(1.19).head),0);
 assert.notEqual(shakePose(1.19).brush,0);
});

test('spray precedes the puff and the dry pose settles without residual twist',()=>{
 let shed=0;
 for(let i=0;i<=180;i++){
  const p=shakePose(i/60);
  assert.ok(p.shed>=shed && p.shed<=1);
  assert.ok(p.puff>=0 && p.puff<=1);
  shed=p.shed;
 }
 assert.equal(shakePose(.65).puff,0);
 assert.equal(shakePose(1.33).puff,1);
 assert.equal(shakePose(1.33).shed,1);
 const {shed:dry,...rest}=shakePose(2.81);
 assert.equal(dry,1);
 assert.ok(Object.values(rest).every(v=>v===0));
});

test('four-paw shake braces, rolls front to back and lifts on recovery',()=>{
 assert.ok(lowShake(.21).dip<-.04);
 assert.ok(lowShake(.31).frontRoll>0);
 assert.equal(Math.abs(lowShake(.31).backRoll),0);
 assert.ok(lowShake(1.3).dip>0);
 for(let i=0;i<=170;i++){
  const p=lowShake(i/100);
  assert.ok(Math.abs(p.foreShift)<=.032 && Math.abs(p.hindShift)<=.017);
  assert.equal(p.shed,shakePose(i/100).shed);
 }
 const settled=lowShake(1.7);
 for(const key of ['dip','frontRoll','backRoll','foreShift','hindShift','brush']){
  assert.equal(Math.abs(settled[key]),0);
 }
});

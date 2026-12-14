import test from 'node:test';
import assert from 'node:assert/strict';
import {neighbourhood,gateY,yardIndex} from './neighbours.mjs';
import {run} from './yard-run.mjs';
import {backpack,stashPicnic} from './pack.mjs';
import {nearRail,along,cap,spots} from './yards.mjs';

test('a clatter opens a temporary window at the picnic, with both gates kept clear',()=>{
 const s=neighbourhood();
 assert.equal(s.owner.phase,'watch');
 assert.equal(s.station(25.53,-2.83,0),'take');
 s.act('take',false);assert.equal(s.status().carrying,false);
 s.act('ring',false);assert.equal(s.owner.phase,'listening');
 assert.equal(s.act('ring',false),undefined);
 s.field.advance(6);
 assert.equal(s.owner.phase,'inspect');
 assert.equal(yardIndex(s.owner.x),1);
 s.act('take',true);assert.equal(s.status().carrying,false);
 s.act('take',false);assert.equal(s.status().carrying,true);
 assert.equal(s.station(15.74,-5.61,0),'finish');
 s.drop();assert.equal(s.station(15.74,-5.61,0),undefined);
 s.act('take',false);s.act('finish',true);assert.equal(s.status().complete,false);
 s.act('finish',false);assert.equal(s.status().complete,true);
 assert.equal(s.station(25.53,-2.83,0),undefined);
 s.field.advance(18);
 assert.equal(s.owner.phase,'watch');
 assert.ok(Math.hypot(s.owner.x-24.28,s.owner.y+2.58)<.001);
});
test('the physical crash sends the owner through both gates and back',()=>{
 const s=neighbourhood();
 s.use('tap');s.field.advance(3);s.use('post');
 const visits=[],crossings=[];
 for(let j=0;j<37*30;j++){
  const {x,y}=s.owner;
  s.field.advance(1/30);
  const k=yardIndex(s.owner.x);
  if(visits.at(-1)!==k)visits.push(k);
  if(k!==yardIndex(x))crossings.push(y);
  assert.ok(Math.hypot(s.owner.x-x,s.owner.y-y)<.059);
 }
 assert.deepEqual(visits,[2,1,0,1,2]);
 assert.deepEqual(crossings,[gateY,gateY,gateY,gateY]);
 assert.equal(s.snack.mode,'mouth');
 assert.equal(s.owner.phase,'watch');
});
test('stronger impacts interrupt clatter, quieter sounds do not override an impact',()=>{
 const s=neighbourhood();
 s.act('ring',false);s.use('push');s.field.advance(2.4);
 s.act('ring',false);s.field.advance(7);
 assert.equal(s.owner.phase,'inspect');assert.equal(yardIndex(s.owner.x),0);
});
test('runner supports isolated and connected scenarios and respects the wheel lock',()=>{
 const actions=[[0,'tap'],[3,'post']];
 assert.equal(run({actions}).state.owner,undefined);
 const trial=actions=>run({actions,threeYards:true,until:14}).state.owner;
 assert.equal(trial(actions).phase,'inspect');
 assert.equal(trial([[0,'brake'],...actions]).phase,'watch');
 assert.equal(yardIndex(trial([[0,'ring']]).x),1);
});
test('the fence top crosses both lots and stays out of sight',()=>{
 let p={x:17.38,y:-2.1};
 for(const [dx,dy] of [[0,1],[1,0],[0,-1]]){
  for(let i=0;i<200;i++){
   const q=along(p.x,p.y,dx,dy,.085);
   if(!q)break;
   p=q;
   assert.ok(nearRail(p.x,p.y).d<1e-6);
  }
 }
 assert.ok(Math.abs(p.x-27.2)<.01&&Math.abs(p.y+7.28)<.01);
 assert.equal(spots({x:25,y:0,angle:0},25,-2,cap,[]),false);
});
test('a completed run pays once per night, including after reload',()=>{
 const p=backpack();
 assert.ok(stashPicnic(p));
 const saved=backpack(JSON.stringify(p));
 assert.equal(stashPicnic(saved),false);assert.equal(saved.food.cookie,1);
 saved.night++;assert.ok(stashPicnic(saved));assert.equal(saved.food.cookie,2);
});

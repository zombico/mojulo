import test from 'node:test';
import assert from 'node:assert/strict';
import {startDial,warmth,turn,listen,rummage,binEntry} from './bin.mjs';
import {reachRoute} from './climb.mjs';
import {bins} from './pack.mjs';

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


const reach={body:1.055,hand:1.321,step:.367};
test('renew reach at the crate without granting a smooth wall a foothold',()=>{
 const path=(b,platform=0,gap=0)=>reachRoute(reach,{lip:1.265+b.rise,foot:b.rise,platform,gap});
 assert.equal(path(bins[0]),'stand');
 assert.equal(path(bins[1]),'hop');
 const east=bins[2],{height,x}=east.crate;
 assert.equal(path(east),null);
 assert.equal(path(east,height,x-.1),'hop');
 assert.equal(path(east,.45,x-.1),null);
 assert.equal(path(east,height,reach.body*1.301),null);
 assert.equal(path({...east,rise:.86},height,.1),null);
});

test('crossing limits scale with body length and exclude the tail',()=>{
 for(const body of [.7,1.055,1.6]){
  const route=n=>reachRoute({...reach,body},{lip:1.1,foot:.1,gap:n*body});
  assert.equal(route(.49),'step');
  assert.equal(route(.7),'bridge');
  assert.equal(route(.93),'stretch');
  assert.equal(route(1.3),'hop');
  assert.equal(route(1.301),null);
 }
});

test('the second paw catches before the lock, and the final lift matches its rail',()=>{
 for(const [i,route] of ['stand','hop','hop'].entries()){
  const site=bins[i];
  for(const dt of [1/60,.07]){
   let caught=false,ready=false;
   for(let t=0;t<3.4;t+=dt){
    const p=binEntry(t,site,route);
    assert.ok(!p.failed);
    if(p.ready){
     assert.ok(caught);
     assert.equal(p.settle,1);
     assert.ok(Math.abs(p.lift-site.rise)<1e-8);
     ready=true;
    }
    if(p.grab===1)caught=true;
   }
   assert.ok(ready);
  }
 }
 const refused=binEntry(1.2,bins[2],null);
 assert.ok(refused.failed&&!refused.ready);
 assert.equal(refused.grab,0);
 assert.equal(refused.lift,0);
});
test('ankle roll follows the hop off the crate and resets before the dial',()=>{
 assert.equal(binEntry(.81,bins[2],null).roll,1);
 for(const [site,delay] of [[bins[1],0],[bins[2],1.04]]){
  assert.equal(binEntry(delay+.95,site,'hop').roll,0);
  assert.equal(binEntry(delay+1.12,site,'hop').roll,1);
  assert.equal(binEntry(delay+2.1,site,'hop').roll,0);
 }
});

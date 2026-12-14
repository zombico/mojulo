import test from 'node:test';
import assert from 'node:assert/strict';
import {doors,bridge,entrance,restore,nearby,operate,routes} from './bakery.mjs';
import {onRoof} from './yards.mjs';
import {roofHeight} from './climb.mjs';
import {backpack,binExtras} from './pack.mjs';

test('each door maps both ways, and the gallery joins the garage at walking height',()=>{
 for(const d of doors){
  assert.equal(entrance(d.x,d.y,d.z),d);
  assert.equal(entrance(d.x,d.y,d.z+1),undefined);
  assert.equal(operate(restore(),d.floor,d.at).door,d);
 }
 const roof=doors[2];
 assert.equal(roof.z,roofHeight);
 for(let x=roof.x;x<24;x+=.01)assert.ok(bridge(x,roof.y)||onRoof(x,roof.y));
 assert.ok(!bridge(18,roof.y+1));
});
test('loft line requires a linked basket, which persists between visits',()=>{
 const s=restore();
 assert.ok(operate(s,3,-3.83).note);
 assert.equal(s.hook,false);
 operate(s,1,2.88);
 assert.equal(nearby(s,1,2.88),undefined);
 const loaded=restore(JSON.stringify(s));
 assert.equal(operate(loaded,3,-3.83).route,'flour');
 assert.equal(loaded.rescued,null);
});
test('quiet route requires the crank but no basket or line',()=>{
 const s=restore('{');
 assert.ok(operate(s,0,4.4).note);
 operate(s,2,-1.52);
 assert.equal(operate(s,0,4.4).route,'quiet');
 assert.equal(s.hook,false);
 assert.equal(routes.quiet.sample(99).pose.sack,undefined);
});
test('skipped frames fire each landing once and preserve the escape pause',()=>{
 const r=routes.flour;
 const {hits,pose}=r.sample(3.5,0);
 assert.deepEqual(hits,['line','pin','sack']);
 assert.ok(pose.basket>0&&pose.basket<1);
 assert.equal(pose.open,0);
 assert.deepEqual(r.sample(3.5,3.5).hits,[]);
 const open=r.steps.find(link=>link.name==='open');
 assert.equal(r.sample(open.end+.2).pose.escape,0);
 assert.deepEqual(r.sample(r.duration,3.5).hits,['basket','open','escape']);
 assert.equal(r.sample(r.duration).done,true);
});
test('Pip stays free, exits stay active and the bell is unique to the rescue',()=>{
 const s=restore('{"rescued":"quiet","crank":true}');
 assert.equal(nearby(s,1,5.61),null);
 assert.ok(nearby(s,1,doors[0].at).door);
 assert.ok(!binExtras.includes('bell'));
 assert.deepEqual(backpack('{"kept":["bell","bell"]}').kept,['bell']);
 assert.deepEqual(restore('{"rescued":"invalid","hook":"false"}'),restore());
});

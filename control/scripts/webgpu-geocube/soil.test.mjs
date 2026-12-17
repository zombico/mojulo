import test from 'node:test';
import assert from 'node:assert/strict';
import {makeSoil,kitSource} from './soil.mjs';

function step(s,clay=1,water=false,soft=1){
  const ground=()=>({soft,clay,water});
  s.walk(null,0,ground);
  s.walk([0,0,0],.2,ground);
  s.walk([.6,0,0],.2,ground);
}
test('dry ground and wet rock resist impressions while clay outlasts dirt',()=>{
  const s=makeSoil();
  step(s);assert.equal(s.marks.length,0);
  s.weather('rain');s.tick(3);
  step(s,0,false,0);assert.equal(s.marks.length,0);
  step(s,0);step(s,1);assert.equal(s.marks.length,2);
  assert.ok(s.marks[1].strength>s.marks[0].strength);
  s.weather('stop');s.tick(17);
  assert.equal(s.marks.length,1);
  step(s,0);assert.equal(s.marks.length,1);
  s.tick(7);assert.equal(s.marks.length,0);
  s.weather('rain');s.tick(2);assert.equal(s.marks.length,0);
});
test('wet soles transfer a fading mark on dry paths and keep a bounded history',()=>{
  const s=makeSoil();
  step(s,0,true);step(s);step(s);
  assert.equal(s.marks.length,2);assert.ok(s.marks[0].transfer);
  assert.ok(s.marks[0].strength>s.marks[1].strength);
  s.tick(10);assert.equal(s.marks.length,0);
  s.weather('wet');for(let i=0;i<60;i++)step(s);
  assert.equal(s.marks.length,32);
});
test('offline runtime includes stride and Taiji without imports',()=>{
  const kit=Function('return '+kitSource())();
  const s=kit.soil();s.weather('wet');step(s);assert.equal(s.marks.length,1);
  assert.ok(kit.rate(3,0,.65,.55,.38)>kit.rate(3,1,.65,.55,.38));
});

test('a freeze buries the same mud print and a thaw releases moisture',()=>{
  const kit=Function('return '+kitSource())(),cycle=kit.cycle(),s=kit.soil(cycle);
  s.tick(4);step(s);
  const print=s.marks[0];
  assert.ok(print);
  cycle.select('Winter');s.tick(16);
  assert.equal(cycle.state.snow,.15);
  assert.equal(s.nearby([0,0]).length,0);
  assert.equal(s.marks[0],print);
  step(s,0,false,0);
  assert.ok(s.marks.at(-1).powder);
  assert.equal(s.nearby([0,0]).length,1);
  cycle.select('Thaw');s.tick(11);
  assert.ok(cycle.state.snow<.06&&s.wet>.7);
  assert.ok(s.nearby([0,0]).includes(print));
  s.tick(5);assert.equal(cycle.state.snow,0);
  assert.equal(s.marks.some(m=>m.powder),false);
});
test('seasonal history and the visible set have independent limits',()=>{
  const kit=Function('return '+kitSource())(),cycle=kit.cycle(),s=kit.soil(cycle);
  s.tick(4);for(let i=0;i<250;i++)step(s);
  assert.equal(s.marks.length,192);assert.equal(s.nearby([0,0]).length,32);
  assert.equal(s.nearby([40,0]).length,0);
  cycle.pause();const before=cycle.state;s.tick(10);
  assert.deepEqual(cycle.state,before);
  cycle.cycle();s.tick(60);assert.equal(cycle.state.phase,'Autumn');
  assert.equal(cycle.state.snow,0);
});

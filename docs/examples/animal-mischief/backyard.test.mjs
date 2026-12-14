import test from 'node:test';
import assert from 'node:assert/strict';
import {links,playYard,flowing} from './backyard.mjs';
import {run} from './yard-run.mjs';
import {reactionField,bindReactions} from '../../../control/lib/graph/rupa/reactions.js';

const wet=[[0,'tap'],[3,'post']];
const kinds=r=>r.events.map(e=>e.kind);
test('a wet load transfers enough momentum to spill the food, a dry one rocks back',()=>{
 const dry=run({actions:[[0,'post']]}),r=run({actions:wet});
 assert.deepEqual(kinds(dry),['click','linen','rustle']);
 assert.equal(dry.state.shade.angle,0);
 assert.deepEqual(kinds(r),['water','soaked','click','linen','rustle','knock','rattle','stop','dinner','land','fetch']);
 assert.equal(r.state.snack.mode,'mouth');
 assert.equal(r.state.dog.mood,'nap');
});
test('the stream must reach the cloth and the falling canopy must reach the cart',()=>{
 for(const [positions,last] of [[{tap:[15,-5]},'rustle'],[{cart:[15,-2]},'knock'],[{shade:[11.65,-4]},'linen']]){
  const r=run({actions:wet,positions});
  assert.equal(kinds(r).at(-1),last);
  assert.equal(r.state.snack.mode,'grill');
 }
});
test('a folded canopy or locked wheels interrupts a different link',()=>{
 for(const [id,end] of [['shade','linen'],['brake','knock']]){
  const r=run({actions:[[0,'tap'],[1,id],[3,'post']]});
  assert.equal(kinds(r).at(-1),end);
  assert.equal(r.state.cart.x,13.32);
 }
});
test('direct push, early braking and snack priority over sound',()=>{
 const r=run({actions:[[0,'push'],[.36,'brake'],[.77,'tap']]});
 assert.ok(r.state.cart.x<15);
 assert.ok(kinds(r).includes('fetch'));
 assert.equal(r.state.sheet.free,false);
 assert.equal(run({actions:[[0,'brake'],[.2,'push']]}).inputs[1].accepted,false);
});
test('dog hears water locally, ignores distant water and can be left out of a recipe',()=>{
 const actions=[[0,'tap']],until=.7;
 assert.equal(run({actions,until}).state.dog.mood,'inspect');
 assert.equal(run({actions,until,positions:{bed:[21,-5]}}).state.dog.mood,'nap');
 const r=run({actions:wet,connections:links.filter(l=>l.to!=='dog')});
 assert.equal(r.state.snack.mode,'grass');assert.equal(r.state.dog.mood,'nap');
});
test('water in flight survives a quick close and reopen, then expires',()=>{
 const s=playYard();
 s.use('tap');s.field.advance(.1);s.use('tap');s.field.advance(.2);s.use('tap');
 assert.ok(flowing(s.tap,.04));assert.ok(!flowing(s.tap,.18));assert.ok(flowing(s.tap,.31));
 s.field.advance(2);assert.equal(s.tap.bursts.length,0);
});
test('fixed substeps agree across input frame rates and recipe round trips',()=>{
 const s=playYard(undefined,JSON.parse(JSON.stringify(links)));
 s.use('tap');
 for(let j=0;j<90;j++)s.field.advance(1/30);
 s.use('post');
 for(let j=0;j<540;j++)s.field.advance(1/60);
 const r=run({actions:wet});
 assert.deepEqual(s.field.history,r.events);assert.deepEqual(s.field.bodies,r.state);
});
test('interaction reach uses height and location',()=>{
 const s=playYard();
 assert.equal(s.nearby(11.2,-6.41,0).id,'tap');
 assert.equal(s.nearby(11.2,-6.41,1.52),undefined);
 assert.equal(s.nearby(13.94,-3.1,0).id,'brake');
 assert.equal(s.nearby(12.74,-3.1,0).id,'push');
 assert.equal(s.nearby(8,-6.7,0),undefined);
});
test('link validation, 3D range and a cycle guard bound bad recipes',()=>{
 const bodies={a:{x:1,y:0,z:0},b:{x:1,y:0,z:3}};
 const link={from:'a',on:'touch',to:'b',effect:'ping',range:1};
 assert.throws(()=>bindReactions(bodies,[link],{}),/effect/);
 const rules=bindReactions(bodies,[link],{ping:(b,e,emit)=>emit('touch','a')});
 const f=reactionField(bodies,rules,()=>{});
 f.emit('touch','a');f.advance(0);assert.equal(f.history.length,1);
 bodies.b.z=.5;f.emit('touch','a');assert.throws(()=>f.advance(0),/cycle/);
 assert.throws(()=>run({actions:[[2,'tap'],[0,'push']]}),/ordered/);
});

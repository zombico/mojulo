import test from 'node:test';
import assert from 'node:assert/strict';
import {planBiology,routes,nodes,links} from '../../../lib/graph/exhibit/rails/biology.js';
import {scaleReport} from '../../../lib/graph/exhibit/scales.js';

test('every study appears in a lesson and has a known scale and a model boundary',()=>{
 assert.deepEqual(new Set(routes.flatMap(r=>r.steps)),new Set(Object.keys(nodes)));
 for(const node of Object.values(nodes)){
  assert.equal(scaleReport([node.scale]).home,node.scale);
  assert.ok(node.prompt && node.limit && node.type);
 }
});
test('every offered transition carries teaching context',()=>{
 for(const [key,bridge] of Object.entries(links)){
  const route=planBiology({...routes[0],steps:key.split('-')});
  assert.ok(bridge);
  assert.equal(route.stops[1].bridge,bridge);
 }
});
test('recombination and timing leave four minutes for prediction and conclusion',()=>{
 for(const route of [...routes,{question:'A new lesson',steps:['plant','dna','mirror']}])
  for(const minutes of [10,23,32,120]){
   const plan=planBiology({...route,minutes});
   assert.equal(plan.stops.reduce((v,s)=>v+s.minutes,4),minutes);
   assert.deepEqual(planBiology(JSON.parse(JSON.stringify(plan))),plan);
  }
});
test('reject missing links, unknown studies, repeats, invalid time and no question',()=>{
 for(const patch of [{steps:['blood','dna']},{steps:['animal','animal']},{steps:['plant','toString']},
  {steps:['mirror']},{minutes:9},{minutes:22.3},{minutes:121},{question:' '}])
  assert.throws(()=>planBiology({...routes[0],...patch}));
});
import {oxygen,boundaryRate} from '../../../lib/graph/views/bio/exchange.mjs';
test('equal pressures, reversal and sign convention',()=>{
 assert.equal(oxygen().rate,1);
 assert.equal(oxygen({air:6}).rate,0);
 assert.equal(oxygen({air:6,blood:12}).rate,-1);
 assert.equal(oxygen({air:3}).rate,-.5);
});
test('flux density and total transfer respond differently to area',()=>{
 const wide=oxygen({area:2});
 assert.equal(wide.rate,2);assert.equal(wide.flux,1);
 assert.equal(oxygen({thickness:2}).rate,.5);
 assert.equal(oxygen({area:2,thickness:2}).rate,1);
 assert.equal(boundaryRate({area:2,thickness:4,difference:-1,coefficient:3}).rate,-1.5);
});
test('reject invalid pressures and boundaries',()=>{
 for(const p of [{air:-2},{air:'12'},{blood:NaN},{area:-1},{thickness:0},{thickness:Infinity}])
  assert.throws(()=>oxygen(p));
});
import {transport,dt,frames} from '../../../lib/graph/views/bio/transport.mjs';
test('mass balance, compartment totals and starting rate across the slider range',()=>{
 for(const area of [.25,1,2])for(const thickness of [.5,1,3])for(const air of [0,6,12,18])
 for(const demand of [0,.6,1.5])for(const flow of [0,.5,1]){
  const settings={area,thickness,air,demand,flow},rows=transport(settings);
  assert.equal(rows[0].rate,oxygen(settings).rate);
  assert.equal(rows.length,frames+1);
  for(const r of rows){
   assert.ok(Math.abs(r.initial+r.net-r.blood-r.tissue-r.used)<1e-9);
   assert.ok(Math.abs(r.blood-r.dissolved-r.bound)<1e-9);
   assert.ok(Math.abs(rows[0].tissue+r.delivered-r.used-r.tissue)<1e-9);
   assert.ok(Math.abs(r.step*dt*demand-r.unmet-r.used)<1e-9);
   assert.ok(Math.min(r.tissue,r.blood,r.bound,r.dissolved,r.used,r.delivered)>=0);
  }
 }
});
test('finite reservoirs, zero flow, no demand and reversed exchange',()=>{
 const zero=transport({flow:0}),reverse=transport({air:0});
 assert.equal(zero.at(-1).delivered,0);
 assert.equal(zero.at(-1).used,zero[0].tissue);
 assert.ok(reverse[1].net<0);
 assert.equal(transport({demand:0}).at(-1).used,0);
 assert.equal(transport({air:6,flow:0}).at(-1).net,0);
 assert.ok(transport({air:6})[2].net>0);
 assert.throws(()=>transport({flow:-1}));assert.throws(()=>transport({air:Infinity}));
});
import {leafTransfer,strand} from '../../../lib/graph/views/bio/atlas.mjs';
test('stomatal exchange uses open fraction and changes sign with the driving gradient',()=>{
 assert.equal(leafTransfer(.5,.5),.25);
 assert.equal(leafTransfer(1,.5),.5);
 assert.equal(leafTransfer(1,1),0);
 assert.equal(leafTransfer(1,1.5),-.5);
 assert.equal(leafTransfer(0,1.5),0);
 assert.throws(()=>leafTransfer(2,.5));
});
test('DNA readout follows the source sequence including the first and last pair',()=>{
 const data=strand(nodes.dna.recipe.params.sequence);
 assert.equal(data.at(-1).index,nodes.dna.recipe.params.sequence.length);
 assert.equal(data[0].angle,0);
 assert.equal(data[21].angle,4*Math.PI);
 assert.equal(strand('ATCG').map(p=>p.partner).join(''),'TAGC');
 assert.throws(()=>strand('?'));
});

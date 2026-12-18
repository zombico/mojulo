import {it,expect} from 'vitest';
import {loadManifold} from '../scene/manifold-union.js';
import {quarterTurn,checkLatch} from './latch.js';
import {solidCentroid,stability} from './stability.js';
import {readMaster,toolingStl} from './mould-io.js';

const wasm=await loadManifold(),M=wasm.Manifold;
it('finds a translated uniform centre and handles contact ordering',()=>{
  expect(solidCentroid(M.cube([4,10,6]).translate([-8,0,10]))).toEqual([-6,5,13]);
  const item={grams:1000,at:[0,0,5]};
  const test=at=>stability([{...item,at}],[[0,0],[-5,-10],[5,10],[5,-10],[-5,10]],{height:10,friction:.4,pushN:4});
  expect(test(item.at).margin).toBe(5);
  expect(test(item.at).flags).toEqual(['slide_threshold_reached']);
  expect(test([6,0,5]).flags).toContain('centre_outside_or_on_edge');
  expect(()=>stability([item],[[0,0],[1,1],[2,2]],{height:1,friction:0,pushN:1})).toThrow(/contacts/);
});
it.each([.2,.3,.4])('fits and blocks withdrawal at clearance %s',clearance=>{
  const kit=quarterTurn(M,{clearance,cover:clearance===.4?5:3});
  for(const [id,body] of kit.bodies)kit.bodies.set(id,readMaster(wasm,toolingStl(body)));
  const audit=checkLatch(M,kit,{ballastGrams:300});
  expect(audit.solidModel.flags).toContain('slide_threshold_reached');
  expect(audit.withBallast.flags).toEqual([]);
  const gauge=kit.gauge(1);
  expect(gauge.intersect(kit.bodies.get('pin')).volume()).toBeCloseTo(0);
  for(const a of [0,45,90]){
    const key=kit.bodies.get('knob').rotate([-90,0,0]).rotate([0,0,a]);
    expect(gauge.intersect(key).volume()).toBeCloseTo(0);
  }
});
it('rejects missing pin restraint and a binding shaft',()=>{
  const kit=quarterTurn(M);
  kit.bodies.set('pin',kit.bodies.get('pin').translate([100,0,0]));
  expect(()=>checkLatch(M,kit)).toThrow(/retention/);
  const tight=quarterTurn(M);
  tight.bodies.set('knob',tight.bodies.get('knob').scale([1.1,1,1.1]));
  expect(()=>checkLatch(M,tight)).toThrow(/travel/);
});
it('rejects invalid parameter ranges',()=>{
  expect(()=>quarterTurn(M,{clearance:-.1})).toThrow(/clearance/);
  expect(()=>quarterTurn(M,{width:56})).toThrow(/dimensions/);
});

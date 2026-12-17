import {expect,it} from 'vitest';
import {fluidVolume} from './fluid.js';
import {impactPatch,terrainImpact,impactSprites,refill} from './terrain-impact.js';

it('uses soil properties for excavation and clumping',()=>{
  const [earth,clay,sand]=['loam','clay','sand'].map(k=>terrainImpact(impactPatch(k),[0,0]));
  expect(clay.drop).toBeLessThan(earth.drop);
  expect(earth.drop).toBeLessThan(sand.drop);
  expect(clay.debris.stats.clumpKg).toBeGreaterThan(0);
  expect(sand.debris.stats.clumpKg).toBe(0);
  expect(earth.splash).toBeNull();
});

it('accumulates hits up to the rock layer and preserves the source field',()=>{
  const original=impactPatch('loam');
  let f=original;
  for(let i=0;i<4;i++)f=terrainImpact(f,[0,0],'heavy').hit.field;
  expect(Math.min(...f.h)).toBeCloseTo(-.48);
  expect(original.h[3280]).toBe(0);
  expect(()=>terrainImpact(f,[3,0])).toThrow(RangeError);
});

it('settles the ford over the changed bed with conserved water volume',()=>{
  const initial=impactPatch('ford'),event=terrainImpact(initial,[0,0]);
  expect(event.splash.droplets.length).toBeGreaterThan(0);
  const points=impactSprites(event,.2);
  expect(points.length).toBeGreaterThan(0);
  expect(points.flat().every(Number.isFinite)).toBe(true);
  expect(impactSprites(terrainImpact(initial,[0,0]),.2)).toEqual(points);
  let f=event.hit.field;
  for(let i=0;i<120;i++)f=refill(f,1/30);
  expect(fluidVolume(f)).toBeCloseTo(fluidVolume(initial),9);
  const h=f.h.map((z,i)=>z+f.fluid.d[i]);
  expect(Math.max(...h)-Math.min(...h)).toBeLessThan(.002);
  expect(f.fluid.d[3280]).toBeCloseTo(.477,2);
  expect(event.hit.field.fluid.d[3280]).toBe(.16);
});

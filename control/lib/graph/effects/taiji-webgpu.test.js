import { expect, it } from 'vitest';
import { packTaiji, createTaijiGPU } from './taiji-webgpu.js';

it('keeps branch indices local to each root and leaf drag on its own route', () => {
  const root = { at:[0,0,0], dust:1, leaves:1, shear:0, turns:1 };
  const { count, data:[seeds,legs,frames] } = packTaiji([
    { ...root, id:'first', branches:[{axis:[0,1,1],chirality:'left'}] },
    { ...root, id:'second', leaves:0, branches:[{axis:[1,0,1]}] },
  ]);
  expect(count).toBe(3);
  expect([...seeds.slice(21)]).toEqual([4,2,1]);
  expect([...legs.filter((_,i)=>i%4===2)]).toEqual([0,1,0,1,2,3]);
  expect([...frames.filter((_,i)=>i%16===7)]).toEqual([0,0,2,2]);
  expect(legs[5]).toBeCloseTo(-2*Math.PI);
  expect(legs[9]).toBeCloseTo(.58*2*Math.PI);
  expect([...legs.filter((_,i)=>i%4===3)]).toEqual([1,1,2,2,1,1]);
});

it('shares CPU timing for paths, missing actors, expiry and replay', () => {
  const {update} = packTaiji([
    {id:'actor', follow:'hero', start:1, duration:2, offset:[0,0,1]},
    {id:'path', path:[[0,0,0],[6,0,0]],period:6},
  ]);
  const world = {byId:{hero:{pos:[2,3,0]}}};
  expect([...update(2,world)]).toEqual([2,3,1,1,4,0,0,2]);
  expect(update(2)[3]).toBe(-1);
  expect(update(3,world)[3]).toBe(-1);
  expect(update(0,world)[3]).toBe(-1);
  expect(update(1,world)[3]).toBe(0);
});

it('does not allocate for influence-only fields', async () => {
  const fields = [{id:'air',at:[0,0,0],dust:0,influence:{cloth:1}}];
  await expect(createTaijiGPU(null,fields)).resolves.toBeNull();
});

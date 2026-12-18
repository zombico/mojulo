import { expect, it } from 'vitest';
import * as T from '../../../../public/vendor/three/three.core.min.js';
import { pressureWave } from './pressure-wave.js';
import { momentScript } from './moment-channel.js';
import { MOMENTS } from '../../playscape/elements/moments.js';

it.each(['water', 'blast', 'inward'])('draws and rewinds a %s wave in one indexed mesh', mode => {
  const m = pressureWave(T, mode);
  const { position, color } = m.geometry.attributes;
  const step = m.userData.wave;
  const radius = () => Math.hypot(position.getX(42), position.getY(42));
  const peak = () => Math.max(...color.array.filter((_, i) => i % 4 === 3));
  step(0);
  expect(peak()).toBe(0);
  step(.25);
  const early = radius(), snapshot = position.array.slice();
  expect(peak()).toBeGreaterThan(.5);
  expect(color.getW(42)).toBeGreaterThan(color.getW(41));
  step(.68);
  expect(radius() > early).toBe(mode !== 'inward');
  expect(position.array.every(Number.isFinite)).toBe(true);
  step(1);
  expect(peak()).toBe(0);
  step(.25);
  expect(position.array).toEqual(snapshot);
  expect(m.geometry.attributes.position).toBe(position);
  expect(Math.max(...m.geometry.index.array)).toBeLessThan(position.count);
});

it('writes a strike progressively and clears the draw range on rewind', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera();
  camera.position.set(0, -8, 3);
  const ctx = new Proxy({ createRadialGradient(){return this}, createLinearGradient(){return this} }, {get:(o,k)=>o[k] ?? (()=>{})});
  const world = {time:.012, moments:[{is:'strike',at:[0,0,0],t0:0}]};
  const run = new Function('THREE','scene','camera','renderer','window','document',
    momentScript(['strike']) + ';return __stepMoments')(T,scene,camera,{domElement:{width:800,height:600}},
      {__mojCtrl:{world}}, {createElement:()=>({getContext:()=>ctx})});
  run();
  const core = scene.children.find(m=>m.renderOrder===11);
  const start = core.geometry.drawRange.count;
  world.time=.09; run();
  expect(start).toBeGreaterThan(0);
  expect(core.geometry.drawRange.count).toBeGreaterThan(start);
  world.time=.012; run();
  expect(core.geometry.drawRange.count).toBe(start);
  world.time=MOMENTS.strike.dur; run();
  expect(scene.children).not.toContain(core);
});

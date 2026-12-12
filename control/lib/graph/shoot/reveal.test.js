import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from '../../../public/vendor/three/three.module.min.js';
import { directLevelScene } from './exchange.js';
import { sceneProgram } from '../playscape/ui/scenes.js';
import { scaleReveal, destructionTransition, visualCallback } from './reveal.js';
import { breakupEffects } from '../scene/channels/breakup.js';

const world = JSON.parse(readFileSync(new URL('../../../scripts/spikes/jericho/world.json', import.meta.url)));
const raw = world.levels.aftermath.scenes[0];
const plan = directLevelScene(raw,world.seed,world.levels);
const beats = plan.beats;
const ops = beats.flatMap(b => b.do || []);
it('reprises the arrival lens without restarting passage or duplicating the cast', () => {
  const call = raw.beats.find(b => b.visualCallback).visualCallback;
  const [b] = visualCallback(call,world.levels);
  expect(b.shot.fov).toBe(world.levels['hangar-dock'].scenes[0].beats[0].shot.fov);
  expect(b.shot.passage).toBeUndefined();
  expect(b.shot.from).toEqual([125.36,28.936,21.273]);
  expect(() => visualCallback({...call,index:99},world.levels)).toThrow(/source/);
});
it('directs the same reveal for a seed, with variation on the chosen side', () => {
  const r = raw.beats.find(b => b.scaleReveal).scaleReveal;
  expect(scaleReveal(r,4)).toEqual(scaleReveal(r,4));
  expect(scaleReveal(r,4)).not.toEqual(scaleReveal(r,5));
  expect(() => scaleReveal({...r,observer:r.target})).toThrow(/separated/);
});
it('stages a reaction and one replacement, then carries the passenger down with the vessel', () => {
  expect(sceneProgram({scenes:[plan]})[0].beats.filter(b => b.shot?.breakup)).toHaveLength(1);
  expect(ops.filter(o => o.vanish)).toEqual([{vanish:{who:'ship',with:'smoke'}}]);
  expect(ops.filter(o => o.spawn)).toEqual([{spawn:{who:'sub'}}]);
  expect(ops.filter(o => o.glide?.clip).map(o => o.glide.clip)).toEqual(['lookUp','lookUp','flinch','regret']);
  const [surface, arrival, dive] = beats.filter(b => Array.isArray(b.do) && b.do[0].glide?.who === 'sub');
  expect(surface.do[0].glide.to.slice(0,2)).toEqual([108,70.6]);
  const [sub, rider] = dive.do;
  const berth = arrival.do[0].glide.to;
  expect(berth[1]+27.3).toBeCloseTo(123.9);
  const approach = beats.slice(beats.indexOf(arrival),beats.findIndex(b => b.shot?.rampOpen));
  expect(approach.reduce((t,b) => t+(b.wait || b.for || 0),0)).toBeGreaterThanOrEqual(arrival.do[0].glide.seconds);
  expect(sub.glide.seconds).toBe(rider.glide.seconds);
  expect(rider.glide.to[1]-sub.glide.to[1]).toBeCloseTo(109.5-berth[1]);
  expect(rider.glide.to[2]-sub.glide.to[2]).toBeCloseTo(10.85-berth[2]);
  expect(() => destructionTransition({})).toThrow(/distinct/);
});
it('reuses a bounded debris pool and clears it on a skip', () => {
  const sc = new THREE.Scene(), step = breakupEffects(THREE,sc);
  const cue = beats.find(b => b.shot?.breakup).shot.breakup;
  step(true,.25,cue);
  step(true,.25);
  const mesh = sc.children[0];
  expect(mesh.count).toBe(64);
  expect(mesh.visible).toBe(true);
  step(false,0);
  expect(mesh.visible).toBe(false);
  step(true,.2,cue);
  expect(sc.children.length).toBe(1);
});

it('keeps hands free throughout the finale and leaves the handoff under its own direction', () => {
  const shots = sceneProgram({scenes:[plan]})[0].beats.filter(b => b.shot).map(b => b.shot);
  expect(shots.every(s => s.handsFree)).toBe(true);
  expect(shots.filter(s => s.rampOpen)).toHaveLength(4);
  const handoff = world.levels['engineering-lab'].scenes.find(s => s.id === 'hold-up');
  expect(handoff.handsFree).toBeUndefined();
  const fold = beats.findIndex(b => b.do?.some?.(o => o.form));
  let t = 0;
  for (const b of beats.slice(fold+1)) {
    if (b.shot) break;
    t += b.wait || 0;
  }
  expect(t).toBeGreaterThanOrEqual(3);
});

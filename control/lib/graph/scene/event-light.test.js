import { it, expect } from 'vitest';
import { eventLights, packEventLights } from './event-light.js';
import { FX_LIGHT } from './effect-light.js';
import { eventsFor, makeEffects } from '../../../scripts/vexar/events.js';
const pos = [0, 1, 2],
  impact = { pos, t: 1, closing: 8, slip: 1, material: 'steel', kind: 'impact' };
it('requires an active spark contact for the impact flash', () => {
  const at = (time, material = 'steel') => eventLights([{ ...impact, material }], time).lights;
  expect(at(0.99)).toEqual([]);
  expect(at(1, 'timber')).toEqual([]);
  expect(at(1)[0].k).toBeGreaterThan(at(1.05)[0].k);
  expect(at(1.21)).toEqual([]);
});
it('uses the existing melee decay and daylight attenuation', () => {
  const list = [{ pos, t: 0, kind: 'clash' }];
  expect(eventLights(list, 0.1).lights[0].k).toBeCloseTo(FX_LIGHT.blow / 4);
  expect(eventLights(list, 0, [255, 255, 255]).lights[0].k).toBeCloseTo(FX_LIGHT.blow * FX_LIGHT.noon);
});
it('packs the strongest lights first and clears unused slots', () => {
  const list = Array.from({ length: 13 }, (_, i) => ({ pos, t: 0, kind: 'clash', fxScale: i + 1 }));
  const { lights } = eventLights(list, 0);
  expect(lights).toHaveLength(FX_LIGHT.max);
  expect(lights[0].k).toBe(13);
  const data = packEventLights(lights.slice(0, 1));
  expect(data.length).toBe(8 * FX_LIGHT.max);
  expect(Array.from(data.slice(0, 4))).toEqual([...pos, 13]);
  expect(data.slice(8).every((n) => n === 0)).toBe(true);
});
it('moves the source with the orb and closes the portal', () => {
  const orb = eventsFor('orb'),
    door = eventsFor('door');
  expect(eventLights(orb, 3).lights[0].pos[0]).toBeGreaterThan(eventLights(orb, 1).lights[0].pos[0]);
  expect(eventLights(orb, 5).lights).toEqual([]);
  expect(eventLights(door, 2).samples[0].open).toBe(1);
  expect(eventLights(door, 5).lights).toEqual([]);
});
it('recovers exposure after the second stroke', () => {
  const at = (t) => eventLights(eventsFor('lightning'), t).samples[0];
  expect(at(1.97).flash).toBeGreaterThan(at(1.94).flash);
  expect(at(2).recovery).toBeLessThan(0.9);
  expect(at(5).recovery).toBeCloseTo(1, 3);
});
it('reproduces spark paths and lamp state after seeking through other cues', () => {
  const sample = makeEffects();
  function frame(mode, time) {
    const { scene, lights } = sample(eventsFor(mode, impact), time);
    const pieces = scene.children
      .filter((m) => m.visible)
      .map((m) => {
        m.updateMatrix();
        return m.matrix.toArray();
      });
    expect(pieces.length).toBeGreaterThan(0);
    return { lights, pieces };
  }
  const first = frame('impact', 1.05),
    torch = frame('torch', 1.64);
  frame('orb', 3);
  expect(frame('impact', 1.05)).toEqual(first);
  expect(frame('torch', 1.64)).toEqual(torch);
});

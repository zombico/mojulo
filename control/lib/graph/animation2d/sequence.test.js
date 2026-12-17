import { it, expect } from 'vitest';
import { plan2D } from './studio.js';
import { frameLayers, parallelCamera } from './composite.js';
import { book2D } from './book.js';
import { lightCel, lightAt } from './lighting.js';
import recipe from './crossing.json' with { type: 'json' };

it('preserves eight poses on threes across cameras and resolves only the current plate', () => {
  const plan = plan2D(recipe);
  expect(plan.counts).toEqual({ reuse: 20, review: 0, render: 0, generate: 0 });
  for (let frame = 0; frame < 192; frame++) {
    const s = frameLayers(plan, 'cross', frame),
      i = Math.floor(frame / 3) % 8;
    expect(s.camera).toEqual(frame < 51 ? 'top' : frame < 108 ? 'threeQuarter' : 'profile');
    expect(s.cast[0].drawings[0].ref).toEqual(
      frame < 51 ? 'walk/walk-0' + (i + 1) + '.png' : frame < 108 ? 'iso.png#' + i : 'portrait.png',
    );
    expect(s.plates.map((a) => a.ref)).toEqual([frame < 108 ? 'procedural/court/' + s.camera : 'valley.png']);
    expect(s.light.mode).toBe(frame < 108 ? 'rim' : 'back');
  }
  expect(() => frameLayers(plan, 'cross', 192)).toThrow();
  expect(book2D(recipe)).toContain('[51, 108)');
});
it('splits holds on a cut without restarting the performance or mutating the order', () => {
  const w = structuredClone(recipe);
  w.order.events[0].shots[1].start = 52;
  const p = plan2D(w);
  expect(frameLayers(p, 'cross', 51).cast[0].drawings[0].ref).toBe('walk/walk-02.png');
  expect(frameLayers(p, 'cross', 52).cast[0].drawings[0].ref).toBe('iso.png#1');
  expect(frameLayers(p, 'cross', 52).localFrame).toBe(0);
  expect(frameLayers(p, 'cross', 54).cast[0].drawings[0].ref).toBe('iso.png#2');
  expect(w.order.events[0].shots[1]).not.toHaveProperty('end');
});
it('requests just the missing angle and its missing drawing', () => {
  const w = structuredClone(recipe);
  delete w.bible.inventory['place/court/v1/3d/threeQuarter'];
  delete w.bible.inventory['courier/deco/angled-02'];
  expect(plan2D(w).counts).toEqual({ reuse: 18, review: 0, render: 1, generate: 1 });
});
it('rejects invalid coverage and light inputs', () => {
  for (const change of [
    { start: 0 },
    { start: 192 },
    { camera: '' },
    { light: { mode: 'rim', from: [0, 0] } },
    { light: { mode: 'back', from: [1, 0], width: -1 } },
    { views: { courier: { missing: 'profile' } } },
  ]) {
    const w = structuredClone(recipe);
    Object.assign(w.order.events[0].shots[1], change);
    expect(() => plan2D(w)).toThrow();
  }
});
it('round trips the parallel camera on raised planes', () => {
  const cam = parallelCamera({ width: 1920, height: 816, span: 8.7, roll: -0.56, elevation: 0.785, target: 0.7 });
  for (let z of [0, 0.45, 1.7]) {
    const p = cam.plane(...cam.project([2, -3, z]), z);
    expect(p[0]).toBeCloseTo(2);
    expect(p[1]).toBeCloseTo(-3);
  }
});
function cel() {
  const data = new Uint8ClampedArray(7 * 7 * 4);
  for (let i = 0; i < 49; i++)
    data.set([80, 80, 80, i % 7 > 0 && i % 7 < 6 && i >= 7 && i < 42 ? (i === 8 ? 125 : 255) : 0], 4 * i);
  return { width: 7, height: 7, data };
}
it('lights just the facing edge, respects occlusion, and retains partial alpha', () => {
  const img = cel(),
    rim = { mode: 'rim', from: [1, 0], width: 1 };
  lightCel(img, rim);
  expect(img.data[26 * 4]).toBeGreaterThan(80);
  expect(img.data[22 * 4]).toBe(80);
  expect(img.data.filter((_, i) => i % 4 === 3)).toEqual(cel().data.filter((_, i) => i % 4 === 3));
  expect(lightCel(cel(), rim, { visible: () => 0 })).toEqual(cel());
  expect(lightCel(cel(), rim, { accent: new Uint8Array(49).fill(255) }).data[24 * 4]).toBeGreaterThan(80);
});
it('darkens the face, moves the backlight and leaves empty pixels untouched', () => {
  const shot = {
    start: 8,
    end: 11,
    light: { mode: 'back', from: [0.15, 0.43], to: [0.85, 0.43], radius: 0.5, fill: 0.25, width: 1 },
  };
  const a = lightCel(cel(), lightAt(shot, 8)),
    b = lightCel(cel(), lightAt(shot, 10));
  expect(a.data[24 * 4]).toBe(20);
  expect(a.data[0]).toBe(80);
  expect(a.data[22 * 4]).toBeGreaterThan(b.data[22 * 4]);
  expect(a.data[26 * 4]).toBeLessThan(b.data[26 * 4]);
  expect(lightCel(cel(), shot.light, { visible: 0 }).data[22 * 4]).toBe(20);
});
it('rotates opposite rim keys without losing the direction between them', () => {
  const shot = { start: 0, end: 3, light: { mode: 'rim', from: [1, 0], to: [-1, 0] } };
  expect(lightAt(shot, 1).from[1]).toBeCloseTo(1);
  expect(() => lightCel(cel(), lightAt(shot, 1))).not.toThrow();
});

import { it, expect } from 'vitest';
import { compileLayered } from './station-loft.js';
import { bindLayered } from './station-loft-rig.js';
import { ringSlots } from './body-relational-resample.js';
import { fitWaist, stitchWaist } from './waist-stitch.js';

function tube(bone, count, heights, x) {
  const slots = ringSlots(count);
  const stations = heights.map((z, i) => ({
    id: 'st' + i, points: Object.fromEntries(slots.map((slot, k) => {
      const a = k * Math.PI * 2 / count;
      return [slot, [x + 0.12 * Math.sin(a), 0.12 * Math.cos(a), z]];
    })),
  }));
  return { layer: 1, group: 'Skin', bind: { bone }, slots, stations,
    caps: { back: [x, 0, heights[0] - 0.01], tip: [x, 0, heights.at(-1) + 0.01] } };
}

it.each([[48,1],[64,1],[64,0]])('closes both %i-slot boundaries at weight %i', (count, weight) => {
  const pelvis = tube('pelvis', count, [0.78, 0.84, 0.88, 0.90, 0.92, 0.94], 0);
  const torso = tube('torso', count, [0.91, 0.93, 0.97, 0.966, 0.99, 1.02, 1.06, 1.12], 0);
  const rig = { joints: { navel: { at: [0, 0, 1] }, hipR: { at: [0.1, 0, 0.8] } } };
  const recipe = { parts: { pelvis, torso }, rig };
  expect(fitWaist(recipe, 1)).toBe(recipe);
  pelvis.sharedHip = true;
  expect(fitWaist(recipe, 0)).toBe(recipe);
  const fitted = fitWaist(recipe, weight, weight === 0);
  expect(fitWaist(fitted, 0, true)).toBe(fitted);
  const { sharedWaist, stations } = fitted.parts.torso;
  expect(sharedWaist).toBe(4);
  for (const slot of torso.slots) {
    let last = fitted.parts.pelvis.stations[sharedWaist].points[slot][2];
    for (const row of stations.slice(1)) {
      expect(row.points[slot][2]).toBeGreaterThan(last);
      last = row.points[slot][2];
    }
  }
  if (weight) expect(stations[2].points.front[1]).toBeGreaterThan(torso.stations[2].points.front[1]);
  else expect(stations[2].points.front[1]).toBeCloseTo(torso.stations[2].points.front[1], 6);
  expect(stations.at(-1)).toEqual(torso.stations.at(-1));
  // Isolate the two shells from the separately tested thigh stitch.
  const parts = { ...fitted.parts, pelvis: { ...fitted.parts.pelvis, sharedHip: false } };
  const before = compileLayered({ parts });
  const mesh = stitchWaist(before, parts);
  expect(mesh.pointIds).toBe(before.pointIds);
  expect(mesh.faceIds.filter(id => id.startsWith('torso/st0-st1.'))).toHaveLength(count * 2);
  const edges = new Set();
  for (const f of mesh.faces) for (let i = 0; i < 3; i++) edges.add(f[i] + '/' + f[(i + 1) % 3]);
  expect(edges.size).toBe(3 * mesh.faces.length);
  expect([...edges].every(e => edges.has(e.split('/').reverse().join('/')))).toBe(true);
  bindLayered(mesh, fitted, { boneIndex: { torso: 0, pelvis: 1 } });
});

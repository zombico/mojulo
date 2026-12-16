import { expect, it } from 'vitest';
import { carryWeight, shapeChest } from './upper-body.js';

const rig = { joints: {
  neckHub: { at: [0, 0, 1.4] }, shoulderR: { at: [0.18, 0, 1.38] },
  jawTip: { at: [0, 0.08, 1.5] }, jawHinge: { at: [0, 0, 1.6] },
} };

it('separates the pectorals and grades chest fullness without moving the back', () => {
  const points = { front: [0, 0.09, 1.29], R: [0.0774, 0.11, 1.25], back: [0, -0.1, 1.29], L: [-0.0774, 0.11, 1.25] };
  const torso = { slots: Object.keys(points), stations: [{ points }] };
  const chest = (female, mass) => shapeChest({ rig, parts: { torso } }, female, 1, mass).parts.torso.stations[0].points;
  expect(chest(false, 0).front[1]).toBeLessThan(points.front[1]);
  const a = chest(true, 0), b = chest(true, 0.5), c = chest(true, 1);
  expect(b.R[1]).toBeGreaterThan(a.R[1]);
  expect(b.R[1]).toBeLessThan(c.R[1]);
  expect(c.R[2]).toBeLessThan(a.R[2]);
  expect(c.L).toEqual([-c.R[0], c.R[1], c.R[2]]);
  expect(c.back).toEqual(points.back);
  expect(points.R[2]).toBe(1.25);
});

it('carries weight through the shared rim while preserving the eyes and collar', () => {
  const root = { front: [0, 0.055, 1.42] }, rim = { side: [0.05, 0.01, 1.48] };
  const points = { ...rim, cheek: [0.05, 0.04, 1.54], eye: [0.03, 0.09, 1.6] };
  const neck = { stations: [{ points: root }, { points: rim }], sharedRim: ['side'] };
  const recipe = { rig, parts: { neck, headSkin: { mesh: { points, normals: { cheek: [1, 0, 0], eye: [0, 1, 0] } } } } };
  expect(carryWeight(recipe, 0)).toBe(recipe);
  const out = carryWeight(recipe, 1).parts;
  expect(out.neck.stations[0].points).toEqual(root);
  expect(out.neck.stations[1].points.side).toEqual(out.headSkin.mesh.points.side);
  expect(out.headSkin.mesh.points.side[0]).toBeGreaterThan(rim.side[0]);
  expect(out.headSkin.mesh.points.cheek[0]).toBeGreaterThan(points.cheek[0]);
  expect(out.headSkin.mesh.points.eye).toEqual(points.eye);
  expect(out.headSkin.mesh.normals.eye).toEqual([0, 1, 0]);
  expect(Math.hypot(...out.headSkin.mesh.normals.cheek)).toBeCloseTo(1, 5);
  expect(out.headSkin.mesh.normals.cheek).not.toEqual([1, 0, 0]);
});

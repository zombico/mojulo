import { it, expect } from 'vitest';
import { followFrames, followSkin } from './hair-follow.js';

it('keeps the current pivot, delays the tip more than the middle and settles at rest', () => {
  const key = (a, x) => [0, 0, Math.sin(a), Math.cos(a), x, 0, 0];
  const f = followFrames([...key(0, 0), ...key(0.3, 1), ...key(0.3, 2), ...key(0.3, 3)], 1, 0, 0.3, true);
  expect(f.length).toBe(4 * 21);
  expect(f.slice(7, 14)).toEqual(f.slice(0, 7));
  expect(f[23]).toBeGreaterThan(f[30]);
  expect(f[30]).toBeGreaterThan(f[37]);
  expect(f[39]).toBe(1);
  expect(f[79]).toBeCloseTo(f[65], 4);
  const loop = followFrames([...key(0, 0), ...key(0.3, 1)], 1, 0, 0.25, false);
  expect(loop[16]).toBeGreaterThan(0);
});

it('preserves roots and non-hair, with normalized four-slot weights on the free sections', () => {
  const mesh = { provenance: Array.from({ length: 12 }, (_, i) => ({ part: i === 11 ? 'face' : 'hair', id: 'hair/v' + i })) };
  const skin = { joints: Array(12).fill([0,1,2,3]), weights: Array(12).fill([0.4,0.3,0.2,0.1]), hairFollow: { ranges: [[0,3,3,0.95]], strength: 0.8 } };
  const result = followSkin(mesh, skin, 4);
  expect(result.joints[0]).toEqual(skin.joints[0]);
  expect(result.joints[11]).toEqual(skin.joints[11]);
  expect(result.joints[3]).toContain(4);
  expect(result.joints[10]).toContain(5);
  for (const w of result.weights) expect(w.reduce((a,b) => a+b,0)).toBeCloseTo(1, 8);
});

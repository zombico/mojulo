import { it, expect } from 'vitest';
import { stubbleAt } from './dermal-stubble.js';

const patch = (length, texel, density = 55, seed = 4, flow = Math.PI) =>
  Array.from({ length: 4096 }, (_, i) => stubbleAt((i % 64) / 4 - 8, Math.floor(i / 64) / 4, density, length, texel, seed, flow));
const mean = values => values.reduce((a, b) => a + b, 0) / values.length;

it('keeps roots repeatable and varies the shafts with seed and local growth direction', () => {
  const a = patch(4, 0.35);
  expect(a).toEqual(patch(4, 0.35));
  expect(a).not.toEqual(patch(4, 0.35, 55, 7));
  expect(a).not.toEqual(patch(4, 0.35, 55, 4, 0.8));
  expect(patch(4, 0.35, 20).every((v, i) => v <= a[i])).toBe(true);
});

it('fades into the same approximate shadow on coarse atlases', () => {
  let previous = 0;
  for (const length of [1, 2, 4]) {
    const fine = mean(patch(length, 0.35));
    expect(fine).toBeGreaterThan(previous);
    expect(Math.abs(fine - mean(patch(length, 1.2)))).toBeLessThan(0.08);
    previous = fine;
  }
});

it('respects clean skin and bounds dense growth', () => {
  expect(mean(patch(0, 0.4))).toBe(0);
  expect(mean(patch(4, 0.4, 0))).toBe(0);
  expect(patch(30, 0.4, 200).every(v => v >= 0 && v <= 1)).toBe(true);
});

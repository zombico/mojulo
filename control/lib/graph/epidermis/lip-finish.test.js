import { expect, it } from 'vitest';
import { lipFinishAt } from './dermal-texture.js';

const points = { sto: { Y: 100 }, ls: { Y: 104 }, li: { Y: 96 }, chL: { X: -26, Y: 98 }, chR: { X: 26, Y: 98 } };
function sample(x, y, lipstick) {
  const marks = { points, r0: 90, length: 0.3 };
  return lipFinishAt({ marks, around: (x < 0 ? 1 : 0) + x / (180 * Math.PI), along: y / 300 }, { seed: 4, lipstick });
}

it('shapes the bow symmetrically, retains the lower roll and releases the corners', () => {
  expect(sample(8, 105).mask).toBeGreaterThan(sample(0, 105).mask);
  expect(sample(-8, 105).mask).toBeCloseTo(sample(8, 105).mask);
  expect(sample(0, 96).mask).toBeCloseTo(1);
  expect(sample(25, 98).mask).toBeLessThan(0.5);
  expect(sample(30, 100)).toBeNull();
  expect(sample(0, 115)).toBeNull();
});

it('keeps the upper lip darker and drier and leaves full lipstick in control of hue and gloss', () => {
  const upper = sample(0, 103), lower = sample(0, 97);
  expect(upper.sheen).toBeGreaterThan(lower.sheen);
  expect(upper.shade).toBeLessThan(lower.shade);
  expect(sample(0, 100.45).shade).toBeLessThan(upper.shade);
  const painted = sample(0, 103, { colour: '#880033', amount: 1 });
  expect(painted.tint).toBe(0);
  expect(painted.sheen).toBe(0);
  expect(sample(0, 103)).toEqual(upper);
});

it('responds to complexion flush without moving the lip border', () => {
  const a = { marks: { points, r0: 90, length: 0.3 }, around: 0, along: 97 / 300 };
  const low = lipFinishAt(a, { seed: 4, flush: 0 });
  const high = lipFinishAt(a, { seed: 4, flush: 1.5 });
  expect(high.tint).toBeGreaterThan(low.tint);
  expect(high.mask).toBe(low.mask);
  expect(high.sheen).toBe(low.sheen);
});

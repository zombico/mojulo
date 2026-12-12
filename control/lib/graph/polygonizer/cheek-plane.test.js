import { expect, it } from 'vitest';
import { HEAD_V, relationalHead } from './head-relational.js';

it('recesses the side of the cheek symmetrically and leaves the front and upper arch intact', () => {
  const make = cheekPlane => relationalHead({ sex: 'female', ears: false, relations: { cheekPlane } });
  const before = make(0), after = make(1);
  const delta = (x, y, z) => {
    const p = { x: x * HEAD_V, y: y * HEAD_V, z: z * HEAD_V };
    return (after.field(p) - before.field(p)) / HEAD_V;
  };
  const mid = delta(0.24, 0.2, 0.29);
  expect(mid).toBeGreaterThan(0.006);
  expect(mid).toBeLessThan(0.02);
  expect(delta(-0.24, 0.2, 0.29)).toBeCloseTo(mid, 5);
  expect(delta(0.24, 0.2, 0.17)).toBeLessThan(mid);
  expect(delta(0.24, 0.2, 0.44)).toBe(0);
  expect(delta(0.23, 0.38, 0.31)).toBe(0);
  expect(delta(0.09, 0.42, 0.19)).toBe(0);
  expect(delta(0, 0.37, 0.04)).toBe(0);
});

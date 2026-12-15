import { expect, it } from 'vitest';
import { HEAD_V, relationalHead } from './head-relational.js';

for (const sex of ['male', 'female']) {
  it('lifts the ' + sex + ' chin underside with a smooth falloff towards the jaw and lips', () => {
    const make = chinSweep => relationalHead({ sex, ears: false, relations: { chinShape: 1, chinSweep } });
    const before = make(0), after = make(1);
    const delta = (back, side = 0, up = 0) => {
      const p = { x: side * HEAD_V, y: before.points.me.y - back * HEAD_V, z: before.points.me.z + up * HEAD_V };
      return (after.field(p) - before.field(p)) / HEAD_V;
    };
    expect(delta(0.13)).toBeGreaterThan(0.015);
    expect(delta(0.06)).toBeLessThan(delta(0.13));
    expect(delta(0.13, 0.09)).toBeCloseTo(delta(0.13, -0.09));
    expect(delta(0.13, 0.17)).toBe(0);
    expect(delta(0.13, 0, 0.1)).toBe(0);
    expect(delta(-0.04)).toBe(0);
    expect(delta(0.31)).toBe(0);
    expect(after.points).toEqual(before.points);
  });
}

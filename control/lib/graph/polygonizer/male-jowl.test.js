import { expect, it } from 'vitest';
import { corePoints, coreVajras } from './head-relational.js';

it('softens only the paired lower cheek and fold while retaining age variation', () => {
  const P = corePoints();
  const parts = (maleJowl, jowl = 0.012) => coreVajras(P, { lowerCheek: 0.55, maleJowl, jowl });
  const before = parts(0), after = parts(1), older = parts(1, 0.020);
  const rest = (v) => v.filter(p => !/^(fold|cheekLo)[LR]$/.test(p.name));
  expect(rest(after)).toEqual(rest(before));
  for (const side of ['L', 'R']) {
    const fold = v => v.find(p => p.name === 'fold' + side);
    const cheek = v => v.find(p => p.name === 'cheekLo' + side);
    expect(cheek(after).c.z).toBeGreaterThan(cheek(before).c.z);
    expect(fold(after).b.z).toBeGreaterThan(fold(before).b.z);
    expect(fold(after).r[2]).toBeLessThan(fold(before).r[2]);
    expect(fold(older).r[2] - fold(after).r[2]).toBeCloseTo(0.008);
  }
});

it('eases fuller male cheek pads while preserving lean faces, expression drivers and jaw structure', () => {
  const P = corePoints();
  const parts = (cheeks, maleJowl) => coreVajras(P, { cheeks, maleJowl, lowerCheek: 0.5 });
  for (const lean of [-0.15, 0]) expect(parts(lean, 2)).toEqual(parts(lean, 1));
  const before = parts(0.3, 1), after = parts(0.3, 2);
  const get = (list, name) => list.find(p => p.name === name);
  for (const side of ['L', 'R']) {
    for (const part of ['cheekUp', 'cheekLo', 'cheekBelly', 'nasolabial']) {
      const name = part + side, a = get(before, name), b = get(after, name);
      expect(b.r[1]).toBeLessThan(a.r[1]);
      expect(b.drive).toEqual(a.drive);
    }
    for (const part of ['mandible', 'masseter', 'jawBorder']) {
      expect(get(after, part + side)).toEqual(get(before, part + side));
    }
    const radius = x => get(parts(x, 2), 'cheekLo' + side).r[1];
    expect(radius(0.6)).toBeGreaterThan(radius(0.3));
    expect(radius(0.3)).toBeGreaterThan(radius(0));
  }
});

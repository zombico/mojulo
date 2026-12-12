import { expect, it } from 'vitest';
import { relationalHead } from './head-relational.js';

for (const sex of ['female', 'male']) {
  it('relaxes the ' + sex + ' lids without losing full closure or wide gaze', () => {
    const at = (restLids, open) => relationalHead({ sex, seat: 2, eyes: { open }, ears: false,
      relations: { orbitalWrap: 1, lidDetail: 1, restLids } });
    const base = at(0, 1), current = at(1, 1), wide = at(1, 1.5), shut = at(1, 0);
    expect(current.points.eyeR.y).toBeLessThan(base.points.eyeR.y);
    expect(current.points.malarR).toEqual(base.points.malarR);
    for (const side of ['L', 'R']) {
      const lid = h => h.relational.eyeRigs.find(r => r.side === side).margins;
      const z = (h, k, t = 0.5) => lid(h)[k](t).c.z;
      expect(z(current, 'upper')).toBeLessThan(z(base, 'upper'));
      expect(z(current, 'lower')).toBeGreaterThan(z(base, 'lower'));
      expect(z(wide, 'upper')).toBeGreaterThan(z(base, 'upper'));
      expect(lid(shut).shut).toBe(true);
      for (const t of [0, 1]) expect(z(current, 'upper', t)).toBeCloseTo(z(base, 'upper', t), 6);
    }
  });
}

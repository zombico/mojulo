import { it, expect } from 'vitest';
import { corePoints, coreVajras, applyActions } from './head-relational.js';

it('keeps the alar span and tip projection across independent size and width rolls', () => {
  for (const nasalIndex of [0.65, 1]) for (const noseSize of [-0.22, 0.12]) {
    const rel = { nasalIndex, noseSize }, p = corePoints(rel);
    const parts = coreVajras(p, { ...rel, maleNose: 1 });
    const legacy = coreVajras(p, rel);
    const get = (list, name) => list.find(v => v.name === name);
    expect(get(parts, 'nose')).toEqual(get(legacy, 'nose'));
    expect(get(legacy, 'narisR')).toBeUndefined();
    for (const side of ['L', 'R']) {
      const wing = get(parts, 'nostril' + side);
      expect(Math.abs(wing.c.x) + wing.r[1]).toBeCloseTo(Math.abs(p['al' + side].x), 8);
      const cut = get(parts, 'naris' + side);
      expect(cut.a.z).toBeLessThan(wing.c.z - wing.r[1]);
      const moved = applyActions(parts, p, { sneer: 0.6 }, rel);
      const rise = name => get(moved, name + side).c.z - get(parts, name + side).c.z;
      expect(rise('naris')).toBeGreaterThan(0);
      expect(rise('naris')).toBeCloseTo(rise('nostril'), 8);
    }
  }
});

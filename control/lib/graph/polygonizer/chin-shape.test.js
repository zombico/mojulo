import { it, expect } from 'vitest';
import { corePoints, coreVajras, applyActions, jawPose } from './head-relational.js';

for (const chin of [-0.024, 0, 0.03]) {
  it('keeps chin support bounded and jaw driven at projection ' + chin, () => {
    const rel = { chin, lowerLipSupport: 1, lipShape: 1 };
    const p = corePoints(rel), before = coreVajras(p, rel), after = coreVajras(p, { ...rel, chinShape: 1 });
    const get = (v, name) => v.find(w => w.name === name);
    const reach = v => get(v, 'chin').c.y + get(v, 'chin').r[1];
    expect(reach(after) - reach(before)).toBeGreaterThanOrEqual(0.00399);
    expect(reach(after) - reach(before)).toBeLessThanOrEqual(0.01401);
    const c = get(after, 'chin');
    expect(c.a.x).toBe(-c.b.x);
    expect(c.a.z).toBeGreaterThan(get(before, 'chin').a.z);
    for (const name of ['lowerLipR', 'lowerLipL', 'mandibleL', 'mandibleR', 'floor']) {
      expect(get(after, name)).toEqual(get(before, name));
    }
    const moved = applyActions(after, p, { jaw: 0.45 }, rel);
    const turn = jawPose(p, rel, 0.45).at(1);
    for (const name of ['mentalis', 'chin']) {
      expect(get(moved, name).c).toEqual(turn(get(after, name).c));
    }
  });
}

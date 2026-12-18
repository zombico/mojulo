import { schoolPoses } from '../../lib/graph/gameworld/temple-room.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { rehearseWeapon } from '../../lib/graph/gameworld/temple.js';
import { surfaces, strikeSamples, strikeContact } from '../../lib/graph/versus/strike-surface.js';
const data = schoolPoses();
for (const id of Object.keys(surfaces)) {
  test(id + ' • contact geometry and direction', () => {
    const { frames: f } = rehearseWeapon({}, data, id, { surface: true });
    const q = f[80].strike;
    assert.equal(f.filter((g) => g.strike.eligible).length, 17);
    const hit = (p, i = 80) => strikeContact(f[i - 1], f[i], p, p, 6);
    assert.ok(hit(q.point));
    assert.ok(!hit(f[80].p.fistR));
    assert.ok(!hit(f[115].strike.point, 115));
    assert.ok(!strikeContact(f[81], f[80], q.point, q.point, 6));
    const points = strikeSamples(f[80]);
    if (id !== 'spear') assert.ok(hit(points.at(-4)));
    if (id === 'katana' || id === 'axe') {
      const before = f[79].strike;
      const spine = before.point.map((x, i) => x - 2 * before.direction[i] * surfaces[id].offset);
      assert.ok(!hit(spine));
      assert.ok(f.every((g) => g.strike.side === -1));
    }
    if (id === 'spear') {
      assert.ok(f[88].tip[1] - f[72].tip[1] > 240);
      assert.ok(!hit(f[80].tip.map((v, i) => (i === 1 ? v - 300 : v))));
    }
    for (let i = 1; i < f.length; i++) assert.ok(Math.abs(f[i].strike.roll - f[i - 1].strike.roll) < 0.35);
  });
}

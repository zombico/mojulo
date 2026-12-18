import { test } from 'node:test';
import assert from 'node:assert/strict';
import { swordString } from '../../lib/graph/versus/rail-swings.js';
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const dif = (a, b) => a.map((x, i) => x - b[i]);
const unit = (a) => a.map((v) => v / Math.hypot(...a));
const pt = (f, u) => f.tip.map((v, i) => u * v + (1 - u) * f.p.fistR[i]);
for (const rail of ['ebon-spirits', 'fallen-angel', 'fable-of-artesia']) {
  test(rail + ' • measured edge angle, no reversal or change in timing/path', () => {
    const d = swordString(rail, { weighted: true }),
      base = swordString(rail, { weighted: true, edge: false });
    assert.deepEqual(d.moves, base.moves);
    let prev = d.pose(0),
      worst = [0, 0, 0],
      prior = 0,
      delta = 0;
    for (let i = 0; i <= d.frames * 32; i++) {
      const t = i / 32,
        f = d.pose(t),
        b = base.pose(t);
      assert.deepEqual(f.p, b.p);
      assert.deepEqual(f.tip, b.tip);
      delta = Math.max(delta, ((Math.abs(f.roll - prev.roll) * 180) / Math.PI) * 32);
      assert.ok(dot(f.guardAxis, prev.guardAxis) > 0.97);
      prev = f;
      if (!f.active) continue;
      const axis = unit(dif(f.tip, f.p.fistR));
      const a = d.pose(t - 0.001),
        c = d.pose(t + 0.001);
      for (const [j, u] of [0.4, 0.72, 0.95].entries()) {
        const v = dif(pt(c, u), pt(a, u));
        const dir = unit(v.map((x, k) => x - dot(v, axis) * axis[k]));
        const off = (g) => (Math.acos(Math.min(1, Math.abs(dot(g, dir)))) * 180) / Math.PI;
        worst[j] = Math.max(worst[j], off(f.guardAxis));
        if (j === 1) {
          prior = Math.max(prior, off(b.guardAxis));
          assert.ok(f.leading * dot(f.guardAxis, dir) > 0.9999);
        }
      }
    }
    console.log(rail, { prior, worst, delta });
    assert.ok(worst[0] < 3 && worst[2] < 2 && worst[1] < 0.5 && delta < 20);
  });
}

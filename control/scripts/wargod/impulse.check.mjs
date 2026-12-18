import { clips } from './base.mjs';
import { transmission, responses } from '../../lib/graph/versus/impulse.js';
import { hull, overlap, collisions } from '../../lib/graph/versus/contact.js';
import { axialDegrees } from '../../lib/graph/vajra/forearm.js';
const diff = (a, b) => a.map((x, i) => x - b[i]),
  dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0),
  unit = (a) => a.map((x) => x / Math.hypot(...a)),
  angle = (a, b) => (Math.acos(Math.min(1, dot(unit(a), unit(b)))) * 180) / Math.PI;
import test from 'node:test';
import assert from 'node:assert/strict';
const distance = (a, b) => Math.hypot(...diff(a, b));
const sim = transmission(clips);
for (const id in responses)
  test(id + ' • impulse transfer at 480 Hz', () => {
    const d = { duration: 2.25, pose: (t) => sim.pose(id, t) };
    let stats = {},
      prev = {},
      hits = new Set();
    for (let j = -480; j <= d.duration * 480; j++) {
      const r = d.pose(j / 480);
      assert.ok(r.gap >= 31.99);
      if (j < 0) assert.ok(r.gap > 32);
      if (j === 0) assert.ok(Math.abs(r.gap - 32) < 0.01);
      assert.equal(collisions(r.a.p, r.b.p), 0);
      assert.ok(Math.abs(distance(r.a.p.fistR, r.a.p.fistL) - 170) < 0.1);

      function val(k, v) {
        if (!stats[k] || stats[k][0] < v) stats[k] = [Math.round(v * 10) / 10, j];
      }
      for (let k of ['a', 'b']) {
        const f = r[k],
          p = f.p,
          other = r[k === 'a' ? 'b' : 'a'].p;
        for (const [l, h, radius] of hull)
          if (overlap(f.butt, f.tip, other[l], other[h], radius + 20)) hits.add(k + ' opponent ' + l);

        const dir = (a, b) => diff(p[b], p[a]),
          sp = dir('pelvisHub', 'neckHub');
        val(k + 'twist', angle(dir('hipL', 'hipR').slice(0, 2), dir('shoulderL', 'shoulderR').slice(0, 2)));
        for (let s of ['L', 'R']) {
          const u = dir('shoulder' + s, 'elbow' + s),
            v = dir('elbow' + s, 'wrist' + s);
          val(
            k + 'shoulder',
            (-(Math.atan2((k === 'a' ? 1 : -1) * u[1], -u[2]) + Math.atan2((k === 'a' ? 1 : -1) * sp[1], sp[2])) *
              180) /
              Math.PI,
          );
          val(k + 'elbow', angle(u, v));
          if (s === 'L' && k === 'b') continue;
          const forward = unit(v),
            axis = unit(diff(f.tip, p.fistR)),
            thumb = unit(
              diff(
                axis,
                forward.map((x) => x * dot(forward, axis)),
              ),
            );
          if (prev[k + s]) val(k + s + 'roll', Math.abs(axialDegrees(prev[k + s], { forward, thumb })) * 480);
          prev[k + s] = { forward, thumb };
        }
        for (let [a, b, radius] of hull) {
          if (b !== 'fistR' && !(b === 'fistL' && k === 'a') && overlap(f.butt, f.tip, p[a], p[b], radius + 12))
            hits.add(k + 'shaft' + a);
          if (!/elbow|wrist/.test(a)) continue;
          for (let [c, l, h] of hull)
            if (![a, b].includes(c) && ![a, b].includes(l) && overlap(p[a], p[b], p[c], p[l], radius + h - 12))
              hits.add(k + a + c);
        }
      }
    }
    assert.deepEqual([...hits], []);
    for (const [key, [v]] of Object.entries(stats))
      assert.ok(
        v <= (key.endsWith('roll') ? 280 : key.endsWith('twist') ? 60 : key.endsWith('elbow') ? 140 : 50),
        key + ' ' + v,
      );
    const a = d.pose(-1),
      b = d.pose(d.duration);
    const step = responses[id].step;
    for (const s of ['L', 'R']) assert.ok(Math.abs(b.b.p['toe' + s][1] - a.b.p['toe' + s][1] - step) < 0.01);
    assert.equal(b.state, 'Guard');
  });
test('identical attack until contact and distinct support responses', () => {
  for (const id in responses) {
    for (const t of [-1, -0.4, -0.01, 0]) assert.deepEqual(sim.pose(id, t).a, sim.pose('baseline', t).a);
    const r = sim.pose(id, 0.2);
    assert.equal(r.b.p.toeL[2], 0);
    assert.equal(r.b.p.toeR[2] > 0, !!responses[id].step);
    if (responses[id].step) assert.equal(r.rear, 0);
  }
  const travel = (id) => sim.pose(id, 0.3).c[1] - sim.pose(id, 0).c[1];
  assert.ok(
    travel('baseline') < travel('rotate') &&
      travel('rotate') < travel('absorb') &&
      travel('absorb') < travel('break') &&
      travel('break') < travel('step'),
  );
});
test('effective striking mass drives the recoil', () => {
  const light = transmission(clips, { effectiveMass: 1.6 });
  assert.equal(light.incoming, sim.incoming / 2);
  assert.ok(light.pose('absorb', 0.3).c[1] < sim.pose('absorb', 0.3).c[1]);
});

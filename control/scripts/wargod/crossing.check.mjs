import { clips } from './base.mjs';
import { exchange, drills } from '../../lib/graph/versus/crossing.js';
import { hull, overlap, collisions } from '../../lib/graph/versus/contact.js';
import { axialDegrees } from '../../lib/graph/vajra/forearm.js';
const diff = (a, b) => a.map((x, i) => x - b[i]),
  dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0),
  unit = (a) => a.map((x) => x / Math.hypot(...a)),
  angle = (a, b) => (Math.acos(Math.min(1, dot(unit(a), unit(b)))) * 180) / Math.PI;
import test from 'node:test';
import assert from 'node:assert/strict';
const distance = (a, b) => Math.hypot(...diff(a, b));
for (const id in drills)
  test(id + ' • weapon interaction at 480 Hz', () => {
    assert.equal(exchange(clips, id, { gap: 5200 }), null);

    let d = exchange(clips, id),
      stats = {},
      prev = {},
      hits = new Set();
    for (let j = -480; j <= d.duration * 480; j++) {
      const r = d.pose(j / 480);
      assert.ok(r.gap >= 31.99);
      if (j < 0) assert.ok(r.gap > 32);
      if (j >= 0 && j / 480 < d.release) assert.ok(Math.abs(r.gap - 32) < 0.01);
      assert.equal(collisions(r.a.p, r.b.p), 0);
      if (id !== 'parry') assert.ok(Math.abs(distance(r.a.p.fistR, r.a.p.fistL) - (id === 'bind' ? 170 : 145)) < 0.1);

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
          if (s === 'L' && (k === 'b' || id === 'parry')) continue;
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
          if (
            b !== 'fistR' &&
            !(b === 'fistL' && k === 'a' && id !== 'parry') &&
            overlap(f.butt, f.tip, p[a], p[b], radius + 12)
          )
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
    if (id === 'bind') assert.ok(distance(d.pose(d.release - 0.001).point, d.first.point) > 140);
    for (const k of ['a', 'b']) {
      const a = d.pose(-1)[k],
        b = d.pose(d.duration)[k];
      assert.ok(distance(a.tip, b.tip) < 0.01);
      for (const hand of ['fistR', 'fistL']) assert.ok(distance(a.p[hand], b.p[hand]) < 0.01);
    }
    assert.equal(d.pose(d.duration).state, 'Guard');
  });

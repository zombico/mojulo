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
import { bodyStrike, bodyContact } from '../../lib/graph/versus/hit.js';
import { contact } from '../../lib/graph/versus/crossing.js';
test('body hit • anatomy and contact at 480 Hz', () => {
  const d = bodyStrike(clips);
  assert.equal(d.hit.l, 'navel');
  let stats = {},
    prev = {},
    hits = new Set();
  for (let j = -480; j <= 744; j++) {
    const r = d.pose(j / 480);
    assert.ok(contact(r.a, r.b).gap > 32);
    const h = bodyContact(r.a, r.b);
    if (j >= 0 && j <= 36) assert.ok(h && h.depth < 0.001);
    else assert.ok(!h || h.depth < 0.001);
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
        if (k === 'b' && overlap(f.butt, f.tip, other[l], other[h], radius + 20)) hits.add(k + ' opponent ' + l);

      const dir = (a, b) => diff(p[b], p[a]),
        sp = dir('pelvisHub', 'neckHub');
      val(k + 'twist', angle(dir('hipL', 'hipR').slice(0, 2), dir('shoulderL', 'shoulderR').slice(0, 2)));
      for (let s of ['L', 'R']) {
        const u = dir('shoulder' + s, 'elbow' + s),
          v = dir('elbow' + s, 'wrist' + s);
        val(
          k + 'shoulder',
          (-(Math.atan2((k === 'a' ? 1 : -1) * u[1], -u[2]) + Math.atan2((k === 'a' ? 1 : -1) * sp[1], sp[2])) * 180) /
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
});
test('guard gives less ground than a hit', () => {
  const strike = bodyStrike(clips);
  const travel = (pose) => pose(1.5).b.p.toeR[1] - pose(0).b.p.toeR[1];
  assert.equal(travel(strike.pose), 310);
  assert.equal(
    travel((t) => sim.pose('break', t)),
    146,
  );
  assert.equal(bodyStrike(clips, { distance: 4000 }), null);
});
test('hit stop holds both actors and the recoil recovers to a grounded pose', () => {
  const d = bodyStrike(clips);
  for (const actor of ['a', 'b']) assert.deepEqual(d.pose(0.075)[actor], d.pose(0)[actor]);
  assert.equal(d.pose(0.18).state, 'Recoil');
  assert.equal(d.pose(0.4).state, 'Catch step');
  assert.equal(d.pose(1.2).state, 'Ready');
  assert.throws(() => bodyStrike(clips, { stop: -1 }), RangeError);
  for (let i = 0; i <= 600; i++) {
    const { p } = d.pose(i / 480).b;
    assert.ok(Math.min(p.toeL[2], p.toeR[2]) < 0.001);
    for (const s of ['L', 'R']) {
      assert.ok(Math.abs(distance(p['hip' + s], p['knee' + s]) - 441) < 0.001);
      assert.ok(Math.abs(distance(p['knee' + s], p['ankle' + s]) - 504) < 0.001);
    }
  }
});

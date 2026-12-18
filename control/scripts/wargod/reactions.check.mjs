import { clips } from './base.mjs';
import { hull, overlap, collisions } from '../../lib/graph/versus/contact.js';
import { axialDegrees } from '../../lib/graph/vajra/forearm.js';
const diff = (a, b) => a.map((x, i) => x - b[i]),
  dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0),
  unit = (a) => a.map((x) => x / Math.hypot(...a)),
  angle = (a, b) => (Math.acos(Math.min(1, dot(unit(a), unit(b)))) * 180) / Math.PI;
import test from 'node:test';
import assert from 'node:assert/strict';
const distance = (a, b) => Math.hypot(...diff(a, b));
import { bodyContact } from '../../lib/graph/versus/hit.js';
import { contact } from '../../lib/graph/versus/crossing.js';
import { reactionStudy, reactions } from '../../lib/graph/versus/reactions.js';
const d = reactionStudy(clips);
for (const id of Object.keys(reactions))
  test(id + ' • contact and movement at 480 Hz', () => {
    let stats = {},
      prev = {},
      hits = new Set();
    for (let j = -480; j <= 1024; j++) {
      const r = d.pose(id, j / 480);
      assert.ok(contact(r.a, r.b).gap > 32);
      const h = bodyContact(r.a, r.b);
      if (j >= 0 && j / 480 <= reactions[id].stop) assert.ok(h && h.depth < 0.001);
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
  });
test('one approach and impact, then separate stop durations', () => {
  for (const id in reactions) {
    for (const t of [-1, -0.15, 0]) {
      const a = d.pose(id, t),
        b = d.pose('heavy', t);
      assert.deepEqual(a.a, b.a);
      assert.deepEqual(a.b, b.b);
    }
    assert.equal(d.pose(id, reactions[id].stop - 0.00001).state, 'Hit stop');
    assert.notEqual(d.pose(id, reactions[id].stop).state, 'Hit stop');
    assert.equal(d.pose(id, 2).state, id === 'finisher' ? 'Defeated' : 'Ready');
  }
  assert.throws(() => d.pose('unknown', 0), RangeError);
});
test('foot plants, body heights and limb lengths', () => {
  for (const id in reactions) {
    const start = d.pose(id, 0).b.p;
    let prev = start;
    for (let i = 1; i <= 1024; i++) {
      const f = d.pose(id, i / 480).b,
        p = f.p;
      assert.ok(f.tip[2] > 0 && f.butt[2] > 0);
      for (const k in p) {
        assert.ok(p[k][2] >= -1e-8);
        assert.ok(distance(p[k], prev[k]) < 20, id + ' discontinuity ' + k);
      }
      for (const s of ['L', 'R']) {
        if (id === 'light' || id === 'medium') assert.deepEqual(p['toe' + s], start['toe' + s]);
        for (const [a, b] of [
          ['hip', 'knee'],
          ['knee', 'ankle'],
          ['shoulder', 'elbow'],
          ['elbow', 'wrist'],
          ['wrist', 'fist'],
        ]) {
          assert.ok(Math.abs(distance(p[a + s], p[b + s]) - distance(start[a + s], start[b + s])) < 0.01);
        }
      }
      prev = p;
    }
  }
  const airborne = d.pose('launcher', 0.46).b.p;
  assert.ok(Math.min(airborne.toeL[2], airborne.toeR[2]) > 700);
  assert.equal(d.pose('launcher', 1).b.p.toeL[2], 0);
  assert.ok(d.pose('knockdown', 0.88).b.p.neckHub[2] < 200);
  assert.ok(d.pose('knockdown', 2).b.p.neckHub[2] > 1400);
  assert.ok(d.pose('finisher', 2).b.p.neckHub[2] < 1000);
});

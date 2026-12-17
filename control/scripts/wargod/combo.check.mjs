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
import { chain } from './greatsword-chain.mjs';
const d = chain(clips);
test('chain anatomy and clearances at 480 Hz', () => {
  let stats = {},
    prev = {},
    hits = new Set();
  for (let j = -480; j <= 1440; j++) {
    const r = d.pose(j / 480);
    assert.ok(contact(r.a, r.b).gap > 32);
    const h = bodyContact(r.a, r.b);
    assert.ok(!h || h.depth < 0.001);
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
test('all four contacts are detected and freeze both rigs', () => {
  assert.deepEqual(
    d.events.map((e) => e.id),
    ['light', 'medium', 'launcher', 'knockdown'],
  );
  for (const [i, e] of d.events.entries()) {
    const r = d.play(e.time),
      h = d.play(e.time + e.stop * 0.98);
    assert.equal(r.count, i + 1);
    assert.equal(r.stage, 'Impact');
    assert.equal(d.play(e.time - 0.001).count, i);
    assert.equal(d.play(e.time + e.stop + 0.001).count, i + 1);
    assert.ok(distance(e.point, r.a.tip) < 0.01);
    for (const k of ['a', 'b']) {
      assert.ok(distance(h[k].tip, r[k].tip) < 0.01);
      for (const joint in r[k].p) assert.ok(distance(h[k].p[joint], r[k].p[joint]) < 0.01);
    }
  }
  const miss = chain(clips, 5000);
  assert.equal(miss.events.length, 0);
  assert.equal(miss.play(2).count, 0);
});
test('air follow-up reaches a moving opponent and leads into a grounded recovery', () => {
  const contact = d.play(d.events[3].time),
    floor = d.play(2.81),
    end = d.play(d.duration);
  for (const f of [contact.a, contact.b]) assert.ok(Math.min(f.p.toeL[2], f.p.toeR[2]) > 350);
  assert.ok(floor.b.p.neckHub[2] < 200);
  assert.ok(end.b.p.neckHub[2] > 1400);
  assert.equal(end.count, 4);
  for (const k of ['a', 'b']) {
    const delta = diff(end[k].p.pelvisHub, d.play(0)[k].p.pelvisHub);
    assert.ok(delta[1] > 600);
  }
});
test('no position reset, constant leg lengths and no foot below ground', () => {
  let prev = d.play(0);
  for (let j = 1; j <= Math.floor(d.duration * 480); j++) {
    const r = d.play(j / 480);
    for (const k of ['a', 'b']) {
      const p = r[k].p;
      for (const joint in p) {
        assert.ok(distance(p[joint], prev[k].p[joint]) < 27, joint + ' ' + j);
        assert.ok(p[joint][2] >= -0.001);
      }
      for (const s of ['L', 'R']) {
        assert.ok(Math.abs(distance(p['hip' + s], p['knee' + s]) - 441) < 0.01);
        assert.ok(Math.abs(distance(p['ankle' + s], p['knee' + s]) - 504) < 0.01);
      }
    }
    prev = r;
  }
});

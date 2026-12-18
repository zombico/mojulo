import { schoolPoses } from '../../lib/graph/gameworld/temple-room.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WEAPONS } from '../../lib/graph/versus/versus-library.js';
import { runTemple } from '../../lib/graph/gameworld/temple.js';
import { slashStudy } from '../../lib/graph/versus/gesture.js';
import { weaponMotion as W, compileWeaponMotion, gestureTime } from '../../lib/graph/versus/weapon-motion.js';
import { axialDegrees } from '../../lib/graph/vajra/forearm.js';
import { hull, overlap } from '../../lib/graph/versus/contact.js';
const steps = 624,
  pair = runTemple({ discipline: 'sword' }, schoolPoses()).pair,
  source = slashStudy(pair, steps);
const sub = (a, b) => a.map((x, i) => x - b[i]),
  len = (a) => Math.hypot(...a),
  unit = (a) => a.map((x) => x / len(a)),
  dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0);
for (const [id, w] of Object.entries(W)) {
  test(id + ' • rigid attachment, roll, clearances, support and timing', () => {
    const { frames } = compileWeaponMotion(pair, id, {
      source,
      steps,
      surface: ['katana', 'sword', 'axe', 'warhammer', 'spear'].includes(id),
    });
    const time = (i) => {
      let a = 0,
        b = 1;
      for (let k = 0; k < 28; k++) {
        const m = (a + b) * 0.5;
        if (gestureTime(id, m) < (i * 39) / steps) a = m;
        else b = m;
      }
      return (w.seconds * (a + b)) / 2;
    };
    const issues = new Set(),
      stats = { rate: 0, clearance: 100, tip: 3000 };
    for (let i = 0; i <= steps; i++) {
      const f = frames[i],
        { p, tip, butt } = f,
        z = unit(sub(tip, p.fistR)),
        sp = sub(p.neckHub, p.pelvisHub);
      assert.ok(Math.abs(len(sub(tip, p.fistR)) - w.reach) < 0.001);
      assert.ok(Math.min(p.toeR[2], p.toeL[2]) < 0.01);
      if (f.grips) {
        assert.ok(Math.abs(len(sub(p.fistR, p.fistL)) - w.spacing) < 0.001);
        assert.ok(dot(z, unit(sub(p.fistR, p.fistL))) > 0.999999);
      }
      for (const side of ['R', 'L']) {
        for (const [a, b, n] of [
          ['shoulder', 'elbow', 306],
          ['elbow', 'wrist', 270],
          ['wrist', 'fist', 81],
        ])
          assert.ok(Math.abs(len(sub(p[a + side], p[b + side])) - n) < 0.001);
      }
      stats.tip = Math.min(stats.tip, tip[2], butt[2]);
      for (const s of f.grips ? ['R', 'L'] : ['R']) {
        const g = f.grips?.[s] ?? { forward: unit(sub(p.fistR, p.wristR)), thumb: f.thumb };
        if (i) {
          const q = frames[i - 1],
            prev = q.grips?.[s] ?? { forward: unit(sub(q.p.fistR, q.p.wristR)), thumb: q.thumb };
          stats.rate = Math.max(stats.rate, Math.abs(axialDegrees(prev, g)) / (time(i) - time(i - 1)));
        }
        const u = sub(p['elbow' + s], p['shoulder' + s]);
        if (((Math.atan2(u[1], -u[2]) + Math.atan2(sp[1], sp[2])) * 180) / Math.PI < -45) issues.add('shoulder' + s);
        if (dot(unit(u), g.forward) < Math.cos((150 * Math.PI) / 180)) issues.add('elbow' + s);
        if (w.mode !== 'mounted')
          stats.clearance = Math.min(stats.clearance, 81 * Math.sqrt(1 - dot(z, g.forward) ** 2));
      }
      for (const [a, b, r] of hull) {
        if (b !== 'fistR' && (!f.grips || b !== 'fistL') && overlap(butt, tip, p[a], p[b], r + 13))
          issues.add('shaft' + a);
        if (overlap(tip, tip, p[a], p[b], r + ({ axe: 136, warhammer: 148 }[id] ?? 40))) issues.add('head' + a);
        if (!/elbow|wrist/.test(a)) continue;
        for (const [c, d, h] of hull)
          if (![a, b].includes(c) && ![a, b].includes(d) && overlap(p[a], p[b], p[c], p[d], r + h - 12))
            issues.add(a + c);
      }
    }
    console.log(id, Object.values(stats).map(Math.round), [...issues]);
    assert.deepEqual([...issues], []);
    assert.ok(stats.tip > 0 && stats.clearance >= 52);
    assert.ok(stats.rate < 480, 'peak ' + stats.rate);
    assert.ok(len(sub(frames.at(-1).tip, frames[0].tip)) < 0.1);
  });
}

test('Motion coverage and invalid inputs', () => {
  for (const id of Object.keys(WEAPONS)) assert.ok(W[id]);
  assert.throws(() => compileWeaponMotion(pair, 'invalid'), RangeError);
});

import { bindPair } from '../../lib/graph/vajra/shared-grip.js';
import { rehearseWeapon } from '../../lib/graph/gameworld/temple.js';
test('An unreachable second grip leaves both arms untouched', () => {
  const p = { shoulderR: [150, 0, 0], shoulderL: [-900, 0, 0] };
  const old = structuredClone(p);
  assert.throws(
    () => bindPair(p, [0, 300, 0], [0, 0, 1], { R: [1, 0, -1], L: [-1, 0, -1] }, { R: 0, L: 0 }, W.staff),
    /leg reach/,
  );
  assert.deepEqual(p, old);
});
test('The two-handed attachment works with a second set of arm measurements', () => {
  const p = { shoulderR: [150, 0, 0], shoulderL: [-150, 0, 0] };
  bindPair(p, [0, 370, 0], [0, 0, 1], { R: [1, 0, -1], L: [-1, 0, -1] }, { R: 0, L: 0 }, W.staff, {
    upper: 280,
    fore: 240,
    handLength: 77,
  });
  for (const s of ['L', 'R']) assert.ok(Math.abs(len(sub(p['elbow' + s], p['wrist' + s])) - 240) < 1e-6);
});
test('Temple entry uses the same clock and clamps seeks', () => {
  const clip = rehearseWeapon({}, schoolPoses(), 'staff');
  assert.equal(clip.indexAt(-1), 0);
  assert.equal(clip.indexAt(3), 156);
  assert.equal(clip.indexAt(clip.spec.beats[2] * clip.spec.seconds), 80);
});

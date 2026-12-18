import { schoolPoses } from '../../lib/graph/gameworld/temple-room.js';
import { axialDegrees } from '../../lib/graph/vajra/forearm.js';
import { runTemple } from '../../lib/graph/gameworld/temple.js';
import { greatStudy } from '../../lib/graph/versus/greatsword.js';
import { hull, overlap } from '../../lib/graph/versus/contact.js';
import { RIG_LIMITS as rig } from '../../lib/graph/versus/versus-rig.js';
import { FIG_LIMITS as fig, FIG_BULK } from '../../lib/graph/versus/versus-figure.js';
import { test as verify } from 'node:test';
import assert from 'node:assert/strict';
const rows = greatStudy(runTemple({ discipline: 'sword' }, schoolPoses()).pair, 624);
const sub = (a, b) => a.map((x, i) => x - b[i]),
  len = (a) => Math.hypot(...a),
  dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0),
  deg = 180 / Math.PI,
  ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b) / len(a) / len(b)))) * deg;
for (const [k, row] of rows.entries()) {
  verify(['Sword Arts', 'Grounded', 'Kinetic', 'Expressive'][k] + ' limits, structure and clearances at 480 Hz', () => {
    const m = {},
      bad = {};
    for (let [i, { p, tip }] of row.entries()) {
      const test = (key, v, lo = -Infinity, hi = Infinity) => {
        (m[key] ??= []).push(v);
        if (!(v >= lo && v <= hi)) (bad[key] ??= []).push(i);
      };
      const f = row[i];
      if (i) {
        for (let key of ['thumb', 'normal', 'guardAxis']) test(key, ang(f[key], row[i - 1][key]), 0, 5);
        test('bladeStep', ang(sub(tip, p.fistR), sub(row[i - 1].tip, row[i - 1].p.fistR)), 0, 5);
      }
      test('ground', tip[2], 0);
      test('hilt', ang(sub(p.fistR, p.wristR), sub(tip, p.fistR)), 41.999, 135);
      const V = (a, b) => sub(p[b], p[a]),
        sp = V('pelvisHub', 'neckHub'),
        lean = Math.atan2(sp[1], sp[2]) * deg;
      test('gripClearance', 81 * Math.sin(m.hilt.at(-1) / deg), 52);
      test('shaft', len(sub(tip, p.fistR)), 1149.99, 1150.01);
      test('pommelLength', len(sub(f.butt, p.fistR)), 257.99, 258.01);
      test('groundSupport', Math.min(p.toeL[2], p.toeR[2]), -0.01, 0.01);
      test('guardOrthogonal', ang(f.guardAxis, sub(tip, p.fistR)), 89.99, 90.01);
      const flat = (v) => [v[0], v[1], 0];
      const proj = (v) =>
        sub(
          v,
          sp.map((x) => (x * dot(sp, v)) / dot(sp, sp)),
        );
      test('spine3D', ang(proj(V('hipL', 'hipR')), proj(V('shoulderL', 'shoulderR'))), 0, fig.spine);
      test('twist', ang(flat(V('hipL', 'hipR')), flat(V('shoulderL', 'shoulderR'))), 0, fig.spine);
      test('neck', ang(sp, V('headBase', 'headTop')), 0, rig.neck);
      test('sword', ang(V('elbowR', 'fistR'), sub(tip, p.fistR)), 0, 135);
      test('spacing', len(V('fistR', 'fistL')), 169.999, 170.001);
      test('shaftLock', ang(V('fistL', 'fistR'), sub(tip, p.fistR)), 0, 0.001);
      for (let s of ['R', 'L']) {
        if (i) test('roll' + s, Math.abs(axialDegrees(row[i - 1].grips[s], f.grips[s])) * 480, 0, 480);
        test('wristClear' + s, 81 * Math.sin(ang(V('wrist' + s, 'fist' + s), sub(tip, p.fistR)) / deg), 52);
        const d = (a, b) => V(a + s, b + s),
          u = d('shoulder', 'elbow'),
          a = d('elbow', 'wrist'),
          b = d('wrist', 'fist'),
          shin = d('knee', 'ankle'),
          foot = d('ankle', 'toe');
        test('forearm' + s, len(a), 269.99, 270.01);
        test('hand' + s, len(b), 80.99, 81.01);
        test('heel' + s, p['heel' + s][2], -0.01);
        test('elbow' + s, ang(u, a), 0, fig.elbow);
        test('wrist' + s, ang(a, b), 0, 0.01);
        test('shoulder' + s, Math.atan2(u[1], -u[2]) * deg + lean, rig.shoulder);
        test('upperLeg' + s, len(d('hip', 'knee')), 440.99, 441.01);
        test('lowerLeg' + s, len(shin), 503.99, 504.01);
        test('upper' + s, len(u), 305.9, 306.1);
        test('neckLen', len(sp), 535, 548);
        test('knee' + s, ang(d('hip', 'knee'), shin), 0, fig.knee);
        const pitch = (v) => Math.atan2(v[1], -v[2]) * deg;
        test('ankleSide' + s, pitch(foot) - pitch(shin), ...rig.ankle);
        test('kneeSide' + s, pitch(d('hip', 'knee')) - pitch(shin), 0, fig.knee);
        test('ankle' + s, ang(shin, foot), ...rig.ankle);
        test('foot' + s, len(foot), 134, 136);
        if (i) test('elbowMove' + s, len(sub(p['elbow' + s], row[i - 1].p['elbow' + s])), 0, 20);
      }
      for (let [a, b, r] of hull) {
        const edge = (t, w) => p.fistR.map((x, j) => x + ((f.tip[j] - x) * t) / 1150 + w * f.guardAxis[j]);
        if (b !== 'fistR') {
          for (const [u, v] of [
            [edge(76, -154), edge(76, 154)],
            [edge(76, -154), edge(109, -190)],
            [edge(76, 154), edge(109, 190)],
          ])
            if (overlap(u, v, p[a], p[b], r + 15)) test('guard' + a, 1, 0, 0);
        }
        if (b !== 'fistR' && overlap(edge(100, 0), tip, p[a], p[b], r + 58)) test('wideBlade' + a, 1, 0, 0);
        if (b !== 'fistR' && overlap(p.fistR, tip, p[a], p[b], r + 10)) test('blade' + a, 1, 0, 0);
        if (b !== 'fistR' && b !== 'fistL' && overlap(p.fistR, f.butt, p[a], p[b], r + 10)) test('pommel' + a, 1, 0, 0);
        if (b === 'shoulderR' || !/elbow|wrist|knee|hip|ankle|shoulder/.test(a)) continue;
        for (let [c, d, h] of hull)
          if (
            !(a.startsWith('shoulder') && d === 'neckHub') &&
            !(a.startsWith('hip') && d === 'navel') &&
            ![a, b].includes(c) &&
            ![a, b].includes(d) &&
            overlap(p[a], p[b], p[c], p[d], r + h - FIG_BULK.skin * 1000)
          )
            test(a + c, 1, 0, 0);
      }
    }
    const intervals = Object.fromEntries(
      Object.entries(m).map(([key, v]) => [key, [Math.min(...v), Math.max(...v)].map((x) => +x.toFixed(3))]),
    );
    console.log(
      'Pass',
      k,
      'range',
      intervals.gripClearance,
      'mm, errors',
      Object.keys(bad).map((key) => [key, bad[key].length, intervals[key]]),
    );
    assert.deepEqual(Object.keys(bad), []);
  });
}
for (const [k, row] of rows.entries())
  verify('Both forearms return to guard without reversing the grip ' + k, () => {
    for (const s of ['L', 'R']) {
      let accumulated = 0;
      const roll = [0];
      for (const [i, f] of row.entries()) {
        const grip = f.grips[s];
        if (i) accumulated += axialDegrees(row[i - 1].grips[s], grip);
        roll.push(accumulated);
        assert.ok(Math.abs(len(grip.normal) - 1) < 1e-7);
        assert.ok(dot(grip.thumb, sub(f.tip, f.p.fistR)) > 0);
      }
      assert.ok(Math.max(...roll) - Math.min(...roll) < 120);
      assert.ok(Math.abs(roll.at(-1) - roll[449]) < 80);
      for (const a of ['elbow', 'wrist', 'fist']) assert.ok(len(sub(row[0].p[a + s], row.at(-1).p[a + s])) < 0.001);
    }
    assert.ok(len(sub(row[0].tip, row.at(-1).tip)) < 0.001);
  });

import { schoolPoses } from '../../lib/graph/gameworld/temple-room.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overlap, hull } from '../../lib/graph/versus/contact.js';
import { runTemple } from '../../lib/graph/gameworld/temple.js';
import { slashStudy } from '../../lib/graph/versus/gesture.js';
const rows = slashStudy(runTemple({ discipline: 'sword' }, schoolPoses()).pair);
const dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
for (let [k, r] of rows.entries()) {
  test('pass ' + k + ' blade length, ground clearance and pose estimates', () => {
    assert.equal(r.length, 157);
    for (let { p, tip, c, load } of r) {
      assert.ok(Math.abs(dist(p.fistR, tip) - 830) < 0.01);
      assert.ok(tip[2] > 0 && c.every(Number.isFinite) && load >= 0 && load <= 1);
    }
  });
  if (k)
    test('pass ' + k + ' planted toes and single support', () => {
      for (let [i, { p, load }] of r.entries()) {
        assert.deepEqual(p.toeR, r[0].p.toeR);
        if (p.toeL[2] > 1) assert.equal(load, 0);
        if (i >= 68 && i <= 132) assert.deepEqual(p.toeL, r[68].p.toeL);
        for (let s of ['L', 'R']) {
          assert.ok(Math.abs(dist(p['hip' + s], p['knee' + s]) - 441) < 0.01);
          assert.ok(Math.abs(dist(p['knee' + s], p['ankle' + s]) - 504) < 0.01);
        }
      }
    });
  if (k > 1)
    test('pass ' + k + ' blade clearance against body capsules', () => {
      for (let [i, { p, tip }] of r.entries())
        for (let [a, b, h] of hull) {
          if (b === 'fistR') continue;
          assert.ok(!overlap(p.fistR, tip, p[a], p[b], h + 10), a + ' ' + i);
        }
    });
}

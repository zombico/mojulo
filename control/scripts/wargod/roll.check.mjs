import { schoolPoses } from '../../lib/graph/gameworld/temple-room.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runTemple } from '../../lib/graph/gameworld/temple.js';
import { slashStudy } from '../../lib/graph/versus/gesture.js';
import { forearmFrame, axialDegrees } from '../../lib/graph/vajra/forearm.js';
import { report } from './metrics.mjs';
const pair = runTemple({ discipline: 'sword' }, schoolPoses()).pair;
const curves = slashStudy(pair, 624);
test('Separate pointing from axial roll and clamp either direction', () => {
  const pose = (rollDegrees, wrist) =>
    forearmFrame({
      bindForward: [0, 1, 0],
      bindThumb: [0, 0, 1],
      elbow: [0, 0, 0],
      wrist,
      rollDegrees,
      limits: [-35, 58],
    });
  const rest = pose(0, [0, 1, 0]);
  for (const [r, a] of [
    [0, 0],
    [170, 58],
    [-90, -35],
  ])
    assert.ok(Math.abs(axialDegrees(rest, pose(r, [1, 0, 0])) - a) < 1e-7);
  assert.throws(() => pose(30, [0, -1, 0]), RangeError);
});
for (const [k, row] of curves.entries())
  test('Swing ' + k + ' roll, rate, grip basis and loop closure', () => {
    const stats = report(row);
    assert.ok(Math.abs(stats.release) < 35 && Math.abs(stats.recovery) < 50);
    assert.ok(stats.peakDegSec < 480);
    for (const f of row) {
      assert.ok(f.roll >= -35 && f.roll <= 58);
      for (const v of [f.normal, f.thumb, f.guardAxis]) assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-6);
      assert.ok(Math.abs(f.normal.reduce((v, x, i) => v + x * f.thumb[i], 0)) < 1e-6);
    }
    for (const key of ['tip', 'normal', 'thumb', 'guardAxis'])
      assert.ok(Math.hypot(...row[0][key].map((x, i) => x - row.at(-1)[key][i])) < 1e-5);
  });

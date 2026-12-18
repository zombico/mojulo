import { schoolPoses } from '../../lib/graph/gameworld/temple-room.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spar, sweep } from '../../lib/graph/versus/wargod-3d.js';
const data = schoolPoses();
const dist = (a, b) => Math.hypot(...a.map((x, j) => x - b[j]));
test('3D swept contact rejects depth and height misses', () => {
  const p = Object.fromEntries(Object.keys(data[0][0].frames[0]).map((k) => [k, [0, 0, 1000]]));
  assert.ok(sweep([-700, 0, 1000], [700, 0, 1000], p, p));
  assert.equal(sweep([-700, 300, 1000], [700, 300, 1000], p, p), null);
  assert.equal(sweep([-700, 0, 1350], [700, 0, 1350], p, p), null);
});
test('sidestep changes contact without redirecting attack', () => {
  const pair = schoolPoses(false)[2].slice(2);
  const a = spar(pair),
    b = spar(pair, { sidestep: 0 });
  for (const i of [1, 6]) {
    assert.equal(a[i].event, null);
    assert.equal(b[i].event.kind, 'body');
    const j = a[i].lead,
      k = a[i].key;
    for (let u = 23; u <= 32; u++) assert.deepEqual(a[i].states[u][j].p[k], b[i].states[u][j].p[k]);
  }
});
for (const [rank, cast] of data.entries())
  test('grounded transitions, all ordered pairs, rank ' + rank, () => {
    for (const a of cast)
      for (const b of cast) {
        const track = spar([a, b]).flatMap((d) => d.states);
        assert.equal(track.length, 640);
        for (let i = 0; i < track.length; i++)
          for (let j = 0; j < 2; j++) {
            const { p, contacts } = track[i][j],
              prev = track[(i + 639) % 640][j];
            assert.ok(contacts.L || contacts.R);
            assert.ok(Object.values(p).flat().every(Number.isFinite));
            for (const s of ['L', 'R']) {
              assert.ok(p['toe' + s][2] >= -0.1 && p['heel' + s][2] >= -0.1);
              if (contacts[s] && prev.contacts[s]) assert.ok(dist(p['toe' + s], prev.p['toe' + s]) < 0.1);
            }
          }
      }
  });
test('both schools recover their guard facing the opponent without steering the active strike', () => {
  const pair = data[2].slice(2),
    base = schoolPoses(false)[2].slice(2);
  const spacing = spar(base).map((d) => d.gap);
  const track = spar(pair, { spacing }),
    direct = spar(pair, { spacing, sidestep: 0 });
  for (const [i, d] of track.entries()) {
    assert.equal(d.gap, spacing[i]);
    for (let u = 23; u <= 32; u++) assert.deepEqual(d.states[u][d.lead].p[d.key], direct[i].states[u][d.lead].p[d.key]);
    for (const j of [0, 1]) {
      const { p, chest, gaze } = d.states[59][j],
        opp = d.states[59][1 - j].p;
      for (const [k, angle, max] of [
        ['headBase', gaze, 0.001],
        ['pelvisHub', chest, 0.41],
      ]) {
        const aim = Math.atan2(p[k][0] - opp[k][0], opp[k][1] - p[k][1]);
        assert.ok(Math.abs(Math.atan2(Math.sin(aim - angle), Math.cos(aim - angle))) < max);
      }
    }
  }
  assert.equal(track[1].event.kind, 'guard');
});

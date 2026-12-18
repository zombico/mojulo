import { schoolPoses } from '../../lib/graph/gameworld/temple-room.js';
import { groundfall } from '../../lib/graph/versus/groundfall.js';
import assert from 'node:assert/strict';
import test from 'node:test';
const data = schoolPoses();
const dist = (a, b) => Math.hypot(...a.map((x, j) => x - b[j]));
for (const { frames, w } of data.flat())
  test(w.style + ' ' + w.level, () => {
    for (const [travel, stepTime, slope, limit] of [
      [0, 0.3, 0, 0],
      [0.24, 1 / 3, 0, 0.24],
      [0.32, 0.2, 0.06, 0.32],
      [0.24, 0.25, -0.05, 0.08],
    ]) {
      const heightAt = (x, y) => slope * y;
      const track = groundfall(frames, { travel, stepTime, heightAt, resolveDistance: (d) => Math.min(limit, d) });
      let y = 0;
      for (const [i, { target: p, contacts, gameplay }] of track.entries()) {
        y += gameplay.delta;
        const prev = track[(i + 239) % 240];
        assert.ok(Math.abs(y - gameplay.forward) < 1e-6 && y <= limit + 1e-6);
        assert.ok(contacts.L || contacts.R);
        for (const s of ['L', 'R']) {
          const toe = p['toe' + s],
            heel = p['heel' + s];
          for (const v of [toe, heel])
            assert.ok(v[2] >= slope * v[1] - 0.01, 'below floor ' + i + ' ' + s + ' ' + (v[2] - slope * v[1]));
          if (contacts[s]) {
            assert.ok(Math.abs(toe[2] - slope * toe[1]) < 0.1);
            if (prev.contacts[s]) assert.ok(dist(toe, prev.target['toe' + s]) < 0.1);
          }
          for (const [a, b] of [
            ['hip', 'knee'],
            ['knee', 'ankle'],
          ])
            assert.ok(Math.abs(dist(p[a + s], p[b + s]) - dist(frames[0][a + s], frames[0][b + s])) < 0.01);
        }
      }
      assert.ok(Math.abs(y) < 1e-6 && track[90].gameplay.forward === limit);
    }
  });

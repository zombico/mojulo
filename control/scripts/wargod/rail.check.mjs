import { swordString } from '../../lib/graph/versus/rail-swings.js';
import { hull, overlap } from '../../lib/graph/versus/contact.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
for (const [rail, frames, total, finisher] of [
  ['fallen-angel', 70, 1000, 'cleave'],
  ['fable-of-artesia', 86, 1000, 'cleave'],
  ['ebon-spirits', 124, 1500, 'cut-3'],
]) {
  const d = swordString(rail, { weighted: true });
  test(rail + ' • moves, cancels and available ground', () => {
    assert.equal(d.frames, frames);
    assert.deepEqual(
      d.moves.map((m) => m.id),
      ['cut-1', 'cut-2', finisher],
    );
    assert.equal(new Set(d.moves.map((m) => m.clip)).size, 3);
    const still = swordString(rail, { room: 0 });
    assert.ok(still.moves.every((m) => m.clip.endsWith('_still')));
    for (const seq of [d, still]) {
      const start = seq.pose(0),
        end = seq.pose(seq.frames);
      for (const s of ['L', 'R']) assert.equal(end.p['toe' + s][1] - start.p['toe' + s][1], seq === d ? total : 0);
      for (const m of seq.moves.slice(1)) {
        const a = seq.pose(m.start - 1e-7),
          b = seq.pose(m.start);
        for (const k in a.p) assert.ok(dist(a.p[k], b.p[k]) < 0.001);
        assert.ok(dist(a.tip, b.tip) < 0.001);
      }
    }
  });
  test(rail + ' • full swings, stable limbs and planted foot at 480 Hz', () => {
    for (const m of d.moves) {
      let lo = Infinity,
        hi = -Infinity;
      for (let i = 0; i < m.end * 8; i++) {
        const f = d.pose(m.start + i / 8),
          p = f.p;
        assert.ok(f.tip[2] > 0);
        assert.ok(Math.min(p.toeL[2], p.toeR[2]) < 0.001);
        for (const [l, h, r] of hull) if (h !== 'fistR') assert.ok(!overlap(f.butt, f.tip, p[l], p[h], r + 12));
        for (const s of ['L', 'R']) {
          for (const [l, h, len] of [
            ['shoulder', 'elbow', 306],
            ['elbow', 'wrist', 270],
            ['wrist', 'fist', 81],
            ['hip', 'knee', 441],
            ['knee', 'ankle', 504],
          ])
            assert.ok(Math.abs(dist(p[l + s], p[h + s]) - len) < 0.01);
        }
        const axis = m.swing === 'back' ? 2 : 0;
        lo = Math.min(lo, p.fistR[axis]);
        hi = Math.max(hi, p.fistR[axis]);
      }
      assert.ok(hi - lo > 620, m.id + ' hand travel ' + (hi - lo));
    }
  });
}

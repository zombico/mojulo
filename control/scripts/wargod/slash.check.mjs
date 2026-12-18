import { schoolPoses } from '../../lib/graph/gameworld/temple-room.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runTemple } from '../../lib/graph/gameworld/temple.js';
const data = schoolPoses();
const dif = (a, b) => a.map((v, i) => v - b[i]);
for (const art of ['freestyle', 'wild', 'inspired', 'realistic'])
  test(art + ' sword arcs and grip', () => {
    const { plan, trials } = runTemple({ discipline: 'sword', art }, data);
    const hits = plan.flatMap((d) => d.events);
    console.log(art, hits.length, 'contacts', hits.filter((h) => h.kind === 'guard').length, 'guards');
    assert.equal(plan.flatMap((d) => d.cuts).length, 16);
    assert.equal(new Set(plan.flatMap((d) => d.cuts.map((c) => c.word))).size, 6);
    assert.equal(new Set(hits.map((e) => e.kind)).size, 2);
    if (art === 'freestyle') assert.equal(hits.length, 16);
    for (const d of plan) {
      for (const h of d.events) {
        for (let i = 1; i < h.stop; i++) assert.deepEqual(d.states[h.u + i], d.states[h.u]);
        if (h.kind === 'guard') assert.equal(d.states[h.u + h.stop].phase, 'Rebound');
      }
      for (const row of d.states)
        for (const f of row) {
          assert.ok(Math.abs(Math.hypot(...dif(f.tip, f.fist)) - 830) < 1e-6);
          for (const s of ['L', 'R']) {
            const a = dif(f.p['wrist' + s], f.p['elbow' + s]),
              b = dif(f.p['fist' + s], f.p['wrist' + s]);
            assert.ok(a.reduce((v, x, i) => v + x * b[i], 0) > Math.hypot(...a) * Math.hypot(...b) * 0.99999);
          }
        }
    }
  });

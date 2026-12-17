import test from 'node:test';
import assert from 'node:assert/strict';
import { swordString } from '../../lib/graph/versus/rail-swings.js';
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.001, a + ' vs ' + b);
for (const [rail, lead, prior] of [
  ['ebon-spirits', 3, 131],
  ['fable-of-artesia', 2, 95],
  ['fallen-angel', 1, 78],
]) {
  test(rail + ' • plant, strike, rear recovery, blocked travel', () => {
    const d = swordString(rail, { weighted: true });
    assert.equal(swordString(rail, { retime: true }).frames, prior);
    for (const m of d.moves) {
      const [on, off] = m.window.map((t) => Math.round(t * m.frames)),
        p = (t) => d.pose(m.start + t).p;
      const land = on - lead;
      assert.ok(p(land - 0.5).toeL[2] > 0);
      assert.ok(p(land / 3).pelvisHub[0] > 0 && p(on).pelvisHub[0] < 0);
      for (let t = land; t <= off; t += 0.125) {
        for (const s of ['L', 'R']) {
          near(p(t)['toe' + s][2], 0);
          near(p(t)['toe' + s][1], p(on)['toe' + s][1]);
        }
      }
      assert.ok(p(off + 1).toeR[2] > 0);
      near(p(m.end).pelvisHub[0], 0);
    }
    const still = swordString(rail, { weighted: true, room: 0 });
    for (let t = 0; t <= still.frames; t += 0.5)
      for (const s of ['L', 'R']) assert.deepEqual(still.pose(t).p['toe' + s], still.pose(0).p['toe' + s]);
  });
}

import { schoolPoses } from '../../lib/graph/gameworld/temple-room.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { lessons, lessonFrame } from '../../lib/graph/versus/temple.js';
import { negotiate, resistance } from '../../lib/graph/versus/pressure.js';
const data = schoolPoses();
test('footing, momentum, mass and rigidity shift the yield split', () => {
  const b = resistance();
  for (const a of [
    resistance({ mass: 100 }),
    resistance({ rigidity: 1 }),
    resistance({ brace: 1 }),
    resistance({}, 1, 2),
  ]) {
    const w = negotiate(a, b);
    assert.ok(w[0] < 0.5);
    assert.equal(w[0] + w[1], 1);
  }
  assert.ok(negotiate(resistance({}, 0.5), b)[0] > 0.5);
  assert.throws(() => resistance({ mass: -1 }));
});
for (const l of lessons)
  test(l.name + ' high and middle guard across all ranks and roles', () => {
    for (const d of data.flat())
      for (const ret of [false, true])
        for (const high of [false, true]) {
          const pair = [d, data[2].find((x) => x.w.style === l.chief)];
          const sample = (reply, attempt = true) => lessonFrame(pair, l, 38, { high, reply, at: 23, ret, attempt });
          assert.equal(sample(high).stopped, true);
          assert.equal(sample(!high).stopped, false);
          assert.equal(sample(high, false).contact, false);
          if (l.weapon) {
            const f = sample(high),
              a = f.bodies[f.lead],
              b = f.bodies[1 - f.lead];
            assert.ok(Math.abs(Math.hypot(...a.tip.map((v, i) => v - a.fist[i])) - 720) < 0.01);
            assert.ok(Math.abs(a.tip[1] - b.hand[1]) >= 31);
          }
        }
  });

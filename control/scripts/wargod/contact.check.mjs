import { schoolPoses } from '../../lib/graph/gameworld/temple-room.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { overlap, collisions, hull } from '../../lib/graph/versus/contact.js';
import { spar } from '../../lib/graph/versus/wargod-3d.js';
const pair = (p) => schoolPoses(p)[2].slice(2);
test('parallel, crossing and zero length bones', () => {
  const a = [0, 0, 0],
    b = [100, 0, 0];
  assert.equal(overlap(a, b, [20, 15, 0], [40, 15, 0], 20).depth, 5);
  assert.equal(overlap(a, b, [50, -15, 0], [50, 15, 0], 20).depth, 20);
  assert.equal(overlap(a, a, [5, 0, 0], [5, 0, 0], 20).depth, 15);
  assert.equal(overlap(a, b, [20, 0, 21], [40, 0, 21], 20), undefined);
});
test('solid mode corrects the default exchange with toes fixed and valid geometry', () => {
  const cast = pair(true),
    spacing = spar(pair(false)).map((d) => d.gap);
  const before = spar(cast, { spacing }),
    after = spar(cast, { spacing, solid: true });
  assert.equal(before.flatMap((d) => d.states).filter(([a, b]) => collisions(a.p, b.p) > 1).length, 369);
  for (const d of after)
    for (const state of d.states) {
      assert.ok(collisions(state[0].p, state[1].p) <= 1);
      for (const { p } of state) assert.ok(Object.values(p).flat().every(Number.isFinite));
    }
  assert.ok(after.some((d) => d.event));
});

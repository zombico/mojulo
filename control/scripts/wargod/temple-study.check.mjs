import test from 'node:test';
import assert from 'node:assert/strict';
import { templeStudy, templePage } from '../../lib/graph/gameworld/temple-study.js';
import { bodyContact, resolveSwings } from '../../lib/graph/versus/hit.js';
import { swordString } from '../../lib/graph/versus/rail-swings.js';
import { world } from '../../lib/graph/versus/crossing.js';
for (const rail of ['ebon-spirits', 'fallen-angel', 'fable-of-artesia']) {
  test(rail + ' • weighted string scores only working edges, once per cut', () => {
    const d = swordString(rail, { weighted: true });
    const frames = Array.from({ length: 2 * d.frames + 1 }, (_, i) => d.pose(i / 2));
    const target = world(frames[0], [0, 2030, 0], Math.PI);
    const events = resolveSwings(frames, target);
    assert.deepEqual(
      events.map((e) => e.swing),
      rail === 'ebon-spirits' ? [0, 1] : [1, 2],
    );
    assert.deepEqual(resolveSwings(frames, world(frames[0], [0, 6500, 0], Math.PI)), []);
    for (const event of events) {
      const i = event.frame;
      assert.equal(event.kind, 'double edge');
      assert.ok(!bodyContact(frames[i], target));
      assert.ok(
        !bodyContact({ ...frames[i], strike: { ...frames[i].strike, eligible: false } }, target, frames[i - 1]),
      );
      const turn = (f) => world(f, [10, -70, 0], 0.6);
      assert.ok(bodyContact(turn(frames[i]), turn(target), turn(frames[i - 1])));
    }
  });
}
test('Temple renders the recipe without embedding untrusted names or game state', () => {
  const result = templeStudy({ name: '</script><script>alert(1)' });
  const html = templePage(result);
  assert.equal(result.report.trials.length, 8);
  assert.ok(!html.includes('alert(1)'));
  assert.doesNotThrow(() => new Function(html.split('<script>')[1].split('</script>')[0]));
  assert.throws(() => templeStudy({ weapon: 'axe', rail: 'fallen-angel' }));
  assert.throws(() => templeStudy({ weapon: '__proto__' }));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { schools, wargodOf, practice } from '../../lib/graph/egocube/wargod-avatar.js';
import { mold } from '../../lib/graph/versus/wargod.js';
test('EgoCube suggestion, explicit override and opt-out', () => {
  assert.equal(wargodOf({ role: 'flanker' }).style, 'Dancer');
  assert.equal(wargodOf({ role: 'non-combatant' }), null);
  assert.equal(wargodOf({ role: 'frontline', wargod: { xp: 100 } }, { style: 'Duelist', xp: 0 }).rank, 0);
  assert.throws(() => wargodOf({}, { xp: -1 }));
});
test('practice only credits complete repetitions', () => {
  let w = wargodOf();
  for (let i = 0; i < 10; i++) {
    const pass = { onLine: true, balanced: true, returned: true };
    for (const key in pass) assert.equal(practice(w, { ...pass, [key]: false }).earned, 0);
    w = wargodOf(practice(w, pass));
    assert.equal(w.rank, i < 3 ? 0 : i < 9 ? 1 : 2);
  }
});
for (const style of Object.keys(schools))
  test(style + ' keeps moves and pelvis depth at contact across ranks', () => {
    const variants = [0, 40, 100].map((xp) => mold(wargodOf({}, { style, xp })));
    for (let b = 0; b < 4; b++) {
      const k = b * 2 + 0.9;
      const p = variants.map((v) => v.sample(k));
      for (const q of p) for (const key of Object.keys(q)) assert.ok(q[key].every(Number.isFinite));
      assert.notDeepEqual(variants[0].sample(k - 0.32), variants[2].sample(k - 0.32));
      assert.deepEqual(variants[0].moves, variants[2].moves);
      assert.ok(Math.abs(p[0].pelvisHub[1] - p[2].pelvisHub[1]) < 0.01);
    }
  });

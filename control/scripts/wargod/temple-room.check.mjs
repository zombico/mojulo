import { schoolPoses } from '../../lib/graph/gameworld/temple-room.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { practiceWithTemple } from '../../lib/graph/gameworld/temple-room.js';
import { disciplines, templeRecipe, runTemple, graduate, train } from '../../lib/graph/gameworld/temple.js';
const data = schoolPoses();
for (const discipline in disciplines)
  test('trial ' + discipline, () => {
    const t = runTemple({ discipline }, data),
      out = graduate(t);
    assert.equal(out.trials.length, 8);
    assert.equal(out.status, 'reviewable');
    assert.deepEqual(templeRecipe(JSON.parse(JSON.stringify(out.recipe))), out.recipe);
    if (discipline === 'seal') {
      const f = t.plan[0].states[35].fx;
      assert.ok(f.charge >= 3);
      assert.deepEqual(f.hand, f.center);
    }
    if (discipline === 'spell') {
      const f = t.plan[0].states[36].fx;
      assert.ok(f.center[1] - f.hand[1] > 400);
    }
  });
test('explicit teaching changes the instructor and preserves the student', () => {
  const r = train({}, 2, 1),
    trial = runTemple(r, data);
  assert.equal(trial.plan[1].move, data[2][3].moves[2]);
  assert.equal(trial.plan[0].move, data[2][0].moves[0]);
  assert.throws(() => templeRecipe({ discipline: 'unregistered' }));
  assert.throws(() => templeRecipe({ weights: [1] }));
});
test('own hero retained and supplied to the binding callback', () => {
  const manifest = { entities: [{ id: 'player' }] };
  const result = practiceWithTemple(
    { manifest, hero: 'own', stage: 'ring', arsenal: { art: 'wild' } },
    { discipline: 'spell' },
    { bindHero: (m, p) => [m === manifest, p.length] },
  );
  assert.equal(result.manifest, manifest);
  assert.equal(result.temple.context.hero, 'player');
  assert.equal(result.temple.context.art, 'wild');
  assert.deepEqual(result.temple.binding, [true, 8]);
});

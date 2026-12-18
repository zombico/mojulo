import assert from 'node:assert/strict';
import test from 'node:test';
import { heroRecord, heroPlanOf, validateHeroSpec } from '../../lib/mcp/tools/layered.js';
import { withFigureDefaults } from '../../lib/graph/polygonizer/figure-defaults.js';
import { fitOutfit } from '../../lib/graph/outfit/fit.js';

const outfit = { type: 'outfit', style: 'casual', dials: { fit: .45 } };
const realistic = withFigureDefaults({ cast: 'female', physique: 'athletic', form: 'realistic', outfit });

test('hero size is relative to the saved design and applied once after a round trip', () => {
  const cuts = new Set();
  for (const tailoring of ['slim', 'regular', 'relaxed']) {
    const hero = heroRecord({ ...realistic, outfit: { ...outfit, tailoring } });
    const saved = JSON.stringify(hero);
    const plan = heroPlanOf(hero);
    assert.equal(JSON.stringify(hero), saved);
    assert.deepEqual(heroPlanOf(JSON.parse(saved)).garments, plan.garments);
    const manual = heroRecord({ ...realistic, outfit: fitOutfit(outfit, tailoring).outfit });
    assert.deepEqual(plan.garments, heroPlanOf(manual).garments);
    cuts.add(JSON.stringify(plan.garments));
  }
  assert.equal(cuts.size, 3);
});

test('hero rejects unrecognized sizes and tailoring on other forms', () => {
  for (const [form, tailoring] of [['realistic', 'oversized'], ['anime', 'regular']]) {
    const errors = validateHeroSpec({ ...realistic, form, outfit: { ...outfit, tailoring } });
    assert.ok(errors.some(e => e.includes('outfit.tailoring')));
  }
});

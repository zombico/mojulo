import { describe, it, expect } from 'vitest';
import { featureBuild } from './feature-grammar.js';
import { animalCard } from './mascot-animals.js';
import { resolveTune, validateTune } from './feature-tune.js';
import { rollMascot } from './mascot.js';
import { mascotPlanFromSheet } from './mascot-form.js';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered, auditLayered } from '../polygonizer/station-loft.js';
import { poseLayered } from '../polygonizer/hero-gesture.js';

const tune = { portrait: 'grande' };
const sheet = (animal, backpack = false) => rollMascot({
  facets: { style: 'feature', animal }, tune: { ...tune, backpack }, seed: 1,
});

describe('Grande raccoon portrait', () => {
  it('requires the raccoon and preserves its stance and stride geometry', () => {
    expect(() => sheet('houseCat')).toThrow(/raccoon/);
    expect(validateTune({ portrait: 'unknown' }).length).toBeGreaterThan(0);
    expect(validateTune({ backpack: true }).length).toBeGreaterThan(0);
    expect(validateTune({ ...tune, backpack: 'yes' }).length).toBeGreaterThan(0);
    const card = animalCard('raccoon'), original = featureBuild(card);
    const grande = featureBuild(card, { tune: resolveTune(tune) });
    expect(grande.digits.r[0]).toBeGreaterThan(original.digits.r[0]);
    expect(grande.digits.at).toHaveLength(5);
    expect(grande.limbs.find(l => l.name === 'foreArmR').rb)
      .toBeGreaterThan(original.limbs.find(l => l.name === 'foreArmR').rb);
    for (const k of ['joints', 'fours', 'dog']) expect(grande[k]).toEqual(original[k]);
  });

  it.each([false, true])('round trips the game plan in budget with backpack %s', backpack => {
    const plan = JSON.parse(JSON.stringify(mascotPlanFromSheet(sheet('raccoon', backpack)).create.spec.plan));
    expect(plan.mascot.tune.portrait).toBe('grande');
    const pack = plan.segments.find(s => s.name === 'backpack');
    expect(Boolean(pack)).toBe(backpack);
    expect(Boolean(plan.mascot.tune.backpack)).toBe(backpack);
    if (backpack) expect(pack.bind.bone).toBe('torso');
    expect(plan.clips.run).toEqual(plan.clips.gallop);
    const recipe = expandPlan(plan), mesh = compileLayered(recipe), audit = auditLayered(mesh);
    if (backpack) expect(audit.backpack.pass).toBe(true);
    expect(mesh.faces.length).toBeLessThanOrEqual(18000);
    for (const k of ['skin', 'coatMask', 'coatMantle', 'mouthOpen', 'lidR', 'lidL', 'lidLowR', 'lidLowL'])
      expect(audit[k]?.pass, k).toBe(true);
    for (const k of ['blink', 'joy', 'smirk', 'wave', 'fours', 'gallop']) {
      const posed = poseLayered(mesh, recipe, plan.clips[k][1]).mesh;
      expect(posed.vertices.every(v => v.every(Number.isFinite)), k).toBe(true);
    }
  }, 240000);
});

import { describe, it, expect } from 'vitest';
import { featureBuild } from './feature-grammar.js';
import { animalCard } from './mascot-animals.js';
import { resolveTune, validateTune } from './feature-tune.js';
import { rollMascot } from './mascot.js';
import { mascotPlanFromSheet } from './mascot-form.js';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered, auditLayered } from '../polygonizer/station-loft.js';
import { featureFur } from '../polygonizer/feature-fur.js';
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

  it('carries the coat into the rump without moving the tail joints', () => {
    const card = animalCard('raccoon');
    const original = featureBuild(card);
    const grande = featureBuild(card, { tune: resolveTune(tune) });
    expect(grande.tail).toEqual(original.tail);
    const [base, middle, widest, end] = [0, 1, 2, 3].map(i =>
      grande.eggs.find(e => e.name === 'tail' + i));
    // The first two volumes overlap along the spine, with a broad
    // cross-section already at the rump before the rings fan out.
    expect(base.r[0] + middle.r[0]).toBeGreaterThan(Math.abs(base.c[1] - middle.c[1]));
    for (const axis of [1, 2]) {
      expect(base.r[axis]).toBeGreaterThan(.7 * widest.r[axis]);
      expect(base.r[axis]).toBeLessThan(middle.r[axis]);
      expect(middle.r[axis]).toBeLessThan(widest.r[axis]);
      expect(end.r[axis]).toBeLessThan(widest.r[axis]);
    }
  });

  it.each([false, true])('round trips the game plan in budget with backpack %s', backpack => {
    const spec = mascotPlanFromSheet(sheet('raccoon', backpack)).create.spec;
    expect(spec.toon.light).toBe(false);
    const plan = JSON.parse(JSON.stringify(spec.plan));
    expect(plan.mascot.tune.portrait).toBe('grande');
    const pack = plan.segments.find(s => s.name === 'backpack');
    expect(Boolean(pack)).toBe(backpack);
    expect(Boolean(plan.mascot.tune.backpack)).toBe(backpack);
    if (backpack) expect(pack.bind.bone).toBe('torso');
    expect(plan.clips.run).toEqual(plan.clips.gallop);
    const recipe = expandPlan(plan), mesh = compileLayered(recipe), audit = auditLayered(mesh);
    const coat = featureFur(plan, mesh, recipe.palette);
    expect(featureFur({}, mesh, recipe.palette)).toBeNull();
    expect(coat).toHaveLength(mesh.faces.length);
    const dyed = new Set();
    for (let i = 0; i < coat.length; i++) {
      if (!coat[i]) continue;
      const part = mesh.provenance[mesh.faces[i][0]].part;
      dyed.add(part);
      if (coat[i].length !== 3 || !coat[i].every(c => c.length === 3 && c.every(x => x > 0 && Number.isFinite(x))))
        throw new Error('Invalid coat colour on face ' + i);
    }
    expect([...dyed].sort()).toEqual(['brush', 'coatMantle', 'coatMask', 'coatRings', 'skin']);
    expect(coat.every((t, i) => !t || ['Body', 'Belly', 'Patch'].includes(mesh.groups[i]))).toBe(true);
    expect(coat.some(t => t && t[0][0] !== t[1][0])).toBe(true);
    if (backpack) expect(audit.backpack.pass).toBe(true);
    expect(mesh.faces.length).toBeLessThanOrEqual(18000);
    for (const k of ['skin', 'brush', 'coatMask', 'coatMantle', 'mouthOpen', 'lidR', 'lidL', 'lidLowR', 'lidLowL'])
      expect(audit[k]?.pass, k).toBe(true);
    for (const name of ['brush', 'coatRings'])
      expect(plan.segments.find(p => p.name === name)?.bind).toEqual({ bone: 'tail' });
    const brush = mesh.provenance.flatMap(({ part }, i) => ['brush', 'coatRings'].includes(part) ? [i] : []);
    const lengths = vertices => brush.map(i => Math.hypot(...vertices[i].map((v, j) => v - vertices[brush[0]][j])));
    const rest = lengths(mesh.vertices);
    for (const k of ['blink', 'joy', 'smirk', 'wave', 'fours', 'walk', 'trot', 'gallop']) {
      const posed = poseLayered(mesh, recipe, plan.clips[k][1]).mesh;
      const moved = lengths(posed.vertices);
      if (k === 'walk' || k === 'trot') {
        const sole = Math.min(...posed.vertices.map(v => v[2]));
        expect(Math.min(...brush.map(i => posed.vertices[i][2])), k).toBeGreaterThan(sole);
      }
      expect(Math.max(...moved.map((v, i) => Math.abs(v - rest[i]))), k).toBeLessThan(.0001);
      expect(posed.vertices.every(v => v.every(Number.isFinite)), k).toBe(true);
    }
  }, 240000);
});

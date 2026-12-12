import { expect, it } from 'vitest';
import { sculptedPlan } from './sculpt.js';
import { speciesPlan } from '../species.js';
import { withMotion, faunaBones, packFaunaRig } from '../rig.js';
import { expandPlan } from '../../polygonizer/station-loft-plan.js';
import { compileLayered } from '../../polygonizer/station-loft.js';
import { bindLayered } from '../../polygonizer/station-loft-rig.js';

it.each(['wolf', 'lion', 'brownBear', 'rabbit', 'horse'])('%s portrait survives storage, jaw opening and gait packing', id => {
  const original = speciesPlan(id);
  const plan = sculptedPlan(id);
  expect(plan.segments).toEqual(original.segments);
  expect(plan.joints).toEqual(original.joints);
  expect(speciesPlan(id)).toEqual(original);
  const gait = id === 'rabbit' ? 'hop' : 'walk';
  const moving = withMotion(plan, id, [gait], 8);
  const recipe = expandPlan(moving);
  const mesh = compileLayered(recipe);
  const saved = expandPlan(JSON.parse(JSON.stringify(moving)));
  expect(compileLayered(saved).vertices).toEqual(mesh.vertices);
  expect(Object.keys(recipe.parts).some(k => k.includes('muzzlePad'))).toBe(true);
  const open = compileLayered(saved, { jawOpen: 35 });
  expect(open.vertices.flat().every(Number.isFinite)).toBe(true);
  expect(open.vertices).not.toEqual(mesh.vertices);
  const skin = bindLayered(mesh, recipe, faunaBones(id));
  expect(skin.weights.length).toBe(mesh.vertices.length);
  expect(skin.weights.every(w => Math.abs(w.reduce((a, b) => a + b, 0) - 1) < 1e-5)).toBe(true);
  expect(packFaunaRig(mesh, skin, moving.motion).clips[gait]).toBeTruthy();
});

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
  const hinge = 'jaw/st0.gum', tip = 'jaw/tip';
  const closed = mesh.parts.jaw.points;
  const scale = { horse: .45, rabbit: .68 }[id] ?? 1;
  for (const amount of [0, 12, 25, 35]) {
    const pose = compileLayered(saved, { jawOpen: amount });
    const jaw = pose.parts.jaw.points;
    expect(jaw[hinge]).toEqual(closed[hinge]);
    const angle = points => Math.atan2(points[tip][2] - points[hinge][2], points[tip][1] - points[hinge][1]);
    expect(angle(closed) - angle(jaw)).toBeCloseTo(amount * scale * Math.PI / 180, 6);
    expect(pose.faces.length).toBe(mesh.faces.length);
    expect(pose.vertices.flat().every(Number.isFinite)).toBe(true);
    const distance = (a, b) => Math.hypot(...a.map((v, j) => v - b[j]));
    for (const name of ['tongue.0', 'pharynxR', ...(scale === 1 ? ['lowerCanineR'] : [])]) {
      const point = Object.keys(mesh.parts[name].points)[0];
      expect(distance(pose.parts[name].points[point], jaw[tip])).toBeCloseTo(distance(mesh.parts[name].points[point], closed[tip]), 6);
    }
    const upper = scale === 1 ? 'canineR' : 'incisorR';
    expect(pose.parts[upper].points).toEqual(mesh.parts[upper].points);
  }
  const skin = bindLayered(mesh, recipe, faunaBones(id));
  expect(skin.weights.length).toBe(mesh.vertices.length);
  expect(skin.weights.every(w => Math.abs(w.reduce((a, b) => a + b, 0) - 1) < 1e-5)).toBe(true);
  expect(packFaunaRig(mesh, skin, moving.motion).clips[gait]).toBeTruthy();
});

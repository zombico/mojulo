import { expect, it } from 'vitest';
import { compileLayered } from '../../polygonizer/station-loft.js';
import { expandPlan } from '../../polygonizer/station-loft-plan.js';
import { bindLayered, skinLayered } from '../../polygonizer/station-loft-rig.js';
import { gaitFrames } from '../gait.js';
import { faunaBones, withMotion } from '../rig.js';
import { SPECIES } from '../species.js';
import { sculptedPlan } from './sculpt.js';
import { roundedPaws, hasPaws } from './paws.js';

it.each([
  ['fox', 4], ['lynx', 4], ['giantPanda', 5], ['riverOtter', 5],
  ['hare', 4], ['deer', 0], ['donkey', 0],
])('keeps %s anatomy through serialization, jaw opening and movement', (id, toes) => {
  const plan = sculptedPlan(id), family = SPECIES[id].family;
  const gait = id === 'hare' ? 'hop' : 'walk';
  expect(hasPaws(family)).toBe(Boolean(toes));
  if (toes) roundedPaws(plan, family);
  if (id === 'giantPanda') expect(plan.heads[0].plan.palette.Brow).toBe('#1b1918');
  const recipe = expandPlan(JSON.parse(JSON.stringify(withMotion(plan, id, [gait], 12))));
  const mesh = compileLayered(recipe), rig = faunaBones(id);
  const skin = bindLayered(mesh, recipe, rig);
  const digits = Object.keys(mesh.parts).filter(name => /^fur\.(fore|hind)Digit/.test(name));
  expect(digits).toHaveLength(toes * 4);
  const open = compileLayered(recipe, { jawOpen: 30 });
  expect(open.vertices.every(v => v.every(Number.isFinite))).toBe(true);
  expect(open.vertices.some((v, i) => Math.abs(v[2] - mesh.vertices[i][2]) > .001)).toBe(true);
  for (const frame of gaitFrames(id, gait, 12)) {
    const posed = skinLayered(mesh, skin, rig.bones.map(b => ({ ...frame.bones[b.id], restHead: b.head })));
    expect(posed.every(v => v.every(Number.isFinite))).toBe(true);
  }
});

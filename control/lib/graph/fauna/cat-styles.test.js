import { expect, it } from 'vitest';
import { catStyles } from './cat-styles.js';
import { speciesParams, speciesPlan } from './species.js';
import { catPlan, felinePaws } from './heads/cat.js';
import { withMotion, faunaBones, packFaunaRig } from './rig.js';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered } from '../polygonizer/station-loft.js';
import { bindLayered } from '../polygonizer/station-loft-rig.js';

it.each(Object.keys(catStyles))('%s retains the domestic rig and packs paint after storage', style => {
  const id = 'houseCat', p = felinePaws(catPlan(speciesParams(id), null, style));
  expect(p.joints).toEqual(speciesPlan(id).joints);
  const plan = withMotion(p, id, ['walk','trot'], 8);
  Object.assign(plan.motion, { surface: 'painted-v1', catStyle: style });
  const recipe = expandPlan(JSON.parse(JSON.stringify(plan)));
  const mesh = compileLayered(recipe), skin = bindLayered(mesh, recipe, faunaBones(id));
  const pack = packFaunaRig(mesh, skin, recipe.motion, { palette: recipe.palette });
  expect(mesh.faces.length).toBeLessThan(7500);
  expect(recipe.palette.Eyes).toBe(catStyles[style].iris);
  expect(Object.keys(pack.clips)).toEqual(['walk','trot']);
  expect(pack.paintTex.url).toMatch(/^data:image\/png/);
  expect(JSON.stringify(plan)).not.toContain('data:image');
  expect(Object.keys(mesh.parts).some(k => k.startsWith('fur.plume'))).toBe(!!catStyles[style].ruff);
});

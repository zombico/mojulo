import { expect, it } from 'vitest';
import { SPECIES, speciesPlan } from '../species.js';
import { felinePaws } from './cat.js';
import { sculptedPlan } from './sculpt.js';
import { withMotion, faunaBones } from '../rig.js';
import { expandPlan } from '../../polygonizer/station-loft-plan.js';
import { compileLayered } from '../../polygonizer/station-loft.js';
import { bindLayered } from '../../polygonizer/station-loft-rig.js';

const cats = Object.keys(SPECIES).filter(id => SPECIES[id].family === 'feline');
it.each(cats)('%s fits four toes per paw and preserves the gait skeleton', id => {
  const plan = felinePaws(id === 'houseCat' ? sculptedPlan(id) : speciesPlan(id));
  expect(plan.joints).toEqual(speciesPlan(id).joints);
  const recipe = expandPlan(JSON.parse(JSON.stringify(withMotion(plan, id, ['walk'], 8))));
  const mesh = compileLayered(recipe);
  const skin = bindLayered(mesh, recipe, faunaBones(id));
  expect(skin.weights.length).toBe(mesh.vertices.length);
  for (const end of ['fore','hind']) for (const side of ['L','R']) {
    for (let i = 0; i < 4; i++) {
      const part = plan.include.at(-1).parts['fur.' + end + 'Digit' + i + side];
      expect(part.pin.parent).toBe(end + 'Paw' + side);
    }
  }
});

it('holds the cupped ears and eyes still when the chin opens', () => {
  const recipe = expandPlan(sculptedPlan('houseCat'));
  const closed = compileLayered(recipe), open = compileLayered(recipe, { jawOpen: 24 });
  expect(closed.groups).toEqual(expect.arrayContaining(['EarFold','Glint','IrisGold','Freckle']));
  expect(open.parts.headMesh.points).toEqual(closed.parts.headMesh.points);
  expect(open.parts.headJaw.points).not.toEqual(closed.parts.headJaw.points);
  expect(closed.groups.every(g => recipe.palette[g])).toBe(true);
});

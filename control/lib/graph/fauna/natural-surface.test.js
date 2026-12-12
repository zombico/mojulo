import { expect, it } from 'vitest';
import { naturalSurface } from './natural-surface.js';
import { SPECIES, speciesPlan } from './species.js';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered } from '../polygonizer/station-loft.js';
import { bindLayered } from '../polygonizer/station-loft-rig.js';
import { faunaBones, packFaunaRig, motionGaits, withMotion } from './rig.js';

it('assigns a material to every registered family, preserving unpainted eyes', () => {
  const mesh = { vertices: [[0,0,0],[1,0,0],[0,1,0]], faces: [[0,1,2],[0,2,1]],
    groups: ['Coat','Pupil'], provenance: Array(3).fill({part:'torso'}) };
  for (const id of Object.keys(SPECIES)) {
    const out = naturalSurface(mesh,id,{});
    expect(out.paint.atlas.url).toMatch(/^data:image\/png/);
    expect(out.paint.clothUV(1)).toBeUndefined();
    expect(out.paint.clothUV(0).flat().every(n => n>=0 && n<=1)).toBe(true);
    expect(out.tint[0].flat().every(Number.isFinite)).toBe(true);
  }
});

it.each(['macaw','frog','salmon','seaTurtle','tRex','fox'])('%s surface survives storage on the same animation', id => {
  const plan = withMotion(speciesPlan(id),id,[motionGaits(id)[0]],4);
  plan.motion.surface = 'natural-v1';
  const recipe = expandPlan(JSON.parse(JSON.stringify(plan)));
  const mesh = compileLayered(recipe), skin = bindLayered(mesh,recipe,faunaBones(id));
  const pack = motion => packFaunaRig(mesh,skin,motion,{ palette: recipe.palette });
  const plain = pack({ ...recipe.motion, surface: undefined }), natural = pack(recipe.motion);
  expect(natural.clips).toEqual(plain.clips);
  expect(natural.paintTex.url).toMatch(/^data:image\/png/);
  expect(plain.paintTex).toBeUndefined();
  expect(JSON.stringify(recipe.motion)).not.toContain('data:image');
  const naturalSurfaceForTest = naturalSurface(mesh,id,{});
  expect(mesh.groups.some((g,i) => naturalSurfaceForTest.paint.clothUV(i))).toBe(true);
}, 60000);

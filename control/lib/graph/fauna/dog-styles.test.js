import { expect, it } from 'vitest';
import { dogStyles, dogStyleOf } from './dog-styles.js';
import { bodyPlan, bodySpecies } from './body.js';
import { speciesPlan } from './species.js';
import { sculptedPlan } from './heads/sculpt.js';
import { roundedPaws } from './heads/paws.js';
import { sculptBody } from './quadruped-form.js';
import { withMotion, faunaBones, packFaunaRig } from './rig.js';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered } from '../polygonizer/station-loft.js';
import { bindLayered } from '../polygonizer/station-loft-rig.js';

it.each(Object.keys(dogStyles))('rebuilds the %s skeleton and face from a stored plan', style => {
  const id = 'dog~'+style;
  const p = sculptedPlan(id);
  sculptBody(p,'canine');
  roundedPaws(p,'canine');
  const plan = withMotion(p,id,['walk','trot'],8,{behaviors:['alert','relax','sleep','eat']});
  plan.motion.surface = 'natural-v1';
  const r = expandPlan(JSON.parse(JSON.stringify(plan)));
  const mesh = compileLayered(r), bones = faunaBones(r.motion.species);
  expect(bodySpecies(id)).toBe('dog');
  expect(p.joints.shoulder).toEqual(bodyPlan(id).joints.shoulder);
  expect(p.joints.hip).toEqual(bodyPlan(id).joints.hip);
  const skin = bindLayered(mesh,r,bones);
  const pack = packFaunaRig(mesh,skin,r.motion,{palette:r.palette});
  expect(pack.bones.map(b=>b.id)).toEqual(expect.arrayContaining(['face.eyeR','face.jaw','face.earL']));
  expect(Object.keys(pack.clips)).toEqual(['walk','trot','alert','relax','sleep','eat']);
  for (const clip of Object.values(pack.clips)) {
    expect(clip.b).toHaveLength(pack.bones.length*7*8);
    expect(clip.b.every(Number.isFinite)).toBe(true);
  }
  expect(mesh.faces.length).toBeLessThan(8000);
  expect(JSON.stringify(plan)).not.toContain('data:image');
},30000);

it('leaves plain dogs intact and distinguishes long and short builds', () => {
  const plain = speciesPlan('dog');
  const proportion = style => {
    const { shoulder, hip } = bodyPlan('dog~'+style).joints;
    return (shoulder[1]-hip[1])/shoulder[2];
  };
  expect(proportion('dachshund')).toBeGreaterThan(2*proportion('germanShepherd'));
  expect(dogStyleOf('dog~constructor')).toBeNull();
  expect(bodyPlan('dog')).toEqual(plain);
});

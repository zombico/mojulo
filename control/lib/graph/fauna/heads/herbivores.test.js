import { expect, it } from 'vitest';
import { sculptedPlan } from './sculpt.js';
import { SPECIES } from '../species.js';
import { sculptBody } from '../quadruped-form.js';
import { attentionFor } from '../attention.js';
import { faunaBones, packFaunaRig, withMotion } from '../rig.js';
import { expandPlan } from '../../polygonizer/station-loft-plan.js';
import { compileLayered, auditLayered } from '../../polygonizer/station-loft.js';
import { bindLayered } from '../../polygonizer/station-loft-rig.js';

it.each(['elephant','mammoth','hippo','rhino','bull','goat','mouse','capybara'])('%s retains closed features and listening motion', id => {
  const plan = sculptedPlan(id);
  sculptBody(plan,SPECIES[id].family,id);
  const recipe = expandPlan(JSON.parse(JSON.stringify(withMotion(plan,id,[],16,{behaviors:['alert','relax']}))));
  const mesh = compileLayered(recipe);
  expect(Object.values(auditLayered(mesh)).every(part => part.pass)).toBe(true);
  expect(mesh.parts.nostrilR).toBeUndefined();
  const skin = bindLayered(mesh,recipe,faunaBones(id));
  const { bones, clips } = packFaunaRig(mesh,skin,recipe.motion);
  const rotations = name => {
    const i = bones.findIndex(b=>b.id===name);
    expect(i).toBeGreaterThanOrEqual(0);
    return Array.from({length:16},(_,k)=>{
      const offset = 7*(k*bones.length+i);
      return clips.alert.b.slice(offset,offset+4);
    });
  };
  expect(rotations('face.earR')).not.toEqual(rotations('face.earL'));
  if (mesh.parts.trunkR) expect(rotations('face.trunk')).not.toEqual(rotations('head'));
  for (const clip of Object.values(clips)) expect(clip.b.every(Number.isFinite)).toBe(true);
},30000);

it('leads the turn with a glance and returns to neutral at the loop seam', () => {
  const slow = attentionFor('pachyderm'), quick = attentionFor('rodent');
  expect(slow(.08).gaze).toBeGreaterThan(0);
  expect(slow(.08).turn).toBe(0);
  expect(quick(.14).turn).toBeGreaterThan(slow(.14).turn);
  for (const cue of [slow,quick]) expect(cue(1)).toEqual(cue(0));
});

import { expect, it } from 'vitest';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered } from '../polygonizer/station-loft.js';
import { bindLayered } from '../polygonizer/station-loft-rig.js';
import { SPECIES } from './species.js';
import { sculptedPlan } from './heads/sculpt.js';
import { sculptBody } from './quadruped-form.js';
import { faunaBones, withMotion, packFaunaRig } from './rig.js';
import { gaitFrames } from './gait.js';

it.each(['wolf','houseCat','rabbit','horse','brownBear'])('drives the %s jaw only while feeding', id => {
  const plan = sculptedPlan(id);
  sculptBody(plan,SPECIES[id].family);
  const recipe = expandPlan(withMotion(plan,id,[],8,{behaviors:['eat','relax']}));
  const mesh = compileLayered(recipe), skin = bindLayered(mesh,recipe,faunaBones(id));
  if (id === 'houseCat') {
    const skull = mesh.provenance.findIndex(v => v.part === 'headMesh');
    expect(skin.dominant[skull]).toBe(faunaBones(id).boneIndex.head);
  }
  const { bones,clips } = packFaunaRig(mesh,skin,recipe.motion);
  const jaw = bones.findIndex(b => b.id === 'face.jaw'), head = bones.findIndex(b => b.id === 'head');
  expect(jaw).toBeGreaterThan(head);
  const rotations = (clip,i) => Array.from({length:8},(_,k) => {
    const start = 7*(k*bones.length+i);
    return clip.b.slice(start,start+4);
  });
  for (const clip of Object.values(clips)) expect(clip.b.every(Number.isFinite)).toBe(true);
  expect(rotations(clips.eat,jaw)).not.toEqual(rotations(clips.eat,head));
  expect(rotations(clips.relax,jaw)).toEqual(rotations(clips.relax,head));
  const ear = bones.findIndex(b => b.id === 'face.earR');
  if (id !== 'houseCat') {
    expect(ear).toBeGreaterThan(head);
    expect(rotations(clips.relax,ear)).not.toEqual(rotations(clips.relax,head));
  }
},30000);

it('keeps the long rabbit heel clear of the hip in a bound', () => {
  for (const {bones} of gaitFrames('rabbit','bound',24)) {
    for (const side of ['L','R']) {
      expect(bones['thigh'+side].head[2]-bones['meta'+side].head[2]).toBeGreaterThan(.045);
    }
  }
});

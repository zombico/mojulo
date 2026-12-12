import { expect, it } from 'vitest';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered } from '../polygonizer/station-loft.js';
import { bindLayered, skinLayered } from '../polygonizer/station-loft-rig.js';
import { SPECIES, speciesPlan } from './species.js';
import { faunaBones, withMotion, packFaunaRig, motionGaits, quatOfRows } from './rig.js';
import { gaitFrames } from './gait.js';
import { sculptBody } from './quadruped-form.js';
import { winterPlan } from './winter-coats.js';
import { jointMotion } from './joint-motion.js';
import { sub, norm } from './vec.js';

it.each(['wolf','lion','horse','elephant','rabbit','triceratops'])('preserves %s elbow width and foot trajectories', id => {
  const plan = speciesPlan(id), rig = faunaBones(id), gait = motionGaits(id).at(-1);
  expect(withMotion(plan,id,[gait],8).motion.bodyForm).toBeUndefined();
  sculptBody(plan,SPECIES[id].family);
  const recipe = expandPlan(JSON.parse(JSON.stringify(withMotion(plan,id,[gait],8))));
  const mesh = compileLayered(recipe), skin = bindLayered(mesh,recipe,rig);
  const j = jointMotion(mesh,skin,rig.bones,quatOfRows);
  expect(j.skin.weights.every(w => w.length === 4 && Math.abs(w.reduce((a,b) => a+b,0)-1)<1e-6)).toBe(true);
  const feet = mesh.provenance.flatMap(({part},i) => /Paw|Hoof|Foot/i.test(part) ? [i] : []);
  expect(feet.length).toBeGreaterThan(0);
  const [front,back] = ['front','back'].map(s => mesh.pointIds.indexOf('upperArmR/st2.'+s));
  const width = v => norm(sub(v[front],v[back]));
  for (const frame of gaitFrames(id,gait,8)) {
    const pose = j.pose(frame);
    const vertices = skinLayered(mesh,j.skin,j.bones.map(b => ({...pose[b.id],restHead:b.head})));
    const original = skinLayered(mesh,skin,rig.bones.map(b => ({...frame.bones[b.id],restHead:b.head})));
    expect(vertices.every(p => p.every(Number.isFinite))).toBe(true);
    expect(width(vertices)/width(mesh.vertices)).toBeCloseTo(1,4);
    expect(feet.every(i => norm(sub(vertices[i],original[i]))<1e-8)).toBe(true);
  }
  const pack = packFaunaRig(mesh,skin,recipe.motion);
  expect(pack.bones).toHaveLength(rig.bones.length+8);
  expect(pack.clips[gait].b).toHaveLength(pack.bones.length*7*8);
},30000);

it('packs a sculpted winter coat with finite joint motion', () => {
  const recipe = expandPlan(withMotion(winterPlan('wolf',sculptBody),'wolf',['walk'],8));
  const mesh = compileLayered(recipe), skin = bindLayered(mesh,recipe,faunaBones('wolf'));
  const pack = packFaunaRig(mesh,skin,recipe.motion,{palette:recipe.palette});
  expect(pack.clips.walk.b.every(Number.isFinite)).toBe(true);
},30000);

it.each(['tiger','wolf','horse','brownBear','rabbit'])('loads the planted limbs of %s without shifting its feet', id => {
  const gait = motionGaits(id).at(-1), rig = faunaBones(id);
  const plan = sculptBody(speciesPlan(id),SPECIES[id].family);
  const recipe = expandPlan(withMotion(plan,id,[gait],24));
  const mesh = compileLayered(recipe), skin = bindLayered(mesh,recipe,rig);
  const j = jointMotion(mesh,skin,rig.bones,quatOfRows);
  const frames = gaitFrames(id,gait,24,{support:true});
  const feet = mesh.provenance.flatMap(({part},i) => /Paw|Hoof|Foot/i.test(part) ? [i] : []);
  expect(feet.length).toBeGreaterThan(0);
  for (const key of ['upperArmR','thighR','upperArmL','thighL']) {
    const peak = frames.reduce((a,b) => a.support[key]>b.support[key] ? a : b);
    expect(peak.support[key]).toBeGreaterThan(.7);
    const loaded = j.pose(peak), free = j.pose({bones:peak.bones});
    const delta = norm(sub(loaded['joint.'+key].head, free['joint.'+key].head));
    expect(delta).toBeGreaterThan(.001);
    const vertices = skinLayered(mesh,j.skin,j.bones.map(b => ({...loaded[b.id],restHead:b.head})));
    const original = skinLayered(mesh,skin,rig.bones.map(b => ({...peak.bones[b.id],restHead:b.head})));
    expect(feet.every(i => norm(sub(vertices[i],original[i]))<1e-8)).toBe(true);
  }
  const chest = t => j.pose(frames[0],'relax',t)['joint.upperArmR'].head;
  expect(norm(sub(chest(0),chest(.5)))).toBeGreaterThan(.001);
  expect(norm(sub(chest(0),chest(1)))).toBeLessThan(1e-8);
},30000);

import { expect, it } from 'vitest';
import { speciesPlan, SPECIES } from './species.js';
import { sculptBody } from './quadruped-form.js';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered, auditLayered } from '../polygonizer/station-loft.js';
import { bindLayered } from '../polygonizer/station-loft-rig.js';
import { faunaBones, withMotion, packFaunaRig, motionGaits } from './rig.js';
import { armMotion } from './arm-motion.js';
import { finMotion } from './family-motion.js';
import { gaitFrames } from './gait.js';
import { add, sub, mv, norm } from './vec.js';

function build(id,gait=motionGaits(id)[0]) {
  const p = speciesPlan(id), rig = faunaBones(id);
  const joints = structuredClone(p.joints);
  sculptBody(p,SPECIES[id].family,id);
  expect(p.joints).toEqual(joints);
  const recipe = expandPlan(JSON.parse(JSON.stringify(withMotion(p,id,[gait],8))));
  const mesh = compileLayered(recipe), skin = bindLayered(mesh,recipe,rig);
  return {recipe,mesh,skin,rig};
}

it.each(['gecko','frog','kingCobra','greatWhiteShark','walrus','gorilla','tRex','kangaroo','ostrich','emperorPenguin'])('keeps %s solid and skinnable',id=>{
  const {recipe,mesh,skin} = build(id);
  expect(Object.values(auditLayered(mesh)).every(a=>a.pass)).toBe(true);
  const pack = packFaunaRig(mesh,skin,recipe.motion,{palette:recipe.palette});
  expect(Object.values(pack.clips)[0].b.every(Number.isFinite)).toBe(true);
  if (id==='gecko' || id==='frog' || id==='gorilla') {
    const palm = id==='gorilla'?'knuckle':'forePaw';
    for (const side of ['R','L']) {
      const part = mesh.parts[palm+'Digit0'+side];
      expect(part.bind).toBe(palm+side);
    }
  }
});

it.each(['octopus','nautilus','squid','cuttlefish'])('bends %s arms with continuous pivots and normalised weights',id=>{
  const {recipe,mesh,skin,rig} = build(id,'swim');
  expect(recipe.motion.bodyForm).toBe('mantle');
  if(id==='nautilus') expect(recipe.parts.torso.bind).toBe('neck0');
  const arms = armMotion(mesh,skin,rig.bones);
  expect(arms.skin.weights.every(row=>row.every(w=>w>=0) && Math.abs(row.reduce((s,w)=>s+w,0)-1)<1e-6)).toBe(true);
  const [a,b] = arms.bones.slice(rig.bones.length);
  const f = gaitFrames(id,'swim',8)[0], p = arms.pose(f,'swim',.2);
  expect(norm(sub(add(p[a.id].head,mv(p[a.id].m,sub(b.head,a.head))),p[b.id].head))).toBeLessThan(1e-8);
  expect(norm(sub(arms.pose(f,'swim',0)[b.id].head,arms.pose(f,'swim',1)[b.id].head))).toBeLessThan(1e-8);
  expect(p[b.id].m).not.toEqual(p[a.id].m);
  expect(packFaunaRig(mesh,skin,recipe.motion).bones.length).toBe(arms.bones.length);
});

it('rotates the flipper tip with the dolphin shoulder only during swim',()=>{
  const id='bottlenoseDolphin', rig=faunaBones(id), f=gaitFrames(id,'swim',8)[2];
  const fins=finMotion(rig.bones);
  expect(fins.pose(f,'relax',.25)).toBe(f.bones);
  const p=fins.pose(f,'swim',.25);
  expect(p.foreFlipR.m).not.toEqual(f.bones.foreFlipR.m);
  const distance = bones=>norm(sub(bones.foreTipR.head,bones.foreFlipR.head));
  expect(distance(p)).toBeCloseTo(distance(f.bones),7);
});

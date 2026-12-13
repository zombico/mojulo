import { expect, it } from 'vitest';
import { expressionPose } from './expression.js';
import { sculptedPlan } from './sculpt.js';
import { expandPlan } from '../../polygonizer/station-loft-plan.js';
import { compileLayered, auditLayered } from '../../polygonizer/station-loft.js';
import { sculptBody } from '../quadruped-form.js';
import { withMotion, faunaBones, packFaunaRig } from '../rig.js';
import { bindLayered } from '../../polygonizer/station-loft-rig.js';
import { SPECIES } from '../species.js';

it('leaves the original plan alone and rejects unknown expression names', () => {
  const neutral = sculptedPlan('wolf');
  expect(expressionPose()).toBeUndefined();
  for (const word of ['smirk','constructor',{}]) expect(()=>expressionPose(word)).toThrow(/expression/);
  sculptedPlan('wolf',undefined,expressionPose('fear'));
  expect(sculptedPlan('wolf')).toEqual(neutral);
});

it.each(['wolf','houseCat','mouse','rabbit'])('%s stores five distinct expressions without changing topology', id=>{
  const seen = new Set();
  let topology;
  for (const name of [undefined,'curiosity','fear','aggression','contentment','fatigue']) {
    const plan = sculptedPlan(id,undefined,expressionPose(name));
    sculptBody(plan,SPECIES[id].family,id);
    const recipe = expandPlan(JSON.parse(JSON.stringify(withMotion(plan,id,[],8,{behaviors:['alert','sleep']}))));
    const mesh = compileLayered(recipe);
    expect(Object.values(auditLayered(mesh)).every(a=>a.pass)).toBe(true);
    // The loft orients each closed shell by signed volume. A small
    // eyelid can reverse winding while retaining the same connectivity.
    // The audit above also checks winding consistency within each shell.
    const connectivity = mesh.faces.map(([a,b,c])=>a<c ? [a,b,c] : [c,b,a]);
    topology ??= connectivity;
    expect(connectivity).toEqual(topology);
    seen.add(JSON.stringify(mesh.vertices));
    const pack = packFaunaRig(mesh,bindLayered(mesh,recipe,faunaBones(id)),recipe.motion);
    expect(pack.bones.some(b=>b.id==='face.eyeR')).toBe(true);
    for (const clip of Object.values(pack.clips)) expect(clip.b.every(Number.isFinite)).toBe(true);
  }
  expect(seen.size).toBe(6);
},60000);

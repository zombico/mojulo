import { expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { compileLayered } from './station-loft.js';
import { bindLayered, packLayeredRig, validateRig } from './station-loft-rig.js';
import { correctiveRest } from './body-relational-correctives.js';
import { poseLayered } from './hero-gesture.js';
import { hipOffsets } from './hip-support.js';

it('carries both hip targets through the shared rings and into clip keys', () => {
  const hero = heroRecord({ cast:'female', form:'realistic', physique:{from:'athletic',laws:90} });
  const {recipe,dials} = expandLayeredManifest({kind:'layered',hero});
  const mesh = compileLayered(recipe,dials), R = validateRig(recipe.rig);
  const skin = bindLayered(mesh,recipe,R);
  expect(skin.weights.every(row => row.length === 4 && Math.abs(row.reduce((a,b)=>a+b)-1)<1e-8)).toBe(true);
  expect(correctiveRest(mesh,recipe,R.joints)).toBe(mesh.vertices);
  const poses = [{},{crouch:1,hinge:45,sink:.065},{support:'none',hipR:{pitch:50},seatR:60,kneeR:110}];
  const squat = poseLayered(mesh,recipe,poses[1],{R,skin});
  for (const side of ['R','L']) {
    expect(squat.report.legs[side].reach).toBe('ok');
    const target = recipe.correctives.find(t=>t.id==='hipSupport'+side);
    const offsets = hipOffsets(mesh,target);
    expect(Object.keys(offsets).some(id=>id.startsWith('pelvis/bridge'+side))).toBe(true);
    expect(Object.values(offsets).every(p=>p.every(Number.isFinite))).toBe(true);
  }
  const bend = t=>poses[Math.round(t*2)];
  bend.once = true;
  const pack = packLayeredRig(mesh,skin,R,{palette:recipe.palette,clips:{bend},keys:3,correctives:recipe.correctives});
  const {targets} = pack.correctives;
  const values = k=>['R','L'].map(side=>pack.clips.bend.cw[k*targets.length+targets.findIndex(t=>t.id==='hipSupport'+side)]);
  expect(values(0)).toEqual([0,0]);
  expect(values(1).every(x=>x>.9)).toBe(true);
  expect(values(2)).toEqual([1,0]);
},120000);

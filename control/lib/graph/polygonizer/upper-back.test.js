import { expect, it } from 'vitest';
import { basePositions } from './figure-vajra.js';
import { cervicalRig } from './cervical-chain.js';
import { validateRig, rigNodesAt, boneFrames, bindLayered } from './station-loft-rig.js';
import { shapeShoulders, shapeUpperBack } from './upper-body.js';

const joints = Object.fromEntries(Object.entries(basePositions()).map(([key,p]) => [key,{at:[p.x,p.y,p.z]}]));
const bones = [
  { id:'torso', head:'navel', tail:'neckHub', aux:['girdleL','girdleR'] },
  { id:'neck', head:'neckHub', tail:'headBase' },
  { id:'head', head:'headBase', tail:'headTop' },
];
for (const s of ['R','L']) {
  const [x,,z] = joints['shoulder'+s].at;
  joints['girdle'+s] = { at:[x,0,z] };
  joints['clavicle'+s] = { at:[x*.25,0,z] };
  joints['scapulaAcr'+s] = { at:[x*.94,-.015,z+.035] };
  joints['scapulaSup'+s] = { at:[x*.45,-.06,z] };
  joints['scapulaInf'+s] = { at:[x*.5,-.08,z-.15] };
  bones.push({ id:'scapula'+s, head:'scapulaAcr'+s, tail:'scapulaInf'+s, aux:['scapulaAcr'+s,'scapulaSup'+s] });
}
const source = { joints, bones, cervical:true }, R = validateRig({ ...cervicalRig(source), directionalBlades:true }), old = validateRig(cervicalRig(source));
const solve = (pose, rig=R) => rigNodesAt(rig,pose).nodes;
const distance = (a,b) => Math.hypot(...a.map((v,i)=>v-b[i]));

it('glides out on reach and in on pull without moving the arm or opposite blade', () => {
  for (const pitch of [0, 90, -40, 125]) {
    const pose = { shR:{pitch} }, nodes = solve(pose), base = solve(pose,old);
    const travel = nodes.scapulaSupR[0]-base.scapulaSupR[0];
    if (pitch) expect(Math.sign(pitch)*travel).toBeGreaterThan(.001);
    else expect(travel).toBeCloseTo(0,10);
    for (const k of ['shoulderR','elbowR','wristR','scapulaInfL']) expect(nodes[k]).toEqual(base[k]);
    for (const k of ['scapulaInfR','scapulaSupR']) {
      expect(distance(nodes[k],nodes.scapulaAcrR)).toBeCloseTo(distance(R.joints[k],R.joints.scapulaAcrR),7);
    }
  }
});

it('mirrors blade motion and preserves length through a body turn', () => {
  const sh = {pitch:80}, pose = {shL:sh,shR:sh};
  const nodes = solve(pose);
  expect(nodes.scapulaInfR[0]).toBeCloseTo(-nodes.scapulaInfL[0],7);
  for (const f of boneFrames(R,R.joints,solve({...pose,facing:73,shoulders:10}))) {
    if (f.id.startsWith('scapula')) expect(f.lengthError).toBeLessThan(1e-7);
  }
});

it('shares rear motion with the trap while keeping the spine and front on the trunk', () => {
  const z = joints.neckHub.at[2] - .32*(joints.neckHub.at[2]-joints.navel.at[2]);
  const x = joints.shoulderR.at[0]*.36;
  const vertices = [[x,-.08,z],[0,-.08,z],[x,.08,z]];
  const pointIds = ['torso/st0.side','torso/st0.back','torso/st0.front'];
  const mesh = { vertices, pointIds, parts:{torso:{layer:1}}, provenance:pointIds.map(id=>({part:'torso',layer:1,id})) };
  const recipe = {parts:{torso:{layer:1,bind:'torso'}}};
  const s = bindLayered(mesh,recipe,R);
  expect(s.joints[0]).toContain(R.boneIndex.scapulaR);
  expect(s.weights[0].reduce((a,b)=>a+b)).toBeCloseTo(1,9);
  for (const k of [1,2]) expect(s.weights[k][0]).toBe(1);
  expect(bindLayered(mesh,recipe,old).weights[0][0]).toBe(1);
});

it('softens relief with lower definition and leaves the chest intact', () => {
  const [,,z] = joints.neckHub.at, x = joints.shoulderR.at[0]*.49;
  const points = { back:[x,-.09,z-.36*(z-joints.navel.at[2])], front:[x,.09,z] };
  const recipe = {rig:source,parts:{torso:{slots:['back','front'],stations:[{points}]}}};
  const fitted = d => shapeUpperBack(recipe,d).parts.torso.stations[0].points;
  expect(fitted(1).front).toEqual(points.front);
  expect(fitted(1).back[1]).toBeLessThan(fitted(.4).back[1]);
});

it('rounds both arm caps symmetrically without moving the distal arm or neck', () => {
  const [x,,z] = joints.shoulderR.at;
  const arm = sign => ({
    caps:{back:[sign*x,0,z],tip:[sign*x,0,z-.3]},
    stations:Array.from({length:10},(_,i)=>({points:{outer:[sign*x*1.3,0,z-.02*i]}})),
  });
  const neck = {stations:[{points:{rim:[0,-.07,z+.1]}}]};
  const parts = {neck,upperArmL:arm(-1),upperArmR:arm(1)};
  const fit = shapeShoulders({rig:source,parts},1).parts;
  expect(fit.neck).toEqual(neck);
  expect(fit.upperArmR.caps.back[2]).toBeGreaterThan(z);
  expect(fit.upperArmR.caps.tip).toEqual(parts.upperArmR.caps.tip);
  expect(fit.upperArmR.stations[9]).toEqual(parts.upperArmR.stations[9]);
  for (const [i,row] of fit.upperArmL.stations.entries()) {
    const [u,v,w] = row.points.outer;
    expect(fit.upperArmR.stations[i].points.outer).toEqual([-u,v,w]);
  }
});

it('lifts the realistic socket on the clavicle arc without changing elbow or wrist direction', () => {
  const arc = validateRig({...cervicalRig(source), directionalBlades:true, overheadArc:true});
  for (const pitch of [0, 45, 90, 140, 170]) {
    const pose = {shR:{pitch}}, before = solve(pose), after = solve(pose,arc);
    expect(after.shoulderL).toEqual(before.shoulderL);
    if (pitch <= 90) {
      expect(distance(after.shoulderR,before.shoulderR)).toBeLessThan(1e-7);
      continue;
    }
    expect(after.shoulderR[0]).toBeLessThan(before.shoulderR[0]);
    expect(after.shoulderR[2]).toBeGreaterThan(before.shoulderR[2]);
    expect(distance(after.clavicleR,after.shoulderR)).toBeCloseTo(distance(before.clavicleR,before.shoulderR),7);
    for (const key of ['elbowR','wristR','scapulaAcrR','scapulaInfR']) {
      for (let i=0;i<3;i++) {
        expect(after[key][i]-after.shoulderR[i]).toBeCloseTo(before[key][i]-before.shoulderR[i],7);
      }
    }
  }
});

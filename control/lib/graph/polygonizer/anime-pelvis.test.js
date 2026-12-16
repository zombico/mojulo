import { expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest, validateHeroSpec } from '../../mcp/tools/layered.js';
import { bindLayered, boneFrames, validateRig, rigNodesAt, layeredClip } from './station-loft-rig.js';

const base = { cast: 'female', head: 'anime', animeStyle: 'modern-anime', look: 'heroine' };
const squat = { crouch: 1, hinge: 45, support: 'both' };
const pitch = n => Math.atan2(n.pelvisTilt[2]-n.pelvisHub[2],n.pelvisTilt[1]-n.pelvisHub[1])*180/Math.PI;
it('preserves old records and rejects incompatible pelvis options', () => {
  expect(heroRecord({ ...base, animePelvis: false })).toEqual(heroRecord(base));
  for (const change of [{ head: 'landmark' }, { core: 'streamlined' }, { laws: 21 }, { animePelvis: 1 }])
    expect(validateHeroSpec({ ...base, animePelvis: true, ...change }).join()).toMatch(/animePelvis/);
});

for (const cast of ['female','male']) it('turns the '+cast+' pelvic skin about the sockets without changing the solved pose', () => {
  const hero = heroRecord({ ...base, cast, look: cast === 'female' ? 'heroine' : 'lead', animeKnees: true, animePelvis: true });
  const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
  const R = validateRig(recipe.rig), old = { ...R, pelvicRoll:false };
  expect(R.pelvicRoll).toBe(true);
  // Shared squat balance and pelvic skin rotation can be tested independently.
  const deepPose = { crouch:1, sink:.065 };
  const balanced = rigNodesAt(R,deepPose).nodes;
  const straight = rigNodesAt({...R,squatBalance:false},deepPose).nodes;
  for (const side of ['R','L']) {
    const a = balanced['ankle'+side], k = balanced['knee'+side];
    expect(a).toEqual(straight['ankle'+side]);
    expect(Math.atan2(k[1]-a[1],k[2]-a[2])*180/Math.PI).toBeCloseTo(40,1);
  }
  expect(balanced.hipR[1]).toBeLessThan(straight.hipR[1]);
  expect(balanced.neckHub[1]).toBeGreaterThan(balanced.ankleR[1]);
  for (const pose of [{}, { ...squat, support:'L' }, { ...squat, support:'none' }, { crouch:.32, hinge:14 }])
    expect(rigNodesAt(R,pose).nodes.pelvisTilt).toEqual(rigNodesAt(old,pose).nodes.pelvisTilt);
  for (const pose of [squat, { ...squat, facing:15 }, { crouch:.72, hinge:32 }, { ...squat, sink:.065 }]) {
    const { nodes:n, report } = rigNodesAt(R,pose);
    const prior = rigNodesAt(old,pose).nodes;
    const f = boneFrames(R,R.joints,n)[R.boneIndex.pelvis];
    expect(n.pelvisTilt[2]).toBeGreaterThan(prior.pelvisTilt[2]);
    for (const k of ['navel','neckHub','headTop','pelvisHub']) expect(n[k]).toEqual(prior[k]);
    for (const s of ['R','L']) {
      expect(report.legs[s].reach).toBe('ok');
      for (const k of ['hip','knee','ankle','toeBase','toeTip']) expect(n[k+s]).toEqual(prior[k+s]);
      const socket = R.joints['hip'+s];
      const p = f.m.map((row,j) => f.head[j]+row.reduce((sum,k,i) => sum+k*(socket[i]-f.restHead[i]),0));
      expect(Math.hypot(...p.map((v,i) => v-n['hip'+s][i]))).toBeLessThan(1e-5);
    }
  }
  const deep = pitch(rigNodesAt(R,squat).nodes);
  expect(deep).toBeGreaterThan(-16);
  expect(deep).toBeLessThan(-7);
  const free = { ...squat, support:'L', hipR:{ pitch:50 }, kneeR:85 };
  for (const keys of [[squat,free],[free,squat],[{ crouch:1, hinge:45 },free]]) {
    const sample = layeredClip(keys,R,{ loop:false });
    const tilt = t => pitch(rigNodesAt(R,sample(t)).nodes);
    expect(Math.abs(tilt(.499)-tilt(.501))).toBeLessThan(.01);
    expect(tilt(.5)).toBeCloseTo(-45,4);
  }
  const feet = { R: R.joints.toeBaseR.slice(), L: R.joints.toeBaseL.slice() };
  feet.R[2] += .12;
  expect(pitch(rigNodesAt(R,{ ...squat,feet }).nodes)).toBeCloseTo(-45,4);
});

it('gives overlapping waist layers the same weights and leaves limb bindings alone', () => {
  const names = ['pelvis','top_torso','bottomSeat_pelvis','thighR'];
  const parts = Object.fromEntries(names.map((name,i) => [name,{ layer:1, bind:i === 1 ? 'lumbar' : 'pelvis' }]));
  const mesh = {
    vertices:names.map(() => [0,-.1,1.1]), pointIds:names.map(name => name+'/0'),
    provenance:names.map(part => ({ part, layer:1 })), parts,
  };
  const R = { pelvicRoll:true, joints:{ pelvisHub:[0,0,1], navel:[0,0,1.2] }, boneIndex:{ pelvis:0, lumbar:1 } };
  const { weights,joints } = bindLayered(mesh,{ parts },R);
  for (let i=0;i<3;i++) {
    expect(weights[i][joints[i].indexOf(1)]).toBeCloseTo(.5);
    expect(weights[i].reduce((a,b)=>a+b)).toBeCloseTo(1);
  }
  expect(weights[3]).toEqual([1,0,0,0]);
});

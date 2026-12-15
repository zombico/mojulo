import { expect, it } from 'vitest';
import { basePositions } from './figure-vajra.js';
import { cervicalRig, cervicalWeights } from './cervical-chain.js';
import { fitNape } from './facial-planes.js';
import { validateRig, rigNodesAt, boneFrames } from './station-loft-rig.js';

const joints = Object.fromEntries(Object.entries(basePositions()).map(([key, p]) => [key, { at: [p.x,p.y,p.z] }]));
const source = { cervical: true, joints, bones: [
  { id:'torso', head:'navel', tail:'neckHub', aux:['girdleL','girdleR'] },
  { id:'neck', head:'neckHub', tail:'headBase' },
  { id:'head', head:'headBase', tail:'headTop' },
] };
if (!joints.girdleL) delete source.bones[0].aux;
const rig = cervicalRig(source), R = validateRig(rig);
const solve = (pose, r = R) => {
  const { nodes } = rigNodesAt(r, pose);
  const frames = boneFrames(r, r.joints, nodes);
  for (const f of frames) expect(f.lengthError).toBeLessThan(1e-8);
  return { nodes, frame: name => frames[r.boneIndex[name]] };
};

it('adds two spans only on request and keeps a head-only lift independent', () => {
  expect(source.bones).toHaveLength(3);
  expect(rig.bones).toHaveLength(5);
  expect(cervicalRig(rig)).toBe(rig);
  for (const pitch of [0, 20, 35, 45]) {
    const {nodes,frame} = solve({ head: { pitch } });
    expect(nodes.headBase[2]).toBeCloseTo(joints.headBase.at[2], 10);
    for (const name of ['neck','neckMiddle','neckUpper']) expect(frame(name).q[3]).toBeCloseTo(1, 10);
    expect(frame('head').m[1][1]).toBeCloseTo(Math.cos(pitch*Math.PI/180), 9);
  }
});

it('distributes a combined lift and turn without losing the gaze or stretching bones', () => {
  for (const facing of [0, 52]) for (const turn of [-25, 25]) {
    const pose = { neck: { pitch: 29, turn }, head: { pitch: 11, turn }, facing };
    const before = solve(pose, validateRig(source)), after = solve(pose);
    before.frame('head').q.forEach((x,i) => expect(after.frame('head').q[i]).toBeCloseTo(x, 8));
    if (!facing) {
      expect(after.nodes.headBase[1]).toBeGreaterThan(before.nodes.headBase[1]);
      const arcs = ['neck','neckMiddle','neckUpper'].map(k => Math.abs(after.frame(k).q[2]));
      expect(arcs[0]).toBeLessThan(arcs[1]);
      expect(arcs[1]).toBeLessThan(arcs[2]);
    }
  }
});

it('holds the seam and face while broadening the upper nape', () => {
  const z = joints.neckHub.at[2], h = joints.headBase.at[2]-z;
  const points = { rear:[0,-.29*h,z+1.1*h], face:[0,.45*h,z+h], rim:[0,-.32*h,z+.6*h] };
  const mesh = { points, normals:{rear:[0,-1,0]}, boundary:[['rim','rim']] };
  const out = fitNape(mesh,rig);
  expect(out.points.rear[1]).toBeLessThan(points.rear[1]);
  expect(out.points.face).toEqual(points.face);
  expect(out.points.rim).toEqual(points.rim);
  const bind = cervicalWeights(points.rear, [[R.boneIndex.head,1]], R, true);
  expect(bind[R.boneIndex.neckUpper]).toBeGreaterThan(0);
  expect(Object.values(bind).reduce((a,b)=>a+b)).toBeCloseTo(1,10);
});

it('assigns the same posterior blend on either side of the attachment ring', () => {
  const hub = R.joints.neckHub, h = R.joints.headBase[2] - hub[2], b = R.boneIndex;
  const point = [hub[0], hub[1] - 0.4*h, hub[2] + 0.62*h];
  const rim = cervicalWeights(point, [[b.torso,0.6],[b.neck,0.4]], R, true);
  const free = cervicalWeights(point, [[b.head,1]], R, true);
  for (const key of new Set([...Object.keys(rim), ...Object.keys(free)])) {
    expect(rim[key] || 0).toBeCloseTo(free[key] || 0, 10);
  }
  expect(rim[b.torso]).toBeUndefined();
});

it('holds a lifted chin independently of the garment at the same height', () => {
  const hub = R.joints.neckHub, h = R.joints.headBase[2] - hub[2], b = R.boneIndex;
  const point = [hub[0], hub[1] + 0.64*h, hub[2] + 0.68*h];
  const jaw = cervicalWeights(point, [[b.neck,0.4],[b.head,0.6]], R, true);
  const collar = cervicalWeights(point, [[b.neck,0.4],[b.torso,0.6]], R, false);
  expect(jaw[b.head]).toBeCloseTo(1,10);
  expect(collar[b.head]).toBeUndefined();
  expect(collar[b.torso]).toBeCloseTo(0.6,10);
});

it('fades jaw spill behind the ears while keeping the chin articulated', () => {
  const hub = R.joints.neckHub, h = R.joints.headBase[2] - hub[2];
  const b = { ...R.boneIndex, jaw: R.bones.length };
  const bind = y => cervicalWeights([hub[0] + .20*h, hub[1] + y*h, hub[2] + .95*h],
    [[b.jaw, .4], [b.neck, .6]], { ...R, boneIndex: b }, true);
  expect(bind(-.28)[b.jaw]).toBeUndefined();
  expect(bind(-.28)[b.neckUpper]).toBeGreaterThan(0);
  expect(bind(.5)[b.jaw]).toBeCloseTo(.4, 10);
});

it('lets the skull settle under extension without increasing the requested gaze', () => {
  const pose = { neck: { pitch: 40 }, head: { pitch: 15 } };
  const { nodes, frame } = solve(pose);
  const height = R.joints.headBase[2] - R.joints.neckHub[2];
  const rise = (nodes.headBase[2] - nodes.neckHub[2]) / height;
  expect(rise).toBeGreaterThan(0.87);
  expect(rise).toBeLessThan(0.91);
  expect(frame('head').m[1][1]).toBeCloseTo(Math.cos(55*Math.PI/180), 8);
  expect(frame('neckUpper').m[1][1]).toBeLessThan(Math.cos(40*Math.PI/180));
});

it('spreads chin traction down the throat without changing the jaw or the shirt', () => {
  const hub = R.joints.neckHub, h = R.joints.headBase[2] - hub[2];
  const b = { ...R.boneIndex, jaw: R.bones.length };
  const weights = (z, skin) => cervicalWeights([hub[0], hub[1]+.35*h, hub[2]+z*h],
    [[b.jaw,.1],[b.neck,.9]], { ...R, boneIndex: b }, skin);
  const low = weights(.38,true), high = weights(.55,true);
  expect(low[b.head]).toBeGreaterThan(.1);
  expect(high[b.head]).toBeGreaterThan(low[b.head]);
  expect(high[b.jaw]).toBeCloseTo(.1, 10);
  expect(Object.values(high).reduce((a,b)=>a+b)).toBeCloseTo(1,10);
  expect(weights(.55,false)[b.head]).toBeUndefined();
});

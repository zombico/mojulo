import { expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { compileLayered } from './station-loft.js';
import { bindLayered, boneFrames, packLayeredRig, rigNodesAt, validateRig } from './station-loft-rig.js';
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
  const unbalanced = {...R,squatBalance:false};
  const baseline = rigNodesAt(unbalanced,poses[1]).nodes;
  const inclination = (n,side)=>{
    const a = n['ankle'+side], k = n['knee'+side];
    return Math.atan2(k[1]-a[1],k[2]-a[2])*180/Math.PI;
  };
  expect(inclination(baseline,'R')).toBeGreaterThan(55);
  let previous = R.joints.hipR[1];
  for (let i=0; i<=40; i++) {
    const t = i/40;
    const {nodes,report} = rigNodesAt(R,{crouch:t,hinge:45*t,sink:.065*t});
    for (const side of ['R','L']) {
      expect(report.legs[side].reach).toBe('ok');
      expect(inclination(nodes,side)).toBeLessThan(40.05);
      for (const id of ['ankle','toeBase','toeTip']) expect(nodes[id+side]).toEqual(baseline[id+side]);
    }
    expect(previous-nodes.hipR[1]).toBeGreaterThanOrEqual(-.0001);
    expect(previous-nodes.hipR[1]).toBeLessThan(.025);
    previous = nodes.hipR[1];
  }
  expect(inclination(squat.nodes,'R')).toBeGreaterThan(39);
  expect(squat.nodes.hipR[2]).toBe(baseline.hipR[2]);
  for (const override of [{heelR:-12},{feet:{L:R.joints.toeBaseL}},{shift:{y:-.05}},{support:'L'}]) {
    const pose = {...poses[1],...override};
    expect(rigNodesAt(R,pose).nodes).toEqual(rigNodesAt(unbalanced,pose).nodes);
  }
  // A plain squat should bring the neck over the foot without changing
  // the leg solution. The upper spine opens and the head stays near level.
  const plain = {crouch:1,sink:.065};
  const auto = rigNodesAt(R,plain).nodes;
  const upright = rigNodesAt(R,{...plain,hinge:0}).nodes;
  expect(auto.neckHub[1]).toBeGreaterThan(auto.ankleR[1]);
  expect(auto.neckHub[1]).toBeLessThan(auto.toeTipR[1]);
  for (const k of ['hipR','kneeR','ankleR','toeBaseR','pelvisHub']) expect(auto[k]).toEqual(upright[k]);
  const tilt = (n,a,b)=>Math.atan2(n[b][1]-n[a][1],n[b][2]-n[a][2])*180/Math.PI;
  expect(tilt(auto,'pelvisHub','navel')).toBeGreaterThan(tilt(auto,'navel','neckHub'));
  expect(Math.abs(tilt(auto,'headBase','headTop'))).toBeLessThan(8);
  const explicit = rigNodesAt(R,{...plain,hinge:45,bend:0,head:{pitch:0}}).nodes;
  expect(tilt(explicit,'neckHub','headBase')).toBeCloseTo(45,3);
  expect(tilt(squat.nodes,'pelvisHub','navel')).toBeCloseTo(45,3);
  const fixed = {...R,pelvicRoll:false};
  for (const pose of [ {}, poses[2], {support:'L',crouch:.8,hinge:35} ]) {
    expect(rigNodesAt(R,pose).nodes.pelvisTilt).toEqual(rigNodesAt(fixed,pose).nodes.pelvisTilt);
  }
  const dist = (a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]));
  for (const pose of [{crouch:.72,hinge:32},poses[1],{...poses[1],facing:15}]) {
    const prev = rigNodesAt(fixed,pose).nodes, now = rigNodesAt(R,pose).nodes;
    const pelvis = boneFrames(R,R.joints,now)[R.boneIndex.pelvis];
    for (const side of ['R','L']) {
      const socket = R.joints['hip'+side];
      const moved = pelvis.m.map((row,j)=>pelvis.head[j]+row.reduce((sum,k,i)=>sum+k*(socket[i]-pelvis.restHead[i]),0));
      expect(dist(moved,now['hip'+side])).toBeLessThan(1e-5);
    }
    for (const id of ['ankleR','ankleL','kneeR','kneeL','hipR','hipL','navel','neckHub']) {
      expect(now[id]).toEqual(prev[id]);
    }
    expect(now.pelvisTilt[2]).toBeGreaterThan(prev.pelvisTilt[2]);
    expect(dist(now.pelvisHub,now.pelvisTilt)).toBeCloseTo(dist(prev.pelvisHub,prev.pelvisTilt),6);
  }
  // Hip support should not raise a peak above the uncorrected thigh.
  const bare = {...recipe,correctives:recipe.correctives.filter(t=>!t.id.startsWith('hipSupport'))};
  const reference = poseLayered(mesh,bare,poses[1],{R,skin});
  const used = [...new Set(mesh.faces.flat())];
  for (const side of ['R','L']) {
    const hip = R.joints['hip'+side], length = dist(hip,R.joints['knee'+side]);
    const front = used.filter(i=>mesh.pointIds[i].startsWith('thigh'+side+'/') &&
      mesh.pointIds[i].endsWith('.front') && hip[2]-mesh.vertices[i][2]<.46*length);
    expect(front.length).toBeGreaterThan(1);
    const crest = frame=>Math.max(...front.map(i=>frame.mesh.vertices[i][2]));
    const rise = (crest(squat)-crest(reference))/length;
    expect(rise).toBeLessThan(.01);
    expect(rise).toBeGreaterThan(-.08);
  }
  // Guard against pulling the short bridge edges into long strips.
  let peak = 0;
  for (const face of mesh.faces) for (let k=0;k<3;k++) {
    const i = face[k], j = face[(k+1)%3];
    if (![i,j].some(v=>mesh.pointIds[v].startsWith('pelvis/bridge'))) continue;
    const base = dist(mesh.vertices[i],mesh.vertices[j]);
    if (base>.002) peak = Math.max(peak,dist(squat.mesh.vertices[i],squat.mesh.vertices[j])/base);
  }
  expect(peak).toBeGreaterThan(1);
  expect(peak).toBeLessThan(4);
  for (const side of ['R','L']) {
    expect(squat.report.legs[side].reach).toBe('ok');
    const target = recipe.correctives.find(t=>t.id==='hipSupport'+side);
    const offsets = hipOffsets(mesh,target);
    expect(Object.keys(offsets).some(id=>id.startsWith('pelvis/bridge'+side))).toBe(true);
    expect(Object.values(offsets).every(p=>p.every(Number.isFinite))).toBe(true);
  }
  // Check motion as well as driver activation.
  // Follow the same point on the back of the pelvis as the knees close.
  const half = poseLayered(mesh,recipe,{crouch:.32,hinge:14},{R,skin});
  const [radius,,level] = R.joints.hipR;
  const relative = (frame,i)=>frame.mesh.vertices[i].map((x,k)=>x-frame.nodes.pelvisHub[k]);
  for (const sign of [-1,1]) {
    let peak = -1;
    mesh.vertices.forEach(([x,y,z],i)=>{
      if (mesh.provenance[i].part !== 'pelvis' || Math.abs(x/radius-.8*sign)>.2 ||
          Math.abs((z-level)/radius-.3)>.32) return;
      if (peak<0 || y<mesh.vertices[peak][1]) peak=i;
    });
    expect(peak).toBeGreaterThanOrEqual(0);
    const travel = dist(relative(half,peak),relative(squat,peak));
    expect(travel).toBeGreaterThan(.1*radius);
    expect(travel).toBeLessThan(.55*radius);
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

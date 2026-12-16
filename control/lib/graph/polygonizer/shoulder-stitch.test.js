import { expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { compileLayered } from './station-loft.js';
import { bindLayered, validateRig, packLayeredRig } from './station-loft-rig.js';
import { poseLayered } from './hero-gesture.js';
import { len, sub, cross, dot, unit } from './body-relational-vec.js';

it('closes both realistic shoulder sockets and distributes an overhead reach', () => {
  const hero = heroRecord({cast:'female',form:'realistic',physique:{from:'athletic',laws:90}});
  const {recipe,dials} = expandLayeredManifest({kind:'layered',hero});
  const mesh = compileLayered(recipe,dials), R = validateRig(recipe.rig);
  const skin = bindLayered(mesh,recipe,R);
  const links = new Set(mesh.socketLinks.map(([i])=>i));
  for (const i of links) {
    expect(skin.weights[i].reduce((x,y)=>x+y,0)).toBeCloseTo(1,8);
  }
  const count = new Map();
  const edges = tri=>tri.map((a,k)=>[a,tri[(k+1)%3]]);
  for (const tri of mesh.faces) {
    if (!tri.some(v=>links.has(v))) continue;
    for (const [a,b] of edges(tri)) count.set(a+'/'+b,(count.get(a+'/'+b)??0)+1);
  }
  for (const side of ['R','L']) {
    const join = mesh.faces.filter((_,i)=>mesh.faceIds[i].startsWith('torso/shoulder'+side+'.'));
    expect(join.length).toBeGreaterThan(0);
    const seam = join.flatMap(edges);
    expect(seam.every(([a,b])=>count.get(a+'/'+b)===1 && count.get(b+'/'+a)===1)).toBe(true);
    const socket = 'shoulder'+side, elbow = 'elbow'+side;
    const span = len(sub(R.joints[socket],R.joints[elbow]));
    // Replay the three non-lateral directions from the reach study.
    const sign=side==='R'?1:-1;
    const reaches=[[75,-1,8,38],[48,32,-75,91],[172,-33,130,146]].map(([pitch,yaw,roll,bend])=>({
      ['sh'+side]:{pitch,yaw:sign*yaw,roll:sign*roll},['elbow'+side]:bend
    }));
    for (const angle of [0,45,90,135,180]) {
      const rad = angle*Math.PI/180;
      reaches.push({['arm'+side]:{x:sign*Math.sin(rad),y:0,z:-Math.cos(rad)}});
    }
    for (const reach of reaches) {
      const {nodes,mesh:posed} = poseLayered(mesh,recipe,reach,{R,skin});
      const axis = sub(nodes[elbow],nodes[socket]);
      const arm = reach['arm'+side];
      if (arm) expect(axis[2]/span).toBeCloseTo(arm.z,5);
      const extent = seam.map(([a,b])=>len(sub(posed.vertices[a],posed.vertices[b])));
      expect(Math.max(...extent)/span).toBeLessThan(.28);
      expect(Math.min(...extent)).toBeGreaterThan(1e-6);
    }
  }
},120000);

it('carries both fitted armholes with the sockets through a packed reach', () => {
  const hero = heroRecord({
    cast:'male', form:'realistic', physique:{from:'skinny',laws:90},
    outfit:{type:'outfit',style:'bikeShorts',laws:20,language:{top:{sleeve:'none',fit:'fitted'},construction:'tailored'}},
  });
  const {recipe,dials} = expandLayeredManifest({kind:'layered',hero});
  const mesh = compileLayered(recipe,dials), R = validateRig(recipe.rig);
  const skin = bindLayered(mesh,recipe,R);
  expect(mesh.armholePins.length).toBeGreaterThan(0);
  expect(mesh.faces.length).toBe(mesh.groups.length);
  expect(mesh.faces.length).toBe(mesh.faceIds.length);
  const reach = t => ({shR:{pitch:140*t},shL:{pitch:140*t}});
  reach.once = true;
  const raised = poseLayered(mesh,recipe,reach(1),{R,skin}).mesh;
  const sides = new Set();
  for (const [v,source] of mesh.armholePins) {
    expect(skin.joints[v]).toEqual(skin.joints[source]);
    expect(skin.weights[v]).toEqual(skin.weights[source]);
    if (!mesh.pointIds[v].endsWith('_turn')) continue;
    sides.add(Math.sign(mesh.vertices[v][0]));
    expect(len(sub(raised.vertices[v],raised.vertices[source]))).toBeLessThan(.025);
  }
  expect(sides.size).toBe(2);
  // The lower armhole can rise with the blade but should not swing
  // outward like the arm. Measure only the visible panel vertices.
  const span = Math.abs(R.joints.shoulderR[0]);
  const panel = [...new Set(mesh.faces.flat())].filter(i => mesh.provenance[i].part === 'top_body');
  const flare = Math.max(...panel.map(i => Math.abs(raised.vertices[i][0])-Math.abs(mesh.vertices[i][0])));
  expect(flare).toBeLessThan(.14*span);
  // Count abrupt turns at the raised deltoid, including its transition
  // to the upper arm. Keep left and right independently constrained.
  for (const side of ['L','R']) {
    // The upper shaft should follow the humerus even when the shoulder
    // fold travels at half speed. Sample the inner shaft below the armhole.
    const origin=R.joints['shoulder'+side], axis=sub(R.joints['elbow'+side],origin);
    const arm=R.boneIndex['upperArm'+side];
    let sum=0, samples=0;
    mesh.vertices.forEach((p,i)=>{
      if (mesh.provenance[i].part!=='upperArm'+side) return;
      const t=dot(sub(p,origin),axis)/dot(axis,axis);
      if (t<.24 || t>.36 || Math.abs(p[0])>Math.abs(origin[0])) return;
      sum+=skin.weights[i][skin.joints[i].indexOf(arm)]??0;
      samples++;
    });
    expect(samples).toBeGreaterThan(0);
    expect(sum/samples).toBeGreaterThan(.90);
    const normals = new Map();
    let sharp = 0, count = 0;
    for (const face of mesh.faces) {
      if (!face.some(i => mesh.provenance[i].part === 'upperArm'+side)) continue;
      const [a,b,c] = face.map(i => raised.vertices[i]);
      const normal = unit(cross(sub(b,a),sub(c,a)));
      face.forEach((i,k) => {
        const j = face[(k+1)%3];
        if (Math.min(mesh.vertices[i][2],mesh.vertices[j][2]) < R.joints['shoulder'+side][2]-span) return;
        const other = normals.get(j+'/'+i);
        normals.set(i+'/'+j,normal);
        if (!other) return;
        count++;
        if (dot(other,normal) < Math.cos(70*Math.PI/180)) sharp++;
      });
    }
    expect(count).toBeGreaterThan(100);
    expect(sharp/count).toBeLessThan(.01);
  }
  const pack = packLayeredRig(mesh,skin,R,{palette:recipe.palette,clips:{reach},keys:3,correctives:recipe.correctives});
  expect(pack.clips.reach.cw.length).toBe(3*pack.correctives.targets.length);
},240000);

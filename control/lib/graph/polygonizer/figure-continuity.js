import { fitShoulders } from './shoulder-stitch.js';
import { fitHinges } from './hinge-support.js';
import { fitHipSupport } from './hip-support.js';
// Law 90. Fit the cut surfaces before constructing clothing. Distances
// derive from this figure's skeleton and the actual hand and leg rings.
import { r6, sub, dot, unit, add, scl } from './body-relational-vec.js';
import { bridge } from './hip-stitch.js';

const ease = x => { const t = Math.min(1, Math.max(0,x)); return t*t*(3-2*t); };
const points = row => Object.values(row.points);
const center = row => scl(points(row).reduce(add,[0,0,0]), 1/points(row).length);
const mapRow = (row, fn) => ({ ...row, points: Object.fromEntries(
  Object.entries(row.points).map(([key,p]) => [key,fn(p).map(r6)])) });

// Replace the short dip between two neighbouring convex shells with a
// smooth outer contour. Leave the medial leg and the seat depth alone.
function fitHip(parts, joints) {
  if (!parts.pelvis?.sharedHip) return;
  const hip = joints.hipR.at[2], length = hip - joints.kneeR.at[2];
  const lo = hip - .44*length, hi = hip + .19*length;
  const width = row => Math.max(...points(row).map(p => Math.abs(p[0])));
  function anchor(part, z) {
    const rows = part.stations.map(row => ({ z:center(row)[2], w:width(row) }));
    return rows.reduce((a,b) => Math.abs(a.z-z) < Math.abs(b.z-z) ? a : b);
  }
  const a = anchor(parts.thighR,lo), b = anchor(parts.pelvis,hi);
  for (const key of ['pelvis','thighR','thighL']) {
    const part = parts[key];
    const stations = part.stations.map(row => {
      const z = center(row)[2], w = width(row);
      if (z <= a.z || z >= b.z || !w) return row;
      const t = (z-a.z)/(b.z-a.z);
      const delta = .69*(a.w+(b.w-a.w)*ease(t)-w)*ease(t/.34)*ease((1-t)/.24);
      return mapRow(row, ([x,y,h]) => [x+Math.sign(x)*delta*ease((Math.abs(x)/w-.51)/.48),y,h]);
    });
    parts[key] = { ...part, stations };
  }
}

function fitWrist(parts, joints, side) {
  const arm = 'foreArm'+side, palm = 'hand'+side;
  const fore = parts[arm], hand = parts[palm];
  if (!fore?.stations?.length || !hand?.stations?.length) return;
  const wrist = joints['wrist'+side].at;
  const axis = unit(sub(wrist,joints['elbow'+side].at));
  const across = unit([ -axis[2],0,axis[0] ]);
  const root = hand.stations[0], origin = center(root);
  const radius = (row,c,d) => Math.max(...points(row).map(p => Math.abs(dot(sub(p,c),d))));
  const depth = radius(root,origin,across), breadth = radius(root,origin,[0,1,0]);
  const stations = fore.stations.map(row => {
    const c = center(row), distance = dot(sub(wrist,c),axis);
    const t = ease(1-distance/(3.4*breadth));
    if (!t) return row;
    const dx = t*(1.06*depth/radius(row,c,across)-1);
    const dy = t*(breadth/radius(row,c,[0,1,0])-1);
    const shift = Math.min(0,distance-.22*breadth);
    return mapRow(row,p => {
      const v = sub(p,c);
      return add(add(p,scl(axis,shift)),add(scl(across,dx*dot(v,across)),[0,dy*v[1],0]));
    });
  });
  const move = sub(add(wrist,scl(axis,.22*breadth)),origin);
  parts[arm] = { ...fore, stations, sharedWrist:true };
  parts[palm] = { ...hand, stations:[mapRow(root,p => add(p,move)),...hand.stations.slice(1)] };
}

export function fitFigureContinuity(recipe) {
  const parts = { ...recipe.parts };
  fitHip(parts,recipe.rig.joints);
  for (const side of ['R','L']) fitWrist(parts,recipe.rig.joints,side);
  return fitShoulders(fitHinges(fitHipSupport({ ...recipe, parts })));
}

// The authored palm runs counter to the forearm. Start at the closest
// palmar landmark and traverse it backwards to meet the forearm winding.
export function stitchWrists(mesh,parts) {
  const index = new Map(mesh.pointIds.map((id,i)=>[id,i]));
  const remove = new Set(), strips = [];
  for (const side of ['R','L']) {
    const arm = 'foreArm'+side, hand = 'hand'+side;
    if (!parts[arm]?.sharedWrist || !parts[hand]) continue;
    const loop = (key,row) => parts[key].slots.map(slot => index.get(key+'/'+row.id+'.'+slot));
    const top = loop(arm,parts[arm].stations.at(-1)), bottom = loop(hand,parts[hand].stations[0]).reverse();
    const distance = id => Math.hypot(...sub(mesh.vertices[id],mesh.vertices[top[0]]));
    const start = bottom.indexOf(bottom.reduce((a,b)=>distance(a)<distance(b)?a:b));
    remove.add(index.get(arm+'/tip'));
    remove.add(index.get(hand+'/back'));
    strips.push({ arm, tris:bridge(mesh.vertices,top,bottom.slice(start).concat(bottom.slice(0,start))) });
  }
  const faces = [], faceIds = [], groups = [];
  mesh.faces.forEach((f,i)=>{
    if (f.some(id=>remove.has(id))) return;
    faces.push(f); faceIds.push(mesh.faceIds[i]); groups.push(mesh.groups[i]);
  });
  for (const {arm,tris} of strips) tris.forEach((tri,i)=>{
    faces.push(tri); faceIds.push(arm+'/wrist.'+i); groups.push(parts[arm].group ?? 'Skin');
  });
  return { ...mesh, faces, faceIds, groups };
}

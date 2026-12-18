import { add, sub, scl, dot, unit } from './body-relational-vec.js';

const smooth = t => { const u = Math.max(0, Math.min(1, t)); return u*u*(3-2*u); };
const lerp = (a,b,t) => add(a,scl(sub(b,a),t));

// Fit once at compilation. Clearance is in metres, the cut in shoulder spans.
// Leave the source loft IDs in place for dials and carried correctives.
export function fitTank(mesh, recipe) {
  const {rig,parts} = recipe;
  const {start,end,mid,half} = parts.torso.sockets.R;
  // The torso and top share a grid above the extra rows at the hem.
  const offset = parts.top_body.stations.length - parts.torso.stations.length;
  const row = new Map(parts.top_body.stations.map((s,i) => [s.id, parts.torso.stations[i-offset]?.id]));
  const index = new Map(mesh.pointIds.map((s,i)=>[s,i]));
  const {vertices: P, provenance: prov} = mesh;
  const [span,,z] = rig.joints.shoulderR.at, base = z-.46*span;
  const hip = rig.joints.hipR.at[2], hem = hip+.88*span;
  const near = new Map(), pins = [];
  for (const indices of mesh.faces) {
    if (prov[indices[0]].part === 'top_body') {
      for (const i of indices) {
        if (!near.has(i)) near.set(i,new Set());
        for (const j of indices) if (j !== i) near.get(i).add(j);
      }
    }
  }
  const slots = new Map(parts.top_body.slots.map((s,i)=>[s,Math.min(i,parts.top_body.slots.length-i)]));
  const levels = new Map(parts.torso.stations.map((s,i)=>[s.id,i]));
  let goal = new Map();
  const floor = new Map();
  for (const i of near.keys()) {
    const source = index.get('torso/'+row.get(prov[i].station)+'.'+prov[i].slot);
    const p = P[source] ?? P[i];
    const t = smooth((p[2]-base)/(.5*span));
    const dir = unit([p[0]*(1-.51*t),p[1],Math.max(0,p[2]-base)*.8]);
    const q = source == null ? p : add(p,scl(dir,.009-.005*t));
    floor.set(i,{q,dir,t,source});
    goal.set(i,q);

  }
  // Relax over the loft without pulling through the body.
  for (let k=0;k<22;k++) {
    const next = new Map();
    for (const [i,adj] of near) {
      const {q,dir,t} = floor.get(i);
      let sum = [0,0,0];
      for (const j of adj) sum = add(sum,goal.get(j));
      const p = lerp(goal.get(i),scl(sum,1/adj.size),.52);
      const v = sub(p,scl(dir,Math.min(0,dot(sub(p,q),dir))));
      v[2] += (q[2]-v[2])*.3*(1-t);
      next.set(i,v);
    }
    goal = next;
  }
  // A shallow envelope bridges the front between prominences.
  const edge = new Map();
  for (const [i,[x,y,h]] of goal) {
    const front = smooth(y/(.47*span))*smooth((z-.11*span-h)/(.3*span));
    let limit = y;
    if (front) for (const [bx,by,bh] of goal.values()) {
      if (by>limit) limit = Math.max(limit,by-((bx-x)**2+(bh-h)**2)/(.82*span));
    }
    const tuck = smooth((hip+1.055*span-h)/(.185*span));
    const p = P[i] = [x*(1-.16*tuck),(y+.95*front*(limit-y))*(1-(y < 0 ? .065 : .235)*tuck),h];
    const {q,source} = floor.get(i);
    const level = levels.get(row.get(prov[i].station)) ?? -10;
    const slot = slots.get(prov[i].slot);
    const side = smooth((half+2-Math.abs(slot-mid))/3);
    if (source != null) {
      // Spread the load just below the socket as the shoulder rises.
      const blend = .8*side*smooth((level-start+10)/5)*smooth((start+2-level)/5);
      const adj = blend ? [...near.get(i)].map(j=>floor.get(j).source).filter(j=>j!=null) : [];
      pins.push([i,[source,...adj],[adj.length?1-blend:1,...adj.map(()=>blend/adj.length)]]);
    }
    const follow = Math.max(smooth((level-start+4)/7),side*smooth((level-start+10)/4));
    for (let k=0;k<3;k++) p[k] += follow*(q[k]-p[k]);
    const u = Math.abs(p[0])/span, v = (p[2]-z)/span;
    const depth = .51+.46*smooth((p[1]/span+.33)/.66);
    const neck = Math.hypot(u/.455,Math.max(0,.64-v)/depth)-1;
    // Use the stitched socket's grid, including clearance for the rotating deltoid.
    const across = Math.abs(slot-mid)/(half+1.65);
    const along = Math.abs(level-(start+end)/2)/((end-start)/2+4.5);
    const arm = Math.cbrt(across**3 + along**3)-1;
    edge.set(i,Math.min(Math.min(neck,arm)*span*.48,h-hem));
  }
  return cutTank(mesh,edge,pins);
}

// Clip triangles once, sharing each new rim point across adjacent faces.
export function cutTank(mesh,edge,pins,hemOnly=false) {
  const {vertices,provenance,pointIds} = mesh;
  const faces = [], groups = [], faceIds = [], crossings = new Map();
  function rim(a,b) {
    if (a>b) return rim(b,a);
    const key = a+':'+b;
    if (crossings.has(key)) return crossings.get(key);
    const t = edge.get(a)/(edge.get(a)-edge.get(b));
    if (t<1e-6) return a;
    if (t>1-1e-6) return b;
    const i = vertices.length, id = (hemOnly ? 'top_body/sportHem.' : 'top_body/scoop.')+crossings.size;
    crossings.set(key,i);
    vertices.push(lerp(vertices[a],vertices[b],t));
    pointIds.push(id);
    provenance.push({...provenance[t<.5?a:b],id,anchor:id,mix:[a,b],fraction:t});
    pins.push([i,[a,b],[1-t,t]]);
    return i;
  }
  mesh.faces.forEach((f,k)=>{
    if (!edge.has(f[0]) || (hemOnly && f.every(i=>(edge.get(i) ?? 1)>=0))) {
      faces.push(f);
      groups.push(mesh.groups[k]);
      faceIds.push(mesh.faceIds[k]);
      return;
    }
    if (f.some(i=>provenance[i].station == null)) return;
    const poly = [];
    for (let j=0;j<3;j++) {
      const a=f[j], b=f[(j+1)%3], inside=edge.get(a)>=0;
      if (inside) poly.push(a);
      if (inside !== (edge.get(b)>=0)) poly.push(rim(a,b));
    }
    for (let j=2;j<poly.length;j++) {
      const tri = [poly[0],poly[j-1],poly[j]];
      if (new Set(tri).size<3) continue;
      faces.push(tri);
      groups.push(mesh.groups[k]);
      faceIds.push(mesh.faceIds[k]+(j===2?'':'.cut'));
    }
  });
  return {...mesh,faces,groups,faceIds,tankPins:pins};
}

// Rest-space coordinates in metres for a repeating print. Keep the centre
// grain vertical. Turn the panels around the flanks and over the shoulder
// with mirrored repeats at the side and shoulder seams.
export function tankPrintUV([x,y,z],rig) {
  const [span,,shoulder] = rig.joints.shoulderR.at;
  const flank = Math.max(0,Math.abs(x)-1.05*Math.abs(y));
  const strap = Math.max(0,z-shoulder+.19*span-Math.abs(y));
  return [
    x + Math.sign(x)*.55*flank*flank/span,
    z - rig.joints.hipR.at[2] + .6*strap*strap/span,
  ];
}

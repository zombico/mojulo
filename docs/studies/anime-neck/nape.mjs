import assert from 'node:assert/strict';

const sub = (a,b) => a.map((x,k)=>x-b[k]);
const mix = (a,b,t) => a.map((x,k)=>x+t*(b[k]-x));
const unit = a => a.map(x=>x/Math.hypot(...a));
const cross = ([x,y,z],[u,v,w]) => [y*w-z*v,z*u-x*w,x*v-y*u];

// This study holds the torso stationary. Use the joined neutral collar as
// the root and transport the skull rigidly, keeping the rig's aim.
export function shapeNape(pointIds,rest,posed) {
  const index = new Map(pointIds.map((id,i)=>[id,i]));
  const p = posed.vertices, r = rest.vertices;
  const center = (v,row) => mix(...['sideL','sideR'].map(s=>v[index.get('neck/st'+row+'.'+s)]),.5);
  const delta = sub(center(r,2),center(p,2)).map((x,k)=>x*[.43,.49,.28][k]);
  const vertices = p.slice(), shading = posed.shading.slice();
  const active = new Set();
  for (const [i,id] of pointIds.entries()) {
    if (id.startsWith('torso/')) {
      vertices[i] = r[i];
      if (id.split('~').every(s=>s.startsWith('torso/st4.'))) active.add(i);
    } else if (id.startsWith('neck/')) {
      const rows = [...id.matchAll(/neck\/st(\d)/g)].map(m=>+m[1]);
      const t = rows.length ? rows.reduce((a,b)=>a+b)/rows.length : 4;
      if (t<=1) vertices[i] = r[i];
      else {
        const j = Math.round(2*(t-1));
        const c = mix(center(p,Math.floor(t)),center(p,Math.ceil(t)),t%1);
        const radial = sub(p[i],c);
        const rear = Math.max(0,-radial[1]/Math.hypot(...radial));
        const flare = [0,0,.01,.048,.08,.04,0][j] + rear*[0,0,.025,.17,.22,.09,0][j];
        const target = p[i].map((x,k)=>x+delta[k]+flare*radial[k]);
        vertices[i] = mix(r[i],target,[0,.47,.87,1,1,1,1][j]);
      }
      if (t>=1) active.add(i);
    } else if (/^(face|cranium|earL|earR)\//.test(id)) {
      vertices[i] = p[i].map((x,k)=>x+delta[k]);
    }
  }
  const sums = new Map();
  // Ease the row transitions along the neck while keeping the two end rings fixed.
  const links = new Map();
  for (const tri of posed.faces) {
    if (!tri.every(i=>pointIds[i].startsWith('neck/'))) continue;
    for (const i of tri) {
      if (!pointIds[i].includes('st2.') && !pointIds[i].includes('st3.')) continue;
      if (!links.has(i)) links.set(i,new Set());
      for (const j of tri) if (i!==j) links.get(i).add(j);
    }
  }
  for (let pass=0;pass<3;pass++) {
    const source = vertices.slice();
    for (const [i,adj] of links) {
      const avg = [0,0,0];
      for (const j of adj) for (let k=0;k<3;k++) avg[k]+=source[j][k]/adj.size;
      vertices[i] = mix(source[i],avg,.52);
    }
  }
  posed.faces.forEach((tri,i)=>{
    if (!tri.some(v=>active.has(v))) return;
    const [a,b,c] = tri.map(v=>vertices[v]);
    const n = unit(cross(sub(b,a),sub(c,a)));
    assert(n.every(Number.isFinite),'Collapsed triangle');
    shading[i] = [...shading[i]];
    for (const v of tri) if (active.has(v)) {
      const sum = sums.get(v) || [0,0,0];
      sums.set(v,sum.map((x,k)=>x+n[k]));
    }
  });
  posed.faces.forEach((tri,i)=>tri.forEach((v,k)=>{
    if (!active.has(v)) return;
    shading[i][k] = unit(sums.get(v));
    assert(shading[i][k].every(Number.isFinite));
  }));
  return {...posed,vertices,shading};
}

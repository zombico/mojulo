// Study only. Join the two posed surfaces in the draw mesh, leaving
// the source recipe, skeleton, exported topology and vertex IDs alone.
import assert from 'node:assert/strict';

const mix = (a,b,t) => a.map((v,i) => v + t*(b[i]-v));
const unit = v => v.map(x => x / Math.hypot(...v));
const sub = (a,b) => a.map((x,i) => x-b[i]);
function normal([a,b,c]) {
  const [x,y,z] = sub(b,a), [u,v,w] = sub(c,a);
  return unit([y*w-z*v,z*u-x*w,x*v-y*u]);
}

export function joinNeck(mesh, normals) {
  const index = new Map(mesh.pointIds.map((id,i) => [id,i]));
  const slots = mesh.parts.neck.slots;
  // One midpoint per edge on these once-refined round bodies.
  function ring(prefix) {
    return slots.flatMap((slot,i) => {
      const a = prefix + slot, b = prefix + slots[(i+1)%slots.length];
      const mid = index.get(a+'~'+b) ?? index.get(b+'~'+a);
      assert(index.has(a) && mid !== undefined, 'Expected a refined neck boundary');
      return [index.get(a),mid];
    });
  }
  const lo = ring('torso/st4.'), hi = ring('neck/st1.');
  const below = ring('torso/st3_st4_50.'), above = ring('neck/st2.');
  const vertices = mesh.vertices.slice();
  const faces = [], groups = [], shading = [];
  const rim = new Set([...lo,...hi]);
  // Ease two narrow, independently moving rims toward the next rows.
  lo.forEach((a,i) => {
    const b = hi[i], centre = mix(vertices[a],vertices[b],.5);
    vertices[a] = mix(centre,vertices[below[i]],.06);
    vertices[b] = mix(centre,vertices[above[i]],.13);
  });
  mesh.faces.forEach((tri,i) => {
    if (/^(torso\/tip\.|neck\/(back\.|st0-st1\.))/.test(mesh.faceIds[i])) return;
    faces.push(tri);
    groups.push(mesh.groups[i]);
    shading.push([...normals[i]]);
  });
  const start = faces.length;
  lo.forEach((a,i) => {
    const j = (i+1)%lo.length;
    faces.push([hi[j],lo[j],a],[hi[i],hi[j],a]);
    groups.push('Skin','Skin');
    shading.push([],[]);
  });
  // Both sides of the join must share the same lighting, even though
  // the original head shader treats the neck as a separate cylinder.
  const sums = new Map(), edges = new Map();
  function edge(a,b) {
    const key = Math.min(a,b)+':'+Math.max(a,b);
    const uses = edges.get(key) ?? [];
    uses.push(a < b ? 1 : -1);
    edges.set(key,uses);
  }
  faces.forEach((tri,i) => {
    if (!tri.some(v => rim.has(v))) return;
    const n = normal(tri.map(v => vertices[v]));
    assert(n.every(Number.isFinite), 'Degenerate neck face');
    tri.forEach((v,k) => {
      if (!rim.has(v)) return;
      const next = tri[(k+1)%3];
      if (rim.has(next)) edge(v,next);
      const sum = sums.get(v) ?? [0,0,0];
      sums.set(v,sum.map((x,d) => x+n[d]));
    });
  });
  for (const uses of edges.values()) assert(uses.length===2 && uses[0]!==uses[1], 'Open or reversed join');
  assert.equal(edges.size,4*lo.length);
  faces.forEach((tri,i) => tri.forEach((v,k) => {
    if (rim.has(v)) shading[i][k] = unit(sums.get(v));
    if (i>=start) assert(shading[i][k].every(Number.isFinite));
  }));
  return {vertices,faces,groups,shading};
}

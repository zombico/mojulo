// The pelvis has one lower loop and each femur has its own upper loop.
// Split the pelvic loop at the sagittal plane and close each half with
// the SAME perineal vertices, traversed in opposite directions.
const distance2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

// Triangulate two unequal loops in winding order. A shortest path across
// the grid of index pairs minimises the sum of squared cross-ring edges.
export function bridge(vertices, top, bottom) {
  const n = top.length, m = bottom.length;
  const a = i => top[i % n], b = j => bottom[j % m];
  const cost = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const advance = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (!i && !j) continue;
    const up = i ? cost[i - 1][j] : Infinity;
    const left = j ? cost[i][j - 1] : Infinity;
    advance[i][j] = up < left;
    cost[i][j] = Math.min(up, left) + distance2(vertices[a(i)], vertices[b(j)]);
  }
  const faces = [];
  let i = n, j = m;
  while (i || j) {
    if (advance[i][j]) {
      faces.push([a(i - 1), a(i), b(j)]);
      i--;
    } else {
      faces.push([a(i), b(j), b(j - 1)]);
      j--;
    }
  }
  return faces;
}

// Work on the compiled surface. Keep the original station address table
// intact for pinned details and rig bindings, including hidden cap points.
export function stitchHips(mesh, parts) {
  const { pelvis, thighR, thighL } = parts;
  const { vertices, pointIds } = mesh;
  const index = new Map(pointIds.map((id, i) => [id, i]));
  const at = (name, row, slot) => index.get(name + '/' + parts[name].stations[row].id + '.' + slot);
  const z = (name, row) => vertices[at(name, row, 'front')][2];
  // Pick the cuts from the crotch landmark, beyond the tucked ends of
  // the two shells. The middle of the inner leg turns up toward the seat.
  const crotch = vertices[index.get('pelvis/back')][2];
  const width = Math.abs(vertices[at('thighR', 0, 'front')][0]);
  const waist = pelvis.stations.findIndex((_, i) => z('pelvis', i) > crotch + 0.31 * width);
  const leg = thighR.stations.findIndex((_, i) => z('thighR', i) < crotch + 0.19 * width);
  if (waist < 2 || leg < 1 || thighL.slots.length !== thighR.slots.length) {
    throw new Error('hip stitch: missing pelvic or thigh boundary');
  }
  const remove = new Set();
  for (const [name, count] of [['pelvis', waist], ['thighR', leg], ['thighL', leg]]) {
    remove.add(index.get(name + '/back'));
    for (let i = 0; i < count; i++) for (const slot of parts[name].slots) remove.add(at(name, i, slot));
  }
  const faces = [], faceIds = [], groups = [];
  mesh.faces.forEach((face, i) => {
    if (face.some(v => remove.has(v))) return;
    faces.push(face);
    faceIds.push(mesh.faceIds[i]);
    groups.push(mesh.groups[i]);
  });
  const outer = pelvis.slots.slice(0, pelvis.slots.length / 2 + 1).map(s => at('pelvis', waist, s));
  const inner = [];
  for (let i = waist - 2; i >= 1; i -= 2) inner.push(i);
  const rim = outer.concat(inner.map(i => at('pelvis', i, 'back')), index.get('pelvis/back'),
    inner.reverse().map(i => at('pelvis', i, 'front')));
  const ring = thighR.slots.map(s => at('thighR', leg, s));
  const start = outer.reduce((best, v, i) => distance2(vertices[v], vertices[ring[0]]) <
    distance2(vertices[outer[best]], vertices[ring[0]]) ? i : best, 0);
  const right = bridge(vertices, rim.slice(start).concat(rim.slice(0, start)), ring);
  const mirror = i => index.get(pointIds[i].replace(/^thighR\//, 'thighL/')
    .replace(/[RL]$/, side => side === 'R' ? 'L' : 'R'));
  // The loft infers winding from its first band. A tucked cap can turn
  // that band inward. Orient each retained shell against its new rim.
  for (const [name, loop, forward] of [
    ['pelvis', outer, false], ['thighR', ring, true], ['thighL', ring.map(mirror), false],
  ]) {
    const edge = faces.find(f => f.includes(loop[0]) && f.includes(loop[1]));
    if (!edge) throw new Error('hip stitch: missing edge on ' + name);
    if ((edge[(edge.indexOf(loop[0]) + 1) % 3] === loop[1]) !== forward) {
      faces.forEach((f, i) => {
        if (mesh.provenance[f[0]].part === name) faces[i] = [...f].reverse();
      });
    }
  }
  // Split only the cross-ring edges. Adjacent triangles share the
  // inserted points, including the diagonal through each new strip.
  // The rig resolves each mix once, in insertion order.
  const points = [...vertices], ids = [...pointIds], provenance = [...mesh.provenance];
  for (const side of ['R', 'L']) {
    const mids = new Map();
    const mid = (a, b) => {
      const key = Math.min(a, b) + '/' + Math.max(a, b);
      if (!mids.has(key)) {
        const id = 'pelvis/bridge' + side + '_' + mids.size;
        mids.set(key, points.length);
        points.push(points[a].map((v, k) => (v + points[b][k]) / 2));
        ids.push(id);
        provenance.push({ id, part: 'pelvis', layer: 1, anchor: id, mix: [a, b] });
      }
      return mids.get(key);
    };
    const emit = (a, b, c) => {
      faces.push([a, b, c]);
      faceIds.push('pelvis/hip' + side + '.' + faces.length);
      groups.push(pelvis.group ?? 'Skin');
    };
    for (const triangle of right) {
      const tri = side === 'R' ? triangle : triangle.map(mirror).reverse();
      // Rotate so a-b is the edge already on a boundary.
      const t = tri.findIndex((v, i) => mesh.provenance[v].part === mesh.provenance[tri[(i + 1) % 3]].part);
      const a = tri[t], b = tri[(t + 1) % 3], c = tri[(t + 2) % 3];
      const u = mid(a, c), v = mid(b, c);
      const left = [a, mid(a, u), u, mid(u, c), c], rightEdge = [b, mid(b, v), v, mid(v, c), c];
      for (let j = 0; j < 4; j++) {
        emit(left[j], rightEdge[j], left[j + 1]);
        if (j < 3) emit(rightEdge[j], rightEdge[j + 1], left[j + 1]);
      }
    }
  }
  return { ...mesh, vertices: points, pointIds: ids, provenance, faces, faceIds, groups, hipRings: { R: ring, L: ring.map(mirror) } };
}

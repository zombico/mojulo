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
  // The widened clothing envelope may already cross the threshold on
  // a cap row. Search only rows that can carry the shared bridge.
  const waist = pelvis.stations.findIndex((_, i) => i >= 2 && z('pelvis', i) > crotch + 0.31 * width);
  const leg = thighR.stations.findIndex((_, i) => i >= 1 && z('thighR', i) < crotch + 0.19 * width);
  if (waist < 2 || leg < 1 || thighL.slots.length !== thighR.slots.length) {
    throw new Error('hip stitch: missing pelvic or thigh boundary, waist='+waist+', leg='+leg);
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
  const stitched = { ...mesh, vertices: points, pointIds: ids, provenance, faces, faceIds, groups, hipRings: { R: ring, L: ring.map(mirror) } };
  if (parts.skinBottom_pelvis?.joinedShorts) joinFittedPanels(stitched, parts, index, waist, leg, vertices.length);
  return stitched;
}

// Use the same triangles as the hip bridge. Matching the three boundary
// loops removes both overlapping caps without moving the waistband or hem.
function joinFittedPanels(mesh, parts, index, waist, leg, start) {
  const { vertices, pointIds, provenance } = mesh;
  const cuts = [['pelvis', waist], ['thighR', leg], ['thighL', leg]];
  const seat = 'skinBottom_pelvis', cloth = new Map(), remove = new Set();
  for (const [name, cut] of cuts) {
    const key = 'skinBottom_' + name, panel = parts[key];
    const row = parts[name].stations[cut].id;
    const end = panel?.stations.findIndex(st => st.id === row);
    if (!(end > 0) || panel.slots.length !== parts[name].slots.length) return;
    for (const slot of parts[name].slots) {
      const suffix = '/' + row + '.' + slot;
      const to = index.get(key + suffix);
      if (to === undefined) return;
      cloth.set(index.get(name + suffix), to);
    }
    remove.add(index.get(key + '/back'));
    for (const st of panel.stations.slice(0, end)) {
      for (const slot of panel.slots) remove.add(index.get(key + '/' + st.id + '.' + slot));
    }
  }
  const add = (v, point) => {
    const id = seat + '/join_' + pointIds[v].slice('pelvis/'.length).replace('.', '_');
    cloth.set(v, vertices.length);
    vertices.push(point);
    pointIds.push(id);
    provenance.push({ part: seat, id, layer: 1, anchor: id });
    return vertices.length - 1;
  };
  const at = v => {
    if (cloth.has(v)) return cloth.get(v);
    // Central fold. Continue down to the underside from the last cloth row.
    const p = vertices[v], slot = pointIds[v].split('.')[1];
    const low = parts[seat].stations[0].points[slot];
    const src = vertices[index.get('skinBottom_' + pointIds[v])];
    if (src) return add(v, [0,src[1],Math.min(p[2]-.005,src[2])]);
    const cap = parts[seat].caps.back;
    if (!low) return add(v, [0,p[1],cap[2]]);
    const row = parts.pelvis.stations.findIndex(s => pointIds[v] === 'pelvis/' + s.id + '.' + slot);
    const last = parts.pelvis.stations.findIndex(s => s.id === parts[seat].stations[0].id);
    const t = (row+1)/(last+1);
    return add(v, [0, cap[1] + (low[1]-cap[1])*t, cap[2]+(low[2]-cap[2])*t*t]);
  };
  const stop = vertices.length;
  for (let i = start; i < stop; i++) {
    const [a,b] = provenance[i].mix.map(at);
    add(i, vertices[a].map((x,j) => (x + vertices[b][j])/2));
  }
  const faces = [], faceIds = [], groups = [];
  mesh.faces.forEach((face, i) => {
    if (face.some(v => remove.has(v))) return;
    faces.push(face); faceIds.push(mesh.faceIds[i]); groups.push(mesh.groups[i]);
    if (face.some(v => v >= start)) {
      faces.push(face.map(at));
      faceIds.push(seat + '/join.' + i);
      groups.push(parts[seat].group);
    }
  });
  // Include the adjacent rows in the smoothing band so its edge fades
  // into the original cut on both sides of the seam.

  for (const [name, cut] of cuts) {
    for (const row of parts[name].stations.slice(cut+1,cut+4)) for (const slot of parts[name].slots) {
      const id = name + '/' + row.id + '.' + slot;
      const to = index.get('skinBottom_' + id);
      if (to !== undefined) cloth.set(index.get(id),to);
    }
  }
  for (const [from,to] of cloth) provenance[to] = { ...provenance[to], mix: [from] };
  const span = Math.abs(parts.thighR.stations[0].points.front[0]);
  const base = parts.pelvis.caps.back[2];
  const neighbors = smoothJoin(vertices, faces, pointIds, cloth, span, base);
  for (const [from,to] of cloth) shapeSeat(vertices[to], vertices[from], span, base);
  // Continue over the original rows beyond the shared band.
  for (const [name, cut] of cuts) {
    const panel = parts['skinBottom_' + name];
    for (const row of parts[name].stations.slice(cut+4)) for (const slot of panel.slots) {
      const id = name + '/' + row.id + '.' + slot;
      const to = index.get('skinBottom_' + id);
      if (to !== undefined) shapeSeat(vertices[to], vertices[index.get(id)], span, base);
    }
  }
  softenSeatFold(vertices, neighbors, cloth, span, base);
  Object.assign(mesh, { faces, faceIds, groups, clothHip: cloth });
}

// Relax the surface while keeping a minimum clearance along the body normal.
function smoothJoin(vertices, faces, pointIds, cloth, scale, base) {
  const neighbors = new Map(), normals = new Map();
  for (const [body, fabric] of cloth) {
    neighbors.set(fabric, new Set());
    normals.set(body, [0,0,0]);
  }
  for (const face of faces) {
    for (const i of face) {
      const ring = neighbors.get(i);
      if (ring) for (const j of face) if (j !== i) ring.add(j);
    }
    if (!face.some(i => normals.has(i))) continue;
    const [a,b,c] = face.map(i => vertices[i]);
    for (const i of face) {
      const n = normals.get(i);
      if (!n) continue;
      for (let j=0; j<3; j++) {
        const k=(j+1)%3,l=(j+2)%3;
        n[j] += (b[k]-a[k])*(c[l]-a[l]) - (b[l]-a[l])*(c[k]-a[k]);
      }
    }
  }
  for (let step = 0; step < 4; step++) {
    const next = new Map();
    for (const [body,fabric] of cloth) {
      const p = vertices[body], q = vertices[fabric], n = normals.get(body);
      const len = Math.hypot(...n);
      if (!len) continue;
      const ring = neighbors.get(fabric), avg = [0,0,0];
      for (const j of ring) for (let k=0; k<3; k++) avg[k] += vertices[j][k]/ring.size;
      const v = q.map((x,k)=>x+.28*(avg[k]-x));
      const gap = n.reduce((sum,x,k)=>sum+x*(v[k]-p[k]),0)/len;
      const lift = Math.max(0, scale*.075-gap);
      next.set(fabric,v.map((x,k)=>x+n[k]*lift/len));
    }
    for (const [i,v] of next) vertices[i] = v;
  }
  // A flexed thigh rotates this ease up and back over the hip crease.
  const fade = t => Math.min(1,Math.max(0,t));
  for (const [i, j] of cloth) {
    const [x,y,z] = vertices[i];
    const lift = scale * .14 * fade((Math.abs(x)/scale-.12)*1.6) * fade((y/scale-.52)*2)
      * fade(1.15-Math.abs((z-base)/scale-.38));
    vertices[j][1] += lift*.7;
    vertices[j][2] += lift;
  }
  // Let tension distribute the tight fold between the legs. Clearance
  // along opposing inner thigh normals can push fabric across the midline.
  const fold = [];
  for (const [i,j] of cloth) {
    const [x,y,z] = vertices[i];
    const weight = fade(y/scale*5-1.8) * fade(1.3-Math.abs(x)/scale*3.5) * fade(1.4-(z-base)/scale*2);
    if (!weight) continue;
    const side = pointIds[i].match(/^(?:pelvis\/bridge|thigh)([RL])/);
    const sign = side ? (side[1] === 'R' ? 1 : -1) : 0;
    fold.push({j, weight, sign, center: Math.abs(x) < scale*.001});
  }
  // Keep lateral spacing and only relax forward and down. Pulling the
  // center strip sideways exposes skin as the legs spread.
  for (let pass = 0; pass < 3; pass++) {
    const next = new Map();
    for (const {j,weight,sign,center} of fold) {
      const ring = neighbors.get(j);
      const [x,y,z] = vertices[j];
      let sy = 0, sz = 0;
      for (const n of ring) {
        sy += vertices[n][1];
        sz += vertices[n][2];
      }
      const lateral = sign ? sign*Math.max(sign*x, scale*.002) : center ? 0 : x;
      next.set(j, [
        lateral,
        Math.max(y, y + weight*.45*(sy/ring.size-y) + scale*.024*weight),
        Math.min(z, z + weight*.45*(sz/ring.size-z) - scale*.011*weight),
      ]);
    }
    for (const [i,v] of next) vertices[i] = v;
  }
  return neighbors;
}

// Let the rear panel span two rounded supports. Ease the center return
// into the thighs and fade to the original cut at the waist and side seams.
function shapeSeat(point, body, span, base) {
  const [x,y,z] = point;
  if (y >= 0) return;
  const bell = t => Math.max(0, 1 - t*t) ** 2;
  const u = Math.abs(x)/span, h = (z-base)/span;
  const rear = Math.min(1, -y/span*1.5);
  const center = .145*bell(u/.76)*bell((h-.97)/1.37);
  const fullness = .10*bell((u-.90)/.95)*bell((h-1.07)/1.22);
  // Only take up existing slack, leaving clearance on shallower cuts.
  const slack = Math.max(0, body[1] - y - .045*span);
  point[1] += Math.min(slack, span*rear*center) - span*rear*fullness;
}

// Spread the turn into the hamstring across the existing fabric rows.
function softenSeatFold(vertices, neighbors, cloth, span, base) {
  const band = new Map();
  const bell = t => Math.max(0, 1-t*t) ** 2;
  for (const [i,j] of cloth) {
    const [x,y,z] = vertices[j];
    const w = bell((Math.abs(x)/span-.88)/.91)*bell(((z-base)/span-.28)/.94)*Math.min(1,-y/span*2);
    if (w > 0 && neighbors.get(j).size) band.set(j, {i,w,ring:neighbors.get(j)});
  }
  for (let pass=0; pass<4; pass++) {
    const next = new Map();
    for (const [j,{i,w,ring}] of band) {
      const q = vertices[j].map((v,k) => {
        let total = 0;
        for (const n of ring) total += vertices[n][k];
        return v + w*.52*(total/ring.size-v);
      });
      q[1] = Math.min(q[1], Math.max(vertices[j][1],vertices[i][1]-.055*span));
      next.set(j,q);
    }
    for (const [j,q] of next) vertices[j] = q;
  }
}

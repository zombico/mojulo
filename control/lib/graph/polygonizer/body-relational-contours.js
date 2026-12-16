// Laws 77. Use the same offsets on adjacent shells and on the raised-arm
// corrective fields. Distances are relative to the half shoulder span.
import * as dmath from '../../util/dmath.js';
import { add, sub, scl, dot, cross, unit, len, r6 } from './body-relational-vec.js';

const lobe = t => Math.max(0, 1 - t * t) ** 2;
const ease = t => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

export function jointRelief(joints, w, physique = {}) {
  const { hipR: hip, neckHub: hub, shoulderR: shoulder } = joints;
  const definition = 1 - 0.4 * ease(physique?.weight ?? 0);
  const width = Math.abs(hip[0]) || w * 0.5;
  return ([x, y, z]) => {
    const h = (z - hip[2]) / w;
    if (h > -0.85 && h < 0.85) {
      // Preserve the front and the hip width. Round each side separately,
      // carrying the lower arc onto the upper hamstring.
      const rear = ease((-y - 0.025 * w) / (0.36 * w));
      if (!rear) return 0;
      const u = Math.abs(x) / width;
      const seat = lobe((u - 0.86) / 1.1) * lobe((h - 0.015) / 0.74);
      const fold = lobe((u - 0.86) / 0.88) * lobe((h + 0.43 - 0.10 * u) / 0.18);
      return rear * w * (0.092 * seat - definition * 0.023 * fold);
    }
    const a = (Math.abs(x) - shoulder[0]) / w, b = (z - shoulder[2]) / w;
    if (b < -0.7 || b > 0.7) return 0;
    const front = (y - shoulder[1]) / w;
    const cap = lobe((a - 0.055) / 0.39) * lobe((b + 0.08) / 0.46) * lobe(front / 0.58);
    const tendon = lobe((a + 0.22) / 0.33) * lobe((b + 0.26) / 0.41) * lobe((front - 0.19) / 0.29);
    const slope = (z - hub[2]) / w - (shoulder[2] - hub[2]) / w * Math.abs(x) / shoulder[0];
    const trap = lobe((a + 0.47) / 0.49) * lobe((slope - 0.2) / 0.35) * lobe((front + 0.07) / 0.44);
    return ease((0.7 - Math.abs(b)) / 0.12) * w * definition * (0.035 * cap + 0.033 * tendon + 0.039 * trap);
  };
}

// Share lighting across the overlapping skin surfaces without welding
// vertices that need different bone weights. Never average opposing walls.
export function blendJointNormals(mesh, normals, radius) {
  const parent = { neck: 'torso', upperArmR: 'torso', upperArmL: 'torso', thighR: 'pelvis', thighL: 'pelvis' };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const radius2 = radius * radius;
  const bins = new Map(), entries = new Map();
  const key = (x, y, z) => x + ',' + y + ',' + z;
  mesh.faces.forEach((face, fi) => {
    const part = mesh.provenance[face[0]].part;
    if (part !== 'torso' && part !== 'pelvis' && !Object.hasOwn(parent, part)) return;
    face.forEach((vi, j) => {
      if (!entries.has(vi)) {
        const p = mesh.vertices[vi], cell = p.map(x => Math.floor(x / radius));
        const entry = { p, cell, part, n: normals[fi][j], corners: [] };
        const id = key(...cell);
        if (!bins.has(id)) bins.set(id, []);
        bins.get(id).push(entry);
        entries.set(vi, entry);
      }
      entries.get(vi).corners.push([fi, j]);
    });
  });
  for (const { p, cell: [x, y, z], part, n, corners } of entries.values()) {
    const sum = [0, 0, 0];
    let total = 0, peak = 0;
    for (let i = x - 1; i <= x + 1; i++) for (let j = y - 1; j <= y + 1; j++) for (let k = z - 1; k <= z + 1; k++) {
      const near = bins.get(key(i, j, k));
      if (!near) continue;
      for (const b of near) {
        if (parent[part] !== b.part && parent[b.part] !== part) continue;
        const align = dot(n, b.n);
        if (align <= 0.35) continue;
        const d2 = (p[0] - b.p[0]) ** 2 + (p[1] - b.p[1]) ** 2 + (p[2] - b.p[2]) ** 2;
        if (d2 >= radius2) continue;
        const w = (1 - d2 / radius2) ** 2 * ease((align - 0.35) / 0.35);
        total += w;
        peak = Math.max(peak, w);
        for (let t = 0; t < 3; t++) sum[t] += w * b.n[t];
      }
    }
    if (!total) continue;
    for (const [fi, j] of corners) {
      const a = normals[fi][j];
      if (dot(a, n) < 0.99) continue;
      const v = a.map((c, t) => c + 0.5 * peak * (sum[t] / total - c));
      const length = dmath.hypot(...v);
      normals[fi][j] = v.map(c => c / length);
    }
  }
}

// A smooth quadratic blend through the half-angle helper keeps the back
// of the leg from hinging abruptly where the pelvis ends. The midline
// stays with the pelvis even when the legs move in opposite directions.
export function rearHipWeights(p, hip, span, distance, fold) {
  const rear = ease(-p[1] / (0.38 * span));
  if (!rear) return null;
  const side = p[0] < 0 ? 'L' : 'R';
  const t = ease((distance / span + 0.06) / 0.94) * ease(Math.abs(p[0]) / (0.54 * hip[0]));
  const weights = fold
    ? { pelvis: (1 - t) ** 2, ['hipFold' + side]: 2 * t * (1 - t), ['thigh' + side]: t * t }
    : { pelvis: 1 - t, ['thigh' + side]: t };
  return { rear, weights };
}

// Law 80. Work on the newly stitched right parts before mirroring. The two
// copies of the knee ring must receive exactly the same displacement.
export function kneeCalf({ kneeR, ankleR }, thigh, shank) {
  const shin = sub(ankleR, kneeR), scale = len(shin) / 0.38;
  if (!scale) return;
  const down = unit(shin), out = unit(cross(down, [0, 1, 0])), front = cross(out, down);
  const bell = t => dmath.exp(-t * t);
  for (const part of [thigh, shank]) for (const { points } of part.stations) {
    const ring = Object.values(points);
    const centre = scl(ring.reduce(add, [0, 0, 0]), 1 / ring.length);
    for (const k of Object.keys(points)) {
      const p = points[k], u = dot(sub(p, kneeR), down) / scale;
      const fade = ease((u + 0.10) / 0.04) * ease((0.30 - u) / 0.06);
      if (!fade) continue;
      const radial = scl(sub(p, centre), 1 / scale);
      const x = dot(radial, out), y = dot(radial, front);
      const med = ease(-x / 0.04), lat = ease(x / 0.04), back = ease(-y / 0.05);
      const bump = (at, width) => bell((u - at) / width);
      // Patella, tendon recess and the hollow behind the hinge.
      let dy = ease(y / 0.048) * (0.005 * bump(-0.005, 0.031) * bell(x / 0.031) - 0.003 * bump(0.037, 0.018))
        + 0.004 * back * bump(0, 0.028);
      let dx = (med - lat) * (0.001 * bump(-0.01, 0.035) + 0.002 * bump(0.048, 0.026));
      // Higher lateral head, lower medial head, taper into the Achilles.
      dx += lat * (0.005 * bump(0.094, 0.047) - 0.004 * bump(0.163, 0.052))
        - med * (0.006 * bump(0.154, 0.047) - 0.004 * bump(0.095, 0.043))
        + (med - lat) * 0.005 * bump(0.206, 0.071);
      dy += back * (0.005 * bump(0.207, 0.077) - (0.004 + 0.004 * med) * bump(0.136 + 0.022 * med, 0.055));
      points[k] = add(p, scl(add(scl(out, dx), scl(front, dy)), scale * fade)).map(r6);
    }
  }
}

// Shoulder shells slide past one another. Sample both sides of the junction
// in the current pose, retaining the independent arm and rib skin weights.
export function blendShoulderNormals(mesh, rest, normals, shoulder) {
  const [span,, level] = shoulder;
  if (!(span > 0)) return;
  const radius = .26 * span, entries = new Map(), bins = new Map();
  const key = (x,y,z) => x + ',' + y + ',' + z;
  mesh.faces.forEach((tri, fi) => {
    const part = mesh.provenance[tri[0]].part;
    if (part !== 'torso' && part !== 'upperArmR' && part !== 'upperArmL') return;
    const [a,b,c] = tri.map(id => mesh.vertices[id]);
    const area = cross(sub(b,a),sub(c,a));
    tri.forEach((id, k) => {
      if (mesh.provenance[id].part !== part) return;
      const [x,y,z] = rest.vertices[id];
      const u = Math.abs(x)/span, h = (z-level)/span;
      // Area weighting keeps the tiny, steep triangles under the nape
      // from cutting a dark ridge across the broader shoulder blades.
      const rear = part === 'torso' ? ease((-y/span-.18)/.19)
        * ease((.95-u)/.28) * ease((h+1.4)/.55) * ease((.63-h)/.16) : 0;
      if (!rear && (Math.abs(u-1) > .55 || Math.abs(h) > .55)) return;
      if (!entries.has(id)) {
        const p = mesh.vertices[id], cell = p.map(c => Math.floor(c/radius));
        const row = { p, cell, part, rear, corners: [], area: [0,0,0], n: normals[fi][k] };
        entries.set(id,row);
        const bin = key(...cell);
        if (!bins.has(bin)) bins.set(bin,[]);
        bins.get(bin).push(row);
      }
      const row = entries.get(id);
      row.corners.push([fi,k]);
      row.area = add(row.area,area);
    });
  });
  for (const row of entries.values()) {
    if (len(row.area) > 1e-12) row.n = unit(row.area);
  }
  for (const {p, cell:[x,y,z], part, rear, corners, n} of entries.values()) {
    const sum = [0,0,0];
    let contact = 0;
    for (let i=x-1;i<=x+1;i++) for (let j=y-1;j<=y+1;j++) for (let k=z-1;k<=z+1;k++) {
      const near = bins.get(key(i,j,k));
      if (!near) continue;
      for (const b of near) {
        if (part !== b.part && part !== 'torso' && b.part !== 'torso') continue;
        const q = ((p[0]-b.p[0])**2 + (p[1]-b.p[1])**2 + (p[2]-b.p[2])**2)/(radius*radius);
        if (q >= 1) continue;
        const align = ease((dot(n,b.n)+.35)/.50);
        const weight = (1-q)**2 * align;
        if (part !== b.part) contact = Math.max(contact,weight);
        for (let t=0;t<3;t++) sum[t] += weight*b.n[t];
      }
    }
    if (!contact && !rear) continue;
    const target = unit(sum), mix = Math.max(.94 * ease(contact/.76), .82*rear);
    for (const [fi,k] of corners) {
      const a = normals[fi][k];
      if (rear || dot(a,n) > .55) normals[fi][k] = unit(add(a,scl(sub(target,a),mix)));
    }
  }
}

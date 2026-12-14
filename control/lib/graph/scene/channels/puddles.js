// Recipe-owned water on surveyed, horizontal paving. This only lowers a
// look into the existing wet-road channel; faces, physics and rain stay put.
const ROAD = new Set(['city:road', 'city:walk', 'city:plaza', 'city:parking',
  'geocity:road', 'geocity:walk', 'geocity:paving', 'geocity:promenade', 'geocity:quay',
  'street:road', 'street:walk']);
const object = v => !!v && typeof v === 'object' && !Array.isArray(v);
const pair = v => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite);
const EPS = 1e-8;
const MAX_PATCHES = 24;
const MAX_QUADS = 8192;

export function readPuddles(raw, where = 'puddles') {
  if (raw === undefined) return null;
  const fail = msg => { throw new Error(`${where}: ${msg}`); };
  if (!object(raw) || Object.keys(raw).some(k => !['patches', 'reflection'].includes(k)) || !object(raw.patches)) {
    fail('use { patches: { <id>: { at:[x,y], size:[width,length] } }, reflection?: mirror | sky }');
  }
  const reflection = raw.reflection ?? 'mirror', entries = Object.entries(raw.patches);
  if (!['mirror', 'sky'].includes(reflection)) fail('reflection is mirror or sky');
  if (entries.length > MAX_PATCHES) fail(`use up to ${MAX_PATCHES} patches`);
  for (const [id, p] of entries) {
    if (!/^[a-z][a-z0-9-]{0,39}$/.test(id) || id === 'constructor' || id === 'prototype') fail(`invalid patch id '${id}'`);
    if (!object(p) || Object.keys(p).some(k => !['at', 'size'].includes(k)) ||
        !pair(p.at) || !pair(p.size) || !p.size.every(v => v >= 0.01 && v <= 50)) {
      fail(`'${id}' needs finite at:[x,y] and size:[width,length] from 0.01 to 50 world units`);
    }
  }
  return { reflection, entries };
}

const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const area = P => P.slice(1, -1).reduce((a, p, i) => a + side(P[0], p, P[i + 2]), 0);
const bounds = P => [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])),
  Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))];
const overlaps = (A, B) => A[0] <= B[2] && A[2] >= B[0] && A[1] <= B[3] && A[3] >= B[1];
const inside = (P, p) => P.every((a, i) => side(a, P[(i + 1) % P.length], p) >= -EPS);
const valid = P => P.length >= 3 && area(P) > EPS;

function half(P, a, b, keep) {
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const p = P[i], q = P[(i + 1) % P.length];
    const d = keep * side(a, b, p), e = keep * side(a, b, q);
    if (d >= 0) out.push(p);
    if ((d > 0 && e < 0) || (d < 0 && e > 0)) {
      const t = d / (d - e);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return out;
}

function clip(P, Q) {
  return Q.reduce((acc, a, i) => half(acc, a, Q[(i + 1) % Q.length], 1), P);
}

// Split into disjoint convex pieces on the outside of Q. A road's higher
// layer cuts the lower sidewalk strip, and crossing ribbons don't double-blend.
function subtract(P, Q) {
  const out = [];
  for (let i = 0; i < Q.length && valid(P); i++) {
    const a = Q[i], b = Q[(i + 1) % Q.length];
    const outside = half(P, a, b, -1);
    if (valid(outside)) out.push(outside);
    P = half(P, a, b, 1);
  }
  return out;
}

function seat(faces, legacy, rise) {
  const out = [];
  for (const corners of faces) {
    if (!Array.isArray(corners) || corners.length < 3 || corners.length > 32 ||
        !corners.every(c => Array.isArray(c) && c.length === 3 && c.every(Number.isFinite))) continue;
    const z = corners[0][2];
    if (corners.some(c => Math.abs(c[2] - z) > rise)) continue;
    // The renderer fans these same faces. Deal with triangles uniformly,
    // even when a low-level wet channel repeats its final vertex.
    for (let i = 1; i < corners.length - 1; i++) {
      const P = [corners[0], corners[i], corners[i + 1]].map(c => c.slice(0, 2));
      if (area(P) < 0) P.reverse();
      if (valid(P)) out.push({ P, z, box: bounds(P), legacy });
    }
  }
  return out;
}

function outline(id, { at, size }) {
  let hash = 0;
  for (const c of id) hash = (31 * hash + c.charCodeAt(0)) >>> 0;
  const phase = (hash % 360) * Math.PI / 180;
  return Array.from({ length: 24 }, (_, i) => {
    const a = i * Math.PI / 12;
    const r = 0.94 + .035 * Math.sin(3 * a + phase) + .025 * Math.cos(5 * a - phase);
    return [at[0] + .5 * size[0] * r * Math.cos(a), at[1] + .5 * size[1] * r * Math.sin(a)];
  });
}

export function lowerPuddles(raw, payload) {
  const recipe = readPuddles(raw);
  if (!recipe) return payload.wetRoad;
  if (!recipe.entries.length) return null; // authored opt-out, including on a wet stage
  const legacy = payload.wetRoad;
  const unit = payload.metersPerUnit > 0 ? payload.metersPerUnit : 1;
  const rise = Math.min(.005 / unit, .005); // essentially flat; don't follow a ramp
  const drawn = (payload.faces ?? []).filter(f => ROAD.has(f.group)).map(f => f.corners);
  const supports = [...seat(drawn, false, rise), ...seat(legacy?.quads ?? [], true, rise)];
  const quads = [], occupied = [];
  for (const [id, patch] of recipe.entries) {
    const shape = outline(id, patch), B = bounds(shape);
    const near = supports.filter(s => overlaps(B, s.box));
    const center = near.filter(s => inside(s.P, patch.at));
    const visible = center.filter(s => !s.legacy);
    const chosen = (visible.length ? visible : center).sort((a, b) => b.z - a.z)[0];
    if (!chosen) throw new Error(`puddles: '${id}' needs its centre on supported flat paving`);
    const candidates = near.filter(s => s.legacy === chosen.legacy);
    const cover = candidates.filter(s => s.z - chosen.z > rise);
    const local = [];
    for (const s of candidates) {
      if (Math.abs(s.z - chosen.z) > rise) continue;
      const P = clip(shape, s.P);
      if (!valid(P)) continue;
      let pieces = [P];
      for (const { P: Q, box } of [...cover, ...local, ...occupied.filter(o => Math.abs(o.z - chosen.z) <= rise)]) {
        pieces = pieces.flatMap(p => overlaps(bounds(p), box) && valid(clip(p, Q)) ? subtract(p, Q) : [p]);
        if (pieces.length > MAX_QUADS) throw new Error('puddles: too many paving fragments; use smaller patches');
      }
      for (const p of pieces) {
        const row = { P: p, box: bounds(p), z: chosen.z };
        local.push(row);
        for (let i = 1; i < p.length - 1; i++) {
          if (side(p[0], p[i], p[i + 1]) <= EPS) continue;
          quads.push([p[0], p[i], p[i + 1], p[i + 1]].map(([x, y]) => [x, y, chosen.z]));
          if (quads.length > MAX_QUADS) throw new Error('puddles: too many paving fragments; use smaller patches');
        }
      }
    }
    // Earlier puddles own the overlap on the same plane. On a different
    // level the underlying pavement and renderer depth own visibility.
    occupied.push(...local);
  }
  return { quads, authored: true, reflection: recipe.reflection === 'sky' ? false : (legacy?.reflection || {}),
    zenith: legacy?.zenith ?? payload.sky?.zenith, horizon: legacy?.horizon ?? payload.sky?.horizon };
}

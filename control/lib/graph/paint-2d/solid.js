// Solids on a form plate. A drawn shape (form.js) says which way it faces and how far it stands;
// a solid knows. mojulo's 3D primitives are distance fields (polygonizer/field-terms.js: a sphere,
// a box, a capsule, a round cone, a lathe, an extrude, a sweep, a rock, and the ways of joining and
// cutting them), so the plate's eye walks each ray until the field says it has arrived, and takes
// from the arrival the true face, the true distance and the part it landed on. The same field then
// answers the light's two questions: what stands between this point and the sun, and how much of
// the sky a nook can see. Nothing is polygonised; an outline is where the plate itself breaks.
// A solid is written in its own space, the workbench's (x and y on the floor, z up, its front
// towards +y), and stood on the plate's ground by `at`, `turn` and `size`: at no turn it faces the eye.
import { composeFieldTerms } from '../polygonizer/field-terms.js';
import { matter } from './form.js';
import { readHand, restate, warps, planeSet } from './hand.js';

const STEPS = 200;

// A `hand` (hand.js) restates the solid before it is read: its proportions, the parts it leaves
// out and the planes its faces are cut to. It needs the recipe, so the terms as a list.
export function standSolid(scene, terms, { at = [0, 10], turn = 0, size = 1, lift = 0, albedo = '#888888', matters = {}, name = '', shadow = true, care = 1, hand } = {}) {
  const how = readHand(hand), cuts = how.planes ? planeSet(how.planes) : null;
  if (hand !== undefined && Array.isArray(terms) && Array.isArray(at) && at[1] > 0 && size > 0) {
    terms = restate(terms, how, size * scene.focal / at[1]);
    if (warps(how)) care = Math.min(care, .6);
  }
  let field = Array.isArray(terms) ? composeFieldTerms(terms) : terms;
  if (hand !== undefined && warps(how) && typeof field?.d === 'function') field = { ...field, bounds: fit(field) };
  if (typeof field?.d !== 'function' || !field.bounds || !Array.isArray(at) || !(at[1] > 0) || !Number.isFinite(at[0]) || !Number.isFinite(turn) ||
      !(size > 0) || !Number.isFinite(lift) || !(care > 0 && care <= 1)) throw Error('solid: a solid takes field terms, at [x, distance], a turn, a size above 0 and a care of 0 to 1');
  const { W, H, scale, w, horizon, eye, focal, dist, owner, thin } = scene, cx = w / 2;
  const base = matter(albedo), a = turn * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), p = { x: 0, y: 0, z: 0 };
  // The world (x right, y up, z away) into the solid's own space, and a field read in metres.
  const into = (X, Y, Z) => {
    const bx = at[0] - X, by = at[1] - Z;
    p.x = (co * bx + si * by) / size; p.y = (-si * bx + co * by) / size; p.z = (Y - lift) / size;
    return p;
  };
  const d = (X, Y, Z) => field.d(into(X, Y, Z)) * size;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], b = field.bounds;
  for (const lx of [b.min.x, b.max.x]) for (const ly of [b.min.y, b.max.y]) for (const lz of [b.min.z, b.max.z]) {
    const corner = [at[0] - (co * lx - si * ly) * size, lift + lz * size, at[1] - (si * lx + co * ly) * size];
    for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], corner[c]); hi[c] = Math.max(hi[c], corner[c]); }
  }
  const pad = .02 * size;
  for (let c = 0; c < 3; c++) { lo[c] -= pad; hi[c] += pad; }
  if (!(lo[2] > .05)) throw Error('solid: a solid stands wholly in front of the eye');
  // The parts a recipe names keep their names on the plate: a part may have its own matter, and
  // the line between two parts is a line of the drawing.
  const named = (field.parts ?? []).filter(q => q.op === 'add' || q.op === 'subtract');
  const id = 3 + scene.standers.length;
  scene.part ??= new Uint16Array(W * H); scene.parts ??= [];
  const first = scene.parts.length, tints = named.map(q => matters[q.id] ? matter(matters[q.id]) : base);
  for (const q of named) scene.parts.push({ thing: id, name: q.id });
  // Where it can be in the picture: its box, seen from the eye.
  let i0 = W, j0 = H, i1 = -1, j1 = -1;
  for (const X of [lo[0], hi[0]]) for (const Y of [lo[1], hi[1]]) for (const Z of [lo[2], hi[2]]) {
    const x = (cx + focal * X / Z) * scale, y = (horizon + focal * (eye - Y) / Z) * scale;
    i0 = Math.min(i0, Math.floor(x)); i1 = Math.max(i1, Math.ceil(x)); j0 = Math.min(j0, Math.floor(y)); j1 = Math.max(j1, Math.ceil(y));
  }
  i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(W - 1, i1); j1 = Math.min(H - 1, j1);
  const mw = Math.max(0, i1 - i0 + 1), mh = Math.max(0, j1 - j0 + 1), mask = new Uint8Array(mw * mh);
  const from = [0, eye, 0], v = [0, 0, 1], T = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
  // The ray inside the solid's box, counted in distance from the eye's plane.
  const inBox = out => {
    let t = 0, end = Infinity;
    for (let c = 0; c < 3 && t < end; c++) {
      if (Math.abs(v[c]) < 1e-12) { if (from[c] < lo[c] || from[c] > hi[c]) end = -1; continue; }
      const t0 = (lo[c] - from[c]) / v[c], t1 = (hi[c] - from[c]) / v[c];
      t = Math.max(t, Math.min(t0, t1)); end = Math.min(end, Math.max(t0, t1));
    }
    out[0] = t; out[1] = end;
  };
  // First a cone through each block of samples: where the cone first touches the solid is where
  // every ray of the block may begin, and a cone that touches nothing spares the whole block.
  const B = 8, bw = Math.ceil(mw / B), bh = Math.ceil(mh / B), begin = new Float32Array(bw * bh).fill(Infinity), span = [0, 0];
  const widen = B * .75 / (focal * scale);
  for (let bj = 0; bj < bh; bj++) for (let bi = 0; bi < bw; bi++) {
    v[0] = ((i0 + bi * B + B / 2) / scale - cx) / focal; v[1] = (horizon - (j0 + bj * B + B / 2) / scale) / focal;
    const reach = Math.hypot(v[0], v[1], 1);
    inBox(span);
    let t = span[0];
    for (let step = 0; step < STEPS && t < span[1]; step++) {
      const gap = d(v[0] * t, eye + v[1] * t, t), cone = widen * t * reach;
      if (gap < cone) { begin[bj * bw + bi] = t; break; }
      t += Math.max((gap - cone) * care, cone * .25) / reach;
    }
  }
  for (let j = j0; j <= j1; j++) {
    v[1] = (horizon - (j + .5) / scale) / focal;
    for (let i = i0; i <= i1; i++) {
      const k = j * W + i, coarse = begin[Math.floor((j - j0) / B) * bw + Math.floor((i - i0) / B)];
      if (!(coarse < dist[k])) continue;
      v[0] = ((i + .5) / scale - cx) / focal;
      const reach = Math.hypot(v[0], v[1], 1);
      inBox(span);
      let t = Math.max(span[0], coarse), end = Math.min(span[1], dist[k]);
      let hit = false;
      for (let step = 0; step < STEPS && t < end; step++) {
        const gap = d(v[0] * t, eye + v[1] * t, t), fine = .35 * t / (focal * scale);
        if (gap < fine) { hit = true; break; }
        t += Math.max(gap * care, fine) / reach;
      }
      if (!hit || t >= dist[k]) continue;
      // The face: which way the field grows, read on four corners of a small tetrahedron.
      const X = v[0] * t, Y = eye + v[1] * t, e = Math.max(1e-5, .5 * t / (focal * scale)) / size, g = [0, 0, 0];
      const q = into(X, Y, t), qx = q.x, qy = q.y, qz = q.z;
      for (const s of T) {
        p.x = qx + s[0] * e; p.y = qy + s[1] * e; p.z = qz + s[2] * e;
        const f = field.d(p);
        g[0] += s[0] * f; g[1] += s[1] * f; g[2] += s[2] * f;
      }
      let gl = Math.hypot(g[0], g[1], g[2]) || 1;
      const nk = 3 * k;
      // Where any face has been cut to a plane, the plate also keeps how each surface truly lies:
      // the drawing asks that, not the cut, whether two samples are one surface.
      if (cuts && !scene.lie) scene.lie = scene.normal.slice();
      if (scene.lie) { scene.lie[nk] = -(co * g[0] - si * g[1]) / gl; scene.lie[nk + 1] = g[2] / gl; scene.lie[nk + 2] = -(si * g[0] + co * g[1]) / gl; }
      if (cuts) {
        // Cut to the nearest plane the hand allows, in the solid's own axes: a box keeps its faces.
        let best = -Infinity, to = cuts[0];
        for (const c of cuts) { const along = c[0] * g[0] + c[1] * g[1] + c[2] * g[2]; if (along > best + 1e-9 * gl) { best = along; to = c; } }
        g[0] = to[0]; g[1] = to[1]; g[2] = to[2]; gl = 1;
      }
      scene.normal[nk] = -(co * g[0] - si * g[1]) / gl; scene.normal[nk + 1] = g[2] / gl; scene.normal[nk + 2] = -(si * g[0] + co * g[1]) / gl;
      let part = -1, least = Infinity;
      for (let n = 0; n < named.length; n++) {
        p.x = qx; p.y = qy; p.z = qz;
        const f = Math.abs(named[n].term.d(p));
        if (f < least) { least = f; part = n; }
      }
      const tint = part < 0 ? base : tints[part];
      scene.albedo[nk] = tint[0]; scene.albedo[nk + 1] = tint[1]; scene.albedo[nk + 2] = tint[2];
      owner[k] = id; dist[k] = t; thin[k] = 0; scene.part[k] = part < 0 ? 0 : first + part + 1;
      mask[(j - j0) * mw + i - i0] = 1;
    }
  }
  // It casts as a solid (below), never as a card: `shadow` here is the card's.
  const thing = { id, name, Z: at[1], x0: i0, y0: j0, mw, mh, mask, shadow: false, solid: true };
  scene.standers.push(thing);
  if (hand !== undefined) scene.hand = hand;
  castAs(scene, { id, d, lo, hi, care, casts: Boolean(shadow) });
  return thing;
}

// Whatever can say how far a point stands from it answers the light as a solid does: `d` in metres
// over the world, inside the box `lo` to `hi`. A stand-in that knows its surface only roughly (a
// mesh read into a grid, mesh.js) names a `skin`: the light then asks from that far off its face.
export function castAs(scene, solid) {
  (scene.solids ??= []).push(solid);
  scene.shade ??= (X, Y, Z, nx, ny, nz, L, soft) => shade(scene, X, Y, Z, nx, ny, nz, L, soft);
  scene.nook ??= (X, Y, Z, nx, ny, nz) => nook(scene, X, Y, Z, nx, ny, nz);
}

// A warped field knows where it is only loosely. Its box is found again by asking the field: a
// cell whose middle stands farther from the surface than the cell reaches holds none of it.
function fit(field, cells = 20, rounds = 2) {
  let { min, max } = field.bounds;
  const p = { x: 0, y: 0, z: 0 };
  for (let round = 0; round < rounds; round++) {
    const step = [(max.x - min.x) / cells, (max.y - min.y) / cells, (max.z - min.z) / cells], reach = 1.5 * Math.hypot(...step) / 2;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) for (let k = 0; k < cells; k++) {
      p.x = min.x + (i + .5) * step[0]; p.y = min.y + (j + .5) * step[1]; p.z = min.z + (k + .5) * step[2];
      const c = [p.x, p.y, p.z];
      if (field.d(p) > reach) continue;
      for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], c[a] - step[a]); hi[a] = Math.max(hi[a], c[a] + step[a]); }
    }
    if (!(lo[0] <= hi[0])) break;
    min = { x: Math.max(min.x, lo[0]), y: Math.max(min.y, lo[1]), z: Math.max(min.z, lo[2]) }; max = { x: Math.min(max.x, hi[0]), y: Math.min(max.y, hi[1]), z: Math.min(max.z, hi[2]) };
  }
  return { min, max };
}

// What stands between a point and the sun: 1 open, 0 shut. One ray is enough, because a distance
// field knows how nearly the ray grazed what it passed: the nearest miss, over how far along it
// happened, against the sun's own half width, is how much of the disc was covered.
function shade(scene, X, Y, Z, nx, ny, nz, L, soft) {
  const fine = Z / (scene.focal * scene.scale), lift = 2 * fine, k = 1 / Math.tan(Math.max(soft, 1e-4));
  const near = [X + nx * lift, Y + ny * lift, Z + nz * lift];
  let open = 1;
  for (const s of scene.solids) {
    if (!s.casts) continue;
    const o = s.skin > lift ? [X + nx * s.skin, Y + ny * s.skin, Z + nz * s.skin] : near, ox = o[0], oy = o[1], oz = o[2];
    let t = 0, end = Infinity;
    for (let c = 0; c < 3 && t < end; c++) {
      if (Math.abs(L[c]) < 1e-12) { if (o[c] < s.lo[c] || o[c] > s.hi[c]) end = -1; continue; }
      const t0 = (s.lo[c] - o[c]) / L[c], t1 = (s.hi[c] - o[c]) / L[c];
      t = Math.max(t, Math.min(t0, t1)); end = Math.min(end, Math.max(t0, t1));
    }
    for (let step = 0; step < 96 && t < end; step++) {
      const gap = s.d(ox + L[0] * t, oy + L[1] * t, oz + L[2] * t);
      if (gap < .25 * fine) return 0;
      if (t > 0) open = Math.min(open, k * gap / t);
      t += Math.max(gap * s.care, fine);
    }
  }
  return open < 0 ? 0 : open;
}

// How much of the sky a point can see past the solids about it: 1 in the open, less in a corner,
// at a foot, under an eave. Read a short, a middle and a long step out along the face.
const REACH = [.12, .4, 1.1], WEIGH = [.42, .33, .25];
function nook(scene, X, Y, Z, nx, ny, nz) {
  let shut = 0;
  for (let r = 0; r < REACH.length; r++) {
    const h = REACH[r], x = X + nx * h, y = Y + ny * h, z = Z + nz * h;
    let near = h;
    for (const s of scene.solids) {
      if (x < s.lo[0] - h || x > s.hi[0] + h || y < s.lo[1] - h || y > s.hi[1] + h || z < s.lo[2] - h || z > s.hi[2] + h) continue;
      const gap = s.d(x, y, z);
      if (gap < near) near = gap;
    }
    shut += WEIGH[r] * (1 - Math.max(0, near) / h);
  }
  return 1 - .85 * shut;
}

// Meshes on a form plate. Most of what mojulo makes is not a distance field but a face list: an
// animal, a figure, a plant, a chair, each a run of flat faces (`{ corners, group, outNormal,
// doubleSided, fill }`, in metres, z up, its front towards +y). A face list is read onto the plate
// as a solid is (solid.js), by the same `at`, `turn` and `size`:
//   the form    every face is drawn to the plate's own samples, the nearer covering the farther,
//               and takes from its corners the way the surface faces. Faces that meet at less than
//               `crease` degrees are one rounded surface; a sharper meeting stays an edge, and the
//               drawing finds it. A group the list names is a part, with its own matter if given.
//   the light   a mesh cannot say how far a point stands from it, so a stand-in is read from it
//               once: a grid of distances to its faces over its box. The stand-in answers the
//               light as a solid does (what stands before the sun, how much sky a nook sees), so
//               a mesh casts on itself, on solids and on the ground, and solids cast on it. It is
//               a skin, not a body, and coarser than the mesh: every face is a sheet about a cell
//               thick, so an open shell and a leaf cast as a closed body does, and a part much
//               thinner than a cell casts fatter than it is.
//   the hand    a hand restates a mesh as it restates a solid: its points are carried by the same
//               proportions (hand.js restatePoints), a named group too thin for the tool is left
//               out, and its faces are cut to the hand's planes on the plate.
import { matter } from './form.js';
import { castAs } from './solid.js';
import { readHand, restatePoints, warps, planeSet } from './hand.js';

// Each face's outward normal, as long as the face is large: by its corners in turn (Newell), then
// turned to agree with `towards(f)` where that says which side is out.
function normalsOf(points, runs, towards) {
  const out = new Float64Array(3 * runs.length);
  runs.forEach((run, f) => {
    let x = 0, y = 0, z = 0;
    for (let n = 0; n < run.length; n++) {
      const a = 3 * run[n], b = 3 * run[(n + 1) % run.length];
      x += (points[a + 1] - points[b + 1]) * (points[a + 2] + points[b + 2]); y += (points[a + 2] - points[b + 2]) * (points[a] + points[b]); z += (points[a] - points[b]) * (points[a + 1] + points[b + 1]);
    }
    const to = towards(f), turn = to && x * to[0] + y * to[1] + z * to[2] < 0 ? -.5 : .5;
    out[3 * f] = x * turn; out[3 * f + 1] = y * turn; out[3 * f + 2] = z * turn;
  });
  return out;
}

// A face list welded: corners that share a place become one point, so neighbours are known.
// With a hand, a group too thin for its tool is left out and the points are restated. Returns the
// points (x, y, z runs in the mesh's own space), each face as a run of point indices with its
// outward normal (`area`), group and sides, and each point's rounded normal and group.
export function readFaces(faces, { hand, across = 1 } = {}) {
  if (!Array.isArray(faces) || !faces.length || faces.some(f => !f || !Array.isArray(f.corners) || f.corners.length < 3 || f.corners.some(c => !Array.isArray(c) || c.length < 3 || !(Number.isFinite(c[0]) && Number.isFinite(c[1]) && Number.isFinite(c[2]))))) throw Error('mesh: a mesh is a list of faces, each with three or more corners [x, y, z]');
  const how = readHand(hand), groupOf = f => f.group === undefined || f.group === null ? null : String(f.group);
  let kept = faces;
  if (how.omit > 0) {
    // A tool cannot say what is thinner than itself: a group by its least extent. The largest stays.
    const box = new Map();
    for (const f of faces) {
      const g = groupOf(f);
      if (g === null) continue;
      if (!box.has(g)) box.set(g, [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity, 0]);
      const b = box.get(g); b[6]++;
      for (const c of f.corners) for (let a = 0; a < 3; a++) { if (c[a] < b[a]) b[a] = c[a]; if (c[a] > b[a + 3]) b[a + 3] = c[a]; }
    }
    let most = null;
    for (const [g, b] of box) if (most === null || b[6] > box.get(most)[6]) most = g;
    const thin = b => Math.min(b[3] - b[0], b[4] - b[1], b[5] - b[2]) * across;
    if (box.size > 1) kept = faces.filter(f => { const g = groupOf(f); return g === null || g === most || thin(box.get(g)) >= how.omit; });
  }
  const names = [], where = new Map(), pts = [], runs = [], group = [], said = [];
  for (const f of kept) {
    const run = new Int32Array(f.corners.length), g = groupOf(f);
    f.corners.forEach((c, n) => {
      const key = Math.round(c[0] * 1e5) + ',' + Math.round(c[1] * 1e5) + ',' + Math.round(c[2] * 1e5);
      let at = where.get(key);
      if (at === undefined) { at = pts.length / 3; where.set(key, at); pts.push(c[0], c[1], c[2]); }
      run[n] = at;
    });
    if (g !== null && !names.includes(g)) names.push(g);
    runs.push(run); group.push(g === null ? -1 : names.indexOf(g));
    said.push(Array.isArray(f.outNormal) && f.outNormal.length === 3 && f.outNormal.every(Number.isFinite) ? f.outNormal : null);
  }
  let points = Float64Array.from(pts), area = normalsOf(points, runs, f => said[f]);
  // The rounded normal at each point: the faces about it, each by its size.
  const rounded = () => {
    const round = new Float64Array(points.length);
    runs.forEach((run, f) => { for (const v of run) for (let c = 0; c < 3; c++) round[3 * v + c] += area[3 * f + c]; });
    for (let v = 0; v < round.length; v += 3) { const l = Math.hypot(round[v], round[v + 1], round[v + 2]) || 1; round[v] /= l; round[v + 1] /= l; round[v + 2] /= l; }
    return round;
  };
  let round = rounded();
  if (warps(how)) {
    // Restated by the hand. A face keeps the side it showed.
    const old = area, side = [0, 0, 0];
    points = restatePoints(points, round, how);
    area = normalsOf(points, runs, f => { side[0] = old[3 * f]; side[1] = old[3 * f + 1]; side[2] = old[3 * f + 2]; return side; });
    round = rounded();
  }
  const of = new Int32Array(points.length / 3).fill(-1), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  runs.forEach((run, f) => { for (const v of run) if (of[v] < 0) of[v] = group[f]; });
  for (let k = 0; k < points.length; k++) { const c = k % 3; if (points[k] < min[c]) min[c] = points[k]; if (points[k] > max[c]) max[c] = points[k]; }
  // A piece: the faces joined to one another through shared points. A mane's lock, a hoof, a body.
  const root = Int32Array.from(of, (_, v) => v), find = v => { while (root[v] !== v) v = root[v] = root[root[v]]; return v; }, seen = new Map();
  for (const run of runs) for (let n = 1; n < run.length; n++) { const a = find(run[0]), b = find(run[n]); if (a !== b) root[Math.max(a, b)] = Math.min(a, b); }
  const piece = Int32Array.from(runs, run => { const r = find(run[0]); if (!seen.has(r)) seen.set(r, seen.size); return seen.get(r); });
  return { points, runs, area, round, of, group: Int32Array.from(group), names, piece, pieces: seen.size, two: Uint8Array.from(kept, f => f.doubleSided ? 1 : 0), fills: kept.map(f => typeof f.fill === 'string' ? f.fill : null), min, max };
}

// The stand-in: how far any point stands from the mesh's faces, read once into a grid over its box
// (`cells` along its longest side) and answered between the grid's nodes. Near the faces every
// node holds the true distance to the nearest of them; farther off the distance is carried from
// node to node. Each face is then a sheet `thick` either side, thinning out to nothing by three
// times that, so a ray that meets a face finds it and a point well clear reads its true distance.
function standIn(mesh, cells) {
  const { points, runs, min, max } = mesh, longest = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2], 1e-6), PAD = 3, BAND = 2;
  let h = longest / cells, n;
  for (;;) {
    n = [0, 1, 2].map(c => Math.ceil((max[c] - min[c]) / h) + 1 + 2 * PAD);
    if (n[0] * n[1] * n[2] <= 3e6) break;
    h *= 1.15;
  }
  const [nx, ny, nz] = n, o = [0, 1, 2].map(c => (min[c] + max[c]) / 2 - (n[c] - 1) * h / 2), far = new Float32Array(nx * ny * nz).fill(Infinity);
  for (const run of runs) for (let q = 1; q + 1 < run.length; q++) {
    const A = 3 * run[0], B = 3 * run[q], C = 3 * run[q + 1];
    const ax = points[A], ay = points[A + 1], az = points[A + 2], abx = points[B] - ax, aby = points[B + 1] - ay, abz = points[B + 2] - az, acx = points[C] - ax, acy = points[C + 1] - ay, acz = points[C + 2] - az;
    const bb = abx * abx + aby * aby + abz * abz, bc = abx * acx + aby * acy + abz * acz, cc = acx * acx + acy * acy + acz * acz;
    // A face drawn in to a line has no surface of its own: its neighbours hold the line.
    if (!(bb * cc - bc * bc > 1e-12 * bb * cc)) continue;
    const lo = [Math.min(ax, ax + abx, ax + acx), Math.min(ay, ay + aby, ay + acy), Math.min(az, az + abz, az + acz)], hi = [Math.max(ax, ax + abx, ax + acx), Math.max(ay, ay + aby, ay + acy), Math.max(az, az + abz, az + acz)];
    const from = lo.map((v, c) => Math.max(0, Math.floor((v - o[c]) / h) - BAND)), to = hi.map((v, c) => Math.min(n[c] - 1, Math.ceil((v - o[c]) / h) + BAND));
    for (let k = from[2]; k <= to[2]; k++) for (let j = from[1]; j <= to[1]; j++) for (let i = from[0]; i <= to[0]; i++) {
      // The nearest point of the triangle (Ericson): a corner, an edge or the face.
      const px = o[0] + i * h - ax, py = o[1] + j * h - ay, pz = o[2] + k * h - az, d1 = abx * px + aby * py + abz * pz, d2 = acx * px + acy * py + acz * pz;
      let v = 0, w = 0;
      if (!(d1 <= 0 && d2 <= 0)) {
        const d3 = d1 - bb, d4 = d2 - bc, d5 = d1 - bc, d6 = d2 - cc, vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
        if (d3 >= 0 && d4 <= d3) v = 1;
        else if (vc <= 0 && d1 >= 0 && d3 <= 0) v = d1 / (d1 - d3);
        else if (d6 >= 0 && d5 <= d6) w = 1;
        else if (vb <= 0 && d2 >= 0 && d6 <= 0) w = d2 / (d2 - d6);
        else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + d5 - d6); v = 1 - w; }
        else { const all = va + vb + vc; if (all > 0) { v = vb / all; w = vc / all; } }
      }
      const gap = Math.hypot(px - abx * v - acx * w, py - aby * v - acy * w, pz - abz * v - acz * w), at = (k * ny + j) * nx + i;
      if (gap < far[at]) far[at] = gap;
    }
  }
  // Only what lies within the band is surely the nearest face's; the rest is carried outwards.
  for (let k = 0; k < far.length; k++) if (far[k] > BAND * h) far[k] = Infinity;
  const steps = [];
  for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (c < 0 || (c === 0 && (b < 0 || (b === 0 && a < 0)))) steps.push([a, b, c, h * Math.hypot(a, b, c)]);
  for (let round = 0; round < 2; round++) for (const way of [1, -1]) {
    for (let q = 0; q < far.length; q++) {
      const at = way > 0 ? q : far.length - 1 - q, i = at % nx, j = Math.floor(at / nx) % ny, k = Math.floor(at / (nx * ny));
      let least = far[at];
      for (const [a, b, c, len] of steps) {
        const u = i + a * way, v = j + b * way, w = k + c * way;
        if (u < 0 || u >= nx || v < 0 || v >= ny || w < 0 || w >= nz) continue;
        const through = far[(w * ny + v) * nx + u] + len;
        if (through < least) least = through;
      }
      far[at] = least;
    }
  }
  const thick = .6 * h;
  // Between the nodes, and past the grid's edge by how far past it the point lies.
  const d = (x, y, z) => {
    let gx = (x - o[0]) / h, gy = (y - o[1]) / h, gz = (z - o[2]) / h, past = 0;
    if (gx < 0) { past += gx * gx; gx = 0; } else if (gx > nx - 1) { past += (gx - nx + 1) ** 2; gx = nx - 1; }
    if (gy < 0) { past += gy * gy; gy = 0; } else if (gy > ny - 1) { past += (gy - ny + 1) ** 2; gy = ny - 1; }
    if (gz < 0) { past += gz * gz; gz = 0; } else if (gz > nz - 1) { past += (gz - nz + 1) ** 2; gz = nz - 1; }
    const i = Math.min(nx - 2, Math.floor(gx)), j = Math.min(ny - 2, Math.floor(gy)), k = Math.min(nz - 2, Math.floor(gz)), u = gx - i, v = gy - j, w = gz - k, at = (k * ny + j) * nx + i, up = at + nx * ny;
    const low = (far[at] * (1 - u) + far[at + 1] * u) * (1 - v) + (far[at + nx] * (1 - u) + far[at + nx + 1] * u) * v, high = (far[up] * (1 - u) + far[up + 1] * u) * (1 - v) + (far[up + nx] * (1 - u) + far[up + nx + 1] * u) * v;
    const off = low * (1 - w) + high * w + Math.sqrt(past) * h;
    return off - thick * Math.max(0, Math.min(1, (3 * thick - off) / (2 * thick)));
  };
  return { d, cell: h, thick };
}

// `faces` is a mojulo face list; the rest is what standSolid takes. `matters` gives a group its own
// matter by name. A face list is often written already coloured: with `fills: true` each face's
// own `fill` is its matter, and with `fills: 'piece'` each joined piece takes one matter, that of
// its best-lit faces (or of a larger piece near it in value), which is the way to read a list
// that was written already lit: where the light fell full on a face its fill is nearly its matter.
// `crease` is the turn between two faces, in degrees, past which they are two surfaces. `cells`
// is how finely the stand-in for the light is read.
export function standFaces(scene, faces, { at = [0, 10], turn = 0, size = 1, lift = 0, albedo = '#888888', matters = {}, fills = false, name = '', shadow = true, crease = 40, cells = 96, hand } = {}) {
  if (!Array.isArray(at) || !(at[1] > 0) || !Number.isFinite(at[0]) || !Number.isFinite(turn) || !(size > 0) || !Number.isFinite(lift) || !(crease >= 0 && crease <= 180) ||
      !Number.isInteger(cells) || cells < 8 || cells > 192 || ![false, true, 'piece'].includes(fills)) throw Error("mesh: a mesh takes faces, at [x, distance], a turn, a size above 0, a crease of 0 to 180 degrees, 8 to 192 cells and fills of true or 'piece'");
  const how = readHand(hand), cuts = how.planes ? planeSet(how.planes) : null;
  const mesh = readFaces(faces, hand === undefined ? {} : { hand, across: size * scene.focal / at[1] }), { points, runs, area, group, names } = mesh;
  const { W, H, scale, w, horizon, eye, focal, dist, owner, thin } = scene, cx = w / 2, nv = points.length / 3;
  const base = matter(albedo), a = turn * Math.PI / 180, co = Math.cos(a), si = Math.sin(a);
  // Every point in the world (x right, y up, z away) and on the plate.
  const world = new Float64Array(3 * nv), sx = new Float64Array(nv), sy = new Float64Array(nv), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let v = 0; v < nv; v++) {
    const lx = points[3 * v], ly = points[3 * v + 1], X = at[0] - (co * lx - si * ly) * size, Y = lift + points[3 * v + 2] * size, Z = at[1] - (si * lx + co * ly) * size;
    world[3 * v] = X; world[3 * v + 1] = Y; world[3 * v + 2] = Z;
    sx[v] = (cx + focal * X / Z) * scale; sy[v] = (horizon + focal * (eye - Y) / Z) * scale;
    for (let c = 0; c < 3; c++) { if (world[3 * v + c] < lo[c]) lo[c] = world[3 * v + c]; if (world[3 * v + c] > hi[c]) hi[c] = world[3 * v + c]; }
  }
  if (!(lo[2] > .05)) throw Error('mesh: a mesh stands wholly in front of the eye');
  // Which way each corner of each face looks: the faces about its point that turn from this one
  // by less than the crease, each by its size.
  const start = new Int32Array(runs.length + 1), unit = new Float64Array(area.length), count = new Int32Array(nv + 1);
  runs.forEach((run, f) => {
    start[f + 1] = start[f] + run.length;
    const l = Math.hypot(area[3 * f], area[3 * f + 1], area[3 * f + 2]) || 1;
    for (let c = 0; c < 3; c++) unit[3 * f + c] = area[3 * f + c] / l;
    for (const v of run) count[v + 1]++;
  });
  for (let v = 0; v < nv; v++) count[v + 1] += count[v];
  const about = new Int32Array(count[nv]), filled = count.slice(0, nv);
  runs.forEach((run, f) => { for (const v of run) about[filled[v]++] = f; });
  const looks = new Float64Array(3 * start[runs.length]), turnOf = Math.cos(crease * Math.PI / 180) - 1e-9;
  runs.forEach((run, f) => {
    const ux = unit[3 * f], uy = unit[3 * f + 1], uz = unit[3 * f + 2];
    run.forEach((v, n) => {
      let x = 0, y = 0, z = 0;
      for (let q = count[v]; q < count[v + 1]; q++) {
        const g = about[q];
        if (g !== f && ux * unit[3 * g] + uy * unit[3 * g + 1] + uz * unit[3 * g + 2] < turnOf) continue;
        x += area[3 * g]; y += area[3 * g + 1]; z += area[3 * g + 2];
      }
      const l = Math.hypot(x, y, z), k = 3 * (start[f] + n);
      if (l > 1e-12) { looks[k] = x / l; looks[k + 1] = y / l; looks[k + 2] = z / l; } else { looks[k] = ux; looks[k + 1] = uy; looks[k + 2] = uz; }
    });
  });
  // The groups a list names keep their names on the plate, as a solid's parts do.
  const id = 3 + scene.standers.length;
  scene.part ??= new Uint16Array(W * H); scene.parts ??= [];
  const first = scene.parts.length, tints = names.map(g => matters[g] ? matter(matters[g]) : base), own = new Map();
  for (const g of names) scene.parts.push({ thing: id, name: g });
  const said = hex => { if (!own.has(hex)) own.set(hex, matter(hex)); return own.get(hex); }, ofPiece = [];
  if (fills === 'piece') {
    const each = Array.from({ length: mesh.pieces }, () => []);
    mesh.fills.forEach((hex, f) => { if (hex) each[mesh.piece[f]].push(hex); });
    const weight = hex => { const m = said(hex); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; };
    for (const list of each) ofPiece.push(list.length ? list.sort((p, q) => weight(p) - weight(q) || (p < q ? -1 : p > q ? 1 : 0))[Math.floor(.9 * (list.length - 1))] : null);
    // Pieces of one coat differ only by how each was lit: a piece takes the matter of the largest
    // piece it is near in value, so two skins lying one over the other do not show as stripes.
    const order = each.map((list, n) => n).filter(n => ofPiece[n]).sort((p, q) => each[q].length - each[p].length || p - q);
    order.forEach((n, at) => { for (const big of order.slice(0, at)) { const r = weight(ofPiece[n]) / weight(ofPiece[big]); if (r > 1 / 1.4 && r < 1.4) { ofPiece[n] = ofPiece[big]; break; } } });
    for (let n = 0; n < ofPiece.length; n++) if (ofPiece[n]) ofPiece[n] = said(ofPiece[n]);
  }
  // A mesh's faces are flat and its light is rounded, so the plate keeps both: the drawing asks
  // how each surface truly lies, the light how it is meant to turn.
  scene.lie ??= scene.normal.slice();
  let i0 = W, j0 = H, i1 = -1, j1 = -1;
  for (let v = 0; v < nv; v++) { i0 = Math.min(i0, Math.floor(sx[v])); i1 = Math.max(i1, Math.ceil(sx[v])); j0 = Math.min(j0, Math.floor(sy[v])); j1 = Math.max(j1, Math.ceil(sy[v])); }
  i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(W - 1, i1); j1 = Math.min(H - 1, j1);
  const mw = Math.max(0, i1 - i0 + 1), mh = Math.max(0, j1 - j0 + 1), mask = new Uint8Array(mw * mh);
  runs.forEach((run, f) => {
    const ux = unit[3 * f], uy = unit[3 * f + 1], uz = unit[3 * f + 2];
    // The face as the world has it, and whether it shows the eye its front. Seen from behind it
    // shows its other side: in a closed body a nearer face covers it, and through the open end
    // of a shell the eye sees the inside and not a hole.
    let fx = -(co * ux - si * uy), fy = uz, fz = -(si * ux + co * uy), mx = 0, my = 0, mz = 0, side = 1;
    for (const v of run) { mx += world[3 * v]; my += world[3 * v + 1]; mz += world[3 * v + 2]; }
    if (fx * mx / run.length + fy * (my / run.length - eye) + fz * mz / run.length >= 0) {
      side = -1; fx = -fx; fy = -fy; fz = -fz;
    }
    let tint = group[f] < 0 ? base : tints[group[f]];
    if (fills === true && mesh.fills[f]) tint = said(mesh.fills[f]);
    else if (fills === 'piece' && ofPiece[mesh.piece[f]]) tint = ofPiece[mesh.piece[f]];
    const part = group[f] < 0 ? 0 : first + group[f] + 1;
    for (let q = 1; q + 1 < run.length; q++) {
      const A = run[0], B = run[q], C = run[q + 1], ax = sx[A], ay = sy[A], bx = sx[B], by = sy[B], qx = sx[C], qy = sy[C], whole = (bx - ax) * (qy - ay) - (by - ay) * (qx - ax);
      if (Math.abs(whole) < 1e-9) continue;
      const za = 1 / world[3 * A + 2], zb = 1 / world[3 * B + 2], zc = 1 / world[3 * C + 2], ka = 3 * start[f], kb = 3 * (start[f] + q), kc = kb + 3;
      const left = Math.max(i0, Math.ceil(Math.min(ax, bx, qx) - .5)), right = Math.min(i1, Math.floor(Math.max(ax, bx, qx) - .5)), top = Math.max(j0, Math.ceil(Math.min(ay, by, qy) - .5)), bottom = Math.min(j1, Math.floor(Math.max(ay, by, qy) - .5));
      for (let j = top; j <= bottom; j++) for (let i = left; i <= right; i++) {
        const px = i + .5, py = j + .5, wa = ((bx - px) * (qy - py) - (by - py) * (qx - px)) / whole, wb = ((qx - px) * (ay - py) - (qy - py) * (ax - px)) / whole, wc = 1 - wa - wb;
        if (wa < -1e-7 || wb < -1e-7 || wc < -1e-7) continue;
        // Distance runs evenly down the sheet as its inverse, and so does whatever rides on it.
        const iz = wa * za + wb * zb + wc * zc, Z = 1 / iz, k = j * W + i;
        if (!(Z < dist[k])) continue;
        const ua = wa * za * Z, ub = wb * zb * Z, uc = wc * zc * Z;
        let gx = (looks[ka] * ua + looks[kb] * ub + looks[kc] * uc) * side, gy = (looks[ka + 1] * ua + looks[kb + 1] * ub + looks[kc + 1] * uc) * side, gz = (looks[ka + 2] * ua + looks[kb + 2] * ub + looks[kc + 2] * uc) * side;
        const gl = Math.hypot(gx, gy, gz);
        if (gl > 1e-9) { gx /= gl; gy /= gl; gz /= gl; } else { gx = ux * side; gy = uy * side; gz = uz * side; }
        if (cuts) {
          // Cut to the nearest plane the hand allows, in the mesh's own axes.
          let best = -Infinity, to = cuts[0];
          for (const c of cuts) { const along = c[0] * gx + c[1] * gy + c[2] * gz; if (along > best + 1e-9) { best = along; to = c; } }
          gx = to[0]; gy = to[1]; gz = to[2];
        }
        const nk = 3 * k;
        scene.lie[nk] = fx; scene.lie[nk + 1] = fy; scene.lie[nk + 2] = fz;
        scene.normal[nk] = -(co * gx - si * gy); scene.normal[nk + 1] = gz; scene.normal[nk + 2] = -(si * gx + co * gy);
        scene.albedo[nk] = tint[0]; scene.albedo[nk + 1] = tint[1]; scene.albedo[nk + 2] = tint[2];
        owner[k] = id; dist[k] = Z; thin[k] = 0; scene.part[k] = part;
        mask[(j - j0) * mw + i - i0] = 1;
      }
    }
  });
  const thing = { id, name, Z: at[1], x0: i0, y0: j0, mw, mh, mask, shadow: false, solid: true };
  scene.standers.push(thing);
  if (hand !== undefined) scene.hand = hand;
  // The stand-in answers the light. It lies a little off the faces, so the light asks from clear of it.
  const near = standIn(mesh, cells), pad = 3 * near.thick * size;
  const d = (X, Y, Z) => { const bx = at[0] - X, by = at[1] - Z; return near.d((co * bx + si * by) / size, (-si * bx + co * by) / size, (Y - lift) / size) * size; };
  castAs(scene, { id, d, lo: lo.map(v => v - pad), hi: hi.map(v => v + pad), care: .8, casts: Boolean(shadow), skin: 1.5 * near.thick * size });
  return thing;
}

/**
 * land-field — a level's land as a field, for an engine that builds its own terrain (Unreal's Landscape) where the
 * handoff's default hands the land's polygons (scene/handoff.js landParts).
 *
 * The field is read off the form render's land and nothing else (gen-7, form/land-read.js formPayload: the handoff's
 * era, scene/handoff.js HANDOFF_ERA): its ground's corners, the layers they weigh, their solved colours, the trail's
 * mask and the layers' own atlas. No painted face, no setting of this file's own: a level with no form land (a painted
 * stage, a room, a town of streets) has no field.
 *
 *   landField(payload, { cell }) → null | { version, x0, y0, dx, nx, ny, z0, z1, heights, colour, grounds, weights, stands, water? }
 *     heights   Uint16Array, nx × ny, the row j at y0 + j·dx: 0 is z0, 65535 is z1 (metres, z up): the highest of the
 *               ground over each point. Under the rock, where no ground lies, the rock's own face where it leans
 *               enough to be read from above, sunk behind its relief's cut; a point with neither (under a sheer
 *               face, off the land) is filled from the lowest near it, so the terrain there stays inside the rock
 *     colour    Uint8Array, nx × ny × 3: each point's solved base (the corners' colours, sRGB), what a layer's tile
 *               modulates about its mean on the page
 *     grass     (a green land's) { cover, share, colour }: where its grass grows, a byte a point, and the blades' colour;
 *               no ground: what an engine scatters its own blades by
 *     grounds   [{ id, share, metres, mean, tint, colour }] the atlas's layers the land wears (form/land-read.js
 *               ATLAS_LAYERS): the four the corners weigh and the trail's `path`. `metres` a tile's span and `mean`
 *               its linear mean, the atlas's own; `tint` what its tile modulates: 'map' (the field's `colour`) or
 *               'own' (its `colour`, the trail's dirt); `colour` its mean over the land, for a reader with no map
 *     weights   { [id]: Uint8Array } a point's share of each ground, 0..255; a filled point is all rock
 *     stands    the land's parts the field stands for (FIELD_CLASSES); the others (a cliff's face under its relief,
 *               the boulders) stay polygons, set on the engine's terrain
 *     water     the still water's level (metres), where the land has one
 *   fieldAt(field, x, y) → metres | null;  fieldStandsForPart(key) → whether the field stands for a part of the land
 *   fieldFiles(field, dir) → { field, files }: the record an adapter writes into its handoff.json and the images beside
 *     it. `height.png` is 16-bit grey, `colour.png` RGB, each ground's weights 8-bit grey; every image has north (the
 *     greatest y) as its first row and x across, as a map is drawn. Each ground's tile (colour, normal and
 *     occlusion-roughness-height, cut from the land's atlas) is under `layers/`
 *   grey16Png, grey8Png(values, w, h) → Buffer
 *
 * What a field cannot hold: one height a point, so an overhang, a cave and a rock face stay the polygons they are.
 *
 * Pure: the land's own bytes and zlib's deflate; no clock, no dice.
 */
import zlib from 'node:zlib';
import { decodePng } from '../era/tone.js';
import { encodePng } from '../landscape/surface-textures.js';
import { ATLAS_LAYERS } from '../form/land-read.js';

export const LAND_FIELD = 'land-field/1';
/** How the land leaves in a handoff: its polygons (the default) or its field. */
export const HANDOFF_LANDS = Object.freeze(['mesh', 'field']);
/** The land's classes a field stands for (form/land-layers.js LAYER_OF, less the rock: a cliff and a boulder are form). */
export const FIELD_CLASSES = Object.freeze(['scree', 'soil', 'ground', 'trail', 'sand']);
/** The field's grid, metres a point; and how far (points) a point with no ground looks for the lowest ground near it. */
export const FIELD_CELL = 0.5, FIELD_FILL = 16;
/** The classes a field runs under and does not stand for (the rock); the least a face's normal leans up (its z) for the
 * field to follow it; how far under the face it runs (metres), and how fast it sinks from the ground's edge (metres a
 * point) to its depth behind a cliff's cut. */
export const FIELD_UNDER = Object.freeze(['rock', 'cliff']), FIELD_LEAN = 0.5, FIELD_SINK = 0.1, FIELD_EASE = 1.5;
/** The share of a green land's soil its undergrowth covers where the grass is whole (the page's 0.62, form-land.js). */
export const FIELD_UNDERGROWTH = 0.62;

const r5 = (v) => Math.round(v * 1e5) / 1e5;
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const hex = (L) => `#${L.map((v) => Math.round(Math.max(0, Math.min(1, srgb(v))) * 255).toString(16).padStart(2, '0')).join('')}`;
const bytes = (b64) => Buffer.from(b64, 'base64');

/** Whether the field stands for a part of the land, by its key (`soil`, `sand:under`) or its set's name. */
export function fieldStandsForPart(key) {
  return FIELD_CLASSES.includes(String(key).replace(/^form:land:/, '').split(/[:_]/)[0]);
}

export function landField(payload, { cell = FIELD_CELL } = {}) {
  const land = payload?.form?.land, L = land?.layers;
  if (!land || !L || !Array.isArray(land.ranges) || typeof land.pos !== 'string' || typeof land.spl !== 'string') return null;
  const parts = land.ranges.filter((R) => R.count && fieldStandsForPart(R.key));
  if (!parts.length) return null;
  const pb = bytes(land.pos), POS = new Float32Array(pb.buffer.slice(pb.byteOffset, pb.byteOffset + pb.byteLength)), C7 = bytes(land.c7), SPL = bytes(land.spl);
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const R of parts) for (let v = R.start; v < R.start + R.count; v++) { const x = POS[v * 3], y = POS[v * 3 + 1]; if (x < xa) xa = x; if (x > xb) xb = x; if (y < ya) ya = y; if (y > yb) yb = y; }
  const x0 = Math.floor(xa / cell) * cell, y0 = Math.floor(ya / cell) * cell, nx = Math.ceil((xb - x0) / cell) + 1, ny = Math.ceil((yb - y0) / cell) + 1, n = nx * ny;
  // the ground over each point: the highest of the triangles over it, its corners' weights and colours with it
  const Z = new Float32Array(n).fill(NaN), W4 = new Float32Array(n * 4), COL = new Uint8Array(n * 3);
  const over = (ranges, take) => { for (const R of ranges) for (let t = R.start; t + 2 < R.start + R.count; t += 3) {
    const ax = POS[t * 3], ay = POS[t * 3 + 1], bx = POS[t * 3 + 3], by = POS[t * 3 + 4], cx = POS[t * 3 + 6], cy = POS[t * 3 + 7], den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-9) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / cell)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - x0) / cell));
    const j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - y0) / cell)), j1 = Math.min(ny - 1, Math.floor((Math.max(ay, by, cy) - y0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = x0 + i * cell, y = y0 + j * cell, u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / den, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / den, w = 1 - u - v;
      if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
      take(j * nx + i, t, u, v, w, u * POS[t * 3 + 2] + v * POS[t * 3 + 5] + w * POS[t * 3 + 8]);
    }
  } };
  const tint = (k, t, u, v, w) => { for (let c = 0; c < 3; c++) COL[k * 3 + c] = Math.round(u * C7[t * 4 + c] + v * C7[t * 4 + 4 + c] + w * C7[t * 4 + 8 + c]); };
  over(parts, (k, t, u, v, w, z) => {
    if (Z[k] >= z) return;
    Z[k] = z; tint(k, t, u, v, w);
    for (let c = 0; c < 4; c++) W4[k * 4 + c] = u * SPL[t * 4 + c] + v * SPL[t * 4 + 4 + c] + w * SPL[t * 4 + 8 + c];
  });
  // under the rock, where no ground lies: the rock's own face where it can be read from above (FIELD_LEAN), sunk
  // behind what the relief cuts out of a cliff (the handoff cuts a face in along its normal by the relief's depth times
  // how steep it stands, scene/handoff.js reliefCut: so far down, at its slope) and FIELD_SINK more. The sinking grows
  // from the ground's edge (FIELD_EASE a point), where the cut's corners are held too: so the terrain meets the rock at
  // its foot without a gap, and runs inside it past that. Under a steeper face it is filled, below; all rock
  const covered = Uint8Array.from(Z, (z) => (Number.isNaN(z) ? 0 : 1)), under = new Uint8Array(n), deep = land.relief ? Math.max(0, land.relief.hi - land.relief.lo) : 0;
  const walk = (from) => {
    const d = new Int32Array(n).fill(-1), src = new Float32Array(n);
    let ring = [];
    for (let k = 0; k < n; k++) if (from(k)) { d[k] = 0; src[k] = Z[k]; ring.push(k); }
    for (let r = 1; ring.length; r++) {
      const next = [];
      for (const k of ring) { const i = k % nx, j = (k - i) / nx; for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) { if (a < 0 || b < 0 || a >= nx || b >= ny) continue; const q = b * nx + a; if (d[q] < 0) { d[q] = r; src[q] = src[k]; next.push(q); } else if (d[q] === r && src[k] < src[q]) src[q] = src[k]; } }
      ring = next;
    }
    return { d, src };
  };
  const edge = walk((k) => covered[k]).d, sst = (a, b, v) => { const q = Math.max(0, Math.min(1, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
  let last = -1, sink = -1;
  over(land.ranges.filter((R) => R.count && FIELD_UNDER.includes(R.key.split(':')[0])), (k, t, u, v, w, z) => {
    if (covered[k]) return;
    if (t !== last) {
      const e1 = [POS[t * 3 + 3] - POS[t * 3], POS[t * 3 + 4] - POS[t * 3 + 1], POS[t * 3 + 5] - POS[t * 3 + 2]], e2 = [POS[t * 3 + 6] - POS[t * 3], POS[t * 3 + 7] - POS[t * 3 + 1], POS[t * 3 + 8] - POS[t * 3 + 2]];
      const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nz = Math.abs(c[2]) / (Math.hypot(c[0], c[1], c[2]) || 1);
      last = t; sink = nz < FIELD_LEAN ? -1 : (deep * (1 - sst(0.5, 0.8, nz))) / nz;
    }
    if (sink < 0) return;
    const zu = z - FIELD_SINK - Math.min(sink, FIELD_EASE * Math.max(0, edge[k] - 1));
    if (under[k] && Z[k] <= zu) return;
    Z[k] = zu; under[k] = 1; tint(k, t, u, v, w);
  });
  // a point with neither: how far the nearest ground or rock is (a walk outward, a ring a step), then the lowest that
  // near; past FIELD_FILL, what the walk brought
  const has = (k) => covered[k] || under[k], { d: dist, src: near } = walk(has);
  const stone = hex(L.stoneBase ?? [0.5, 0.5, 0.5]), stoneRgb = [1, 3, 5].map((o) => parseInt(stone.slice(o, o + 2), 16));
  for (let k = 0; k < n; k++) {
    if (has(k)) continue;
    const i = k % nx, j = (k - i) / nx, r = dist[k] + 1;
    let lo = near[k];
    if (dist[k] <= FIELD_FILL) for (let b = Math.max(0, j - r); b <= Math.min(ny - 1, j + r); b++) for (let a = Math.max(0, i - r); a <= Math.min(nx - 1, i + r); a++) { const q = b * nx + a; if (has(q) && Z[q] < lo) lo = Z[q]; }
    Z[k] = lo;
    for (let c = 0; c < 3; c++) COL[k * 3 + c] = stoneRgb[c];
  }
  let z0 = Infinity, z1 = -Infinity;
  for (const v of Z) { if (v < z0) z0 = v; if (v > z1) z1 = v; }
  const span = Math.max(1e-6, z1 - z0), heights = Uint16Array.from(Z, (v) => Math.round(((v - z0) / span) * 65535));
  // the grounds: the four layers the corners weigh, and the trail's path over them by its mask (its weight in red)
  // (a green land: the undergrowth grows over its soil as the page lays it (channels/form-land.js: FIELD_UNDERGROWTH of
  // the soil, less where the grass is thin; the page's wander left out), and where its grass grows is a map of its own,
  // `grass`: no ground, what an engine scatters its blades by)
  const green = !!(L.green && L.underBase), Gm = land.grass ?? null, gpx = Gm ? bytes(Gm.px) : null;
  const grassAt = (x, y) => { if (!gpx) return green ? 1 : 0; const a = Math.round((x - Gm.origin[0]) / Gm.cell), b = Math.round((y - Gm.origin[1]) / Gm.cell); return a >= 0 && b >= 0 && a < Gm.size[0] && b < Gm.size[1] ? gpx[(b * Gm.size[0] + a) * 4 + 2] / 255 : 0; };
  const cover = gpx ? new Uint8Array(n) : null;
  const ids = [...ATLAS_LAYERS.slice(0, 4), 'path', ...(green ? ['undergrowth'] : [])], weights = Object.fromEntries(ids.map((id) => [id, new Uint8Array(n)]));
  const Pm = land.path, mask = Pm ? bytes(Pm.px) : null, sum = ids.map(() => 0), tone = ids.map(() => [0, 0, 0]);
  let on = 0;
  for (let k = 0; k < n; k++) {
    if (!covered[k]) { weights.rock[k] = 255; continue; }
    const i = k % nx, j = (k - i) / nx;
    let p = 0;
    if (mask) { const a = Math.round((x0 + i * cell - Pm.origin[0]) / Pm.cell), b = Math.round((y0 + j * cell - Pm.origin[1]) / Pm.cell); if (a >= 0 && b >= 0 && a < Pm.size[0] && b < Pm.size[1]) p = mask[(b * Pm.size[0] + a) * 4] / 255; }
    const t = W4[k * 4] + W4[k * 4 + 1] + W4[k * 4 + 2] + W4[k * 4 + 3] || 1, w = [0, 1, 2, 3].map((c) => (W4[k * 4 + c] / t) * (1 - p));
    w.push(p); on++;
    if (green) { const g = grassAt(x0 + i * cell, y0 + j * cell), u = w[2] * FIELD_UNDERGROWTH * (0.6 + 0.4 * g); w[2] -= u; w.push(u); if (cover) cover[k] = Math.round(g * (1 - p) * 255); }
    w.forEach((v, s) => { weights[ids[s]][k] = Math.round(v * 255); sum[s] += v; for (let c = 0; c < 3; c++) tone[s][c] += v * lin(COL[k * 3 + c] / 255); });
  }
  const grounds = ids.map((id, s) => {
    const li = ATLAS_LAYERS.indexOf(id), own = id === 'path' || id === 'undergrowth';
    return { id, share: on ? r5(sum[s] / on) : 0, metres: L.tile[li], mean: L.mean[li], tint: own ? 'own' : 'map',
      colour: id === 'path' ? hex(L.pathBase) : id === 'undergrowth' ? hex(L.underBase) : sum[s] > 0 ? hex(tone[s].map((v) => v / sum[s])) : stone };
  });
  return { version: LAND_FIELD, x0: r5(x0), y0: r5(y0), dx: cell, nx, ny, z0: r5(z0), z1: r5(z1), heights, colour: COL, grounds, weights,
    stands: parts.map((R) => R.key), ...(Number.isFinite(land.waterZ) ? { water: r5(land.waterZ) } : {}),
    ...(cover ? { grass: { cover, share: r5(cover.reduce((t, v) => t + v, 0) / 255 / n), colour: hex(Gm.base) } } : {}),
    // (the atlas the grounds' tiles are cut from: the land's own, read when the files are written)
    atlas: { base: L.base, normal: L.normal, orm: L.orm, size: L.size } };
}

/** The field's height (metres) at a point, between its grid's points; null off the grid. */
export function fieldAt(F, x, y) {
  const u = (x - F.x0) / F.dx, v = (y - F.y0) / F.dx;
  if (u < 0 || v < 0 || u > F.nx - 1 || v > F.ny - 1) return null;
  const i = Math.min(F.nx - 2, Math.floor(u)), j = Math.min(F.ny - 2, Math.floor(v)), a = u - i, b = v - j, m = (k) => F.z0 + (F.heights[k] / 65535) * (F.z1 - F.z0);
  return m(j * F.nx + i) * (1 - a) * (1 - b) + m(j * F.nx + i + 1) * a * (1 - b) + m((j + 1) * F.nx + i) * (1 - a) * b + m((j + 1) * F.nx + i + 1) * a * b;
}

const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcTable[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const t = Buffer.from(type, 'latin1'), len = Buffer.alloc(4), sum = Buffer.alloc(4); len.writeUInt32BE(data.length); sum.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, sum]); };
function greyPng(rows, w, h, depth) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = depth; head[9] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
// (north first: the image's row r is the grid's row h - 1 - r)
export function grey16Png(values, w, h) {
  const rows = Buffer.alloc(h * (1 + w * 2));
  for (let r = 0; r < h; r++) for (let i = 0; i < w; i++) rows.writeUInt16BE(values[(h - 1 - r) * w + i], r * (1 + w * 2) + 1 + i * 2);
  return greyPng(rows, w, h, 16);
}
export function grey8Png(values, w, h) {
  const rows = Buffer.alloc(h * (1 + w));
  for (let r = 0; r < h; r++) for (let i = 0; i < w; i++) rows[r * (1 + w) + 1 + i] = values[(h - 1 - r) * w + i];
  return greyPng(rows, w, h, 8);
}

// a layer's cell of the land's atlas (form/land-read.js layerAtlas: three across, ATLAS_LAYERS' order) → an RGB PNG
function atlasCell(img, li, size) {
  const ox = (li % 3) * size, oy = Math.floor(li / 3) * size, out = Buffer.alloc(size * size * 3);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) for (let c = 0; c < 3; c++) out[(j * size + i) * 3 + c] = img.px[((oy + j) * img.W + ox + i) * 4 + c];
  return encodePng(out, size, size);
}

export function fieldFiles(F, dir) {
  const { heights, weights, grounds, colour, atlas, grass, stones, ...head } = F, files = [{ file: `${dir}/height.png`, data: grey16Png(heights, F.nx, F.ny) }];
  // (the solved bases, north first as every image of the field's)
  const rows = Buffer.alloc(F.nx * F.ny * 3);
  for (let r = 0; r < F.ny; r++) Buffer.from(colour.buffer, colour.byteOffset + (F.ny - 1 - r) * F.nx * 3, F.nx * 3).copy(rows, r * F.nx * 3);
  files.push({ file: `${dir}/colour.png`, data: encodePng(rows, F.nx, F.ny) });
  const img = Object.fromEntries(['base', 'normal', 'orm'].map((k) => [k, decodePng(atlas[k])]));
  // (a ground the land has none of writes no image)
  const laid = grounds.filter((G) => G.share > 0).map((G) => {
    const file = `${dir}/${G.id}.png`, li = ATLAS_LAYERS.indexOf(G.id), at = (k) => `${dir}/layers/${G.id}_${k}.png`;
    files.push({ file, data: grey8Png(weights[G.id], F.nx, F.ny) });
    // (its tile: three images a ground, repeated every `metres`; the orm's blue is the tile's height)
    for (const k of ['base', 'normal', 'orm']) files.push({ file: at(k), data: atlasCell(img[k], li, atlas.size) });
    return { ...G, weights: file, layer: { metres: G.metres, size: atlas.size, mean: G.mean, base: at('base'), normal: at('normal'), orm: at('orm') } };
  });
  // (where the grass grows, 0 none to 255 whole: an engine's own blades are scattered by it)
  if (grass) files.push({ file: `${dir}/grass.png`, data: grey8Png(grass.cover, F.nx, F.ny) });
  // (where an engine scatters the stones, `stones.maps`: a byte a point for each thing a stone lies by)
  const strewn = stones?.maps ? { ...stones, maps: Object.fromEntries(Object.entries(stones.maps).map(([by, px]) => { const file = `${dir}/stones_${by}.png`; files.push({ file, data: grey8Png(px, F.nx, F.ny) }); return [by, file]; })) } : stones;
  return { field: { ...head, rows: 'north-first', height: `${dir}/height.png`, colour: `${dir}/colour.png`, grounds: laid, ...(grass ? { grass: { cover: `${dir}/grass.png`, share: grass.share, colour: grass.colour } } : {}), ...(strewn ? { stones: strewn } : {}) }, files };
}

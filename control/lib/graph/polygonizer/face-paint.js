/**
 * face-paint — the anime head's PAINTED FACE: its eyes, lashes, lids, brows, nose
 * line and mouth drawn into a texture on a smooth face, in place of the feature slabs, the way a toon game paints a face. Half of the painterly look (`painterly: true` on an anime hero); the other half is the
 * soft ramp (station-loft-shade.js characterLitPieces, `light.soft`).
 *
 * The features are the head's own: buildAnime (anime-form.js, `paint`) still builds every feature from the graphic face's
 * words, into its own part, and here each part's triangles are projected onto the face's front plane (the studio frame
 * with the head's pitch undone: x right, y up) and kept as the painter's LAYERS. So a painted face places every feature
 * where the slab face does, by construction, and every sculpt word moves the paint as it moved the slab.
 *
 *   FACE_PAINT_WINDOW            the face's front plane in studio units that the texture covers
 *   texOf([x, y])                a point on that plane → texture [s, t] (t up)
 *   paintLayers(parts, project)  the feature parts (studio xyz, flat arrays) → [{ kind, tris }] (quantized [s, t])
 *   faceTexture(paint, palette)  the PNG for a face part's `paint` under its palette: { key, url } (memoized by key)
 *   facePaintOf(mesh, palette)   the painted face on a compiled mesh, for the World faces (characterLitFaces `paint`)
 *   facePaintDense(target)       whether the hero's target keeps the face's full lattice (a close-up's tier)
 *
 * The texture is painted on read from the layers the recipe stores (never stored itself): the skin's base colour
 * everywhere (so an unpainted face of the same skin meets it without a seam), a blush under each eye, then the layers in
 * the slabs' own stacking: the white, its lid shadow, the iris graded dark at the top and light at the bottom with a
 * darker rim, the pupil, the catchlight, the lower rim, the lid and the lash, the brow, the nose line and the mouth.
 * Drawn at three samples a texel each way and averaged. Pure JS, deterministic: the same layers and palette give the
 * same bytes.
 */
import { encodePng } from '../landscape/surface-textures.js';
import { readTarget, DEFAULT_TARGET } from '../era/target.js';
import { tierOf, DENSE_TIERS } from '../era/cast-spend.js';

/** the face's front plane the texture covers (studio units: the lattice's u spans about ±0.8, its y about −1.05…1.2) */
export const FACE_PAINT_WINDOW = Object.freeze({ x: Object.freeze([-1.1, 1.1]), y: Object.freeze([-1.2, 1.0]) });
/** the texture's side in texels */
export const FACE_PAINT_SIZE = 512;
/** the tiers (era/cast-spend.js) a painted face keeps the full lattice at: a close-up, 4K; below them the face's skin is
 * the thinned lattice (anime-form.js `paint`), its features being paint */
export const FACE_PAINT_DENSE_TIERS = DENSE_TIERS;
/** whether a hero drawn for `target` (a target spec, or none: the default, 1080p third-person) wears the dense lattice */
export const facePaintDense = (target) => FACE_PAINT_DENSE_TIERS.includes(tierOf(readTarget(target ?? DEFAULT_TARGET).figurePx).id);
/** the layers' quantum (texture units × Q, integers) */
const Q = 4096;
/** the feature parts buildAnime builds for the painter, in painting order */
export const PAINT_KINDS = Object.freeze(['noseUnder', 'sclera', 'iris', 'pupil', 'catch', 'ink', 'lid', 'brow', 'nose', 'mouth']);

const W = FACE_PAINT_WINDOW;
export const texOf = ([x, y]) => [(x - W.x[0]) / (W.x[1] - W.x[0]), (y - W.y[0]) / (W.y[1] - W.y[0])];

/** The feature parts (flat xyz arrays, studio units) projected by `project(p) → [x, y]` onto the front plane: the
 * layers in PAINT_KINDS order, each `{ kind, tris }` (tris: flat [s, t] × 3 per triangle, × Q, integers); the nose's
 * underside carries the width dial (`noseWidth`), which sets how dark it is painted. */
export function paintLayers(parts, project, { eyeStyle, mouthShape, noseWidth, noseProfile, modern = false, soft = false } = {}) {
  const out = [];
  for (const kind of PAINT_KINDS) {
    const a = parts[kind]; if (!a?.length) continue;
    const tris = [];
    for (let i = 0; i + 8 < a.length; i += 9) for (let k = 0; k < 3; k++) { const [s, t] = texOf(project([a[i + 3 * k], a[i + 3 * k + 1], a[i + 3 * k + 2]])); tris.push(Math.round(s * Q), Math.round(t * Q)); }
    out.push({ kind, tris, ...(eyeStyle && kind === 'iris' ? { eyeStyle } : {}), ...(kind === 'mouth' && mouthShape ? { mouthShape } : {}), ...(soft && (kind === 'sclera' || kind === 'noseUnder') ? { soft: true } : {}), ...(modern && kind === 'iris' ? { modern: true } : {}), ...(kind === 'noseUnder' && noseProfile ? { profile: noseProfile } : {}), ...(kind === 'noseUnder' && Number.isFinite(noseWidth) ? { width: noseWidth } : {}) });
  }
  return out;
}

// ─── on the compiled mesh ──────────────────────────────────────────────────
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const toHex = (c) => `#${c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0')).join('')}`;

/**
 * The painted face on a compiled layered mesh, or null when no part carries `paint`: `{ key, url, painted(fi), uvAt(ref),
 * light(fill) }`. `painted(fi)`: the mesh face is one the texture covers; `uvAt(ref)`: a piece's corner (a vertex, a point
 * on an edge, a point inside a face, a ring's centroid: characterLitPieces' refs) → its [s, t], interpolated the way its
 * position was; `light(fill)`: a painted face's baked colour as the LIGHT alone, the fill over the skin's base colour in
 * linear light (so the page's texel × colour gives the fill wherever the texture is the base: no seam with the unpainted
 * skin). One painted part per mesh (the anime head's `face`).
 */
export function facePaintOf(mesh, palette = {}) {
  const entry = Object.entries(mesh.parts || {}).find(([, p]) => p?.paint?.layers);
  if (!entry) return null;
  const [name, part] = entry, P = part.paint, { key, url } = faceTexture(P, palette);
  const faces = new Set(P.faces.map((f) => `${name}/${f}`)), uv = new Map();
  mesh.vertices.forEach((_, vi) => { const id = mesh.pointIds?.[vi]; if (id?.startsWith(`${name}/`)) { const t = P.uv[id.slice(name.length + 1)]; if (t) uv.set(vi, t); } });
  const fis = new Set(); mesh.faces.forEach((_, fi) => { if (faces.has(mesh.faceIds?.[fi]) && mesh.faces[fi].every((v) => uv.has(v))) fis.add(fi); });
  const base = hex3(typeof palette.Skin === 'string' ? palette.Skin : '#d9a77e').map(lin);
  const uvAt = (r) => {
    if (r.vi !== undefined) return uv.get(r.vi);
    if (r.bary) return r.bary.reduce((s, [vi, w]) => { const t = uv.get(vi); return [s[0] + t[0] * w, s[1] + t[1] * w]; }, [0, 0]);
    if (r.mix) { const m = r.mix.map(uvAt); return [m.reduce((s, t) => s + t[0], 0) / m.length, m.reduce((s, t) => s + t[1], 0) / m.length]; }
    const a = uv.get(r.a), b = uv.get(r.b); return [a[0] + (b[0] - a[0]) * r.s, a[1] + (b[1] - a[1]) * r.s];
  };
  const lights = new Map();
  const light = (fill) => { let h = lights.get(fill); if (!h) lights.set(fill, h = toHex(hex3(fill).map((c, i) => srgb(Math.min(1, lin(c) / Math.max(1e-6, base[i])))))); return h; };
  return { key, url, painted: (fi) => fis.has(fi), uvAt, light };
}

// ─── colour ────────────────────────────────────────────────────────────────
const hex3 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const mul = (a, k) => a.map((x, i) => x * (Array.isArray(k) ? k[i] : k));
const lift = (a, k) => a.map((x) => x + (1 - x) * k);

/** the painted brow's colour (`#rrggbb`): the palette's `Brow`, else the hair's taken toward the ink — the painter's and
 * the brow part's that draws it over the fringe (anime-head, paint mode) */
export function paintedBrow(pal = {}) {
  const ok = (k, d) => (typeof pal[k] === 'string' && /^#[0-9a-f]{6}$/i.test(pal[k]) ? pal[k] : d);
  if (ok('Brow', null)) return pal.Brow;
  return toHex(mix(hex3(ok('Hair', '#3b291e')), hex3(ok('Ink', '#16181c')), 0.45));
}

/** the painter's swatches from the palette (sRGB 0..1) */
function swatches(pal) {
  const get = (k, d) => hex3(typeof pal[k] === 'string' && /^#[0-9a-f]{6}$/i.test(pal[k]) ? pal[k] : d);
  const skin = get('Skin', '#d9a77e'), ink = get('Ink', '#16181c'), hair = get('Hair', '#3b291e');
  return {
    skin, ink, sclera: get('Sclera', '#faf7eb'), iris: get('Iris', '#4d6b6e'), pupil: get('Pupil', '#12171a'), mouth: get('Mouth', '#3d2124'),
    // the brow in the hair's colour taken toward the ink (a painted brow is the hair's, never the lash's black)
    brow: typeof pal.Brow === 'string' ? get('Brow', '#000000') : mix(hair, ink, 0.45),
    // the lower rim lighter than the lash: the ink toward the skin
    rim: mix(ink, skin, 0.35),
    nose: mul(skin, [0.80, 0.70, 0.68]),
    // the nose's underside (the nose dials' width): a pointer's barely darker, a trapezoid's dark, as the Zelda still's
    under: (w) => mix(skin, mul(skin, [0.62, 0.45, 0.42]), 0.15 + 0.7 * w),
    blush: mix(skin, [0.96, 0.52, 0.48], 0.55),
  };
}

// ─── the painter ───────────────────────────────────────────────────────────
const SS = 3;   // samples per texel, each way
const MEMO = new Map(), MEMO_MAX = 16;

/** FNV-1a over a string: the texture's key (deterministic, no platform hash) */
function fnv(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

/** The PNG of a face part's `paint` ({ size?, layers }) under `palette`: `{ key, url }`, memoized by key. */
export function faceTexture(paint, palette = {}) {
  const size = paint.size ?? FACE_PAINT_SIZE, C = swatches(palette || {});
  const key = `facepaint-${fnv(JSON.stringify([size, C, paint.layers, ...(paint.eyeEffect ? [paint.eyeEffect] : []), ...(paint.marks ? [paint.marks] : [])]))}`;
  let url = MEMO.get(key);
  if (!url) {
    url = `data:image/png;base64,${encodePng(paintRgb(paint.layers, size, C, { eyeEffect: paint.eyeEffect, marks: paint.marks }), size, size).toString('base64')}`;
    if (MEMO.size >= MEMO_MAX) MEMO.delete(MEMO.keys().next().value);
    MEMO.set(key, url);
  }
  return { key, url };
}

// Each mouth triangle starts with a rim edge and ends at the fan centre.
// Trace those edges directly so a curved closed smile stays a thin stroke.
// Work in whole-face samples even when an atlas tile cuts through the lips.
function paintMouth({ tris, mouthShape, articulation }, C, N, set, left, right) {
  const top = new Float32Array(N).fill(Infinity), bottom = new Float32Array(N).fill(-Infinity);
  let lo = N, hi = 0, height = 0, floor = 0;
  for (let i = 0; i < tris.length; i += 6) {
    const x0 = tris[i] * N / Q, x1 = tris[i + 2] * N / Q;
    const y0 = (1 - tris[i + 1] / Q) * N, y1 = (1 - tris[i + 3] / Q) * N;
    const a = Math.max(0, Math.ceil(Math.min(x0, x1) - 0.5)), b = Math.min(N, Math.ceil(Math.max(x0, x1) - 0.5));
    lo = Math.min(lo, a); hi = Math.max(hi, b);
    for (let x = a; x < b; x++) {
      const y = y0 + (x + 0.5 - x0) / (x1 - x0) * (y1 - y0);
      top[x] = Math.min(top[x], y); bottom[x] = Math.max(bottom[x], y);
      height = Math.max(height, bottom[x] - top[x]); floor = Math.max(floor, y);
    }
  }
  const strength = { petal: 0.08, confident: 0.62, knowing: 0.32, firm: 0.24, pout: 0.12 }[mouthShape];
  const teeth = mix(C.sclera, C.skin, 0.14), tongue = mix(C.skin, [0.78, 0.26, 0.32], 0.72);
  const deep = mix(C.mouth, C.ink, 0.34), warm = mix(C.mouth, tongue, 0.39);
  const round = articulation === 'mouth.o' || articulation === 'mouth.u';
  const clench = articulation === 'mouth.clench';
  const open = height / N, exposure = round ? 0 : articulation === 'mouth.i' ? 1 : Math.min(1, Math.max(0, (open - 0.027) / 0.03));
  const band = articulation === 'mouth.i' ? 0.32 : articulation === 'mouth.shout' ? 0.18 : 0.132;
  for (let x = Math.max(left, lo); x < Math.min(right, hi); x++) {
    const u = (2 * x + 1 - hi - lo) / (hi - lo), h = bottom[x] - top[x];
    const rim = N * 0.0035;
    for (let y = Math.ceil(top[x] - 0.5); y + 0.5 < bottom[x]; y++) {
      const d = y + 0.5 - top[x], v = d / height;
      let colour = C.mouth;
      if (open > 0.013 && d > rim && d < h - rim) {
        colour = mix(deep, warm, v);
        if (v > 0.52 + 0.38 * u * u) colour = mix(warm, tongue, Math.min(1, (v - 0.52 - 0.38 * u * u) * 12));
        if (d < rim + exposure * height * (band - 0.21 * u * u)) colour = teeth;
        if (clench) colour = Math.abs(d / h - 0.58) < 0.043 ? mix(teeth, C.mouth, 0.34) : teeth;
      }
      set(x, y, colour);
    }
    const lip = 1 - (u / 0.34) ** 2;
    if (lip > 0 && open < 0.035) {
      const y0 = Math.round(floor + N * 0.021);
      const glint = mouthShape === 'knowing' ? 0.18 : 0.08;
      for (let y = 0; y < N * 0.005 * lip; y++) set(x, y0 - y - 2, lift(C.skin, glint * lip));
      for (let y = 0; y < N * 0.012 * lip; y++) set(x, y0 + y, mix(C.skin, C.nose, strength * lip));
    }
  }
}

/** the layers painted at SS × SS samples a texel and averaged: an RGB byte buffer, row 0 the top (t = 1). `rect`
 * ([x, y, w, h] in texels, y from the top) paints that window of the face alone, texel for texel the whole face's there;
 * `blush` (sclera triangles) places the blush from those eyes instead of the layers' own (a state's tile keeps the
 * neutral face's blush, so it meets the face around it without a seam). */
function paintRgb(layers, size, C, { rect = null, blush = null, eyeEffect = null, marks = null } = {}) {
  const N = size * SS, [rx0, ry0, rw, rh] = rect ? rect.map((v) => v * SS) : [0, 0, N, N], buf = new Float32Array(rw * rh * 3);
  for (let i = 0; i < rw * rh; i++) buf.set(C.skin, i * 3);
  // (sample space is the whole face's; the buffer holds the window: a sample outside it is skipped)
  const inside = (x, y) => x >= rx0 && y >= ry0 && x < rx0 + rw && y < ry0 + rh;
  const set = (x, y, c) => { if (inside(x, y)) buf.set(c, ((y - ry0) * rw + x - rx0) * 3); };
  const get = (x, y) => buf.subarray(((y - ry0) * rw + x - rx0) * 3, ((y - ry0) * rw + x - rx0) * 3 + 3);
  // a layer's triangles in sample space (x right, y down), each sample whose centre falls inside painted by `colour(x, y)`;
  // `mark` records the samples painted, `within` paints only samples another layer marked
  const marked = new Uint8Array(rw * rh);
  const fill = (tris, colour, { mark = false, within = false } = {}) => {
    for (let i = 0; i + 5 < tris.length; i += 6) {
      const P = [0, 2, 4].map((k) => [tris[i + k] / Q * N, (1 - tris[i + k + 1] / Q) * N]);
      const area = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]); if (!area) continue;
      const x0 = Math.max(rx0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0]))), x1 = Math.min(rx0 + rw - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0])));
      const y0 = Math.max(ry0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1]))), y1 = Math.min(ry0 + rh - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const X = x + 0.5, Y = y + 0.5;
        const w0 = ((P[1][0] - X) * (P[2][1] - Y) - (P[2][0] - X) * (P[1][1] - Y)) / area, w1 = ((P[2][0] - X) * (P[0][1] - Y) - (P[0][0] - X) * (P[2][1] - Y)) / area;
        if (w0 < 0 || w1 < 0 || w0 + w1 > 1) continue;
        const m = (y - ry0) * rw + x - rx0;
        if (within && !marked[m]) continue;
        if (mark) marked[m] = 1;
        set(x, y, colour(x, y));
      }
    }
  };
  // each eye's box (sample space) from a layer's triangles: left and right of the face's middle
  const boxes = (tris) => {
    const B = [null, null];
    for (let i = 0; i + 1 < tris.length; i += 2) {
      const x = tris[i] / Q * N, y = (1 - tris[i + 1] / Q) * N, side = x < N / 2 ? 0 : 1, b = B[side] || (B[side] = [Infinity, Infinity, -Infinity, -Infinity]);
      b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y);
    }
    return B;
  };
  const boxAt = (B, x) => B[x < N / 2 ? 0 : 1];
  const by = Object.fromEntries(layers.map((l) => [l.kind, l.tris]));
  // the BLUSH: a soft oval under each eye, toward the cheek (under the white's box), before the features
  const soft = layers.some((l) => l.kind === 'sclera' && l.soft);
  const whites = by.sclera ? boxes(by.sclera) : [null, null];
  for (const b of blush ? boxes(blush) : whites) {
    if (!b) continue;
    const cx = (b[0] + b[2]) / 2 + (b[0] < N / 2 ? -1 : 1) * 0.12 * (b[2] - b[0]), cy = b[3] + 0.55 * (b[3] - b[1]), rx = 0.62 * (b[2] - b[0]), ry = 0.32 * (b[2] - b[0]);
    for (let y = Math.max(ry0, Math.floor(cy - ry)); y < Math.min(ry0 + rh, Math.ceil(cy + ry)); y++) for (let x = Math.max(rx0, Math.floor(cx - rx)); x < Math.min(rx0 + rw, Math.ceil(cx + rx)); x++) {
      const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2; if (d >= 1) continue;
      const k = (soft ? 0.68 : 0.42) * (1 - d) * (1 - d); set(x, y, mix(get(x, y), C.blush, k));
    }
  }
  // Static ink belongs below the eyes and lips in every cropped animation tile.
  if (marks?.length) {
    const tones = {
      ink: C.ink, paint: hex3('#ae2747'), scar: mul(C.skin, [.83,.5,.49]),
      light: lift(C.skin,.42), freckles: mul(C.skin,[.7,.54,.51]), dot: C.ink,
    };
    for (const mark of marks) {
      const colour = mark.colour ? hex3(mark.colour) : tones[mark.tone];
      const tone = mark.colour && mark.tone === 'light' ? lift(colour,.55) : colour;
      fill(mark.tris, (x,y) => mark.opacity === 1 ? tone : mix(get(x,y), tone, mark.opacity));
    }
  }
  // the WHITE, shaded under the lid: its top third toward a cool shade
  // the nose's UNDERSIDE (anime-nose.js): its quad, darker by the width dial (the layer carries it)
  const under = layers.find((l) => l.kind === 'noseUnder');
  if (under?.profile) {
    const strength = { button: 0.65, wedge: 0.63, blade: 0.82, roman: 0.68 }[under.profile];
    const shade = mix(C.skin, C.nose, strength);
    fill(under.tris, () => shade);
  } else if (under?.soft && under.width === undefined) {
    // Read the underside in full atlas coordinates, even on a cropped tile.
    const xs = [], ys = [];
    for (let i = 0; i < under.tris.length; i += 2) {
      xs.push(under.tris[i] * N / Q); ys.push((1 - under.tris[i + 1] / Q) * N);
    }
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = Math.min(...ys);
    const w = Math.max(1, Math.max(...xs) - cx), h = Math.max(1, Math.max(...ys) - cy);
    const shade = mul(C.skin, [0.90, 0.67, 0.64]), tip = lift(C.skin, 0.23);
    for (let y = Math.max(ry0, Math.floor(cy - 2 * h)); y < Math.min(ry0 + rh, cy + 2 * h); y++) {
      for (let x = Math.max(rx0, Math.floor(cx - 2 * w)); x < Math.min(rx0 + rw, cx + 2 * w); x++) {
        const u = (x - cx) / w, v = (y - cy) / h;
        const amount = Math.max(0, 1 - 0.67 * u * u - 1.52 * (v - 0.30) ** 2);
        const glint = Math.max(0, 1 - 1.4 * u * u - 4 * (v + 0.54) ** 2);
        set(x, y, mix(mix(C.skin, shade, amount), tip, glint));
      }
    }
  } else if (under) fill(under.tris, () => C.under(under.width ?? 0.5));
  const eyeStyle = layers.find((l) => l.kind === 'iris')?.eyeStyle;
  const modern = layers.some((l) => l.kind === 'iris' && l.modern);
  const illustrated = modern && soft;
  // Trace the full aperture even when painting a cropped expression tile.
  // A column's first intersection with the white follows its upper eyelid.
  const top = illustrated ? new Float32Array(N).fill(Infinity) : null;
  if (top) {
    const t = by.sclera;
    for (let i = 0; i + 5 < t.length; i += 6) for (const j of [0, 2, 4]) {
      const a = i + j, b = i + (j + 2) % 6;
      const x0 = t[a] / Q * N, x1 = t[b] / Q * N;
      const end = Math.min(N, Math.max(x0, x1) - 0.5);
      for (let x = Math.max(0, Math.ceil(Math.min(x0, x1) - 0.5)); x < end; x++) {
        const y = t[a + 1] + (t[b + 1] - t[a + 1]) * (x + 0.5 - x0) / (x1 - x0);
        top[x] = Math.min(top[x], (1 - y / Q) * N);
      }
    }
  }
  const sat = (v) => Math.min(1, Math.max(0, v));
  const shadow = (x, y) => {
    const b = boxAt(whites, x), h = Math.max(1, b[3] - b[1]);
    return sat((0.21 - (y + 0.5 - top[x]) / h) * 18);
  };
  if (illustrated) {
    const pearl = mix(C.sclera, C.iris, 0.035), shaded = mix(pearl, C.ink, 0.24);
    fill(by.sclera, (x, y) => mix(pearl, shaded, shadow(x, y)), { mark: true });
  } else if (by.sclera) fill(by.sclera, (x, y) => { const b = boxAt(whites, x), u = (y - b[1]) / Math.max(1, b[3] - b[1]); return u < 0.38 ? mix(mul(C.sclera, [0.80, 0.82, 0.90]), C.sclera, u / 0.38) : C.sclera; }, { mark: true });
  // (the iris, the pupil and the catchlight show through the eye's opening only, as the slab's lens behind the face does:
  // a closing lid crops them, a shut eye shows none)
  const lens = { within: !!by.sclera };
  // the IRIS: dark at its top (the lid's shadow), light at its bottom, its rim darker
  if (by.iris) {
    // Keep the finish with the iris layer so the texture cache and every
    // expression tile share the same treatment, including a cropped gaze.
    const night = mix(C.pupil, C.ink, 0.6), pool = lift(mul(C.iris, [1.02, 1.24, 1.08]), 0.14);
    const shine = lift(mul(C.iris, [1.04, 1.45, 1.12]), 0.48);
    const irises = boxes(by.iris), dark = mul(C.iris, 0.5), light = lift(C.iris, 0.38);
    fill(by.iris, (x, y) => {
      const b = boxAt(irises, x), u = (y - b[1]) / Math.max(1, b[3] - b[1]), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
      const r = Math.hypot((x - cx) / Math.max(1, (b[2] - b[0]) / 2), (y - cy) / Math.max(1, (b[3] - b[1]) / 2));
      // Use iris-local coordinates so the drawing travels with the gaze.
      if (eyeStyle === 'ink') return r > 0.87 ? C.ink : C.iris;
      if (eyeStyle === 'natural' || eyeStyle === 'shojo') {
        const dx = (x - cx) / Math.max(1, (b[2] - b[0]) / 2), dy = 2 * u - 1;
        if (eyeStyle === 'natural') {
          // Fine radial fibres fall away into a dark limbal ring.
          const fibre = Math.abs(37 * dx / Math.max(0.2, r)) % 1;
          const tone = sat(0.08 + 0.82 * u + 0.19 * fibre);
          return mix(mix(night, pool, tone), night, sat((r - 0.76) * 4.2));
        }
        // Two four-point reflections in lens space. Suppressing the
        // catchlight removes both these accents and the main reflection.
        if (by.catch) {
          const star = (x, y, size) => Math.sqrt(Math.abs(dx - x)) + Math.sqrt(Math.abs(dy - y) * 0.68) < size;
          if (star(-0.53, 0.23, 0.54) || star(0.4, 0.58, 0.39)) return [1, 1, 1];
        }
        const glow = sat((dy + 0.42 * dx * dx - 0.13) * 1.65);
        return mix(mix(night, shine, glow), night, sat((r - 0.85) * 7));
      }
      if (eyeStyle === 'graphic') return r > 0.91 ? night : u < 0.56 ? night : pool;
      if (eyeStyle === 'longline') return r > 0.87 ? night : mix(night, C.iris, sat(2 * u));
      if (eyeStyle === 'luminous') {
        const dx = (x - cx) / Math.max(1, (b[2] - b[0]) / 2), dy = 2 * u - 1;
        const facet = Math.abs(dx * 10 / Math.max(0.25, r)) % 1;
        const glow = sat((u - 0.52) * 4) * sat((0.96 - r) * 7);
        const base = mix(night, pool, sat((u - 0.19) * 2.2));
        const gem = mix(mix(base, shine, glow * (0.48 + 0.52 * facet)), night, sat((r - 0.86) * 8));
        return by.catch && Math.abs(dx + 0.58) + Math.abs(dy - 0.33) < 0.14 ? lift(gem, 0.97) : gem;
      }
      if (modern) {
        const xNorm = (x - cx) / Math.max(1, (b[2] - b[0]) / 2);
        if (illustrated) {
          // The crescent travels with the gaze, the shadow stays with the lid.
          const v = 2 * u - 1, arc = v + 0.36 * xNorm * xNorm + 0.09 * xNorm;
          const body = mix(night, pool, sat((u - 0.15) * 1.85));
          const crescent = sat((arc - 0.43) * 4.8) * sat((0.99 - r) * 5.5);
          const lit = mix(body, shine, crescent);
          const rim = mix(lit, night, sat((r - 0.88) * 8.5));
          const colour = mix(rim, night, 0.52 * shadow(x, y));
          return by.catch && Math.hypot(xNorm + 0.59, v - 0.26) < 0.078 ? lift(colour, 0.85) : colour;
        }
        const shade = Math.min(1, Math.max(0, (u - 0.18) / 0.54));
        const band = Math.max(0, 1 - Math.abs(r - 0.68) * 5) * Math.max(0, 2 * u - 1);
        const base = mix(mul(C.iris, [0.32, 0.32, 0.48]), C.iris, shade);
        const glow = mix(base, lift(mul(C.iris, [0.9, 1.32, 1.23]), 0.57), band);
        const rim = mix(glow, C.pupil, Math.min(1, Math.max(0, (r - 0.81) / 0.15)));
        return by.catch && Math.hypot(xNorm + 0.48, 2 * u - 1.39) < 0.105 ? lift(rim, 0.78) : rim;
      }
      const c = u < 0.5 ? mix(dark, C.iris, u / 0.5) : mix(C.iris, light, (u - 0.5) / 0.5);
      return r > 0.8 ? mix(c, dark, Math.min(1, (r - 0.8) / 0.15)) : c;
    }, lens);
  }
  if (illustrated && !eyeStyle && by.pupil) {
    const pupils = boxes(by.pupil), tint = mix(C.pupil, C.iris, 0.86);
    fill(by.pupil, (x, y) => {
      const b = boxAt(pupils, x), t = (y - b[1]) / Math.max(1, b[3] - b[1]);
      return mix(C.pupil, tint, sat((t - 0.52) * 2.1));
    }, lens);
  } else if (by.pupil) fill(by.pupil, () => C.pupil, lens);
  if (illustrated && !eyeStyle && by.catch) {
    const lights = boxes(by.catch);
    fill(by.catch, (x, y) => {
      const b = boxAt(lights, x);
      const u = (x - b[0]) / Math.max(1, b[2] - b[0]), v = (y - b[1]) / Math.max(1, b[3] - b[1]);
      return Math.hypot((u - 0.48) / 0.41, (v - 0.56) / 0.27) < 1 ? [1, 1, 1] : get(x, y);
    }, lens);
  } else if (by.catch) fill(by.catch, () => [1, 1, 1], lens);
  // Repaint only the exposed lens. Use the complete iris bounds even on a
  // cropped atlas tile, so a blink reveals the same drawing at every gaze.
  if (eyeEffect && by.iris && by.sclera) {
    const { side = 'both', motif, colour } = eyeEffect;
    const irises = boxes(by.iris), light = colour ? hex3(colour) : lift(C.iris, .65);
    const dark = mix(C.ink, C.pupil, .5);
    const effect = (x, y) => {
      if (side !== 'both' && side !== (x < N / 2 ? 'left' : 'right')) return get(x, y);
      const [l, t, r, b] = boxAt(irises, x);
      const u = (2*x + 1 - l - r) / Math.max(1, r-l), v = (2*y + 1 - t - b) / Math.max(1, b-t);
      const d = Math.hypot(u, v);
      if (d > .9) return dark;
      const field = mix(dark, C.iris, sat(.68 + .43*v));
      if (motif === 'ring') return Math.abs(d-.62) < .105 ? light : d < .31 ? dark : field;
      if (motif === 'slit') return Math.abs(u) < .18 * (1 - v*v) ? dark : mix(field, light, sat(1 - Math.abs(u)*1.6));
      if (motif === 'star') return Math.sqrt(Math.abs(u)) + Math.sqrt(Math.abs(v)) < .98 ? light : field;
      if (motif === 'halo') return d < .26 || Math.abs(d-.72) < .085 ? light : dark;
      return mix(field, light, sat(1.55 - 1.7*d));
    };
    fill(by.iris, eyeEffect.strength === undefined ? effect
      : (x,y) => mix(get(x,y), effect(x,y), eyeEffect.strength), lens);
  }
  if (by.ink) fill(by.ink, () => C.rim);
  if (by.lid) fill(by.lid, () => C.ink);
  if (by.brow) fill(by.brow, () => C.brow);
  if (by.nose) fill(by.nose, () => C.nose);
  const lips = layers.find(l => l.kind === 'mouth');
  if (lips?.mouthShape) paintMouth(lips, C, N, set, rx0, rx0 + rw);
  else if (by.mouth) fill(by.mouth, () => C.mouth);
  // down to a texel: the mean of its samples, as sRGB bytes
  const tw = rw / SS, th = rh / SS, rgb = Buffer.alloc(tw * th * 3);
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) for (let c = 0; c < 3; c++) {
    let acc = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) acc += buf[((y * SS + j) * rw + x * SS + i) * 3 + c];
    rgb[(y * tw + x) * 3 + c] = Math.round(Math.min(1, Math.max(0, acc / (SS * SS))) * 255);
  }
  return rgb;
}

// ─── the atlas (face-paint-rig.js: the painted face in motion) ──────────────
/** the white tile's side (texels): the unpainted skin's corners sample its middle, texel × colour = the colour */
const WHITE = 8;
/** each tile's margin (texels) painted past its window, so a filtered sample at its edge reads the face's own texels */
export const TILE_PAD = 2;

/**
 * The ATLAS of a painted face in motion: the face at `base` (its layers, the whole 512²) at the top left, then each tile
 * (`tiles`: { layers, rect: [x, y, w, h] texels of the face, y from the top }) painted from its own layers over its window
 * and TILE_PAD texels round it, shelf-packed right of the face and then under it, and a white tile. `blush`: the sclera
 * triangles every picture takes its blush from (the open eyes). Returns `{ key, url, w, h, at: [[x, y] per tile, its
 * window's top-left], white: [x, y] (its middle) }`, in atlas texels (y from the top). Memoized by key.
 */
export function faceAtlas(base, tiles, palette = {}, { blush = null } = {}) {
  const size = FACE_PAINT_SIZE, C = swatches(palette || {});
  const key = `faceatlas-${fnv(JSON.stringify([size, C, base.layers, tiles.map((t) => [t.layers, t.rect]), blush, ...(base.eyeEffect ? [base.eyeEffect] : []), ...(base.marks ? [base.marks] : [])]))}`;
  const hit = ATLAS_MEMO.get(key); if (hit) return hit;
  // the layout: shelves of the tiles' padded boxes, tallest first, right of the face (x ≥ size) up to 2 × size wide,
  // then under the face across the whole width
  const boxes = tiles.map((t, i) => ({ i, w: t.rect[2] + 2 * TILE_PAD, h: t.rect[3] + 2 * TILE_PAD })).concat([{ i: -1, w: WHITE, h: WHITE }]);
  const order = [...boxes].sort((a, b) => b.h - a.h || a.i - b.i), at = new Array(tiles.length);
  // Retain the existing shelf layout for small rigs. Widen tall sheets
  // before rasterizing so a large acting vocabulary fits 4096px devices.
  const layout = W => {
    let white = null, x = size, y = 0, shelf = 0, x0 = size;
    for (const b of order) {
      if (x + b.w > W) { y += shelf; shelf = 0; x = x0; if (x0 === size && y + b.h > size) { x0 = 0; x = 0; y = Math.max(y, size); } }
      if (x0 === size && y + b.h > size) { x0 = 0; x = 0; y = size; shelf = 0; }
      if (b.i < 0) white = [x + WHITE / 2, y + WHITE / 2]; else at[b.i] = [x + TILE_PAD, y + TILE_PAD];
      x += b.w; shelf = Math.max(shelf, b.h);
    }
    let H = size; while (H < y + shelf) H *= 2;
    return { W, H, white };
  };
  let sheet = layout(2 * size);
  while (sheet.H > 4096 && sheet.W < 4096) sheet = layout(sheet.W * 2);
  const { W, H, white } = sheet;
  const img = Buffer.alloc(W * H * 3, 0);
  const blit = (rgb, w, h, ox, oy) => { for (let j = 0; j < h; j++) rgb.copy(img, ((oy + j) * W + ox) * 3, j * w * 3, (j + 1) * w * 3); };
  blit(paintRgb(base.layers, size, C, { blush, eyeEffect: base.eyeEffect, marks: base.marks }), size, size, 0, 0);
  tiles.forEach((t, i) => {
    // (the padded window, kept inside the face)
    const [rx, ry, rw, rh] = t.rect, px = Math.max(0, rx - TILE_PAD), py = Math.max(0, ry - TILE_PAD), qx = Math.min(size, rx + rw + TILE_PAD), qy = Math.min(size, ry + rh + TILE_PAD);
    blit(paintRgb(t.layers, size, C, { eyeEffect: base.eyeEffect, marks: base.marks, rect: [px, py, qx - px, qy - py], blush }), qx - px, qy - py, at[i][0] - (rx - px), at[i][1] - (ry - py));
  });
  for (let j = 0; j < WHITE; j++) img.fill(255, ((white[1] - WHITE / 2 + j) * W + white[0] - WHITE / 2) * 3, ((white[1] - WHITE / 2 + j) * W + white[0] + WHITE / 2) * 3);
  const out = { key, url: `data:image/png;base64,${encodePng(img, W, H).toString('base64')}`, w: W, h: H, at, white };
  if (ATLAS_MEMO.size >= 4) ATLAS_MEMO.delete(ATLAS_MEMO.keys().next().value);
  ATLAS_MEMO.set(key, out);
  return out;
}
const ATLAS_MEMO = new Map();

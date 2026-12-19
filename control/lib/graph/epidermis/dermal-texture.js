/**
 * DERMAL TEXTURE — the dermal map (dermal-map.js) laid out as the textures an engine binds: an ATLAS over a chart
 * (dermal-chart.js), whatever shape made the chart. Every part a rectangle as wide as its girth and as long as its
 * length at ONE texel density (the face weighted up: a game spends its texels where the eye goes), its seam turned to
 * the side least seen (the limbs' medial line, the trunk's and the head's back, the hand's and the foot's inner edge),
 * shelf-packed onto a square page. The channels are painted from the address alone:
 *
 *   albedo         the map's colour, with the TRICKS a realistic skin is painted with: the SCALP PAINT (the scalp in the
 *                  hair's colour under a groom, so a gap between cards reads as hair, never as skin; a styled beard's
 *                  skin too, under its locks), the beard's
 *                  STUBBLE (each follicle's dot of hair where it leaves the skin, its share of the texel by density and
 *                  length: the shadow a shaven face carries), the freckles, the mottle
 *   roughness      the sheen's map (grey: 0 glossy … 255 matte)
 *   translucency   the skin's thinness, the subsurface's mask (the ears, the nostrils, the lips, the fingers glow)
 *   hair           the terminal hair's density (grey, √ of /cm² over 200) and its FLOW (RG: the direction it lies, in the
 *                  rectangle's own u and v), what a card or shell groom combs by
 *   fuzz           the vellus's sheen (the peach-fuzz rim a shader adds: no strands)
 *   ao             the occlusion the shape's adapter read (`chart.ao`), baked through the faces' UVs and multiplied into
 *                  the albedo (the sockets, the nostrils, the lips' line, the ear's folds: the shadow a game paints in)
 *   detail         which relief tile a texel wears (an index into `classes`): the detail-normal trick, a small tileable
 *                  relief (`reliefTile`, from skin-relief.js, friction ridges on glabrous skin) repeated at its true
 *                  scale and masked per kind, since no atlas holds pores at a body's size
 *
 *   layoutDermis(chart, opts)                     → { page, pageH, rects, mmPerTexel } (`page` wide, `pageH` tall)
 *   paintDermis(chart, dermis, layout, opts)      → { page, albedo (RGBA), roughness, translucency, hair (RGBA: density,
 *                                                     flow u, flow v, 255), fuzz, detail, classes, faceUV(fi) }
 *   reliefTile(relief, { size, px, seed, age })   → { px, size, height, normal (RGB), cavity }: periodic both ways
 *   dermalPngs(texture)                           → { albedo, roughness, translucency, hair, fuzz } PNG buffers
 *
 * Pure and deterministic: no dice outside the seeds, no clock. Faces whose corners lie on different parts, or off the
 * skin, take the white texel at the page's corner.
 */
import { bodyMarks } from './sand-body.js';
import { stubbleAt } from './dermal-stubble.js';
import { dermisAt, dermalDetail, hairMeanOf, freckle, seedOf, toSrgb, DIRT_COLOUR, CLIPPER, clipCover, sideburnOf, headXY, headHairline } from './dermal-map.js';
import { browAt } from './dermal-brow.js';
import { skinRelief } from './skin-relief.js';
import { hash3, vnoise } from '../era/dirt.js';
import { encodePng, encodePngGrey, encodePngRgba } from '../landscape/surface-textures.js';

/** a beard's hair streaks: shown from `min` mm, the noise's cell (mm), the run it is drawn out along (mm) in `taps` a side,
 * the stretch that restores the run's averaged-out contrast, and the streaks' contrast over the beard's colour */
export const BEARD_STREAK = Object.freeze({ min: 2, cell: 0.22, run: 3.2, taps: 6, stretch: 3, contrast: 0.9 });
/** the streak at (X, Y) mm on the head for a flow `th` (dermal-map.js flowOf: round the head and up it as sin, cos): the
 * mean of a fine value noise along the flow, stretched back to its contrast (a line integral: streaks that follow the
 * growth wherever it turns, no hair placed), 0 … 1 */
function streakAt(X, Y, th, seed) {
  const S = BEARD_STREAK, fx = Math.sin(th), fy = Math.cos(th), step = S.run / (2 * S.taps);
  let m = 0;
  for (let k = -S.taps; k <= S.taps; k++) m += vnoise((X + fx * k * step) / S.cell, (Y + fy * k * step) / S.cell, seed + 91);
  return Math.max(0, Math.min(1, 0.5 + (m / (2 * S.taps + 1) - 0.5) * S.stretch));
}
/** a hairline's FRINGE: from `from` mm under the hairline (where the scalp's paint has faded out) on `reach` mm, at most
 * `share` of a texel in hair */
export const HAIR_FRINGE = Object.freeze({ from: 0, reach: 3, share: 0.75 });
/** the share of hair a clipped scalp is painted with at least, on the painted face's hair */
export const CLIP_SOLID = 0.65;
/** the painted face's floor under the baked occlusion (finishPages `aoFloor`) */
export const AO_FLOOR = 0.72;
/** a brow hair's colour against the hair's mean */
const BROW_TONE = 0.8;
/** the lash line's colour against the hair's mean: the lashes' roots, the darkest hair on the face */
const LASH_TONE = 0.45;
/** a fold's shadow by channel: the blue and green darkened more than the red (the blood under the skin) */
const FOLD_SHADOW = [0.8, 1, 1.12];
/** a fold's inks at its deepest: the smooth shade's darkening, the thin core's within it, the lip's lift; `lit` their
 * share where the light draws the fold (no painted `shade`: the realistic register, the wrinkle map doing the rest),
 * whole where the art direction paints its light in */
const FOLD_INK = Object.freeze({ soft: 0.16, core: 0.4, lift: 0.05, lit: 0.55 });
/** the FOLD page (the lines' wrinkle map, only where the face has lines): R, G = 128 + 127 × the height's slope / this
 * (mm per mm; R toward the figure's right, G up the head: the chart's `tr` and `ta`), B the valley's cavity */
export const FOLD_SLOPE = 1.5;

/** where each part's ring is cut (its `around`): the side least seen */
export const DERMAL_SEAMS = Object.freeze({ head: 0.5, neck: 0.5, trunk: 0.5, pelvis: 0.5, upperArm: 0.75, forearm: 0.75, hand: 0.75, finger: 0.75, thigh: 0.75, shank: 0.75, foot: 0.75, toe: 0.75 });
const PAD = 2, WHITE = 4, STEP = 4;   // texels between rectangles; the white tile's size; the map's evaluation stride
const GRID = 12;   // the chart's girth twelfths

/** The atlas's rectangles: `page` texels square, `faceWeight` the head's texel density over the body's. */
export function layoutDermis(chart, { page = 1024, faceWeight = 2 } = {}) {
  const rects = Object.entries(chart.parts).map(([key, P]) => {
    const k = P.part === 'head' ? faceWeight : 1;
    // one ring step past the seam, for the faces that cross it
    return { key, part: P.part, side: P.side, seam: DERMAL_SEAMS[P.part] ?? 0.5, wmm: P.girth * 1000 * k, hmm: P.length * 1000 * k, extra: 0.06, density: k };
  }).sort((a, b) => b.hmm - a.hmm || (a.key < b.key ? -1 : 1));
  const { pageH, mmPerTexel } = packRects(rects, { page });
  return { page, pageH, mmPerTexel, faceWeight, rects };
}

/**
 * Shelf-pack rectangles (each `wmm` × `hmm` millimetres, `extra` its share of width past the seam; in the order given)
 * onto a page `page` texels wide at the finest density that fits: sets each one's `x`, `y`, `w`, `h` (texels). The page
 * is then as tall as it needs (a power of two). → { page, pageH, mmPerTexel, rects }
 */
export function packRects(rects, { page = 1024 } = {}) {
  const pack = (mpt) => {
    let x = WHITE + PAD, y = 0, shelf = 0;
    if (rects.length && Math.ceil(rects[0].wmm * (1 + rects[0].extra) / mpt) + x + PAD > page) { x = 0; y = WHITE + PAD; }
    for (const r of rects) {
      r.w = Math.max(4, Math.ceil(r.wmm * (1 + r.extra) / mpt)); r.h = Math.max(4, Math.ceil(r.hmm / mpt));
      if (x + r.w + PAD > page) { x = 0; y += shelf + PAD; shelf = 0; }
      r.x = x; r.y = y; x += r.w + PAD; shelf = Math.max(shelf, r.h);
    }
    return y + shelf <= page && rects.every((r) => r.w <= page);
  };
  // the finest density that packs: bisect the millimetres a texel holds; the page then as tall as it needs (a power of
  // two), so a lone wide part (a head) does not leave most of a square page empty
  let lo = 0.05, hi = 50;
  for (let i = 0; i < 30; i++) { const mid = Math.sqrt(lo * hi); if (pack(mid)) hi = mid; else lo = mid; }
  // packed at full height first, then filled: a page cut to a power of two re-packs at the finest density that fits it
  pack(hi);
  const used = Math.max(...rects.map((r) => r.y + r.h)) + PAD, pageH = Math.min(page, 1 << Math.ceil(Math.log2(Math.max(8, used))));
  let mpt = hi;
  if (pageH < page) { const tall = (m) => pack(m) && Math.max(...rects.map((r) => r.y + r.h)) <= pageH; lo = 0.05; hi = mpt; for (let i = 0; i < 30; i++) { const mid = Math.sqrt(lo * hi); if (tall(mid)) hi = mid; else lo = mid; } mpt = hi; pack(mpt); }
  return { page, pageH, mmPerTexel: mpt, rects };
}

/** a rectangle texel's address: its u round the ring from the seam, its v down the part */
function addressAt(chart, r, u, v) {
  const P = chart.parts[r.key], around = (((u + r.seam) % 1) + 1) % 1;
  return { key: r.key, part: P.part, side: P.side, along: v, around, length: P.length, girth: P.girths[Math.min(GRID - 1, Math.floor(v * GRID))], ...(P.marks ? { marks: P.marks } : {}) };
}
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const byte = (x) => Math.round(clamp01(x) * 255);

/**
 * Paint the channels. `opts.scalp` true when a groom covers the scalp (its paint), false for a bare scalp (a shaven
 * shadow); `opts.scalpPaint` the paint's share (default 0.8); `opts.clip` (realistic laws 10, the recipe's `hairClip`:
 * { scalp: { n, mm } | null, beard }) the hair a clipper took under its shell painted as its SHADOW, the
 * hair's colour by the share its length covers (dermal-map.js CLIPPER), the scalp's where its guides say, a styled
 * stubble's by its length; absent, the paint as it was. `opts.brows` (dermal-brow.js `browStrokes`) the brows painted on
 * the head's texels, each hair a stroke; absent, none. `opts.joined` (realistic laws 19): a face across two islands
 * painted as the skin beside it, never the white texel (faceUVs).
 */
export function paintDermis(chart, D, layout, { scalp = true, scalpPaint = 0.8, clip = null, brows = null, joined = false, groomFinish = false, beardStreaks = false, scalpStreaks = false, aoFloor = undefined } = {}) {
  const P = dermalPages(layout, D), clipAt = clip ? clipField(clip.scalp) : null;
  if (chart.parts.head?.marks?.microSkin) P.micro = new Uint8Array(P.N * P.NH);
  for (const r of layout.rects) {
    paintIsland(P, r, D, layout.mmPerTexel / r.density, {
      grid: (i, j) => addressAt(chart, r, Math.min(1 + r.extra, (i * STEP + 0.5) / r.w * (1 + r.extra)), clamp01((j * STEP + 0.5) / r.h)),
      texel: (px, py) => addressAt(chart, r, (px + 0.5) / r.w * (1 + r.extra), (py + 0.5) / r.h),
      scalp, scalpPaint, groomFinish, ...(clip ? { clip: { at: clipAt, beard: !!clip.beard, head: true } } : {}), ...(brows ? { brows } : {}), ...(beardStreaks ? { beardStreaks } : {}), ...(scalpStreaks ? { scalpStreaks } : {}),
    });
  }
  return finishPages(P, chart, faceUVs(chart, layout, { joined }), D, layout, aoFloor !== undefined ? { aoFloor } : {});
}

/** The pages, blank: the albedo white, the roughness mid, the flow at rest. */
export function dermalPages(layout, D) {
  const N = layout.page, NH = layout.pageH ?? N, albedo = new Uint8Array(N * NH * 4), rough = new Uint8Array(N * NH).fill(140), trans = new Uint8Array(N * NH);
  const hair = new Uint8Array(N * NH * 4), fuzz = new Uint8Array(N * NH), detail = new Uint8Array(N * NH);
  for (let i = 0; i < N * NH; i++) { albedo[i * 4] = albedo[i * 4 + 1] = albedo[i * 4 + 2] = albedo[i * 4 + 3] = 255; hair[i * 4 + 1] = hair[i * 4 + 2] = 128; hair[i * 4 + 3] = 255; }
  const classes = [], classOf = new Map();
  const classIndex = (rel) => { if (!classOf.has(rel.class)) { classOf.set(rel.class, classes.length); classes.push({ ...rel }); } return classOf.get(rel.class); };
  // (the FOLD page only where the face has lines: absent, nothing)
  let fold = null;
  if (D.lines > 0) { fold = new Uint8Array(N * NH * 4); for (let i = 0; i < N * NH; i++) { fold[i * 4] = fold[i * 4 + 1] = 128; fold[i * 4 + 3] = 255; } }
  return { N, NH, albedo, rough, trans, hair, fuzz, detail, classes, classIndex, hairLin: hairMeanOf(D), ...(fold ? { fold } : {}) };
}

// Laws 49. Resolve the vermilion at texture resolution, finer than the
// dermis grid. Chart distances are millimetres on the resting face.
export function lipFinishAt(A, D) {
  const M = A.marks.points, { X, Y } = headXY(A);
  const corner = X < 0 ? M.chL : M.chR;
  const u = Math.abs(X) / Math.max(1, Math.abs(corner.X));
  if (u >= 1.08 || Math.abs(Y - M.sto.Y) > 18) return null;
  const taper = Math.max(0, 1 - u * u);
  const seam = M.sto.Y + (corner.Y - M.sto.Y) * u * u + 0.45 * taper;
  const dy = Y - seam, upper = smooth(-0.8, 0.8, dy);
  const bow = Math.exp(-(((u - 0.31) / 0.22) ** 2));
  const top = Math.max(1, M.ls.Y - M.sto.Y + 0.4 + 1.35 * bow) * taper;
  const bottom = Math.max(1, M.sto.Y - M.li.Y + 2.6) * taper;
  const edge = Math.min(top - dy, bottom + dy);
  const mask = smooth(-1.25, 1.45, edge) * (1 - smooth(0.86, 1.08, u));
  if (!mask) return null;
  const fold = 1 - smooth(0, 1.2, Math.abs(dy));
  const grain = vnoise((X + 0.12 * dy * Math.sign(X)) / 1.15, Y / 4, D.seed + 49) - 0.5;
  const stick = D.lipstick;
  const strength = stick ? 1 - (stick.amount ?? 0.85) : 1;
  const shade = 1 - 0.15 * fold - 0.078 * upper + 0.10 * grain;
  return { mask, tint: strength * mask * (0.7 + 0.3 * (D.flush ?? 1)), shade, sheen: mask * (0.045 * upper - 0.048 * (1 - upper) + 0.028 * grain) * strength };
}

// Sample pigment in the head chart, so each spot stays put across UV islands
// and page sizes. Relative colour changes retain the authored skin swatch.
export function skinGrainAt(A, D, lerp, beard, mmPerTexel) {
  const weight = lerp(({ regions: r }) => (r.face || 0) * (1 - (r.scalp || 0))
    * (1 - (r.eyelid || 0)) * (1 - (r.lip || 0))
    * (0.52 + 0.48 * Math.max(r.cheek || 0, r.nose || 0))) * (1 - Math.min(1, beard / 30));
  if (weight <= 0) return null;
  const { X, Y } = headXY(A), seed = seedOf(A, D);
  const broad = vnoise(X / 7, Y / 6, seed + 271) - 0.5;
  const fine = vnoise(X / 1.6, Y / 1.6, seed + 277) - 0.5;
  const filter = 1 - smooth(1, 3, mmPerTexel);
  const grain = fine * filter;
  const pigment = weight * (0.042 * broad + 0.145 * grain) * (0.86 + 0.42 * D.age);
  const warmth = weight * (0.026 * broad - 0.018 * grain) * D.flush;
  return {
    gain: [1 + pigment + warmth, 1 + pigment - 0.38 * warmth, 1 + pigment - 0.54 * warmth],
    rough: weight * (0.035 * broad - 0.085 * grain),
  };
}

// Law 90. The coarser body page resolves mottling but rarely individual
// pores. Fade the noise at island boundaries and filter it at lower rungs.
export function bodyFinishAt(A, D, lerp, mmPerTexel) {
  const seed = seedOf(A, D);
  const x = A.around * A.girth * 1000, y = A.along * A.length * 1000;
  const edge = smooth(0, 12, Math.min(x, A.girth*1000-x, y, A.length*1000-y));
  const broad = edge * (vnoise(x/12, y/10, seed+271)-.5);
  const fine = edge * (1-smooth(1, 3, mmPerTexel)) * (vnoise(x/2, y/2, seed+277)-.5);
  const exposed = lerp(({regions:r}) => Math.max(r.shoulder || 0, .55*(r.chest || 0), .35*(r.back || 0)));
  const neck = A.part === 'neck' ? smooth(0, .75, A.along) : 0;
  const pigment = (.055*broad + .105*fine) * (.86 + .42*D.age);
  const warmth = D.flush * (.032*broad + .022*exposed*(1-neck)) * D.zones;
  return {
    gain: [1+pigment+warmth, 1+pigment-.36*warmth, 1+pigment-.55*warmth],
    rough: .125 - .052*exposed - .023*neck + .046*broad - .055*fine,
  };
}

/**
 * Paint one rectangle `r` of the pages: the map at a stride (`grid(i, j)` the address of the stride's node i, j), its
 * masks being smooth, bilinear between; the fine detail per texel (`texel(px, py)` the texel's own address). `flowSign`
 * −1 where the rectangle's u runs against `around` (its hair's flow turned to match). `mpt` the texel's millimetres.
 */
export function paintIsland(P, r, D, mpt, { grid: gridAt, texel, scalp = true, scalpPaint = 0.8, flowSign = 1, tone = null, softHair = false, clip = null, brows = null, groomFinish = false, beardStreaks = false, scalpStreaks = false, sand = false, bodyFinish = false }) {
  const { N, albedo, rough, trans, hair, fuzz, detail, classIndex, hairLin } = P;
  const gw = Math.ceil(r.w / STEP) + 1, gh = Math.ceil(r.h / STEP) + 1, grid = new Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) grid[j * gw + i] = dermisAt(gridAt(i, j), D, { detail: false });
  for (let py = 0; py < r.h; py++) for (let px = 0; px < r.w; px++) {
    const gx = px / STEP, gy = py / STEP, i0 = Math.min(gw - 2, Math.floor(gx)), j0 = Math.min(gh - 2, Math.floor(gy)), fx = gx - i0, fy = gy - j0;
    const c = [grid[j0 * gw + i0], grid[j0 * gw + i0 + 1], grid[(j0 + 1) * gw + i0], grid[(j0 + 1) * gw + i0 + 1]];
    const W = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy];
    const lerp = (f) => W[0] * f(c[0]) + W[1] * f(c[1]) + W[2] * f(c[2]) + W[3] * f(c[3]);
    const near = c[W.indexOf(Math.max(...W))];   // the nearest sample, for what does not blend (the kind, the tract)
    const A = texel(px, py);
    let col = [0, 1, 2].map((k) => lerp((s) => s.albedo[k]));
    // (a caller's tone over the map's: the neck eased toward the head it meets)
    if (tone) col = tone(col, A, px, py);
    // the fine detail: freckles, the stubble's follicles, the scalp's paint
    const fm = lerp((s) => s.freckleMask);
    if (fm > 0.002) { const f = freckle(A, seedOf(A, D)) * fm; col = col.map((x, k) => x * (1 + ([0.8, 0.68, 0.56][k] - 1) * f)); }
    const scalpW = lerp((s) => s.regions.scalp || 0), beardD = lerp((s) => (s.hair.tract === 'beard' ? s.hair.density : 0));
    const grain = A.part === 'head' && A.marks?.skinGrain ? skinGrainAt(A, D, lerp, beardD, mpt)
      : bodyFinish ? bodyFinishAt(A, D, lerp, mpt) : null;
    if (grain) col = col.map((v, k) => v * grain.gain[k]);
    // (clipped hair, realistic laws 10: its shadow by its length, mottled as follicles are uneven; from the shell's
    // length on, the paint under the shell as it was)
    const mm = clip?.at && scalpW > 0.01 ? clip.at(A) : null, mottle = (k) => 1 - CLIPPER.mottle / 2 + CLIPPER.mottle * vnoise(A.around * A.girth * 1000 / 2, A.along * A.length * 1000 / 2, D.seed + k);
    // (in the shell's own colour, its share reaching the whole by the shell's length: the fade meets the shell, no ledge)
    // (and the SIDEBURN where the face grows a beard: its band in the beard's length, over whatever skin is under it)
    const sb = clip?.head ? sideburnOf(A, D) : null;
    // Fade the beard texture out as the painted crop takes over. Its clipper
    // length still holds, but its grain must not stamp a band across the scalp.
    const join = sb && A.marks.earProfile && scalpStreaks ? 1 - smooth(0.05, 0.88, scalpW) : 1;
    const sbShare = sb ? clipCover(sb.mm) * mottle(41) * sb.w * join : 0;
    let sbApplied = 0;
    // (`scalpStreaks`, the painted face's hair: a clipper's short hair as solid as the hair it meets, CLIP_SOLID, so the
    // hair stops at its hairline and never shows a pale band of skin under a taper or a fade; looks, not a clipper's shadow)
    if (mm !== null && mm < CLIPPER.shell) { const sh = Math.max(sbShare, (scalpStreaks ? CLIP_SOLID : 0) * scalpW, Math.min(1, clipCover(mm) * mottle(31) + (1 - clipCover(mm)) * smooth(CLIPPER.shell - CLIPPER.meet, CLIPPER.shell, mm)) * scalpW); col = mixc(col, hairLin, sh); sbApplied = sh; }
    // (where the scalp's own paint is the fainter, the hairline's soft edge or a cell the clip has no length for, the band's)
    else if (sbShare > 0 && sbShare > (scalp ? scalpPaint * scalpW : 0)) { col = mixc(col, hairLin, sbShare); sbApplied = sbShare; }
    else if (scalpW > 0.01 && !D.bareScalp) {
      // (`scalpStreaks`, the painted face's hair: the scalp the hair's own colour, as the fade's is, since the crop's shell
      // shows this paint; at the old share a dark line ran where the fade met it)
      if (scalp) col = scalpStreaks ? mixc(col, hairLin, scalpW) : mixc(col, hairLin.map((x) => x * 0.8), scalpPaint * scalpW);
      else col = mixc(col, hairLin, follicles(A, 200, 0.3, mpt, D.seed + 17) * scalpW * 0.6);
    }
    // (`scalpStreaks`: the scalp's hairs as the beard's are, streaks along its growth, as much as its paint covers; what the
    // scalp's shell shows, its faces on the skin's page: dermal-hero.js)
    // (and its FRINGE: the fine short hairs a hairline thins out through, streaks a few millimetres on past where the scalp's
    // paint ends, fewer the further, so the hair meets the forehead with no line where the shell or the locks begin)
    if (scalpStreaks && A.marks && A.part === 'head' && !D.bareScalp) {
      // (and on up through the scalp's edge, a clipper's fade: there its short hair's share is thin, a pale band between the
      // fringe and the shell; over the scalp's own hair the strokes are the hair over itself)
      const H = headHairline(A, D), below = H.hl + H.wander - H.q.Y, w = smooth(HAIR_FRINGE.from + HAIR_FRINGE.reach, HAIR_FRINGE.from, below);
      if (w > 0.01) { const v = streakAt(H.q.X, H.q.Y, near.hair.flow, (D.seed ?? 1) + 13); col = mixc(col, hairLin.map((x) => x * 0.85), HAIR_FRINGE.share * w * smooth(0.42, 0.72, v) * (A.marks.cropFlow ? 1 - 0.8 * smooth(Math.abs(H.por.X) + 42, H.back * 0.86, H.x) : 1)); }
    }
    if (scalpStreaks && A.marks && scalpW > 0.01 && !D.bareScalp) {
      const { X, Y } = headXY(A), seed = (D.seed ?? 1) + 7;
      const v = streakAt(X, Y, near.hair.flow, seed);
      if (A.marks.cropFlow && scalp) {
        // Broader clumps survive minification. Bend them toward the back on either side of the part.
        const sweep = Math.sin(A.around * Math.PI * 2), bend = X - sweep * (Y - 145) * 0.32 + 2.4 * vnoise(X / 14, Y / 19, seed);
        const locks = vnoise(bend / 2.6, Y / 12, seed + 2), fibres = vnoise(bend / 0.74, Y / 6, seed + 3);
        const glint = smooth(0.52, 0.91, 0.5 * locks + 0.3 * fibres + 0.2 * v);
        const gain = 0.68 + 0.65 * v + 0.6 * (locks - 0.5);
        col = col.map((x) => x + scalpW * (x * (gain - 1) + 0.029 * glint));
      } else col = col.map((x) => x * (1 + BEARD_STREAK.contrast * (v - 0.5) * scalpW));
    }
    if (beardD > 0.5 && D.stubble > 0) {
      let fade = 1;
      if (groomFinish) {
        fade = smooth(0, 0.9, lerp(s => s.regions.beard || 0));
        if (A.part === 'neck') fade *= 0.12 * smooth(0.78, 1, A.along);
        if (A.marks) {
          const { X, Y } = headXY(A), M = A.marks.points;
          fade *= A.marks.jawFade ? A.marks.jawFade(X, Y) :
            smooth(M.me.Y - 8, M.me.Y + 10, Y) * (1 - smooth(0.74, 0.94, Math.abs(X / M.porionR.X)));
        }
      }
      if (fade > 0) col = mixc(col, hairLin, fade * follicles(A, beardD, D.stubble, mpt, D.seed + 23, groomFinish ? near.hair.flow : null));
    }
    // (under a styled beard, the skin in the hair's colour, as the scalp's under its groom: a gap between
    // the locks, foreshortened where they point at the eye, reads as beard, never as the shaven shadow's grey)
    // (as much as the hair covers it: the more the longer and the denser; faded in with the beard's region itself, so it is
    // nothing where the hair stops and no line marks the style's edge)
    if (D.beardStyle && beardD > 0.5) {
      const bl = lerp((s) => (s.hair.tract === 'beard' ? s.hair.length : 0)), bw = lerp((s) => s.regions.beard || 0);
      // (under `clip` a stubble, a clipper's beard under the shell's length, its shadow by its length as the scalp's is)
      const share = (clip?.beard && bl < CLIPPER.shell ? clipCover(bl) * mottle(37) : 0.85 * smooth(0.5, 8, bl)) * Math.min(1, 0.5 + 0.35 * beardD / 55) * smooth(0.3, 0.8, bw);
      // (over a sideburn already painted, only what it left: the two meet as the larger, never darker for their overlap)
      const more = sbApplied > 0 ? Math.max(0, (share - sbApplied) / Math.max(1e-6, 1 - sbApplied)) : share;
      if (more > 0) col = mixc(col, clip?.beard && bl < CLIPPER.shell ? hairLin : hairLin.map((x) => x * 0.8), more);
      // (`beardStreaks`: its HAIRS, streaks along the beard's growth, the noise drawn out along the flow (BEARD_STREAK), as
      // much as the beard covers; what the beard's coat shows, its faces on the skin's page: dermal-hero.js)
      if (beardStreaks && A.marks && bl >= BEARD_STREAK.min) { const { X, Y } = headXY(A), v = streakAt(X, Y, near.hair.flow, D.seed ?? 1); col = col.map((x) => x * (1 + BEARD_STREAK.contrast * (v - 0.5) * share)); }
    }
    // THE BROWS (dermal-brow.js): the band's root shade, then each hair's stroke in the hair's colour, a little darker
    // (a brow's hairs are coarser and read darker than the scalp's mean); and the LASH LINE along the lids' margins
    const bw = brows && A.marks ? browAt(brows, headXY(A).X, headXY(A).Y, mpt) : null;
    const natural = A.marks?.gameSkin;
    if (bw) { col = mixc(col, hairLin, bw.root); col = mixc(col, hairLin.map((x) => x * BROW_TONE), bw.cover); if (bw.line > 0) col = mixc(col, hairLin.map((x) => x * LASH_TONE), bw.line * (natural ? 0.58 : 1)); }
    if (bw?.fold) col = col.map(v => v * (1 - (natural ? 0.06 : 0.18) * bw.fold));
    if (bw?.roll || bw?.corner) col = mixc(col, [0.52, 0.18, 0.13], (natural ? 0.42 : 1) * (0.12 * bw.roll + 0.32 * bw.corner));
    if (bw?.wet) col = mixc(col, [1, 0.84, 0.77], (bw.roll ? 0.19 : 0.36) * bw.wet);
    const lip = A.marks?.lipFinish ? lipFinishAt(A, D) : null;
    if (lip) {
      const pigment = natural ? [1, 0.92, 0.96] : [1.015, 0.805, 0.875];
      col = col.map((v, k) => v * (1 + lip.tint * (pigment[k] - 1)) * (1 + lip.mask * (lip.shade - 1)));
    }
    // the creator's sliders, per texel: the face's lines darken it, the dirt's blotches stain it, war paint over all
    const det = A.marks && (D.lines > 0 || D.paint) ? dermalDetail(A, D) : null;
    // (a fold in the skin's own shadow, warmer and redder than grey: the broad smooth shade first, then the thin core
    // darker inside it, so the line sits in a gradient and never on bare skin; the roll's lip lifted a touch)
    const ink = (typeof D.shade === 'number' ? D.shade : D.shade?.amount) > 0 ? 1 : FOLD_INK.lit;
    if (det?.soft) col = col.map((x, k) => x * (1 - ink * FOLD_INK.soft * det.soft * FOLD_SHADOW[k]));
    if (det?.crease) col = col.map((x, k) => x * (1 - ink * FOLD_INK.core * det.crease * FOLD_SHADOW[k]));
    if (det?.lift) col = col.map((x) => x * (1 + ink * FOLD_INK.lift * det.lift));
    if (D.dirt > 0) col = mixc(col, DIRT_COLOUR, D.dirt * 0.35 * Math.max(0, vnoise(A.around * A.girth * 1000 / 9, A.along * A.length * 1000 / 9, D.seed + 81) - 0.35) / 0.65);
    if (det?.paint) col = mixc(col, det.paint.slice(0, 3), det.paint[3]);
    const marks = sand ? bodyMarks(A, D, near.hair, mpt, sand) : null;
    if (marks) col = col.map((v, k) => v * marks.gain[k]);
    const o = (r.y + py) * N + r.x + px;
    for (let k = 0; k < 3; k++) albedo[o * 4 + k] = byte(toSrgb(col[k]));
    if (P.fold && det?.slope) { const e = (g) => Math.round(128 + 127 * Math.max(-1, Math.min(1, g / FOLD_SLOPE))); P.fold[o * 4] = e(det.slope[0]); P.fold[o * 4 + 1] = e(det.slope[1]); P.fold[o * 4 + 2] = byte(det.crease); }
    rough[o] = byte(lerp((s) => s.roughness) + (marks?.rough ?? 0) + (grain?.rough ?? 0) + (lip?.sheen ?? 0) - (bw?.roll && bw.wet ? 0.18 * bw.wet : 0));
    trans[o] = byte(lerp((s) => s.translucency));
    fuzz[o] = byte(lerp((s) => s.fuzz));
    // (`softHair`: a terminal tract's density blended across its edge, not cut where the nearest sample turns vellus)
    const hd = (softHair || near.hair.kind === 'terminal') && near.hair.tract !== 'scalp' ? lerp((s) => (s.hair.kind === 'terminal' ? s.hair.density : 0)) : near.hair.tract === 'scalp' ? 200 : 0;
    hair[o * 4] = byte(Math.sqrt(hd / 200));
    // the flow in the rectangle's own axes: u round the ring (around increasing), v down the part (along increasing)
    const th = near.hair.flow;
    hair[o * 4 + 1] = byte(0.5 + 0.5 * flowSign * Math.sin(th)); hair[o * 4 + 2] = byte(0.5 + 0.5 * Math.cos(th));
    detail[o] = classIndex(near.relief);
    if (P.micro) {
      // A continuous mask keeps the pore slope off painted hair and wet margins.
      const weight = lerp(({ regions: R }) => Math.max(R.face || 0, 0.35 * (R.ear || 0))
        * (0.62 + 0.36 * (R.nose || 0) + 0.18 * (R.cheek || 0))
        * (1 - (R.scalp || 0)) * (1 - (R.lip || 0)) * (1 - (R.eyelid || 0)));
      P.micro[o] = byte(weight * (1 - Math.min(1, beardD / 30)) * (1 - (bw?.cover || 0)));
    }
  }
}

/** the shading's reach (STAND units: ~63 mm, a socket's or a cheek's hollow), its strength, how deep it paints at `shade: 1`,
 * how far a shade's colour leans it to its hue, and the `deep` curve's knee (the occlusion past which the skin falls toward
 * a near-black, `near` of its colour: the nostrils, the mouth's line, the sockets' corners, the ear's folds) */
const SHADE = Object.freeze({ radius: 0.035, strength: 3, depth: 0.75, tint: 0.6, knee: 0.9, near: 0.1 });
/** the deep curve's fall past its knee (0 … 1, smooth) */
/** a smoothstep from a to b */
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const smoothKnee = (o) => { const t = Math.max(0, Math.min(1, (o - SHADE.knee) / (1 - SHADE.knee))); return t * t * (3 - 2 * t); };
/** The white tile, the occlusion baked through the faces' UVs (`chart.ao`) and multiplied in: the texture. */
export function finishPages(P, chart, uvOf, D, layout, { aoEmpty = 1, aoFloor = 0.5 } = {}) {
  const { N, NH, albedo, rough, trans, hair, fuzz, detail, classes } = P;
  // the white tile: what no skin face samples
  for (let y = 0; y < WHITE; y++) for (let x = 0; x < WHITE; x++) { const o = y * N + x; albedo.fill(255, o * 4, o * 4 + 4); }
  // the OCCLUSION baked from the chart's own (`chart.ao`, one per vertex: the shape's adapter reads it from its field),
  // rasterized through the faces' UVs and darkening the colour as a game texture carries it
  let ao = null;
  if (Array.isArray(chart.ao)) {
    ao = bakeVertex(chart, uvOf, N, NH, chart.ao, aoEmpty);
    // (and the dirt gathers where the skin is enclosed: the creases, the sockets' corners, the nostrils' rims)
    // (`aoFloor` the albedo's darkest under the baked occlusion: 0.5 as it was; the painted face's 0.72, AO_FLOOR, as a
    // game's face bakes it, so a crease (under the lower lip, the eye's corners) reads as a soft shadow, never a black hole)
    // Approximate light bleeding into thin tissue in linear colour. Return
    // only a fraction of the light removed by local AO, strongest in red.
    const scatter = chart.parts?.head?.marks?.skinScatter;
    const bleed = [0.78, 0.26, 0.12];
    for (let i = 0; i < N * NH; i++) {
      const k = aoFloor + (1 - aoFloor) * ao[i] ** 1.3;
      const g = D.dirt * Math.min(1, 1.6 * (1 - ao[i]));
      const lift = scatter ? (1 - k) * smooth(0.16, 0.72, trans[i] / 255) : 0;
      for (let c = 0; c < 3; c++) {
        const x = srgbLin(albedo[i * 4 + c] / 255) * (k + lift * bleed[c]);
        albedo[i * 4 + c] = Math.round(255 * toSrgb(Math.max(0, Math.min(1, x + (DIRT_COLOUR[c] * k - x) * 0.6 * g))));
      }
    }
    ao = Uint8Array.from(ao, (v) => byte(v));
  }
  // the SHADING (the dermis's `shade`, absent nothing): the occlusion at a face's reach, the sockets, the hollow under
  // the cheekbone, the folds beside the nose and under the lip, darkening the colour as a painted texture carries its
  // light (an engine that adds its own occlusion wants it absent)
  // (an art direction's shade: its hue, the shade's colour at its deepest; `steps` hard bands, a cel look)
  const Sh = typeof D.shade === 'number' ? { amount: D.shade } : D.shade;
  // Keep the wider cavity response in the glTF ambient channel. An explicit
  // shade (including zero) owns the broad pass, avoiding two shadow bakes.
  let ambient;
  if (chart.parts?.head?.marks?.gameSkin && Sh == null && chart.occlusionAt) {
    // The underside of the jaw and the upper neck overlap on the spherical
    // chart. Fade the broad pass below the jaw before rasterizing that seam.
    const visibility = chart.occlusionAt(0.026, 3.2).map((v, i) =>
      1 - (1 - v) * smooth(0.012, 0.045, chart.vertices[i][2]));
    const broad = bakeVertex(chart, uvOf, N, NH, visibility, 1);
    ambient = Uint8Array.from(broad, v => byte(0.48 + 0.52 * v * v));
  }
  if (Sh?.amount > 0 && chart.occlusionAt) {
    const broad = bakeVertex(chart, uvOf, N, NH, chart.occlusionAt(SHADE.radius, SHADE.strength), 1);
    const hue = Sh.colour ? [1, 3, 5].map((j) => srgbLin(parseInt(Sh.colour.slice(j, j + 2), 16) / 255)) : [1, 1, 1], hl = Math.max(1e-6, 0.2126 * hue[0] + 0.7152 * hue[1] + 0.0722 * hue[2]);
    // (the multiplier at the deepest: as dark as the grey's, leaning to the hue)
    const floor = hue.map((v) => Math.min(1, (1 - SHADE.depth) * (1 + SHADE.tint * (v / hl - 1))));
    for (let i = 0; i < N * NH; i++) {
      let o = Math.max(0, Math.min(1, 1 - broad[i]));
      if (Sh.steps) o = Math.min(1, Math.floor(o * Sh.steps * 1.6) / Sh.steps);
      if (!(o > 0)) continue;
      const deep = Sh.curve === 'deep' ? Sh.amount * smoothKnee(o) : 0;
      for (let c = 0; c < 3; c++) { const m = 1 - Sh.amount * o * (1 - floor[c]), nb = SHADE.near * floor[c] / (1 - SHADE.depth); albedo[i * 4 + c] = Math.round(255 * toSrgb(Math.max(0, srgbLin(albedo[i * 4 + c] / 255) * (m + (nb - m) * deep)))); }
    }
  }
  return { page: N, pageH: NH, albedo, ao, ...(P.micro ? { micro: P.micro } : {}), ...(ambient ? { ambient } : {}), roughness: rough, translucency: trans, hair, fuzz, detail, classes, ...(P.fold ? { fold: P.fold } : {}), mmPerTexel: layout.mmPerTexel, faceUV: uvOf };
}
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/**
 * The share of a texel a follicle field covers (0 … 0.9): follicles on a jittered lattice `density` per cm², each a dot
 * of hair where it leaves the skin, wider the longer the hair (a stubble's lie covers more of the skin than a shave's
 * cut), at a texel of `mpt` mm. A texel finer than the lattice draws the dots; a coarser one their expected share.
 */
function follicles(A, density, lengthMm, mpt, seed, flow = null) {
  if (flow != null && A.marks?.beardGrain) {
    const { X, Y } = headXY(A);
    return stubbleAt(X, Y, density, lengthMm, mpt, seed, flow);
  }
  const sp = Math.sqrt(100 / Math.max(density, 0.1)), r = 0.07 + 0.09 * Math.min(lengthMm, 5);
  const expect = Math.min(0.9, (Math.PI * r * r) / (sp * sp) * (1 + 0.15 * Math.min(lengthMm, 5)));
  if (mpt > sp * 0.7) return expect * (0.85 + 0.3 * vnoise(A.around * A.girth * 1000 / 3, A.along * A.length * 1000 / 3, seed));
  // (a dot finer than the texel covers its area's share of it, never the whole texel: a stubble is a shadow of dots)
  const G = A.girth * 1000, x = A.around * G / sp, y = A.along * A.length * 1000 / sp, share = Math.min(1, (Math.PI * r * r) / (mpt * mpt));
  const fx = Math.sin(flow), fy = Math.cos(flow);
  const stretch = flow == null ? 1 : 1 + 0.85 * smooth(0, 4, lengthMm);
  let cov = 0;
  for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) {
    const cx = i + 0.15 + 0.7 * hash3(i, j, seed), cy = j + 0.15 + 0.7 * hash3(j, i, seed + 1);
    // a hair lies along its flow: its dot drawn out down the part a little
    const dx = x - cx, dy = y - cy;
    const d = Math.hypot((dx * fy - dy * fx) * stretch, (dx * fx + dy * fy) * 0.6 / stretch) * sp;
    cov = Math.max(cov, share * clamp01((r + 0.5 * mpt - d) / (0.5 * mpt)));
  }
  return Math.min(0.9, cov);
}

/**
 * The clipped scalp's length at an address (mm, or null off it): `grid` { n, mm } (hair-locks.js clipGrid: cells round
 * the head by along, −1 where no scalp falls) read bilinearly between its cells' middles, round the head wrapping, a cell
 * off the scalp taking no weight.
 */
function clipField(grid) {
  if (!grid?.mm?.length) return null;
  const n = grid.n, cell = (a, b) => grid.mm[Math.max(0, Math.min(n - 1, b)) * n + (((a % n) + n) % n)];
  return (A) => {
    const x = A.around * n - 0.5, y = A.along * n - 0.5, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    let v = 0, w = 0;
    for (const [a, b, k] of [[i, j, (1 - fx) * (1 - fy)], [i + 1, j, fx * (1 - fy)], [i, j + 1, (1 - fx) * fy], [i + 1, j + 1, fx * fy]]) { const m = cell(a, b); if (m >= 0 && k > 0) { v += m * k; w += k; } }
    return w > 0.05 ? v / w : null;
  };
}

const srgbLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/**
 * A per-vertex value baked into the page: each face's UV triangle filled with its corners' values (barycentric), then
 * dilated four texels past every island's edge (a seam samples across it, and must not read the empty page). Texels no
 * face covers keep `empty`.
 */
export function bakeVertex(chart, uvOf, N, NH, values, empty = 0) {
  const out = new Float32Array(N * NH).fill(NaN);
  chart.faces.forEach((tri, fi) => {
    if (!tri.every((vi) => chart.samples[vi] && !chart.samples[vi].enclosed)) return;   // (an enclosed face shares its texels with the skin over it)
    const uv = uvOf(fi), P = uv.map(([u, v]) => [u * N, (1 - v) * NH]), [A, B, C] = P;
    const area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (!area) return;
    const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(N - 1, Math.ceil(Math.max(A[0], B[0], C[0])));
    const y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(NH - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
    const va = tri.map((vi) => values[vi]);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const qx = x + 0.5, qy = y + 0.5;
      const w0 = ((B[0] - qx) * (C[1] - qy) - (B[1] - qy) * (C[0] - qx)) / area, w1 = ((C[0] - qx) * (A[1] - qy) - (C[1] - qy) * (A[0] - qx)) / area, w2 = 1 - w0 - w1;
      if (w0 < -0.02 || w1 < -0.02 || w2 < -0.02) continue;
      out[y * N + x] = w0 * va[0] + w1 * va[1] + w2 * va[2];
    }
  });
  for (let it = 0; it < 4; it++) {
    const prev = out.slice();
    for (let y = 0; y < NH; y++) for (let x = 0; x < N; x++) {
      const o = y * N + x; if (!Number.isNaN(prev[o])) continue;
      let s = 0, k = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= N || yy >= NH) continue; const v = prev[yy * N + xx]; if (!Number.isNaN(v)) { s += v; k++; } }
      if (k) out[o] = s / k;
    }
  }
  for (let i = 0; i < out.length; i++) if (Number.isNaN(out[i])) out[i] = empty;
  return out;
}

/**
 * Each face's three UVs on the page (null off the skin: the white texel). A face crossing its rectangle's seam takes its
 * low corners a turn on (the rectangle's extra column); a cap's apex (where `around` means nothing) takes its
 * neighbours' mean.
 */
export function faceUVs(chart, layout, { joined = false } = {}) {
  const N = layout.page, NH = layout.pageH ?? N, byKey = new Map(layout.rects.map((r) => [r.key, r])), white = [(WHITE / 2) / N, 1 - (WHITE / 2) / NH];
  const out = chart.faces.map((tri) => {
    let s = tri.map((vi) => chart.samples[vi]);
    // (`joined`: a corner the chart has no sample for, the lips' cut, takes a corner that has one)
    if (s.some((x) => !x)) { const has = s.filter(Boolean); if (!joined || !has.length) return null; s = s.map((x) => x || has[0]); }
    // (a face across two islands: before, the white texel, a pale jagged rim along every island's seam (the lips' cut,
    // the nostrils' edge); `joined` (realistic laws 19), its corners off the island most of its corners are on taken at
    // the nearest corner that is, so the face is the skin beside it)
    if (s.some((x) => x.key !== s[0].key)) {
      if (!joined) return null;
      const key = s.filter((x) => x.key === s[1].key).length >= 2 ? s[1].key : s[0].key, on = s.filter((x) => x.key === key);
      s = s.map((x) => (x.key === key ? x : on[0]));
    }
    const r = byKey.get(s[0].key); if (!r) return null;
    let us = s.map((x) => (((x.around - r.seam) % 1) + 1) % 1);
    if (Math.max(...us) - Math.min(...us) > 0.5) us = us.map((u) => (u < 0.5 ? u + 1 : u));
    // a cap's apex: its around is arbitrary; it takes the other two corners' mean
    us = us.map((u, k) => { const o = us.filter((_, q) => q !== k), m = (o[0] + o[1]) / 2; return (s[k].along < 0.015 || s[k].along > 0.985) && Math.abs(u - m) > 0.2 ? m : u; });
    return us.map((u, k) => [(r.x + (u / (1 + r.extra)) * r.w) / N, 1 - (r.y + s[k].along * r.h) / NH]);
  });
  return (fi) => out[fi] || [white, white, white];
}

/**
 * A tileable RELIEF tile: skin-relief.js's keratin, pores and grain (or, on glabrous skin, friction ridges) over a
 * `size` mm window at `px` texels, made periodic by blending the window with its three shifts and restoring the
 * variance the blend loses (a plain blend halves the contrast in the middle: a tile that reads flat where it repeats).
 * Returns heights (0 … 255, 128 the skin), a tangent-space normal map (RGB) and a cavity (the grooves' shadow).
 */
export function reliefTile(relief, { size = 12, px = 256, seed = 1, age = 0.35, strength = 1 } = {}) {
  const ridges = relief.ridges > 0;
  const R = ridges ? null : skinRelief({ region: { angle: 0, ...relief }, fidelity: 'micro', age, seed });
  const H = (x, y) => {
    if (!ridges) { const s = R.at(x, y); return [s.h, s.cavity]; }
    // friction ridges: parallel crests `ridges` mm apart along the tension, wandering, with seeded endings (a ridge's
    // phase steps where a minutia sits); pores on the crests
    const warp = 1.4 * (vnoise(x / 6, y / 6, seed) - 0.5) + 0.4 * (vnoise(x / 1.7, y / 1.7, seed + 2) - 0.5);
    const q = (y + warp) / relief.ridges, k = Math.floor(q), step = hash3(k, Math.floor(x / 2.5), seed + 4) < 0.08 ? 0.5 : 0;
    const crest = 0.5 + 0.5 * Math.cos(2 * Math.PI * (q + step)), pore = hash3(Math.floor(x / 0.45), k, seed + 6) < 0.25 ? Math.max(0, 1 - Math.hypot((x % 0.45) - 0.22, ((q % 1) - 0.5) * relief.ridges) / 0.06) : 0;
    const h = (crest - 0.5) * relief.furrow * 0.001 - pore * 0.02;
    return [h, (1 - crest) * 0.5 + pore * 0.4];
  };
  const S = size, n = px, hgt = new Float64Array(n * n), cav = new Float64Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i / n) * S, y = (j / n) * S, wx = x / S, wy = y / S;
    const w = [(1 - wx) * (1 - wy), wx * (1 - wy), (1 - wx) * wy, wx * wy], norm = Math.sqrt(w.reduce((a, b) => a + b * b, 0));
    const s = [H(x, y), H(x - S, y), H(x, y - S), H(x - S, y - S)];
    hgt[j * n + i] = (w[0] * s[0][0] + w[1] * s[1][0] + w[2] * s[2][0] + w[3] * s[3][0]) / norm;
    cav[j * n + i] = (w[0] * s[0][1] + w[1] * s[1][1] + w[2] * s[2][1] + w[3] * s[3][1]) / norm;
  }
  let mean = 0; for (const h of hgt) mean += h; mean /= n * n;
  let dev = 0; for (const h of hgt) dev = Math.max(dev, Math.abs(h - mean)); dev = dev || 1;
  const height = new Uint8Array(n * n), normal = new Uint8Array(n * n * 3), cavity = new Uint8Array(n * n);
  const mpp = S / n, at = (i, j) => hgt[((j + n) % n) * n + ((i + n) % n)];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const o = j * n + i;
    height[o] = byte(0.5 + 0.5 * (hgt[o] - mean) / dev);
    cavity[o] = byte(clamp01(cav[o] / 0.7));
    // the slope in mm per mm, wrapped at the edges (the tile is periodic)
    const dx = (at(i + 1, j) - at(i - 1, j)) / (2 * mpp) * 12 * strength, dy = (at(i, j + 1) - at(i, j - 1)) / (2 * mpp) * 12 * strength, l = Math.hypot(dx, dy, 1);
    normal[o * 3] = byte(0.5 - 0.5 * dx / l); normal[o * 3 + 1] = byte(0.5 - 0.5 * dy / l); normal[o * 3 + 2] = byte(0.5 + 0.5 / l);
  }
  return { px: n, size: S, height, normal, cavity };
}

/** The texture's channels as PNG buffers. */
export function dermalPngs(T) {
  const N = T.page, NH = T.pageH ?? N, B = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
  return {
    albedo: encodePngRgba(B(T.albedo), N, NH), roughness: encodePngGrey(B(T.roughness), N, NH), translucency: encodePngGrey(B(T.translucency), N, NH),
    hair: encodePngRgba(B(T.hair), N, NH), fuzz: encodePngGrey(B(T.fuzz), N, NH), ...(T.ao ? { ao: encodePngGrey(B(T.ao), N, NH) } : {}),
    ...(T.fold ? { fold: encodePngRgba(B(T.fold), N, NH) } : {}),
  };
}
export { encodePng };

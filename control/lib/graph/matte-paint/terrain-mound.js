/**
 * THE TERRAIN MOUND — a hero mound (matte-paint/hero-mound.js) as real terrain: a height field the land's own landform
 * operations shape (polygonizer/landform.js: peaks, strata, joints; and its erosion), rendered side-on from the play in
 * code and painted in the world's colours. Its ridges, gullies, ledges and spurs are the terrain's own, never drawn.
 *
 *   The SHAPE (`shape`): a PEAK (ridged peaks on a massif's bell, eroded: spurs and gullies running off it), a CRAG
 *   (sharper, shorter ridges, eroded: a jagged crest) or a MASSIF (peaks laid in hard and soft beds and jointed: a
 *   terraced block, its ledges grassed). Its edges fall away to the land.
 *   The VIEW: the field seen from the play a little from above, a floating horizon from its front back, each sample
 *   painting only what rises over the nearer land; its height normalised to the card's, its foot under the land.
 *   The PAINT: its normal lit by the world's sun as it falls on each column of the arc; ROCK where it is steep, GRASS
 *   where it lies back, SNOW over its snow line where the slope holds it (white where the sun finds it, the sky's blue in
 *   its shade); its back paler through the air within it, MIST in its foot; a WATERFALL (`falls`) down its face.
 *
 *   paintTerrainMound(spec) → { W, H, rgba, url }   hero-mound's spec (shape peak, crag or massif)
 *   TERRAIN_MOUND                                   the painter's words (each shape's operations and its erosion)
 *
 * Pure: the landform operations are seeded and integer-exact; the same spec, the same bytes.
 */
import { landformGrid, bakeGrid, applyLandform, gridSample, gridX, gridY } from '../polygonizer/landform.js';
import { encodePngRgba } from '../landscape/surface-textures.js';
import { vnoise } from '../era/dirt.js';

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (u) => { const v = u / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lin255 = (u) => { const v = u / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const srgb = (v) => Math.round(255 * (v <= 0.0031308 ? Math.max(0, v) * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));

/** The painter's words: the field's depth (a share of its breadth) and cells; the eye's rise (how much farther ground
 *  stands higher on the card); the bell a massif's body stands in; each shape's operations (in shares of the breadth
 *  and the height) and its erosion; where rock takes over (slope); the light's floor and gain; the air within. */
export const TERRAIN_MOUND = Object.freeze({
  depth: 0.62, res: 96, tilt: 0.18, bell: 0.6, foot: 6, sky: 1.5,
  shapes: Object.freeze({
    peak: Object.freeze({ wavelength: 0.3, sharp: 2, warp: 0.4, erosion: Object.freeze({ steps: 10, res: 96 }) }),
    crag: Object.freeze({ wavelength: 0.21, sharp: 3, warp: 0.5, erosion: Object.freeze({ steps: 10, res: 96 }) }),
    massif: Object.freeze({ wavelength: 0.3, sharp: 2, warp: 0.4, strata: Object.freeze({ thickness: 0.14, contrast: 0.8, dip: 10 }), joints: Object.freeze({ spacing: 0.055, band: 20, strength: 0.6 }), erosion: null }),
  }),
  rock: Object.freeze([0.9, 1.5]), light: Object.freeze([0.12, 1.05]), air: Object.freeze([0.1, 0.3]), mist: 0.3,
});

export function paintTerrainMound(s) {
  const T = TERRAIN_MOUND, K = T.shapes[s.shape] ?? T.shapes.peak, Wm = Math.abs(s.a1 - s.a0) * s.R, Dm = Wm * T.depth, H = s.H;
  // the field: a bell for the massif's body, the shape's operations over it, its edges falling to the land
  const g = landformGrid({ x0: 0, x1: Wm, y0: 0, y1: Dm, res: T.res }), cx = Wm / 2, cy = Dm * 0.5;
  bakeGrid(g, (x, y) => { const r = Math.hypot((x - cx) / (Wm * 0.42), (y - cy) / (Dm * 0.48)); return H * T.bell * Math.max(0, 1 - r * r) ** 1.5; });
  const ops = [{ op: 'peaks', height: H * 0.6, wavelength: Wm * K.wavelength, sharp: K.sharp, warp: K.warp, center: [cx, cy], radius: Wm * 0.42 }];
  if (K.strata) ops.push({ op: 'strata', thickness: H * K.strata.thickness, contrast: K.strata.contrast, dip: K.strata.dip });
  if (K.joints) ops.push({ op: 'joints', pattern: 'blocky', spacing: Wm * K.joints.spacing, band: K.joints.band, strength: K.joints.strength });
  applyLandform(g, ops, { seed: `mound:${s.seed}`, erosion: K.erosion });
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) { const r = Math.hypot((gridX(g, i) - cx) / (Wm * 0.5), (gridY(g, j) - cy) / (Dm * 0.5)); g.z[j * g.nx + i] *= 1 - smooth(0.75, 1, r); }
  // (its height normalised: its highest seen point at the card's top, under a little sky; its foot under the land)
  let top = 0, zmax = 0;
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) { const z = g.z[j * g.nx + i]; if (z > 0.05) { top = Math.max(top, z + T.tilt * gridY(g, j)); zmax = Math.max(zmax, z); } }
  const cardM = s.zTop - s.zLo, k = top > 0 ? (cardM - T.foot - T.sky) / top : 1;
  const Wp = Math.max(8, Math.round(Wm * s.ppm)), Hp = Math.max(8, Math.round(cardM * s.ppm));
  const ramps = { grass: s.grass.map((h) => hexRgb(h).map(lin)), rock: s.rock.map((h) => hexRgb(h).map(lin)), far: s.far.map((h) => hexRgb(h).map(lin)) }, mistC = hexRgb(s.mistColour ?? '#ffffff').map(lin);
  const at = (R, t) => { const last = R.length - 1, x = Math.max(0, Math.min(last, t * last)), i = Math.min(last - 1, Math.floor(x)), f = x - i; return R[i].map((v, q) => v + (R[i + 1][q] - v) * f); };
  const fa = at(ramps.far, 0.35), snowShade = at(ramps.far, 0.7), dir = s.a1 > s.a0 ? 1 : -1, S = (s.seed | 0) + 8101;
  const rgba = new Uint8Array(Wp * Hp * 4), e = g.dx * 0.75;
  for (let px = 0; px < Wp; px++) {
    const x = ((px + 0.5) / Wp) * Wm, a = mix(s.a0, s.a1, (px + 0.5) / Wp);
    // (this column's frame: along the arc, away from the play, up; the sun read in it)
    const t = [-Math.sin(a) * dir, Math.cos(a) * dir], out = [Math.cos(a), Math.sin(a)], sun = [s.sun[0] * t[0] + s.sun[1] * t[1], s.sun[0] * out[0] + s.sun[1] * out[1], s.sun[2]];
    let horizon = Hp;
    for (let j = 0; j < g.ny; j++) {
      const y = gridY(g, j), z = gridSample(g, x, y);
      if (z <= 0.05) continue;
      const row = Math.floor(Hp - (T.foot + k * (z + T.tilt * y)) * s.ppm);
      if (row >= horizon) continue;
      const gx = (gridSample(g, x + e, y) - gridSample(g, x - e, y)) / (2 * e), gy = (gridSample(g, x, y + e) - gridSample(g, x, y - e)) / (2 * e);
      const nl = Math.hypot(gx, gy, 1), d = (-gx * sun[0] - gy * sun[1] + sun[2]) / nl, slope = Math.hypot(gx, gy), h = z / Math.max(1e-3, zmax);
      const lit = Math.max(0, Math.min(1, T.light[0] + T.light[1] * Math.max(0, d) ** 0.9)), kk = 0.1 + 0.6 * lit;
      // (rock where steep, more of it up high; the lower slopes grassed but where they are sheer)
      const rocky = Math.min(1, Math.max(smooth(T.rock[0], T.rock[1], slope) * mix(0.35, 1, smooth(0.2, 0.5, h)), smooth(0.62, 0.9, h) * 0.6, smooth(2.2, 3, slope)));
      let c = at(ramps.grass, kk).map((v, q) => mix(v, at(ramps.rock, kk + 0.05)[q], rocky));
      if (s.snow > 0 && slope < 1.6) {
        const line = 1 - s.snow + 0.06 * (vnoise(x / 9, 0.5, S) - 0.5) * 2, w = smooth(line - 0.03, line + 0.03, h);
        if (w > 0) { const lightS = [1, 0.985, 0.95].map((v) => v * (0.8 + 0.2 * lit)), sc = lightS.map((v, q) => mix(snowShade[q], v, smooth(0.25, 0.55, lit))); c = c.map((v, q) => mix(v, sc[q], w)); }
      }
      // (the air within it: its back paler; mist lying in its foot)
      c = c.map((v, q) => mix(v, fa[q], T.air[0] + (T.air[1] - T.air[0]) * (y / Dm)));
      if (s.mist > 0) c = c.map((v, q) => mix(v, mistC[q], s.mist * T.mist * 2 * (1 - smooth(1, 0.3 * zmax, z))));
      for (let py = Math.max(0, row); py < horizon; py++) { const i = (py * Wp + px) * 4; rgba[i] = srgb(Math.min(1, c[0])); rgba[i + 1] = srgb(Math.min(1, c[1])); rgba[i + 2] = srgb(Math.min(1, c[2])); rgba[i + 3] = 255; }
      horizon = Math.max(0, row);
    }
    // (a WATERFALL, `falls` (a share across): a white thread from a third of the way down the column to its foot,
    // streaked as falling water is, its edges soft, spray widening at its foot; lit as the face it falls down)
    if (s.falls > 0) {
      const fw = Math.max(1.5, Wm * 0.018), dx = Math.abs(x - s.falls * Wm);
      if (dx < fw * 2.2) {
        let y0 = 0; while (y0 < Hp && rgba[(y0 * Wp + px) * 4 + 3] === 0) y0++;
        const start = y0 + Math.round((Hp - y0) * 0.32), foot = Hp - Math.round(T.foot * s.ppm * 0.6);
        for (let py = start; py < foot; py++) {
          const t = (py - start) / Math.max(1, foot - start), wid = fw * (0.55 + 0.45 * t) * (1 + 1.2 * smooth(0.82, 1, t));
          const edge = 1 - smooth(wid * 0.55, wid, dx), streak = 0.75 + 0.25 * vnoise(x / 0.6, py / (s.ppm * 6), S + 71), w = edge * Math.min(1, 0.4 + t * 2) * streak;
          if (w <= 0.02) continue;
          const i = (py * Wp + px) * 4, white = [0.92, 0.95, 0.98];
          for (let q = 0; q < 3; q++) rgba[i + q] = srgb(mix(lin255(rgba[i + q]), white[q], Math.min(1, w)));
          rgba[i + 3] = 255;
        }
      }
    }
    // (the sky over the column takes the colour at its top, so the cut's edge never filters to black)
    let y0 = 0; while (y0 < Hp && rgba[(y0 * Wp + px) * 4 + 3] === 0) y0++;
    if (y0 < Hp) for (let py = 0; py < y0; py++) for (let q = 0; q < 3; q++) rgba[(py * Wp + px) * 4 + q] = rgba[(y0 * Wp + px) * 4 + q];
  }
  return { W: Wp, H: Hp, rgba, url: `data:image/png;base64,${encodePngRgba(Buffer.from(rgba), Wp, Hp).toString('base64')}` };
}

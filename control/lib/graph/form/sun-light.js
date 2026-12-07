/**
 * THE SUN AS A BAKED LIGHT (the form render outdoors, gen-7): a building's faces baked as a room's are (era/stage.js
 * formLightFaces), their colour and their light apart, under the light a cube solves (era/cube-light.js) in the place
 * of a room's lamps. Each corner carries its BASE (the colour its paint asks for under no light) and the LIGHT the day
 * lays there (linear): the sky by how much of it the corner's face sees, what the ground throws back onto a face turned
 * down, and the sun by its cosine where the sun can see the corner. The page multiplies the two and lights only the
 * relief near the eye (scene/channels/form.js).
 *
 *   SUN_LIGHT    ground   what a face turned down takes of the light the ground stands in, where no ground is given
 *                lift     how far off a corner's face its shadow test starts (m), so a wall does not shade itself
 *   skyAt(n, light)       the light a face of normal `n` takes without the sun: the sky on a face turned up, the
 *                         ground's on one turned down, their mean on a wall (the cast rig's hemisphere, the same law)
 *   baseOf(hex, light, reference?, ground?)   the base a paint's colour asks for: that colour, shown on a face turned
 *                         `reference` (a world whose largest surfaces lie flat: its ground), else square to
 *                         the sun under the whole sky (the land's reference, era/cube-light.js), over the light there. → { base (linear),
 *                         unreached } (a channel past 1 held at 1: the colour is out of this light's reach)
 *   sunLitFaces(faces, light, { shadow?, ground?, keep? }) → { faces, unreached: [group] }
 *     faces     each with `corners`, `normal` and a `fill` (its paint, as it shows lit: a value never darkened by its turn
 *               to the sun); one in `keep` (a group left as painted: glass, a sign's glow) or with no normal is returned
 *               as it came
 *     light     { sun: [r,g,b], ambient: [r,g,b], dir: [x,y,z] } linear, in the solve's units (out = base × light);
 *               `dir` toward the sun
 *     shadow    (p, n) → 0..1, how much of the sun reaches p (era/sun.js makeSunShadow over what stands round it);
 *               absent, every corner the sun faces is lit
 *     ground    the ground's base (linear) under the building; absent, SUN_LIGHT.ground of the light it stands in
 *     lift      how far off its face a corner's shadow test starts (SUN_LIGHT.lift; a building dressed in thin
 *               layers over its walls, its courses, surrounds and panels, asks for more, so its own dress does not shade it)
 *     level     true: a face lying level (a road, a walk, a plaza, a deck's underside: its normal within LEVEL_Z of
 *               straight up or down) has its base solved on a face turned as it is, so under a low sun a road still
 *               shows its own paint and not the blue a sky-lit ground would take, and a soffit its own and not the dark
 *               the ground's bounce alone would leave it; a wall keeps `reference`. Absent, every face is as it was
 *     lamps     [{ at, key, radius, shadow? }] a night's own lights near (a street's lanterns): each corner takes a lamp's
 *               key by its falloff (form/room-light.js falloff, a room's) and its cosine where the lamp sees it, its
 *               `shadow` (p, n) → 0..1 tested where it carries one (era/sun.js makePointShadow); the paint's base stays
 *               solved under the sky's light, so a lamp's pool shows brighter than the paint. Absent or empty, not a byte
 *     albedo    true: each paint read as what it shows under a white light of one (a night's: the day's colour, lit by
 *               a moon far dimmer than the light its paint was chosen under), in the place of solved under `light`
 *     a face may carry `cornerNormals` (one a corner: drawn smooth), each corner lit by its own
 *     → each face its `fill` and `cornerFills` the base, `cornerLight` one linear [r,g,b] a corner, and `sunShare` one
 *       a corner: the share of that light the sun gives (0 in a baked shadow), by which a live shadow darkens it
 *       (scene/live-light.js)
 *
 * Pure: no dice, no clock. Nothing reads it yet.
 */
import { displayToLinear, encodeSrgb, luminance } from '../color-theorist/light.js';
import { falloff } from './room-light.js';

export const SUN_LIGHT = Object.freeze({ ground: 0.35, lift: 0.05 });

const r5 = (v) => Math.round(v * 1e5) / 1e5, r3 = (v) => Math.round(v * 1e3) / 1e3;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const hexOf = (lin) => '#' + lin.map((v) => Math.round(Math.max(0, Math.min(1, encodeSrgb(Math.max(0, v)))) * 255).toString(16).padStart(2, '0')).join('');

// what the ground throws back: its base under the light it stands in (the sky's, and the sun by how high it stands)
const groundOf = (light, ground) => {
  const up = Math.max(0, light.dir[2]);
  return [0, 1, 2].map((k) => (ground ? ground[k] : SUN_LIGHT.ground) * (light.ambient[k] + light.sun[k] * up));
};

export function skyAt(n, light, ground = null) {
  const G = groundOf(light, ground), t = 0.5 + 0.5 * Math.max(-1, Math.min(1, n[2]));
  return [0, 1, 2].map((k) => G[k] + (light.ambient[k] - G[k]) * t);
}

export function baseOf(hex, light, reference = null, ground = null) {
  // (a `reference` normal: the colour shown on a face turned so, under the sky it sees and the sun by its cosine, in the
  // place of a face square to the sun under the whole sky)
  const den = reference ? (() => { const s = skyAt(reference, light, ground), c = Math.max(0, dot(reference, light.dir)); return s.map((v, k) => v + light.sun[k] * c); })() : light.ambient.map((v, k) => v + light.sun[k]);
  const want = displayToLinear(hex).map((v, k) => v / Math.max(1e-6, den[k]));
  return { base: want.map((v) => Math.min(1, v)), unreached: Math.max(...want) > 1.005 };
}

const UP = Object.freeze([0, 0, 1]), DOWN = Object.freeze([0, 0, -1]), LEVEL_Z = 0.9;
export function sunLitFaces(faces, light, { shadow = null, ground = null, keep = null, lift = SUN_LIGHT.lift, reference = null, level = false, lamps = null, albedo = false } = {}) {
  const LM = Array.isArray(lamps) && lamps.length ? lamps : null;
  const bases = new Map(), unreached = new Set();
  const based = (f) => {
    const flat = level && Math.abs(f.normal[2]) > LEVEL_Z ? (f.normal[2] > 0 ? UP : DOWN) : null, key = flat ? `${f.fill}|${flat[2]}` : f.fill;
    if (bases.has(key)) return bases.get(key);
    const B = albedo ? { base: displayToLinear(f.fill).map((v) => Math.min(1, v)), unreached: false } : baseOf(f.fill, light, flat ?? reference, ground), out = { hex: hexOf(B.base), unreached: B.unreached };
    bases.set(key, out);
    return out;
  };
  const out = faces.map((f) => {
    if (!f || !Array.isArray(f.corners) || !Array.isArray(f.normal) || typeof f.fill !== 'string' || !/^#[0-9a-f]{6}$/i.test(f.fill) || (keep && keep.has(f.group))) return f;
    // (a face drawn smooth carries a normal a corner, `cornerNormals`: each corner lit by its own; one normal a face unsaid)
    const n = f.normal, B = based(f), CN = Array.isArray(f.cornerNormals) && f.cornerNormals.length === f.corners.length ? f.cornerNormals : null;
    const sky0 = skyAt(n, light, ground), cos0 = Math.max(0, dot(n, light.dir));
    if (B.unreached) unreached.add(f.group ?? '');
    const cornerLight = [], sunShare = [];
    for (let i = 0; i < f.corners.length; i++) {
      const c = f.corners[i], m = CN ? CN[i] : n, sky = CN ? skyAt(m, light, ground) : sky0, cos = CN ? Math.max(0, dot(m, light.dir)) : cos0;
      const s = cos > 0 ? (shadow ? shadow([c[0] + n[0] * lift, c[1] + n[1] * lift, c[2] + n[2] * lift], n) : 1) : 0;
      const sun = light.sun.map((v) => v * cos * s), all = sky.map((v, k) => v + sun[k]);
      if (LM) for (const l of LM) {
        const to = [l.at[0] - c[0], l.at[1] - c[1], l.at[2] - c[2]], d = Math.hypot(to[0], to[1], to[2]);
        if (d >= l.radius) continue;
        const ndl = d > 1e-6 ? dot(m, to) / d : 1;
        if (ndl <= 0) continue;
        const w = falloff(d, l.radius) * ndl * (l.shadow ? l.shadow([c[0] + n[0] * lift, c[1] + n[1] * lift, c[2] + n[2] * lift], n) : 1);
        if (w > 0) for (let k = 0; k < 3; k++) all[k] += l.key[k] * w;
      }
      const y = luminance(all);
      cornerLight.push(all.map(r5));
      sunShare.push(y > 1e-9 ? r3(Math.min(1, luminance(sun) / y)) : 0);
    }
    return { ...f, fill: B.hex, cornerFills: f.corners.map(() => B.hex), cornerLight, sunShare };
  });
  return { faces: out, unreached: [...unreached].sort() };
}

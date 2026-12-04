/**
 * THE CUBE'S STYLISED SKY — a light, almost flat sky in a cyan-azure at the top and a lavender at the horizon, the way a
 * stylised day paints it (measured off its reference frames with the frame law, era/frame-law.js: the zenith at L 0.79–0.81,
 * hue 223–238; the horizon at about the same value, a step toward violet, never near white). A physical sky is the
 * other way round: a deep ultramarine overhead and a white horizon, its value falling a third of the way up the frame.
 *
 *   stylisedSky(hue)        the sky at a zenith hue → { zenith, horizon, fog } #rrggbb (the cube's `light.sky`)
 *   readCubeSky(sky, { hue })   a cube's `light.sky`, its `stylised` word expanded (true: the hue handed in, the cube's
 *                           palette's sky, else STYLISED_SKY.hue; a number: that hue), its `clouds` checked
 *   cloudsUnder(ramp, L)    a cloud ramp ([[r, g, b]…], dark to light) with its lightest stop at OKLab L, each stop's
 *                           value scaled by the same share, its hue and chroma kept: a painted cloud short of the clip
 *
 * Pure: no dice, no clock.
 */
import { lchOf, oklch, rgbToHex } from '../color-theorist/oklab.js';

export const STYLISED_SKY = Object.freeze({
  hue: 228,
  zenith: Object.freeze({ L: 0.8, C: 0.1 }),
  // the horizon: about the zenith's value, a step toward violet, less colour
  horizon: Object.freeze({ L: 0.82, C: 0.055, turn: 18 }),
  // the fog a page without the cube's air hazes toward: the horizon's hue, greyed
  fog: Object.freeze({ L: 0.8, C: 0.03 }),
  // a painted cloud's lightest value, and how low a cube may set it
  clouds: Object.freeze({ at: 0.96, range: Object.freeze([0.8, 0.99]) }),
});

/** The stylised sky at a zenith hue. */
export function stylisedSky(hue = STYLISED_SKY.hue) {
  const Z = STYLISED_SKY.zenith, H = STYLISED_SKY.horizon, F = STYLISED_SKY.fog, h2 = (hue + H.turn) % 360;
  return { zenith: rgbToHex(oklch(Z.L, Z.C, hue)), horizon: rgbToHex(oklch(H.L, H.C, h2)), fog: rgbToHex(oklch(F.L, F.C, h2)) };
}

/** A cube's `light.sky`, its stylised word expanded. Throws naming the word; leaves a written sky as it is. */
export function readCubeSky(sky, { hue } = {}) {
  if (!sky || typeof sky !== 'object' || Array.isArray(sky)) return sky;
  let out = sky;
  if (sky.stylised !== undefined) {
    const { stylised, ...rest } = sky, s = stylised;
    if (!(s === true || (typeof s === 'number' && s >= 0 && s < 360))) throw new Error('light.sky.stylised is true (the cube\'s own sky hue) or a hue in degrees, 0..359: a light, nearly flat sky, cyan-azure overhead and lavender at the horizon');
    if (rest.zenith !== undefined || rest.horizon !== undefined) throw new Error('light.sky.stylised solves the zenith and the horizon itself: name the one or the colours, not both');
    out = { ...stylisedSky(s === true ? (hue ?? STYLISED_SKY.hue) : s), ...rest };
  }
  if (out.clouds !== undefined) {
    const [lo, hi] = STYLISED_SKY.clouds.range;
    if (!(typeof out.clouds === 'number' && out.clouds >= lo && out.clouds <= hi)) throw new Error(`light.sky.clouds is how light a painted cloud is at its lightest, OKLab L ${lo} to ${hi} (short of the clip)`);
  }
  return out;
}

/** A cloud ramp with its lightest stop at L, every stop's value scaled alike, its hue and chroma kept. */
export function cloudsUnder(ramp, L) {
  const top = Math.max(1e-6, ...ramp.map((c) => lchOf(c)[0])), k = L / top;
  return ramp.map((c) => { const [l, C, h] = lchOf(c); return oklch(l * k, C, h); });
}

export const cloudHex = (ramp) => ramp.map(rgbToHex);

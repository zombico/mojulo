/**
 * THE CUBE'S AIR — the air a geocube's outside is seen through, as the cube's own word (`light.air`), drawn on its page in
 * either era by the air channel (scene/channels/atmosphere.js). A recipe's own `air` stays what it was (gen-7 alone); a
 * cube's is the look's, so a painted (gen-6) page takes it too. The stylised look's three illusions of air, measured off
 * its reference frames (the frame law, era/frame-law.js):
 *
 *   the knee    the air starts at the edge of the play: clear inside the play's RADIUS, KNEE.at of the way hazed at it and
 *               KNEE.beyond at three times it. A radius sets the air's clear distance and visibility (Beer-Lambert, the
 *               channel's own law), so the land past the play is greyed and every seam past it hidden
 *   the colour  the air at the LAND's value: the far is greyed, never paled. `colour: 'land'` solves it in OKLab, its
 *               lightness the land's (the cube's grass and floor), its hue the sky's at the horizon, its chroma COLOUR.C;
 *               a hex is the cube's own
 *   the sun     the air toward the sun warmer and a little lighter (`sun`): the key's hue at the haze's value plus
 *               SUN.lift, mixed in by how near the view is to the sun. `'key'` solves it, a hex is the cube's own, false
 *               none (the air one colour every way)
 *
 *   readCubeAir(v)        a cube's `light.air`, checked: true, or { radius?, colour?, sun?, kind?, height?, glow?, blur? }
 *   solveCubeAir(cube)    the cube's air solved → { air: a recipe air's words (atmosphere.js readAtmosphere), toward:
 *                         '#rrggbb' | null, readout } | null
 *   kneeOf(radius)        the knee at a radius → { clear, visibility } in metres
 *
 * Pure: no dice, no clock.
 */
import { lchOf, oklch, rgbToHex, hexToRgb } from '../color-theorist/oklab.js';
import { ATMOSPHERE } from '../scene/channels/atmosphere.js';

export const CUBE_AIR = Object.freeze({
  // the knee: this share of a far thing's contrast taken at the play's radius, this share at three times it
  knee: Object.freeze({ at: 0.2, beyond: 0.85 }),
  // the play's radius in metres when the cube names none (a mascot's island: the measure the frames were read at)
  radius: 40,
  range: Object.freeze({ radius: Object.freeze([5, 300]) }),
  // the solved colour: its chroma; the land read as this mix of the grass and the floor
  colour: Object.freeze({ C: 0.03, grass: 0.7 }),
  // the sun's side: its lift in L over the haze, its chroma
  sun: Object.freeze({ lift: 0.05, C: 0.045 }),
});

const KEYS = ['radius', 'colour', 'sun', 'kind', 'height', 'glow', 'blur'];
const HEX = /^#[0-9a-f]{6}$/i;
const r1 = (v) => Math.round(v * 10) / 10, r3 = (v) => Math.round(v * 1000) / 1000;

/** The knee at the play's radius: the clear distance and the visibility (the 2% contrast distance) that take
 *  KNEE.at of a far thing at `radius` and KNEE.beyond at three times it, on the air channel's Beer-Lambert law. */
export function kneeOf(radius) {
  const a = -Math.log(1 - CUBE_AIR.knee.at), b = -Math.log(1 - CUBE_AIR.knee.beyond), q = b / a;
  const clear = (radius * (3 - q)) / (1 - q), sigma = a / (radius - clear);
  return { clear: r1(clear), visibility: r1(clear - Math.log(ATMOSPHERE.contrast) / sigma) };
}

/** A cube's `light.air`, read: true (every default), or its words. Throws naming the word. */
export function readCubeAir(v) {
  const say = `light.air is true, or { ${KEYS.join(', ')} }: the air the cube's outside is seen through, on either era's page`;
  if (v === true) return {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error(say);
  for (const k of Object.keys(v)) if (!KEYS.includes(k)) throw new Error(`light.air.${k} is not a setting (${KEYS.join(', ')})`);
  const [lo, hi] = CUBE_AIR.range.radius;
  if (v.radius !== undefined && !(typeof v.radius === 'number' && v.radius >= lo && v.radius <= hi)) throw new Error(`light.air.radius is the play's radius in metres (${lo} to ${hi}): the air is clear inside it and greys the land past it`);
  if (v.colour !== undefined && v.colour !== 'land' && !(typeof v.colour === 'string' && HEX.test(v.colour))) throw new Error('light.air.colour is \'land\' (solved at the land\'s value in the sky\'s hue) or #rrggbb');
  if (v.sun !== undefined && v.sun !== false && v.sun !== 'key' && !(typeof v.sun === 'string' && HEX.test(v.sun))) throw new Error('light.air.sun is \'key\' (the air toward the sun warmed to its key), #rrggbb, or false (one colour every way)');
  if (v.radius !== undefined && (v.kind !== undefined)) throw new Error('light.air: a radius sets the air\'s knee itself; name a kind (haze, mist, fog) or a radius, not both');
  return { ...v };
}

/** The cube's air solved (readGeocube's cube), or null when it names none. */
export function solveCubeAir(cube, { sky = null, key = null } = {}) {
  const v = cube?.light?.air;
  if (v === undefined || v === null || v === false) return null;
  const A = readCubeAir(v);
  // the land's value: its grass and its floor, in OKLab
  const g = lchOf(hexToRgb(cube.colour.grass)), f = lchOf(hexToRgb(cube.colour.floor)), w = CUBE_AIR.colour.grass;
  const landL = g[0] * w + f[0] * (1 - w);
  // the sky's hue at the horizon (the cube's own sky, else the one handed in: the reference's dome)
  const horizon = cube.light.sky?.horizon ? hexToRgb(cube.light.sky.horizon) : sky;
  const skyHue = horizon ? lchOf(horizon)[2] : 240;
  const colour = A.colour === undefined || A.colour === 'land' ? rgbToHex(oklch(landL, CUBE_AIR.colour.C, skyHue)) : A.colour.toLowerCase();
  // toward the sun: the key's hue at the haze's value lifted
  const keyHex = cube.light.sun?.color ?? key;
  const hazeL = lchOf(hexToRgb(colour))[0];
  const toward = A.sun === false ? null : typeof A.sun === 'string' && A.sun !== 'key' ? A.sun.toLowerCase()
    : keyHex ? rgbToHex(oklch(hazeL + CUBE_AIR.sun.lift, CUBE_AIR.sun.C, lchOf(hexToRgb(keyHex))[2])) : null;
  // the knee: a kind's measures where the cube names a kind, else the radius's
  const knee = A.kind === undefined ? kneeOf(A.radius ?? CUBE_AIR.radius) : null;
  const air = { ...(A.kind !== undefined ? { kind: A.kind } : {}), ...(knee ?? {}), colour,
    ...(A.height !== undefined ? { height: A.height } : {}), ...(A.glow !== undefined ? { glow: A.glow } : {}), ...(A.blur !== undefined ? { blur: A.blur } : {}) };
  return { air, toward, readout: { land: r3(landL), skyHue: Math.round(skyHue), radius: knee ? (A.radius ?? CUBE_AIR.radius) : null, ...(knee ?? {}), colour, toward } };
}

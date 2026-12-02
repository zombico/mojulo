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
 *               lightness the land's (the cube's grass and floor), its hue the sky's at the horizon (or `hue`), its chroma
 *               COLOUR.C (or `chroma`: a dusty day's air is near grey, a clear day's far hills a blue-violet); a hex is the
 *               cube's own
 *   the sun     the air toward the sun warmer and a little lighter (`sun`): the key's hue at the haze's value plus
 *               SUN.lift, mixed in by how near the view is to the sun. `'key'` solves it, a hex is the cube's own, false
 *               none (the air one colour every way)
 *
 *   the motes   (`motes`, opt-in) a sparse field of sunlit motes hanging over the play and drifting, in the sun side's
 *               colour lifted toward white: the air seen to be there
 *
 *   readCubeAir(v)        a cube's `light.air`, checked: true, or { radius?, colour?, chroma?, hue?, sun?, kind?, height?, glow?, blur?, motes? }
 *   solveCubeAir(cube)    the cube's air solved → { air: a recipe air's words (atmosphere.js readAtmosphere), toward:
 *                         '#rrggbb' | null, motes?: { count, size, radius, colour }, readout } | null
 *   cubeMotesInput(motes, { at, unit })   the motes as the page's motes channel takes them (scene/channels/motes.js): a
 *                         box over the play round `at` (the walk's spawn), lit through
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
  // the motes: how many hang over the play, how big (m), how high (m over the ground), how far they drift (m); their
  // colour the air's sun side lifted toward white (L, chroma)
  motes: Object.freeze({ count: 900, size: 0.1, low: 0.3, high: 8, drift: 0.35, L: 0.95, C: 0.05, range: Object.freeze({ count: Object.freeze([20, 3000]), size: Object.freeze([0.02, 0.3]) }) }),
});

const KEYS = ['radius', 'colour', 'chroma', 'hue', 'sun', 'kind', 'height', 'glow', 'blur', 'motes'];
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
  if (v.chroma !== undefined && !(v.chroma >= 0 && v.chroma <= 0.12)) throw new Error('light.air.chroma is how coloured the solved air is, OKLab chroma 0 to 0.12 (0.03 unless said: a dusty day\'s; a clear day\'s far hills hold 0.06 to 0.08)');
  if (v.hue !== undefined && !(v.hue >= 0 && v.hue < 360)) throw new Error('light.air.hue is the solved air\'s hue in degrees, 0..359 (the sky\'s at the horizon unless said)');
  if ((v.chroma !== undefined || v.hue !== undefined) && v.colour !== undefined && v.colour !== 'land') throw new Error('light.air: a written colour is the air\'s own; chroma and hue tune the solved one');
  if (v.sun !== undefined && v.sun !== false && v.sun !== 'key' && !(typeof v.sun === 'string' && HEX.test(v.sun))) throw new Error('light.air.sun is \'key\' (the air toward the sun warmed to its key), #rrggbb, or false (one colour every way)');
  if (v.motes !== undefined && v.motes !== false && v.motes !== true) {
    const M = v.motes, R = CUBE_AIR.motes.range;
    if (!M || typeof M !== 'object' || Array.isArray(M)) throw new Error('light.air.motes is true, false, or { count?, size?, colour? }: sunlit motes hanging over the play, drifting');
    for (const k of Object.keys(M)) if (!['count', 'size', 'colour'].includes(k)) throw new Error(`light.air.motes.${k} is not a setting (count, size, colour)`);
    if (M.count !== undefined && !(Number.isInteger(M.count) && M.count >= R.count[0] && M.count <= R.count[1])) throw new Error(`light.air.motes.count is how many hang over the play, a whole number ${R.count[0]} to ${R.count[1]}`);
    if (M.size !== undefined && !(M.size >= R.size[0] && M.size <= R.size[1])) throw new Error(`light.air.motes.size is a mote's size in metres, ${R.size[0]} to ${R.size[1]}`);
    if (M.colour !== undefined && !(typeof M.colour === 'string' && HEX.test(M.colour))) throw new Error('light.air.motes.colour is #rrggbb');
  }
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
  const colour = A.colour === undefined || A.colour === 'land' ? rgbToHex(oklch(landL, A.chroma ?? CUBE_AIR.colour.C, A.hue ?? skyHue)) : A.colour.toLowerCase();
  // toward the sun: the key's hue at the haze's value lifted
  const keyHex = cube.light.sun?.color ?? key;
  const hazeL = lchOf(hexToRgb(colour))[0];
  const toward = A.sun === false ? null : typeof A.sun === 'string' && A.sun !== 'key' ? A.sun.toLowerCase()
    : keyHex ? rgbToHex(oklch(hazeL + CUBE_AIR.sun.lift, CUBE_AIR.sun.C, lchOf(hexToRgb(keyHex))[2])) : null;
  // the knee: a kind's measures where the cube names a kind, else the radius's
  const knee = A.kind === undefined ? kneeOf(A.radius ?? CUBE_AIR.radius) : null;
  const air = { ...(A.kind !== undefined ? { kind: A.kind } : {}), ...(knee ?? {}), colour,
    ...(A.height !== undefined ? { height: A.height } : {}), ...(A.glow !== undefined ? { glow: A.glow } : {}), ...(A.blur !== undefined ? { blur: A.blur } : {}) };
  // the motes: over the play, the sun side's colour lifted toward white (or the cube's own)
  const MO = A.motes === undefined || A.motes === false ? null : A.motes === true ? {} : A.motes, MC = CUBE_AIR.motes;
  const motes = MO ? { count: MO.count ?? MC.count, size: MO.size ?? MC.size, radius: A.radius ?? CUBE_AIR.radius,
    colour: MO.colour ? MO.colour.toLowerCase() : rgbToHex(oklch(MC.L, MC.C, lchOf(hexToRgb(toward ?? colour))[2])) } : null;
  return { air, toward, ...(motes ? { motes } : {}), readout: { land: r3(landL), skyHue: Math.round(skyHue), radius: knee ? (A.radius ?? CUBE_AIR.radius) : null, ...(knee ?? {}), colour, toward } };
}

/** The cube's motes as the page's motes channel takes them (scene/channels/motes.js): one box over the play round `at`
 *  (the walk's spawn, page units), every mote in the sun (one light over the whole box), drifting. */
export function cubeMotesInput(motes, { at = [0, 0, 0], unit = 1 } = {}) {
  const u = unit > 0 ? unit : 1, M = CUBE_AIR.motes, R = motes.radius / u, r5 = (x) => Math.round(x * 1e5) / 1e5;
  const dec = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), c = hexToRgb(motes.colour).map((v) => r5(dec(v / 255)));
  const box = [at[0] - R, at[1] - R, at[2] + M.low / u, at[0] + R, at[1] + R, at[2] + M.high / u].map(r5);
  return { count: motes.count, boxes: [box], lights: [[r5(at[0]), r5(at[1]), r5(at[2] + M.high / u), r5(R * 4)]], color: c, size: r5(motes.size / u), drift: r5(M.drift / u) };
}


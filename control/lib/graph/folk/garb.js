/**
 * THE TOWN'S WARDROBE AND STANCES: what each of a town's people wears and how each stands, so a street is not one
 * outfit and one idle repeated. The CULTURE stays the town's (its kit's underlayer: hero-looks.js UNDERLAYERS, its
 * family of cloth and its shoes); the CUT is the person's: their role's garb, varied by their own dice within it.
 *
 *   garbOf(person, rail)  → the outfit language over the rail's (outfit/styles.js: top { sleeve, hem }, bottom
 *                           { leg } or { kind: 'skirt', leg, cut }, outer { … }, feet): by role, then the person's dice
 *     townie, partner     a tunic or a shirt, its sleeve one of four lengths; long legs or capris; a grown woman of the
 *                         house in a long skirt as often as not
 *     keeper              a shirt with its sleeves to the elbow under an open vest: the counter's
 *     master, apprentice  short sleeves, legs to the calf, boots: the work floor's
 *     farmhand, hand      short sleeves, legs to the knee or the calf, boots: the fields'
 *     elder               a long coat over a long top: the hall's
 *     child               short sleeves, legs to the knee
 *     the watch, a rank   their uniform (the service's, bodies.js wearUniform), not varied here
 *   garbOf(person, rail, wardrobe) the same cut, in a place's wardrobe (WARDROBES, below: folk `dress`)
 *   stanceOf(person)      → { gesture, idle } how they stand: `gesture` the hero door's stand (hero-gesture.js: relaxed,
 *                           hand-on-hip, a turn or a tilt of the head) minted into their body, `idle` which plays while
 *                           they stand: 'own' (the gesture held), 'library' (the shared idle, breathing) or 'crouch'
 *                           (the library's crouch: a worker at the work floor, a farmhand, a child at play)
 *
 * Pure: a person's dice are their path's, so a town dresses the same on every read and only grows.
 */
import { ANIME_FACE_MOVES } from '../polygonizer/anime-head.js';
import { ANIME_FACE_DEFS, ANIME_HAIR_DEFS } from '../polygonizer/anime-form.js';
const hash = (text) => { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };
// the n-th die of a person, 0 to 1
const die = (p, n) => (hash(`${p.path}:${n}`) % 10007) / 10007;
const pick = (p, n, xs) => xs[Math.floor(die(p, n) * xs.length)];

const isChild = (p) => p.sheet?.facets?.age === 'child';
const isWoman = (p) => p.sheet?.facets?.pole === 'female';

export function garbOf(p, rail, wardrobe = null) {
  const L = rail?.language ?? {}, top0 = L.top ?? {}, bottom0 = L.bottom ?? {};
  // (the culture's own: its shoes under every cut but the work's boots)
  const shod = (o) => (L.feet !== undefined && o.feet === undefined ? { ...o, feet: L.feet } : o);
  const cut = shod(cutOf(p, L, top0, bottom0));
  return wardrobe ? WEAR[wardrobe](p, cut, roleOf(p), top0.family ?? 'woven') : cut;
}

/**
 * A PLACE'S WARDROBE (folk `dress`): how one region's people dress over the culture's cut, so a harbour and a desert
 * town of the same world are told apart at a glance. Each takes the person's cut (their role's, above) and the same
 * dice, and gives their layer its colour from the wardrobe's own few (`dressTones`: the coat's, the apron's).
 *   wardrobeOf(word)  → the word read, or an error naming the wardrobes
 */
export const WARDROBES = Object.freeze({
  coastal: 'a harbour\'s: sleeves to the elbow or above, legs to the calf, an apron on the trades, a short canvas jacket on some',
  pilgrim: 'a shrine\'s: long tunics and long sleeves in pale cloth, a long closed robe on the hall\'s and the inn\'s, skirts to the ankle',
  northern: 'a cold country\'s: a wool coat on everyone, closed and collared, to the hip, the knee or the calf, long legs into boots',
  desert: 'a desert\'s: long sleeves and long tunics, wide trousers, an open robe to the ankle on most, skirts full to the ankle',
  courtly: 'a capital\'s: a waistcoat and a tailored coat to the knee on the men, long full skirts and a short jacket on the women',
});
const TONES = Object.freeze({
  coastal: { Outer: ['#3f5f6e', '#8a6a3e', '#2e4a3a', '#5a6a72'], Panel: ['#d8cfb8', '#b8ad94', '#7a5a3e'] },
  pilgrim: { Outer: ['#efe8d8', '#e2d6b8', '#c9b48a', '#d8d2c4'], Top: ['#efe8d8', '#e6dcc4', '#d6c8a8'] },
  northern: { Outer: ['#5a4030', '#3a3a42', '#6b5a46', '#7a2e2a', '#46503a'] },
  desert: { Outer: ['#d8c39a', '#3a4f7a', '#b0563a', '#efe6d2', '#6a3d5a', '#c98a3a'], Panel: ['#6a4a32', '#4e3a2a'] },
  courtly: { Outer: ['#24325c', '#1b1622', '#5a1e2a', '#3e4a3a', '#4a4a52'] },
});
export function wardrobeOf(w) {
  if (!Object.hasOwn(WARDROBES, w)) throw new Error(`dress: '${w}' is not a wardrobe (${Object.keys(WARDROBES).join(', ')})`);
  return w;
}
/** the colours a person's wardrobe gives their layers (their dice's pick of its few): palette groups over their own */
export function dressTones(p, wardrobe) {
  const T = TONES[wardrobe];
  return Object.fromEntries(Object.entries(T).map(([g, xs], i) => [g, pick(p, 20 + i, xs)]));
}
const roleOf = (p) => (p.as === 'hand' ? 'farmhand' : p.as === 'apprentice' ? 'master' : p.role);
const TRADES = new Set(['keeper', 'innkeeper', 'master']);   // (the trades an apron is worn at)
const grown = (p) => !isChild(p);
const WEAR = {
  coastal: (p, c, role, fam) => ({ ...c, top: { ...c.top, sleeve: pick(p, 21, ['short', 'elbow', 'elbow']) },
    ...(c.bottom?.kind !== 'skirt' ? { bottom: { ...c.bottom, leg: pick(p, 22, ['capri', 'capri', 'knee', 'long']) } } : {}),
    ...(grown(p) && TRADES.has(role) ? { panels: [{ at: 'front', length: 'knee', width: 0.75 }] } : {}),
    ...(grown(p) && role !== 'elder' && !TRADES.has(role) && die(p, 23) < 0.45 ? { outer: { family: fam, sleeve: 'long', hem: 'hip', open: true, cloth: 'canvas' } } : {}),
    feet: 'boots' }),
  pilgrim: (p, c, role, fam) => ({ ...c, top: { ...c.top, sleeve: pick(p, 21, ['long', 'threeQuarter']), hem: c.bottom?.kind === 'skirt' ? c.top.hem : 'tunic' },
    ...(c.bottom?.kind === 'skirt' ? { bottom: { ...c.bottom, leg: 'maxi' } } : {}),
    ...(grown(p) && (role === 'elder' || role === 'priest' || role === 'innkeeper' || die(p, 23) < 0.3) ? { outer: { family: fam, sleeve: 'long', hem: 'maxi', open: false } } : {}),
    feet: 'shoes' }),
  northern: (p, c, role, fam) => ({ ...c, top: { ...c.top, sleeve: 'long' },
    ...(c.bottom?.kind !== 'skirt' ? { bottom: { ...c.bottom, leg: 'long', into: 'boots' } } : {}),
    outer: { family: fam, sleeve: 'long', hem: isChild(p) ? 'hip' : pick(p, 22, ['hip', 'knee', 'knee', 'midi']), open: false, collar: true, cloth: 'wool' },
    feet: 'boots' }),
  // (a woman's robe closed to the ankle, a man's open over the tunic and the wide trousers, to the knee or the calf; at the
  // work floor no robe, a leather apron)
  desert: (p, c, role, fam) => ({ ...c, top: { ...c.top, sleeve: 'long', hem: c.bottom?.kind === 'skirt' ? c.top.hem : 'tunic' },
    bottom: c.bottom?.kind === 'skirt' ? { ...c.bottom, leg: 'maxi', cut: 'full' } : { ...c.bottom, leg: 'long', cut: 'wide' },
    ...(grown(p) && role === 'master' ? { panels: [{ at: 'front', length: 'knee', width: 0.7 }] }
      : grown(p) && die(p, 23) < 0.75 ? { outer: isWoman(p) ? { family: fam, sleeve: 'long', hem: 'maxi', open: false } : { family: fam, sleeve: pick(p, 22, ['long', 'threeQuarter']), hem: pick(p, 24, ['knee', 'midi']), open: true } } : {}),
    feet: 'shoes' }),
  courtly: (p, c, role, fam) => (isChild(p) ? c : isWoman(p)
    ? { ...c, top: { ...c.top, sleeve: 'long', hem: 'hip' }, bottom: { family: c.bottom?.family ?? fam, kind: 'skirt', leg: 'maxi', cut: 'full' },
      ...(die(p, 23) < 0.5 ? { outer: { family: fam, sleeve: 'long', hem: 'waist', open: true } } : {}), feet: 'shoes' }
    : { ...c, top: { ...c.top, sleeve: 'long', hem: 'hip', collar: 'shirt' }, bottom: { ...c.bottom, leg: 'long', cut: 'straight' }, waistcoat: true,
      outer: { family: fam, sleeve: 'long', hem: pick(p, 22, ['knee', 'knee', 'hip']), open: true, lapel: 'notch', shoulder: 'structured' }, feet: 'shoes' }),
};

/**
 * A WARDROBE'S TRIMS AND HEADWEAR: what finishes a person's clothes in a place's way, so no one stands in a plain cut. Every
 * person is finished with something at the waist (a belt or a sash, in the place's colours), and their dice add the
 * place's own: a harbour's broad-brimmed hats, a shrine's amber pendant, a cold country's fur hats, a desert's
 * embroidered yoke and headscarves. The headwear: a hat a headgear card (headgear/cards.js travelerHat, furHat), the
 * headscarf a hood drawn close over the head (a short cloak's, its hair under it). (A cloth's pattern is the realistic
 * body's lit export's alone, so the game body's detail is pieces.)
 *   trimOf(person, wardrobe, language) → { language, pieces, headgear? }   (a hood worn up: bodies.js puts it over no hair)
 */
const TRIM_TONES = Object.freeze({
  sash: { coastal: ['#b8433a', '#2f5a7a', '#d8b24a'], pilgrim: ['#e0bd62', '#c9b48a', '#efe8d8'], northern: ['#7a2e2a', '#c9a24a', '#3a5a4a'], desert: ['#a8322e', '#2e4a8a', '#e0a83a', '#5a2a5a', '#2e6a5a'], courtly: ['#c9a24a', '#5a1e2a', '#24325c'] },
  scarf: { desert: ['#efe6d2', '#a8322e', '#2e4a8a', '#c98a3a', '#2e6a5a', '#6a3d5a', '#1f1c22'] },
  braid: { desert: ['#e0a83a', '#efe6d2'] },
});
const LEATHER = ['#5e4636', '#3e2e24', '#7a5a3e'];
const belt = (p, n) => ({ kind: 'belt', at: 'waist', colour: pick(p, n, LEATHER) });
const sash = (p, n, w) => ({ kind: 'sash', colour: pick(p, n, TRIM_TONES.sash[w]) });
const braid = (p, n, w, motif) => ({ kind: 'bands', count: 1, at: 0.72, width: 0.08, arc: 0.6, standoff: 0.012, thick: 0.003, colour: pick(p, n, TRIM_TONES.braid[w]), motif, motifColour: pick(p, n + 1, TRIM_TONES.braid[w]), motifMode: 'emblem', motifSize: 0.06 });
const TRIMS = {
  coastal: (p, L, w) => ({ language: L, pieces: [die(p, 41) < 0.7 ? belt(p, 42) : sash(p, 42, w)], ...(grown(p) && !isWoman(p) && die(p, 43) < 0.35 ? { headgear: 'travelerHat' } : {}) }),
  pilgrim: (p, L, w, role) => ({ language: L, pieces: [sash(p, 42, w), ...(grown(p) && (role === 'priest' || role === 'elder' || die(p, 41) < 0.3) ? [{ kind: 'medallion', colour: '#d8902a' }] : [])] }),
  northern: (p, L) => ({ language: L, pieces: [belt(p, 42)], ...(die(p, 41) < 0.75 ? { headgear: 'furHat' } : {}) }),
  desert: (p, L, w) => {
    // (the headscarf on most grown women and some men; the embroidered yoke where no closed robe hides it)
    const scarf = grown(p) && die(p, 41) < (isWoman(p) ? 0.85 : 0.3), yoke = grown(p) && !(L.outer && !L.outer.open) && die(p, 43) < 0.6;
    return { language: L, pieces: [sash(p, 42, w), ...(yoke ? [braid(p, 44, w, pick(p, 46, ['diamond', 'star', 'chevron']))] : []),
      ...(scarf ? [{ kind: 'cloak', colour: pick(p, 47, TRIM_TONES.scarf.desert), hood: { worn: 'up', open: 20, depth: 'shallow', point: 'none' }, wrap: 0.4, hem: { part: 'torso', run: 0.55 } }] : [])],
    };
  },
  courtly: (p, L, w) => ({ language: L, pieces: [isWoman(p) || isChild(p) ? sash(p, 42, w) : belt(p, 42)] }),
};
export function trimOf(p, wardrobe, language) {
  const { language: L, ...rest } = TRIMS[wardrobe](p, language, wardrobe, roleOf(p));
  return { language: L, ...rest };
}

/**
 * A PERSON'S FIGURE (folk `vary`): their build read as a body (the sheet's HEIGHT and GIRTH as the tune's stature and
 * widths), stretched past the light tune a hero's build takes, and their own dice on top (a little taller or shorter, a
 * little fuller or slighter), so no two of a street stand alike. Over the tune `tune` (the build's and the sheet's):
 *   figureOf(person, tune) → the tune
 */
const FIGURES = Object.freeze({
  lithe: { stature: 1.03, shoulders: 0.92, waist: 0.9, hips: 0.95, depth: 0.92 },
  canonical: {},
  heroic: { stature: 1.05, shoulders: 1.06 },
  stout: { stature: 0.97, waist: 1.12, hips: 1.08, depth: 1.08, neckGirth: 1.1 },
  brute: { stature: 1.08, shoulders: 1.05 },
});
const RANGE = { stature: [0.85, 1.15], shoulders: [0.8, 1.25], waist: [0.8, 1.2], hips: [0.85, 1.2], depth: [0.85, 1.2], neckGirth: [0.7, 1.3] };
const r3 = (x) => Math.round(x * 1000) / 1000;
export function figureOf(p, tune = {}) {
  const f = FIGURES[p.sheet?.facets?.build] ?? {}, t = { ...tune };
  // (their own: up to 4% of height either way, and up to 7% of girth: the waist, the hips and the depth together)
  const tall = 1 + (die(p, 30) - 0.5) * 0.08, full = 1 + (die(p, 31) - 0.5) * 0.14;
  const at = (k, x) => { const [lo, hi] = RANGE[k]; t[k] = r3(Math.min(hi, Math.max(lo, (t[k] ?? 1) * x))); };
  at('stature', (f.stature ?? 1) * tall);
  for (const k of ['shoulders', 'neckGirth']) if (f[k]) at(k, f[k]);
  for (const k of ['waist', 'hips', 'depth']) at(k, (f[k] ?? 1) * full);
  return t;
}
function cutOf(p, L, top0, bottom0) {
  const top = (o) => ({ ...top0, ...o }), trousers = (o) => ({ ...bottom0, kind: 'trousers', ...o });
  if (isChild(p)) return { top: top({ sleeve: 'short', hem: 'hip' }), bottom: trousers({ leg: 'knee' }) };
  const role = p.as === 'hand' ? 'farmhand' : p.as === 'apprentice' ? 'master' : p.role;
  if (role === 'keeper') return { top: top({ sleeve: 'elbow', hem: 'hip' }), bottom: trousers({ leg: 'long' }), outer: { family: top0.family ?? 'woven', sleeve: 'none', hem: 'hip', open: true } };
  if (role === 'master') return { top: top({ sleeve: 'short', hem: 'hip' }), bottom: trousers({ leg: 'capri' }), feet: 'boots' };
  if (role === 'farmhand') return { top: top({ sleeve: 'short', hem: 'hip' }), bottom: trousers({ leg: pick(p, 1, ['knee', 'capri']) }), feet: 'boots' };
  if (role === 'elder') return { top: top({ sleeve: 'long', hem: 'hip' }), bottom: trousers({ leg: 'long' }), outer: { family: top0.family ?? 'woven', sleeve: 'long', hem: pick(p, 1, ['midi', 'maxi']), open: false } };
  // a townie, a partner: the house's own clothes, cut by the person's dice
  const sleeve = pick(p, 2, ['short', 'elbow', 'threeQuarter', 'long']), hem = pick(p, 3, ['hip', 'tunic']);
  const skirt = isWoman(p) && die(p, 4) < 0.5;
  return { top: top({ sleeve, hem: skirt ? 'hip' : hem }), bottom: skirt ? { family: bottom0.family ?? 'woven', kind: 'skirt', leg: pick(p, 5, ['midi', 'maxi']), cut: pick(p, 6, ['aline', 'full']) } : trousers({ leg: pick(p, 5, ['long', 'long', 'capri']) }) };
}

// the stands a grown person may hold (hero-gesture.js GESTURE_PRESETS and their head words); a child stands relaxed (the
// other stands are drawn for grown casts)
const STANDS = Object.freeze([['relaxed'], ['hand-on-hip'], ['relaxed', { head: { yaw: 18 } }], ['relaxed', { head: { pitch: -10 } }], ['hand-on-hip', { head: { yaw: -15 } }]]);
export function stanceOf(p) {
  if (isChild(p)) return { gesture: ['relaxed'], idle: die(p, 7) < 0.4 ? 'crouch' : 'library' };
  const role = p.as === 'hand' ? 'farmhand' : p.as === 'apprentice' ? 'master' : p.role;
  // (at their work: a worker crouched at it as often as not; one at a counter or a hall holds their stand)
  if ((role === 'master' || role === 'farmhand') && die(p, 7) < 0.5) return { gesture: ['relaxed'], idle: 'crouch' };
  if (role === 'keeper' || role === 'elder') return { gesture: pick(p, 8, [['relaxed'], ['hand-on-hip']]), idle: 'own' };
  return { gesture: pick(p, 8, STANDS), idle: die(p, 9) < 0.55 ? 'own' : 'library' };
}

/**
 * A PERSON'S HEAD (folk `vary`, the anime head): their hair and their face their own dice's, so a street is many faces.
 * The hair a style from their sex's wider pool (the anime head's families and its generic moves: ANIME_HAIR_MOVES; never
 * a named character's) at their own length, volume and fringe, an elder's shorter and grey, a seasoned head greying on
 * some; a moustache on some older men. The face an eye and a shape from the face moves (ANIME_FACE_MOVES), their age's
 * cast (a youth's younger, an elder's mature) and a little of their own on the head's width, the jaw, the nose and the
 * eyes' spacing, every dial within its range. Over the head the sheet gave (`hair`, `face`, the palette's Hair):
 *   headOf(person, { hair, face, Hair }) → { hair, face, Hair } or null (not the anime head)
 */
const HAIR_POOL = Object.freeze({
  male: ['short', 'short', 'spiky', 'messy', 'swept-back', 'swept-bangs', 'short-bangs', 'sleek', 'side-parted', 'long'],
  female: ['bob', 'hime', 'long', 'blunt-bob', 'side-tail', 'flipped-long', 'side-parted', 'heavy-bangs', 'swept-bangs', 'voluminous', 'peekaboo', 'sleek'],
});
// (an elder's: the short and the tidy)
const ELDER_POOL = Object.freeze({ male: ['short', 'swept-back', 'sleek', 'short-bangs'], female: ['bob', 'hime', 'sleek', 'blunt-bob'] });
const EYES = [null, 'tsurime', 'tareme', 'large-eyes', 'narrow-eyes'], SHAPES_OF = { male: [null, 'soft', 'sharp', 'strong-chin', 'mature'], female: [null, 'soft', 'sharp', 'button-nose', 'youthful'] };
const FACE_RANGE = Object.fromEntries(ANIME_FACE_DEFS.map(([k, , lo, hi]) => [k, [lo, hi]])), HAIR_RANGE = Object.fromEntries(ANIME_HAIR_DEFS.map(([k, , lo, hi]) => [k, [lo, hi]]));
const within = (R, k, x) => r3(Math.min(R[k][1], Math.max(R[k][0], x)));
const GREY = [0xd6, 0xd2, 0xca];
const greyed = (hex, t) => { if (!/^#[0-9a-f]{6}$/i.test(hex ?? '')) return hex; const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
  return `#${c.map((v, i) => Math.round(v + (GREY[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
export function headOf(p, { hair, face = {}, Hair } = {}) {
  const pole = isWoman(p) ? 'female' : 'male', age = p.sheet?.facets?.age ?? 'adult', old = age === 'elder' || age === 'seasoned';
  // the hair: its style, its own dials, the texture's volume kept (the sheet's), an elder's shorter
  const style = pick(p, 50, age === 'elder' ? ELDER_POOL[pole] : HAIR_POOL[pole]), v0 = (hair && typeof hair === 'object' && !Array.isArray(hair) ? hair.volume : null) ?? 1;
  const dials = { volume: within(HAIR_RANGE, 'volume', v0 * (0.96 + die(p, 51) * 0.12)), length: within(HAIR_RANGE, 'length', (age === 'elder' ? 0.85 : 1) * (0.88 + die(p, 52) * 0.24)),
    fringe: within(HAIR_RANGE, 'fringe', 0.85 + die(p, 53) * 0.3), part: within(HAIR_RANGE, 'part', (die(p, 54) - 0.5) * 0.24) };
  const moustache = pole === 'male' && old && die(p, 55) < 0.4 ? { moustache: r3(0.45 + die(p, 56) * 0.4) } : {};
  // the face: an eye, a shape, the age's cast, their own
  const moves = [pick(p, 60, EYES), pick(p, 61, SHAPES_OF[pole]), age === 'youth' || age === 'child' ? 'youthful' : old ? 'mature' : null].filter(Boolean);
  const F = { ...face };
  for (const m of moves) for (const [k, x] of Object.entries(ANIME_FACE_MOVES[m].face)) F[k] = k === 'tilt' ? (F[k] ?? 0) + x : (F[k] ?? 1) * x;
  for (const [k, n, amt] of [['width', 62, 0.06], ['jaw', 63, 0.1], ['nose', 64, 0.2], ['spacing', 65, 0.05], ['lower', 66, 0.06]]) F[k] = (F[k] ?? 1) * (1 + (die(p, n) - 0.5) * amt * 2);
  const out = Object.fromEntries(Object.entries(F).map(([k, x]) => [k, within(FACE_RANGE, k, x)]));
  // the colour: an elder's grey, a seasoned head greying on some
  const grey = age === 'elder' ? 0.55 + die(p, 57) * 0.35 : age === 'seasoned' && die(p, 58) < 0.4 ? 0.3 + die(p, 59) * 0.2 : 0;
  return { hair: [style, { ...dials, ...moustache }], face: out, ...(grey && Hair ? { Hair: greyed(Hair, grey) } : {}) };
}


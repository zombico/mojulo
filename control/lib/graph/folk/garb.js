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

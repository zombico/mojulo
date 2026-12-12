/** anime-styles.js — HEAD CASTS (the style poles): the anime head sculpted as an action figure is, the relations between
 * the face's structures tuned in clay, the head first and the body after it. A cast is named for its figure's scale and
 * theme (Shonen High: high-school-sized, action-themed), never for a kind of game: every cast is lit the same way, so
 * any game can field any of them and no game type tags a face. The casts are siblings: each a layer over the head's
 * base (its design base and, under hero laws 19, its form) and under the character: the child's face, a look, the
 * operator's own words and genki compose on top of it (anime-looks.js composeAnime), so a Shonen High rival and a Shonen
 * High heroine are both Shonen High. A minted adult on the formed head wears ANIME_STYLE_DEFAULT unless it names a cast
 * (motion-stamp.js withDefaultForm); `null` is the form's bare head.
 *
 * A cast names, per design base, its face (the studio's controls), its sculpt (the graphic face's words) and its body
 * tune, all as the door's own words; the head it wears (`head`: another base's, its face and sculpt under its own, so
 * Shonen High's female wears the male's head tuned); its body's rounding (`smooth`: the rounds its skin is split, on the
 * curved patch, body-smooth.js) and its chest (`chest`: its rib cage's width, its pectorals' and its bust's own words,
 * hero-form.js heroPlan `chest`); and its BANDS: a cast is a canon of its own, so a styled hero is advised against its
 * cast's feature bands (each one it names in place of the base's) and its core bands (`coreBands`, the body's measures,
 * hero-core-measures.js CORE_BANDS), never against the base it departs from.
 *
 * The door stores the word beside a RESOLVED stamp (`animeStyleResolved`, as a look's `lookResolved`): a later re-tuning
 * of a cast here never moves a stored row until its word is set again. Pure data and resolvers; no dice.
 */
import { resolveAnimeFace, ANIME_HAIR_MOVES } from './anime-head.js';
import { resolveAnimeSculpt } from './anime-sculpt.js';
import { resolveTune } from './hero-form.js';

/** the bodies of a style: a high-schooler's, a smaller head on a longer, skinnier frame, the neck slim under the jaw
 * (relative to the anime proportions the head wears) */
const LEAN_LONG = Object.freeze({ head: 0.94, stature: 1.03, legs: 1.03, neck: 1.04, neckGirth: 0.82, shoulders: 0.96, depth: 0.92, waist: 0.93, upperArm: 0.88, forearm: 0.9, thigh: 0.88, calf: 0.9 });
/** a grown martial hero's: a small head on a tall, heavy frame, the neck short and thick into the trapezius (thick, not a
 * column: at 1.25 it stood as wide as the jaw from the front) */
const HEAVY_HERO = Object.freeze({ armLength: 0.91, head: 0.88, stature: 1.05, neck: 0.92, neckGirth: 1.1, shoulders: 1.14, depth: 1.08, waist: 1.02, upperArm: 1.25, forearm: 1.18, thigh: 1.15, calf: 1.12 });
/** a schoolkid's: a big head on a short, slight frame, the neck thin */
const SCHOOL_KID = Object.freeze({ head: 1.1, stature: 0.88, legs: 0.95, torso: 0.96, neck: 0.94, neckGirth: 0.78, shoulders: 0.9, depth: 0.88, waist: 0.92, upperArm: 0.84, forearm: 0.86, thigh: 0.85, calf: 0.87 });

const CLASSIC_STYLES = Object.freeze({
  // SHONEN HIGH, high-school-sized and action-themed (first cast after Bleach and JJK): teen to early-20s leads, lean
  // and long faces; cool, aura, hype. The face longer
  // and narrower, the cheeks flat, the chin a narrow V set forward; the eyes smaller in the face, a hard upper lid
  // angled up to its tail, small irises and pupils; thin brows set low and angled (the female's straight, not arched);
  // in profile, the brow's ridge forward over the eye and the bridge rising from between the brows nearly straight to
  // the tip (after Yuji's), the male's jaw prominent and wider, its edge run back from the chin nearly level to a corner
  // set low under his ear (set back) and straight up to it (sculpt `jawLine`), nothing hanging behind the chin, the face's
  // side rounded down to that edge, the line on behind the ear into the back of the skull with no ledge to the nape, his
  // chin forward (the female's the same, on his head); the body
  // a high-schooler's, skinnier, its neck slim under the jaw, with a smaller head
  'shonen-high': Object.freeze({
    note: 'high-school-sized, action-themed (after Bleach and JJK): teen to early-20s leads, lean and long faces, hard angled eyes under low straight brows',
    male: Object.freeze({
      face: Object.freeze({ width: 0.94, lower: 1.08, cheekVolume: 0.88, lowerCheekVolume: 0.96, chin: 0.72, chinProjection: 1.11, jaw: 1.12, jawAngle: 0.9, browDepth: 1.3, eyeHeight: 0.93, eyeWidth: 0.98, iris: 0.95, tilt: 0.04, nose: 1.05 }),
      sculpt: Object.freeze({ lidWeight: 1.15, lidAngle: 8, lidTail: 1.2, browThick: 0.95, browGap: 0.55, browAngle: 9, pupil: 0.85, fissureHeight: 0.96, bridgeRoot: 0.06, jawHollow: 0.01, napeLift: 0.15, earBack: 0.04, jawLine: 1 }),
      // (the male an athletic lead's: the torso shorter and the legs longer, the shoulders over a narrow waist, a V; the
      // chest's depth and the waist less once the body was rounded, its silhouette no longer the rings' impression)
      tune: Object.freeze({ ...LEAN_LONG, head: 0.9212, torso: 0.95, legs: 1.0712, shoulders: 1.008, depth: 0.8556, waist: 0.8556 }),
      bands: Object.freeze({ eyeWidth: [0.17, 0.21], lid: [0.3, 0.45], mouthWidth: [0.25, 0.34], browGap: [0.3, 0.75] }),
      // (the body rounded: its skin split once on the curved patch, body-smooth.js; the female's the same)
      smooth: 1,
      // (his chest: the rib cage narrower than the form's under his shoulders, so his sides fall straight from the armpit
      // to the waist; no pectoral layer, the chest the torso's own smooth front)
      chest: Object.freeze({ width: 0.82, pec: false }),
      // (his core read in his own canon: an athletic lead's V, the waist narrower for the hips than the realistic band)
      coreBands: Object.freeze({ waistToHip: [0.8, 1.06] }),
    }),
    // the female: the MALE's head (`head`: his skull, his profile, his jaw's line to the back of the skull, his ear), and
    // over his face and sculpt her own layer, after Nobara's figure: her head smaller than his; her features softer (her
    // brow's ridge, her bridge and her nose lighter, her jaw narrower, softer and turned under into a small pointed chin,
    // her lids and brows less angled); her face one clean line from the cheekbone down to the pointed chin, front and three-quarter, no fullness bulging at the mouth: from the front a convex arc, fuller along the jaw and narrowing into a narrow chin; her eyes a little larger than his, almond under a heavier lash
    // flicked at its tail; her brows thinner; her mouth smaller; after the figure's proportions (the eye as drawn, its lid
    // band and lashes in it: about a quarter of the face's width, one eye's width apart, two fifths of the eye line to
    // the chin), her eyes larger than his and set wider, her lower face shorter, the eye line lower in it, the nose small and short (its tip raised under
    // a root that stays), the mouth narrow and raised with it, the gap between them kept (her bands the figure's, not his); her head seated back on her neck (`seatBack`: his head
    // sits forward on her slimmer neck; back, her face stands as far before her neck as his before his). Her body and
    // her hair are her cast's own
    female: Object.freeze({
      head: 'male',
      smooth: 1,
      // (her rib cage as narrow under her shoulders as his; her bust a fifth smaller than the form's)
      chest: Object.freeze({ width: 0.82, bust: Object.freeze({ size: 0.8 }) }),
      // (her core read in her own canon: the long-legged figure's waist narrower for the hips than the realistic band)
      coreBands: Object.freeze({ waistToHip: [0.6, 0.84] }),
      face: Object.freeze({ lower: 0.85, eyeHeight: 1.087, eyeWidth: 1.061, spacing: 1.04, iris: 1.08, jaw: 1.012, chin: 0.689, chinProjection: 0.94, cheekVolume: 1.026, lowerCheekVolume: 0.92, browDepth: 0.85, nose: 0.69 }),
      sculpt: Object.freeze({ pronasale: 0.038, stomion: 0.06, lidWeight: 1.12, lidTail: 1.04, lidFlick: 10, lidAngle: -3, browThick: 0.65, browAngle: -3, bridgeRoot: -0.035, tipProjection: 0.52, mouthWidth: 0.6, jawHollow: 0.01, napeLift: -0.03, seatBack: 0.08 }),
      // (the female long-legged and slim: the torso shorter, the legs longer, the waist narrow, the shoulders narrower; her
      // chest's depth less with his)
      tune: Object.freeze({ ...LEAN_LONG, head: 0.873, stature: 1.02, torso: 0.92, legs: 1.1021, waist: 0.8184, shoulders: 0.912, depth: 0.8556, hips: 0.95 }),
      bands: Object.freeze({ browThick: [0.2, 0.45], eyeLevel: [0.41, 0.45], pronasale: [0.28, 0.34], stomion: [0.19, 0.24], noseToMouth: [0.08, 0.12], eyeWidth: [0.19, 0.24], noseProjection: [0.035, 0.07], mouthWidth: [0.17, 0.24] }),
    }),
  }),
  // Z-FIGHTER, grown-hero-sized and martial-arts-themed (after a maquette of Goku): an adult fighter's head, small on a
  // heavy frame. The face broad at the cheekbones over flat cheeks, the jaw square and wide to a corner level with the
  // mouth, then running in to a narrow chin set forward; the brow's ridge heavy and forward; the eyes wide and low under
  // a heavy, straight upper lid angled down to the nose, small irises; the brows thick blocks set low on the eye and
  // angled hard down to the bridge; the nose small and pointed off a raised bridge; the mouth wide and low. The female
  // (after a maquette of Android 18) wears the male's head, as Shonen High's does (her own base's left the jaw hanging
  // under the skull in profile, past what its words could close), her layer a grown woman's face drawn Toriyama's way
  // over his, set apart from Shonen High's female where a face reads first: shorter and wider where hers is long, a
  // broader, rounded chin where hers is a sharp V, larger eyes set wider on the true almond (not the male head's flat
  // top), long thin brows a little arched, a tiny nose; her face one soft oval from under the ear to the chin (the jaw
  // fuller along its edge than the cheek, its corner low, the lower cheek slim, so no fullness bulges beside the mouth),
  // the mouth small, her head seated back on her neck
  'z-fighter': Object.freeze({
    note: 'grown-hero-sized, martial-arts-themed (after a Goku maquette): a small, square-jawed head on a heavy frame, wide low eyes under thick brows angled hard to the bridge; the female a short, soft oval with large almond eyes',
    male: Object.freeze({
      face: Object.freeze({ width: 1.05, lower: 1.0, cheekVolume: 0.84, lowerCheekVolume: 1.0, jaw: 1.22, jawAngle: 1.12, chin: 0.92, chinProjection: 1.08, browDepth: 1.3, eyeWidth: 1.06, eyeHeight: 0.9, iris: 0.9, tilt: 0.02, nose: 1.1 }),
      sculpt: Object.freeze({ lidWeight: 1.3, lidAngle: 10, lidTail: 1.1, browThick: 1.4, browGap: 0.4, browAngle: 12, pupil: 0.8, fissureHeight: 0.92, bridgeRoot: 0.05, mouthWidth: 1.1, stomion: -0.01, napeLift: 0.12, earBack: 0.03, jawLine: 1 }),
      tune: HEAVY_HERO,
      bands: Object.freeze({ fissure: [0.3, 0.5], lid: [0.3, 0.5], stomion: [0.15, 0.19] }),
    }),
    female: Object.freeze({
      head: 'male',
      face: Object.freeze({ width: 0.97, lower: 0.86, cheekVolume: 1.1, lowerCheekVolume: 0.9, jaw: 0.9, jawAngle: 0.9, chin: 0.85, chinProjection: 0.92, chinHeight: 0.95, browDepth: 0.85, eyeWidth: 1.03, eyeHeight: 1.12, spacing: 1.04, iris: 1.05, nose: 0.75 }),
      sculpt: Object.freeze({ fissureShape: 'almond', lidWeight: 0.9, lidAngle: -6, lidFlick: 8, fissureHeight: 1.06, browThick: 0.55, browAngle: -10, browArch: 0.01, browLength: 1.1, bridgeRoot: -0.02, tipProjection: 0.7, mouthWidth: 0.72, jawHollow: 0.01, seatBack: 0.08 }),
      tune: Object.freeze({ ...HEAVY_HERO, head: 0.92, stature: 1.03, neckGirth: 0.95, shoulders: 1.03, depth: 1, waist: 0.96, upperArm: 1.02, forearm: 1.02, thigh: 1.04, calf: 1.03 }),
      bands: Object.freeze({ eyeLevel: [0.4, 0.45], pronasale: [0.23, 0.3], stomion: [0.11, 0.17], browThick: [0.25, 0.45], lid: [0.3, 0.5], noseProjection: [0.05, 0.1], mouthWidth: [0.2, 0.3] }),
    }),
  }),
  // SCHOOL-KID HERO, schoolkid-sized and action-themed (after a Kishimoto-baseline figure, a twelve-year-old genin): a big
  // head on a short, slight frame. The skull round and the face a soft ELLIPSE, leaning toward Shonen High's but rounder:
  // its roundness from the outline (the head a little wide, the jaw broad, its corner high) curving in to a small pointed
  // chin, never from a pouch on the cheek (the lower cheek a little slimmer than the base's, so no chipmunk) nor a shelf
  // under the cheekbone; softer than Shonen High's (the jaw's line two thirds squared, the jaw not curved in, the
  // socket's planes shallower), its jaw closed up into the skull as his is (the underside rising from the chin to the
  // corner, then up behind the ear, the nape lifted to meet it); the eyes large and tall under a crisp upper lid lifted
  // to its tail, the irises large; the brows thin and a little angled; the nose small and not pointed, the mouth small. The female (after the same figure's heroine) wears the male's
  // head, as Shonen High's does: her features softer, her brow broader, her eyes a little larger, her chin as small
  'school-kid-hero': Object.freeze({
    note: 'schoolkid-sized, action-themed (after a Kishimoto-baseline genin figure): a big round head on a short, slight frame, a soft elliptical face to a small pointed chin, large crisp eyes, a small mouth',
    male: Object.freeze({
      face: Object.freeze({ width: 1.08, lower: 0.93, cheekVolume: 1.02, lowerCheekVolume: 0.93, jaw: 1.09, jawAngle: 1.16, chin: 0.68, chinHeight: 0.92, chinProjection: 1.04, browDepth: 1, eyeWidth: 1.06, eyeHeight: 1.08, iris: 1.04, tilt: 0.03, nose: 0.75 }),
      sculpt: Object.freeze({ lidWeight: 1.1, lidAngle: 6, lidTail: 1.1, browThick: 0.85, browGap: 0.8, browAngle: 6, fissureHeight: 1.05, mouthWidth: 0.88, tipProjection: 0.85, orbit: -0.01, jawHollow: -0.01, jawLine: 0.65, napeLift: 0.12 }),
      tune: SCHOOL_KID,
      bands: Object.freeze({ eyeLevel: [0.4, 0.45], pronasale: [0.23, 0.3], stomion: [0.12, 0.17], browThick: [0.3, 0.6], noseProjection: [0.06, 0.12], mouthWidth: [0.24, 0.34] }),
    }),
    female: Object.freeze({
      head: 'male',
      face: Object.freeze({ foreheadDepth: 1.08, eyeHeight: 1.03, eyeWidth: 1.03, iris: 1.05, jaw: 0.94, chin: 0.86, cheekVolume: 1.02, browDepth: 0.85, nose: 0.85 }),
      sculpt: Object.freeze({ lidWeight: 1.1, lidFlick: 10, lidAngle: -2, browThick: 0.7, browAngle: -3, tipProjection: 0.85, mouthWidth: 0.9, seatBack: 0.04 }),
      tune: Object.freeze({ ...SCHOOL_KID, head: 1.08, stature: 0.87, hips: 0.95 }),
      bands: Object.freeze({ eyeWidth: [0.19, 0.23], browThick: [0.2, 0.45], lid: [0.3, 0.45], noseProjection: [0.06, 0.12], mouthWidth: [0.2, 0.32] }),
    }),
  }),
});
// Keep the Shonen High body, head registration and joint fit. Each face layer below
// replaces its counterpart before the usual male -> female composition.
const action = CLASSIC_STYLES['shonen-high'];
export const ANIME_STYLES = Object.freeze({
  ...CLASSIC_STYLES,
  'modern-anime': Object.freeze({
    note: 'expressive action leads with curved cheeks, tapered lashes and luminous painted eyes',
    male: Object.freeze({
      ...action.male,
      face: Object.freeze({ ...action.male.face, width: 0.98, lower: 1.04, jaw: 1.04, cheekVolume: 0.96, chin: 0.8, eyeWidth: 1.06, eyeHeight: 1.06, iris: 1, tilt: 0.025 }),
      sculpt: Object.freeze({ ...action.male.sculpt, finish: 'modern-soft', fissureShape: 'hooded-taper', lidFlat: 0.55, lidWeight: 1.07, lidAngle: 13, lidFlick: 14, browThick: 0.84, browAngle: -6, browGap: 1.18, pupil: 1.02, catchlight: 1.24, irisOval: 0.93, fissureHeight: 1.03 }),
      bands: Object.freeze({ ...action.male.bands, eyeWidth: [0.18, 0.23] }),
    }),
    female: Object.freeze({
      ...action.female,
      face: Object.freeze({ ...action.female.face, lower: 0.88, chin: 0.73, jaw: 0.96, eyeHeight: 1.12, eyeWidth: 1.06, iris: 1.04, tilt: 0.025 }),
      sculpt: Object.freeze({ ...action.female.sculpt, fissureShape: 'leaf-taper', lidFlat: 0.55, earLevel: 0.009, lidWeight: 1.12, lidTail: 1.16, lidAngle: 9, lidFlick: 15, browThick: 0.74, browGap: 1.5, irisOval: 0.94, pupil: 1.12, catchlight: 1.17, jawHollow: 0.004 }),
      bands: Object.freeze({ ...action.female.bands, mouthWidth: [0.17, 0.27], eyeWidth: [0.2, 0.26], fissure: [0.4, 0.56] }),
    }),
  }),
});
export const ANIME_STYLE_NAMES = Object.freeze(Object.keys(ANIME_STYLES));
/** the cast a minted adult on the formed head wears when it names none (motion-stamp.js withDefaultForm) */
export const ANIME_STYLE_DEFAULT = 'shonen-high';

/** Error strings (empty = valid): a style is one of ANIME_STYLE_NAMES */
export function validateAnimeStyle(spec, label = 'animeStyle') {
  if (spec === undefined || spec === null) return [];
  return typeof spec === 'string' && ANIME_STYLES[spec] ? [] : [`${label}: one of ${ANIME_STYLE_NAMES.join(', ')} (a head cast, lit like every other, for any game; ${ANIME_STYLE_NAMES.map((n) => `${n}: ${ANIME_STYLES[n].note}`).join('; ')})`];
}
// Stamp each silhouette with its cut. Only the accent reach changes with
// scale. Keep the fitted cap, eye clearance and ear guides independent.
function signatureHair(word, look) {
  const shapes = name => ANIME_HAIR_MOVES[name].hair.shapes;
  const scale = { lead: 1, heroine: 0.84, rival: 0.92, stoic: 0.73 }[look];
  const signature = { replace: [], scale };
  if (word === 'z-fighter') {
    // Spread the lead's fan across the crown. Gather it high on the long cut
    // and slope it back on the close crop.
    const fan = structuredClone(shapes('flare-crown').carrots);
    if (look === 'heroine') for (const lock of fan) {
      lock.at = [180 + (lock.at[0] - 180) * 0.46, 61];
      lock.dir = [lock.dir[0] * 0.7, lock.dir[1] + 0.36, 0.78];
    }
    if (look === 'stoic') for (const lock of fan) lock.dir[2] += 0.76;
    if (look === 'heroine') {
      fan[0].at = [186, 78];
      fan[0].dir = [0.17, 0.98, 0.62];
      fan[0].length = 1.04;
      fan[1].dir = [-0.86, 0.57, 0.63];
    }
    signature.carrots = fan;
    signature.peppers = [
      { at: [245, 78], dir: [-0.38, 0.86, 0.62], length: 0.71, width: 0.28, bend: 0.12 },
      { at: [112, 61], dir: [0.85, 0.45, 0.68], length: 0.75, width: 0.29, bend: 0.14 },
      { at: [225, 42], dir: [-0.69, 0.04, 0.86], length: 0.69, width: 0.26, bend: 0.15 },
    ];
  } else if (word === 'shonen-high') {
    // Uneven steps under a long hook. Mirror the flow at the rival's part.
    const hooks = structuredClone(shapes('razor-sweep').peppers);
    hooks.splice(3, 1);
    hooks[0].length = look === 'stoic' ? 0.99 : 1.12;
    hooks[1].dir[1] = -0.34;
    hooks[2].length = 0.67;
    signature.peppers = hooks;
    signature.bananas = [
      { at: [24, 62], dir: [-1, -0.35, -0.25], length: 1.32, width: 0.34, bend: 0.37 },
      { at: [75, 47], dir: [0.82, -0.69, 0.3], length: 0.59, width: 0.2, bend: 0.27 },
    ];
    if (look === 'rival') for (const lock of [...hooks, ...signature.bananas]) {
      lock.at[0] = 360 - lock.at[0];
      lock.dir[0] *= -1;
    }
  } else {
    // A rolled crown leads into two face-framing arcs and a layered nape.
    signature.bananas = structuredClone(shapes('comma-wave').bananas.slice(0, 2));
    signature.peels = [-1, 1].map(side => ({
      at: [side * 63, 38], dir: [side * 0.36, -1, -0.08], length: side < 0 ? 1.42 : 1.24,
      width: 0.2, bend: 0.44, flat: 0.27, cup: 0.42,
    }));
    const length = { lead: 1.05, heroine: 1.88, rival: 1.28, stoic: 0.93 }[look];
    const fall = { ...shapes('ribbon-fall').layers[0], length, bend: 0.22, lift: 0.14, droop: 1.38, vary: 0.12, blunt: 0.05 };
    // A shorter central hem leaves the longer side pieces clear of the neck.
    signature.layers = [
      { ...fall, az: [84, 144], count: 3 },
      { ...fall, az: [144, 216], count: 3, length: length * 0.59 },
      { ...fall, az: [216, 276], count: 3, length: length * 0.95 },
    ];
  }
  return signature;
}

/** The stamp the door stores beside the word: each design base's face, sculpt and tune resolved, and its bands */
export function resolveAnimeStyle(word) {
  const S = ANIME_STYLES[word]; if (!S) throw new Error(validateAnimeStyle(word)[0]);
  // (an entry that wears another's head, `head`: that entry's face and sculpt under its own, and its bands under its own)
  const cel = word === 'z-fighter' || word === 'shonen-high';
  const pole = (P) => {
    const H = P.head ? S[P.head] : null;
    const { from: _f, ...face } = resolveAnimeFace([H?.face, P.face].filter(Boolean)); const { from: _t, ...tune } = resolveTune([P.tune]);
    return { ...(P.head ? { head: P.head } : {}), ...(P.smooth ? { smooth: P.smooth } : {}), ...(P.chest ? { chest: structuredClone(P.chest) } : {}), ...(P.coreBands ? { coreBands: structuredClone(P.coreBands) } : {}), face, sculpt: resolveAnimeSculpt([cel && { finish: 'cel-taper' }, H?.sculpt, P.sculpt].filter(Boolean)), tune, bands: structuredClone({ ...(H?.bands ?? {}), ...P.bands }) };
  };
  // Named physiques keep their build. Borrow only part of the style's
  // limb proportions, and let the jaw follow the neck around its home size.
  // Store the weights here so old casts retain their original silhouettes.
  const bodyFit = {
    'z-fighter': { length: 0.78, bulk: 0.34, shoulders: 0.22, reach: HEAVY_HERO.armLength, head: 1, jaw: 0.48 },
    'shonen-high': { length: 0.85, bulk: 0.41, shoulders: 0.48, reach: 0.91, head: 0.97, jaw: 0.32 },
    'modern-anime': { length: 0.35, bulk: 0.21, shoulders: 0.28, reach: 0.9, head: 1.12, jaw: 0.38 },
  }[word];
  // Keep the mapping on the stored style so earlier drawings retain their nose.
  const noses = cel || word === 'modern-anime' ? { heroine: 'button', lead: 'wedge', rival: 'blade', stoic: 'roman' } : null;
  const brows = word === 'modern-anime' && {
    heroine: { browShape: 'taper', browArch: 0.012, browAngle: -9 },
    lead: { browAngle: 3, browArch: -0.005 },
    rival: { browShape: 'taper', browArch: 0.005, browAngle: 4 },
    stoic: { browAngle: -14, browArch: -0.009, browLength: 1.04 },
  };
  // Store cut-specific guides alongside the facial profiles. Lock edits
  // are relative to the fitted cap, so the same cut follows head size.
  const cuts = bodyFit && {
    heroine: { family: 'long', layer: { hairline: { front: 0.58, split: 0.83 }, veil: 0.4, fineLocks: true, lift: { fringe: 0.025 }, backNotch: 0.88, ridge: 0.65, flute: 0.28, clump: 1.06, taper: 0.88, part: -0.14,
      locks: { 'fringe-3': { tx: 0.10, ty: 0.07, tz: 0.10 }, 'fringe-5': { tx: -0.07, ty: -0.205, tz: 0.10 },
        'left-temple-1': { tx: 0.08, tz: -0.13 }, 'right-temple-1': { tx: -0.09, tz: -0.13 } } } },
    lead: { family: 'short', layer: { hairline: { front: 0.60, split: 0.76 }, veil: 0.45, fineLocks: true, lift: { fringe: 0.024 }, crownAccents: 'grow', part: 0.12, sweep: -0.22, clump: 1.09, fringe: 1.06,
      locks: { 'fringe-3': { tx: -0.10, ty: word === 'shonen-high' ? -0.195 : -0.09, tz: 0.13 }, 'fringe-5': { tx: -0.11, tz: 0.12 } } } },
    rival: { family: 'bob', layer: { hairline: { front: 0.61, split: 0.85 }, veil: 0.72, fineLocks: true, lift: { fringe: 0.023 }, backNotch: 0.92, part: 0.18, sweep: -0.28, ridge: 0.31, flute: 0.21, fringeGroups: [[1, 2], [2, 3, 4], [5, 6, 7]], length: 1.06, clump: 1.10,
      locks: { 'fringe-3': { cx: 0.18, cz: 0.04, tx: -0.05, ty: 0.051, tz: 0.04 }, 'fringe-5': { cx: 0.075, tx: 0.08, ty: 0.03, tz: 0.08 },
        'left-temple-1': { tx: 0.19, tz: -0.18 }, 'right-temple-1': { tx: -0.10, tz: -0.12 } } } },
    stoic: { family: 'short', layer: { hairline: { front: 0.68, split: 1 }, fineLocks: true, lift: { fringe: 0.022 }, part: -0.10, sweep: 0.14, clump: 1.10, taper: 0.89, fringe: 0.88,
      locks: { 'fringe-3': { tx: 0.07, tz: 0.12 }, 'fringe-5': { tx: -0.06, tz: 0.13 } } } },
  };
  // Leave a window for the ear between the sideburn and the back sweep.
  if (cuts) for (const cut of [cuts.lead, cuts.stoic]) for (const side of ['left', 'right']) {
    cut.layer.locks[side + '-temple-1'] = { cz: -0.22, tz: -0.33, ty: 0.09 };
    cut.layer.locks[side + '-temple-2'] = { cz: 0.16, tz: 0.18, ty: 0.1 };
  }
  // The fitted cap and secondary locks are common to all three casts.
  // Direct the lead's six primary locks with the existing guide offsets.
  if (cuts && word !== 'modern-anime') {
    const martial = word === 'z-fighter', lead = cuts.lead.layer;
    Object.assign(lead, martial
      ? { part: 0.04, sweep: -0.1, clump: 1.21, fringe: 0.92, ridge: 0.55 }
      : { part: -0.25, sweep: 0.38, clump: 1.02, fringe: 1.13, ridge: 0.27 });
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      lead.locks['crown-' + side + '-' + i] = martial
        ? { tx: side * (0.035 - 0.06 * i), ty: 0.06 + 0.095 * i, cy: 0.045 }
        : { tx: 0.045, ty: -0.075 + 0.04 * side, tz: 0.065, cx: 0.035 };
    }
  }
  if (cuts) for (const [look, cut] of Object.entries(cuts)) cut.signature = signatureHair(word, look);
  return { word, ...(bodyFit ? { bodyFit, cuts } : {}), male: pole(S.male), female: pole(S.female), ...(noses ? { noses, ...(brows ? { brows, gaze: true } : {}), mouths: { heroine: 'petal', lead: 'confident', rival: 'knowing', stoic: 'firm' } } : {}) };
}
/** a hero's style layer for its design base (`pole`): { face, sculpt, tune, bands, word } from its stamp, or null */
export const animeStyleOf = (hero, pole) => (hero?.animeStyle && hero.animeStyleResolved?.[pole] ? { word: hero.animeStyleResolved.word, ...hero.animeStyleResolved[pole] } : null);

// outfit/principles — the laws a worn outfit build obeys, as arithmetic over its dials (armor/principles.js is the
// model: a suit is one item spread over bones; an outfit is one look spread over the body's parts).
//
//   1. SILHOUETTE FIRST. One silhouette per outfit, carried by `fit`: ease is in body measure (× the cast's scale),
//      never centimetres, so an outfit fits any cast.
//   2. CLOTH HUGS AND TAPERS. Shoulders, waist and hips are supports; the ease keeps the body's own RATIOS (the calf over
//      the ankle, the ribs over the waist), so a limb's definition survives the cloth. A hem falls away only where it is
//      CUT to: a short sleeve, an untucked tail, trousers cut `straight` or `wide` (TROUSER_CUTS), a skirt by its cut. A
//      top falls from what holds it out (the bust, the shoulder blades) and returns to the waist. A WAISTBAND has no ease:
//      it sits on what it is worn over (the skin, a tucked tail), and the cloth takes its ease back by the hips' widest.
//   3. HEMS LAND ON LANDMARKS. Lengths are words (LENGTHS), never numbers: a sleeve ends at the cap, mid upper arm, the
//      elbow, mid forearm or the wrist; a top at the ribs, the waist, the hip or mid-thigh; a leg at the crotch, mid
//      thigh, the knee, mid calf or the ankle; a skirt at the upper thigh, mid thigh, the knee, mid calf or the ankle.
//   4. LAYERS NEST. An outer layer carries more ease than the one under it, and the two part by one clear VALUE STEP
//      (armour law 10): the readout warns when they do not. An OUTER layer (a vest, a jerkin, a jacket, a coat) goes
//      over the top and the bottom; worn OPEN, the opening shows what is under it, and its edges take the trim.
//   5. ONE FOCAL PER OUTFIT: a collar, a placket or a belt. Contrast and ornament spend there first.
//   6. THE EDGE IS THE ORNAMENT FIELD: hems, cuffs, collars, waistbands and plackets take the trims; `ornament` reaches
//      the focal (1), then the cuffs, hems and waistband (2), then the seams (3).
//   7. CONSTRUCTION IS HONEST. KNIT lies close, its edges ribbed, no placket; WOVEN stands off, with a placket and
//      buttons, cuffs, a waistband and a side seam.
//   8. STYLIZE IS ONE CURVE: toward 1 more ease and flare, fewer and bigger buttons, broader trims.
//   9. CLOTH NEVER LOCKS A JOINT: every piece skins as the skin under it (body-garment.js).
//  10. THE DRAWN FIGURE. On a hero drawn anime a top or trousers with no `fit` of their own lie close: a knit is a
//      second skin, a woven fitted (trousers cut `straight` or `wide` keep their fall). The silhouette's flair is the
//      outer layer, the skirt and the panels.
//
// Pure arithmetic; no dice.
//
// THE UPDATE LAW. OUTFIT_LAWS_VERSION is stamped on every minted build, and it covers the whole chain an outfit's bytes
// pass through: these laws, the expander's passes (expand.js) and the garment kernel they drive (body-garment.js,
// body-paint.js). So:
//   a. The KERNEL ONLY GROWS. A garment piece's existing fields never change meaning; new behaviour is a new field,
//      absent → as before (body-garment's `proportional` and `dense` were added this way).
//   b. The EXPANDER PICKS fields by laws version. A change that moves a seeded outfit's bytes is a new version: bump
//      OUTFIT_LAWS_VERSION, keep the old version's choices reachable for rows stamped with it (`build.laws`), and
//      record the move in the changelog.
//   c. The PIN decides. outfit-laws.char.test.js hashes every seeded card's garment rings on the anime casts: a moved
//      hash without a bump fails, and a bump re-pins the new version beside the kept old one.
// Version 1 is the laws 3.1.0 ships with (rewritten in place before that release, when nothing had been minted).
// Version 2 (1114) DRESSES THE CHEST AS CLOTH LIES ON IT, in the designed pieces (polygonizer/outfit-plan.js): a gown's,
// a robe's or a tunic's bodice lies smooth from a short band above the waist to the shoulders (body-garment.js `lie`:
// it bridges the body's dents along its length, so no ring stands proud of its neighbours as a roll), and a MANTLE is a
// short cape over the shoulders with a clasp at the throat (the cape fit), where version 1 drew it as a band with a
// buckle round the upper chest, which read as a belt there and was made one on the realistic body. And every piece on the
// trunk, the cut's and the designed, names its `shoulder` (body-garment.js layShoulders): on a body with shoulder forms,
// the tiered body's, its cloth runs from the neckline over the shoulder into the sleeve's head or to an armhole on the
// shoulder point; elsewhere the cut's rings are as in version 1.

// Version 3 (1130) TAKES THE WAIST IN under cloth hung from it, in the cut (expand.js): a skirt, a coat's skirt and a drape
// panel start at the waist on what they are worn over (body-garment.js `waistEase`) and widen to their ease as the hips
// do, where version 2 stood each off by its whole ease at the waistband, so a long coat over a skirt and the panels over
// both stepped out there as a shelf. And a hero's designed pieces (polygonizer/outfit-plan.js) are sized by the figure's
// own scale, its cast's and its stature's, where version 2 drew them at the canonical size on every hero (a hero's plan
// has no creature neck to read its size off); and a pair of wings is rooted on the trunk's own back at the shoulder
// blades, where version 2 set it at canonical offsets that left a small or narrow trunk's wings beside it. Everything else
// is version 2's.

// Version 4 (1201) HANGS CLOTH FROM THE BODY, not from a tail, in the cut (expand.js): a skirt, a coat's skirt and a drape
// panel name `hangFrom: 'body'` (body-garment.js legHull), so the hips' widest ring they fall from is the body's and the
// legs' garments', and a tail they lie over (a vest's, a waistcoat's, a top worn out: a piece that ends before the legs
// part) lifts them over its own heights only, the cloth falling back in under its hem. Version 3 took the tail's flared
// hem for the hips, and the cloth held out from it to the hem: an apron over an open vest stood off the legs as a board,
// a knee coat over a waistcoat belled from the waist. Everything else is version 3's.
// Version 5 gives new modern anime shirts a continuous cloth front over their painted lining.
// Version 6 joins close modern anime trouser legs to their seat at a shared pelvic ring.
// Version 7 supports the gusset, knee fold and boot opening on those trousers.
// Version 8 carries the rounded seat into the rear panels of close trousers.
// Version 9 carries a shared centre seam from the hip to the lower seat.
// Version 10 gives the first free trouser band room for a raised thigh.
// Version 11 rounds the side profile of joined trousers.
// Version 12 joins the default woven straight trousers over the anime hip.
// Versions 13–18 belong to the separate tailoring studies. Do not reinterpret those recipes here.
// Version 19 follows the bust under close anime tops before subsequent layers are fitted.
// Version 20 rolls the fitted front into the shoulder instead of ending at the armhole.
export const OUTFIT_LAWS_VERSION = 20;
export const supportsOutfitLaws = v => Number.isInteger(v) && ((v >= 1 && v <= 12) || (v >= 19 && v <= OUTFIT_LAWS_VERSION));

export const OUTFIT_DIALS = Object.freeze({
  stylize: 'realism 0 → stylized 1: one proportion curve for the whole outfit (law 8)',
  fit: 'slim 0 … 0.5 … 1 relaxed: the silhouette (law 1), and how far a hem cut to fall away falls (law 2)',
  coverage: '0 → 1: lengths step shorter below 1, a step for each third (law 3)',
  ornament: '0–3: the edge budget (law 6), spent on the focal first',
});

/** law 3: the lengths per slot, shortest first */
export const LENGTHS = Object.freeze({
  sleeve: ['none', 'cap', 'short', 'elbow', 'threeQuarter', 'long'],
  hem: ['crop', 'waist', 'hip', 'tunic'],
  leg: ['brief', 'short', 'knee', 'capri', 'long'],
  skirt: ['micro', 'mini', 'knee', 'midi', 'maxi'],
  coat: ['waist', 'hip', 'tunic', 'knee', 'midi', 'maxi'],
});
/** a skirt's cut: how far it widens per metre it falls below the hips (law 2), before stylize */
export const SKIRT_CUTS = Object.freeze({ pencil: 0, aline: 0.1, full: 0.24 });
/** law 2: a trouser leg's cut — `ease` the share of the family's ease, `hang` the share of the hang at its hem, `thigh`
 * the share of the hang already reached at the knee (a wide leg falls from the hip) */
/** BREECHES' girth over the body (cm, at its landmarks: body-garment.js GIRTH_LANDMARKS), a card's own over it, and their
 * SWELL down the thigh (body-garment.js `swell`: where, a share of the thigh from the hip, and how much more ease there, m
 * at scale 1): the balloon is below the crotch, the thigh's widest ring only its top */
export const BREECHES = Object.freeze({ hip: 7, thigh: 9, knee: 2, calf: 0.5, ankle: 0.5 });
export const BREECHES_SWELL = Object.freeze([0.38, 0.032]);
export const TROUSER_CUTS = Object.freeze({
  // (breeches, the riding and the soldier's galife: full at the hip and the thigh, close from the knee down: a girth
  // preset, BREECHES, under the card's own)
  breeches: { ease: 1, hang: 0, thigh: 0 },
  skinny: { ease: 0.4, hang: 0, thigh: 0 },
  tapered: { ease: 1, hang: 0, thigh: 0 },
  straight: { ease: 1, hang: 1, thigh: 0.4 },
  wide: { ease: 1.3, hang: 3, thigh: 0.5 },
});
/** law 7: the families' own ease (m at scale 1) and construction */
export const FAMILIES = Object.freeze({
  knit: { ease: 0.004, placket: false, rib: true },
  woven: { ease: 0.009, placket: true, rib: false },
});

const lerp = (a, b, t) => a + (b - a) * t;

/** laws 1, 2 and 8: every outfit multiplier from the dials */
export function outfitProportion({ stylize: s = 0, fit = 0.5 } = {}) {
  return {
    ease: lerp(0.6, 1.8, fit) * lerp(1, 1.5, s),     // the standoff over the supports
    hang: lerp(0.3, 2.2, fit) * lerp(1, 2.2, s),     // the extra ease at a free hem, × the family's ease
    trim: lerp(1, 1.8, s),                            // trim bands broader
    button: lerp(1, 2, s), buttonStep: lerp(1, 1.6, s),   // buttons bigger and fewer
  };
}

/** law 3 with `coverage`: a length word stepped shorter by (1 − coverage) in thirds, never past the shortest */
export function stepLength(slot, word, coverage = 1) {
  const L = LENGTHS[slot], i = L.indexOf(word); if (i < 0) return word;
  return L[Math.max(0, i - Math.round((1 - coverage) * 3))];
}

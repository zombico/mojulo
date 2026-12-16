/** hero-form.js — the HERO FORM: a human ring plan on the vajra rest skeleton, and its TUNE.
 *
 * `heroPlan({ cast, register, girth, headScale, scale, palette, head, body, tune })` returns a `layered-plan-v1` plan
 * whose JOINTS are the figure's vajra rest landmarks (figure-vajra.js STAND, scaled by a figure-cast preset or dial map,
 * then into metres), so the rig's core is the figure's own rest pose and every pose word, gait and emote resolves the
 * same way it does on the SVG figure. The MESH is not the vajra field: it is rings along those joints — a torso trunk, a
 * neck, a head trunk (chin → crown), a THIGH LOFT from the hip crest to the knee (the two thighs carry the pelvis between
 * them, so there is no pelvis part: the streamlined read), and one straight loft per remaining limb bone (upper arm,
 * forearm with a swell, a mitten hand, shank with a calf, a foot whose overshoot behind the ankle is the heel, toes).
 * Proportion is data: start from a cast word, then edit the radii, station heights and `e` for THIS human. `register`
 * sets the art style (slot family and superellipse exponent) for every ring at once. Colour is the palette by group.
 * Face, hair and adornments are not here: the head is a blank trunk until a head is worn as an include. The neck names
 * the trunk family (it is a segment that reads as part of the midline).
 *
 * THE TUNE (`tune`): proportion as PERCENTAGES OF THE CAST'S OWN BASELINE, the contract the body proportion lab
 * established — thirteen relative controls in five groups (TUNE_GROUPS), each a ratio about 1 applied to the cast's
 * dials and body radii: lengths move joints only (figure-cast re-seats the soles), widths and thicknesses scale rings
 * about their own centres, `stature` and `head` are the two uniform scales. A tune is a MOVE word (HERO_MOVES), an
 * object of keys, or a list of either resolved left → right with ratios composing by PRODUCT (`['athletic',
 * { shoulders: 1.05 }]` is broader still); a group word expands first so an explicit key in the same object wins, as
 * figure-cast's aggregates do. A unit ratio is an exact no-op, so `tune: {}` changes no bytes. TUNE_RANGES are the
 * lab's comfortable exploration limits: `tuneWarnings` advises past them, nothing refuses (docs/bicycles.md).
 *
 * The canonical JSON lives at docs/examples/ring-plans/hero.plan.json, written by hero.plan.mjs (a re-export of this). */
import { PLAN_SCHEMA, r6, SLOT_FAMILIES, ringPoints, segmentShape, segmentBind, shapeId } from './station-loft-plan.js';
import { BREAST_FIELD, breastHeight, breastSpan } from './breast-field.js';
import { heroHand } from './hero-hand.js';
import { heroFoot } from './hero-foot.js';
import { CLAVICLE_IN } from './figure-vajra.js';
import { mirrorPid } from './station-loft.js';
import { settle } from './station-loft-body.js';
import { castArmature, resolveCast, validateCast, composeCast, CAST_PRESETS } from './figure-cast.js';
import { ratioControls } from './ratio-controls.js';
import * as dmath from '../../util/dmath.js';
import { withMath } from '../../util/math-scope.js';

/** vajra rest units → metres: the canonical figure's crown lands at 1.80 m */
export const SCALE = 1.8;
export const REGISTERS = {
  lowpoly: { slots: 'ring6', limbSlots: 'limb6', e: 2 },
  round: { slots: 'ring8', limbSlots: 'limb6', e: 2 },
  chamfer: { slots: 'ring8', limbSlots: 'ring8', e: 6 },
  box: { slots: 'ring8', limbSlots: 'ring8', e: 12 },
};
export const PALETTE = { Skin: '#d9a77e', Top: '#3d6fa8', Bottom: '#2c3a55', Shoes: '#4a3526' };
/** a gloved cast's hands (HEROBOT_PROPORTIONS `glove`): the cartoon glove's white, under the operator's `Glove` */
export const GLOVE_WHITE = '#f3f5f8';
/** the hero's own cast words, on top of figure-cast's presets: a cast is dials on the vajra rest plus a girth */
export const HERO_CASTS = {
  // hip spans narrow enough that the thighs meet at the crotch and stay close to the knee (a reference read: the
  // legs stand together, the hips are one mass); the shoulders sit a little inside the canonical span
  male: { dials: { shoulderSpan: 0.96, shoulderDrop: 8, hipSpan: 0.62 }, girth: 1, scale: 1, body: { waist: 0.165, chest: 0.22, chestDepth: 0.115, hip: 0.1, thigh: 0.086, calf: 0.067, arm: 0.061, neck: 0.066 } },
  // The female is an independent arrangement of the same vajra girdles, not a uniformly reduced male.
  // Relaxed shoulders lead into a short waist transition; the wider pelvic girdle continues through the
  // upper thighs before tapering at the knee. Chest depth belongs to the torso envelope by default. The
  // optional bust control remains available for a character that specifically calls for separate mounds.
  female: { silhouette: 'female', headScale: 1.06, dials: { shoulderSpan: 0.80, shoulderDrop: 11, hipSpan: 0.62, lumbar: 0.98, thoracic: 0.98, thigh: 1.02, shank: 1.02 }, girth: 1, scale: 0.94,
    body: { waist: 0.15, chest: 0.195, chestDepth: 0.13, hip: 0.137, hipDepth: 0.108, thigh: 0.11, calf: 0.056, arm: 0.054, neck: 0.052, bust: 0 } },
};
/** the BODY controls (metres, before girth): the radii the eye reads a build off. A cast carries its own defaults.
 * `bust` is the radius of each of two mounds on the chest, 0 for none: they protrude from the chest station, meet the
 * mirror plane only inside the torso (the cleft between them) and read as a circular W from below. `forearm` is the
 * forearm's ring radius at the elbow and its swell; null takes the arm's, so the two thicknesses are separate controls
 * that agree by default. */
/** The midsection's construction: `structured` (the default: the vajra core; `pelvis` is the basin, turned by the hip line
 * alone, a `lumbar` bone carries the pelvis hub to the navel, the pelvis part, converged legs) or `streamlined` (the
 * hero before it: the thigh lofts carry the pelvis between them, one `pelvis` bone from the pelvis hub to the navel). */
export const HERO_CORES = ['streamlined', 'structured'];
export const DEFAULT_CORE = 'structured';
const CORE_HEM = Object.freeze({ pelvis: 0.5, lumbar: 0.5 });
/** the structured core's femur, slanting in from the hip joint to the knee (degrees from vertical, front view): the
 * female's wider pelvis over a narrower knee slants more; the knee keeps its own radius plus KNEE_CLEAR off the midline */
const FEMUR_IN = Object.freeze({ female: 8, male: 4 });
const KNEE_CLEAR = 0.014;
/** the structured pelvis per body (hero-form PELVIS): `flare` the outer edge at the iliac rim, halfway down and at the hip joints as shares
 * of the way from the waist to the hip's full width (reached at the trochanter); `front` how far the midline front
 * recedes under the hem at the rim, the joints, the trochanter and the crotch (m: the female's front falls away to the
 * pubis, the male's holds nearer the belly line); `sacrum` the back's step out over the hem; `crotch` its height under the
 * hip joints (of the lumbar run); `crotchHalf` / `inner` the basin's half-width at the crotch (of the hip joint's x) and at
 * the trochanter (of the hip's width); `glute` the seat's step out behind the hem at the hip joints (m) */
/** the structured torso per body (hero-form TORSO): rings on the vajra rib egg (vajra-body.js ribCageLines: widest in its
 * lower third, narrowing to the inlet) between the five the dress addresses. Widths are drawn half-widths: `waist` the
 * navel ring (of the hem's), `rib` the costal ring's share of the way from the navel to the chest, `chest` the chest ring
 * (of the cast's chest), `lat` the armpit ring (of the shoulder joint's x: the male's back is widest there), `yoke` how far
 * the shoulder ring sits inside the joint and `capRise` how far over it (of the arm's radius: the ring meets the top of
 * the arm's own cap, so the cap reads as the deltoid outside it), `trap` the trapezius
 * ring's share of the way from the shoulder ring to the neck; `chestZ` the chest ring's height (of the navel → neck run);
 * `depth` the half-depths of the navel, costal, armpit, shoulder and trapezius rings (m, × the depth tune) and `chestDepth`
 * the chest ring's (of the cast's); `yc` the chest, armpit, shoulder and trapezius rings' centres (m, + forward); `e` the
 * superellipse of the navel … trapezius rings in a round register (a box register keeps its own) */
const TORSO_FORM = Object.freeze({
  female: Object.freeze({ waist: 0.88, rib: 0.55, chest: 0.86, lat: 0.93, yoke: -0.1, capRise: 0.43, trap: 0.5, chestZ: 0.6, depth: [0.092, 0.1, 0.1, 0.085, 0.07], chestDepth: 0.86, yc: [0.01, 0, -0.008, -0.012], e: [2.3, 2.4, 2.5, 2.6, 2.4, 2.2] }),
  male: Object.freeze({ waist: 0.98, rib: 0.5, chest: 0.97, lat: 1, yoke: -0.15, capRise: 0.42, trap: 0.5, chestZ: 0.6, depth: [0.1, 0.108, 0.108, 0.09, 0.072], chestDepth: 1, yc: [0.012, 0, -0.008, -0.012], e: [2.3, 2.4, 2.5, 2.6, 2.4, 2.2] }),
});
/** the structured arm per body (hero-form ARM): the upper arm's muscles as shaping rings between its own (segmentShape),
 * so its addresses keep their meaning: `triceps` and `biceps` at `at` of the shoulder → elbow run, `r` (of the
 * arm's radius, across × through), `yc` the ring's centre forward and `xc` outward (of the arm's radius: the triceps
 * behind, the biceps in front and toward the body, the inner contour from the front); `elbow` the arm's last ring (wider
 * across than through, the elbow's two bony points). The forearm's `elbow` ring and `belly` (of the forearm's radius)
 * wider across than through, its `tendon` ring (where the cuff sits, halfway from the belly to the wrist's ring) fuller than
 * the cone, so the forearm slims over its last third; `anime` the anime casts' share of every `yc` and `xc` (the
 * muscles softer) */
const ARM_FORM = Object.freeze({
  male: Object.freeze({ triceps: Object.freeze({ at: 0.4, r: [0.86, 1.02], yc: -0.08, xc: 0 }), biceps: Object.freeze({ at: 0.62, r: [0.92, 1], yc: 0.13, xc: -0.06 }), elbow: [0.78, 0.7],
    forearm: Object.freeze({ elbow: [0.8, 0.76], belly: [0.9, 0.76], tendon: [0.64, 0.6] }) }),
  female: Object.freeze({ triceps: Object.freeze({ at: 0.4, r: [0.84, 0.98], yc: -0.06, xc: 0.01 }), biceps: Object.freeze({ at: 0.6, r: [0.86, 0.92], yc: 0.06, xc: -0.03 }), elbow: [0.76, 0.7],
    forearm: Object.freeze({ elbow: [0.78, 0.74], belly: [0.86, 0.74], tendon: [0.6, 0.58] }) }),
  anime: 0.6,
});
/** the structured leg per body (hero-form LEG), as ARM_FORM: the thigh's `quad` (the front at its two middle rings
 * pushed forward) and `ham` (the back at the upper one pushed back), and a ring above the knee at u `knee.u` whose inner
 * edge bulges by `knee.inner` (vastus medialis) and whose front draws in by `knee.front` toward the kneecap, all of the
 * thigh's radius; the shank's `calf` ring (at `at` of knee → ankle, `r` of the calf's radius, `yc` / `xc` its centre
 * back and toward the body: the inner calf lower and fuller) and its `slim` ring at u 1.5 (st1_st2_50, where a wrap
 * sits), thinner than the cone, so the leg slims above the ankle; `anime` the anime casts' share of every offset */
const LEG_FORM = Object.freeze({
  male: Object.freeze({ quad: 0.14, ham: 0.08, knee: Object.freeze({ u: 3.55, inner: 0.12, front: 0.05 }), calf: Object.freeze({ at: 0.2, r: [1, 1.02], yc: -0.1, xc: -0.05 }), slim: [0.72, 0.7] }),
  female: Object.freeze({ quad: 0.08, ham: 0.05, knee: Object.freeze({ u: 3.55, inner: 0.09, front: 0.04 }), calf: Object.freeze({ at: 0.2, r: [0.98, 1], yc: -0.06, xc: -0.03 }), slim: [0.74, 0.72] }),
  anime: 0.6,
});
/** the structured bust (hero-form BUST): `size` the default bust (`body.bust`, of the cast's chest; the adult female cast
 * only), `splay` the push turned out from straight forward (degrees); `push` per torso ring [id, the midline slot's push,
 * the first slot off the midline's push (both of the bust), that slot's weight on the bust bone] */
const BUST_FORM = Object.freeze({ size: 0.27 });
/** the structured core's CHEST LAYERS, each its own part over the rib cage (the torso), built from the torso's own rings
 * so it hugs them: a PECTORAL per side on every figure and over it, on a figure with a bust, a BREAST per side. A layer
 * is a stack of level sections, each a lens whose inside follows the torso's surface sunk under it and whose outside
 * stands proud of it, so the layer comes out of the chest where its outline is drawn: the pectoral's lower border (the
 * shelf) and the fold under the breast. Widths are shares of the chest ring's drawn half-width `a`.
 * Pectoral: `x` the sternum edge (the two meet at the sternum) and the armpit (of a), `lo` the lower border's height at the sternum (m off the chest
 * ring), level across the chest and rising into the armpit ring at its lateral end, `hi` the top under the clavicle (of the chest → shoulder ring run),
 * `thick` the most it stands proud (m): a dome across the muscle, the fullest low and toward the sternum, fading to its
 * lateral and upper edges (the top a share `top` of it), so the pair reads as one chest and not two plates laid on it;
 * its top edge the clavicle's line over the top `clav` of the run, rising `clavRise` (z per unit out) from the sternum.
 * Breast: its apex `z` off the chest ring (m) and the field's `cleft` (bust radii) off the midline, its form the BREAST
 * FIELD (breast-field.js: the footprint, the poles' profiles, the projection and the cleft, gated on the field itself)
 * in bust radii, cut at the midline where the pair meets in a valley, its upper pole a slope from a rib under the
 * clavicle over the pectoral (TORSO_SCULPT; the triangle between the clavicles and the upper poles stays shallow), both
 * pointing straight forward (`splay` 0: the outside's drift out per unit it stands proud; turned out, the pair point
 * apart) */
const CHEST_FORM = Object.freeze({
  pec: Object.freeze({ male: Object.freeze({ x: [0.012, 0.86], lo: -0.03, hi: 0.86, thick: 0.017, top: 0.1, clav: 0.3, clavRise: 0.4 }), female: Object.freeze({ x: [0.05, 0.8], lo: -0.02, hi: 0.7, thick: 0.004, top: 0.1, clav: 0.3, clavRise: 0.4 }) }),
  // the NAVEL: a small upright oval flush in the belly at the navel joint, darker than the skin (`tone` of it), its upper
  // lip standing `hood` proud (the hooded navel); its own outline draws it. `w` / `h` its half-width and half-height (m),
  // sized and toned to read as a mark at 256 px (the critic: smaller and lighter, it did not show at game scale). `at` its
  // height, a share of the lumbar run (the pelvis hub → the navel joint): 0.78 sets it about level with the elbow, a little
  // under the narrowest waist (0.61 … 0.625 of the height); at the joint itself (1) it sat at the waist, too high
  navel: Object.freeze({ w: 0.009, h: 0.016, hood: 0.003, tone: 0.55, at: 0.78 }),
  // `edge` (a bare figure's): the cup's top edge as the breast's own station `at` (of the sixteen), bent `dip` bust radii
  // lower at its ends than over the apex, the `fade` stations under it bent less (the swimsuit cut paints under it)
  bust: Object.freeze({ z: -0.035, splay: 0, edge: Object.freeze({ at: 12, dip: 0.5, fade: 3 }) }),
});
/** the structured torso and pelvis on the round register take a denser ring, addressed on the register family's own
 * scale (`slotT`: ring12's slot k at t = k · 4/6), so every t address keeps its angle and the ring half Ht stays the
 * family's. The other registers keep their families: lowpoly and box are styles */
const DENSE_TRUNK = Object.freeze({ ring8: 'ring12' });
/** the TORSO's anatomy on the dense ring, per body: per ring, slot → [dx, dy, dz] (m, × girth) added to the ring's point
 * (+y forward, +x out; a midline slot moves in y alone). Male: the rectus forward and the navel's ring tucked at the side
 * (the obliques' taper), the costal ring tucked under the pectorals (their own layer, CHEST_FORM), the sternum the valley
 * between them, the lats out under the arm, the scapulae out behind and the spine groove in between them, the clavicle and
 * the jugular notch at the shoulder ring. Female: the waist deeper at the side, the lower back's curve, the spine groove
 * and light scapulae, and the upper chest's fill from the breastbone and under the collarbone (the sternum and the
 * first slots off it forward on the chest and armpit rings), out of which the breasts rise (CHEST_FORM) */
const TORSO_SCULPT = Object.freeze({
  male: Object.freeze({
    st1: { front: [0, 0.004, 0], frontR: [0, 0.003, 0], frontSideR: [-0.004, 0, 0], sideR: [-0.006, 0, 0], backR: [0, -0.002, 0], back: [0, 0.006, 0] },
    st1_st2_50: { front: [0, 0.002, 0], frontR: [0, -0.004, 0], frontSideR: [-0.004, 0, 0], backR: [0, -0.003, 0], back: [0, 0.006, 0] },
    st2: { front: [0, -0.002, 0], sideR: [0.004, 0, 0], backSideR: [0.004, -0.002, 0], backR: [0, -0.008, 0], back: [0, 0.007, 0] },
    st2_st3_50: { front: [0, -0.002, 0], sideR: [0.006, 0, 0], backSideR: [0.004, -0.004, 0], backR: [0, -0.01, 0], back: [0, 0.006, 0] },
    st3: { front: [0, -0.006, 0], frontR: [0, 0.004, 0], backR: [0, -0.006, 0], back: [0, 0.003, 0] },
  }),
  female: Object.freeze({
    st0: { back: [0, 0.016, 0], backR: [0, 0.013, 0], backSideR: [0, 0.006, 0] },   // the lumbar hollow over the seat (PELVIS_SCULPT)
    st1: { front: [0, 0.002, 0], frontSideR: [-0.005, 0, 0], sideR: [-0.008, 0, 0], backSideR: [-0.003, 0.006, 0], backR: [0, 0.012, 0], back: [0, 0.02, 0] },
    st1_st2_50: { sideR: [-0.004, 0, 0], backR: [0, 0.004, 0], back: [0, 0.011, 0] },
    st2: { front: [0, 0.004, 0], frontR: [0, 0.006, 0], sideR: [0.002, 0, 0], backR: [0, -0.005, 0], back: [0, 0.005, 0] },
    // the upper chest over the upper poles (frontR); its midline unpushed, so the décolletage stays a shallow triangle
    // between the clavicles and the upper poles (breast-form research: the mass sits lower, the triangle stays open)
    st2_st3_50: { frontR: [0, 0.008, 0], frontSideR: [0, 0.004, 0], backR: [0, -0.006, 0], back: [0, 0.004, 0] },
    st3: { front: [0, -0.004, 0], frontR: [0, 0.005, 0], backR: [0, -0.004, 0] },
  }),
});
/** the SEAT on the dense pelvis, per body: the two masses out behind at the trochanter and hip rings, the cleft between
 * (the midline back in), the sacrum's flat above (pelvis stations by id: st1 the trochanter ring, st2 the hip joints,
 * st3 halfway up the flare) */
const PELVIS_SCULPT = Object.freeze({
  // the male's square: two masses out behind, high (fullest at the hip joints and halfway up the flare, not low as the
  // female's) with a cleft between them (cut past SEAT_CLEFT's depth, so its crease draws), the side drawn in behind
  // the trochanter (its hollow), and no lumbar hollow over them: his back runs straight into the seat
  male: Object.freeze({ st1: { back: [0, 0.014, 0], backR: [0, -0.005, 0], backSideR: [-0.006, 0.002, 0] }, st2: { back: [0, 0.022, 0], backR: [0, -0.01, 0], backSideR: [-0.004, -0.002, 0] }, st3: { back: [0, 0.016, 0], backR: [0, -0.008, 0], backSideR: [0, -0.003, 0] }, st4: { back: [0, 0.005, 0] } }),
  // the female's heart: the masses out behind and wider low (the trochanter ring's back side out), a deep cleft between
  // them (the midline in 2.5–3 cm, so the two halves face apart and a side key lights one and shades the other: the ink
  // draws no cleft), the lower back
  // drawn forward over them (the lumbar hollow: the waist and hem rings' backs in), so the profile is an S
  // the fullness low (the trochanter ring's back out further, halfway up the flare less), so the fullest point sits at
  // mid-seat and the seat turns under into the thigh (its fold), and the hem ring's back in less than the waist's, so
  // the lower back curves out into the seat instead of running flat to a corner under the waistband (critic round 6)
  female: Object.freeze({ st0: { back: [0, 0.006, 0] }, st1: { back: [0, 0.024, 0], backR: [0, -0.012, 0], backSideR: [0.004, -0.009, 0] }, st2: { back: [0, 0.028, 0], backR: [0, -0.012, 0], backSideR: [0.002, -0.008, 0] }, st3: { back: [0, 0.02, 0], backR: [0, -0.015, 0], backSideR: [0, -0.007, 0] }, st4: { back: [0, 0.008, 0] },
    st5: { back: [0, 0.011, 0], backR: [0, 0.009, 0], backSideR: [0, 0.004, 0] }, st6: { back: [0, 0.014, 0], backR: [0, 0.011, 0], backSideR: [0, 0.005, 0] } }),
});
/** '#rrggbb' toward black by f */
const darken = (hex, f) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('')}`;
/** add pushes (slot → [dx, dy, dz]) onto a station's own */
const addPush = (st, push) => { if (!push) return; st.push = { ...(st.push || {}) }; for (const [sl, d] of Object.entries(push)) st.push[sl] = (st.push[sl] || [0, 0, 0]).map((x, k) => r6(x + d[k])); };
/** the seat depth (m) the thigh's back follows, at most (PELVIS_FORM glute) */
const SEAT_THIGH = 0.03;
const PELVIS_FORM = Object.freeze({
  female: Object.freeze({ flare: [0.25, 0.55, 0.8], front: [0.004, 0.022, 0.042, 0.06], sacrum: 0.01, glute: 0.055, crotch: 0.38, crotchHalf: 0.32, inner: 0.5 }),
  male: Object.freeze({ flare: [0.4, 0.7, 0.88], front: [0.002, 0.012, 0.026, 0.045], sacrum: 0.006, glute: 0.032, crotch: 0.4, crotchHalf: 0.3, inner: 0.52 }),
});
export const BODY_DEFAULTS = { waist: 0.175, chest: 0.22, chestDepth: 0.115, hip: 0.105, hipDepth: null, thigh: 0.086, calf: 0.067, arm: 0.061, forearm: null, neck: 0.066, bust: 0 };
/** the bust's ceiling as a share of the chest radius it sits on: each mound centres 0.42 of the chest out, so at 0.4 it
 * still stays on the chest; past it the number is a runaway (bust: 5 built a mound metres wide) */
export const BUST_MAX_OF_CHEST = 0.4;
/** a bust past its ceiling for this chest radius, said by name (null when it is within it): heroPlan's, and the tiered
 * form's (which profiles the bust into the torso, layered.js) */
export const bustCeilingError = (bust, chest) => (bust > BUST_MAX_OF_CHEST * chest ? `hero.plan: body.bust ${bust} is past its ceiling: at most ${BUST_MAX_OF_CHEST} × the chest radius, ${r6(BUST_MAX_OF_CHEST * chest)} m for this chest (${chest} m)` : null);

/** ANIME PROPORTIONS (anime-form): the female and male casts re-proportioned for the anime head, as ratios of the
 * realistic casts, baked into the anime casts below so a tune stays a percentage of THEIR baseline. The head is larger
 * relative to the body (about 6.5 heads tall on the female, 7 on the male, where the realistic casts are ~7.6), the legs
 * a little longer and the torso shorter (the inseam at about half the height), the shoulders narrower (about 1.6 and
 * 2 heads), the neck, waist and limbs slimmer, the feet smaller (`extremities`: lengths and widths; a foot
 * keeps its height, so the sole stays on the ground). The HANDS keep an adult hand's share of the height, the anime
 * head notwithstanding: `hands` lengthens them back past the extremities (wrist to fingertip ~0.10 of the height on the
 * female, ~0.105 on the male) and `handWidth` broadens the palm past it (a slim girth narrows it twice). Measured, not
 * asserted (hero-form.test.js). The overall height stays within a centimetre of the realistic cast's. */
export const ANIME_PROPORTIONS = Object.freeze({
  female: Object.freeze({ head: 1.14, legs: 1.03, torso: 0.86, neck: 0.95, shoulders: 0.93, waist: 0.93, upperArm: 0.86, thigh: 0.92, calf: 0.9, neckGirth: 0.82, extremities: 0.85, hands: 1.2, handWidth: 1.17 }),
  male: Object.freeze({ head: 1.08, legs: 1.03, torso: 0.9, neck: 0.95, shoulders: 0.93, waist: 0.95, upperArm: 0.9, thigh: 0.95, calf: 0.92, neckGirth: 0.88, extremities: 0.9, hands: 1.2, handWidth: 1.25 }),
});
/** a hero cast re-proportioned: the lengths and the shoulder span on its resolved dials, the radii on its body, the head
 * on its head scale (the forearm follows the arm, as on the realistic casts) */
function animeCast(c, a, word = 'anime') {
  const { from: _f, ...dials } = resolveCast(c.dials);
  dials.lumbar *= a.torso; dials.thoracic *= a.torso; dials.thigh *= a.legs; dials.shank *= a.legs; dials.neck *= a.neck; dials.shoulderSpan *= a.shoulders;
  if (a.arms !== undefined) { dials.upperArm *= a.arms; dials.forearm *= a.arms; }
  if (a.shank !== undefined) dials.shank *= a.shank;
  const b = { ...BODY_DEFAULTS, ...c.body };
  const body = { ...c.body, waist: r6(b.waist * a.waist), arm: r6(b.arm * a.upperArm), thigh: r6(b.thigh * a.thigh), calf: r6(b.calf * a.calf), neck: r6(b.neck * a.neckGirth) };
  return { ...c, dials: Object.fromEntries(Object.entries(dials).map(([k, v]) => [k, r6(v)])), body, headScale: r6((c.headScale ?? 1) * a.head), extremities: a.extremities, ...(a.hands !== undefined ? { hands: a.hands } : {}), ...(a.handWidth !== undefined ? { handWidth: a.handWidth } : {}), ...(a.wristLen !== undefined ? { wristLen: a.wristLen } : {}), ...(a.puff !== undefined ? { puff: a.puff } : {}), ...(a.glove ? { glove: true } : {}), ...(a.suitNeck ? { suitNeck: true } : {}), proportions: word };
}
/** the anime casts (`heroPlan({ proportions: 'anime' })`): the hero casts re-proportioned for the anime head */
export const ANIME_CASTS = Object.freeze({ female: animeCast(HERO_CASTS.female, ANIME_PROPORTIONS.female), male: animeCast(HERO_CASTS.male, ANIME_PROPORTIONS.male) });
/** HEROBOT PROPORTIONS: the hero ROBOT's body for the anime head, the toy-hero read of the late
 * platformer renders (about 4.5 heads tall): a big head, a short torso and short arms over legs a little short, a short
 * neck, and big hands and feet (`extremities` > 1) for the gauntlets and boots to sit on, the hands bigger still and
 * puffed (`hands`, `puff`: the cartoon glove's fat, rounded digits; `wristLen`: the glove stood off the wrist on a
 * longer wrist, hero-hand.js) and gloved (`glove`: the palm and digits wear the
 * palette's `Glove`, white unless named), the neck in the body stocking (`suitNeck`: the palette's `Top`), the shins a little longer (`shank`) for an action hero's stride. An ADULT-limbed body, not the
 * child-coded `chibi` cast: the skeleton keeps its joints and its girths; the head and the segment lengths move. Ratios of
 * the realistic casts, as ANIME_PROPORTIONS are; `arms` scales both arm segments' lengths. */
export const HEROBOT_PROPORTIONS = Object.freeze({
  female: Object.freeze({ head: 1.64, legs: 0.9, torso: 0.72, neck: 0.62, shoulders: 0.9, waist: 0.93, upperArm: 0.84, thigh: 0.88, calf: 0.9, neckGirth: 0.95, extremities: 1.12, arms: 0.84, shank: 1.14, hands: 1.1, wristLen: 0.3, puff: 1.55, glove: true, suitNeck: true }),
  male: Object.freeze({ head: 1.62, legs: 0.9, torso: 0.74, neck: 0.62, shoulders: 0.92, waist: 0.95, upperArm: 0.86, thigh: 0.9, calf: 0.92, neckGirth: 1.0, extremities: 1.18, arms: 0.84, shank: 1.14, hands: 1.1, wristLen: 0.3, puff: 1.55, glove: true, suitNeck: true }),
});
/** the herobot casts (`heroPlan({ proportions: 'herobot' })`) */
export const HEROBOT_CASTS = Object.freeze({ female: animeCast(HERO_CASTS.female, HEROBOT_PROPORTIONS.female, 'herobot'), male: animeCast(HERO_CASTS.male, HEROBOT_PROPORTIONS.male, 'herobot') });
/** the proportion words: the realistic casts, the anime casts, the hero robot's */
export const PROPORTION_WORDS = Object.freeze(['hero', 'anime', 'herobot']);
const PROPORTION_CASTS = { anime: ANIME_CASTS, herobot: HEROBOT_CASTS };
/** THE BUILDS (`cast: { pole, build }`): a figure-cast preset worn by a hero pole. The preset's dials go over the pole's
 * (figure-cast.js composeCast: lengths and spans multiply, the shoulder drop adds), and its `body` here multiplies the
 * pole's radii, so a female brute keeps her own girdles, torso, pelvis and head and is broader by the brute's
 * percentages. `headScale` and `scale` multiply the pole's; a build's own `dials` go over the preset's (the hero's shoulder
 * ring carries the arm's radius out past the joint, so the child's shoulders sit narrower here than the SVG figure's). The bare preset word (`cast: 'child'`) keeps its old
 * meaning, the adult radii on the canonical girdles, so rows minted with it do not move; the build is the opt-in.
 * `child` marks a child-coded build: no bust, ever (layered.js childCoding reads it).
 * Child radii: an 11-year-old's chest is about 0.7 of an adult man's across (≈ 31 cm against 44), the waist tapers less
 * (the trunk reads tubular), the limbs are thin for their length; the head is the dominant cue (figure-cast's note:
 * headScale ≈ 1.18). */
export const HERO_BUILDS = deepFreeze({
  canonical: { body: {} },
  heroic: { body: { chest: 1.08, chestDepth: 1.06, waist: 0.95, arm: 1.08, neck: 1.05, thigh: 1.04 }, headScale: 0.92 },
  brute: { body: { chest: 1.22, chestDepth: 1.2, waist: 1.18, hip: 1.08, arm: 1.3, thigh: 1.18, calf: 1.18, neck: 1.3 } },
  lithe: { body: { chest: 0.94, chestDepth: 0.94, waist: 0.92, hip: 0.95, arm: 0.9, thigh: 0.9, calf: 0.9, neck: 0.94 } },
  stout: { body: { chest: 1.1, chestDepth: 1.15, waist: 1.18, hip: 1.12, arm: 1.15, thigh: 1.15, calf: 1.12, neck: 1.12 } },
  child: { child: true, dials: { shoulderSpan: 0.9 }, body: { chest: 0.7, chestDepth: 0.74, waist: 0.82, hip: 0.76, arm: 0.68, thigh: 0.72, calf: 0.7, neck: 0.7 }, headScale: 1.18 },
  chibi: { child: true, body: { chest: 0.62, chestDepth: 0.68, waist: 0.74, hip: 0.7, arm: 0.6, thigh: 0.66, calf: 0.62, neck: 0.6 }, headScale: 1.3 },
});
export const HERO_BUILD_NAMES = Object.freeze(Object.keys(HERO_BUILDS));
/**
 * The HERO LAWS a hero is minted under: the tables its newer words are read through on every render, which a later
 * retune after an eyes gate would otherwise move under rows already minted. Covered: the builds (HERO_BUILDS), the
 * tiered form's face and hair (tiered-form.js TIERED_FACE*), the painterly soft edge (station-loft-shade.js
 * PAINTERLY_SOFT) and the geocube's cast light (era/cast-light.js CAST_LIGHT). A hero using any of them is stamped
 * `laws` at mint, as armour, outfit and statue builds are; an absent stamp reads as laws 1, the tables as they stand,
 * so a row minted before the stamp keeps them. A retune adds a version beside them, never in place.
 * Laws 2 adds the structured core's SHOULDER LINE (SHOULDER_LINE): the trapezius running straight from the neck's root
 * down to the shoulder, where laws 1 sagged it into a level shelf with the neck rising out of it like a post (the
 * shrug). Every structured-core hero reads it, so every one minted now is stamped.
 * Laws 3 adds the structured core's LEG SET (LEG_SET): the leg turned back about the ankle, the hip's joint set into the
 * pelvis, where laws 1 and 2 hung it from a socket under the groin's skin, the thighs standing forward of the trunk.
 * Laws 4 adds the LEG LENGTH (LEG_LENGTH) on the adult hero casts: the leg longer and the lumbar shorter by the same
 * run, so the hip's joint rises and the neck, the shoulders and the head stay; laws 1 to 3 stood the hip's joint at
 * 0.49 of the stature (the body's own, 0.52) and the trunk from the shoulder's joint to the hip's at 0.30 (0.28).
 * Laws 5 adds the ARM LENGTH (ARM_LENGTH) on the same casts: the humerus and the forearm shortened to the body's own;
 * laws 1 to 4 reached 1.08 to 1.09 of the stature fingertip to fingertip (the body's about 1.03, Leonardo's 1).
 * Laws 6 adds THE CHIBI (CHIBI, lawCast): the bare `chibi` word read as the chibi build on the male pole, its head larger
 * and its arms thinner; laws 1 to 5 stood the bare word on the adult radii, a man's arms under a man's head.
 * Laws 7 adds the TIERED LIMB END (tiered-form.js tieredJoints `respace`): a lofted limb stopped short of its bridge
 * carries its shaping rings with its end; laws 1 to 6 left them, and the man's thigh ended in a centimetre-long span
 * that a knee guard built over blew up past half a metre.
 * Laws 8 adds the tiered SHOULDER WEB (tiered-form.js SHOULDER_WEB): a sleeve of skin in the arm's colour over the
 * shoulder's ball, from inside the torso to inside the arm's root, riding the collarbone, the fold and the arm; laws 1
 * to 7 showed the ball as a knob on the arm's top.
 * Laws 9 adds the SHOULDER CONE (tiered-form.js SHOULDER_CONE): the web's inner fairing from inside the torso toward the
 * neck's root to the web's equator, so the torso's shoulder corner runs into the ball closed, and the web hugging the arm
 * before it ends; laws 8 met the torso and the arm at facets and a crease.
 * Laws 10 adds the WEB'S ARMPIT (tiered-form.js WEB_ARMPIT): the web's points on the inside of the arm's bend follow the
 * arm more, so a raised arm stretches the web's armpit side; laws 9 folded it behind the armpit.
 * Laws 11 adds THE CHIBI'S CHEST (CHIBI_CHEST, lawCast): the chibi's chest wider and deeper, meeting the shoulder's ring;
 * laws 6 to 10 stepped out to it in a shelf.
 * Laws 12 adds THE CHIBI FORM (CHIBI_FORM): the chibi's limbs cylinders, no pectoral, a larger head on shorter limbs and
 * neck, mitten hands and round shoes, and its plan's `style.body: 'chibi'`, by which it wears few pieces (hero-dress.js
 * CHIBI_DRESS); laws 6 to 11 drew a small adult.
 * Laws 13 adds THE CHILD FORM (CHILD_FORM, lawCast): the child build on the chibi form's base, rounder (a barrel torso,
 * fuller arms), narrower in the shoulder and about three and three-quarter heads tall, its anime face the child's
 * (anime-looks.js CHILD_FACE), and the bare `child` word read as the child build; laws 1 to 12 stood the bare word on
 * a man's radii and drew the build as a small adult.
 * Laws 14 adds THE ROUND CHILD (anime-looks.js CHILD_FACE `round`, tiered-form.js CHILD_SHADE): the child's jaw and chin
 * rounder (broad, short, the jaw's corner high, the lower cheeks full; the boy's chin no longer narrowed) and its figure
 * shaded round; laws 13 drew the jaw to a V.
 * Laws 15 adds THE CERVICAL CHAIN (the rig's `cervical`, figure-vajra.js CERVICAL_CAP): a head aim is the cervical spine's,
 * shared by the neck's column and the skull's nod on the atlas, each within its own anatomical range (about 47° of
 * flexion, 75° of extension and 41° of side bend together), and the form's wave holds a small tilt toward the raised
 * hand; laws 1 to 14 swung the skull alone at the atlas in a 45° cone, and the wave's one key nodded it the whole 45°.
 * Laws 16 SEATS THE HEAD ON ITS NECK (CERVICAL_LEAN, tiered-form.js TIERED_OCCIPUT): the landmark head's neck leans
 * forward up into the skull and the male's skull is deeper behind the ear, so in profile the back of the skull stands
 * over the nape as people's does; laws 1 to 15 stood the column upright under the back of the head.
 * Laws 17 SEATS THE BELT'S BUCKLE ON THE CENTRE LINE (hero-dress.js rangerKit, station-loft-adorn.js `buckle`): the
 * ranger's belt buckle sits where the band faces the body's front, on the band's own station; laws 1 to 16 seated it at
 * the band's grid row zero, which turns with the ring's own origin and stood beside the waist's centre.
 * Laws 18 KEEPS THE TRUNK'S PLATES OFF THE SHOULDER (tiered-form.js tieredKit, station-loft-adorn.js `armhole`): on the
 * tiered body, above the shoulder ball's lowest point, a plate the torso carries that is not a shoulder piece keeps
 * inside the ball (a front or back plate cut in under the arm, a wrap ending under it) and lies under the arm instead of
 * standing off the balls; laws 1 to 17 stood every torso plate off them, so a breastplate reaching the shoulder line
 * wrapped the shoulder in a yoke.
 * Laws 19 GIVES THE ANIME HEAD ITS FORM (anime-looks.js ANIME_FORM, under every other sculpt layer): the eye's socket
 * cut as planes (sculpt `orbit`), the pyramid nose rooted at the eye's line (`noseShape: 'pyramid'`), the jaw curved
 * in toward its edge (`jawHollow`) and the lips flat (`flatLips`), so the face breaks into the brow's, the nose's and the
 * cheekbones' blocks in profile, turns its jaw from a side light and draws its mouth on the face with no rim; laws 1 to
 * 18 drew the studio's front, one surface from the brow to the jaw, a raised rim round the mouth. Not
 * on the child's face (laws 13 and 14: its round face is its own), nor on the studio's own face (`sculpt: false`).
 * Laws 20 GIVES EACH BROW DRAWING ITS SOCKET (anime-sockets.js SOCKETS, a base table for every anime head): the 7G brow
 * drawings are built with their own eye socket (the ridge over the eye, the socket's upper plane, its inner and outer
 * ends, above the widest lid's lash band only), so a brow's target and its correctives carry it and the socket is
 * drawn with the brow, frame by frame; laws 1 to 19 drew every brow over the head's one socket, its rim only tied to
 * the brow's middle. Only on the anime head's form (laws 19). And it GIVES THE ANIME ADULT ITS FORM'S BODY (anime-looks.js
 * ANIME_FORM_BODY): the body rounded (its skin split once on the curved patch, body-smooth.js) and, as the rounded body
 * asks, the rib cage narrower under the shoulders and the male's pectoral layer gone; laws 1 to 19 built the anime body
 * as its rings, faceted, with the chest as it was. Not on a child or a chibi (its build's own body).
 * Laws 21 GIVES THE LANDMARK HEAD'S ADULT THE FORM BODY (FORM_BODY, the anime adult's since laws 20): one body for every
 * tiered hero, only the head making a difference: rounded, the rib cage narrower under the shoulders, no male pectoral
 * layer, and on the lit export the engine's smooth normals over the whole figure, its face as well; laws 1 to 20 built the landmark hero's body as its rings, faceted, with the chest
 * as it was. Not on a child or a chibi, a hero robot's toy body, an undead's or a beast-kin's (their own bodies, for
 * now), nor the realistic form.
 * Laws 22 REFINES THE ANIME FRAME (ANIME_FRAME, below): the wrist deeper through the hand, the shoe's heel, the
 * shoulder's cone under the torso's skin at the clavicle; laws 1 to 21 build the anime body as it was.
 * Laws 23 HANGS THE LOOSE CLOTH ON STRINGS (hero-cloth.js, on hero-flow.js's solver and cloth-law.js's tables): every
 * piece that says how it moves (a cloak, a robe's or a gown's skirt, a card's drape panels) hangs on the register's
 * strings, bones after the body's, and each clip's swing is baked into their keys, the skirt pushed out by the legs and
 * the cloak by the arms; laws 1 to 22 rode the cloth on its skin weights. Read where the rig is packed (the World page,
 * the skinned GLB): no plan or recipe moves, and a hero with nothing that flows packs as it did.
 * Laws 24 DRAWS THE HERO AS ONE SKIN ON THE WORLD PAGE (worlds/world-scene.js `skinParts`, controllable/index.js): each
 * part a skinned mesh on the one skeleton, every corner carried by the bones it is weighed to, its toon ink's shell
 * skinned on the same bones, so a cape stays one sheet through an attack and an idle and a seat's panel stays joined over
 * the legs; laws 1 to 23 drew it as rigid parts, one bone a part, stepped past each other at every joint (the cape's
 * sawtooth, the panel broken open at the hip). Read where the page is drawn: no record, plan or recipe moves but the
 * stamp. Not the realistic form (its own physique laws 17).
 * Laws 25 gives anime chibi and child builds and the kid look their own fitted face and hair defaults.
 * The build, body tune and child coding are unchanged. Earlier drawings keep their original proportions.
 * Laws 26 compacts the anime chibi build and enlarges its head, sleeves and shoes.
 */
export const HERO_LAWS_VERSION = 26;
/** THE ANIME FRAME (hero laws 22, the anime proportions on the structured core): the body the anime head wears, refined
 * where a fuller body read it thin or as boxes (the muscle shirt, musculature/, worn over it, takes each with it):
 *   wrist   the hand's section at the wrist and its palm's first ring deeper through the hand by this (its second by
 *           half as much), and the forearm's tendon ring with it: from the front, the palm facing the thigh, the wrist
 *           had read as a stalk (the side, across the hand, read right)
 *   shoe    the shoe's section ROUND (`slots` ten points a ring and `e` the superellipse's: six points at a box's 3 had
 *           read as a hexagon from behind) and its heel a HEEL: a ring at `at` of the ankle → toe base run fullest (`r`,
 *           of the foot's own) and a little low (`low`, m), the back ring a little in (`back`) under a round cap (`cap`,
 *           of its radius), so the heel reads as a rounded bulb behind the ankle, not the foot box's flat end
 *   clavicle  the shoulder's cone rides UNDER the torso's skin at the shoulder's top and front (tiered-form.js
 *           SHOULDER_CONE `skin`, laws 9), so the collarbone's run from the neck to the shoulder is the torso's own
 *           surface: riding over it, the cone had stood through it in angular plates
 * Laws 1 to 21 build the anime body as it was. */
export const ANIME_FRAME = Object.freeze({
  wrist: 1.35,
  shoe: Object.freeze({ slots: 'ring10', e: 2.2, back: [0.92, 0.9], cap: 0.6, at: -0.3, r: [1.06, 1.02], low: -0.004 }),
  clavicle: true,
});
/** whether a plan is the anime frame (hero laws 22 on the anime proportions' structured core) */
export const isAnimeFrame = ({ laws = 1, proportions = 'hero', core = DEFAULT_CORE } = {}) => laws >= 22 && proportions === 'anime' && core === 'structured';
/** Does this spec read a table the hero laws cover? (the structured core's shoulder line, laws 2, leg set, laws 3, leg length, laws 4, and arm length, laws 5:
 * every hero on the default core) */
export const readsHeroLaws = (spec) => (spec.core ?? DEFAULT_CORE) === 'structured' || spec.form === 'tiered' || (spec.painterly !== undefined && spec.painterly !== null && spec.painterly !== false) || isBuiltCast(spec.cast) || (spec.geocube !== undefined && spec.geocube !== null);
/** a cast in the build form: an object naming `pole` or `build` (a figure-cast dial map has neither key) */
export const isBuiltCast = (cast) => !!cast && typeof cast === 'object' && !Array.isArray(cast) && ('pole' in cast || 'build' in cast);
/** the hero pole a cast stands on: the word itself, the build form's `pole` (male unless named), else the cast as given */
export const castPole = (cast) => (isBuiltCast(cast) ? cast.pole ?? 'male' : cast);
/** a cast in words (a title, a frame note): the word, `pole·build`, or 'dials' */
export const castLabel = (cast) => (typeof cast === 'string' ? cast : isBuiltCast(cast) ? `${castPole(cast)}·${cast.build ?? 'canonical'}` : 'dials');
/** Error strings for the build form (empty = valid; any other cast is figure-cast's validateCast's) */
export function validateBuiltCast(cast, label = 'cast') {
  const errs = [];
  for (const k of Object.keys(cast)) if (k !== 'pole' && k !== 'build') errs.push(`${label}.${k}: the build form takes { pole, build } (a dial belongs in tune, or in a figure-cast dial map without pole / build)`);
  if (cast.pole !== undefined && !Object.hasOwn(HERO_CASTS, cast.pole)) errs.push(`${label}.pole: one of ${Object.keys(HERO_CASTS).join(', ')}`);
  if (cast.build !== undefined && !Object.hasOwn(HERO_BUILDS, cast.build)) errs.push(`${label}.build: one of ${HERO_BUILD_NAMES.join(', ')}`);
  return errs;
}
/** the pole's cast with a build over it (HERO_BUILDS); the pole's own fields (silhouette, extremities, a neck suit …) stand */
function builtCast(pole, word) {
  const B = HERO_BUILDS[word];
  const { from: _f, ...dials } = composeCast(composeCast(pole.dials, CAST_PRESETS[word].dials), B.dials ?? {});
  const base = { ...BODY_DEFAULTS, ...pole.body };
  const body = Object.fromEntries(Object.entries(base).filter(([, v]) => v !== null).map(([k, v]) => [k, B.body[k] !== undefined ? r6(v * B.body[k]) : v]));
  if (B.body.hip !== undefined && base.hipDepth != null) body.hipDepth = r6(base.hipDepth * B.body.hip);   // the hip's profile follows its width
  if (B.child) body.bust = 0;
  return { ...pole, dials: Object.fromEntries(Object.entries(dials).map(([k, v]) => [k, r6(v)])), body, headScale: r6((pole.headScale ?? 1) * (B.headScale ?? 1)), scale: r6((pole.scale ?? 1) * (B.scale ?? 1)), build: word, ...(B.child ? { child: true } : {}) };
}
/** THE CHIBI (hero laws 6): the mascot's head (`headScale`, over the build's), its arms (`arm`, over the build's
 * radius; the forearm takes it) and the neck that carries the larger head (`neck`, over the build's) */
export const CHIBI = Object.freeze({ headScale: 1.15, arm: 0.9, neck: 1.45 });
/** THE CHIBI'S CHEST (hero laws 11): its chest's width and depth (over the build's), so the chest meets the shoulder's
 * ring, which the shoulders' span sets, and stands as deep as the belly under it; laws 6 to 10 stepped out to the
 * shoulder in a shelf two centimetres tall and pinched the chest behind it */
export const CHIBI_CHEST = Object.freeze({ chest: 1.25, chestDepth: 1.3 });
/** THE CHIBI FORM (hero laws 12, on the structured core), THE ADULT-FORM CHIBI (pinned: chibi-adult-form.char.test.js):
 * the mascot read as simple solids, not a small adult. Its
 * limbs CYLINDERS: no muscle on them (ARM_FORM's and LEG_FORM's offsets none) and each limb's rings drawn `cylinder`
 * of the way to their mean radius, so the arm, the forearm and the shank run straight from end to end, the ankle as
 * full as the calf; its chest without the pectoral layer. Its head larger (`head`, over CHIBI's). Its hands SMALL
 * MITTENS (`hands`, of the cast's size, `puff` the digits' and palm's fullness, `wide` the palm's width) and its shoes
 * ROUND (`foot`: the shoe's `length` and `width`, of the cast's). Its legs one column (`calf`, of the build's: the knee and
 * the shank as full as the thigh) and its neck short (`neck`, of its length: the head sits down on the shoulders). Its
 * legs and arms shorter (`legs`, `arms`, of their lengths), so it stands about two and a half heads tall and its
 * hands hang at its hips */
export const CHIBI_FORM = Object.freeze({ body: 'chibi', cylinder: 0.8, head: 1.15, legs: 0.85, arms: 0.85, calf: 1.35, neck: 0.5, hands: 0.7, puff: 1.45, wide: 0.85, foot: Object.freeze({ length: 0.8, width: 1.3 }) });
// About 2.2 heads tall. Shorten the joint chains before fitting the rings so
// clothing, the skeleton and the hand and foot anchors share the proportions.
const ANIME_CHIBI = Object.freeze({
  ...CHIBI_FORM, head: 1.34, torso: .86, shoulders: .94, neck: .42, round: .33, sleeve: 1.33,
  legs: .636, arms: .673, calf: 1.62, hands: .58, puff: 2.18, wide: 1.04,
  foot: Object.freeze({ length: .88, width: 1.51, rise: .012 }),
});
const chibiForm = (laws, proportions) => laws >= 26 && proportions === 'anime' ? ANIME_CHIBI : CHIBI_FORM;
/** THE CHILD FORM (hero laws 13, on the structured core): the child build drawn as the anime child reads, on the chibi
 * form's base (CHIBI_FORM's terms: cylinder limbs, no pectoral, mitten hands, round shoes, a short neck, a larger head
 * on shorter legs and arms, about three and three-quarter heads tall), its shoulders narrower (`shoulders`, of their
 * span), and ROUNDER: the torso a barrel (`round` of the way from its rings to round sections and from the
 * waist's width to the chest's, its rings' corners rounded) and the arms fuller (`arm`, of the build's radius). Its
 * anime face is anime-looks.js CHILD_FACE. */
export const CHILD_FORM = Object.freeze({ body: 'child', cylinder: 0.8, head: 1.3, legs: 0.88, arms: 0.92, shoulders: 0.88, calf: 1.3, neck: 0.7, hands: 0.75, puff: 1.45, wide: 0.9, foot: Object.freeze({ length: 0.85, width: 1.25 }), round: 0.6, arm: 1.3 });
/** The cast a hero's word reads under its laws: `{ cast }`, and with laws 6 a chibi's `{ headScale, body }` (CHIBI over
 * the chibi build), which the body's own controls override. Laws 1 to 5: the word as it was. */
export function lawCast(cast, laws = 1, proportions = 'hero') {
  if (laws < 6) return { cast };
  const built = cast === 'chibi' ? { pole: 'male', build: 'chibi' } : cast, preset = isBuiltCast(built) && built.build === 'chibi' ? castOf(built, proportions) : null;
  // laws 13: the bare `child` word is the child build, as `chibi` is the chibi's under laws 6, its head the child form's
  if (laws >= 13 && (cast === 'child' || (isBuiltCast(cast) && cast.build === 'child'))) { const c = cast === 'child' ? { pole: 'male', build: 'child' } : cast, p = castOf(c, proportions); return { cast: c, headScale: r6(p.headScale * CHILD_FORM.head) }; }
  const chest = preset && laws >= 11 ? { chest: r6(preset.body.chest * CHIBI_CHEST.chest), chestDepth: r6(preset.body.chestDepth * CHIBI_CHEST.chestDepth) } : {};
  if (!preset) return { cast: built };
  const form = chibiForm(laws, proportions);
  return {
    cast: built, headScale: r6(preset.headScale * CHIBI.headScale * (laws >= 12 ? form.head : 1)),
    body: { arm: r6(preset.body.arm * (form.sleeve ?? CHIBI.arm)), neck: r6(preset.body.neck * CHIBI.neck), ...chest },
  };
}
/** the cast a word names under a proportion: the anime or herobot cast when asked for and there is one, else the hero cast;
 * the build form (`{ pole, build }`) is that pole's cast with the build over it; a dial map or a list has none (null) */
export const castOf = (cast, proportions = 'hero') => {
  if (typeof cast === 'string') return PROPORTION_CASTS[proportions]?.[cast] || HERO_CASTS[cast];
  if (!isBuiltCast(cast) || validateBuiltCast(cast).length) return null;
  const pole = castOf(castPole(cast), proportions);
  return { ...builtCast(pole, cast.build ?? 'canonical'), pole: castPole(cast) };
};

/** THE FORM BODY: one body for every tiered hero, whatever head it wears. Only the head makes a difference; the body
 * differs by its cast's sizes and proportions alone. The body rounded (`smooth`: its skin split once on the curved patch,
 * body-smooth.js, so it reads as one form rather than its rings' facets) and, as the rounded body asks, its chest
 * (heroPlan `chest`): the rib cage narrower under the shoulders, so the rounded sides fall nearly straight from the
 * armpit instead of flaring past it, and on the male no pectoral layer (rounded, it read as an imprint on the chest).
 * First tuned on Shonen High's pair and worn by the anime adult under laws 20 (anime-looks.js ANIME_FORM_BODY, a cast's
 * own `smooth` and `chest` over it), by the landmark head's adult under laws 21 (FORM_BODY_LAWS). Not on a child or a
 * chibi (its build's own body), and for the landmark head not yet on a hero robot's toy body, an undead's or a
 * beast-kin's, nor on the realistic form (its own body). */
export const FORM_BODY = Object.freeze({
  smooth: 1,
  chest: Object.freeze({ male: Object.freeze({ width: 0.82, pec: false }), female: Object.freeze({ width: 0.82 }) }),
  // the core read on it (hero-core-measures.js CORE_BANDS, a cast's own bands over these): rounded, the female's hip side
  // falls from its waist ring nearly straight to the trochanter, so its widest stretch is a plateau under 2 mm flat from
  // the hip joint down, and its peak may read anywhere on it
  coreBands: Object.freeze({ female: Object.freeze({ hipPeak: Object.freeze([-0.45, -0.05]) }) }),
});
/** the hero laws each head first wears the form body under */
export const FORM_BODY_LAWS = Object.freeze({ anime: 20, landmark: 21 });
/** does this hero wear the form body: its head's laws, an adult's build (the anime head's as laws 20 read it) */
export function formBodied(hero) {
  if (!hero) return false;
  const head = hero.head ?? 'landmark', gate = FORM_BODY_LAWS[head], laws = hero.laws ?? 1;
  if (gate === undefined || laws < gate) return false;
  if (head === 'anime') return !castOf(lawCast(hero.cast, laws).cast)?.child;
  const props = hero.proportions ?? 'hero';
  return hero.form !== 'realistic' && !hero.undead && !hero.beast && props !== 'herobot' && !castOf(lawCast(hero.cast, laws, props).cast, props)?.child;
}
/** the form body's pole for a cast: its female's, else its male's */
export const formBodyPole = (cast) => (castPole(cast) === 'female' ? 'female' : 'male');

/** THE NECK ROOT on the structured core: the neck rises out of the chest. `notch` the sternal notch under the neck hub
 * (m: the top ring's front; the canon's T2 against C7, about 2.5 cm), falling off round the ring by `cos^fall` of the
 * slot's angle (none at the side and back: C7 and the trapezius keep their height), the mid ring held `step` under it,
 * both kept `step` over the shoulder ring's front (the clavicles' heads), so the notch is no deeper than they allow; `base` the neck loft's base ring under the hub (of the neck radius; 0.15 before, which left the front of
 * the neck's root to the torso's cap) and `over` the segment neck's overshoot under its hub (0.15 before); `trap` the
 * male trapezius ring (the anime neck form's at 27 cm wide and 4 cm up held the shoulder line flat 6 cm out from the
 * neck and stood in front of it), `trapZ` the trapezius mid ring's height share from the shoulder ring to the top ring
 * (0.5 sagged under the straight line: a shelf, then the neck); `deltoid` the upper arm's top: its ring's overshoot (of
 * its radius; negative, under the joint) and its cap's height over it (0.03 and 0.45 before: a square corner), the
 * belly's ring `mid` down the arm at its full radius and the top ring `top` of it (the dome) */
/** THE SHOULDER LINE (hero laws 2, structured core): `rootRise` (m) lifts the torso's top ring, the neck's root, at its
 * sides and back (its front stays at the sternal notch, NECK_ROOT), and the trapezius ring with it by its height share,
 * so the trapezius climbs the neck in a concave curve and falls to the acromion at about 27° (male) and 34° (female)
 * from the neck's side. Laws 1 met the neck's side with the line 8 cm over the shoulder joint, the neck rising out of
 * it as a post: the shoulders read shrugged, most from behind. */
export const SHOULDER_LINE = Object.freeze({ male: Object.freeze({ rootRise: 0.03 }), female: Object.freeze({ rootRise: 0.025 }) });
/** THE LEG SET (hero laws 3, structured core): the leg turned back about the ankle, the hip's joint set back (−y) into
 * the pelvis by `hipBack` of its own height (so it rides any cast) and the knee by its share of that, so the knee keeps
 * its bend off the line from the hip to the ankle. Laws 1 and 2 put the socket 2 cm under the groin's skin (the femur's
 * head sits 5 to 6 cm deep, a little forward of the pelvis's middle): in profile the thighs stood forward of the trunk
 * and the seat out behind. The bend stays: the motion reads it as the leg's slack (the knee 4 cm off that line leaves
 * the leg 5 mm short of straight; set back to the line's share of a plumb thigh, 1 mm, the feet's IK clamped, planted
 * feet slid, a stop overran) */
export const LEG_SET = Object.freeze({ hipBack: 0.035 });
/** THE LEG LENGTH (hero laws 4, structured core, the hero proportions' adult casts): the leg lengthened by `rise` of the
 * hip's height over the ankle, `thigh` of it in the femur and the rest in the shank, and the lumbar (the pelvis hub to
 * the navel joint) shortened by the same run, so the figure keeps its stature and the hip's joint comes up: at 0.49 of
 * the stature it stood 6 cm under the body's own (0.52, ANSUR II's trochanterion), the femur at 0.23 (0.245) and the
 * trunk long over it. A child's and the anime and herobot casts' proportions are their own, and keep them */
export const LEG_LENGTH = Object.freeze({ rise: 0.055, thigh: 0.55 });
/** THE ARM LENGTH (hero laws 5, on the casts LEG_LENGTH takes): the upper arm's and the forearm's dials by these. The
 * humerus stood at 0.189 of the stature from the shoulder's joint to the elbow (the body's about 0.165) and the forearm
 * at 0.161 (0.146), so the span ran 1.08 to 1.09 of the stature and the fingertips passed Leonardo's circle by 7 to 10 cm */
export const ARM_LENGTH = Object.freeze({ upperArm: 0.88, forearm: 0.91 });
/** whether a hero's plan takes the leg set (laws 3, the structured core) and the arm length (laws 5, the adult hero
 * casts): what heroPlan reads, for a reader of the rig that must follow the body it was built on (hero-vault, hero-grip) */
export const takesLegSet = ({ core = DEFAULT_CORE, laws = 1 } = {}) => core === 'structured' && laws >= 3;
export function takesArmLength({ cast = 'canonical', proportions = 'hero', core = DEFAULT_CORE, laws = 1 } = {}) {
  const preset = castOf(cast, proportions);
  return core === 'structured' && laws >= 5 && proportions === 'hero' && !!preset && !preset.child;
}
/** the arm's whole length after ARM_LENGTH over before it, from the shortened arm's own bones (metres) */
export const armReach = (upper, fore) => (upper + fore) / (upper / ARM_LENGTH.upperArm + fore / ARM_LENGTH.forearm);
const NECK_ROOT = Object.freeze({ notch: 0.02, fall: 2.5, step: 0.007, base: 0.8, over: 0.9, trap: Object.freeze({ z: 0.036, r: [0.092, 0.066], yc: -0.02 }), trapZ: Object.freeze({ female: 0.64, male: 0.5 }), deltoid: Object.freeze({ over: -0.25, cap: 0.95, mid: 0.28, top: 0.8 }) });
/** THE NECK FORM (`heroPlan({ neckForm })`; the humanoid starter passes a cast's own under the anime head and anime
 * proportions): the neck as a LOFT of explicit rings instead of the three-ring segment, so the column shades round and
 * its back rises into the occiput instead of shelving out behind the lower skull, and the torso's top ring re-placed as
 * the TRAPEZIUS RING, so the shoulder line breaks convex there instead of running as one straight cone to a collar.
 *   girth     × the cast's neck radius (the loft's own factor: the cast's `neck` and the `body.neck` word still size it)
 *   slots, e  the ring family and exponent in every register (ring12: 30° between faces, under the 35° weld crease)
 *   lean      degrees the axis tilts forward going up (the cervical column's carriage); each ring stays square to the
 *             axis, so its back sits higher than its front (the nape high under the occiput, the throat low)
 *   yBase     the axis' y at its base (m, + = front); top: the axis' top above the head's base joint (m)
 *   rings     [t, width ×, depth ×, (dy m)] along the base → top run, × the neck radius: a base flare hidden in the torso,
 *             the collar, mid-neck, under the jaw, and past the top the NAPE RING set back, which carries the back of the
 *             neck up into the occiput
 *   tip       the top cap's point, [dy, dz] from the LAST ring's centre (inside the skull)
 *   blend     the loft's bone weights by station; the base cap rides the torso, the top cap the head
 *   trap      the trapezius ring: `z` and the top cap's `tip` above the neck hub (m), `r` [side, depth] (m), `yc`, `blend`
 * A neck form moves only the neck and, with a `trap`, the torso's top ring (the starter then skips its collar rise and
 * widening). */
const NAPE_LOFT = {
  slots: 'ring12', e: 2, lean: 3, yBase: -0.016, top: 0.03,
  rings: [[0, 1.25, 0.98], [0.35, 1.04, 0.84], [0.7, 0.95, 0.72], [1, 0.86, 0.64], [1.2, 0.62, 0.5, -0.022]],
  tip: [-0.01, 0.025],
  blend: { back: { torso: 1 }, st0: { torso: 0.5, neck: 0.5 }, st3: { neck: 0.5, head: 0.5 }, st4: { neck: 0.2, head: 0.8 }, tip: { head: 1 } },
};
/** the anime casts' neck forms: the male's column is 1.2 × his cast's neck radius (0.75–0.8 of the face width) with the
 * trapezius ring; the female keeps her own radius (about 0.4 of the face width) and her collar, and takes the same loft */
/** the structured core's neck for a worn head without a neck form (the landmark head): the nape loft at the cast's own
 * neck radius (the western male's is already fuller than the anime male's column) */
const WESTERN_NECK_FORM = deepFreeze({ ...NAPE_LOFT, girth: 1 });
/** THE CERVICAL LEAN (hero laws 16): the landmark head's neck loft leaning forward up to the skull (degrees, NAPE_LOFT's
 * `lean`), as the cervical column runs from C7 up and forward into the skull's base; at laws 1 to 15 its 3° stood the
 * column all but upright under a face that reached 12 cm past its front, so in profile the head hung forward off it.
 * The male's the less: his jaw already sat close over his throat, and his skull's back takes the rest (tiered-form.js
 * TIERED_OCCIPUT). */
export const CERVICAL_LEAN = Object.freeze({ female: 6, male: 5 });
export const ANIME_NECK_FORMS = deepFreeze({
  male: { ...NAPE_LOFT, girth: 1.2, trap: { z: 0.04, r: [0.135, 0.09], yc: -0.015, tip: 0.078, blend: { torso: 0.85, neck: 0.15 } } },
  female: { ...NAPE_LOFT, girth: 1 },
});
function deepFreeze(o) { for (const v of Object.values(o)) if (v && typeof v === 'object') deepFreeze(v); return Object.freeze(o); }

/** THE ANIME WAVE (the humanoid starter puts it over the form's own `wave` under the anime head, whatever the
 * proportions; every other head keeps the form's): the upper arm out to the side, about 27° below horizontal and 11°
 * forward (the elbow 14–15 cm below the shoulder and out past the torso's side), the elbow bent so the forearm stands
 * upright with the hand beside the head, the mitten's broad face to the front, the head tilted toward the hand, the other
 * arm hanging. The stroke swings the forearm on the elbow's HINGE (the elbow still, the hand across the front plane; a
 * shoulder roll would swing it toward and away from the camera), 35° out and back, twice, the hand dipping toward the
 * chin at the outer end. The upright key is the inner end of the stroke, since the forearm bone's frame is the shortest
 * arc from its hanging direction and spins where the forearm leans past about 15° toward the head (that direction's
 * opposite). Six keys, so each lands on one of the pack's 12 samples a cycle, a third of a second apart over the
 * designed 2 s: rest, in, out, in, out, in, back to rest at the seam. Found by a search over the rig's solve on the anime
 * casts; the words are directions, so one set serves every cast. */
/** the form's wave's head under laws 15: the skull's axis (atlas to crown) tilted about 7° toward the raised right hand and
 * about 5° back, the chin a touch up (figure-posing.js `head`: x right, y forward, z up) */
const WAVE_LOOK = Object.freeze({ x: 0.12, y: -0.08, z: 0.99 });
const WAVE_ARM = { shR: { yaw: -53, pitch: 20, roll: 90 }, head: { yaw: 8, pitch: 0 } };
const WAVE_IN = { elbowL: 'slight', elbowR: 120, ...WAVE_ARM }, WAVE_OUT = { elbowL: 'slight', elbowR: 85, ...WAVE_ARM };
export const ANIME_WAVE = deepFreeze(JSON.parse(JSON.stringify([{ elbowL: 'slight', elbowR: 'slight' }, WAVE_IN, WAVE_OUT, WAVE_IN, WAVE_OUT, WAVE_IN])));
/** THE WAVING HAND on a hand with a wrist and digits (hero-hand.js): the fingers open and the palm turned to the front by
 * the wrist's twist, a twist per raised key (the forearm's arc frame turns between keys, so each key has its own; found
 * by a search over the rig for the palm most nearly facing +y): ANIME_WAVE's five raised keys, the form's three */
export const WAVE_TWIST = Object.freeze({ anime: Object.freeze([-90, -90, -90, -90, -90]), form: Object.freeze([-90, -50, 70]) });
export const withWaveHand = (keys, twists) => keys.map((k, i) => (i && twists[i - 1] != null ? { ...k, wristR: { twist: twists[i - 1] }, fingersR: 'open' } : k));

// ─── The tune ─────────────────────────────────────────────────────────────
// the body controls by group (a group word is an aggregate over its keys; `arms` over the two arm thicknesses, so the
// arms' LENGTH is `armLength`, as the legs' is `legs`; `hands` the hands' size, palm and digits whole about the wrist,
// for a body whose arms are thickened past the cast's (a brute's plated forearms), so the hand is the arm's),
// the lab's exploration limits (comfortable, not a wall) and its three MOVES. A move earns a slot by demonstrated need,
// never by list; do not quote this list's length. One resolver with the face (ratio-controls.js).
export const HERO_MOVES = Object.freeze({
  athletic: { note: 'broad shoulders over a narrower waist', tune: { shoulders: 1.18, waist: 0.94 } },
  'long-legs': { note: 'longer legs; the trunk, arms and head keep their size', tune: { legs: 1.12 } },
  'full-limbs': { note: 'fuller upper arms, forearms, thighs and calves; joints and attachment rings stay', tune: { upperArm: 1.3, forearm: 1.2, thigh: 1.2, calf: 1.25 } },
});
export const TUNE = ratioControls({
  label: 'tune',
  groups: { scale: ['stature'], lengths: ['torso', 'neck', 'legs', 'armLength'], widths: ['shoulders', 'waist', 'hips', 'depth'], head: ['head'], limbs: ['upperArm', 'forearm', 'thigh', 'calf'], neckGirth: ['neckGirth'], hands: ['hands'] },
  aggregates: { arms: ['upperArm', 'forearm'] },
  moves: HERO_MOVES,
  ranges: { stature: [0.85, 1.15], torso: [0.85, 1.15], neck: [0.85, 1.15], legs: [0.85, 1.15], armLength: [0.8, 1.15], head: [0.85, 1.15],
    shoulders: [0.8, 1.25], waist: [0.8, 1.2], hips: [0.85, 1.2], depth: [0.85, 1.2],
    upperArm: [0.65, 1.5], forearm: [0.65, 1.5], thigh: [0.65, 1.5], calf: [0.65, 1.5], neckGirth: [0.7, 1.3], hands: [0.8, 1.4] },
});
export const { GROUPS: TUNE_GROUPS, KEYS: TUNE_KEYS, AGGREGATE_KEYS: TUNE_AGGREGATE_KEYS, RANGES: TUNE_RANGES, MOVE_NAMES: HERO_MOVE_NAMES } = TUNE;
/** Resolve a tune spec to every TUNE_KEYS ratio, plus `from` when a move named it (see ratio-controls.js). */
export const resolveTune = TUNE.resolve;
/** The controls that came after heroes were stored: a stored tune carries one only when it is moved off 1, so a hero
 * that never names it keeps its record byte for byte (the record seeds the face's tracks: anime-face-tracks faceSeed) */
export const SPARSE_TUNE_KEYS = Object.freeze(['armLength', 'neckGirth', 'hands']);
/** a resolved tune as a hero record stores it: every control at its value but the sparse ones at 1 */
export const storedTune = (tune) => Object.fromEntries(Object.entries(tune).filter(([k, v]) => !(SPARSE_TUNE_KEYS.includes(k) && v === 1)));
/** Error strings for a tune spec (empty = valid). */
export const validateTune = (spec, label = 'tune') => TUNE.validate(spec, label);
/** Advisory: the resolved keys outside the lab's comfortable range. Never a refusal. */
export const tuneWarnings = TUNE.warnings;

const add = (a, b) => a.map((x, i) => x + b[i]); const mul = (a, s) => a.map((x) => x * s); const unit = (v) => mul(v, 1 / dmath.hypot(...v));
const R = (v) => (Array.isArray(v) ? v.map(r6) : r6(v));

/**
 * @param {object} opts
 *   cast       a HERO_CASTS word (male / female), a figure-cast preset name or a dial map (default 'canonical'), or the
 *              build form { pole, build }: a hero pole wearing a figure-cast preset with its radii (HERO_BUILDS)
 *   register   a REGISTERS key or { slots, limbSlots, e } (default 'round')
 *   girth      multiplies every ring radius (default 1)
 *   headScale  multiplies the head trunk's radii and its spread about the atlas (default 1; a chibi wants ≥ 1.3)
 *   scale      one uniform scale over the finished figure, joints, rings and worn head alike (default the cast's, 1)
 *   palette    { group: '#hex' } (default PALETTE)
 *   body       overrides on BODY_DEFAULTS (waist, chest, chestDepth, hip, hipDepth, thigh, calf, arm, neck, bust: radii in metres)
 *   head       a head include (docs/examples/hero-head `bakeHero()` / baked.json, or docs/examples/humanoid `humanoidHead()`)
 *              worn at the atlas instead of the blank head trunk: its cranium rides the head bone, its jaw a jaw bone
 *              with a `jaw` chain; a head whose chin would sit below the collar is lifted with its jaw anchors
 *   tune       anything `resolveTune` takes: ratios to THIS cast's baseline (see TUNE_GROUPS). `stature` and `head`
 *              multiply `scale` and `headScale`; lengths and `shoulders` multiply the cast's dials; the widths and
 *              thicknesses multiply its body radii. A worn head include is pre-baked: `head` scales only the blank
 *              trunk here (the humanoid starter bakes its head at the tuned scale)
 *   laws       the hero laws the hero was minted under (HERO_LAWS_VERSION; 1 when absent): 2 reads SHOULDER_LINE, 3 LEG_SET,
 *              4 LEG_LENGTH, 5 ARM_LENGTH, 6 the chibi (read by the door: lawCast), 7 the tiered limb end (tieredJoints), 8 the shoulder web, 9 its cone, 10 its armpit (tieredSockets), 11 the chibi's chest (lawCast), 12 the chibi form (CHIBI_FORM), 13 the child form (CHILD_FORM), 14 the round child (CHILD_FACE, CHILD_SHADE), 15 the cervical chain (the rig's `cervical`, the wave's look), 16 the head seated on its neck (CERVICAL_LEAN), 19 the anime head's form (anime-looks ANIME_FORM)
 *   seat       false keeps laws 16's CERVICAL_LEAN off (the realistic body, which leans its own neck: body-relational-builds.js
 *              CERVICAL_NECK)
 *   neckForm   a neck form (ANIME_NECK_FORMS' shape): the neck as a loft of rings and the trapezius ring; null (the
 *              default) is the three-ring segment
 *   core       the midsection's construction (HERO_CORES): 'structured' (DEFAULT_CORE: the basin and lumbar bones, the
 *              pelvis part, converged legs) or 'streamlined' (the hero before it)
 *   bare       the torso shown bare (the swimsuit's, hero-dress.js): the structured core adds the navel (CHEST_FORM)
 */
export function heroPlan({ cast = 'canonical', register = 'round', girth = 1, headScale, palette = PALETTE, head = null, body = {}, scale, tune, proportions = 'hero', neckForm = null, core = DEFAULT_CORE, bare = false, feet = null, laws = 1, seat = true, chest = null, hands = 1 } = {}) {
  const reg = typeof register === 'string' ? REGISTERS[register] : register;
  if (!HERO_CORES.includes(core)) throw new Error(`hero.plan: unknown core '${core}' (have ${HERO_CORES.join(', ')})`);
  const structured = core === 'structured';
  if (!reg) throw new Error(`hero.plan: unknown register '${register}' (have ${Object.keys(REGISTERS).join(', ')})`);
  if (!PROPORTION_WORDS.includes(proportions)) throw new Error(`hero.plan: unknown proportions '${proportions}' (have ${PROPORTION_WORDS.join(', ')})`);
  const preset = castOf(cast, proportions);
  if (typeof cast === 'string' && !preset) { const errs = validateCast(cast, 'cast'); if (errs.length) throw new Error(`hero.plan: ${errs[0]} — or a hero cast (${Object.keys(HERO_CASTS).join(', ')})`); }
  if (isBuiltCast(cast) && !preset) throw new Error(`hero.plan: ${validateBuiltCast(cast).join('; ')}`);
  const tuneErrors = validateTune(tune); if (tuneErrors.length) throw new Error(`hero.plan: ${tuneErrors.join('; ')}`);
  const TN = resolveTune(tune);
  // the tune's lengths and shoulders multiply the cast's own dials (a unit ratio leaves the dial exactly as cast)
  const { from: _castFrom, ...castDials } = resolveCast(preset ? preset.dials : cast);
  // laws 12: THE CHIBI FORM (CHIBI_FORM) on the chibi build: its limbs cylinders, its hands mittens, its shoes round
  // (laws 13: THE CHILD FORM, CHILD_FORM, on the child build, on the same terms and its own)
  const CF = !structured ? null : laws >= 12 && preset?.build === 'chibi' ? chibiForm(laws, proportions) : laws >= 13 && preset?.build === 'child' ? CHILD_FORM : null;
  const compact = CF === ANIME_CHIBI;
  if (CF) { castDials.neck *= CF.neck; castDials.thigh *= CF.legs; castDials.shank *= CF.legs; castDials.upperArm *= CF.arms; castDials.forearm *= CF.arms; if (CF.shoulders) castDials.shoulderSpan *= CF.shoulders; }
  if (CF?.torso) { castDials.lumbar *= CF.torso; castDials.thoracic *= CF.torso; }
  const tuneDial = (k, f) => { if (f !== 1) castDials[k] = castDials[k] * f; };
  tuneDial('lumbar', TN.torso); tuneDial('thoracic', TN.torso); tuneDial('neck', TN.neck); tuneDial('thigh', TN.legs); tuneDial('shank', TN.legs); tuneDial('upperArm', TN.armLength); tuneDial('forearm', TN.armLength); tuneDial('shoulderSpan', TN.shoulders);
  // laws 4: the leg length (LEG_LENGTH), measured on the cast as tuned: the leg's run added, the lumbar's taken away
  if (structured && laws >= 4 && proportions === 'hero' && preset && !preset.child) {
    const m0 = withMath(dmath, () => castArmature(castDials)), len = (a, b) => Math.sqrt((m0[a].x - m0[b].x) ** 2 + (m0[a].y - m0[b].y) ** 2 + (m0[a].z - m0[b].z) ** 2);
    const run = LEG_LENGTH.rise * (m0.hipR.z - m0.ankleR.z), lt = len('hipR', 'kneeR'), ls = len('kneeR', 'ankleR'), ll = len('pelvisHub', 'navel');
    castDials.thigh = r6(castDials.thigh * (lt + LEG_LENGTH.thigh * run) / lt); castDials.shank = r6(castDials.shank * (ls + (1 - LEG_LENGTH.thigh) * run) / ls); castDials.lumbar = r6(castDials.lumbar * (ll - run) / ll);
  }
  // laws 5: the arm length (ARM_LENGTH), on the same casts
  if (takesArmLength({ cast, proportions, core, laws })) { castDials.upperArm = r6(castDials.upperArm * ARM_LENGTH.upperArm); castDials.forearm = r6(castDials.forearm * ARM_LENGTH.forearm); }
  const m = withMath(dmath, () => castArmature(castDials));   // the shared figure cast, on dmath (util/math-scope.js)
  const g0 = girth * (preset?.girth ?? 1);
  for (const k of Object.keys(body)) if (!(k in BODY_DEFAULTS) || !(Number.isFinite(body[k]) && (k === 'bust' ? body[k] >= 0 : body[k] > 0))) throw new Error(`hero.plan: body.${k} is not a body control (have ${Object.keys(BODY_DEFAULTS).join(', ')}) or not a positive number`);
  const b = { ...BODY_DEFAULTS, ...(preset?.body || {}), ...body };
  if (CF && body.calf === undefined) b.calf = r6(b.calf * CF.calf);
  if (CF?.arm && body.arm === undefined) b.arm = r6(b.arm * CF.arm);
  const bustErr = bustCeilingError(b.bust, b.chest); if (bustErr) throw new Error(bustErr);
  // the tune's widths and thicknesses multiply the cast's radii. The forearm takes the arm's radius when it names none,
  // and the hip's profile depth derives from the UNTUNED hip, so `hips` widens the pelvis without deepening it (the
  // lab's contract: one control, one axis). Multiplying by 1 is exact in IEEE 754, so an untouched key changes no bytes.
  const forearmBase = b.forearm ?? b.arm, armBase = b.arm, thighBase = b.thigh;   // the thigh's muscles sit on the untuned thigh: a thickness stays radial
  const hipDepthBase = b.hipDepth ?? b.hip + 0.013;
  // (a chest's own `width`: the rib cage's ring narrowed or widened, the shoulders' span as the tune sets it; the bust's
  // default sized on the chest before it)
  const chestBase = b.chest; if (chest?.width) b.chest *= chest.width;
  b.waist *= TN.waist; b.hip *= TN.hips; b.chestDepth *= TN.depth; b.arm *= TN.upperArm; b.forearm = forearmBase * TN.forearm; b.thigh *= TN.thigh; b.calf *= TN.calf; b.neck *= TN.neckGirth;
  const D = TN.depth;
  const S = planScale({ cast, scale, tune, proportions });
  // the structured trunk's ring family (DENSE_TRUNK on the round register) and its slots' parameters on the register's scale
  const dense = structured && typeof reg.slots === 'string' && !!DENSE_TRUNK[reg.slots] && reg.e <= 3;
  const trunkFam = dense ? DENSE_TRUNK[reg.slots] : reg.slots;
  const denseT = dense ? (() => { const D0 = SLOT_FAMILIES[reg.slots].length / 2, D1 = SLOT_FAMILIES[trunkFam].length / 2; return Object.fromEntries(SLOT_FAMILIES[trunkFam].slice(0, D1 + 1).map((sl, k) => [sl, r6(k * D0 / D1)])); })() : null;
  const HS = (headScale ?? preset?.headScale ?? 1) * TN.head;
  if (!(Number.isFinite(S) && S > 0)) throw new Error(`hero.plan: scale must be a positive number, got ${scale}`);
  const P = (k) => [m[k].x, m[k].y, m[k].z].map((v) => r6(v * SCALE));
  const g = (v, f = g0) => (Array.isArray(v) ? v.map((x) => r6(x * f)) : r6(v * f));

  // ── the joint table (metres): midline hubs and the right side; hands and feet extend the core ──
  const J = { pelvisHub: P('pelvisHub'), navel: P('navel'), neckHub: P('neckHub'), headBase: P('headBase'), headTop: P('headTop'),
    hip: P('hipR'), knee: P('kneeR'), ankle: P('ankleR'), shoulder: P('shoulderR'), elbow: P('elbowR'), wrist: P('wristR') };
  // the structured core's legs CONVERGE: the femur slants in from the hip joint to the knee (vajra-body.js femoralNeckLines:
  // "shaft converging to the knee"), so the knee sits inside the hip by the femur's inward angle and never closer to the
  // midline than its own radius and a clearance; the ankle stands under the knee. The cast's `hipSpan` moves the leg only
  // 45 % with the hip (figure-cast.js), a rule made for widening hips: narrowed hips (the female's 0.62) leave the knees
  // wider than the sockets, the thighs splayed out and the crotch a deep V. The streamlined core keeps the cast's legs.
  if (structured) {
    // the slant is taken over the UNTUNED femur, so `legs` moves the knee down and not in (a length moves joints only)
    const femaleLeg = preset?.silhouette === 'female', drop = (J.hip[2] - J.knee[2]) / TN.legs;
    const kneeX = r6(Math.max(J.hip[0] - drop * dmath.tan(FEMUR_IN[femaleLeg ? 'female' : 'male'] * Math.PI / 180), b.calf / TN.calf + KNEE_CLEAR));   // the untuned calf: `calf` thickens, it moves no joint
    if (kneeX < J.knee[0]) { J.knee = [kneeX, J.knee[1], J.knee[2]]; J.ankle = [kneeX, J.ankle[1], J.ankle[2]]; }
    // laws 3: the leg set (LEG_SET), the hip's joint and the knee back by their shares of the hip's height
    if (takesLegSet({ core, laws })) {
      const zh = J.hip[2], back = LEG_SET.hipBack * zh, k = (J.knee[2] - J.ankle[2]) / (zh - J.ankle[2]);
      J.hip = [J.hip[0], r6(J.hip[1] - back), J.hip[2]]; J.knee = [J.knee[0], r6(J.knee[1] - back * k), J.knee[2]];
    }
  }
  // hands and feet: a cast may carry an `extremities` scale (the anime casts' smaller hands and feet; 1 is exact)
  const X = preset?.extremities ?? 1;
  const XL = X * (CF?.foot.length ?? 1), XW = X * (CF?.foot.width ?? 1);
  // Raise the toe joints by the added shoe thickness to keep the sole planted.
  const toeRise = bare || feet === 'bare' ? 0 : CF?.foot.rise ?? 0;
  J.toeBase = R(add(J.ankle, [0, 0.085 * XL, Math.min(0, 0.02 - J.ankle[2]) + toeRise]));
  J.toeTip = R(add(J.toeBase, [0, 0.08 * XL, -0.005]));
  // the HANDS: a cast may also carry `hands` (their size beyond the extremities) and `puff` (the digits' and the palm's
  // radial scale: the hero robot's big rounded glove); 1 is exact
  // (and the plan's own `hands`: the hands' size over the cast's, the palm and the digits whole with their joints, a kin's
  // card's word, beast/cards.js; 1 is exact)
  // (and the tune's `hands`: the hand sized to the arm a tune thickened; 1 is exact)
  const handSize = (preset?.hands ?? 1) * (CF?.hands ?? 1) * hands * TN.hands, handPuff = (preset?.puff ?? 1) * (CF?.puff ?? 1);
  // (a cast's `wristLen`: the hand stood further off the wrist by that share of its length, hero-hand.js; the knuckles out with it)
  J.knuckles = R(add(J.wrist, mul(unit(add(J.wrist, mul(J.elbow, -1))), 0.09 * X * handSize * (1 + (preset?.wristLen ?? 0)))));
  const joints = Object.fromEntries(Object.entries(J).filter(([k]) => !['pelvisHub', 'navel', 'neckHub', 'headBase', 'headTop'].includes(k)));
  Object.assign(joints, { neckHub: J.neckHub, headBase: J.headBase });

  // ── the trunk: the torso alone. There is no pelvis part: the thighs start at the hip crest and carry the pelvis
  // between them (the streamlined read), the `pelvis` BONE still exists for the rig ──
  const zp = J.pelvisHub[2], zn = J.navel[2], zs = J.neckHub[2], hb = J.headBase[2], ht = J.headTop[2];
  const L = zn - zp, T = zs - zn, H = (ht - hb) * HS;
  const st = (z, r, extra = {}) => ({ z: r6(z), r: g(r), ...extra });
  const shoulderHalf = J.shoulder[0], zWaist = zp + 0.63 * L;
  const torso = { name: 'torso', kind: 'trunk', stations: [
    st(zWaist, [b.waist, 0.098 * D], { yc: 0.01 }), st(zn, [b.waist * 1.05, 0.102 * D]), st(zn + 0.55 * T, [b.chest, b.chestDepth], { yc: 0.006 }),
    st(J.shoulder[2] + 0.021, [shoulderHalf / g0 + armBase * 0.72, 0.104 * D]), st(zs + 0.025, [b.neck * 1.1, b.neck * 0.86]),
  ], caps: { back: R([0, 0, zp + 0.54 * L]), tip: R([0, 0, zs + 0.04]) }, group: 'Top', mirror: 'plane',
    bind: { bone: 'torso', blend: { back: { pelvis: 1 }, st0: { pelvis: 1 }, st1: { pelvis: 0.5, torso: 0.5 }, st4: { torso: 0.6, neck: 0.4 }, tip: { neck: 1 } } } };
  // the structured core (HERO_CORES): the hem sits at the iliac rim, where the basin meets the lumbar, so it blends the
  // two; the navel ring blends the lumbar and the chest, as it blended the old pelvis bone (now `lumbar`) and the chest
  if (structured) Object.assign(torso.bind.blend, { back: { ...CORE_HEM }, st0: { ...CORE_HEM }, st1: { lumbar: 0.5, torso: 0.5 } });
  // a worn head sits at the atlas; if its chin would hang below the collar (a big or chibi head), lift it, jaw anchors too
  // (a head without a jaw part — the anime head opens its mouth as an aperture — says its chin as `chinZ`)
  const chin = head?.parts?.jaw ? Math.min(...head.parts.jaw.stations.flatMap((st) => Object.values(st.points).map((p) => p[2]))) : (head?.chinZ ?? 0);
  const rise = head ? Math.max(0, zs + 0.07 - (hb + chin)) : 0;
  // the structured core lowers the neck's root to the sternal notch (NECK_ROOT), and gives a worn head without a neck
  // form of its own (the landmark head) the NAPE LOFT at its cast's radius: a round column whose back rises into the
  // occiput (the segment's three rings were a prism of flat sides with a flat cap behind)
  const neckF = neckForm ?? (structured && head ? (laws >= 16 && seat ? { ...WESTERN_NECK_FORM, lean: CERVICAL_LEAN[preset?.silhouette === 'female' ? 'female' : 'male'] } : WESTERN_NECK_FORM) : null);
  const neck = neckF ? neckLoft(neckF, { b, g, zs, hb: hb + rise, ...(structured ? { base: NECK_ROOT.base } : {}) }) : { name: 'neck', kind: 'segment', from: 'neckHub', to: 'headBase', rA: g([b.neck, b.neck * 0.92]), rB: g([b.neck * 0.92, b.neck * 0.9]), slots: reg.slots, over: [structured ? NECK_ROOT.over : 0.15, 0.2], group: 'Skin', mirror: 'plane',
    bind: { bone: 'neck', blend: { back: { torso: 1 }, st0: { torso: 0.5, neck: 0.5 }, st2: { neck: 0.5, head: 0.5 }, tip: { head: 1 } } } };
  if (preset?.suitNeck) neck.group = 'Top';   // a suited cast's neck (HEROBOT_PROPORTIONS `suitNeck`) wears the body stocking
  if (neckForm?.trap) {   // the trapezius ring: the torso's top ring, its top cap and its weights (absolute heights over the hub)
    const T = neckForm.trap, top = torso.stations[4];
    top.z = r6(zs + T.z); top.r = g([T.r[0], T.r[1]]); if (T.yc != null) top.yc = r6(T.yc);
    torso.caps.tip = R([0, 0, zs + T.tip]);
    if (T.blend) torso.bind.blend.st4 = { ...T.blend };
  }
  // the structured core's TORSO (TORSO_FORM): the five addressed rings re-cut on the rib egg, and three shaping rings
  // between them at fractional `u` (the costal margin, the armpit, the trapezius), so every torso address (s 0 … 4, a
  // collar's station) keeps its meaning. A shaping ring takes the name refine would give it (`st3_st4_50`).
  if (structured) {
    const sex = preset?.silhouette === 'female' ? 'female' : 'male';
    // laws 2: the shoulder line (SHOULDER_LINE)
    const SL = laws >= 2 ? SHOULDER_LINE[sex] : null, F = TORSO_FORM[sex];
    if (dense) Object.assign(torso, { slots: trunkFam, slotT: denseT });
    const SF = SLOT_FAMILIES[trunkFam] ?? trunkFam;
    const dT = Math.max(...SF.map((_, k) => Math.abs(dmath.sin(2 * Math.PI * k / SF.length))));
    // the trapezius ring (a neck form's) narrower and lower, behind the neck's front (NECK_ROOT.trap)
    if (neckForm?.trap) { const T = NECK_ROOT.trap, top = torso.stations[4]; top.z = r6(zs + T.z); top.r = g([T.r[0], T.r[1]]); top.yc = r6(T.yc); }
    // laws 2: the neck's root ring raised (its sides and back: the front is held at the sternal notch below), so the
    // trapezius climbs the neck instead of meeting it at a corner
    // (the top cap's tip with it: left under the lifted ring, the cap fanned down from it and its faces turned over)
    if (SL) { torso.stations[4] = { ...torso.stations[4], z: r6(torso.stations[4].z + SL.rootRise) }; const tip = torso.caps.tip; torso.caps.tip = [tip[0], tip[1], r6(tip[2] + SL.rootRise)]; }
    const [h0, , , , n4] = torso.stations, aR = g(armBase), Sx = shoulderHalf;   // the untuned arm: the yoke is the torso's, `upperArm` thickens only the arm
    const E = (i) => (reg.e <= 3 ? { e: F.e[i] } : {});
    const ring = (id, u, z, X, Y, yc, i) => ({ id, u, z: r6(z), r: [r6(X / dT), r6(Y)], ...(yc ? { yc: r6(yc) } : {}), ...E(i) });
    const xN = F.waist * g(b.waist) * dT, xC = F.chest * g(b.chest) * dT, xS = Sx - F.yoke * aR, xNeck = n4.r[0] * dT;
    const zC = zn + F.chestZ * T, zS = J.shoulder[2] + F.capRise * aR, zA = (zC + zS) / 2;
    torso.stations = [
      { ...h0, id: 'st0', u: 0, ...(dense ? { e: reg.e } : {}) },   // the hem the pelvis's own shape: a boxier hem stands out of it at the corners
      ring('st1', 1, zn, xN, F.depth[0] * D, 0, 0),
      ring('st1_st2_50', 1.5, (zn + zC) / 2, xN + F.rib * (xC - xN), F.depth[1] * D, 0, 1),
      ring('st2', 2, zC, xC, F.chestDepth * g(b.chestDepth), F.yc[0], 2),
      ring('st2_st3_50', 2.5, zA, F.lat * Sx, F.depth[2] * D, F.yc[1], 3),
      ring('st3', 3, zS, xS, F.depth[3] * D, F.yc[2], 4),
      ring('st3_st4_50', 3.5, zS + NECK_ROOT.trapZ[sex] * (n4.z - zS), xS + F.trap * (xNeck - xS), F.depth[4] * D, F.yc[3], 5),
      { ...n4, id: 'st4', u: 4 },
    ];
    // laws 13: the child's torso a BARREL (CHILD_FORM `round`): the navel's and the costal ring's width toward the chest's,
    // each ring's depth toward its width, its corners rounded (no sculpt over it)
    if (CF?.round) {
      const S = torso.stations, xC2 = S.find((x) => x.id === 'st2').r[0];
      for (const st of S) if (st.id === 'st1' || st.id === 'st1_st2_50') st.r = [r6(st.r[0] + CF.round * (xC2 - st.r[0])), st.r[1]];
      for (const st of S) if (st.id !== 'st0' && st.id !== 'st4') { const X = st.r[0] * dT; if (X > st.r[1]) st.r = [st.r[0], r6(st.r[1] + CF.round * (X - st.r[1]))]; if (st.e !== undefined) st.e = 2; }
    }
    if (dense && !CF?.round) for (const [id, push] of Object.entries(TORSO_SCULPT[preset?.silhouette === 'female' ? 'female' : 'male'])) addPush(torso.stations.find((x) => x.id === id), Object.fromEntries(Object.entries(push).map(([k, d]) => [k, g(d)])));
    // the NECK ROOT (NECK_ROOT): the three top rings' front slots pushed down to the sternal notch under the hub, falling
    // off round the ring by the slot's angle; the top ring's front pulled back onto the neck's front, so the neck rises
    // out of the chest and its root's front is the neck's own surface, not the torso's cap
    { const N = NECK_ROOT, SFn = SLOT_FAMILIES[trunkFam] ?? trunkFam, zN = zs - N.notch, ids = ['st3_st4_50', 'st4'];
      // never under the shoulder ring's front (the clavicles' heads): pushed under it, the pair dug a pit between them
      // whose rim inked a V; the surface rises from the chest into the neck instead
      const s3 = torso.stations.find((x) => x.id === 'st3'), z3 = s3.z + (s3.push?.front?.[2] ?? 0);
      const yNeck = (z) => { if (neck.kind !== 'loft') return neck.rA[1]; const L = neck.stations; let k = L.findIndex((st) => st.at[2] > z); if (k <= 0) k = k < 0 ? L.length - 1 : 1; const A = L[k - 1], B = L[k], t = Math.min(1, Math.max(0, (z - A.at[2]) / (B.at[2] - B.at[2] + B.at[2] - A.at[2]))); return A.at[1] + A.r[1] + t * (B.at[1] + B.r[1] - A.at[1] - A.r[1]); };
      ids.forEach((id, i) => { const st = torso.stations.find((x) => x.id === id); if (!st) return; const zt = Math.max(zN - (ids.length - 1 - i) * N.step, z3 + (i + 1) * N.step); if (st.z <= zt) return;
        const push = {}; SFn.slice(0, SFn.length / 2 + 1).forEach((sl, k) => { const c = dmath.cos((2 * Math.PI * k) / SFn.length); if (c <= 1e-6) return; const w = dmath.pow(c, N.fall);
          const dy = id === 'st4' ? w * Math.min(0, yNeck(zt) + 0.002 - ((st.yc ?? 0) + st.r[1] + (st.push?.[sl]?.[1] ?? 0))) : 0; push[sl] = [0, r6(dy), r6(w * (zt - st.z))]; });
        addPush(st, push); }); }
  }
  // the SHOULDER over the collarbone (structured): the chest's ring slots out at the side, from the armpit up through the
  // shoulder ring to the trapezius, share the collarbone's lift (most at the shoulder's side, less at its front and back),
  // so a raised arm takes the top of the shoulder with it instead of leaving the chest's corner standing beside it
  if (structured) {
    const fam = SLOT_FAMILIES[trunkFam] ?? trunkFam;
    const share = { st2_st3_50: 0.2, st3: 0.55, st3_st4_50: 0.3 };
    for (const [id, top] of Object.entries(share)) {
      if (!torso.stations.some((x) => x.id === id)) continue;
      fam.forEach((sl, k) => {
        const side = dmath.sin((2 * Math.PI * k) / fam.length); if (Math.abs(side) < 0.3) return;   // the front and the back stay the chest's
        const w = r6(top * Math.abs(side) ** 2), S = side > 0 ? 'R' : 'L';
        const base = torso.bind.blend[id] ?? { torso: 1 }, tot = Object.values(base).reduce((t, x) => t + x, 0);
        torso.bind.blend[`${id}.${sl}`] = { ...Object.fromEntries(Object.entries(base).map(([b, x]) => [b, r6(x / tot * (1 - w))])), [`clavicle${S}`]: w };
      });
    }
  }
  const hs = (k, r, yc) => ({ z: r6(hb + k * H), r: r.map((x) => r6(x * H)), ...(yc ? { yc: r6(yc * H) } : {}) });
  const blankHead = { name: 'head', kind: 'trunk', stations: [
    hs(-0.25, [0.48, 0.5], 0.04), hs(0.35, [0.70, 0.74], 0.06), hs(0.9, [0.74, 0.78], 0.04), hs(1.35, [0.66, 0.70]), hs(1.65, [0.42, 0.46]),
  ], caps: { back: R([0, 0, hb - 0.45 * H]), tip: R([0, 0, hb + 1.8 * H]) }, group: 'Skin', mirror: 'plane', bind: 'head' };

  // ── the limbs: right side authored, left by name. The thigh is a LOFT from the hip crest (half the pelvis width, at
  // the waist) down past the hip to the knee, so the two thighs together read as the hips; arms and shanks carry a
  // mid-station swell; overshoots are small where the trunk already covers the joint ──
  const hip = J.hip, knee = J.knee; const dz = zp - knee[2], femaleMass = preset?.silhouette === 'female';
  const AF = ARM_FORM[femaleMass ? 'female' : 'male'], soft = CF ? 0 : proportions === 'anime' ? ARM_FORM.anime : 1;
  const LF = LEG_FORM[femaleMass ? 'female' : 'male'], softL = CF ? 0 : proportions === 'anime' ? LEG_FORM.anime : 1;
  const hipCenter = femaleMass ? 0.58 : 0.62, upperCenter = femaleMass ? 0.68 : 0.72;
  const midCenter = femaleMass ? 0.58 : 0.5;
  const hipRadius = Math.max(b.hip, hipCenter * hip[0] + 0.004);
  const upperRadius = Math.max(upperCenter * hip[0] + 0.004, b.thigh);
  const kneeRadius = b.calf - 0.003, midX = hip[0] + midCenter * (knee[0] - hip[0]);
  const hipDepth = hipDepthBase * D;
  // On the female mass, interpolate the OUTER contour rather than the local radius: the vajra knee
  // sits farther from the midline than the hip, so a naive radius interpolation makes the thigh widen
  // as it descends. Solving the radius back from the desired outer edge keeps the pelvis dominant.
  const midThigh = femaleMass
    ? hipCenter * hip[0] + hipRadius + midCenter * (knee[0] + kneeRadius - hipCenter * hip[0] - hipRadius) - midX
    : (b.thigh + b.calf - 0.003) / 2 + 0.007;
  const crestInset = femaleMass ? -0.011 : 0.005;
  const thigh = { name: 'thighR', kind: 'loft', stations: [
    // the crest, hip and upper-thigh rings CROSS the mirror plane (side radius well past the centre's x), so the two
    // thighs overlap through the middle: one pelvis with no groove up its front and back. Their centres sit inside the
    // hip joint (0.45 / 0.62 / 0.72 of its x): the crest is as wide as the waist less a hair, so the torso hem meets
    // the hips instead of shelving over them; the hip ring is `hip` wide (the pair a little past the waist)
    { at: R([0.45 * hip[0], 0.01, zWaist]), r: [r6(g(b.waist) - crestInset - 0.45 * hip[0]), 0.1] },
    { at: R([hipCenter * hip[0], hip[1] * (femaleMass ? 0.42 : 0.5), zp]), r: [r6(hipRadius), r6(hipDepth)] },
    { at: R([upperCenter * hip[0], hip[1] * (femaleMass ? 0.62 : 1), zp - 0.215 * dz]), r: [r6(upperRadius), r6(b.thigh + (femaleMass ? 0.012 : 0.016))] },
    { at: R([hip[0] + midCenter * (knee[0] - hip[0]), hip[1] * (femaleMass ? 0.70 : 1), zp - 0.5 * dz]), r: [r6(midThigh), r6(midThigh + 0.004)] },
    { at: R([knee[0], knee[1], knee[2] - 0.018]), r: [r6(b.calf - 0.003), r6(b.calf - 0.001)] },
  ], caps: { back: R([0.3 * hip[0], 0.01, zWaist + 0.003]), tip: R([knee[0], knee[1], knee[2] - 0.025]) }, group: 'Bottom', mirror: 'name',
    bind: { bone: 'thighR', blend: { back: { pelvis: 1 }, st0: { pelvis: 1 }, st1: { pelvis: 0.8, thighR: 0.2 }, st2: { pelvis: 0.2, thighR: 0.8 }, st4: { thighR: 0.5, shankR: 0.5 }, tip: { shankR: 1 } } } };
  // the thigh's crest meets the hem at the iliac rim and blends as it does; the hip ring and below ride the basin as before
  if (structured) Object.assign(thigh.bind.blend, { back: { ...CORE_HEM }, st0: { ...CORE_HEM } });
  // the bust: two mounds, right one authored, from inside the chest forward and a little down. Their base rings overlap
  // the mirror plane inside the torso; where they leave the chest they are apart, so the cleft is the gap between two
  // round rings and the underside reads as a W. Rings in the torso's family; the torso bone carries them.
  // The structured core gives the adult female cast a bust unless her body names one (BUST_FORM.size of the chest; the
  // door says 0 for a child-coded figure), and re-cuts the mounds on its chest ring: see below.
  if (structured && femaleMass && !preset?.child && body.bust === undefined) b.bust = r6(BUST_FORM.size * chestBase);
  const zc = zn + 0.55 * T, yFront = 0.006 + g(b.chestDepth), xb = 0.42 * g(b.chest), rb = g(b.bust) * (chest?.bust?.size ?? 1);
  const bustJoints = {};
  const bust = structured ? (CF && !(rb > 0) ? [] : chestLayers()) : rb > 0 ? [{ name: 'bustR', kind: 'loft', slots: reg.slots, stations: [
    { at: R([xb, yFront - 0.06, zc + 0.01]), r: r6(rb * 1.02) }, { at: R([xb * 1.05, yFront - 0.02, zc]), r: r6(rb) },
    { at: R([xb * 1.1, yFront + 0.02, zc - 0.012]), r: r6(rb * 0.94) }, { at: R([xb * 1.14, yFront + 0.045, zc - 0.024]), r: r6(rb * 0.74) },
  ], caps: { back: R([xb, yFront - 0.075, zc + 0.012]), tip: R([xb * 1.15, yFront + 0.062, zc - 0.032]) }, group: 'Top', mirror: 'name', bind: 'torso' }] : [];
  // the structured CHEST LAYERS (CHEST_FORM): the pectorals and, with a bust, the breasts, each its own part sampled off
  // the torso's rings (sculpt included) so it hugs them. The pectoral rides the torso, its armpit end a share of the arm
  // (the tendon goes to the humerus); the breast its own bone (bustR / bustL: from its root on the chest to its apex,
  // joints riding the torso), the lens's inside and ends on the torso, so an engine's spring has a bone to drive
  function chestLayers() {
    const SF = SLOT_FAMILIES[trunkFam] ?? trunkFam, half = SF.length / 2, S = torso.stations;
    const fronts = S.map((st) => { const P = ringPoints([0, st.yc ?? 0, st.z], [0, 0, 1], st.r, SF, st.e ?? reg.e); for (const [sl, d] of Object.entries(st.push || {})) P[sl] = add(P[sl], d);
      const arc = []; for (let k = 0; k <= half; k++) { const q = P[SF[k]]; if (arc.length && q[0] <= arc[arc.length - 1][0]) break; arc.push(q); } return { z: st.z, arc }; });
    const yOn = ({ arc }, x) => { for (let k = 0; k + 1 < arc.length; k++) if (x <= arc[k + 1][0]) { const t = (x - arc[k][0]) / (arc[k + 1][0] - arc[k][0]); return arc[k][1] + t * (arc[k + 1][1] - arc[k][1]); } return arc[arc.length - 1][1]; };
    // the torso's front at (x, z): level rings, linear between the two that bracket z
    const surf = (x0, z) => { const x = Math.abs(x0); let i = fronts.findIndex((f) => f.z > z); if (i <= 0) i = i < 0 ? fronts.length - 1 : 1; const A = fronts[i - 1], B = fronts[i], t = Math.min(1, Math.max(0, (z - A.z) / (B.z - A.z))); return yOn(A, x) * (1 - t) + yOn(B, x) * t; };
    const SINK = 0.003, INSIDE = 0.009;
    // a lens's slots in loop order from its medial tip: over the outside to the lateral tip, back along the inside
    const LENS = { ring8: { tipIn: 'sideL', out: ['frontL', 'front', 'frontR', 'sideR'], tipOut: 'backR', inner: ['back', 'backL'] },
      ring12: { tipIn: 'sideL', out: ['frontSideL', 'frontL', 'front', 'frontR', 'frontSideR', 'sideR'], tipOut: 'backSideR', inner: ['backR', 'back', 'backL', 'backSideL'] },
      ring20: { tipIn: 'sideL', out: ['a4L', 'a3L', 'a2L', 'a1L', 'front', 'a1R', 'a2R', 'a3R', 'a4R', 'sideR'], tipOut: 'b4R', inner: ['b3R', 'b2R', 'b1R', 'back', 'b1L', 'b2L', 'b3L', 'b4L'] } };
    // a level section: the lens over [xi, xo] at z; `lift(s, x, z)` the outside's [dx, dy] off the surface (s 0 … 1
    // across). `z` may be a function of s: a BENT section, its points on the same surfaces at their own heights
    const section = (z, xi, xo, lift, fam) => { const L = LENS[fam], x = (s) => xi + s * (xo - xi), zAt = typeof z === 'function' ? z : () => z, on = (s) => [x(s), surf(x(s), zAt(s)), zAt(s)];
      const pts = { [L.tipIn]: add(on(0), [0, -SINK, 0]), [L.tipOut]: add(on(1), [0, -SINK, 0]) };
      L.out.forEach((sl, k) => { const sv = (k + 1) / (L.out.length + 1), [dx, dy] = lift(sv, x(sv), zAt(sv)); pts[sl] = add(on(sv), [dx, dy, 0]); });
      L.inner.forEach((sl, k) => { pts[sl] = add(on(1 - (k + 1) / (L.inner.length + 1)), [0, -SINK - INSIDE, 0]); });
      return Object.fromEntries(SLOT_FAMILIES[fam].map((sl) => [sl, R(pts[sl])])); };
    const layer = (name, zs, span, lift, bind, look = { group: 'Top', mirror: 'name' }, fam = 'ring8') => ({ name, kind: 'rings', slots: fam, ...look, bind,
      stations: zs.map((z) => { const [xi, xo] = span(typeof z === 'function' ? z.low : z); return { points: section(z, xi, xo, (sv, x, zz) => lift(zz, sv, x), fam) }; }),
      caps: { back: (() => { const [xi, xo] = span(zs[0]); const x = (xi + xo) / 2; return R([x, surf(x, zs[0]) - SINK, zs[0] - 0.004]); })(), tip: (() => { const z = zs[zs.length - 1], [xi, xo] = span(z), x = (xi + xo) / 2; return R([x, surf(x, z) - SINK, z + 0.004]); })() } });
    const C = S.find((x) => x.id === 'st2'), A = S.find((x) => x.id === 'st2_st3_50') ?? C, Sh = S.find((x) => x.id === 'st3'), a = fronts[S.indexOf(C)].arc.at(-1)[0];
    const Pf = { ...CHEST_FORM.pec[femaleMass ? 'female' : 'male'], ...(chest?.pec || {}) }, [x0, x1] = Pf.x.map((f) => f * a);
    const zLo = C.z + g(Pf.lo), zAx = A.z, zUp = C.z + Pf.hi * (Sh.z - C.z), Tm = g(Pf.thick);
    const pecZ = [0.06, 0.22, 0.4, 0.58, 0.76, 0.94].map((t) => r6(zLo + t * (zUp - zLo)));
    // the CLAVICLE: the muscle's top edge rises from the sternum to the shoulder as the clavicle does (its medial top
    // corner cut along it, `clav` of the run from the lower border to the top, rising `clavRise` per unit out), so the
    // line its edge draws there is the clavicle's (a level top edge read as a box's)
    const zCl = zUp - Pf.clav * (zUp - zLo), xIn = (z) => (z > zCl ? x0 + (z - zCl) / Pf.clavRise : x0);
    const pecSpan = (z) => [xIn(z), z < zAx ? x0 + (x1 - x0) * dmath.pow(Math.min(1, (z - zLo) / (zAx - zLo)), 0.35) : x1 - 0.08 * a * (z - zAx) / (zUp - zAx)];
    const pecBind = { bone: 'torso', blend: Object.fromEntries(pecZ.flatMap((z, i) => (z >= zAx ? ['sideR', 'backR'].map((sl) => [`st${i}.${sl}`, { torso: 0.75, upperArmR: 0.25 }]) : []))) };
    // the dome: up the muscle it rises off the lower border and falls to the top; across it, fullest a third out from the
    // sternum, still thick at the sternum (the pair meets there) and thin at the armpit
    // (`rise`, a chest's own: the dome rising off the lower border over that share of the run instead of standing its
    // full height there, so the muscle grows out of the chest rather than lying on it as a panel; absent, as it was)
    const riseOf = (t) => { if (!Pf.rise) return 1; const q = Math.min(1, Math.max(0, t / Pf.rise)); return q * q * (3 - 2 * q); };
    const pecT = (z) => { const t = (z - zLo) / (zUp - zLo); return Tm * (Pf.top + (1 - Pf.top) * dmath.pow(1 - t, 1.6)) * riseOf(t); };
    const pecBump = (s) => (0.55 + 0.45 * dmath.sin(Math.PI * Math.min(1, s / 0.66) / 2)) * (s > 0.66 ? 1 - 0.75 * ((s - 0.66) / 0.34) ** 2 : 1);
    // its top medial corner thins to nothing over the sternal notch (NECK_ROOT): the pair melts into the notch instead of
    // standing proud over the hollow (at full thickness there, their corners inked a V)
    const zTh = zUp - 0.4 * (zUp - zLo), pecIn = (z, sv) => 1 - Math.min(1, Math.max(0, (z - zTh) / (zUp - zTh))) * (1 - Math.min(1, sv / 0.45));
    // (a chest's `pec: false`: no pectoral layer, the chest the torso's own smooth front)
    const parts = chest?.pec === false ? [] : [layer('pectoralR', pecZ, pecSpan, (z, sv) => [0, pecT(z) * pecBump(sv) * pecIn(z, sv)], pecBind)];
    // the navel, on the midline `at` up the lumbar run: only on a bare belly (`bare`, the swimsuit's), never on a shirt
    if (bare) { const N = CHEST_FORM.navel, zv = zp + N.at * L, w = g(N.w), hh = g(N.h);
      const zs = [-0.85, -0.4, 0.15, 0.6, 0.9].map((k) => r6(zv + k * hh)), span = (z) => { const u = (z - zv) / hh, x = w * Math.sqrt(Math.max(0.05, 1 - u * u)); return [-x, x]; };
      parts.push(layer('navel', zs, span, (z, sv) => [0, (z > zv ? g(N.hood) * (z - zv) / hh + 0.0004 : 0.0004) * dmath.sin(Math.PI * sv)], structured ? 'lumbar' : 'torso', { group: 'Navel' })); }
    if (rb > 0) {
      // the breast samples its FIELD (breast-field.js) over the chest: the apex the field's `cleft` off the midline and
      // `z` off the chest ring, every level's span the footprint's cut at the midline (the pair meets there in the cleft's
      // valley, each a little past it), its outside the field's height, turned out by `splay` (dx per unit of height)
      // each runs CLEFT_PAST (bust radii) past the midline, under its partner (higher there): the pair meets where the
      // two surfaces cross, the valley, and no two walls lie on the midline (cut there, their coincident faces and inked
      // hulls flecked the cleft's top in the World)
      // (a chest's own `bust`: its FIELD's words over the field's, `field: { proj, reach: { … }, … }`; and `within`, the
      // breast held inside that share of the torso's half-width at every level, never past the trunk's side)
      const CB = chest?.bust ?? {}, F = CB.field ? { ...BREAST_FIELD, ...CB.field, reach: { ...BREAST_FIELD.reach, ...(CB.field.reach ?? {}) } } : BREAST_FIELD;
      const B = CHEST_FORM.bust, cx = -F.cleft * rb, za = C.z + g(B.z), CLEFT_PAST = 0.25;
      const sideOf = (z) => { let i = fronts.findIndex((f) => f.z > z); if (i <= 0) i = i < 0 ? fronts.length - 1 : 1; const A0 = fronts[i - 1], B0 = fronts[i], t = Math.min(1, Math.max(0, (z - A0.z) / (B0.z - A0.z))); return A0.arc.at(-1)[0] + t * (B0.arc.at(-1)[0] - A0.arc.at(-1)[0]); };
      // sixteen levels, closer toward the fold (its wall) and the apex (its rounding)
      const V = [-0.985, -0.95, -0.9, -0.82, -0.7, -0.55, -0.38, -0.2, -0.06, 0.08, 0.24, 0.42, 0.6, 0.76, 0.88, 0.96].map((k) => k * (k < 0 ? F.reach.down : F.reach.up));
      const vOf = (z) => (z - za) / rb;
      const bSpan = (z) => { const sp = breastSpan(vOf(z), F) ?? [-0.05, 0.05], xi = cx + Math.max(sp[0], F.cleft - CLEFT_PAST) * rb, xo = cx + Math.max(sp[1], F.cleft + 0.1) * rb; return [xi, CB.within ? Math.max(xi + 0.004, Math.min(xo, CB.within * sideOf(z))) : xo]; };
      // on a bare figure (the swimsuit's) the cup's top edge is a ring of the breast itself (CHEST_FORM.bust.edge): the
      // station `at` bent into a SWEETHEART line, high over the apex and dipping `dip` (bust radii) toward both ends, the
      // stations under it bent less (`fade` of them) so no two cross; the surface is the field's wherever its points
      // fall. Painted by faces, a curved edge on level rings stair-stepped (the critic asked for the cup to follow its
      // breast and dip into the cleft)
      const E = bare ? B.edge : null;
      const bent = (i, z0) => { const w = E ? Math.max(0, 1 - (E.at - i) / E.fade) * (i <= E.at ? 1 : 0) : 0; if (!w) return r6(z0);
        const [xi, xo] = bSpan(z0 - w * E.dip * rb), sA = (cx - xi) / (xo - xi);   // the apex's column across the station's span
        const f = (sv) => r6(z0 - w * E.dip * rb * Math.min(1, ((sv - sA) / (sv < sA ? sA : 1 - sA)) ** 2)); f.low = z0 - w * E.dip * rb; return f; };
      const bz = V.map((v, i) => bent(i, za + v * rb));
      const bLift = (z, _sv, x) => { const hgt = rb * breastHeight((x - cx) / rb, vOf(z), F); return [B.splay * hgt, hgt]; };
      const own = (i) => ({ ...Object.fromEntries(['sideL', 'b4R', 'b3R', 'b2R', 'b1R', 'back', 'b1L', 'b2L', 'b3L', 'b4L'].map((sl) => [`st${i}.${sl}`, { torso: 1 }])), [`st${i}.a4L`]: { torso: 0.4, bustR: 0.6 }, [`st${i}.sideR`]: { torso: 0.4, bustR: 0.6 } });
      const bustBind = { bone: 'bustR', blend: { back: { torso: 1 }, tip: { torso: 1 }, ...Object.assign({}, ...bz.map((_, i) => own(i))) } };
      parts.push(layer('bustR', bz, bSpan, bLift, bustBind, undefined, 'ring20'));
      const root = [cx, surf(cx, za), za];
      bustJoints.bustRoot$S = { at: R(root), rides: 'torso' }; bustJoints.bustTip$S = { at: R(add(root, [B.splay * F.proj * rb, F.proj * rb, 0])), rides: 'torso' };
    }
    return parts;
  }
  // ── the structured core's PELVIS (HERO_CORES): a midline trunk on the vajra basket (vajra-body.js pelvisLines) from the
  // crotch up into the torso's hem with the seat as its back, and the thigh re-rooted at the hip socket under it with
  // the trochanter as the hip's outer edge. Heights are the vajra landmarks as shares of the lumbar run L (STAND: the
  // iliac rim 0.105 over the hip joints, the trochanter 0.04 under them, of a 0.155 run). The hip keeps the cast's width
  // but peaks at the trochanter, not the joint, and narrows steadily to the knee; the front below the waist recedes to
  // the pubis (no pouch: the female's more than the male's); the back gains the sacrum and the seat. ──
  const pelvisParts = [];
  if (structured) {
    const pelvis = PELVIS_FORM[femaleMass ? 'female' : 'male'];
    // Keep the crest between the hip and hem even on a very short lumbar run.
    const P = compact ? { ...pelvis, glute: .014, sacrum: .005 } : pelvis;
    // the crest ring sits under the hem: the vajra rim (0.68 L) can land above the hero's hem (0.63 L), and a ring above
    // the waist ring would fold the trunk and shelve the hip out over the hem
    const zr = Math.min(zp + 0.68 * L, zWaist) - (compact ? Math.min(.035, L * .32) : .035), zt = zp - 0.26 * L, zc = zp - P.crotch * L;
    // WIDTHS AS DRAWN: a ring reaches its radius at the side only when its family has a side slot (ring8); ring6 reaches
    // sin 60° of it, ring10 sin 72° (sideOf). The pelvis and thigh take the trunk's family (dT), the old limbs the limbs'
    // (dL), so every width below is what is drawn and each ring's radius is solved back from it: the outline is one curve
    // in every register, not only in the round one
    const sideOf = (fam) => { const S = typeof fam === 'string' ? SLOT_FAMILIES[fam] : fam; return Array.isArray(S) ? Math.max(...S.map((_, k) => Math.abs(dmath.sin(2 * Math.PI * k / S.length)))) : 1; };
    const dT = sideOf(reg.slots), dL = sideOf(reg.limbSlots);
    const waist = g(b.waist), waistD = dT * waist, F0 = r6(0.01 + g(0.098 * D)), B0 = r6(0.01 - g(0.098 * D));   // the torso hem's own width (drawn), front and back
    // the cast's hip width as today's thigh DRAWS it, now at the trochanter
    const Wt = hipCenter * hip[0] + dL * hipRadius;
    const ring = (z, half, F, B) => ({ z: r6(z), r: [r6(half / dT), r6((F - B) / 2)], yc: r6((F + B) / 2) });
    const flareAt = (k) => waistD + k * (Wt - waistD);
    // the seat is the basin's own back (no separate lobes: every closed part carries its own ink outline, and two lobes
    // read as a pouch stuck on); the front recedes to the pubis
    pelvisParts.push({ name: 'pelvis', kind: 'trunk', stations: [
      ring(zc, P.crotchHalf * hip[0], F0 - P.front[3], B0 + 0.025),
      ring(zt, P.inner * Wt, F0 - P.front[2], B0 - 0.55 * P.glute),
      ring(zp, flareAt(P.flare[2]), F0 - P.front[1], B0 - P.glute),
      // the flare spreads from the hem to the joints over three rings (a short steep flare lights as a band of its own)
      ring((zp + zr) / 2, flareAt(P.flare[1]), F0 - (P.front[0] + P.front[1]) / 2, B0 - P.sacrum - 0.45 * P.glute),
      ring(zr, flareAt(P.flare[0]), F0 - P.front[0], B0 - P.sacrum),
      ring(zWaist - 0.004, waistD, F0, B0),
      // Tuck the overlap inside the short shirt before it reaches the navel.
      compact ? ring(zWaist + .012, .86 * waistD, F0 - .018, B0 + .012)
        : ring(zWaist + 0.02, 0.96 * waistD, F0 - 0.004, B0 + 0.004),
    ], caps: { back: R([0, r6(F0 - P.front[3] - 0.03), zc - 0.014]), tip: R([0, 0.01, zWaist + 0.045]) }, group: 'Bottom', mirror: 'plane',
      bind: { bone: 'pelvis', blend: { back: { pelvis: 1 }, st4: { pelvis: 0.75, lumbar: 0.25 }, st5: { ...CORE_HEM }, st6: { ...CORE_HEM }, tip: { ...CORE_HEM } } } });
    // the dense ring (DENSE_TRUNK, a ring12 side reaches the full radius as ring8's does: the widths hold) and the seat
    if (dense) { const pv = pelvisParts[0]; Object.assign(pv, { slots: trunkFam, slotT: denseT }); pv.stations.forEach((x, i) => { x.id = `st${i}`; addPush(x, PELVIS_SCULPT[femaleMass ? 'female' : 'male'][x.id] && Object.fromEntries(Object.entries(PELVIS_SCULPT[femaleMass ? 'female' : 'male'][x.id]).map(([k, d]) => [k, g(d)]))); }); }
    // the thigh from the socket. Its upper rings stay INSIDE the basin's front and seat, so it comes out of the pelvis
    // along the groin's diagonal (high at the hip, low at the crotch) instead of a level seam; at the trochanter it carries
    // the hip's full width with its inner edge at the midline (the thighs meet under the crotch); below, the outer edge
    // tapers to the knee and the front comes forward to it. Rings by their front, back, outer and inner edges.
    // the outline runs to the knee of the UNTUNED calf (so `calf` thickens the knee ring alone), and `thigh` scales the
    // thigh's own rings about their centres (a thickness is radial)
    const calf0 = b.calf / TN.calf, kT = TN.thigh;
    const inner0 = 0.003, kneeOut = knee[0] + dL * calf0, kneeIn = knee[0] - calf0 + 0.004;
    const kneeF = knee[1] + calf0, kneeB = knee[1] - calf0;
    const edge = (o, i, F, B, z, k = 1) => ({ at: R([r6((o + i) / 2), r6((F + B) / 2), r6(z)]), r: [r6(k * (o - i) / (2 * dT)), r6(k * (F - B) / 2)] });
    const lerp = (a, c, t) => a + (c - a) * t, zAt = (t) => zt - t * (zt - knee[2]);
    // the socket ring meets the basin's own edge at the hip joints, so the outline runs on from the pelvis into the
    // trochanter without a dip between them
    const atJoint = flareAt(P.flare[2]);
    // the thigh's back stays at a seat 3 cm deep (SEAT_THIGH): a deeper seat (the female's) stands out behind it, so the
    // thigh comes out under the seat instead of poking through its lower edge
    const gT = Math.min(P.glute, SEAT_THIGH), fT = F0 - P.front[2] - 0.004, bT = B0 - 0.55 * gT + 0.008;
    // the thigh's muscles (LEG_FORM): the quadriceps' front over the two middle rings, the hamstrings' back on the upper
    // one, and a ring above the knee, its inner edge out (vastus medialis) and its front drawn in to the kneecap
    const LQ = LF.quad * thighBase * softL, LH = LF.ham * thighBase * softL;
    const kneeRing = { at: R([knee[0], knee[1], knee[2] - 0.018]), r: [r6(dL * (b.calf - 0.003) / dT), r6(b.calf - 0.001)] };
    const midRing = edge(lerp(Wt, kneeOut, 0.62), lerp(inner0, kneeIn, 0.38), lerp(fT + 0.012, kneeF, 0.5) + LQ, lerp(bT, kneeB, 0.62), zAt(0.62), kT);
    const aboveKnee = () => { const t = LF.knee.u - 3, vi = LF.knee.inner * thighBase * softL, vf = LF.knee.front * thighBase * softL, mixA = (k) => midRing.at[k] + (kneeRing.at[k] - midRing.at[k]) * t;
      const r = [0, 1].map((k) => midRing.r[k] + (kneeRing.r[k] - midRing.r[k]) * t);
      return { at: R([mixA(0) - vi / 2, mixA(1) - vf / 2, mixA(2)]), r: [r6(r[0] + vi / (2 * dT)), r6(r[1] - vf / 2)], u: LF.knee.u }; };
    thigh.stations = [
      // the socket ring stands straight over the trochanter ring (the same centre), so the first span is vertical and its
      // rings do not tilt: a tilted ring's side point drops, and on a short body (a chibi) the hip dipped under the joint
      edge(atJoint, Wt + inner0 - atJoint, F0 - P.front[1] - 0.01, B0 - gT + 0.015, zp + 0.015),
      edge(Wt, inner0, fT, bT, zt),
      edge(lerp(Wt, kneeOut, 0.3), lerp(inner0, kneeIn, 0.09), fT + 0.012 + LQ, lerp(bT, kneeB, 0.3) - LH, zAt(0.3), kT),
      midRing, aboveKnee(),
      // the knee ring draws the shin's own width (the shin is a limb ring: dL of its radius at the side)
      kneeRing,
    ];
    thigh.slots = reg.slots;
    thigh.caps = { back: R([r6((Wt + inner0) / 2), hip[1] * 0.4, zp + 0.04]), tip: R([knee[0], knee[1], knee[2] - 0.025]) };
    thigh.bind = { bone: 'thighR', blend: { back: { pelvis: 1 }, st0: { pelvis: 1 }, st1: { pelvis: 0.5, thighR: 0.5 }, st2: { pelvis: 0.1, thighR: 0.9 }, st4: { thighR: 0.5, shankR: 0.5 }, tip: { shankR: 1 } } };
  }
  // the BARE structured hero's feet (hero-foot.js); footwear replaces the foot, so a shod hero keeps the shoe
  // (`feet: 'bare'`: the bare foot under a clothed figure too, for a footwear library card to be worn over: footwear/
  // adapters/authored.js)
  const foot = structured && (bare || feet === 'bare') ? heroFoot({ ankle: J.ankle, toeBase: J.toeBase, X, girth: g0, female: femaleMass }) : null;
  // (hero laws 21: the anime frame, ANIME_FRAME: the wrist deeper through the hand, the shoe's heel a heel)
  const AFR = isAnimeFrame({ laws, proportions, core }) && !CF ? ANIME_FRAME : null;
  const hand = structured ? heroHand({ wrist: J.wrist, elbow: J.elbow, len: 0.09 * X * handSize, X: X * handSize, girth: g0 * handPuff, wide: (preset?.handWidth ?? 1) * (CF?.wide ?? 1), female: femaleMass, ...(preset?.glove ? { group: 'Glove' } : {}), ...(AFR ? { wristDepth: AFR.wrist } : {}), ...(preset?.wristLen > 0 ? { wristLen: preset.wristLen } : {}) }) : null;
  const limb = (name, from, to, rA, rB, over, group, prev, next, extra = {}) => ({ name, kind: 'segment', from, to, rA, rB, ...extra, over, group, mirror: 'name', bind: { bone: name, prev, next } });
  const segments = [torso, ...bust, ...pelvisParts, neck, ...(head ? [] : [blankHead]),
    // the structured core's DELTOID (NECK_ROOT.deltoid): the arm's top ring a little under the joint, its cap taller, so
    // the shoulder turns over the arm at a cone's slope the torso's shoulder ring covers the top of (the flat cap's rim
    // was a square corner, the shoulder line flat to the arm's edge, then straight down)
    // its belly: the mid ring a quarter down the arm at the arm's full radius, the top ring narrowed under it, so the
    // arm's top is a dome over the joint and the shoulder's widest point sits where the deltoid's does
    // the structured core's ARM (ARM_FORM): the triceps behind and the biceps in front under the deltoid, into an elbow
    // wider across than through (the cone ran straight from the deltoid to an elbow deeper than wide)
    limb('upperArmR', 'shoulder', 'elbow', structured ? g([b.arm * NECK_ROOT.deltoid.top, b.arm * 1.08 * NECK_ROOT.deltoid.top]) : g([b.arm, b.arm * 1.08]), structured ? g(AF.elbow.map((x) => b.arm * x)) : g([b.arm * 0.74, b.arm * 0.82]), structured ? [NECK_ROOT.deltoid.over, 0.36] : [0.03, 0.36], 'Top', structured ? 'clavicleR' : 'torso', 'foreArmR',
      structured ? { cap: [NECK_ROOT.deltoid.cap, 0.45], mid: NECK_ROOT.deltoid.mid, rMid: g([b.arm, b.arm * 1.08]), shape: ['triceps', 'biceps'].map((k) => ({ at: AF[k].at, r: g(AF[k].r.map((x) => b.arm * x)), yc: g(b.arm * AF[k].yc * soft), xc: g(b.arm * AF[k].xc * soft) })) } : {}),
    // the structured core's forearm ends on the hand's own section at the wrist (hero-hand.js: wide across, narrower
    // through, × extremities), so it tapers into the hand instead of stepping down onto it; it is fullest across below
    // the elbow (ARM_FORM) and slims over its last third from the tendon's ring, at u 1.5 (st1_st2_50, the cuff's)
    limb('foreArmR', 'elbow', 'wrist', structured ? g(AF.forearm.elbow.map((x) => b.forearm * x)) : g([b.forearm * 0.76, b.forearm * 0.86]), hand ? hand.wrist : g([0.029, 0.03]), [0.36, 0.2], 'Top', 'upperArmR', 'handR',
      { mid: 0.3, rMid: structured ? g(AF.forearm.belly.map((x) => b.forearm * x)) : g([b.forearm * 0.77, b.forearm * 0.82]), ...(structured ? { shape: [{ at: (0.3 + 1 + 0.2 * Math.max(...hand.wrist) / Math.sqrt(J.wrist.reduce((a, x, k) => a + (x - J.elbow[k]) ** 2, 0))) / 2, r: g(AF.forearm.tendon.map((x, i) => b.forearm * x * (AFR && i === 0 ? 1 + (AFR.wrist - 1) / 2 : 1))) }] } : {}) }),
    // the structured core's HAND (hero-hand.js): a palm and five digits on the same wrist and knuckles; the streamlined
    // core keeps the mitten
    ...(hand ? hand.segments : [limb('handR', 'wrist', 'knuckles', g([0.035 * X, 0.025 * X]), g([0.037 * X, 0.023 * X]), [0.25, 0.1], 'Skin', 'foreArmR', null, { e: Math.max(reg.e, 3) })]),
    thigh,
    // the structured core's calf (LEG_FORM): full at the back and lower on the inside, slimming above the ankle from the
    // ring at u 1.5 (st1_st2_50, a wrap's)
    limb('shankR', 'knee', 'ankle', [r6(b.calf - 0.004), r6(b.calf - 0.002)], r6(b.calf - 0.028), [0.32, 0.28], 'Bottom', 'thighR', 'footR', { mid: 0.36, rMid: [r6(b.calf), r6(b.calf + 0.002)],
      ...(structured ? { shape: [{ at: LF.calf.at, r: LF.calf.r.map((x) => r6(b.calf * x)), yc: r6(b.calf * LF.calf.yc * softL), xc: r6(b.calf * LF.calf.xc * softL) },
        { at: (0.36 + 1 + 0.28 * (b.calf - 0.028) / Math.sqrt(J.ankle.reduce((a, x, k) => a + (x - J.knee[k]) ** 2, 0))) / 2, r: LF.slim.map((x) => r6(b.calf * x)) }] } : {}) }),
    // the shoe (footwear replaces the foot: hero-foot.js is the bare structured hero's)
    // (hero laws 21, the anime frame: its section rounder and its heel a heel, ANIME_FRAME.shoe)
    ...(foot ? foot.segments : (AFR || compact) ? (() => {
      const H = ANIME_FRAME.shoe, rF = [r6(0.046 * XW), 0.038];
      return [limb('footR', 'ankle', 'toeBase', H.back.map((x, i) => r6(rF[i] * x)), [r6(0.056 * XW), 0.028 + toeRise], [1.1, 0.2], 'Shoes', 'shankR', 'toesR', { slots: H.slots, e: H.e, cap: [H.cap, 0.45], shape: [{ at: H.at, r: H.r.map((x, i) => r6(rF[i] * x)), yc: H.low }] }),
        limb('toesR', 'toeBase', 'toeTip', [r6(0.056 * XW), 0.028 + toeRise], [r6(0.05 * XW), 0.02 + toeRise], [0.2, 0.35], 'Shoes', 'footR', null, { slots: H.slots, e: H.e })];
    })() : [limb('footR', 'ankle', 'toeBase', [r6(0.046 * XW), 0.038], [r6(0.056 * XW), 0.028], [1.1, 0.2], 'Shoes', 'shankR', 'toesR', { e: Math.max(reg.e, 3) }),   // the width scales; the height keeps the sole
      limb('toesR', 'toeBase', 'toeTip', [r6(0.056 * XW), 0.028], [r6(0.05 * XW), 0.02], [0.2, 0.35], 'Shoes', 'footR', null, { e: Math.max(reg.e, 3) })]),
  ];
  // laws 12: the chibi's limbs CYLINDERS (CHIBI_FORM): each ring of the arm, the forearm and the shank drawn toward the
  // limb's mean radius; the arm's dome over the joint and the forearm's end on the hand's wrist stay as they meet those
  if (CF) {
    const pair = (r) => (Array.isArray(r) ? r : [r, r]);
    const ends = { upperArmR: ['rMid', 'rB'], foreArmR: ['rA', 'rMid'], shankR: ['rA', 'rMid', 'rB'] };
    for (const [name, keys] of Object.entries(ends)) {
      const x = segments.find((sg) => sg.name === name); if (!x) continue;
      const rings = [...keys.map((k) => pair(x[k])), ...(x.shape ?? []).map((sh) => pair(sh.r))];
      const mean = [0, 1].map((k) => rings.reduce((t, r) => t + r[k], 0) / rings.length), to = (r) => pair(r).map((v, k) => r6(v + CF.cylinder * (mean[k] - v)));
      for (const k of keys) x[k] = to(x[k]);
      if (x.shape) x.shape = x.shape.map((sh) => ({ ...sh, r: to(sh.r) }));
    }
  }
  // the structured core's FOLDS (station-loft-rig.js): the rings at the knee and the elbow ride a helper bone turned half
  // the bend and pushed out to its outside (the kneecap, the point of the elbow), not a blend of the limb's two bones
  // (which draws a bent hinge's ring inside the joint: the paper fold)
  if (structured) {
    const fold = (name, ends) => { const seg = segments.find((x) => x.name === name); const sb = segmentBind(seg.bind.prev, seg.bind.bone, seg.bind.next); for (const st of ends) sb.blend[st] = { [`${name.startsWith('upperArm') || name.startsWith('foreArm') ? 'elbow' : 'knee'}FoldR`]: 1 }; seg.bind = sb; };
    // (the end rings only: each tube's pinched cap stays inside the other limb, on that limb's bone, as before)
    fold('upperArmR', ['st2']); fold('foreArmR', ['st0']); fold('shankR', ['st0']);
    // the hip ring half the pelvis's, half the hip fold's (a quarter of the thigh's turn), the thigh rigid below it: the
    // basin and the thigh met in one blend (the top of a turned-out thigh read as a tube's end stuck in the pelvis)
    Object.assign(thigh.bind.blend, { st1: { pelvis: 0.5, hipFoldR: 0.5 }, st2: { thighR: 1 }, st4: { kneeFoldR: 1 } });
    // HARD limbs: each bone rigid, its joint's blend only within about a limb's radius of the joint ring
    // (station-loft-body.js extendBinds `zone`): the bones stay straight, the bend is the hinge's
    thigh.bind.zone = r6(1.3 * b.calf);
    for (const x of segments) if (/^(shank|upperArm|foreArm)R$/.test(x.name)) x.bind.zone = r6(1.3 * (x.name === 'shankR' ? b.calf : g(x.name === 'foreArmR' ? b.forearm : b.arm)));   // each its own limb's radius
  }

  // ── dials: silhouette-scale moves only; posing is the rig's ──
  const all = (w) => ({ st0: w, st1: w, st2: w, st3: w, st4: w, back: w, tip: w });
  const armParts = ['upperArm$S', 'foreArm$S', 'hand$S', ...(hand ? ['thumb$S', 'index$S', 'middle$S', 'ring$S', 'little$S'] : [])], legParts = ['thigh$S', 'shank$S', ...(foot ? foot.parts : ['foot$S', 'toes$S']), ...(structured ? ['pelvis'] : [])], trunkParts = ['torso', ...(structured && bust.some((x) => x.name === 'pectoralR') ? ['pectoral$S'] : []), ...(structured && bare ? ['navel'] : []), ...(rb > 0 ? ['bust$S'] : [])];
  const jawed = !!head?.joints?.jawHinge;
  const HEAD_SHIFT = [0, 0, r6(hb + rise)];
  const shifted = (p) => R(add(p, HEAD_SHIFT));
  // a worn head's hair record and measures ride the include (extra include keys are tolerated), so the readout can answer
  const include = head ? [{ name: 'head', parts: head.parts, dials: head.dials, creases: head.creases, palette: head.palette, shift: HEAD_SHIFT, bind: head.bind, ...(head.hair && typeof head.hair === 'object' ? { hair: head.hair, hairMeasures: head.hairMeasures ?? null } : {}), ...(head.measures ? { faceMeasures: head.measures } : {}), ...(head.hairCoverage ? { hairCoverage: head.hairCoverage } : {}) }] : [];
  const dials = {
    ...(head ? { head: { op: 'include', name: 'head' } } : {}),
    bulk: { min: 0.8, max: 1.4, rest: 1, doc: 'x scale of the torso and arms about the mirror plane (broader chest and shoulders)', op: 'scale', axis: 'x', pivot: 0, parts: [...trunkParts, ...armParts], blend: { ...all(1), ...(structured ? Object.fromEntries([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((i) => [`st${i}`, 1])) : {}) } },   // the chest layers' sections run to st15
    stance: { min: 0.8, max: 1.35, rest: 1, doc: 'x scale of the legs about the mirror plane (wider hips and stance, thicker legs)', op: 'scale', axis: 'x', pivot: 0, parts: legParts, blend: all(1) },
    lean: { min: -10, max: 25, rest: 0, doc: 'degrees the torso, arms, neck and head hinge forward about the waist; the legs stay planted', op: 'hinge', parts: [...trunkParts, 'neck', ...(head ? (jawed ? ['cranium', 'jaw'] : Object.keys(head.bind)) : ['head']), ...armParts], pivot: 'torso/back', axis: 'x', sign: -1 },
  };

  // a shaping ring (fractional u) takes its skin and every dial's blend from its addressed neighbours by u, the rule the
  // body refine pass uses for the rings it inserts (station-loft-body.js extendBinds, extendBlends)
  // (a loft's shaping station is named by its u: loftPart)
  for (const P of segments.filter((p) => (p.kind === 'trunk' || p.kind === 'loft') && p.stations.some((st) => st.u !== undefined && !Number.isInteger(st.u)))) {
    const at = (blend, i, own) => blend[`st${i}`] ?? own;
    const lerpW = (lo, hi, t) => { const w = {}; for (const k of [...new Set([...Object.keys(lo), ...Object.keys(hi)])].sort()) { const v = r6((lo[k] ?? 0) * (1 - t) + (hi[k] ?? 0) * t); if (v > 0) w[k] = v; } return w; };
    // (a HARD limb's, `bind.zone`: the joint's share only within the zone of the joint's ring, as extendBinds)
    const ints = P.stations.filter((st) => st.u === undefined || Number.isInteger(st.u));
    const zoned = (i, t, st) => {
      const z = P.bind?.zone, own = { [P.bind?.bone]: 1 }, lo = at(P.bind?.blend || {}, i, own), hi = at(P.bind?.blend || {}, i + 1, own);
      const rigid = (w) => Object.keys(w).length === 1 && w[P.bind.bone] === 1; if (!(z > 0) || rigid(lo) === rigid(hi) || !st.at) return t;
      const j = ints[rigid(lo) ? i + 1 : i]?.at; if (!j) return t;
      const x = Math.max(0, Math.min(1, 1 - Math.hypot(st.at[0] - j[0], st.at[1] - j[1], st.at[2] - j[2]) / z)), sm = x * x * (3 - 2 * x);
      return rigid(lo) ? sm : 1 - sm;
    };
    for (const st of P.stations) {
      if (st.u === undefined || Number.isInteger(st.u)) continue;
      const i = Math.floor(st.u), t = st.u - i, id = st.id ?? shapeId(st.u);
      if (P.bind && typeof P.bind === 'object' && P.bind.blend && P.bind.blend[id] === undefined) {
        const w = lerpW(at(P.bind.blend, i, { [P.bind.bone]: 1 }), at(P.bind.blend, i + 1, { [P.bind.bone]: 1 }), zoned(i, t, st));
        if (P.bind.zone > 0) settle(w);
        if (!(Object.keys(w).length === 1 && w[P.bind.bone] === 1)) P.bind.blend[id] = w;
      }
      for (const d of Object.values(dials)) if (d.blend && d.parts?.some((n) => n.replace('$S', 'R') === P.name) && d.blend[id] === undefined) d.blend[id] = r6((d.blend[`st${i}`] ?? 0) * (1 - t) + (d.blend[`st${i + 1}`] ?? 0) * t);
    }
  }

  // a segment's shaping rings (segmentShape: the arm's muscles) take every dial's blend from the two rings they lie
  // between (their skin is the segment's own bone, as the band they split was), so a dial moves them with the limb
  for (const P of segments.filter((p) => p.kind === 'segment' && p.shape)) for (const sh of segmentShape(J[P.from], J[P.to], P.rA, P.rB, P)) {
    for (const d of Object.values(dials)) if (d.blend && d.parts?.some((n) => n.replace('$S', 'R') === P.name) && d.blend[sh.id] === undefined) d.blend[sh.id] = r6((d.blend[`st${sh.i}`] ?? 0) * (1 - sh.f) + (d.blend[`st${sh.i + 1}`] ?? 0) * sh.f);
  }

  // ── the rig: the vajra core IS the joint table; hands and feet ride or plant ──
  const rig = {
    joints: { pelvisHub: { at: J.pelvisHub }, ...(structured ? { pelvisTilt: { at: [J.pelvisHub[0], r6(J.pelvisHub[1] + 0.1), J.pelvisHub[2]] } } : {}),
      // the structured core's SHOULDER GIRDLE: a collarbone each side from its inner end on the shoulder line (figure-vajra.js) to
      // the shoulder, lifting with a raised arm; `girdle$S` where the shoulder sits before it lifts (the chest's line)
      ...(structured ? { girdle$S: { at: J.shoulder }, clavicle$S: { at: [r6((1 - 2 * CLAVICLE_IN) * J.shoulder[0]), J.shoulder[1], J.shoulder[2]] } } : {}),
      navel: { at: J.navel }, neckHub: { at: J.neckHub }, headBase: { at: J.headBase }, headTop: { at: J.headTop },
      hip$S: { at: J.hip }, knee$S: { at: J.knee }, ankle$S: { at: J.ankle }, toeBase$S: { at: J.toeBase }, toeTip$S: { at: J.toeTip },
      shoulder$S: { at: J.shoulder }, elbow$S: { at: J.elbow }, wrist$S: { at: J.wrist }, knuckles$S: { at: J.knuckles, rides: 'foreArm$S' },
      ...(jawed ? { jawHinge: { at: shifted(head.joints.jawHinge), rides: 'head' }, jawTip: { at: shifted(head.joints.jawTip), rides: 'head' } } : {}), ...bustJoints, ...(hand ? hand.joints : {}) },
    bones: [
      ...(structured
        // the basin turns with the hip line and TIPS with the hip hinge (its `pelvisTilt` forward of the hub, carried by
        // the vajra with the pelvis, never by the spine); the lumbar is the old pelvis frame, the pelvis hub to the navel,
        // so a spine curl bends it over a still basin and a hinge carries basin and trunk over the thighs together
        ? [{ id: 'pelvis', head: 'pelvisHub', tail: 'navel', align: ['hipR', 'hipL'], aux: ['pelvisHub', 'pelvisTilt'] }, { id: 'lumbar', head: 'pelvisHub', tail: 'navel', aux: ['hipL', 'hipR'] }]
        : [{ id: 'pelvis', head: 'pelvisHub', tail: 'navel', aux: ['hipL', 'hipR'] }]),
      { id: 'torso', head: 'navel', tail: 'neckHub', aux: structured ? ['girdleL', 'girdleR'] : ['shoulderL', 'shoulderR'] },
      // the jaw's frame takes the head's axis as its second direction, so it is the head's exactly (plus the hinge): read
      // from its two joints alone, a turn of the head about its own axis reached it otherwise and opened the jaw seam
      { id: 'neck', head: 'neckHub', tail: 'headBase' }, { id: 'head', head: 'headBase', tail: 'headTop' }, ...(jawed ? [{ id: 'jaw', head: 'jawHinge', tail: 'jawTip', aux: ['headBase', 'headTop'] }] : []),
      { perSide: [
        ...(structured ? [{ id: 'clavicle$S', head: 'clavicle$S', tail: 'shoulder$S' }] : []),
        { id: 'upperArm$S', head: 'shoulder$S', tail: 'elbow$S' }, { id: 'foreArm$S', head: 'elbow$S', tail: 'wrist$S' }, { id: 'hand$S', head: 'wrist$S', tail: 'knuckles$S', ...(hand ? { aux: ['littleMcp$S', 'indexMcp$S'] } : {}) }, ...(hand ? hand.bones : []),
        ...(bustJoints.bustRoot$S ? [{ id: 'bust$S', head: 'bustRoot$S', tail: 'bustTip$S' }] : []),
        { id: 'thigh$S', head: 'hip$S', tail: 'knee$S' }, { id: 'shank$S', head: 'knee$S', tail: 'ankle$S' },
        ...(structured ? ['hip', 'knee', 'elbow'].map((h) => ({ id: `${h}Fold$S`, head: `${h}Fold$S`, tail: `${h}FoldTip$S`, aux: [`${h}Fold$S`, `${h}FoldAim$S`] })) : []), { id: 'foot$S', head: 'ankle$S', tail: 'toeBase$S' }, { id: 'toes$S', head: 'toeBase$S', tail: 'toeTip$S' },
      ] },
    ],
    ...(jawed ? { chains: { jaw: { axis: 'x', sign: -1, links: [{ pivot: 'jawHinge', joints: ['jawTip'] }] } } } : {}),
    legs: Object.fromEntries(['R', 'L'].map((S) => [S, { hip: `hip${S}`, knee: `knee${S}`, hock: `ankle${S}`, toeBase: `toeBase${S}`, toeTip: `toeTip${S}`, pole: [0, 1, 0] }])),
    // the knee's outside is its front, the elbow's its back; each pushed by the limb's radius there
    ...(structured ? { folds: {
      // the hip: a ball joint, the thigh's rest line carried by the pelvis into it (the socket's axis)
      hipFold$S: { joint: 'hip$S', inAxis: [0, 1, 2].map((k) => r6(J.knee[k] - J.hip[k])), to: 'knee$S', front: [0, 1, 0], push: r6(0.5 * b.thigh), bones: ['pelvis', 'thigh$S'], head: 'hipFold$S', tail: 'hipFoldTip$S', aim: 'hipFoldAim$S' },
      kneeFold$S: { joint: 'knee$S', from: 'hip$S', to: 'ankle$S', front: [0, 1, 0], push: r6(b.calf), bones: ['thigh$S', 'shank$S'], head: 'kneeFold$S', tail: 'kneeFoldTip$S', aim: 'kneeFoldAim$S' },
      elbowFold$S: { joint: 'elbow$S', from: 'shoulder$S', to: 'wrist$S', front: [0, -1, 0], push: r6(g(b.arm * AF.elbow[1])), bones: ['upperArm$S', 'foreArm$S'], head: 'elbowFold$S', tail: 'elbowFoldTip$S', aim: 'elbowFoldAim$S' },
    } } : {}),
    reach: 'reject',
    ...(hand ? { hands: hand.hands } : {}),
    // laws 15: THE CERVICAL CHAIN (figure-vajra.js CERVICAL_CAP): the head and the neck posed as the cervical spine
    ...(laws >= 15 ? { cervical: true } : {}),
  };

  // ── clips: pose words for the core; a walk in place (one foot planted, the other swings) ──
  const READY = { elbowL: 'slight', elbowR: 'slight' };
  const swingR = { support: 'L', legR: { x: 0.08, y: 0.45, z: -0.89 }, kneeR: 'slight', armL: { x: -0.2, y: 0.42, z: -0.88 }, armR: { x: 0.2, y: -0.4, z: -0.9 }, elbowL: 'half', elbowR: 'slight' };
  const swingL = { support: 'R', legL: { x: -0.08, y: 0.45, z: -0.89 }, kneeL: 'slight', armR: { x: 0.2, y: 0.42, z: -0.88 }, armL: { x: -0.2, y: -0.4, z: -0.9 }, elbowR: 'half', elbowL: 'slight' };
  const clips = {
    idle: [READY, { ...READY, spine: { arch: 0.06 } }, READY, { ...READY, crouch: 0.03, ...(jawed ? { jaw: 4 } : {}) }],
    walk: [{ ...READY, ...swingR }, READY, { ...READY, ...swingL }, READY],
    // the wave: the upper arm out and forward at shoulder height, the forearm standing up (the elbow never over the head),
    // the hand waving by the elbow opening and closing (raw swivels, searched on the rig: elbow ≤ the shoulder line)
    // (laws 15: the head's word is the skull's axis, not a gaze: a small tilt toward the raised hand, the chin a touch up,
    // held while the hand waves; laws 1 to 14 aimed the skull's axis forward, a 45° nod at the atlas on one key)
    wave: laws >= 15
      ? [READY, ...[100, 78, 118].map((e) => ({ ...READY, shR: { yaw: -45, pitch: 90, roll: 90 }, elbowR: e, head: { ...WAVE_LOOK } }))]
      : [READY, { ...READY, shR: { yaw: -45, pitch: 90, roll: 90 }, elbowR: 100, head: { x: 0.1, y: 0.95, z: 0.3 } }, { ...READY, shR: { yaw: -45, pitch: 90, roll: 90 }, elbowR: 78 }, { ...READY, shR: { yaw: -45, pitch: 90, roll: 90 }, elbowR: 118 }],
  };
  if (hand) clips.wave = withWaveHand(clips.wave, WAVE_TWIST.form);

  return scalePlan({
    schema: PLAN_SCHEMA,
    frame: { up: '+z', front: '+y', note: `1 unit = 1 m; a human on the vajra rest skeleton (cast ${castLabel(cast)}${preset?.proportions && preset.proportions !== 'hero' ? `, ${preset.proportions} proportions` : ''}${S !== 1 ? `, ×${S}` : ''}${HS !== 1 ? `, head ×${HS}` : ''}${tuned(TN)}), soles on z = 0, facing +y` },
    symmetry: { plane: 'x=0', policy: 'midline parts: right half authored, left half mirrored by name; limbs: right limb authored, left limb mirrored in x with R ↔ L renamed on the part and the slot' },
    style: { slots: reg.slots, limbSlots: reg.limbSlots, e: reg.e, ...(CF ? { body: CF.body } : {}) },
    joints, segments, include, dials, palette: { ...(preset?.glove && structured ? { Glove: GLOVE_WHITE } : {}), ...(structured && bare && palette.Skin && !palette.Navel ? { ...palette, Navel: darken(palette.Skin, CHEST_FORM.navel.tone) } : palette) }, rig, clips,
  }, S);
}

/** A neck form's loft (see ANIME_NECK_FORMS): the axis from below the neck hub (hidden in the torso) to `top` above the
 * head's base joint (`hb`, lifted with a lifted head), leaning forward; each ring on it at its fraction, sized off the
 * cast's neck radius, the nape ring set back; the base cap under the axis, the top cap off the LAST ring's centre (so
 * a ring past the axis' top carries it, and the cap's fan keeps its winding). */
function neckLoft(N, { b, g, zs, hb, base = 0.15 }) {
  const k = N.girth ?? 1, lean = ((N.lean ?? 0) * Math.PI) / 180;
  // the rings stand along the run from 0.15 of the neck radius under the hub; a deeper `base` (the structured core's
  // neck root, NECK_ROOT) moves the base ring alone down to it, the column above unchanged
  const z0 = zs - 0.15 * b.neck, z1 = hb + (N.top ?? 0.2 * b.neck), y0 = N.yBase ?? 0, zb = zs - base * b.neck;
  const at = (t) => { const z = t === 0 ? zb : z0 + t * (z1 - z0); return [0, y0 + (z - z0) * dmath.tan(lean), z]; };
  const stations = N.rings.map(([t, w, d, dy]) => { const p = at(t); return { at: R(dy ? [0, p[1] + dy, p[2]] : p), r: g([b.neck * k * w, b.neck * k * d]) }; });
  const end = stations.at(-1).at, tip = N.tip ?? [0, 0.35 * b.neck];
  return { name: 'neck', kind: 'loft', stations, caps: { back: R([0, y0, zb - 0.3 * b.neck]), tip: R([0, end[1] + tip[0], end[2] + tip[1]]) }, slots: N.slots, ...(N.e ? { e: N.e } : {}), group: 'Skin', mirror: 'plane',
    bind: { bone: 'neck', blend: JSON.parse(JSON.stringify(N.blend)) } };
}

/** the frame note's tune clause: the keys that moved, as percentages (`from` first when a move named it) */
const tuned = (T) => { const d = TUNE.describe(T); return d ? `; ${d}` : ''; };

/** The uniform scale heroPlan puts over a finished figure (scalePlan's `s`): the given `scale`, else the cast's, times the
 * tune's stature. */
export const planScale = ({ cast, scale, tune, proportions = 'hero' }) => (scale ?? castOf(cast, proportions)?.scale ?? 1) * resolveTune(tune).stature;
/** One include part under scalePlan's scale: a layer-1 part's station points and caps, any other part's pin-local
 * offsets (a new object; the part is not touched). */
export function scaleIncludePart(part, s) {
  const v = (p) => R(mul(p, s));
  return part.stations
    ? { ...part, stations: part.stations.map((st) => ({ ...st, points: Object.fromEntries(Object.entries(st.points).map(([k, p]) => [k, v(p)])) })), caps: Object.fromEntries(Object.entries(part.caps).map(([k, p]) => [k, v(p)])) }
    : { ...part, offsets: Object.fromEntries(Object.entries(part.offsets).map(([k, p]) => [k, v(p)])) };
}
/** One uniform scale over a finished hero plan: every joint, ring, cap, include point and rig anchor, so the figure keeps
 * its proportions at another height (overshoots are fractions and dials are angles or ratios, so they stay). */
export function scalePlan(plan, s) {
  if (s === 1) return plan;
  const v = (p) => R(mul(p, s)), rad = (r) => (Array.isArray(r) ? r.map((x) => r6(x * s)) : r6(r * s));
  const joints = Object.fromEntries(Object.entries(plan.joints).map(([k, p]) => [k, v(p)]));
  const segments = plan.segments.map((seg) => {
    const out = { ...seg };
    if (seg.kind === 'trunk') out.stations = seg.stations.map((st) => ({ ...st, z: r6(st.z * s), r: rad(st.r), ...(st.yc != null ? { yc: r6(st.yc * s) } : {}), ...(st.push ? { push: Object.fromEntries(Object.entries(st.push).map(([k, d]) => [k, v(d)])) } : {}) }));
    if (seg.kind === 'loft') out.stations = seg.stations.map((st) => ({ ...st, at: v(st.at), r: rad(st.r) }));
    if (seg.kind === 'rings') out.stations = seg.stations.map((st) => ({ ...st, points: Object.fromEntries(Object.entries(st.points).map(([k, p]) => [k, v(p)])) }));
    if (seg.kind === 'segment') { out.rA = rad(seg.rA); out.rB = rad(seg.rB); if (seg.rMid != null) out.rMid = rad(seg.rMid); if (seg.shape) out.shape = seg.shape.map((sh) => ({ ...sh, r: rad(sh.r), ...(sh.yc != null ? { yc: r6(sh.yc * s) } : {}), ...(sh.xc != null ? { xc: r6(sh.xc * s) } : {}) })); }
    if (seg.kind === 'chain') out.r = rad(seg.r);
    if (seg.caps) out.caps = { back: v(seg.caps.back), tip: v(seg.caps.tip) };
    return out;
  });
  const include = (plan.include || []).map((inc) => ({ ...inc, shift: v(inc.shift), parts: Object.fromEntries(Object.entries(inc.parts).map(([name, part]) => [name, scaleIncludePart(part, s)])) }));
  const rigJoints = Object.fromEntries(Object.entries(plan.rig.joints).map(([k, j]) => [k, { ...j, at: v(j.at) }]));
  return { ...plan, joints, segments, include, rig: { ...plan.rig, joints: rigJoints } };
}

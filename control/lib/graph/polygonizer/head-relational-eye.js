/**
 * head-relational-eye — the relational head's EYE as an expressive rig: built the way an animator or a portrait painter
 * thinks of an eye, not as a blink.
 *
 *   the globe     a sclera sphere and a corneal bulge that turn with the GAZE (yaw, pitch); the iris and the pupil are
 *                 painted about the gaze axis (`paint`), the pupil's size a dial.
 *   the margins   each lid's edge is an artist's CURVE between the canthi: its height (the upper's openness, the
 *                 lower's raise), where its PEAK sits (medial … lateral) and its SHAPE (flat and tense … round …
 *                 peaked) — anger is a flat upper lid peaked laterally over a raised lower one, sadness an upper lid
 *                 peaked medially, surprise an upper lid lifted round above the iris. The margins ride the globe (and
 *                 the cornea's bulge, so a lid shows the gaze even shut), thickest at the lash line.
 *   lid follow    the upper lid follows the gaze's pitch (look down and it comes down), the lower a little.
 *   the folds     the upper lid drapes the globe from its margin to the crease (the LID SPACE, cut back out of the
 *                 skin), and the fold above rises to the brow's ARC, hung from a forehead BRIDGE by strings
 *                 (`browBridge`); the crease rises as the lid closes; a HOOD lowers the fold, from deep-set to monolid;
 *                 the crease's HEIGHT and SHAPE (parallel to the margin, or tapered into the inner corner), the
 *                 EPICANTHIC fold over the inner corner and the lid's FULLNESS shape the eye's cover;
 *                 the lower lid's pretarsal roll swells in a squint.
 *   the opening   the almond between the two curves, carved through the skin to the globe.
 *
 * Channels (`EYE_CHANNELS`, per eye; `EYE_EXPRESSIONS` are words over them) compose: a word, then channels over it,
 * then a gaze TARGET (`look`, aimed from each eye's own centre, so near targets converge), then a side's own; the head's ACTIONS (blink, a smile's squint, a brow's lift) add on top. All V units
 * (head heights), the relational head's frame (+x the figure's right, +y the face, +z up). Pure, deterministic.
 */
import { smin, smax, sdRoundCone } from './vajra.js';
import { SM } from '../../util/math-scope.js';
import { hash3 } from '../era/dirt.js';
import * as DM from '../../util/dmath.js';

/** the globe (V): 24 mm across, its sclera's front `back` behind the eye point, the cornea proud of it to the point */
export const GLOBE = Object.freeze({ r: 0.052, back: 0.063, cornea: 0.034, iris: 0.0255, pupil: 0.0085 });

/** the lids' SEAT on the globe (`eyeRig`'s `seat`, V): within `reach` of a margin the skin lies `lie` over the lid
 * shell and rises out of it by `rise` [slope, curl] with the distance from the margin, cut with its own `blend` (wide, so
 * the lid rolls into the cheek: the lid space's narrow blend left a kink there that a net drew ragged); the fold above the
 * crease rises by `fold` [how far forward it has come at its top over its height, its curl past the arc, how far past
 * the arc it reaches, the blend it is capped there with: a hard cap stood a ridge along the fold's top] as a pad, out of
 * the crease steeply and up to the brow near upright, so its face looks forward to the light (a straight lean faced it
 * down its whole height, the cove's shadow again),
 * and its ends by `side` [the lean per unit out, its curl, the rise where it has left the skin, the share of the span
 * either side of the eye's centre it leans out from]; the brow's arc and its ties hang lower by `brow` [the arc's peak,
 * the brow's head and tail] (the fold's arch was a tall cove over the lid); and the eye (its globe, lids and lashes) sits
 * `forward` [a share of the way from the cornea toward the nose's tip, the least its cornea stays behind the glabella]
 * out of a socket that set it deep behind the brow (a deep-set eye comes forward; one already near the brow's line stays,
 * where the share alone stood it proud of the face). Seated as ONE SECTION (`seat` 2, realistic laws 14) the eye comes
 * out by `forwardOut`, per sex (hers a third as far behind the glabella: set deep, the lid sat in a cove the brow
 * shadowed; his a little less out, the globe's flank bare beside his cheekbone when brought as far),
 * the fold leans out of the knee by `section` instead, a third as steep, and no crease is cut: the lid runs up into the
 * brow as one surface (the steep pad hooked out over a cut crease, the lid's top, the crease and the fold's underside three dark bands
 * stacked under the brow, and a blink stretched the lid across them) */
/** how far from straight ahead (degrees) the opening may bare the globe: past it the skin covers the globe again */
export const COVER_DEEP = 55;
/** the corner fill's reach (V): it stretches to its whole this far inside each canthus */
export const COVER_CORNER = 0.004;
/** where a canthus is closed in to the limb (`closed`), how far past it the corner fill ends, how softly, and how much
 * further back its front is set (V) */
export const COVER_CLOSED = Object.freeze([0.003, 0.004, 0.012]);
/** a seated lid's edge (V): its rim's radius at the canthi, what it gains toward the middle, its centre's lift off the
 * margin there (+ up) and how far forward of the globe it rides, [base, taper, lift, forward] for the upper and the lower */
export const RIM = Object.freeze({ upper: Object.freeze([0.0032, 0.0035, 0.003, 0.0035]), lower: Object.freeze([0.0035, 0.0028, -0.0015, 0.005]) });
/** the cover's fullness under the eye's outer corner (V): its lift and its blend into the face at the middle of the sector
 * `toward` [out, forward, up] from the globe's centre, eased to none `spread` degrees off it */
export const COVER_RIM = Object.freeze({ lift: 0.003, blend: 0.014, toward: [0.6, 0.35, -0.7], spread: 50 });
export const SEAT = Object.freeze({ reach: 0.045, lie: 0.0005, rise: [0.4, 60], blend: 0.012, fold: [0.9, 80, 0.03, 0.012], section: [0.3, 80, 0.03, 0.012], side: [0.3, 20, 0.12, 0.05], brow: [0.016, 0.012], forward: [1 / 3, 0.026], forwardOut: Object.freeze({ female: [1 / 3, 0.008], male: [1 / 3, 0.024] }), shelf: [0.03, 0.005], ends: [0.03, 0.008, 0.008] });

/** the channels, [rest, min, max]; the gaze in degrees (+yaw toward the figure's right, +pitch up) */
export const EYE_CHANNELS = Object.freeze({
  open: [1, 0, 1.7],              // the upper lid's height over its rest (0 shut, > 1 the sclera shows above the iris)
  upperPeak: [0, -1, 1],          // where the upper lid's high point sits: −1 medial … +1 lateral
  upperShape: [0, -1, 1],         // −1 flat and tense … 0 the rest arc … +1 peaked
  lower: [0, 0, 1],               // the lower lid's raise (a squint), 1 most of the way to the upper
  lowerPeak: [0, -1, 1],
  lowerShape: [0, -1, 1],
  crease: [0.5, 0, 1],            // the upper lid's crease, how deep
  hood: [0.25, 0, 1],             // the fold above the crease: 0 deep-set (the crease shows) … 1 hooded (it hides)
  creaseHeight: [1, 0.3, 1.6],    // the crease's height over the margin, over its rest (a low crease < 1)
  creaseShape: [0, -1, 1],        // −1 PARALLEL (the crease stays up to the inner corner) … +1 TAPERED into the inner corner (an in-fold)
  epicanthus: [0, 0, 1],          // the EPICANTHIC fold: the upper lid's skin laid over the inner corner (the caruncle)
  fullness: [0, 0, 1],            // the upper lid's fullness between the lashes and the crease
  pupil: [1, 0.5, 1.7],           // the pupil's size over its rest
  gazeYaw: [0, -35, 35],          // (or `look`: a target the eyes aim at, each from its own centre)
  gazePitch: [0, -30, 30],
  lidFollow: [0.65, 0, 1],        // the share of the gaze's pitch the upper lid follows
});
export const EYE_CHANNEL_NAMES = Object.freeze(Object.keys(EYE_CHANNELS));

/** expression words: channels over the rest (artists' readings of the lid shapes; tuned on the eyes gate) */
export const EYE_EXPRESSIONS = Object.freeze({
  neutral: {},
  wide: { open: 1.5, upperShape: 0.45, lower: 0, crease: 0.8, pupil: 1.25 },
  angry: { open: 0.72, upperPeak: 0.55, upperShape: -0.85, lower: 0.45, lowerShape: -0.6, crease: 0.3, pupil: 0.8 },
  sad: { open: 0.78, upperPeak: -0.65, upperShape: 0.35, lower: 0.1, lowerPeak: -0.3, hood: 0.45 },
  sleepy: { open: 0.42, upperShape: 0.3, lower: 0.1, hood: 0.7, crease: 0.2, lidFollow: 0.8 },
  happy: { open: 0.82, lower: 0.65, lowerShape: 0.55, lowerPeak: 0.2, crease: 0.6 },
  suspicious: { open: 0.55, upperShape: -0.6, lower: 0.4, lowerShape: -0.5, upperPeak: 0.2 },
  focused: { open: 0.85, upperShape: -0.4, lower: 0.25, lowerShape: -0.3, pupil: 0.85 },
  closed: { open: 0 },
});
export const EYE_EXPRESSION_NAMES = Object.freeze(Object.keys(EYE_EXPRESSIONS));

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth01 = (v) => { const x = clamp(v, 0, 1); return x * x * (3 - 2 * x); };
const rest = Object.fromEntries(EYE_CHANNEL_NAMES.map((k) => [k, EYE_CHANNELS[k][0]]));

/**
 * One eye's channels: a spec is a word, or { word?, …channels, L?: {…}, R?: {…} } (a side's own over the rest), or
 * absent (neutral). `adds` are the actions' additions (summed after the spec). Returns the clamped channel values.
 */
export function resolveEye(spec, side, adds = {}) {
  const s = typeof spec === 'string' ? { word: spec } : spec || {};
  const { word = 'neutral', L, R, look, ...ch } = s;   // (`look` is the head's: it arrives as each side's gaze)
  const v = { ...rest, ...(EYE_EXPRESSIONS[word] || {}), ...ch, ...((side === 'L' ? L : R) || {}) };
  for (const [k, d] of Object.entries(adds)) v[k] = (v[k] ?? rest[k]) + d;
  return Object.fromEntries(EYE_CHANNEL_NAMES.map((k) => [k, clamp(Number(v[k]) || 0, EYE_CHANNELS[k][1], EYE_CHANNELS[k][2])]));
}

/** Error lines for an `eyes` spec. */
export function eyeSpecErrors(spec, at = 'eyes') {
  if (spec === undefined || spec === null) return [];
  if (typeof spec === 'string') return EYE_EXPRESSIONS[spec] ? [] : [`${at}: one of ${EYE_EXPRESSION_NAMES.join(', ')}, or { word?, …channels, L?, R? }`];
  if (typeof spec !== 'object' || Array.isArray(spec)) return [`${at}: a word or an object of channels`];
  const errs = [];
  for (const [k, v] of Object.entries(spec)) {
    if (k === 'word') { if (!EYE_EXPRESSIONS[v]) errs.push(`${at}.word: one of ${EYE_EXPRESSION_NAMES.join(', ')}`); continue; }
    if (k === 'look') {
      if (!v || typeof v !== 'object' || !['x', 'y', 'z'].every((a) => Number.isFinite(v[a]))) errs.push(`${at}.look: { x, y, z } in metres from between the eyes (+x the figure's right, +y ahead, +z up)`);
      continue;
    }
    if (k === 'L' || k === 'R') { errs.push(...eyeSpecErrors({ ...v }, `${at}.${k}`).filter((e) => !e.includes('.word'))); continue; }
    if (!EYE_CHANNELS[k]) { errs.push(`${at}.${k}: not a channel (${EYE_CHANNEL_NAMES.join(', ')})`); continue; }
    if (!Number.isFinite(v)) errs.push(`${at}.${k}: a number in ${EYE_CHANNELS[k][1]} … ${EYE_CHANNELS[k][2]}`);
  }
  return errs;
}

/**
 * THE GAZE TARGET — the yaw and pitch (degrees) that turn an eye whose globe is centred at `from` toward `to` (both
 * in the head's frame): each eye aims from its own centre, so a near target converges the pair and a far one leaves
 * them parallel. Unclamped; `resolveEye` clamps to the eye's range.
 */
export function lookAngles(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  return { gazeYaw: (DM.atan2(dx, dy) * 180) / Math.PI, gazePitch: (DM.atan2(dz, Math.hypot(dx, dy)) * 180) / Math.PI };
}

/**
 * The bump an eyelid's margin makes over its chord, t ∈ [0, 1] medial → lateral: 0 at the canthi, 1 at the peak `a`,
 * its shape the exponent (`shape` −1 flat-topped … +1 peaked).
 */
function bump(t, a, shape) {
  if (t <= 0 || t >= 1) return 0;
  const s = t < a ? 0.5 * (t / a) : 0.5 + 0.5 * ((t - a) / (1 - a));
  return DM.pow(DM.sin(Math.PI * s), 0.75 * DM.pow(2, 1.3 * shape));
}

/**
 * THE BRIDGE AND ITS STRINGS: the brow's fold hung from the forehead, as a puppet hangs. An invisible BRIDGE runs
 * across the forehead, and from it hang four STRINGS: two medial, down either side of the nose's root to just above the
 * inner canthi, and two lateral, down the temples to just past the outer canthi. Each eye's ARC (the fold's edge under
 * the brow) hangs between its two strings' feet, its peak over the iris's outer edge, so the fold closes onto the lid
 * at the corners. The BROW is tied on the same strings: its head on the medial string over the inner canthus, its tail
 * on the lateral, which runs on the line from the nose's wing through the outer canthus (the tail's classic line); its
 * peak rides the arc's (the epidermis's `browLine` hangs it). Pulling a string moves all that hangs from it: `pull`
 * is the brow pad's action ({ med, L, R }, each a { x, z } shift in V from rest to moved); the medial strings take the
 * medial pull, each lateral string its side's. Returns { bridge: [{x, z}…], strings: [[top, tie, foot]…], arcs,
 * sides }: each arc { Fm, Fl, K, z(x) } (z null past the feet), each side { arc, head, tail } (the brow's ties). V
 * units, the head's frame. `seat`: the arc and the ties hang lower by `SEAT.brow`.
 */
export function browBridge(P, pull = {}, { seat = false } = {}) {
  const [dropK, dropTie] = seat ? SEAT.brow : [0, 0];
  const zero = { x: 0, z: 0 }, med = pull.med || zero, sides = ['L', 'R'].filter((s) => P[`en${s}`]);
  const bz = sides.reduce((m, s) => m + P[`en${s}`].z, 0) / sides.length + 0.16;
  const arcs = {}, strings = [], tops = {}, out = {};
  for (const s of sides) {
    const en = P[`en${s}`], ex = P[`ex${s}`], e = P[`eye${s}`], al = P[`al${s}`], sg = Math.sign(ex.x - en.x), lat = pull[s] || zero;
    const Fm = { x: en.x - sg * 0.012 + med.x, z: en.z + 0.004 + med.z };
    const Fl = { x: ex.x + sg * 0.022 + lat.x, z: ex.z + 0.004 + lat.z };
    // the brow's ties: its head a touch medial of the inner canthus, its tail on the wing-to-canthus line (straight up
    // past the canthus when there is no wing), both carried by their strings' pulls
    const head = { x: en.x - sg * 0.008 + med.x, z: en.z + 0.075 - dropTie + med.z }, tz = en.z + 0.079 - dropTie;
    const tail = al ? { x: ex.x + (ex.x - al.x) * ((tz - ex.z) / (ex.z - al.z)) + lat.x, z: tz + lat.z } : { x: ex.x + sg * 0.03 + lat.x, z: tz + lat.z };
    // each string a line from its foot through its tie, up to the bridge
    const along = (foot, tie, z) => ({ x: foot.x + ((tie.x - foot.x) * (z - foot.z)) / (tie.z - foot.z), z });
    const K = { x: e.x + sg * GLOBE.iris + (med.x + lat.x) / 2, z: en.z + 0.08 - dropK + (med.z + lat.z) / 2 };
    const W = Fl.x - Fm.x, uK = (K.x - Fm.x) / W;
    const chord = (u) => Fm.z + (Fl.z - Fm.z) * u;
    const z = (x) => { const u = (x - Fm.x) / W; return u <= 0 || u >= 1 ? null : chord(u) + (K.z - chord(uK)) * bump(u, uK, -0.35); };
    arcs[s] = { Fm, Fl, K, z };
    out[s] = { arc: arcs[s], head, tail };
    tops[s] = { med: along(Fm, head, bz), lat: along(Fl, tail, bz - 0.03) };
    strings.push([tops[s].med, head, Fm], [tops[s].lat, tail, Fl]);
  }
  // (one side given: the bridge mirrors it)
  const tL = tops.L ? tops.L.lat : { ...tops.R.lat, x: -tops.R.lat.x }, tR = tops.R ? tops.R.lat : { ...tL, x: -tL.x };
  const bridge = [tL, { x: tL.x * 0.7, z: bz }, { x: tR.x * 0.7, z: bz }, tR];
  return { bridge, strings, arcs, sides: out };
}

/**
 * The eye for side `s` of the relational points `P` (V units; `en`, `ex`, `eye` the inner and outer canthi and the
 * pupil's point at rest) under its channels `c` (`resolveEye`) and the head's `fissure` relation, the fold hung from
 * `arc` (`browBridge`'s, for this side; at rest when absent). Returns
 * { opening, lidSpace, lids, rims, crease, globe, paint, margins } — signed fields in V (negative inside): the lid space
 * to cut back out of the skin, the lids' mass to add to it, the opening to carve through it, the margins and folds to lay on, the crease to cut, the globe to set in; `paint(p)` names the globe's part
 * at a surface point ('pupil' | 'iris' | 'sclera') or null, and `irisTone(p)` the iris's pattern there (a tone about 1);
 * `margins` are the lash lines (upper, lower) and the upper lid's crease as functions of t.
 */
export function eyeRig(P, s, c, fissure, arc = browBridge(P).arcs[s], split = 0.6, { contact = false, seat = false, wrap = false, foldContour = 0, relaxed = false, contours = false, detail = false, lidRoll = false, closed = null } = {}) {
  const en = P[`en${s}`], ex = P[`ex${s}`], e = P[`eye${s}`];
  const gc = { x: e.x, y: e.y - GLOBE.back, z: e.z };
  // THE GAZE: the axis the cornea, iris and pupil turn to (+yaw toward the figure's right, +pitch up)
  const yaw = (c.gazeYaw * Math.PI) / 180, pitch = (c.gazePitch * Math.PI) / 180;
  const d = { x: DM.sin(yaw) * DM.cos(pitch), y: DM.cos(yaw) * DM.cos(pitch), z: DM.sin(pitch) };
  const cc = { x: gc.x + d.x * (GLOBE.back - GLOBE.cornea), y: gc.y + d.y * (GLOBE.back - GLOBE.cornea), z: gc.z + d.z * (GLOBE.back - GLOBE.cornea) };
  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
  const globe = (p) => smin(dist(p, gc) - GLOBE.r, dist(p, cc) - GLOBE.cornea, 0.006);
  // the surface the lids ride: the sclera, or the cornea where it bulges further
  const rideY = (x, z) => {
    const sy = gc.y + Math.sqrt(Math.max(0, GLOBE.r ** 2 - (x - gc.x) ** 2 - (z - gc.z) ** 2));
    const r2 = GLOBE.cornea ** 2 - (x - cc.x) ** 2 - (z - cc.z) ** 2;
    return r2 > 0 ? Math.max(sy, cc.y + Math.sqrt(r2)) : sy;
  };
  // THE MARGINS: heights over the chord between the canthi. The upper's rest height is `split` of the fissure over the
  // pupil (the head's `lidSplit`), the lower's the rest under it; the upper closes onto the lower; the lids follow the
  // gaze's pitch.
  const follow = DM.sin(pitch) * GLOBE.r;
  // Laws 42. Let the upper lid overlap the iris at rest. Release that
  // overlap as the eye opens wide, keeping the canthi and gaze fixed.
  const rest = relaxed ? 1 - smooth01((c.open - 1.05) / 0.3) : 0;
  const huRest = split * fissure * (1 - 0.28 * rest);
  const hlRest = (1 - split) * fissure * (1 - 0.09 * rest);
  const hl = hlRest * (1 - 0.85 * c.lower) - 0.3 * follow;
  const huOpen = c.open <= 1 ? -0.92 * hl + (huRest + 0.92 * hl) * c.open : huRest * c.open;
  const hu = huOpen + c.lidFollow * follow * Math.min(1, c.open);
  const aU = clamp(0.42 + 0.22 * c.upperPeak, 0.15, 0.85), aL = clamp(0.6 + 0.2 * c.lowerPeak, 0.15, 0.85);
  const chordZ = (t) => en.z + (ex.z - en.z) * t, xAt = (t) => en.x + (ex.x - en.x) * t;
  // The fissure narrows before the globe turns away at either corner. Use
  // the same curve for the cut, the rim and the lash path. Keep the middle
  // open and let a raised lower lid and a closing upper lid travel together.
  const margin = (t, peak, shape) => {
    const h = bump(t, peak, shape);
    if (!wrap) return h;
    const edge = Math.max(0, (Math.abs(t - 0.5) - 0.1) / 0.4);
    return h * (1 - 0.82 * edge * edge);
  };
  const taper = (t) => DM.pow(DM.sin(Math.PI * t), 0.6);
  // Round the lower margin through its middle while keeping the peak,
  // both corners and the shape channel. The blink follows this curve too.
  const loZ = (t) => {
    const h = margin(t, aL, c.lowerShape);
    if (!detail) return chordZ(t) - hl * h;
    const u = (t - aL) / (t < aL ? aL : 1 - aL);
    return chordZ(t) - hl * h * (1 - 0.38 * u * u);
  };
  // On closure the upper margin must meet the lower curve, whose peak is
  // offset. Account for the two rims' opposing lifts before the rig rolls
  // the upper skin over the globe. Leave the open shape and gaze intact.
  const seal = wrap ? smooth01(1 - c.open) : 0;
  const upZ = (t) => {
    // Lift the resting arch over the iris. Fade at both corners, on
    // closure and on wide expressions. The cut, rim and lashes share upZ.
    const arch = foldContour * rest * Math.min(1, c.open) * 0.0055;
    const z = chordZ(t) + (hu + arch * 4 * t * (1 - t)) * margin(t, aU, c.upperShape);
    if (!seal) return z;
    const meet = loZ(t) - (RIM.upper[2] - RIM.lower[2]) * taper(t);
    return z + seal * (meet - z);
  };
  const shut = hu + hl < 0.003;
  // THE OPENING: between the curves, the canthi its corners, in front of the globe's centre
  const span = ex.x - en.x;
  const opening = shut ? null : (p) => {
    const t = (p.x - en.x) / span, tc = clamp(t, 0, 1);
    // between the canthi: negative inside (the nearer canthus's distance), positive past them
    const across = t === tc ? -Math.min(t, 1 - t) * Math.abs(span) : Math.abs(t - tc) * Math.abs(span);
    // back to the globe's centre where it is open (its corners' dark pockets), but shallow where it thins to a sliver
    // at the canthi: a sliver cut that deep left a slot beside the eye
    const w = smooth01((upZ(tc) - loZ(tc)) / 0.01), back = gc.y * w + (Math.min(en.y, ex.y) - 0.004) * (1 - w);
    if (contact) {
      // Taper the opening across the nasal wall to avoid a through-cut.
      const inset = (1 - smooth01(tc / 0.38)) * Math.max(0, p.y - rideY(p.x, p.z) - 0.008);
      return smax(Math.max(p.z - upZ(tc), loZ(tc) - p.z) + 0.36 * inset,
        Math.max(across + 0.45 * inset, back - p.y), 0.003);
    }
    return Math.max(p.z - upZ(tc), loZ(tc) - p.z, across, back - p.y);
  };
  // the curves as bead chains (ONE min each, so they do not bead): the margins on the ride, the upper thickest at
  // the lash line's middle; the pretarsal roll under the lower
  const N = 12, ts = Array.from({ length: N + 1 }, (_, i) => i / N);
  const pt = (t, z, lift, fwd) => ({ x: xAt(t), y: rideY(xAt(t), z) + fwd, z: z + lift });
  const chainF = (beads) => (p) => {
    let m = Infinity;
    for (let i = 0; i + 1 < beads.length; i++) m = SM.min(m, sdRoundCone(p, beads[i].c, beads[i + 1].c, beads[i].r, beads[i + 1].r));
    return m;
  };
  // (seated, the lower margin stands at the lid's front: the opening's cut edge there, no longer in a tunnel, would net
  // ragged; the rim rounds it, as the upper's does)
  // (seated, each rim is a lid's edge at its own thickness, `RIM`: at the unseated sizes, ~2 mm in radius at the middle,
  // the rims ate into the opening, the visible eye 6 mm tall where a relaxed adult's is 9-11, the iris's top covered 3.4 mm)
  const RU = detail ? [0.0025, 0.0048, 0.003, 0.004] : seat ? RIM.upper : [0.0035, 0.006, 0.004, 0.004], RL = detail ? [0.0024, 0.0034, -0.0015, 0.0045] : seat ? RIM.lower : [0.003, 0.004, -0.003, 0.003];
  const rimAt = (upper, t) => {
    const R = upper ? RU : RL, w = taper(t);
    // Grow the outer edge while keeping the margin facing the pupil fixed.
    const roll = lidRoll && detail ? (upper ? 0.0015 : 0.0018) * w * (1 + 0.2 * (1 - t)) : 0;
    return { c: pt(t, upper ? upZ(t) : loZ(t), R[2] * w + (upper ? roll : -roll), R[3] + 0.65 * roll), r: R[0] + R[1] * w + roll };
  };
  const upperRim = ts.map((t) => rimAt(true, t)), lowerRim = ts.map((t) => rimAt(false, t));
  // the crease's height over the margin, more as the lid closes (the lid's skin unfolds)
  const gap = 0.034 * (1 + 0.6 * (1 - Math.min(1, c.open)));
  // THE LID SPACE, hung from the bridge: the upper lid drapes the globe from its margin up to the KNEE (the crease, no
  // higher than where the globe turns away over its top, nor than halfway to the arc), and the FOLD rolls out of the
  // knee forward to the brow's front at the ARC (the bridge's, hung on its strings); the skin in front of that is cut back,
  // so the lid shows between the margin and the crease. Where the arc's feet meet the margin at the canthi the space
  // closes. The HOOD lowers the knee and draws the fold down toward the knee, toward a monolid's overhang.
  // Round the change of curvature over the corneal bulge in both the
  // cutting surface and the lid shell. A hard join splits their highlights.
  const rounded = seat === 2 && contours;
  const LID_T = contact ? 0.007 : 0.012, lidR = GLOBE.r + LID_T, LIDC = GLOBE.cornea + LID_T;
  // (never deeper than just behind the canthi: past the shell's own reach its depth would fall to the globe's centre,
  // a pocket that left a plate of skin under it beside the eye)
  const yFloor = Math.min(en.y, ex.y) - 0.008;
  const shellY = (x, z) => {
    const sy = gc.y + Math.sqrt(Math.max(0, lidR ** 2 - (x - gc.x) ** 2 - (z - gc.z) ** 2));
    const r2 = LIDC ** 2 - (x - cc.x) ** 2 - (z - cc.z) ** 2;
    if (rounded) return smax(yFloor, r2 > 0 ? smax(sy, cc.y + Math.sqrt(r2), 0.008) : sy, 0.005);
    return Math.max(yFloor, r2 > 0 ? Math.max(sy, cc.y + Math.sqrt(r2)) : sy);
  };
  const upMax = Math.max(...ts.map(upZ)), room = clamp(gc.z + 0.75 * lidR - upMax, 0.004, gap);
  // the crease's profile along the lid: the rest's (low at both canthi), TAPERED into the inner corner (+, an in-fold:
  // none at the medial end) or PARALLEL to the margin (−: held up to the inner corner); the height over its rest
  const shapeK = (t) => { const b = 0.35 + 0.65 * taper(t); return c.creaseShape > 0 ? b * (1 - c.creaseShape * (1 - smooth01(t / 0.6))) : c.creaseShape < 0 ? b + -c.creaseShape * (0.8 + 0.2 * taper(t) - b) : b; };
  const kneeZ = (t) => upZ(t) + Math.max(0, room * c.creaseHeight - 0.012 * c.hood) * shapeK(t);
  const yArc = e.y + 0.12;   // the fold reaches the brow's front by the arc: ahead of any skin, so the cut ends unseen
  // (past a canthus the floor rises to the arc's foot, so the space pinches shut there: a floor held level at the
  // canthus's height out to the foot left a flat shelf beside the eye)
  const foldAt = (x, t) => {
    const za0 = arc.z(x);
    if (za0 === null) return null;
    const tc = clamp(t, 0, 1), out = Math.abs(t - tc) * Math.abs(span), reach = Math.abs(tc ? arc.Fl.x - ex.x : arc.Fm.x - en.x) || 1e-6;
    const zm0 = upZ(tc), zm = zm0 + (za0 - zm0) * smooth01(out / reach), zk = Math.min(kneeZ(tc), zm + 0.5 * Math.max(0, za0 - zm));
    // (and shallower as the space thins toward its feet and past the canthi, to nothing where it closes: a thin wedge
    // cut to full depth left the skin above it overhanging, a ledge beside the eye)
    // (seated, the SIDES lean as the fold does: out from the eye's middle stretch (`SEAT.side[3]` of the span either side
    // of its centre) the floor leans out by `SEAT.side` [lean, curl] with the distance, out to the arc's feet, so the space's
    // ends roll out into the temple and the nose's side; cut to full depth out to the canthi, the nose's side and the
    // temple stood as walls facing sideways, dark under a light from above)
    const ds = Math.max(0, Math.abs(t - 0.5) - SEAT.side[3]) * Math.abs(span), side = seat ? SEAT.side[0] * ds + SEAT.side[1] * ds * ds : 0;
    if (side > SEAT.side[2]) return null;
    // (the lean is the fold's, above the knee: at the knee the lid lies on its shell, the crease in it)
    const shallow = seat ? 0 : 0.04 * Math.max(1 - smooth01((za0 - zm) / 0.02), smooth01(out / reach));
    const za = zk + Math.max(0, za0 - zk) * (1 - 0.5 * c.hood), yk = shellY(x, zk) + shallow;
    return { zm, zk, za, yk, h: Math.max(za - zk, 0.002), shallow, side };
  };
  // THE SEAT (`seat`): the lids rest on the globe. Without it the skin about the opening stands proud of the globe (the
  // lower lid a shelf of the cheek, the upper a plate toward the canthi, where the lid space is shallow) and the opening
  // is a tunnel down to the globe, a dark void between lid and eye; with it the skin within `SEAT.reach` of the margins
  // is cut back to the lid shell over the globe, rising out of it with the distance from the margin (`SEAT.rise`, a
  // slope and a curl), so each margin lies on the globe and the lid rolls out into the cheek and the fold above
  // (seated as one section, `seat` 2, the seat and the lid space CLOSE into the canthi, `SEAT.ends` [shrink, from inside,
  // to past]: each shrinks by up to `shrink` from `from` inside a canthus to `to` past it, so it ends in a ramp; held at
  // their depth to their ends, past the canthi each was a slot under a level ceiling at the crease's height, its roof facing
  // down, dark beside the eye's corners)
  // Ease the cut into the socket over a wider band. The medial end
  // needs more support where the fold turns down beside the nose.
  const closing = seat === 2 ? (p) => {
    const t = (p.x - en.x) / span;
    const edge = (Math.abs(t - 0.5) - 0.5) * Math.abs(span);
    if (contact && t > 0.5) return 0.028 * smooth01((edge + 0.017) / 0.038);
    if (detail) return 0.037 * smooth01((edge + 0.018) / 0.033);
    const [shrink, from, to] = SEAT.ends;
    return shrink * smooth01((edge + from) / (from + to));
  } : () => 0;
  const seatSpace = seat ? (p) => {
    const t = (p.x - en.x) / span, tc = clamp(t, 0, 1), out = Math.abs(t - tc) * Math.abs(span);
    const zu = upZ(tc), zl = loZ(tc);
    // (the upper side only up to the crease: the fold above is the lid space's own)
    if (p.z > zu && p.z > kneeZ(tc)) return Infinity;
    const dv = p.z > (zu + zl) / 2 ? p.z - zu : zl - p.z, dd = Math.hypot(Math.max(0, dv), out);
    if (dd > SEAT.reach) return Infinity;
    // (over the slope, so it reads as a distance and the blend is as wide where the rise curls)
    return (shellY(p.x, p.z) + SEAT.lie + SEAT.rise[0] * dd + SEAT.rise[1] * dd * dd - p.y) / Math.hypot(1, SEAT.rise[0] + 2 * SEAT.rise[1] * dd) + closing(p);
  } : null;
  const lidSpaceAt = (p) => {
    const t = (p.x - en.x) / span, F = foldAt(p.x, t);
    if (!F) return Infinity;
    if (p.z <= F.zk) return Math.max(F.zm - p.z, shellY(p.x, p.z) + F.shallow - p.y);
    // (seated, the fold rises from the knee as a pad, `SEAT.fold`: forward out of the crease, which keeps its shadow,
    // then up to the brow near upright, its face to the light, the brow's underside trimmed to it; then it curls out of
    // the skin past the arc. The square's ease below stood at the lid shell's depth well up under the brow, a cove
    // facing down, dark under any key)
    if (seat) {
      // (the sides' lean grows from nothing at the knee to its whole over the fold's height)
      const dz = p.z - F.zk, u = Math.min(1, dz / F.h), over = Math.max(0, dz - F.h), [lean, curl, past, cap] = seat === 2 ? SEAT.section : SEAT.fold, sw = smooth01(dz / F.h);
      // (one section's SHELF, `shelf` [forward, over the height]: the fold steps forward out of the knee near level, so
      // from the front its edge is the one arc and the lid's top tucks back under it, hidden: the skin a blink unrolls)
      const [sd, sh] = seat === 2 ? SEAT.shelf : [0, 1], ds = sd * smooth01(F.h / (4 * sh)), st = Math.min(1, dz / sh);
      const slope = 2 * lean * (1 - u) + 2 * curl * over + (ds * 6 * st * (1 - st)) / sh;
      return smax(p.z - F.za - past, (F.yk + ds * smooth01(st) + lean * F.h * (1 - (1 - u) * (1 - u)) + curl * over * over + F.side * sw - p.y) / Math.hypot(1, slope), cap);
    }
    // the fold rolls out of the knee and rises into the arc (a square's ease: gentle at the crease, steep at the brow)
    const u = Math.min(1, (p.z - F.zk) / F.h), rise = yArc - F.yk, slope = (2 * rise * u) / F.h;
    return Math.max(p.z - F.za, (F.yk + rise * u * u - p.y) / Math.hypot(1, slope));
  };
  const lidSpace = seat === 2 ? (p) => { const v = lidSpaceAt(p); return v === Infinity ? v : v + closing(p); } : lidSpaceAt;
  // the crease: a groove along the knee
  // (seated as one section under the brow, `seat` 2: no groove cut along the knee)
  if (seat === 2) c = { ...c, crease: 0 };
  const crease = c.crease > 0.02 ? chainF(ts.map((t) => {
    const x = xAt(t), F = foldAt(x, t);
    const z = F ? F.zk : kneeZ(t);
    return { c: { x, y: (F ? F.yk : shellY(x, z)) + 0.001, z }, r: (0.002 + 0.004 * c.crease) * (0.3 + 0.7 * taper(t)) };
  })) : null;
  const roll = chainF(ts.map((t) => ({ c: pt(t, loZ(t) - 0.012 - 0.004 * c.lower, 0, 0.002 + 0.006 * c.lower), r: (0.003 + 0.007 * c.lower) * taper(t) })));
  // the EPICANTHIC fold: a roll of the upper lid's skin from the lid's medial third down over the inner corner to just
  // below and medial of it, so the caruncle hides; the upper lid's FULLNESS a soft bead chain between the lashes and the
  // crease (each absent at 0: the rims as they were)
  const toNose = Math.sign(en.x - ex.x) || 1;
  const epi = c.epicanthus > 0.02 ? chainF([
    { c: pt(0.24, upZ(0.24) + 0.012, 0, 0.004 + 0.004 * c.epicanthus), r: 0.004 + 0.003 * c.epicanthus },
    { c: { x: en.x + toNose * 0.002, y: en.y + 0.006 + 0.006 * c.epicanthus, z: en.z + 0.006 }, r: 0.005 + 0.006 * c.epicanthus },
    { c: { x: en.x + toNose * (0.01 + 0.006 * c.epicanthus), y: en.y + 0.002, z: en.z - 0.008 }, r: 0.004 + 0.003 * c.epicanthus },
  ]) : null;
  const full = c.fullness > 0.02 ? chainF(ts.map((t) => { const z = (upZ(t) + kneeZ(t)) / 2; return { c: { x: xAt(t), y: shellY(xAt(t), z) + 0.001 + 0.004 * c.fullness, z }, r: (0.002 + 0.006 * c.fullness) * taper(t) }; })) : null;
  const upperEdge = chainF(upperRim), lowerEdge = chainF(lowerRim);
  // A fold spanning the nasal corner can clear a deep socket and
  // become a free-standing tube. Keep only its skin-supported relief.
  const pad = contact && !shut ? chainF([0.06, 0.14, 0.21].map((t, i) => ({
    c: pt(t, 0.4 * upZ(t) + 0.6 * loZ(t), 0, 0.003),
    r: [0.004, 0.006, 0.003][i] * Math.min(1, c.open),
  }))) : null;
  const rims = (p, skin) => {
    let fold = epi ? epi(p) : Infinity;
    if (epi && skin !== undefined) fold = smax(fold, skin - 0.003, 0.003);
    const edges = SM.min(upperEdge(p), lowerEdge(p), roll(p), fold, full ? full(p) : Infinity);
    return pad ? smin(edges, pad(p), 0.003) : edges;
  };
  // THE LIDS' MASS: a skin shell over the globe — and over the cornea's bulge, so a shut lid shows the gaze — across
  // the eye's region (an ellipse about it, the canthi's span and a fissure and a crease high), in front of the globe's
  // centre. The opening is carved through it; where the opening closes, the lid stays.
  const ax = Math.abs(span) / 2 + 0.012, az = fissure * 0.9 + 0.03, cx = (en.x + ex.x) / 2, cz = (en.z + ex.z) / 2 + 0.006;
  const lids = (p) => {
    const reg = (Math.hypot((p.x - cx) / ax, (p.z - cz) / az) - 1) * Math.min(ax, az);
    const shell = rounded ? smin(dist(p, gc) - lidR, dist(p, cc) - LIDC, 0.008) : SM.min(dist(p, gc) - lidR, dist(p, cc) - LIDC);
    return Math.max(shell, reg, gc.y + 0.01 - p.y);
  };
  // THE PAINT: about the gaze axis, on the globe's surface
  const irisR = GLOBE.iris, pupilR = GLOBE.pupil * c.pupil;
  const paint = (p) => {
    if (Math.abs(globe(p)) > 0.004) return null;
    const q = { x: p.x - gc.x, y: p.y - gc.y, z: p.z - gc.z }, along = q.x * d.x + q.y * d.y + q.z * d.z;
    if (along <= 0) return 'sclera';
    const rad = Math.hypot(q.x - d.x * along, q.y - d.y * along, q.z - d.z * along);
    return rad < pupilR ? 'pupil' : rad < irisR ? 'iris' : 'sclera';
  };
  // THE LASH LINES: each margin's front edge, for what grows there (the epidermis's lashes). At t ∈ [0, 1] medial →
  // lateral: the rim's centre `c` and radius `r`, the globe's outward normal `n` there, the margin's tangent `T`
  // (toward the lateral canthus), and `away` (along the globe, away from the opening: up for the upper lid, down for the
  // lower). They ride whatever moved the margins: the openness, a squint, a blink, the gaze and the lid's follow.
  const gradG = (q) => {
    const h = 1e-4, g = { x: globe({ ...q, x: q.x + h }) - globe({ ...q, x: q.x - h }), y: globe({ ...q, y: q.y + h }) - globe({ ...q, y: q.y - h }), z: globe({ ...q, z: q.z + h }) - globe({ ...q, z: q.z - h }) };
    const l = Math.hypot(g.x, g.y, g.z) || 1;
    return { x: g.x / l, y: g.y / l, z: g.z / l };
  };
  const lashLine = (upper) => (t) => {
    const rim = (u) => rimAt(upper, u);
    const { c: q, r } = rim(t), a = rim(Math.max(0, t - 0.01)).c, b = rim(Math.min(1, t + 0.01)).c;
    const n = gradG(q);
    let T = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
    const tn = T.x * n.x + T.y * n.y + T.z * n.z;
    T = { x: T.x - n.x * tn, y: T.y - n.y * tn, z: T.z - n.z * tn };
    const tl = Math.hypot(T.x, T.y, T.z) || 1; T = { x: T.x / tl, y: T.y / tl, z: T.z / tl };
    let w = { x: n.y * T.z - n.z * T.y, y: n.z * T.x - n.x * T.z, z: n.x * T.y - n.y * T.x };
    if ((w.z > 0) !== upper) w = { x: -w.x, y: -w.y, z: -w.z };
    if (contact) {
      const shift = upper ? -0.005 : 0.003;
      return { c: { ...q, z: q.z + shift * taper(t) }, r, n, T, away: w };
    }
    return { c: q, r, n, T, away: w };
  };
  // (and the upper lid's CREASE on the lid's shell, where the lid ends and the fold over it begins: what follows the
  // lid, a blink, turns the lid up to it and leaves the fold)
  const margins = { upper: lashLine(true), lower: lashLine(false), shut, crease: (t) => { const u = clamp(t, 0, 1), z = kneeZ(u); return { c: { x: xAt(u), y: shellY(xAt(u), z), z } }; } };
  // THE IRIS'S PATTERN: a tone (×, about 1) over the iris's colour, in polar terms about the gaze — u from the pupil's
  // edge (0) to the limbus (1), θ round it. Radial FIBRES (streaks: many round, few across), a wavy COLLARETTE ring
  // a third of the way out parting the lighter pupillary zone from the ciliary, darker CRYPTS among the fibres, the
  // dark LIMBAL ring at the edge and a thin ruff at the pupil. Seeded per side; paint only, no relief.
  const e1 = (() => { const v = { x: d.y, y: -d.x, z: 0 }, l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l, z: 0 }; })();
  const e2 = { x: d.y * e1.z - d.z * e1.y, y: d.z * e1.x - d.x * e1.z, z: d.x * e1.y - d.y * e1.x };
  const seed = s === 'L' ? 11 : 23;
  // value noise periodic round the iris (N cells to a turn), so no seam at θ = ±π
  const ring = (a, v, N, k) => {
    const x = (a / (2 * Math.PI) + 0.5) * N, ix = Math.floor(x), iy = Math.floor(v), fx = x - ix, fy = v - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), w = (i) => ((i % N) + N) % N;
    const h = (i, j) => hash3(w(i), j, seed + k);
    const lo = h(ix, iy) + (h(ix + 1, iy) - h(ix, iy)) * ux, hi = h(ix, iy + 1) + (h(ix + 1, iy + 1) - h(ix, iy + 1)) * ux;
    return lo + (hi - lo) * uy;
  };
  const irisTone = (p) => {
    if (Math.abs(globe(p)) > 0.004) return 1;
    const q = { x: p.x - gc.x, y: p.y - gc.y, z: p.z - gc.z }, along = q.x * d.x + q.y * d.y + q.z * d.z;
    if (along <= 0) return 1;
    const px = q.x - d.x * along, py = q.y - d.y * along, pz = q.z - d.z * along, rad = Math.hypot(px, py, pz);
    if (rad < pupilR || rad >= irisR) return 1;
    const u = (rad - pupilR) / (irisR - pupilR), a = DM.atan2(px * e2.x + py * e2.y + pz * e2.z, px * e1.x + py * e1.y + pz * e1.z);
    const fibres = 0.75 * ring(a, u * 3, 56, 1) + 0.25 * ring(a, u * 9, 140, 2);
    const uc = 0.34 + 0.05 * DM.sin(7 * a + seed) + 0.06 * (ring(a, 0, 12, 3) - 0.5);
    const collarette = DM.exp(-(((u - uc) / 0.045) ** 2));
    const crypt = u > uc + 0.06 && u < 0.86 ? Math.max(0, (ring(a, u * 4, 22, 4) - 0.72) / 0.28) : 0;
    const limbal = u > 0.84 ? (u - 0.84) / 0.16 : 0, ruff = u < 0.05 ? 1 - u / 0.05 : 0;
    return (u < uc ? 1.14 : 1) * (0.72 + 0.5 * fibres) * (1 + 0.22 * collarette) * (1 - 0.45 * crypt) * (1 - 0.5 * limbal * limbal) * (1 - 0.35 * ruff);
  };
  const bound = { c: { x: e.x, y: e.y, z: e.z }, r: 0.16 };
  // THE GLOBE COVERED (`seat` 2, realistic laws 14): the face's skin about the eye never lies inside the lids' shell (the
  // globe and a lid's thickness, about its own centre, so no look moves it), but where the opening is carved through it:
  // with the eye brought forward the cheekbone, the socket's floor and the nose's side had left the globe's flank bare
  // between them and the lower lid, the sclera seen from below and beside
  // (and past `COVER_DEEP` from straight ahead laid over the opening's cut again (`coverEnds`): the opening's wedge into the
  // inner corner cut to the globe's side, a slit to it beside the nose's bridge, where the caruncle fills it)
  // (fuller under the eye's outer corner, `COVER_RIM`: the cheekbone's top and the lateral orbital rim, the profile's >,
  // stand forward over the globe's lower outer side, so the seam where the lower lid meets the globe there is hidden)
  const sgx = Math.sign(ex.x - en.x) || 1, rimD = (() => { const [a, b, c] = COVER_RIM.toward, l = Math.hypot(a, b, c); return [sgx * a / l, b / l, c / l]; })(), rimC = DM.cos((COVER_RIM.spread * Math.PI) / 180);
  const rimW = (p, r) => { const t = Math.min(1, Math.max(0, (((p.x - gc.x) * rimD[0] + (p.y - gc.y) * rimD[1] + (p.z - gc.z) * rimD[2]) / (r || 1e-9) - rimC) / (1 - rimC))); return t * t * (3 - 2 * t); };
  const rim = (p, r) => COVER_RIM.lift * rimW(p, r);
  const cover = seat === 2 ? (p) => { const r = Math.hypot(p.x - gc.x, p.y - gc.y, p.z - gc.z); return r - lidR - rim(p, r); } : null, cd = DM.cos((COVER_DEEP * Math.PI) / 180);
  // (and out to the canthi, `COVER_CORNER`: the fissure is wider than the globe, so each corner lies past its limb; the
  // fill, a sphere about the globe, ended short of the canthus there and left a slot between the globe's flank and the lids'
  // meeting, dark from the front. Past the limb it stretches sideways till its front reaches the canthi's depth)
  // (at a CLOSED canthus its front set back further, `COVER_CLOSED[2]`: the closed canthus lies on the chord, forward of
  // the face beside it, and a fill brought to its depth stood ~2.6 mm proud of the face there, the bean's side wall)
  const kCorner = Object.fromEntries([['en', en], ['ex', ex]].map(([k, q]) => {
    const shut = closed && closed[k === 'ex' ? 'outer' : 'inner'] ? COVER_CLOSED[2] : 0;
    const dx = Math.abs(q.x - gc.x), yT = Math.min(en.y, ex.y) - 0.004 - shut - gc.y, room = lidR ** 2 - yT ** 2 - (q.z - gc.z) ** 2;
    return [k, { K: room > 0 ? Math.max(1, dx / Math.sqrt(room)) : 1, from: GLOBE.r, to: Math.max(GLOBE.r + 0.004, dx - COVER_CORNER) }];
  }));
  const stretch = (p) => { const dx = p.x - gc.x, k = kCorner[(dx > 0) === (ex.x > gc.x) ? 'ex' : 'en']; return 1 + (k.K - 1) * smooth01((Math.abs(dx) - k.from) / (k.to - k.from)); };
  // (and, at a canthus CLOSED in to the globe's limb, `closed` (the head's `innerClose` / `outerClose`), ended just past
  // it, `COVER_CLOSED`: stretched on past where the lids meet, its front stood ahead of the face there, a bean beside the
  // corner; the face's own skin carries on beyond it)
  const ends = closed && (closed.inner || closed.outer) ? (p) => Math.max(closed.outer ? sgx * (p.x - ex.x) - COVER_CLOSED[0] : -Infinity, closed.inner ? sgx * (en.x - p.x) - COVER_CLOSED[0] : -Infinity) : null;
  const coverEnds = cover ? (p) => {
    const r = Math.hypot(p.x - gc.x, p.y - gc.y, p.z - gc.z) || 1e-9, rs = Math.hypot((p.x - gc.x) / stretch(p), p.y - gc.y, p.z - gc.z);
    const f = Math.max(rs - lidR - rim(p, r), ((p.y - gc.y) / r - cd) * lidR);
    return ends ? smax(f, ends(p), COVER_CLOSED[1]) : f;
  } : null;
  // (and joined to the face the wider there, `COVER_RIM.blend`: the cheekbone's top rising into it, never a ledge)
  // Fade the globe shell into the cheek below the lower margin. Keep the
  // opening and lash edge clear, including when the lid rises in a squint.
  const coverBlend = cover ? (p) => {
    const base = COVER_RIM.blend * rimW(p, Math.hypot(p.x - gc.x, p.y - gc.y, p.z - gc.z));
    if (!wrap) return base;
    const t = clamp((p.x - en.x) / span, 0, 1);
    const below = smooth01((loZ(t) - p.z - 0.004) / 0.024);
    return base + ((detail ? 0.034 : 0.025) - base) * below;
  } : null;
  return { opening, lidSpace, seat: seatSpace, lids, rims, crease, globe, paint, irisTone, bound, gaze: d, margins, ...(cover ? { cover, coverEnds, coverBlend } : {}) };
}

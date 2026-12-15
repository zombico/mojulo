/**
 * hero-gesture — the hero's GESTURE: the stand the figure holds, said in the pose words the rig already honours
 * (figure-posing.js `resolvePose` through station-loft-rig.js `rigNodesAt`), carried as a ONE-KEY CLIP named `gesture`
 * listed first in the plan's clips.
 *
 *   • the clip IS the stand: on a hero, the World resolver skins the static solid at it (bindLayered → rigNodesAt →
 *     boneFrames → skinLayered) and bakes the light on the posed mesh (the head's parts in their own frame:
 *     rigidParts); the page opens on that solid; the mint's rig gates (every clip's keyposes solvable, planted toes
 *     held) check it; an engine export carries it as a 1-key clip.
 *   • a gesture is a WORD (GESTURE_PRESETS, or `rest`: no stand, the bind pose), an OBJECT of pose words
 *     (GESTURE_KEYS), or a LIST of either resolved left → right (a later entry's keys win; `spine`, `neck`, `head` and
 *     the raw swivels merge one level deep), so `['relaxed', { head: { pitch: -12 } }]` is the relaxed stand, chin down.
 *   • the door's CLIPS (`hero.clips`, withHeroClips): the operator's motion in the same words —
 *     `{ <name>: [keys] | false }`, each key an object of the stand's pose words plus the clip words (CLIP_KEYS: a
 *     direction for the head and neck, the heel and lift channels, `support: 'none'`, the jaw on a head that has one),
 *     merged over the form's own clips when the plan is generated (a name it has replaced in place, a new one after,
 *     `false` removing one); `gesture` stays the stand's. On the anime head a clip may be `{ seconds, keys }` (its
 *     designed duration) and a key may carry `face` (an expression word, `{ blink, smile, open, brow }` or a list, as
 *     `hero.expression` reads): the plan never sees it (the rig does not read it); the export draws it
 *     (heroClipFaces, anime-face-tracks.js).
 *   • CLIP TIMING (heroClipSeconds, the anime hero only): every clip a designed duration the World page's clip preview,
 *     and the GLB both play — the door clip's own `seconds`, else the hero's own clip's
 *     (ANIME_CLIP_SECONDS), else half a second a key. Every other hero's clips play one second in an export and three
 *     on the World page.
 *   • the presets are per CAST (each body carries its arms and free leg differently): the rig has no arm IK and no
 *     foot targets, so each placed hand and free foot is a set of raw channel values found offline by a deterministic
 *     search over the rig's own channels (the free sole on the floor, the hand at its target, the hand and forearm
 *     clear of the torso and the thighs), stored here as data.
 *   • the gesture owns the head's pitch: the head bone nods the chin down (the anime face's own carriage floors at a
 *     level head), so chin-down is a gesture word, not a face control.
 *
 * gestureClearance measures the posed hand and forearm against the torso, the bust and the thighs (ray parity on the
 * posed triangles, depth = the distance to the nearest one), the check a placed hand needs and the readout reports.
 * Pure and deterministic: tables and functions of the mesh, the recipe and the pose alone.
 */
import { validateRig, bindLayered, rigNodesAt, boneFrames, skinLayered, layeredClip } from './station-loft-rig.js';
import { lumbarTransition, waistNormals } from './body-lumbar.js';
import { correctiveRest } from './body-relational-correctives.js';
import { validateAnimeExpression, resolveAnimeExpression } from './anime-head.js';
import { westernExpressionErrors, resolveWesternExpression } from './humanoid-head.js';
import { SWING_WORDS, isSwing } from './hero-swing.js';
import { AURA_NAMES, heroAura, auraBody } from './hero-aura.js';
import { HAND_POSES, DIGITS } from './hero-hand.js';
import { HAND_SHAPE_WORDS } from './hand-shape-words.js';
import * as dmath from '../../util/dmath.js';

const deepFreeze = (o) => { for (const v of Object.values(o)) if (v && typeof v === 'object') deepFreeze(v); return Object.freeze(o); };
const clone = (o) => JSON.parse(JSON.stringify(o));
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const fin = Number.isFinite;

/** The clip name the stand rides under (listed first; the World resolver poses the static solid at its key). */
export const GESTURE_CLIP = 'gesture';
/** The anime hero's default gesture: a PLAN-TIME default (heroGesture), never stored, so a `/hero/head` switch takes it
 * on or drops it with the head, as the character light's read-time default does. */
export const ANIME_GESTURE = 'relaxed';
/** The gesture a hero record stands in: its own (`rest` is the one opt-out: no stand), else the anime head's default. */
const standOf = (hero) => hero?.gesture ?? (hero?.head === 'anime' ? ANIME_GESTURE : undefined);
/** a hand that holds a WEAPON: a blade, a haft, a bow or a gun in the right or the left (a shield rides the forearm) */
export const heldWeapon = (hero) => ['right', 'left'].some((s) => typeof hero?.gear?.[s]?.item === 'string' && hero.gear[s].item !== 'shield');
/** A HELD WEAPON NEVER TAKES THE FIST GUARD. The guard is a boxer's: both fists raised before the face, so a blade or a
 * club in the hand stands across the head (a hero stabbing itself in the face). A hero that holds a weapon and is
 * asked for the guard stands ENGAGED instead (the stand it fights in: the weapon arm carried low and out, GESTURE_PRESETS
 * `engage`); the record keeps the word it was given, so the guard comes back when the hand is empty. */
const armedStand = (g, hero) => (heldWeapon(hero) ? (g === 'guard' ? 'engage' : Array.isArray(g) && g.includes('guard') ? g.map((w) => (w === 'guard' ? 'engage' : w)) : g) : g);
export const heroGesture = (hero) => armedStand(standOf(hero), hero);

/** the relaxed stand's body (every cast): weight on the left leg, the hips turned toward the free leg and the chest
 * counter-turned, the shoulder line dropping to the support side, the head tilted toward the high shoulder, chin down */
const RELAXED_BODY = { support: 'L', spine: { sideBend: ['left', 0.35], twist: ['right', 0.35] }, pelvis: 8, shoulders: -6, neck: { yaw: 8 }, head: { yaw: 10, pitch: -6 } };
/** the relaxed stand on one cast: the free right leg `[yaw, pitch, roll]` + knee, and each arm's yaw — the far (left)
 * arm hanging, straight and a little back; the near (right, the three-quarter camera's side) arm curved, the elbow
 * bent 45° with the forearm carried forward, so one arm reads straight and one bent at game size */
const relaxed = ([y, p, r], knee, yawL, yawR) => ({ ...RELAXED_BODY, hipR: { yaw: y, pitch: p, roll: r }, kneeR: knee, shL: { yaw: yawL, pitch: -8, roll: 0 }, elbowL: 12, shR: { yaw: yawR, pitch: 12, roll: 0 }, elbowR: 45 });

// Both feet plant on either core. The rig measures stance against hip width
// and stagger against leg length. Keep the same intent on any physique.
const proud = {
  support: 'both', stance: 1.86, stagger: -.12, crouch: .045,
  spine: { arch: .24, twist: ['left', .18] }, head: { pitch: 6, yaw: -7 },
  shL: { yaw: 2, pitch: -13 }, elbowL: 24, shR: { yaw: -2, pitch: -9 }, elbowR: 19,
};
const reserved = {
  support: 'both', stance: 1.04, stagger: .08, crouch: .045, heelL: -6,
  spine: { curl: .24, twist: ['right', .34], sideBend: ['right', .16] },
  shoulders: 5, pelvis: -5, neck: { yaw: -9 }, head: { pitch: -13, yaw: -12 },
  shL: { yaw: 0, pitch: 8 }, elbowL: 18, shR: { yaw: 0, pitch: -6 }, elbowR: 12,
};

/**
 * The preset stands, per cast body. Frame: +x is the figure's RIGHT, +y front, +z up; `shX` / `hipX` are the raw
 * swivels `{ yaw, pitch, roll }` in degrees, hinges in degrees. The free leg (the one `support` does not plant) is
 * placed so its sole rests on the floor, its toe a little forward and out; each arm takes the most inward yaw whose
 * hand and forearm clear the torso and the thighs — the hanging left arm by 2 cm, the bent right arm by 5 cm (about
 * 8 px at 256 px, the size the stand must read at).
 *   relaxed      RELAXED_BODY on the free knee, the left arm hanging, the right curved (no hand rests on anything):
 *                one entry per hero cast and per figure cast, so the default stand of every cast word is clear of the
 *                body at its baseline.
 *   hand-on-hip  the mirror stance (weight on the right), the right hand at the side of the waist with the elbow out
 *                and back, the mitten lying forward over the hip bone (the rig has no wrist); the left arm hangs.
 *   guard        a ready stance: soft knees (crouch), bladed with the left side leading, the rear right foot back and out
 *                on its toe with the heel up, its knee over the line from its hip to its foot seen from the front (neither
 *                knock-kneed nor bowed), chin down, the fists up and apart — the lead fist forward before the left of the
 *                chin, the rear fist under the right jaw — so the two forearms read as two with the chest between them.
 * A cast without its own entry wears the male values (the readout measures what they do on that body).
 */
export const GESTURE_PRESETS = deepFreeze({
  relaxed: {
    female: relaxed([7.3, 5, -20], 15, 7, -1), male: relaxed([6.9, 7, -14], 20, 0, 3),
    canonical: relaxed([-4, 10, 8.9], 25, 3, 1), heroic: relaxed([-4.5, 5.8, 13], 20, -1, 6), brute: relaxed([3.8, 10, -20], 25, -3, 10),
    lithe: relaxed([-4.5, 7, 13.5], 20, 4, -1), stout: relaxed([-4.5, 15, 6.6], 25, 3, 0), child: relaxed([-8.9, 10, 30], 25, 5, -9), chibi: relaxed([4.9, 15, 20], 25, 14, -24),
  },
  'hand-on-hip': {
    female: { support: 'R', spine: { sideBend: ['right', 0.25], twist: ['left', 0.3] }, pelvis: -8, shoulders: 6, neck: { yaw: -8 }, head: { yaw: -10, pitch: -6 },
      hipL: { yaw: -7.2, pitch: 5, roll: 20 }, kneeL: 15, shL: { yaw: -10, pitch: -4, roll: 0 }, elbowL: 14, shR: { yaw: -33.2, pitch: -33.2, roll: -57.8 }, elbowR: 113.5 },
    male: { support: 'R', spine: { sideBend: ['right', 0.25], twist: ['left', 0.3] }, pelvis: -8, shoulders: 6, neck: { yaw: -8 }, head: { yaw: -10, pitch: -6 },
      hipL: { yaw: -6.9, pitch: 7, roll: 14 }, kneeL: 20, shL: { yaw: -13, pitch: -4, roll: 0 }, elbowL: 14, shR: { yaw: -20.5, pitch: -40, roll: -46.2 }, elbowR: 110 },
  },
  guard: {
    female: { support: 'L', crouch: 0.2, pelvis: -12, spine: { twist: ['right', 0.3], curl: 0.1 }, hinge: 4, head: { pitch: -10 },
      hipR: { yaw: -0.7, pitch: 10, roll: -5 }, kneeR: 50, shL: { yaw: -12, pitch: 38.8, roll: 10.6 }, elbowL: 122.5, shR: { yaw: 11.8, pitch: 28, roll: -7.2 }, elbowR: 143.3 },
    male: { support: 'L', crouch: 0.2, pelvis: -12, spine: { twist: ['right', 0.3], curl: 0.1 }, hinge: 4, head: { pitch: -10 },
      hipR: { yaw: -4.1, pitch: 15, roll: 0 }, kneeR: 55, shL: { yaw: -12.5, pitch: 38.8, roll: 18.8 }, elbowL: 123.8, shR: { yaw: 12.8, pitch: 29.5, roll: -17.5 }, elbowR: 140 },
  },
  // ENGAGED: the stand a hero fights in with a weapon in hand (an action hero's combat, gameworld/levels.js POSE_LAYERS:
  // leaning in, the feet wide), the weapon arm carried low and out with the forearm forward, the point ahead and clear
  // of the body, the off hand open and out for balance; never a fist before the face
  engage: {
    female: { support: 'L', crouch: 0.14, pelvis: -10, spine: { twist: ['right', 0.22], curl: 0.06 }, hinge: 8, head: { pitch: -6 },
      hipR: { yaw: -1, pitch: 10, roll: -4 }, kneeR: 38, shL: { yaw: -16, pitch: 6, roll: 6 }, elbowL: 38, shR: { yaw: 14, pitch: 16, roll: 0 }, elbowR: 58 },
    male: { support: 'L', crouch: 0.14, pelvis: -10, spine: { twist: ['right', 0.22], curl: 0.06 }, hinge: 8, head: { pitch: -6 },
      hipR: { yaw: -3, pitch: 12, roll: -2 }, kneeR: 40, shL: { yaw: -16, pitch: 6, roll: 6 }, elbowL: 38, shR: { yaw: 14, pitch: 16, roll: 0 }, elbowR: 58 },
  },
  proud: { female: proud, male: proud },
  reserved: { female: reserved, male: reserved },
});
export const GESTURE_WORDS = ['rest', ...Object.keys(GESTURE_PRESETS)];

// ─── the pose words a gesture may use ──────────────────────────────────────
const DIR_WORDS = ['up', 'down', 'forward', 'back', 'left', 'right', 'outward', 'inward'];
const BEND_WORDS = ['straight', 'slight', 'half', 'bent', 'full'];
const SPINE_WORDS = { curl: 'amount', arch: 'amount', lean: ['forward', 'back'], sideBend: ['left', 'right'], twist: ['left', 'right'] };
/** Every key a gesture object takes: the vajra core's words and raw swivels, and the rig's stance channels. */
export const GESTURE_KEYS = ['support', 'crouch', 'spine', 'pelvis', 'hinge', 'shoulders', 'neck', 'head', 'glance', 'armL', 'armR', 'legL', 'legR', 'shL', 'shR', 'hipL', 'hipR', 'elbowL', 'elbowR', 'kneeL', 'kneeR', 'stance', 'stagger', 'heelL', 'heelR'];
/** Every word a door clip's key takes: the stand's, the rig's heel and lift channels, and the jaw chain on a head that
 * has one. */
export const CLIP_KEYS = [...GESTURE_KEYS, 'lift', 'jaw', 'facing'];
/** The hand's words, on a hero whose hand has a wrist and digits (the structured core, hero-hand.js): `wristL` / `wristR`
 * (flex, or { flex, deviation, twist }, degrees) and `fingersL` / `fingersR` (a curl in degrees over the relaxed rest,
 * a curl per digit, a hand word, a HAND SHAPE (hero-digits.js: crane beak, tiger claw … solved on the hero's own rig,
 * withHandShapes), or a digit joint by joint, the wider hand's object). */
export const HAND_KEYS = ['wristL', 'wristR', 'fingersL', 'fingersR'];
export const HAND_WORDS = Object.keys(HAND_POSES);
/** Words the pose language knows that move nothing on this rig (said by name when refused). */
const INERT = { wristL: "the streamlined hand is rigid on the forearm (no wrist; the structured core's has one)", wristR: "the streamlined hand is rigid on the forearm (no wrist; the structured core's has one)", fingersL: "the streamlined hand has no fingers (the structured core's has five)", fingersR: "the streamlined hand has no fingers (the structured core's has five)", weight: 'the rig has no sideways root shift', twist: "the spine's twist is spine.twist", lift: 'a gesture stands on the floor' };
const DEEP = new Set(['spine', 'neck', 'head', 'shL', 'shR', 'hipL', 'hipR']);
const GLANCE_WORDS = ['left', 'right', 'ahead'];   // figure-posing's glance words

function directionErrors(v, label) {
  const one = (d) => (typeof d === 'string' ? DIR_WORDS.includes(d) : isObj(d) && ['x', 'y', 'z'].every((k) => d[k] === undefined || fin(d[k])) && ['x', 'y', 'z'].some((k) => fin(d[k]) && d[k] !== 0));
  const ok = Array.isArray(v) ? v.length > 0 && v.every((d) => typeof d === 'string' && DIR_WORDS.includes(d)) : one(v);
  return ok ? [] : [`${label}: a direction to aim the limb — ${DIR_WORDS.join(' / ')}, a list of them, or { x, y, z }`];
}
/** the ranges a gesture's numbers must sit in (degrees, or an amount 0 … 1), and a door clip's heel (degrees), lift
 * (metres, 0 … 1) and jaw (degrees, the jawOpen dial's 0 … 25): wide enough for any pose the rig solves, narrow enough
 * that a stray number (a 720° swivel, a curl of 1e6) is refused by name instead of minting a wild pose */
const RANGE = { girdle: 45, hinge: [-30, 90], look: 90, swivel: 180, heel: 90, lift: [0, 1], jaw: [0, 25], stance: [0.5, 3], stagger: [-1, 1], flex: 70, deviation: 30, twist: 90, curl: [-25, 100], joint: 120 };
const inRange = (x, [lo, hi]) => fin(x) && x >= lo && x <= hi;
/** a digit given joint by joint (the wider hand: station-loft-rig.js `fingers<S>` objects), its keys and numbers checked */
const WIDE_KEYS = { finger: ['curl', 'links', 'mcp', 'pip', 'dip', 'spread'], thumb: ['curl', 'links', 'cmc', 'toPalm', 'mcp', 'ip'] };
const wideDigitOk = (d, x) => isObj(x) && !Array.isArray(x) && Object.keys(x).length > 0 && Object.entries(x).every(([k, y]) => WIDE_KEYS[d === 'thumb' ? 'thumb' : 'finger'].includes(k)
  && (k === 'links' || (k === 'cmc' && Array.isArray(y)) ? Array.isArray(y) && y.length >= 1 && y.length <= (k === 'cmc' ? 2 : 3) && y.every((z) => inRange(z, [-RANGE.joint, RANGE.joint])) : inRange(y, [-RANGE.joint, RANGE.joint])));
const anglesErrors = (v, label, keys, lim) => (isObj(v) && Object.keys(v).length && Object.entries(v).every(([k, x]) => keys.includes(k) && inRange(x, [-lim, lim])) ? [] : [`${label}: { ${keys.join(', ')} } in degrees, each within ±${lim}`]);

/** Error strings for one gesture object (empty = valid) — or, with `clip` ({ jaw, face, expression }), one KEY of a door
 * clip, which takes the clip words besides (CLIP_KEYS), and on the anime head (`face`) the key's facial track: `face`,
 * read as `hero.expression` reads (a word, the channels or a list); elsewhere refused, pointing at /hero/expression only
 * on a head that takes one (`expression`). Form only; solvability is the rig's (the mint gate). */
function gestureObjectErrors(g, label, clip = null, hands = false) {
  const errs = [], KEYS = [...(clip ? CLIP_KEYS : GESTURE_KEYS), ...(hands ? HAND_KEYS : [])], noun = clip ? 'clip' : 'gesture';
  for (const [k, v] of Object.entries(g)) {
    const at = `${label}.${k}`;
    // a key's face: the anime head's expression, or the landmark head's (`western`: a word or its channels; its jaw is the
    // key's own `jaw`, the bone)
    if (clip && k === 'face') {
      if (clip.face) errs.push(...validateAnimeExpression(v, at));
      else if (clip.western) errs.push(...(v && typeof v === 'object' && 'jawOpen' in v ? [`${at}.jawOpen: the jaw is the key's own \`jaw\` (degrees), the jaw bone`] : westernExpressionErrors(v, at)));
      else errs.push(`${at}: a facial track is the anime or the landmark head's${clip.expression ? "; this head's face is /hero/expression" : ''}`);
      continue;
    }
    if (!KEYS.includes(k)) { errs.push(`${at}: ${INERT[k] ? `${INERT[k]}, so the ${noun} refuses it` : `not a ${noun} word`} (have ${KEYS.join(', ')})`); continue; }
    if (k === 'support') { const S = clip ? ['both', 'L', 'R', 'none'] : ['both', 'L', 'R']; if (!S.includes(v)) errs.push(`${at}: ${S.map((s) => `'${s}'`).join(' | ')} (the planted foot or feet${clip ? '; none: both free' : ''})`); }
    else if (k === 'crouch') { if (!(fin(v) && v >= 0 && v <= 1)) errs.push(`${at}: 0 (standing) … 1 (a deep squat)`); }
    else if (k === 'pelvis' || k === 'shoulders' || k === 'facing') { if (!inRange(v, [-RANGE.girdle, RANGE.girdle])) errs.push(`${at}: degrees, within ±${RANGE.girdle} (the girdle's turn)`); }
    else if (k === 'hinge') { if (!inRange(v, RANGE.hinge)) errs.push(`${at}: degrees, ${RANGE.hinge[0]} … ${RANGE.hinge[1]} (the trunk hinging over the hips)`); }
    else if (k === 'spine') {
      if (!isObj(v)) { errs.push(`${at}: { ${Object.keys(SPINE_WORDS).join(', ')} }`); continue; }
      for (const [s, x] of Object.entries(v)) {
        const want = SPINE_WORDS[s];
        if (!want) errs.push(`${at}.${s}: not a spine word (have ${Object.keys(SPINE_WORDS).join(', ')})`);
        else if (want === 'amount') { if (!inRange(x, [0, 1])) errs.push(`${at}.${s}: an amount (0 … 1)`); }
        else if (!(Array.isArray(x) && x.length === 2 && want.includes(x[0]) && inRange(x[1], [0, 1]))) errs.push(`${at}.${s}: [${want.map((w) => `'${w}'`).join(' | ')}, amount 0 … 1]`);
      }
    } else if (k === 'neck' || k === 'head') {
      // a clip's head and neck may AIM (a direction, as the hero's own `wave` does) as well as turn by angles
      if (!clip) errs.push(...anglesErrors(v, at, ['yaw', 'pitch', 'turn'], RANGE.look));
      else if ((isObj(v) && ['yaw', 'pitch', 'roll', 'turn'].some((a) => a in v) ? anglesErrors(v, at, ['yaw', 'pitch', 'turn'], RANGE.look) : directionErrors(v, at)).length) errs.push(`${at}: { yaw, pitch, turn } in degrees${isObj(v) && 'roll' in v ? ' (no roll; turn is the axial one)' : ''}, each within ±${RANGE.look}, or a direction to aim (${DIR_WORDS.join(' / ')}, a list of them, or { x, y, z })`);
    }
    else if (k === 'glance') { if (!(inRange(v, [-RANGE.look, RANGE.look]) || GLANCE_WORDS.includes(v))) errs.push(`${at}: ${GLANCE_WORDS.map((w) => `'${w}'`).join(' | ')} or degrees the neck and head turn (+ left), within ±${RANGE.look}`); }
    else if (/^(arm|leg)[LR]$/.test(k)) errs.push(...directionErrors(v, at));
    else if (/^(sh|hip)[LR]$/.test(k)) errs.push(...anglesErrors(v, at, ['yaw', 'pitch', 'roll'], RANGE.swivel));
    else if (k === 'stance') { if (!inRange(v, RANGE.stance)) errs.push(`${at}: the planted feet's spread, a multiple of the hip joints' own (1: each ankle under its hip), ${RANGE.stance[0]} … ${RANGE.stance[1]}`); }
    else if (k === 'stagger') { if (!inRange(v, RANGE.stagger)) errs.push(`${at}: + the left foot forward and the right back (a share of the leg's height, split between them), ${RANGE.stagger[0]} … ${RANGE.stagger[1]}`); }
    else if (k === 'wristL' || k === 'wristR') { if (!(inRange(v, [-RANGE.flex, RANGE.flex]) || (isObj(v) && Object.keys(v).length && Object.entries(v).every(([a, x]) => ['flex', 'deviation', 'twist'].includes(a) && inRange(x, [-RANGE[a], RANGE[a]]))))) errs.push(`${at}: degrees of flex (+ the back of the hand up), within ±${RANGE.flex}, or { flex, deviation, twist } (+ toward the thumb within ±${RANGE.deviation}, + palm down within ±${RANGE.twist})`); }
    else if (k === 'fingersL' || k === 'fingersR') { if (!(inRange(v, RANGE.curl) || HAND_WORDS.includes(v) || HAND_SHAPE_WORDS.includes(v) || (isObj(v) && Object.keys(v).length && Object.entries(v).every(([d, x]) => DIGITS.includes(d) && (inRange(x, RANGE.curl) || wideDigitOk(d, x)))))) errs.push(`${at}: a hand word (${HAND_WORDS.join(', ')}), a hand shape (${HAND_SHAPE_WORDS.join(', ')}), degrees of curl over the relaxed hand (${RANGE.curl[0]} … ${RANGE.curl[1]}, + closing), or { ${DIGITS.join(', ')} } each in degrees or each joint its own (a finger { mcp, pip, dip, spread }, the thumb { cmc, toPalm, mcp, ip }; degrees over the relaxed hand, + closing, within ±${RANGE.joint})`); }
    else if (k === 'heelL' || k === 'heelR') { if (!inRange(v, [-RANGE.heel, RANGE.heel])) errs.push(`${at}: degrees the metatarsus turns about the toe base, within ±${RANGE.heel}`); }
    else if (k === 'lift') { if (!inRange(v, RANGE.lift)) errs.push(`${at}: metres the root rises off the floor, ${RANGE.lift[0]} … ${RANGE.lift[1]} (both feet free)`); }
    else if (k === 'jaw') { if (!clip.jaw) errs.push(`${at}: this head has no jaw bone (the landmark head has one; the anime head's mouth is /hero/expression), so the clip refuses it`); else if (!inRange(v, RANGE.jaw)) errs.push(`${at}: degrees the jaw opens, ${RANGE.jaw[0]} … ${RANGE.jaw[1]} (the jawOpen dial's range)`); }
    else if (!(BEND_WORDS.includes(v) || (fin(v) && v >= 0 && v <= 150))) errs.push(`${at}: a bend word (${BEND_WORDS.join(', ')}) or degrees 0 … 150`);
  }
  return errs;
}

/** Error strings for a hero `gesture` (empty = valid): a word, an object of pose words, or a list of either. */
export function validateGesture(gesture, label = 'gesture', { hands = false } = {}) {
  if (gesture === undefined || gesture === null) return [];
  if (isSwing(gesture)) return [];   // a swing word (hero-swing.js): the stand is its ready key, the swing its clip
  if (isShowcase(gesture)) return [];   // a showcase word (hero-aura.js): the stand is the pose's hit, held
  const items = Array.isArray(gesture) ? gesture : [gesture];
  if (!items.length) return [`${label}: a gesture word (${GESTURE_WORDS.join(', ')}), an object of pose words, or a list of them`];
  const errs = [];
  items.forEach((it, i) => {
    const at = Array.isArray(gesture) ? `${label}[${i}]` : label;
    if (typeof it === 'string') { if (isSwing(it)) errs.push(`${at}: a swing word ('${it}') stands alone, not in a list`); else if (isShowcase(it)) errs.push(`${at}: a showcase word ('${it}') stands alone, not in a list`); else if (!GESTURE_WORDS.includes(it)) errs.push(`${at}: unknown gesture word '${it}' (${GESTURE_WORDS.join(', ')}; a swing: ${SWING_WORDS.join(', ')}; or an object of pose words: ${GESTURE_KEYS.join(', ')})`); }
    else if (isObj(it)) errs.push(...gestureObjectErrors(it, at, null, hands));
    else errs.push(`${at}: a gesture word (${GESTURE_WORDS.join(', ')}) or an object of pose words`);
  });
  return errs;
}

/** A door clip's name: a word (it names the GLB animation `<figure>:<name>`, the page's ?clip= and a patch path). */
const CLIP_NAME_RE = /^[A-Za-z][A-Za-z0-9_-]{0,31}$/;
/** a designed duration's range (seconds): a quarter second (a snap) to a minute (a long idle) */
const CLIP_SECONDS = [0.25, 60];
/** Error strings for a hero's `clips` (empty = valid): `{ <name>: [keys] | { seconds, keys } | false }`, each key an
 * object of pose words (CLIP_KEYS; `jaw` only when the head has a jaw bone); on the anime head (`face`) a key may carry
 * `face` and a clip its `seconds`, elsewhere both refuse by name (`expression`: the head takes /hero/expression, which the
 * refusal points at). A channel a worn piece adds (`channels`: the wings') takes its degrees. `gesture` is the stand's and
 * refuses here. Another head's refusals read as before the anime forms:
 * an object that names neither `keys` nor `seconds` is refused as a list. */
export function validateHeroClips(clips, { animeFlow = false, jaw = false, face = false, western = false, expression = false, hands = false, channels = [] } = {}, label = 'clips') {
  if (clips === undefined || clips === null) return [];
  if (!isObj(clips)) return [`${label}: { <name>: [keys]${face ? ' | { seconds, keys }' : ''} | false } — each key an object of pose words (${CLIP_KEYS.join(', ')})`];
  const errs = [];
  const keyErrors = (keys, at, name, form) => {
    if (!Array.isArray(keys) || !keys.length) return [form ? `${at}: a list of keys, each an object of pose words` : `${at}: a list of keys, each an object of pose words — or false to remove the hero's own clip of that name (remove /hero/clips/${name} drops a door clip)`];
    // (a channel a worn piece adds, `channels` (outfit-plan.js pieceChannels: the wings'), its degrees, the rest the pose's words)
    const own = (k, at) => Object.entries(k).filter(([n]) => channels.includes(n)).flatMap(([n, v]) => (Number.isFinite(v) && Math.abs(v) <= 180 ? [] : [`${at}.${n}: the degrees the piece's channel turns, −180 … 180`]));
    const bare = (k) => (channels.length ? Object.fromEntries(Object.entries(k).filter(([n]) => !channels.includes(n))) : k);
    return keys.flatMap((k, i) => (isObj(k) ? [...own(k, `${at}[${i}]`), ...gestureObjectErrors(bare(k), `${at}[${i}]`, { jaw, face, western, expression }, hands)] : [`${at}[${i}]: a key is an object of pose words (${CLIP_KEYS.join(', ')})`]));
  };
  for (const [name, keys] of Object.entries(clips)) {
    const at = `${label}.${name}`;
    if (name === GESTURE_CLIP) errs.push(`${at}: the stand's clip — set /hero/gesture (${Object.keys(GESTURE_PRESETS).join(', ')}, pose words or a list; 'rest' for none); a door clip cannot replace or remove it`);
    else if (!CLIP_NAME_RE.test(name)) errs.push(`${at}: a clip name is a word of up to 32 letters, digits, '_' or '-', starting with a letter`);
    else if (keys === false) continue;
    else if (isObj(keys) && (face || 'keys' in keys || 'seconds' in keys)) {
      // the clip with its designed duration: `{ seconds, keys }` (the anime hero's; `{ keys }` alone is the list)
      for (const k of Object.keys(keys)) if (k !== 'seconds' && k !== 'keys' && k !== 'gust') errs.push(`${at}.${k}: a clip is [keys] or { seconds, keys }`);
      if (keys.gust !== undefined) {
        if (!face || !animeFlow) errs.push(`${at}.gust: requires animeFlow on an anime hero`);
        if (!Array.isArray(keys.gust) || keys.gust.length !== 3 || !keys.gust.every(fin) || !(Math.hypot(...keys.gust) <= 8))
          errs.push(`${at}.gust: [x, y, z] with peak speed at most 8 m/s`);
      }
      if (keys.seconds !== undefined) {
        if (!face) errs.push(`${at}.seconds: a designed duration is the anime hero's (head: 'anime'); this hero's clips play one second in an export and three on the World page`);
        else if (!inRange(keys.seconds, CLIP_SECONDS)) errs.push(`${at}.seconds: the clip's length in seconds, ${CLIP_SECONDS[0]} … ${CLIP_SECONDS[1]}`);
      }
      errs.push(...keyErrors(keys.keys, `${at}.keys`, name, true));
    } else errs.push(...keyErrors(keys, at, name, false));
  }
  return errs;
}

/** The preset entry a cast wears: its own when the preset has one (a cast word), else the male. */
/**
 * THE STRUCTURED CORE'S STANDS (hero-form.js HERO_CORES): its legs converge at rest (the knee inside the hip), so the
 * presets' free-leg swivels, tuned on the cast's splayed rest, would cross the free knee in front of the support leg and
 * draw the ready stance with its feet together. The stand owns its base instead: both feet planted where the STANCE
 * (spread, a multiple of the hip joints' own) and the STAGGER (+ the left foot forward) put them, the free side's heel
 * raised so its knee softens (a heel's degrees turn the metatarsus about the toe base: negative lifts the heel off the floor,
 * the ball stays down), a little crouch to let the heel rise. The preset's body, arms and head are kept; its
 * free-leg words go.
 *   relaxed      close-set feet, the free right foot a little forward on a soft knee
 *   hand-on-hip  its mirror: the free left foot forward
 *   guard        a fighter's base: feet about twice the hip spread, bladed with the left leading, the rear heel up, the
 *                hands closed in fists (the structured core's hand has digits)
 *   engage       the armed stand: the fighter's base a little narrower and higher, the hands as the grip leaves them
 */
export const STRUCTURED_STANDS = deepFreeze({
  relaxed: { free: 'R', legs: { support: 'both', stance: 1.3, stagger: -0.1, heelR: -10, crouch: 0.04 } },
  'hand-on-hip': { free: 'L', legs: { support: 'both', stance: 1.35, stagger: 0.1, heelL: -10, crouch: 0.04 } },
  guard: { free: 'R', legs: { support: 'both', stance: 2, stagger: 0.34, heelR: -28, crouch: 0.32 }, hands: { fingersL: 'fist', fingersR: 'fist' } },
  engage: { free: 'R', legs: { support: 'both', stance: 1.8, stagger: 0.3, heelR: -18, crouch: 0.22 } },
});
/** a swing's base on the structured core (layered.js heroPlanOf): feet a little wider than the hips and the left ahead, the
 * knees always soft enough to reach them */
export const STRUCTURED_SWING_BASE = Object.freeze({ stance: 1.45, stagger: 0.18, crouch: 0.12 });
/** a preset stand's entry with the structured core's base in place of its free leg (STRUCTURED_STANDS) */
function structuredStand(word, entry) {
  const S = STRUCTURED_STANDS[word]; if (!S) return entry;
  const { [`hip${S.free}`]: _h, [`knee${S.free}`]: _k, [`leg${S.free}`]: _l, ...kept } = entry;
  return { ...kept, ...S.legs, ...(entry.crouch && S.legs.crouch ? { crouch: Math.max(entry.crouch, S.legs.crouch) } : {}), ...(S.hands || {}) };
}
const castEntry = (preset, cast) => (typeof cast === 'string' && Object.hasOwn(preset, cast) ? preset[cast] : preset.male);

/** A gesture → the stand's pose words for `cast`, or null (`rest`, or nothing given). A list resolves left → right:
 * a later entry's keys win, the nested words (spine, neck, head, the raw swivels) merge one level deep. */
export function resolveGesture(gesture, cast, { core } = {}) {
  if (gesture === undefined || gesture === null || isShowcase(gesture)) return null;   // (a showcase's stand is its own: showcaseStand)
  let pose = null;
  for (const it of Array.isArray(gesture) ? gesture : [gesture]) {
    if (it === 'rest') { pose = null; continue; }
    const add = typeof it === 'string' ? (core === 'structured' ? structuredStand(it, castEntry(GESTURE_PRESETS[it], cast)) : castEntry(GESTURE_PRESETS[it], cast)) : it;
    pose = pose || {};
    for (const [k, v] of Object.entries(add)) pose[k] = DEEP.has(k) && isObj(v) && isObj(pose[k]) ? { ...pose[k], ...v } : v;
  }
  return pose && Object.keys(pose).length ? clone(pose) : null;
}

/** A plan with the stand added as the FIRST clip (`gesture: [pose]`); the plan untouched when there is none. */
export function withGestureClip(plan, pose) {
  if (!pose || !plan?.rig) return plan;
  const { [GESTURE_CLIP]: _old, ...rest } = plan.clips || {};
  return { ...plan, clips: { [GESTURE_CLIP]: [pose], ...rest } };
}

/** a door clip's keys: the list, or the `keys` of `{ seconds, keys }` */
const doorKeys = (clip) => (Array.isArray(clip) ? clip : clip?.keys);
/** a door key as the rig reads it: its pose words, without its facial track */
const poseOf = (k) => { if (!isObj(k) || !('face' in k)) return k; const { face: _f, ...pose } = k; return pose; };
/** A plan with the door's CLIPS (hero.clips) merged over its own: a name it has replaced in place, a new one after it,
 * `false` removing one of its own (refused, naming them, when it has none of that name); the plan untouched when there
 * are none. A `{ seconds, keys }` clip merges its keys; a key's `face` stays with the record (the rig never reads it; the
 * export draws it). The stand is added after (withGestureClip). */
export function withHeroClips(plan, clips) {
  if (!clips || !plan?.rig || !Object.keys(clips).length) return plan;
  const out = { ...(plan.clips || {}) };
  for (const [name, clip] of Object.entries(clips)) {
    if (clip !== false) {
      out[name] = clone(doorKeys(clip).map(poseOf));
      // As the pelvis turns over fixed toes the far hip needs a little
      // more reach. Ease the knees with the turn, unless the key already
      // directs the stance. Crouch scales with leg length on the rig.
      for (const p of out[name]) if (p.facing && (p.support ?? 'both') === 'both'
        && !p.lift && p.crouch === undefined && p.stance === undefined && p.stagger === undefined) {
        p.crouch = .024 * (p.facing / 45) ** 2;
      }
      continue;
    }
    if (!Object.hasOwn(out, name)) throw new Error(`clips.${name}: false removes one of the hero's own clips (${Object.keys(plan.clips || {}).join(', ')}); it has no '${name}'`);
    delete out[name];
  }
  return { ...plan, clips: out };
}

/**
 * The anime hero's own clips' DESIGNED DURATIONS (seconds a cycle), timed as an animator times them: the stand's one key
 * holds (a second, played as a hold); a breathing idle takes one breath in four seconds (about 15 breaths a minute at
 * rest); a walk cycle is two steps, and 120 steps a minute puts the cycle at a second; the wave (hero-form.js ANIME_WAVE)
 * raises the hand, strokes out and back twice and lowers it, a third of a second a key.
 */
export const ANIME_CLIP_SECONDS = Object.freeze({ gesture: 1, idle: 4, walk: 1, wave: 2 });
// Two breaths per loop. Times are seconds, drift is a fraction of half hip
// width. The head leads the turn, then the shoulders and elbow settle.
const IDLES = {
  relaxed:  { at: 1.5, hold: 1.5, yaw: -23, nod: 4, drift: .18, breath: .085, flex: 7 },
  proud:    { at: 3,   hold: 2,   yaw:  17, nod: 3, drift: .09, breath: .115, flex: 3 },
  reserved: { at: 4.5, hold: .75, yaw:  13, nod: -5, drift: -.12, breath: .055, flex: 5 },
};
const IDLE_SECONDS = ANIME_CLIP_SECONDS.idle * 2;
const easeIn = t => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, t)))) / 2;

export function withAnimeIdle(plan, hero, stand) {
  const word = heroGesture(hero);
  if (!plan.clips?.idle || stand?.support !== 'both' || typeof word !== 'string' || !Object.hasOwn(IDLES, word)
    || hero.gear?.left || hero.gear?.right || Object.hasOwn(hero.clips ?? {}, 'idle')) return plan;
  const { at, hold, yaw, nod, drift, breath, flex } = IDLES[word];
  const width = plan.rig.joints.hip$S.at[0];
  const turn = t => easeIn((t - at) / .5) - easeIn((t - at - .5 - hold) / 1);
  const idle = Array.from({ length: 32 }, (_, i) => {
    const t = i * IDLE_SECONDS / 32;
    const air = (1 - Math.cos(Math.PI * t / 2)) / 2;
    const load = drift * easeIn((t - at + 1) / 1.75) * easeIn((IDLE_SECONDS - t) / 2);
    const look = turn(t), follow = turn(t - .25);
    return {
      ...stand, shift: { x: width * load }, crouch: stand.crouch + .025 * Math.abs(load) - .004 * air,
      spine: { ...stand.spine, arch: (stand.spine.arch ?? 0) + air * breath },
      shoulders: (stand.shoulders ?? 0) + follow * yaw * .15,
      neck: { ...stand.neck, yaw: (stand.neck?.yaw ?? 0) + look * yaw * .35 },
      head: { ...stand.head, yaw: stand.head.yaw + look * yaw * .65, pitch: stand.head.pitch + look * nod - air * 1.5 },
      shL: { ...stand.shL, pitch: stand.shL.pitch - air * 2 },
      shR: { ...stand.shR, pitch: stand.shR.pitch - air * 2 + follow * 2 },
      elbowR: stand.elbowR + flex * follow,
    };
  });
  return { ...plan, clips: { ...plan.clips, idle } };
}
/** Every clip's designed duration on the ANIME hero (null on any other: its clips play one second in an export and three
 * on the World page): `{ <name>: seconds }` over the recipe's clips — the door clip's own `seconds`, else the hero's own
 * clip's (ANIME_CLIP_SECONDS), else half a second a key (a second at least). */
export function heroClipSeconds(hero, clips) {
  if (hero?.head !== 'anime' || !clips) return null;
  return Object.fromEntries(Object.entries(clips).map(([name, keys]) => {
    const door = hero.clips && Object.hasOwn(hero.clips, name) ? hero.clips[name] : null;
    if (name === 'idle' && !door && hero.animeStyleResolved?.idleVersion === 1 && keys[0]?.shift) return [name, IDLE_SECONDS];
    return [name, isObj(door) && fin(door.seconds) ? door.seconds : Object.hasOwn(ANIME_CLIP_SECONDS, name) ? ANIME_CLIP_SECONDS[name] : Math.max(1, 0.5 * keys.length)];
  }));
}
/** Every clip's duration on a hero whose CLOTH FLOWS (hero-cloth.js, the hero laws 23), whatever its head: its cloth's
 * swing is baked for one duration, so the World page and an export must play each clip over that same one. A clip that
 * carries its seconds keeps them (`seconds`: the anime hero's, a gait's); a hero's own clip (keys) takes the anime hero's
 * rule (heroClipSeconds); a compiled clip (a function: a swing, a ride, a stance) one second, as an export plays one. An
 * act's clip keeps its own clock (its `act.seconds`), never stamped. → `{ <name>: seconds }` */
export function clothClipSeconds(hero, clips, seconds = null) {
  return Object.fromEntries(Object.entries(clips || {}).filter(([, c]) => !(typeof c === 'function' && c.act)).map(([name, c]) => {
    if (seconds?.[name] > 0) return [name, seconds[name]];
    if (typeof c === 'function') return [name, 1];
    const door = hero?.clips && Object.hasOwn(hero.clips, name) ? hero.clips[name] : null;
    return [name, isObj(door) && fin(door.seconds) ? door.seconds : Object.hasOwn(ANIME_CLIP_SECONDS, name) ? ANIME_CLIP_SECONDS[name] : Math.max(1, 0.5 * c.length)];
  }));
}
/** Every clip's FACIAL TRACK as the door gave it: `{ <name>: [channels | null per key] }` over the recipe's clips — a door
 * key's `face` resolved as `hero.expression` is (anime-head resolveAnimeExpression: `{ blink, smile, open, brow }`),
 * null where a key carries none (the authored face holds) and for every key of the hero's own clips. */
export function heroClipFaces(hero, clips) {
  return Object.fromEntries(Object.entries(clips || {}).map(([name, keys]) => {
    const door = hero?.clips && Object.hasOwn(hero.clips, name) ? doorKeys(hero.clips[name]) : null;
    // (the landmark head's channels, western-face-rig.js, and the relational head's, which weighs the same:
    // relational-face-rig.js; the anime head its own)
    const resolve = ['landmark', 'relational'].includes(hero?.head ?? 'landmark') ? resolveWesternExpression : resolveAnimeExpression;
    // (a compiled motion clip, hero-motion.js locomotionClips: a function, no keys; it holds the authored face)
    if (!Array.isArray(keys)) return [name, [null]];
    return [name, keys.map((_, i) => { const f = door?.[i]?.face; return f === undefined || f === null ? null : resolve(f); })];
  }));
}

/** The word a gesture reads as in the readout: the word, the words of a list joined by '+', 'data' for an object. */
export const gestureWord = (g) => (g === undefined || g === null ? null : (Array.isArray(g) ? g : [g]).map((x) => (typeof x === 'string' ? x : 'data')).join('+'));

// ─── the stand on a compiled mesh ──────────────────────────────────────────
/** The stand a rigged recipe holds: its `gesture` clip's key, resolved as the clip preview resolves it; else null. The
 * caller keys it on a HERO (the World resolver: a hero-door row); a plan's own clip of that name is just a clip. */
/** a SHOWCASE word as the stand (hero-aura.js AURAS; `<name>Left` its mirror): the pose the character strikes to be
 * looked at, its hit held (a bible's cover, a select screen, a live demo). Its stand is solved on the rig, not written in
 * the stand's pose words, so it rides no `gesture` clip: `showcaseStand` gives it to the render. */
export const isShowcase = (g) => typeof g === 'string' && AURA_NAMES.includes(g);
/** A showcase hero's stand: the pose's hit on the rig (its hands on the body's own surfaces when `mesh` and `skin` are
 * given), as rigNodesAt takes it; null for any other stand. */
export function showcaseStand(hero, R, { mesh = null, skin = null } = {}) {
  if (!isShowcase(hero?.gesture)) return null;
  const A = heroAura(hero.gesture, R, { body: mesh ? auraBody(R, mesh, skin) : null });
  return A.clip.fn(1);
}
/** A layered hero's manifest standing in a showcase instead (in memory: a lineup's member, a portrait): its stand's clip
 * dropped so the showcase is the stand the render reads (showcaseStand). Any other manifest, or word, as it is. */
export function asShowcase(m, word) {
  if (!m?.hero || !m.recipe || !isShowcase(word)) return m;
  const { [GESTURE_CLIP]: _g, ...clips } = m.recipe.clips || {};
  return { ...m, hero: { ...m.hero, gesture: word }, recipe: { ...m.recipe, clips } };
}
export function standPose(recipe, R) {
  const keys = recipe?.rig && recipe.clips?.[GESTURE_CLIP];
  if (!Array.isArray(keys) || !keys.length) return null;
  return layeredClip(keys, R)(0);
}

/**
 * The parts riding one bone RIGIDLY (every vertex wholly bound to it) — for `head`, the face, the cranium, the ears, the
 * hair, the eyes, the brows and lashes. The stand lights them in their own frame (station-loft-shade.js
 * layeredShadingNormals `rigid`), so a turned or nodded head keeps the shadow shapes it has at rest, as the rig pack
 * carries them. A Set in mesh order; empty when the rig has no such bone.
 */
export function rigidParts(mesh, skin, R, bone = 'head') {
  const bi = R.bones.findIndex((b) => b.id === bone); const on = new Set(), off = new Set(); if (bi < 0) return on;
  mesh.provenance.forEach((p, vi) => { const J = skin.joints[vi], W = skin.weights[vi]; let w = 0; for (let k = 0; k < 4; k++) if (J[k] === bi) w += W[k]; (w >= 1 - 1e-9 ? on : off).add(p.part); });
  for (const p of off) on.delete(p);
  return on;
}

/**
 * A compiled layered mesh skinned at `pose` (bindLayered → rigNodesAt → boneFrames → skinLayered): the same mesh,
 * same topology, its vertices posed. `rig` reuses an already validated rig and binding `{ R, skin }`. A sliced recipe's
 * CORRECTIVES (the realistic body's, body-relational-correctives.js) are added to the rest by the weights the pose drives
 * before it is skinned, as an engine's blend shapes are; a recipe without them skins its rest as it is.
 * Optional lumbar:true carries fitted waist layers along the same bend after skinning.
 */
export function poseLayered(mesh, recipe, pose, { lumbar = false, R = validateRig(recipe.rig), skin = bindLayered(mesh, recipe, R) } = {}) {
  const { nodes, report } = rigNodesAt(R, pose), rest = correctiveRest(mesh, recipe, nodes);
  const bones = boneFrames(R, R.joints, nodes);
  const vertices = skinLayered({ ...mesh, vertices: rest }, skin, bones);
  if (lumbar) {
    const body = { ...mesh, joints: R.joints, indices: R.boneIndex }, frame = { vertices, bones };
    const bent = lumbarTransition({ ...body, vertices: rest }, frame);
    if (bent !== vertices) return { mesh: { ...mesh, vertices: bent, lumbarNormals: waistNormals(body, frame, bent) }, nodes, report };
  }
  return { mesh: { ...mesh, vertices }, nodes, report };
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => dmath.hypot(a[0], a[1], a[2]);
const RAY = [0.8726, 0.3313, 0.3589];   // a skewed parity ray (no axis-aligned degeneracies; station-loft-head insidePart's)
function inside(tris, q) {
  let c = 0;
  for (const [A, B, C] of tris) {
    const e1 = sub(B, A), e2 = sub(C, A); const p = cross(RAY, e2); const det = dot(e1, p); if (Math.abs(det) < 1e-14) continue;
    const tv = sub(q, A); const u = dot(tv, p) / det; if (u < 0 || u > 1) continue; const qq = cross(tv, e1); const v = dot(RAY, qq) / det; if (v < 0 || u + v > 1) continue;
    if (dot(e2, qq) / det > 0) c++;
  }
  return c % 2 === 1;
}
/** distance from p to triangle abc (the closest-point regions) */
function distTri(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a); const d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return len(ap);
  const bp = sub(p, b); const d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return len(bp);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return len(sub(p, [a[0] + ab[0] * v, a[1] + ab[1] * v, a[2] + ab[2] * v])); }
  const cp = sub(p, c); const d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return len(cp);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return len(sub(p, [a[0] + ac[0] * w, a[1] + ac[1] * w, a[2] + ac[2] * w])); }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return len(sub(p, [b[0] + (c[0] - b[0]) * w, b[1] + (c[1] - b[1]) * w, b[2] + (c[2] - b[2]) * w])); }
  const den = 1 / (va + vb + vc); const v = vb * den, w = vc * den; return len(sub(p, [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w]));
}

/** The parts a placed hand must stay out of (the trunk and thighs, and the neck and head a raised fist can reach: the
 * anime head's face shell, the landmark head's jaw, the bare form's head), and the parts that carry the hand. */
export const CLEARANCE_BODY = ['torso', 'bustL', 'bustR', 'thighL', 'thighR', 'neck', 'face', 'cranium', 'jaw', 'head'];
export const CLEARANCE_HANDS = ['handL', 'foreArmL', 'handR', 'foreArmR', ...['thumb', 'index', 'middle', 'ring', 'little'].flatMap((d) => [`${d}L`, `${d}R`])];   // the structured core's digits too (hero-hand.js)

/**
 * The posed hand and forearm against the torso, the bust and the thighs: per pair `'<hand>→<body>'` that sinks
 * DEEPER than it does at rest (the limb segments already overlap where they join), `{ inside, depthMm, restDepthMm }`
 * — the vertices inside and the deepest one's distance to the body part's surface — and `worstMm` over them (0 when
 * clear). `vertices` is the posed mesh's (poseLayered); the rest is `mesh.vertices`. Parts the mesh lacks are skipped.
 */
export function gestureClearance(mesh, vertices, { hands = CLEARANCE_HANDS, body = CLEARANCE_BODY } = {}) {
  const partOfV = mesh.provenance.map((p) => p.part);
  const vertsOf = new Map(); partOfV.forEach((p, i) => { let a = vertsOf.get(p); if (!a) vertsOf.set(p, a = []); a.push(i); });
  const facesOf = new Map(); mesh.faces.forEach((t, fi) => { const p = partOfV[t[0]]; let a = facesOf.get(p); if (!a) facesOf.set(p, a = []); a.push(fi); });
  const probe = (V, A, B) => {
    const tris = facesOf.get(B).map((fi) => mesh.faces[fi].map((vi) => V[vi]));
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const t of tris) for (const p of t) for (let k = 0; k < 3; k++) { if (p[k] < lo[k]) lo[k] = p[k]; if (p[k] > hi[k]) hi[k] = p[k]; }
    let n = 0, depth = 0;
    for (const vi of vertsOf.get(A)) {
      const q = V[vi]; if (q[0] < lo[0] || q[0] > hi[0] || q[1] < lo[1] || q[1] > hi[1] || q[2] < lo[2] || q[2] > hi[2]) continue;
      if (!inside(tris, q)) continue;
      n++; let d = Infinity; for (const [a, b, c] of tris) d = Math.min(d, distTri(q, a, b, c)); if (d > depth) depth = d;
    }
    return { n, depth };
  };
  const pairs = {}; let worst = 0;
  for (const A of hands) {
    if (!vertsOf.has(A)) continue;
    for (const B of body) {
      if (!facesOf.has(B)) continue;
      const now = probe(vertices, A, B); if (!now.n) continue;
      const was = probe(mesh.vertices, A, B);
      if (now.n <= was.n && now.depth <= was.depth + 1e-6) continue;
      const mm = (x) => Math.round(x * 10000) / 10 + 0;   // tenths of a millimetre, never −0
      pairs[`${A}→${B}`] = { inside: now.n, depthMm: mm(now.depth), restDepthMm: mm(was.depth) };
      worst = Math.max(worst, mm(now.depth - was.depth));
    }
  }
  return { pairs, worstMm: worst };
}

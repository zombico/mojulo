/**
 * A STORY PLATE'S WORDS — what a slide's `plate` may say (matte-paint/story-plate.js paints it), read without the
 * painters, so a flow is checked (game/flow.js readSlides) without loading them.
 *
 * A figure or the crystal may name a CHARACTER of the game (`who`: 'hero' or a cast id; `wear`: one of the hero's
 * wardrobe skins; `view`: how it stands): the game settles the name to the character's own sketch (`ref`), and the
 * plate is painted with that character cut out of its figure, drawn as the game draws it, in the silhouette's place.
 * Where none can be cut out (no browser, no sketch), the silhouette stands.
 *
 * A plate may say its STAGE (PLATE_STAGES, story-cube.js): the ground its people stand on built in 3D from the
 * storybook cube and shot with them in it (story-stage.js), outside under the painted sky and far, inside a room of the
 * castle that is the whole picture. Absent, the painted ground, as it was.
 *
 * Pure.
 */
import { LANDMARK_KINDS } from './far-things.js';
import { STORY_STAGES } from './story-cube.js';

export const PLATE_HOURS = Object.freeze(['day', 'dawn', 'dusk', 'night', 'storm']);
export const PLATE_GROUNDS = Object.freeze(['meadow', 'sand', 'rock', 'none']);
export const FIGURES = Object.freeze(['exile', 'guard', 'wizard', 'prince']);
export const PLATE_GLOWS = Object.freeze(['amber', 'crystal']);
/** How a character of the game stands on a plate: the start screen's views (front-cards/loader.js SUBJECT_VIEWS). */
export const PLATE_VIEWS = Object.freeze(['front', 'three-quarter', 'profile', 'back-three-quarter']);
// a character of the game a plate names (`who`: 'hero' or a cast id), the wardrobe skin it wears (`wear`, the hero's),
// and the sketch the game settled it to (`ref`, game/flow-plates.js castPlates)
const WORD = /^[a-z][a-z0-9-]*$/, REF = /^[\w.:-]+$/;
/** The words a plate may say, and how many dragons a sky holds at most. */
export const PLATE_WORDS = Object.freeze({ keys: Object.freeze(['hour', 'far', 'ranks', 'sea', 'wood', 'ground', 'road', 'figure', 'dragons', 'crystal', 'glow', 'stage', 'seed']), dragons: 9, ranks: 3 });
/** Where a plate's people stand, built in 3D (story-cube.js): outside, its near ground under the painted sky; inside, the
 *  whole picture a room of the castle. */
export const PLATE_STAGES = Object.freeze(Object.keys(STORY_STAGES));

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
/** A slide's `plate`, read: its words checked, each defaulted. */
export function readPlate(v, at = 'plate') {
  const errors = [];
  if (!isObj(v)) return { errors: [`${at} is a painted picture in words: { hour, far?, ranks?, sea?, wood?, ground?, road?, figure?, dragons?, crystal?, glow?, seed? }`], plate: null };
  for (const k of Object.keys(v)) if (!PLATE_WORDS.keys.includes(k)) errors.push(`${at}.${k}: a plate says ${PLATE_WORDS.keys.join(', ')}`);
  const hour = v.hour ?? 'day';
  if (!PLATE_HOURS.includes(hour)) errors.push(`${at}.hour is one of ${PLATE_HOURS.join(', ')}`);
  let far = null;
  if (v.far !== undefined) {
    const F = typeof v.far === 'string' ? { kind: v.far } : v.far;
    if (!isObj(F) || !LANDMARK_KINDS.includes(F.kind)) errors.push(`${at}.far is a far thing: { kind: ${LANDMARK_KINDS.join(' | ')}, at?, size?, seed? }`);
    else {
      if (F.at !== undefined && !num(F.at, -1, 1)) errors.push(`${at}.far.at is where across, -1 (left) to 1 (right)`);
      if (F.size !== undefined && !num(F.size, 0.05, 0.95)) errors.push(`${at}.far.size is its height, a share of the plate's (0.05 to 0.95)`);
      far = { kind: F.kind, at: F.at ?? 0, size: F.size ?? 0.5, seed: Number.isInteger(F.seed) ? F.seed : 1 };
    }
  }
  let figure = null;
  if (v.figure !== undefined) {
    const G = typeof v.figure === 'string' ? { kind: v.figure } : v.figure;
    if (!isObj(G) || !FIGURES.includes(G.kind)) errors.push(`${at}.figure is a silhouette, or a character of the game standing in its place: { kind: ${FIGURES.join(' | ')}, at?, size?, who?, wear?, view? }`);
    else {
      if (G.at !== undefined && !num(G.at, -1, 1)) errors.push(`${at}.figure.at is where across, -1 to 1`);
      if (G.size !== undefined && !num(G.size, 0.03, 0.9)) errors.push(`${at}.figure.size is its height, a share of the plate's`);
      figure = { kind: G.kind, at: G.at ?? -0.4, size: G.size ?? 0.3, ...readCast(G, `${at}.figure`, errors) };
    }
  }
  let crystal = !!v.crystal;
  if (isObj(v.crystal)) crystal = { ...readCast(v.crystal, `${at}.crystal`, errors, false) };
  const ranks = v.ranks ?? 2, dragons = v.dragons ?? 0, ground = v.ground ?? 'meadow';
  if (!Number.isInteger(ranks) || ranks < 0 || ranks > PLATE_WORDS.ranks) errors.push(`${at}.ranks is 0 to ${PLATE_WORDS.ranks}`);
  if (!Number.isInteger(dragons) || dragons < 0 || dragons > PLATE_WORDS.dragons) errors.push(`${at}.dragons is 0 to ${PLATE_WORDS.dragons}`);
  if (!PLATE_GROUNDS.includes(ground)) errors.push(`${at}.ground is one of ${PLATE_GROUNDS.join(', ')}`);
  for (const k of ['sea', 'wood', 'road']) if (v[k] !== undefined && typeof v[k] !== 'boolean') errors.push(`${at}.${k} is true or false`);
  if (v.crystal !== undefined && typeof v.crystal !== 'boolean' && !isObj(v.crystal)) errors.push(`${at}.crystal is true or false, or { who }: a character of the game shut in it`);
  if (v.glow !== undefined && !PLATE_GLOWS.includes(v.glow)) errors.push(`${at}.glow is one of ${PLATE_GLOWS.join(', ')}`);
  if (v.seed !== undefined && !Number.isInteger(v.seed)) errors.push(`${at}.seed is a whole number`);
  if (v.stage !== undefined && !PLATE_STAGES.includes(v.stage)) errors.push(`${at}.stage is where its people stand, built in 3D: ${PLATE_STAGES.join(', ')}`);
  if (errors.length) return { errors, plate: null };
  return { errors, plate: { hour, far, ranks, sea: !!v.sea, wood: !!v.wood, ground, road: !!v.road, figure, dragons, crystal, glow: v.glow ?? null, ...(v.stage !== undefined ? { stage: v.stage } : {}), seed: v.seed ?? 1 } };
}


// a character named on a plate (see the header): only the words said are kept, so a plate that names none is as it was
function readCast(G, at, errors, standing = true) {
  const out = {};
  for (const k of Object.keys(G)) if (!(standing ? ['kind', 'at', 'size', 'who', 'wear', 'view', 'ref'] : ['who', 'ref']).includes(k)) errors.push(`${at}.${k}: ${standing ? 'a figure says kind, at, size, who, wear, view' : 'a crystal says who'}`);
  if (G.who !== undefined) { if (typeof G.who === 'string' && WORD.test(G.who)) out.who = G.who; else errors.push(`${at}.who is a character of the game: 'hero', or a cast member's id`); }
  if (G.wear !== undefined) { if (G.who === 'hero' && typeof G.wear === 'string' && WORD.test(G.wear)) out.wear = G.wear; else errors.push(`${at}.wear is one of the hero's wardrobe skins, worn by who: 'hero'`); }
  if (G.view !== undefined) { if (PLATE_VIEWS.includes(G.view)) out.view = G.view; else errors.push(`${at}.view is one of ${PLATE_VIEWS.join(', ')}`); }
  if (G.ref !== undefined) { if (typeof G.ref === 'string' && REF.test(G.ref)) out.ref = G.ref; else errors.push(`${at}.ref is the sketch the game settled its character to`); }
  return out;
}

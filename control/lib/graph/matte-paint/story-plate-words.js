/**
 * A STORY PLATE'S WORDS — what a slide's `plate` may say (matte-paint/story-plate.js paints it), read without the
 * painters, so a flow is checked (game/flow.js readSlides) without loading them.
 *
 * Pure.
 */
import { LANDMARK_KINDS } from './far-things.js';

export const PLATE_HOURS = Object.freeze(['day', 'dawn', 'dusk', 'night', 'storm']);
export const PLATE_GROUNDS = Object.freeze(['meadow', 'sand', 'rock', 'none']);
export const FIGURES = Object.freeze(['exile', 'guard', 'wizard', 'prince']);
export const PLATE_GLOWS = Object.freeze(['amber', 'crystal']);
/** The words a plate may say, and how many dragons a sky holds at most. */
export const PLATE_WORDS = Object.freeze({ keys: Object.freeze(['hour', 'far', 'ranks', 'sea', 'wood', 'ground', 'road', 'figure', 'dragons', 'crystal', 'glow', 'seed']), dragons: 9, ranks: 3 });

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
    if (!isObj(G) || !FIGURES.includes(G.kind)) errors.push(`${at}.figure is a silhouette: { kind: ${FIGURES.join(' | ')}, at?, size? }`);
    else {
      if (G.at !== undefined && !num(G.at, -1, 1)) errors.push(`${at}.figure.at is where across, -1 to 1`);
      if (G.size !== undefined && !num(G.size, 0.03, 0.9)) errors.push(`${at}.figure.size is its height, a share of the plate's`);
      figure = { kind: G.kind, at: G.at ?? -0.4, size: G.size ?? 0.3 };
    }
  }
  const ranks = v.ranks ?? 2, dragons = v.dragons ?? 0, ground = v.ground ?? 'meadow';
  if (!Number.isInteger(ranks) || ranks < 0 || ranks > PLATE_WORDS.ranks) errors.push(`${at}.ranks is 0 to ${PLATE_WORDS.ranks}`);
  if (!Number.isInteger(dragons) || dragons < 0 || dragons > PLATE_WORDS.dragons) errors.push(`${at}.dragons is 0 to ${PLATE_WORDS.dragons}`);
  if (!PLATE_GROUNDS.includes(ground)) errors.push(`${at}.ground is one of ${PLATE_GROUNDS.join(', ')}`);
  for (const k of ['sea', 'wood', 'road', 'crystal']) if (v[k] !== undefined && typeof v[k] !== 'boolean') errors.push(`${at}.${k} is true or false`);
  if (v.glow !== undefined && !PLATE_GLOWS.includes(v.glow)) errors.push(`${at}.glow is one of ${PLATE_GLOWS.join(', ')}`);
  if (v.seed !== undefined && !Number.isInteger(v.seed)) errors.push(`${at}.seed is a whole number`);
  if (errors.length) return { errors, plate: null };
  return { errors, plate: { hour, far, ranks, sea: !!v.sea, wood: !!v.wood, ground, road: !!v.road, figure, dragons, crystal: !!v.crystal, glow: v.glow ?? null, seed: v.seed ?? 1 } };
}


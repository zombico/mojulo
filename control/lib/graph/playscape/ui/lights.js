/**
 * COMPANION LIGHTS — a solo hero's companion that goes on the field as a LIGHT, never a member of a party: a fairy at the
 * hero's shoulder (gameworld characters.js `glow`). It follows the hero (the escort's trail, worlds/controllable/mind.js),
 * passes through what it meets and never fights, is in no battle and no party list, and is announced by nothing: it is
 * there, or it comes when its flag is set, and its light goes out when its leave flag is.
 *
 *   play.lights: [{ who, joins?: '<flag>', at?: '<spot>', leaves?: '<flag>' }]   (no joins: at the hero's side from the start)
 *
 * The same follow and the same flags as a party member's (party.js readMembers, memberCues: one machinery for whatever
 * follows the hero), under its own name: its cues `light-<who>-…`, its flags carried in the story slice.
 *
 *   readLights(play)      → [{ who, joins?, at?, leaves? }] or throws, teaching
 *   lightFlags(play)      → the flags they come and go on
 *   lightCues(play)       → the cues
 *   withLightCues(play)   → play with those cues appended (the same object without lights)
 */
import { readMembers, memberCues } from './party.js';

export const readLights = (play) => readMembers(play && play.lights, 'play.lights', 'the companions that go beside the hero as lights (a fairy)');
export const lightFlags = (play) => [...new Set(readLights(play).flatMap((p) => [p.joins, p.leaves].filter(Boolean)))].sort();
export const lightCues = (play) => memberCues(readLights(play), 'light');
export function withLightCues(play) {
  if (!play || play.lights === undefined) return play;
  return { ...play, cues: [...(play.cues || []), ...lightCues(play)] };
}

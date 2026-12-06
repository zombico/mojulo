/**
 * versus places — a fight's arenas in REAL PLACES, each a row: the geocube's side strip (era/geocube-side.js `show:
 * 'side'`): the place's STAGE in 3D, the picture's middle (its set, geocube-side.js SIDE_SETS: a wall with its openings
 * behind the lane, its floor's paving under the fight), and behind it the place's backdrop in layers for depth and
 * texture (its sky, its far rows, its landmark, the land and its groves, seen through the set's openings and over it). Every face is baked under the cube's card: the page adds no light, so
 * the fight's one key (versus-arena.client.js fightRig) lights the bodies the same in every place.
 *
 *   FIGHT_PLACES[id] = { name, reads, cube, cubeOwn?, scenery, set, landmark, look }
 *     casablanca  a medina wall of horseshoe arches over zellige on a marble esplanade; beyond it the Atlantic at noon, a
 *                 beach and palms, the great mosque's minaret on the sea
 *     rome        a travertine arcade over dark cobbles; beyond it the campagna in summer, the hills in dry gold, umbrella
 *                 pines, the Colosseum
 *   FIGHT_PLACE_IDS
 *   readPlaceLight(light, place) → the place's look as asked: { tier, grade?, finish?, air?, fire?, occlusion? } (throws
 *                 naming the fault)
 *   placeLevel({ place, title?, light? }) → { manifest, lane }: the side strip and the lane on it (heading 90: the strip's lane runs
 *                 along +y, its camera on +x, the lane's right)
 *
 * ITS LIGHT, as a dark level's is (ebon-levels.js: a mood's grade, its finish, its air and its fires): each place's
 * `look` is laid on the page in words the World page already reads, none of them a light on the bodies, so the fight
 * stays fair (the fight's one key alone lights the fighters; the fires light the painted set, never a body):
 *   grade      the frame's compositing (scene/channels/grade.js): the place's warmth, contrast and corners
 *   finish     the tone curve and the bloom (scene/page-light.js readFinish): the whitewash, the sun and the flames glow
 *   air        the cube's air (era/cube-air.js `light.air`, either era): the far seen through haze warmed toward the
 *              sun, and motes hanging over the fight (the sea's salt, the campagna's dust)
 *   fire       the set's fires live (geocube-side.js SIDE_SETS `fires`; fire/fire.js): flames that flicker and light the
 *              wall they stand by, embers and smoke
 *   occlusion  live contact occlusion (scene/live-light.js), at the page's tier
 * A place level's `light` says how much of it: absent, the place's look at the page's own tier (auto: by the screen);
 * 'advanced', all of it at the full tier (the shadow maps and occlusion at full size, the bloom's whole chain); 'plain',
 * none (the painted strip alone, no live light); or { tier?, grade?, finish?, air?, fire?, occlusion? }, each part the
 * place's own unless said (false drops it, a part's own words replace the place's).
 *
 * A new place is a row: a cube, a scenery the strip draws, a set it builds and a landmark it stands (geocube-side.js
 * SCENERIES, SIDE_SETS, SIDE_LANDMARKS), and its look. Pure: no clock, no dice.
 */
import { LIGHT_TIERS } from '../scene/live-light.js';
import { readGrade } from '../scene/channels/grade.js';
import { readFinish } from '../scene/page-light.js';
import { readCubeAir } from '../era/cube-air.js';
import { validateFire } from '../fire/fire.js';
const row = (o) => Object.freeze(o);
export const FIGHT_PLACES = Object.freeze({
  casablanca: row({ name: 'Casablanca', reads: 'a medina wall of horseshoe arches over zellige on a marble esplanade; beyond it the Atlantic, palms and the great mosque\'s minaret on the sea', cube: 'island-noon', scenery: 'corniche', set: 'medina', landmark: 'minaret',
    // (the Atlantic's noon: a warm frame a little rich, the whitewash and the sun blooming, the sea air hazing the minaret,
    // salt hanging over the esplanade, the gate's torches burning)
    look: row({ grade: row({ from: 'warm', exposure: -0.12, warmth: 0.24, saturation: 1.14, contrast: 1.14, vignette: 0.3 }), finish: row({ curve: 'neutral', bloom: row({ strength: 0.32, radius: 0.8 }) }),
      air: row({ radius: 220, sun: 'key', chroma: 0.04, motes: row({ count: 320, size: 0.04, colour: '#fff7ea' }) }), fire: row({ steady: 0.6 }) }) }),
  rome: row({ name: 'Rome', reads: 'a travertine arcade over dark cobbles; beyond it the campagna in dry gold, umbrella pines and the Colosseum', cube: 'limestone-crags', scenery: 'campagna', set: 'piazza', landmark: 'amphitheatre',
    // (the campagna's late light: a film's frame warmed, its corners dark, the travertine glowing, the dust of the dry
    // hills hanging gold over the cobbles, the braziers burning)
    look: row({ grade: row({ from: 'film', exposure: -0.05, warmth: 0.4, saturation: 1.12, contrast: 1.16, vignette: 0.42 }), finish: row({ curve: 'neutral', bloom: row({ strength: 0.4, radius: 0.9 }) }),
      air: row({ radius: 180, sun: 'key', chroma: 0.06, motes: row({ count: 700, size: 0.05, colour: '#ffdca8' }) }), fire: row({ steady: 0.5 }) }) }),
});
export const FIGHT_PLACE_IDS = Object.freeze(Object.keys(FIGHT_PLACES));
/** the strip a place is laid on: its length along the lane (m), the paved floor's reach toward the camera and behind,
 * the lane's half (the sim's walls) and the landmark's place off the lane's middle (m, toward its +s end) */
export const PLACE_STRIP = Object.freeze({ length: 40, pad: 16, near: 9, far: -6.5, half: 7.5, landmark: 3 });

// the parts of a place's look, and what a place level's `light` may name of them
const LOOK_PARTS = Object.freeze(['grade', 'finish', 'air', 'fire', 'occlusion']);
const LIGHT_WORDS = Object.freeze(['advanced', 'plain']);
export const PLACE_LIGHT_KEYS = Object.freeze(['tier', ...LOOK_PARTS]);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));

export function readPlaceLight(light, place) {
  const P = FIGHT_PLACES[place];
  if (!P) throw new Error(`versus: a place level's place is one of ${FIGHT_PLACE_IDS.join(', ')}`);
  const no = (m) => { throw new Error(`versus: a place level's light ${m}`); };
  const own = { ...clone(P.look), occlusion: true };
  if (light === 'plain') return { tier: 'off' };
  if (light === undefined || light === 'advanced') return { tier: light === 'advanced' ? 'full' : 'auto', ...own };
  if (!isObj(light)) no(`is ${LIGHT_WORDS.join(' | ')}, or { ${PLACE_LIGHT_KEYS.join('?, ')}? } (absent: the place's own look at the page's tier)`);
  for (const k of Object.keys(light)) if (!PLACE_LIGHT_KEYS.includes(k)) no(`.${k} is not a part of it (${PLACE_LIGHT_KEYS.join(', ')})`);
  if (light.tier !== undefined && !LIGHT_TIERS.includes(light.tier)) no(`.tier is one of ${LIGHT_TIERS.join(', ')} (full: the advanced light, every map and pass at its size; off: none of the live light)`);
  const out = { tier: light.tier ?? 'auto' };
  for (const k of LOOK_PARTS) {
    const v = light[k] === undefined ? own[k] : light[k];
    if (v === false) continue;
    try {
      if (k === 'grade') readGrade(v);
      else if (k === 'finish') readFinish({ finish: v });
      else if (k === 'air') readCubeAir(v);
      else if (k === 'fire') { const e = validateFire(v); if (e.length) throw new Error(e[0]); if (isObj(v) && v.sources !== undefined) throw new Error('fire.sources: a place\'s fires are its set\'s'); }
      else if (v !== true) throw new Error('occlusion is true or false');
    } catch (e) { no(`.${k}: ${e.message}`); }
    out[k] = clone(v);
  }
  return out;
}

export function placeLevel({ place, title, light } = {}) {
  const P = FIGHT_PLACES[place];
  if (!P) throw new Error(`versus: a place level's place is one of ${FIGHT_PLACE_IDS.join(', ')}`);
  const S = PLACE_STRIP, mid = S.length / 2, L = readPlaceLight(light, place);
  // (the light's words, each the World page's own: the cube's air on the cube, the tier and the finish on `light`)
  const lightWords = { ...(L.tier !== 'auto' ? { tier: L.tier } : {}), ...(L.finish !== undefined ? { finish: L.finish } : {}) };
  const manifest = {
    kind: 'geocube', show: 'side', cube: L.air !== undefined || P.cubeOwn ? { from: P.cube, ...(P.cubeOwn ?? {}), ...(L.air !== undefined ? { light: { air: L.air } } : {}) } : P.cube, ...(title ? { title } : {}),
    side: {
      length: S.length, shapes: 'scoops', scenery: P.scenery, set: P.set, fore: false,
      // (the floor the fight stands on: one paved run along the whole strip, from behind the lane to under the camera)
      boxes: [{ min: [S.far, -S.pad, -0.5], max: [S.near, S.length + S.pad, 0], role: 'built' }],
      landmark: { kind: P.landmark, at: mid + S.landmark },
    },
    ...(Object.keys(lightWords).length ? { light: lightWords } : {}),
    ...(L.grade !== undefined ? { grade: L.grade } : {}),
    ...(L.fire !== undefined ? { fire: L.fire } : {}),
    ...(L.occlusion ? { occlusion: true } : {}),
  };
  return { manifest, lane: { at: [0, mid], heading: 90, half: S.half, floor: 0 } };
}

/**
 * film — a FILM: several scenes with one cast, their sets, one look and an edit, the animation studio's recipe (a sketch
 * row of kind `film`, its page its book). A scene is a screenplay (actor/scene.js) and is played, shot, boarded and
 * filmed by the same core as one screenplay forged alone (lib/mcp/tools/scene-film.js): `sceneScreenplay` is the seam.
 *
 *   THE RECIPE: { title?, cast: { <who>: { persona? | hero?, register?, style?, role?, height? } },
 *     sets?: { <id>: <a stored world's ref> | { words, seed? } | { cube, show, seed? } } (a place asked for is made
 *       into a geocube once by the door, its `ref` kept beside the words), look?: studio register, grade?, grain?, style?,
 *     render?: { light?: 'setups' | 'world', dof?: <an f-stop>, motion_blur?, samples? } (film/render-plan.js),
 *     scenes: [{ id, set?, cast: { <who>: { mark?, register?, style?, role?, height? } }, marks?, props?, hour?, script,
 *       voice?, dub?, seed? }] (`hour`: the time of day the scene is shot at, whatever its set's own),
 *     edit?: { order?: [<scene id>], cuts?: { <scene id>: 'cut' | 'fade' } },
 *     order?: a client's brief, where the film was made to order (film/order.js) }
 *   A scene names who is in it (its `cast`'s keys, each the film's part), the film's words for each part under the
 *   scene's own. `who` is the name the script writes, lower case; a scene's id a word.
 *
 *   filmErrors(F) → error lines (empty = valid): the shape, every scene's part one of the film's, every set named one
 *     of the film's, the edit's scenes the film's. A scene's script is checked when it is played (the readout reports
 *     it, it never refuses the film)
 *   sceneScreenplay(F, id) → the screenplay of a scene: { cast, marks?, script, seed?, world_ref?, voice?, dub? }
 *   sceneOrder(F) → the scene ids in the edit's order (else the scenes')
 *   sceneStamp(F, id) → a short hash of what a scene's board is drawn from (its screenplay, the film's style and grain):
 *     an approval keeps it, and an edit since reads as stale
 *
 * Pure and deterministic.
 */
import { direct } from '../shoot/director.js';
import { cameraStyleErrors } from '../actor/camera-styles.js';
import { createHash } from 'node:crypto';
import { renderErrors } from './render-plan.js';
import { orderBriefErrors } from './order.js';
import { sheetErrors } from '../scenario/sheet.js';

import { studioLooks, studioLook, sceneLook } from '../scene/studio-looks.js';
export const FILM_KIND = 'film';
export const isFilmKind = (kind) => kind === FILM_KIND;
export const FILM_KEYS = Object.freeze(['title', 'cast', 'sets', 'look', 'grade', 'grain', 'style', 'camera', 'render', 'scenes', 'edit', 'order']);
// (`sheet`: what is known of the character, as points (scenario/sheet.js): read by whoever writes it, played by nothing)
export const FILM_PART_KEYS = Object.freeze(['persona', 'hero', 'register', 'style', 'role', 'height', 'sheet']);
export const SCENE_KEYS = Object.freeze(['id', 'look', 'set', 'cast', 'marks', 'props', 'hour', 'weather', 'clouds', 'wind', 'life', 'script', 'voice', 'dub', 'seed', 'camera', 'cinematic']);
export const SCENE_PART_KEYS = Object.freeze(['mark', 'register', 'style', 'role', 'height']);
export const CUTS = Object.freeze(['cut', 'fade']);
export const FILM_LOOKS = studioLooks;
const WORD = /^[a-z][a-z0-9_-]{0,31}$/;
const isPlain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export const FILM_MANUAL = "manual: get_motion_vocab({ id: 'film-studio' })";

/** what a set asked for in words takes: a sentence (a land), or a geocube preset and the kind of place it is laid as */
export const SET_KEYS = Object.freeze(['words', 'cube', 'show', 'seed', 'hour', 'clouds', 'style', 'geotown', 'geocity', 'town', 'room', 'size', 'brief', 'windows', 'doors', 'ref']);
/** the rooms a set can be asked for as (the interior designer's: interior/section.js) */
export const SET_ROOMS = Object.freeze(['living', 'bedroom', 'dining', 'study', 'entry']);
/** whether a set asked for is a ROOM (made by the interior designer) and not a place outdoors (a geocube) */
export const isRoomAsk = (V) => isPlain(V) && V.room !== undefined;
/** the world a set is played in: its ref, or the ref of the place its words were made into (null: not made yet) */
export const setRef = (V) => (typeof V === 'string' ? V : isPlain(V) && typeof V.ref === 'string' && V.ref ? V.ref : null);
/** what a set asks a geocube for, as that kind's recipe keys (no `ref`: that is the film's) */
export const setAsk = (V) => Object.fromEntries(Object.entries(V).filter(([k]) => k !== 'ref'));

/** Error lines for one set: a stored world's ref, or a place asked for (see the header) */
export function setErrors(id, V) {
  const at = `sets.${id}`;
  if (!WORD.test(id)) return [`${at}: a set is named by a word (lower case letters, digits, - and _)`];
  if (typeof V === 'string') return V ? [] : [`${at}: a stored world's ref`];
  if (!isPlain(V)) return [`${at}: a stored world's ref, or a place asked for: { words: 'a grassy field by a lake at dusk' }, { cube: '<a geocube preset>', show: 'geotown' | 'geocity' | 'path' | … } or { room: '${SET_ROOMS.join("' | '")}' }`];
  const errs = [], bad = Object.keys(V).filter((k) => !SET_KEYS.includes(k));
  if (bad.length) errs.push(`${at}: a place asked for takes ${SET_KEYS.join(', ')} (not ${bad.join(', ')})`);
  if (V.room !== undefined) {
    // INDOORS: a room, drafted and decorated by the interior designer (interior/section.js, design_interior)
    if (!SET_ROOMS.includes(V.room)) errs.push(`${at}.room: one of ${SET_ROOMS.join(', ')}`);
    const out = ['words', 'cube', 'show', 'hour', 'clouds', 'geotown', 'geocity', 'town'].filter((k) => V[k] !== undefined);
    if (out.length) errs.push(`${at}: a room is indoors: it takes room, size, style, brief, windows, doors, seed (not ${out.join(', ')})`);
    if (V.size !== undefined && !(Array.isArray(V.size) && V.size.length === 2)) errs.push(`${at}.size: [width, depth], e.g. ['14ft', '18ft']`);
    if (V.style !== undefined && (typeof V.style !== 'string' || !V.style)) errs.push(`${at}.style: an interior style's name (japandi, mid-century, industrial, dark-academia…)`);
    if (V.brief !== undefined && (typeof V.brief !== 'string' || !V.brief.trim())) errs.push(`${at}.brief: a few words on how the room is used`);
    if (V.seed !== undefined && !Number.isInteger(V.seed)) errs.push(`${at}.seed: a whole number`);
    if (V.ref !== undefined && (typeof V.ref !== 'string' || !V.ref)) errs.push(`${at}.ref: the ref of the room the film made (the film writes it)`);
    return errs;
  }
  for (const k of ['size', 'brief', 'windows', 'doors']) if (V[k] !== undefined) errs.push(`${at}.${k}: a room's (say which room: { room: ${SET_ROOMS.join(' | ')} })`);
  if (V.words === undefined && V.cube === undefined) errs.push(`${at}: say the place in words ({ words }), name a geocube preset and how it is laid ({ cube, show }), or ask for a room ({ room })`);
  if (V.words !== undefined && (typeof V.words !== 'string' || !V.words.trim())) errs.push(`${at}.words: a few words about the place`);
  if (V.cube !== undefined && !(typeof V.cube === 'string' && V.cube) && !isPlain(V.cube)) errs.push(`${at}.cube: a geocube preset's name, or a cube`);
  if (V.show !== undefined && (typeof V.show !== 'string' || !V.show)) errs.push(`${at}.show: how the place is laid (path, trail, town, geotown, geocity, hall)`);
  // (CONSTRUCTION: what the builders build, and how a town or a city is laid, are the geocube's own keys, read by it)
  if (V.style !== undefined && !(typeof V.style === 'string' && V.style) && !isPlain(V.style)) errs.push(`${at}.style: what its builders build: a style starter's name (tudor-market, art-deco, bay-and-gable, main-street…), or a style`);
  for (const k of ['geotown', 'geocity', 'town']) if (V[k] !== undefined && !isPlain(V[k])) errs.push(`${at}.${k}: how the ${k === 'town' ? 'town' : k === 'geotown' ? 'neighbourhood' : 'city'} is laid (the geocube's own ${k} keys)`);
  if (V.seed !== undefined && !Number.isInteger(V.seed)) errs.push(`${at}.seed: a whole number (the same words and seed are the same place)`);
  if (V.ref !== undefined && (typeof V.ref !== 'string' || !V.ref)) errs.push(`${at}.ref: the ref of the place the film made (the film writes it)`);
  return errs;
}

/** Error lines for a film's recipe (see the header) */
export function filmErrors(F) {
  if (!isPlain(F)) return ['a film is { cast: { <who>: { persona | hero } }, scenes: [{ id, cast: { <who>: {} }, script }], sets?, look?, edit? }'];
  const errs = [], extra = Object.keys(F).filter((k) => !FILM_KEYS.includes(k));
  if (extra.length) errs.push(`a film takes ${FILM_KEYS.join(', ')} (not ${extra.join(', ')})`);
  if (!isPlain(F.cast) || !Object.keys(F.cast).length) errs.push('cast: { <who>: { persona: <ref> | hero: <ref> | <a hero spec>, register?, style?, role? } }, one part at least');
  else for (const [w, C] of Object.entries(F.cast)) {
    if (!WORD.test(w)) errs.push(`cast.${w}: a part's name is the name the script writes, lower case (a word)`);
    if (!isPlain(C)) { errs.push(`cast.${w}: { persona? | hero?, register?, style?, role?, height? }`); continue; }
    const bad = Object.keys(C).filter((k) => !FILM_PART_KEYS.includes(k));
    if (bad.length) errs.push(`cast.${w}: a film's part takes ${FILM_PART_KEYS.join(', ')} (not ${bad.join(', ')}; a mark is a scene's)`);
    if (C.persona !== undefined && C.hero !== undefined) errs.push(`cast.${w}: a persona or a hero, not both`);
    if (C.sheet !== undefined) errs.push(...sheetErrors(C.sheet, `cast.${w}.sheet`));
  }
  if (F.sets !== undefined) {
    if (!isPlain(F.sets)) errs.push('sets: { <id>: <a stored world\'s ref> | { words } | { cube, show } }');
    else for (const [id, V] of Object.entries(F.sets)) errs.push(...setErrors(id, V));
  }
  if (F.look !== undefined && F.look !== 'imperfect-cel' && !FILM_LOOKS.includes(F.look)) errs.push(`look: ${FILM_LOOKS.join(' | ')}`);
  errs.push(...cameraStyleErrors(F.camera));
  errs.push(...renderErrors(F.render));
  if (!Array.isArray(F.scenes) || !F.scenes.length) errs.push('scenes: [{ id, cast: { <who>: { mark? } }, script }], one at least');
  else {
    const seen = new Set();
    F.scenes.forEach((S, i) => {
      const at = `scenes[${i}]`;
      if (!isPlain(S)) { errs.push(`${at}: { id, set?, cast, marks?, props?, script, voice?, dub?, seed? }`); return; }
      if (S.look !== undefined) {
        try { studioLook(S.look); } catch (err) { errs.push(at + '.' + err.message); }
      }
      const bad = Object.keys(S).filter((k) => !SCENE_KEYS.includes(k));
      if (bad.length) errs.push(`${at}: a scene takes ${SCENE_KEYS.join(', ')} (not ${bad.join(', ')})`);
      if (typeof S.id !== 'string' || !WORD.test(S.id)) errs.push(`${at}.id: a word (lower case letters, digits, - and _)`);
      else if (seen.has(S.id)) errs.push(`${at}.id: '${S.id}' names two scenes`);
      else seen.add(S.id);
      if (typeof S.script !== 'string' || !S.script.trim()) errs.push(`${at}.script: the scene's screenplay ("NAME: the line", directions)`);
      if (S.cinematic !== undefined) {
        try { direct(S.cinematic, Object.keys(S.cast ?? {})); } catch (e) { errs.push(at + ': ' + e.message); }
        if (S.camera !== undefined) errs.push(at + ': cinematic replaces camera');
      }
      errs.push(...cameraStyleErrors(S.camera, `${at}.camera`));
      if (!isPlain(S.cast) || !Object.keys(S.cast).length) errs.push(`${at}.cast: { <who>: { mark? } }, who is in the scene (each a part of the film's cast)`);
      else for (const [w, C] of Object.entries(S.cast)) {
        if (isPlain(F.cast) && !Object.hasOwn(F.cast, w)) errs.push(`${at}.cast.${w}: not a part of the film's cast (${Object.keys(F.cast).join(', ')})`);
        if (!isPlain(C)) { errs.push(`${at}.cast.${w}: { mark?, register?, style?, role? }`); continue; }
        const extraP = Object.keys(C).filter((k) => !SCENE_PART_KEYS.includes(k));
        if (extraP.length) errs.push(`${at}.cast.${w}: a scene's part takes ${SCENE_PART_KEYS.join(', ')} (not ${extraP.join(', ')}; its body is the film's)`);
      }
      if (S.set !== undefined && !(isPlain(F.sets) && Object.hasOwn(F.sets, S.set))) errs.push(`${at}.set: '${S.set}' is not one of the film's sets (${isPlain(F.sets) ? Object.keys(F.sets).join(', ') || 'none' : 'none'})`);
    });
  }
  // (a film made to a client's order keeps its brief: film/order.js)
  if (F.order !== undefined) errs.push(...orderBriefErrors(F.order, F));
  if (F.edit !== undefined) {
    if (!isPlain(F.edit)) errs.push('edit: { order?: [<scene id>], cuts?: { <scene id>: cut | fade } }');
    else {
      const ids = new Set((Array.isArray(F.scenes) ? F.scenes : []).map((S) => S?.id));
      if (F.edit.order !== undefined && !(Array.isArray(F.edit.order) && F.edit.order.every((id) => ids.has(id)))) errs.push(`edit.order: the film's scene ids, in the order they play (${[...ids].join(', ')})`);
      if (F.edit.cuts !== undefined && !(isPlain(F.edit.cuts) && Object.entries(F.edit.cuts).every(([id, c]) => ids.has(id) && CUTS.includes(c)))) errs.push(`edit.cuts: { <scene id>: ${CUTS.join(' | ')} } (how a scene comes in)`);
    }
  }
  return errs;
}

/** A film checked: throws naming every fault */
export function readFilm(F) {
  const errs = filmErrors(F);
  if (errs.length) throw new Error(`film refused:\n - ${errs.join('\n - ')}\n(${FILM_MANUAL})`);
  return F;
}

const sceneOf = (F, id) => {
  const S = F.scenes.find((x) => x.id === id);
  if (!S) throw new Error(`film: no scene '${id}' (${F.scenes.map((x) => x.id).join(', ')})`);
  return S;
};

/** A scene's screenplay: the film's parts under the scene's words, its set the film's world */
export function sceneScreenplay(F, id) {
  const S = sceneOf(F, id);
  // (a part's sheet is the writer's: it is no part of what plays, so it never reaches a screenplay or a board's stamp)
  const cast = Object.fromEntries(Object.entries(S.cast).map(([w, C]) => { const { sheet: _, ...part } = F.cast[w]; return [w, { ...part, ...C }]; }));
  return {
    cast, script: S.script,
    ...(S.marks ? { marks: S.marks } : {}),
    ...(S.props ? { props: S.props } : {}),
    ...(S.hour !== undefined ? { hour: S.hour } : {}),
    ...(S.weather !== undefined ? { weather: S.weather } : {}),
    ...(S.clouds !== undefined ? { clouds: S.clouds } : {}),
    ...(S.wind !== undefined ? { wind: S.wind } : {}),
    ...(S.life !== undefined ? { life: S.life } : {}),
    ...(S.seed !== undefined ? { seed: S.seed } : {}),
    // (how the scene is shot: its own camera style, else the film's, actor/camera-styles.js)
    ...(S.cinematic !== undefined ? { cinematic: S.cinematic } : (S.camera ?? F.camera) !== undefined ? { camera: S.camera ?? F.camera } : {}),
    // (a set asked for in words plays in the place the film made of it; one not made yet has no world)
    ...(S.set !== undefined && setRef(F.sets[S.set]) ? { world_ref: setRef(F.sets[S.set]) } : {}),
    ...(S.voice ? { voice: S.voice } : {}),
    ...(S.dub ? { dub: S.dub } : {}),
  };
}

/** The scenes in the order the film plays them */
export const sceneOrder = (F) => (Array.isArray(F.edit?.order) && F.edit.order.length ? [...F.edit.order] : F.scenes.map((S) => S.id));

/** canonical JSON: keys sorted, so a stamp never moves with key order */
const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join(',')}]` : isPlain(v) ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v));

/** What a scene's board is drawn from, hashed (see the header) */
export function sceneStamp(F, id) {
  const look = sceneLook(F, sceneOf(F, id));
  return createHash('sha256').update(canon({ ...(look !== 'film' ? { look } : {}), sp: sceneScreenplay(F, id), style: F.style ?? null, grain: F.grain ?? null })).digest('hex').slice(0, 12);
}

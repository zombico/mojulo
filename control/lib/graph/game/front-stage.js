/**
 * front-stage — the START SCREEN's stage: the front's `stage`, a visual artifact laid out by a front card
 * (playscape/ui/front-cards/) from the game's own subjects. The shell page is the game's launcher: it opens before any
 * of the engine loads, so the stage is pictures of the subjects (a still at the card's pose, made graphic by a
 * treatment) or, in the high-end mode, the same subjects live in one small canvas loaded after the pictures. Never a
 * level, a world or a set.
 *
 *   front.stage: {
 *     composition: '<front card id>',          the layout (hero-pose, …)
 *     subjects?:   ['<role>' | '<sketch ref>', …]   what stands in the card's slots, in order: a role (hero, ally, foe,
 *                                              ride, prop) is the game's own, found when the game is resolved; a ref
 *                                              is that sketch. Absent: each slot takes the game's first subject of
 *                                              one of its roles (gameworld/front-stage.js frontSubjects)
 *     mode?:       'still' | '3d'               still (the default): pictures, no WebGL on the start screen; 3d: the
 *                                              pictures first, the live subjects over them once loaded
 *     treatment?:  '<treatment>'                how a picture is made graphic (STAGE_TREATMENTS); the theme's, else
 *                                              a cut-out
 *     titleArt?: { locales: { en: { stash, item }, ... }, depth?, entrance?, effect? }
 *     direction?: { style, focus?: [x, y] }  title look and optional normalized picture focal point
 *     background?: { stash, item }             a picture the person brought: the start screen on its own, with the
 *                                              game's name and its menu, in place of the character on the card's
 *                                              graphic ground (never both: the picture may show the character). An
 *                                              image item of a stash (uploaded on the dashboard, or a file
 *                                              design_game's patch filed there). Absent: the character on the
 *                                              graphic ground
 *   }
 *
 *   STAGE_KEYS · STAGE_MODES · STAGE_TREATMENTS
 *   readFrontStage(stage, { where }) → errors[] (teaching); shape and card only (a role or a ref resolves later)
 *
 * Pure but for the cards it reads.
 */
import { TITLE_LOOKS } from '../../mana-ui/title-look.js';
import { FRONT_CARDS, FRONT_CARD_IDS, SUBJECT_ROLES } from '../playscape/ui/front-cards/loader.js';

export const STAGE_KEYS = Object.freeze(['composition', 'subjects', 'mode', 'treatment', 'background', 'direction', 'titleArt']);
export const STAGE_MODES = Object.freeze(['still', '3d']);
// a picture made graphic: the alpha with a rim in the accent; the theme's ink and accent; a dot screen; an inked edge;
// a few flat tones; the shape alone, filled
export const STAGE_TREATMENTS = Object.freeze(['cutout', 'duotone', 'halftone', 'ink', 'posterize', 'silhouette']);
const REF = /^[A-Za-z0-9_-]{1,64}$/;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

export function readFrontStage(stage, { where = 'front.stage' } = {}) {
  const errors = [];
  if (!isObj(stage)) return [`${where} is { composition, subjects?, mode?, treatment?, background?, direction?, titleArt? }: the start screen laid out from the game's own subjects`];
  for (const k of Object.keys(stage)) if (!STAGE_KEYS.includes(k)) errors.push(`${where}.${k}: not part of a stage (${STAGE_KEYS.join(', ')})`);
  const card = FRONT_CARDS[stage.composition];
  if (!card) errors.push(`${where}.composition is a front card: ${FRONT_CARD_IDS.join(', ')}`);
  if (stage.subjects !== undefined) {
    const S = stage.subjects;
    if (!Array.isArray(S) || !S.length || !S.every((s) => typeof s === 'string' && REF.test(s))) errors.push(`${where}.subjects is a list of roles (${SUBJECT_ROLES.join(', ')}) or sketch refs`);
    else if (card && S.length > card.slots.length) errors.push(`${where}.subjects: ${card.id} stands ${card.slots.length} subject${card.slots.length > 1 ? 's' : ''}`);
    else if (card) S.forEach((s, i) => {
      if (SUBJECT_ROLES.includes(s) && !card.slots[i].roles.includes(s)) errors.push(`${where}.subjects[${i}]: ${card.id}'s slot ${i + 1} stands a ${card.slots[i].roles.join(' or ')}, not a ${s}`);
    });
  }
  if (stage.mode !== undefined && !STAGE_MODES.includes(stage.mode)) errors.push(`${where}.mode is one of: ${STAGE_MODES.join(', ')} (still: pictures only; 3d: the live subjects over them)`);
  if (stage.treatment !== undefined && !STAGE_TREATMENTS.includes(stage.treatment)) errors.push(`${where}.treatment is one of: ${STAGE_TREATMENTS.join(', ')}`);
  // (the picture is checked to be there, and an image, when the game is exported: the recipe names it only)
  const B = stage.background;
  if (B !== undefined && !(isObj(B) && typeof B.stash === 'string' && B.stash && Number.isInteger(B.item) && Object.keys(B).length === 2)) {
    errors.push(`${where}.background is a picture standing in for the character: a stash image item { stash: '<stash ref>', item: <image item id> } (upload it to a stash on the dashboard, or pass { path: '<absolute PNG, JPEG or WebP path>' } in design_game's patch: it is filed into a stash)`);
  }
  const D = stage.direction;
  if (D !== undefined) {
    if (!isObj(D) || !TITLE_LOOKS.includes(D.style) || Object.keys(D).some((k) => !['style', 'focus'].includes(k))) {
      errors.push(`${where}.direction takes { style, focus? }, style is one of ${TITLE_LOOKS.join(', ')}`);
    } else if (D.focus !== undefined && !(Array.isArray(D.focus) && D.focus.length === 2 && D.focus.every((v) => Number.isFinite(v) && v >= 0 && v <= 1))) {
      errors.push(`${where}.direction.focus is [x, y] from 0 to 1 measured from the picture's top left`);
    }
  }
  const A = stage.titleArt;
  if (A !== undefined) {
    const at = where + '.titleArt';
    if (!isObj(A) || !isObj(A.locales) || Object.keys(A).some((k) => !['locales', 'depth', 'entrance', 'effect'].includes(k))) {
      errors.push(at + ' takes { locales: { en: { stash, item }, ... }, depth?, entrance?, effect? }');
    } else {
      for (const [key, choices] of Object.entries({ depth: ['behind-subject', 'front'], entrance: ['still', 'fade', 'impact'], effect: ['none', 'sheen', 'glow'] })) {
        if (A[key] !== undefined && !choices.includes(A[key])) errors.push(at + '.' + key + ' takes ' + choices.join(' or '));
      }
      for (const [code, ref] of Object.entries(A.locales)) {
        if (!isTitleLocale(code) || !isObj(ref) || typeof ref.stash !== 'string' || !ref.stash || !Number.isInteger(ref.item) || Object.keys(ref).length !== 2) {
          errors.push(at + '.locales.' + code + ' needs a language code and a transparent picture { stash, item }');
        }
      }
    }
  }
  return errors;
}

// Same code space as Mana's language tables. Also checked before forming export paths.
export const isTitleLocale = (code) => /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(code);

import { HERO_BUILD_NAMES, HERO_BUILDS, HERO_LAWS_VERSION, isAnimeFrame, isBuiltCast } from './hero-form.js';
import { validateCast, resolveCast, CAST_KEYS } from './figure-cast.js';

/** the figure casts that read as a child (figure-cast.js) and the anime look that says so (anime-looks.js `kid`) */
// the child-coded words are the builds that carry a child's body (hero-form.js HERO_BUILDS `child`): one list, not two
export const CHILD_CODED_CASTS = Object.freeze(HERO_BUILD_NAMES.filter((b) => HERO_BUILDS[b].child));
const CHILD_CODED_LOOKS = Object.freeze(['kid']);
/** why a cast is child-coded, read off the RESOLVED cast, or null: the word, the build form's build, a preset a list or a
 * dial map names (figure-cast resolveCast's `from`), or dials equal to a child-coded preset's */
function childCast(cast) {
  if (cast === undefined || cast === null) return null;
  if (typeof cast === 'string') return CHILD_CODED_CASTS.includes(cast) ? `the '${cast}' cast` : null;
  if (isBuiltCast(cast)) return CHILD_CODED_CASTS.includes(cast.build) ? `the '${cast.build}' build` : null;
  if (validateCast(cast).length) return null;   // a malformed cast is refused by name on its own
  const R = resolveCast(cast), named = (R.from ?? '').split('+').find((w) => CHILD_CODED_CASTS.includes(w));
  if (named) return `the cast on '${named}'`;
  const same = CHILD_CODED_CASTS.find((w) => { const C = resolveCast(w); return CAST_KEYS.every((k) => R[k] === C[k]); });
  return same ? `the cast resolving to '${same}'` : null;
}
/** why a hero spec is child-coded (its resolved cast, or a look word), or null */
export function childCoding(spec) {
  const cast = childCast(spec.cast); if (cast) return cast;
  const looks = spec.look === undefined || spec.look === null ? [] : Array.isArray(spec.look) ? spec.look : [spec.look];
  const kid = looks.find((w) => CHILD_CODED_LOOKS.includes(w));
  return kid ? `the '${kid}' look` : null;
}

// Stamp only at creation. Expanding an older recipe must never pick up new geometry.
export const REALISTIC_BODY_VERSION = 91;
const anime = {
  animeNeck:'segmented', animeElbows:'rotor', animeShoulders:true,
  animeWrists:true, animeKnees:true, animePelvis:true,
};

export function withFigureDefaults(spec, previous = null) {
  if (spec.form === 'realistic') {
    const saved = previous?.form === 'realistic' ? previous.physique : null;
    const physique = spec.physique ?? saved ?? 'athletic';
    if (typeof physique !== 'string' && (!physique || typeof physique !== 'object' || Array.isArray(physique))) return spec;
    const p = typeof physique === 'string' ? { from:physique } : physique;
    if (childCoding(spec)) return spec;
    if (p.laws !== undefined) return spec.physique === p ? spec : { ...spec, physique:p };
    return { ...spec, physique:{ ...p, laws:saved?.laws ?? (previous?.form === 'realistic' ? 1 : REALISTIC_BODY_VERSION) } };
  }
  if (spec.head !== 'anime' || spec.form !== 'tiered' || spec.statue || spec.beast || spec.undead ||
      spec.animeStyle === 'school-kid-hero' || childCoding(spec) ||
      !isAnimeFrame({ laws:spec.laws ?? HERO_LAWS_VERSION, proportions:spec.proportions ?? 'anime', core:spec.core })) return spec;
  const source = previous?.head === 'anime' ? previous : anime;
  const out = { ...spec };
  for (const key of Object.keys(anime)) {
    if (out[key] === undefined && source[key] !== undefined) out[key] = source[key];
  }
  return out;
}

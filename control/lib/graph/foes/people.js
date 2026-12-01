/**
 * A PEOPLE'S BODY: a foe skinned as a person or a non-human people (the egocube's: egocube/ancestry.js), not a species.
 * The class asks as it asks a beast (./fit.js); a people answers on two legs, without wings, at its own stature:
 *
 *   PEOPLE              'human' (a blind roll: its ancestry the seed's) and the lineages (orcish, undead, infernal,
 *                       draconic, dwarven, sylvan, feline, lupine, ursine, avian, insectoid): each a band of humanity,
 *                       on the hero door above DOOR_H (kin with ears and a tail) and below it the beast-kin's
 *                       tiered body (lib/graph/beast; egocube/plan.js beastOnTiered)
 *   readPeopleSkin(skin, at)   → { people, facets?, dress?, gear?, pack?, body? } checked (throws teaching the words); a person's `dress`
 *                       (./dress.js) dresses it as a crew's, made through the hero door rather than the egocube's loop;
 *                       `gear` what it carries, the hero door's own words (hero-gear.js: a sword in the right hand, a
 *                       shield on the left: a skeleton's basic arms), laid over its rolled person when it is made; a kin's
 *                       `pack` what its band wears alike and `body` its own colour and size (./packs.js), laid the same way;
 *                       `adorned: true` a kin geared by its own role and standing (the frame-adorned principles);
 *                       `walk` its own walk by word (FOE_WALKS: `hulking`), minted into it and played over the library's
 *   peopleBody(skin)    → the body ./fit.js measures: { support: 'two', wings: false, swimmer: false, size, extent,
 *                         height, scale: 1, gaits, people }; its height the build's and the age's (egocube/plan.js HEIGHT,
 *                         AGE_SCALE), the facets' when named, else the canonical adult's
 *   peopleRole(classRow)  → the egocube role its class fights in: a shot is ranged, a lob or a spray a caster's; one
 *                         that strikes when the hero cannot answer (an opportunist's mind: a stalker), lies in wait or
 *                         comes as a pack arrives from the side (flanker); a blade, a touch and a charge take the hit
 *                         (frontline)
 *   peopleRoll(skin, classRow, { seed, setting })   → the egocube roll it is made from (create_sketch { kind:
 *                         'egocube', roll }): its people as the ancestry (none for 'human'), its role, the skin's facets
 *                         over them
 *   peopleSeed(seed, id)  → a bestiary entry's own seed: the world's, moved by its id (two entries of one people are two
 *                         people)
 *
 * A class's `presence` is a beast's size: a person stands at its own height, grown only by its rank. Pure.
 */
import { LINEAGES } from '../egocube/ancestry.js';
import { HEIGHT, AGE_SCALE } from '../egocube/plan.js';
import { FACETS } from '../egocube/facets.js';
import { classOfExtent } from '../fauna/size-class.js';
import { MOVES } from './vocab.js';
import { BEAST_KINS } from '../beast/cards.js';
import { readDress } from './dress.js';
import { validateGear } from '../polygonizer/hero-gear.js';
import { readPack, readKinBody, WILD_SIZES, isKin } from './packs.js';

export const PEOPLE = Object.freeze(['human', ...Object.keys(LINEAGES)]);
const SKIN_KEYS = ['people', 'facets', 'dress', 'gear', 'pack', 'body', 'adorned', 'walk'];
/** A people's own WALK (its skin's `walk`): a word for the door's walk dials (figure-posing.js, the undead's among them),
 *  minted into its body and played in place of the shared library's walk. `hulking`: a monster's lumber, hunched and low
 *  on bent knees, slow and heavy, the trunk lurching over each bearing foot and the shoulders wrenched round, the head
 *  lolling, one heavy leg dragged. */
export const FOE_WALKS = Object.freeze({
  hulking: Object.freeze({ tilt: 16, lean: 0.12, headTilt: 12, stanceKnee: 24, strideLength: 0.4, stepWidth: 0.14, swingLift: 30, armSwing: 14, elbowBase: 30,
    hipSway: 0.12, pelvisRot: 9, shoulderRot: 11, spineTwist: 0.22, weightShift: 0.6, seconds: 1.35, hobble: 0.35, hobbleSide: 1, drag: 0.5, hitch: 0.4, lurch: 0.75, loll: 0.3, swivel: 0.4 }),
});
// (the facets a skin may name: the egocube's own, its frame's build beside them, and a lineage's humanity, 0 … 1, the
// egocube's own word over its band's roll: a kin asked below the door (egocube/ancestry.js DOOR_H) is always the beast
// on two legs, never a person with its ears)
const FACET_KEYS = [...Object.keys(FACETS).filter((k) => k !== 'frame'), 'build', 'pole', 'humanity'];
const r3 = (v) => Math.round(v * 1000) / 1000;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

export function readPeopleSkin(skin, at = 'foe: .skin') {
  if (!isObj(skin)) throw new Error(`${at} is { people, facets? }`);
  for (const k of Object.keys(skin)) if (!SKIN_KEYS.includes(k)) throw new Error(`${at} has no key '${k}' beside people (${SKIN_KEYS.join(', ')})`);
  if (!PEOPLE.includes(skin.people)) throw new Error(`${at}.people: no people '${skin.people}' (${PEOPLE.join(', ')})`);
  if (skin.facets !== undefined) {
    if (!isObj(skin.facets)) throw new Error(`${at}.facets is the egocube's words { ${FACET_KEYS.join(', ')} }`);
    if (skin.facets.ancestry !== undefined) throw new Error(`${at}.facets: the people is its ancestry (say it as people)`);
    for (const k of Object.keys(skin.facets)) if (!FACET_KEYS.includes(k)) throw new Error(`${at}.facets.${k} is not an egocube facet (${FACET_KEYS.join(', ')})`);
    if (skin.facets.humanity !== undefined && !(typeof skin.facets.humanity === 'number' && skin.facets.humanity >= 0 && skin.facets.humanity <= 1)) throw new Error(`${at}.facets.humanity is a number 0 … 1`);
    if (skin.facets.humanity !== undefined && skin.people === 'human') throw new Error(`${at}.facets.humanity: a person is wholly human; a lineage's humanity is its own (people: one of the lineages)`);
  }
  // (a person dressed as a crew's (./dress.js): the dress says its build, its age and its clothes; only its pole is its own)
  if (skin.dress !== undefined) {
    if (skin.people !== 'human') throw new Error(`${at}.dress: only a person is dressed (people: 'human'); a ${skin.people} wears its own roll`);
    const stray = Object.keys(skin.facets ?? {}).filter((k) => k !== 'pole');
    if (stray.length) throw new Error(`${at}.facets: a dressed person's build and age are its dress's; it names only its pole (not ${stray.join(', ')})`);
  }
  if (skin.gear !== undefined) { const errs = validateGear(skin.gear); if (errs.length) throw new Error(`${at}.gear: ${errs.join('; ')}`); }
  if (skin.walk !== undefined && !FOE_WALKS[skin.walk]) throw new Error(`${at}.walk: one of ${Object.keys(FOE_WALKS).join(', ')} (its own walk, in place of the library's)`);
  // (a kin dressed as its pack and sized as its own: ./packs.js)
  const pack = skin.pack !== undefined ? readPack(skin.pack, skin.people, `${at}.pack`) : undefined, body = skin.body !== undefined ? readKinBody(skin.body, skin.people, `${at}.body`) : undefined;
  // (a kin ADORNED by the frame-adorned principles, each by its own role and standing: ./packs.js; a pack is adorned alike)
  if (skin.adorned !== undefined) {
    if (skin.adorned !== true) throw new Error(`${at}.adorned: true (a kin geared by its role and standing; absent, bare)`);
    if (!isKin(skin.people)) throw new Error(`${at}.adorned: a kin's word (${Object.keys(BEAST_KINS).join(', ')}); a ${skin.people} wears its own roll`);
    if (skin.pack !== undefined) throw new Error(`${at}.adorned: a pack is adorned alike already; name one or the other`);
  }
  return { people: skin.people, ...(skin.facets !== undefined ? { facets: { ...skin.facets } } : {}), ...(skin.dress !== undefined ? { dress: readDress(skin.dress, `${at}.dress`) } : {}), ...(skin.gear !== undefined ? { gear: structuredClone(skin.gear) } : {}),
    ...(pack ? { pack } : {}), ...(body ? { body } : {}), ...(skin.adorned ? { adorned: true } : {}), ...(skin.walk ? { walk: skin.walk } : {}) };
}

/** How tall a people stands against its sheet's person: a kin's share of it (beast/cards.js `stands`: short legs under a
 * hunched back) times its body's size (./packs.js WILD_SIZES); 1 for a person. */
export const peopleStands = (skin) => r3((BEAST_KINS[skin?.people]?.stands ?? 1) * (WILD_SIZES[skin?.body?.size]?.stature ?? 1));

export function peopleBody(skin) {
  const S = readPeopleSkin(skin), f = S.facets ?? {};
  // (a kin that stands well under a person, its legs short and its back hunched, at its card's share: beast/cards.js `stands`)
  // (and a lineage of one build stands at it where its skin names none: its roll can be no other)
  const only = LINEAGES[S.people]?.builds?.length === 1 ? LINEAGES[S.people].builds[0] : null;
  const h = r3((HEIGHT[f.build ?? only] ?? HEIGHT.canonical) * (AGE_SCALE[f.age] ?? AGE_SCALE.adult) * peopleStands(S));
  return { support: 'two', wings: false, swimmer: false, size: classOfExtent(h, h), extent: h, height: h, scale: 1, gaits: ['walk', 'jog', 'run'], people: S.people };
}

export function peopleRole(c) {
  const kind = c.attack.kind;
  if (kind === 'shot') return 'ranged';
  if (kind === 'lob' || kind === 'spray') return 'caster';
  if (c.mind?.aggressiveness === 'opportunist' || c.move === 'lurk' || MOVES[c.move]?.group) return 'flanker';
  return 'frontline';
}

export function peopleRoll(skin, c, { seed = 1, setting } = {}) {
  const S = readPeopleSkin(skin);
  // (a kin whose card is one body, standing where the card says, is rolled at its lineage's one build: the roll takes a
  // lineage's builds as advice only, and a goblin rolled a brute stood as tall as a person)
  const one = BEAST_KINS[S.people]?.stands !== undefined && LINEAGES[S.people]?.builds?.length === 1 ? { build: LINEAGES[S.people].builds[0] } : {};
  const facets = { role: peopleRole(c), ...(S.people !== 'human' ? { ancestry: S.people } : {}), ...one, ...(S.facets ?? {}) };
  return { facets, seed, ...(setting ? { setting } : {}) };
}

export function peopleSeed(seed, id) {
  let h = 5381;
  for (const ch of String(id)) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  return ((Number.isInteger(seed) ? seed : 1) * 7919 + (h % 100000)) % 2147483647;
}

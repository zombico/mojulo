/**
 * A GAMEWORLD'S FOES: the foe classes (lib/graph/foes/) a world fields and where its levels stand them. The world keeps
 * a BESTIARY, each entry a class at a rank on a skin; a level names which of them stand on its trails, or in a
 * building's rooms (each room between the way in and the goal a beat: levels.js buildingLevelOrder).
 *
 *   foes?: { '<id>': { class, rank?, skill?, skin?: { species?, ooze?, stylism? } | { people, facets? } | { meshRef, height? }, vanish?, downs?, hp? } }
 *                                                                                        // the world's bestiary: a skin is a
 *                                                                                        // beast, a person or a people, or a
 *                                                                                        // model made elsewhere (foes/model.js)
 *
 * An entry's `downs` is how many of the hero's blows it takes to fall, over its class's at its rank (foes/resolve.js): a
 * band of fodder an action game cuts through, one or two each. Its `hp` is its health as the game plays it, over the
 * class's, its rank's and the genre's (hero-rows.js rowFoe): a number the game's designer names.
 *
 * A downed foe goes as the game's style guide says (vanish.js: a fade, a sink, motes, a blink or a puff, after it lies
 * a moment); an entry's `vanish` names its own. No carcass is kept.
 *   levels.<id>.foes?: true | { from?: ['<id>'], count?, win? }                          // who stands on its trails, and
 *                                                                                        // how it is won (FOE_WINS: exit | clear)
 *
 * `true` stands the whole bestiary (every class on its stand-in, when the world keeps none), one foe on each of a trail
 * stage's free beats (the exit and the trailhead left clear), cycling through `from` (in a building, ROOM_FOES of its
 * rooms, spread from the way in to the goal); `count` stands that many instead,
 * the extra ones round the beats. A swarm's placement is a pack of SWARM members sharing one group. Absent at both,
 * nothing is laid: every world as it was.
 *
 *   readBestiary(F)                     → { [id]: entry }, each resolved once (foes/resolve.js) so a bad word or a skin
 *                                         that does not fit its class says so at once; throws `gameworld: foes.<id>: …`
 *   readLevelFoes(LF, bestiary, at)     → { from, count? }: the level's word read against the bestiary
 *   bestiaryOf(G)                       → the entries the world fields: its own, or one per class (keyed by class)
 *   fieldedIds(G)                       → the bestiary ids some level stands, in bestiary order (each one figure to make)
 *   foeLook(entry)                      → { species, ooze?, stylism?, strike? }: the animal door's look for its figure
 *                                         (`strike` its blow's timing, minted as the beast's strike clip)
 *   peopleRollOf(G, id, entry)          → a people's egocube roll (foes/people.js): its sheet is made at foes-<id>-sheet
 *                                         and the character from it at foes-<id>, through its own door with its moves
 *   isPeople(entry)                     → the entry is skinned as a person or a people, not a beast
 *   isDressed(entry)                    → the entry is a person dressed as a crew's (foes/dress.js `dress`): made through
 *                                         the hero door at foes-<id>, drawn on the library as a person
 *   dressOf(G, id, entry)               → { grunt, mint } its hero-door order, in the game's tradition, on the entry's seed
 *   isModel(entry)                      → the entry is skinned as a model made elsewhere: it stands on its own ref (the
 *                                         sketch its model is bound onto), made by no step, on the library as a person
 *   foePlacements(G, level, ends)       → [{ id, entry, at, heading, group? }]: who stands where on a stage (its trail
 *                                         node, `ends.node`, picks its density: DENSITY_WORDS); on a sneak's stage
 *                                         (`ends.sneak: { posts }`) never on a guard's post nor in sight of the spawn
 *   hostileCast(G, level, ends, { refs, hero, hurt? })   → the stage's extra (levels.js stageLevelOrder): a fight that comes
 *                                         after another (a scenario beat's `after`) minted asleep, its cues waking it; the foes' figures and
 *                                         entities, and a hittable pilot (`hurt`: what a foe's touch takes off its body's
 *                                         own hp, onBody's); null when nothing stands
 *   BAND, readBand(b, at)               → a level's band (`levels.<id>.foes.band`: true or { attackers?, aware?, ring?,
 *                                         faces? }): how its foes fight as one, below
 *   bandFaces(G, level, entities)       → the entities with the band's foes turned to the one it holds (`faces`, a cast
 *                                         member the story stands among them), or as they were
 *   stompOf(G)                          → the hero's stomp where foes stand: { low, high, blow, mercy }
 *   withFoeWin(G, level, ends, mechanics)   → a stage won by clearing it: its exit's reach replaced by every foe on it down
 *   withFoeHits(mechanics)              → a level's mechanics with the hero's hp taking each hit (fail-on-death `hits`):
 *                                         the goal's own when it has one, else one laid before its terminal
 *   onBody(mechanics, hpBase)           → { mechanics, hurt }: the same level with its hp the hero's body's own (the
 *                                         stats' hp and its bar): fail-on-death and the hazards `of: 'body'`, each
 *                                         cost scaled to the same share of the body's hp, and what a touch takes (hurt)
 *
 * Pure and deterministic: no dice (a foe's place is its beat's).
 */
import { sliceOf } from './megaworld.js';
import { vehicleEntity, bossRule, bossMind } from '../boss/stand.js';
import { DRAGONS, DRAGON_RISE, dragonBoss } from '../boss/dragons.js';
import { VEHICLES } from '../boss/vehicles.js';
import { FOE_CLASSES, foeClass } from '../foes/index.js';
import { MOVES } from '../foes/vocab.js';
import { SIGHTS } from '../mind/vocab.js';
import { resolveFoe } from '../foes/resolve.js';
import { foeFigure, fieldFigure, modelFigure, libraryFigure, facing } from './stage-figures.js';
import { LIBRARY_STATES } from '../playscape/player.js';
import { gaitRouted, foeGaitOf } from './foe-families.js';
import { STRIKE_ZONES, zoneOf, zoneAim, zoneBand } from '../foes/zones.js';
import { isThrow } from '../foes/attacks.js';
import { HERO } from '../foes/vocab.js';
import { dressOrders } from '../foes/dress.js';
import { isModelSkin } from '../foes/model.js';
import { droneUnit, machinePattern } from './bot-spec.js';
import { LEVEL_GOAL, PERSON } from './quick.js';
import { gauntletIds } from './gauntlet.js';
import { taskFoeIds } from './fights.js';
import { streetFoeIds } from './brawl-cast.js';
import { factionFoeIds } from './factions.js';
import { lawFoeIds } from './law.js';
import { FEELS, FPS } from './feel/cards.js';
import { feelCard } from './feel/lower.js';
import { readVanish, vanishOf } from './vanish.js';
import { readStates, stateBirth } from '../foes/states.js';
import { trailContext } from './juice.js';
import { resolveTrailColor } from '../scene/juice-style.js';
import { peopleRoll, peopleSeed, peopleStands, TAUR_STANDS } from '../foes/people.js';
import { rollEgocube } from '../egocube/egocube.js';
import { statureOf } from '../egocube/cast.js';
import { fieldOf } from './casting.js';
import { settingOfGame } from './cast-setting.js';
import { rowFoe } from './hero-rows.js';
import { FOE_WALKS } from './foe-families.js';
import { struckBody, struckMoves, solidOf, foeCollide } from './struck.js';

const ID = /^[a-z][a-z0-9-]{0,31}$/;
const ENTRY_KEYS = ['class', 'rank', 'skill', 'skin', 'attack', 'also', 'walk', 'vanish', 'states', 'summons', 'pair', 'becomes', 'vehicle', 'dragon', 'downs', 'hp', 'lantern'];
// the entry as the foe resolver takes it (its disposal is the gameworld's: vanish.js; what it calls, the bestiary's; a
// boss of the boss shelf it stands as, its own)
const specOf = ({ vanish, states, summons, pair, becomes, vehicle, dragon, walk, hp, lantern, ...spec }) => spec;
/** A foe that stands as a BOSS OF THE BOSS SHELF (`vehicle`: a row of boss/vehicles.js drawn as a beast, the hydra; or
 * `dragon`: one of boss/dragons.js, its fight on four legs and then risen): the director fights it
 * (worlds/controllable/boss.js), its figure built by the page (gameworld/beast-boss.js), its own class and skin only what
 * the cast says it is. */
export const isDirected = (entry) => typeof entry?.vehicle === 'string' || typeof entry?.dragon === 'string';
/** A dragon's body as it stands: its hit egg round its four-legged length and its risen height, its collider, the height
 * its ground is found from over its feet (a step's: it walks over a rise, never up onto a brazier or what burns on it),
 * the distance it closes to between its moves (inside its idioms' reach). */
export const DRAGON_BODY = Object.freeze({ radius: 2.2, height: 1.2, standoff: 5, egg: Object.freeze({ a: 2.6, c: 2.4, cz: 2.4 }) });
/** A summoner's call (worlds/controllable/summon.js): how many of its summons may be up at once, the seconds between
 * calls, the hero's distance that starts them, how far round it they arrive (m) and the transit they arrive by. */
export const SUMMON = Object.freeze({ count: 3, at: 2, every: 4, radius: 14, ring: 1.8, with: 'smoke' });
const SUMMONS_KEYS = ['foe', 'count', 'bound'];
/** a summoner's summons' ids (each `<its id>-s<k>`), as many as its entry's `summons` mints */
export const summonIds = (id, S) => Array.from({ length: S.count ?? SUMMON.count }, (_, k) => `${id}-s${k + 1}`);
/** a summoner stood with its summons (worlds/controllable/summon.js): its call's rule, and each summons asleep where it
 *  stands, bound to it unless its entry says not; `standOne(p, more)` stands one foe as the caller's cast does */
export function standSummoner(p, B, standOne, more = {}) {
  const S = p.entry.summons, ids = summonIds(p.id, S), n = ids.length, bound = S.bound ?? true;
  const made = standOne(p, { ...more, rule: { ...(more.rule || {}), summon: { ids, at: Math.min(SUMMON.at, n), every: SUMMON.every, wind: r3(resolveFoe(specOf(p.entry)).attack.timing.startup / 60), radius: SUMMON.radius, ring: SUMMON.ring, with: SUMMON.with } } });
  ids.forEach((id) => standOne({ id, eid: S.foe, entry: B[S.foe], at: p.at, heading: p.heading }, { dormant: true, rule: { summoned: { by: p.id, bound } } }));
  return made;
}
/** The most modes a foe is defeated through (its own and the entries it `becomes`, in turn). */
export const MAX_MODES = 4;
/** An entry's modes: itself, then each entry it `becomes`, in turn (worlds/controllable/vanish.js `body.modes`). */
export function modeChain(F, id) {
  const out = [id];
  for (let at = F[id]?.becomes; at !== undefined; at = F[at]?.becomes) out.push(at);
  return out;
}
/** A pair's rows (worlds/controllable/pair.js): what one does when its partner fell (`down`), and how far it stands off. */
export const PAIR_DOWNS = Object.freeze(['enrage', 'revive']);
const PAIR = Object.freeze({ apart: 2.5, back: 6 });
const PAIR_KEYS = ['foe', 'cover', 'down', 'swap'];
// a pair's `pair` (docs/foes.md, relations): another entry of the bestiary that stands with it, the two sharing a fate
function readPair(v, at, id, F) {
  if (!isObj(v)) throw new Error(`${at} is { foe, cover?, down?, swap? }: the bestiary's foe it stands with, whether each covers the other reeling (true), what one does when the other falls (${PAIR_DOWNS.join(' | ')}: enrage) and the share of its health under which it swaps out`);
  for (const k of Object.keys(v)) if (!PAIR_KEYS.includes(k)) throw new Error(`${at}.${k} is not a pair setting (${PAIR_KEYS.join(', ')})`);
  if (!F[v.foe] || v.foe === id) throw new Error(`${at}.foe is another foe of the bestiary (${Object.keys(F).filter((k) => k !== id).join(', ') || 'none yet'})`);
  if (F[v.foe].pair !== undefined || F[v.foe].summons !== undefined) throw new Error(`${at}.foe: '${v.foe}' has a relation of its own (a pair stands with a foe that has none)`);
  if (v.cover !== undefined && typeof v.cover !== 'boolean') throw new Error(`${at}.cover is true (each covers the other reeling) or false`);
  if (v.down !== undefined && !PAIR_DOWNS.includes(v.down)) throw new Error(`${at}.down is what one does when the other falls: ${PAIR_DOWNS.join(' | ')}`);
  if (v.swap !== undefined && !(Number.isFinite(v.swap) && v.swap > 0 && v.swap < 1)) throw new Error(`${at}.swap is the share of its health under which one leaves the field while the other stands, 0 … 1`);
  return { foe: v.foe, ...(v.cover !== undefined ? { cover: v.cover } : {}), ...(v.down !== undefined ? { down: v.down } : {}), ...(v.swap !== undefined ? { swap: v.swap } : {}) };
}
// a summoner's `summons` (foes/classes/summoner.js): another entry of the bestiary, how many it is minted with, and whether
// its fate is bound to the summoner's
function readSummons(v, at, id, F) {
  if (!isObj(v)) throw new Error(`${at} is { foe, count?, bound? }: the bestiary's foe it calls, how many (${SUMMON.count}), and whether they fall with it (true)`);
  for (const k of Object.keys(v)) if (!SUMMONS_KEYS.includes(k)) throw new Error(`${at}.${k} is not a summons setting (${SUMMONS_KEYS.join(', ')})`);
  if (!F[v.foe] || v.foe === id) throw new Error(`${at}.foe is another foe of the bestiary (${Object.keys(F).filter((k) => k !== id).join(', ') || 'none yet'})`);
  if (F[v.foe].class === 'summoner') throw new Error(`${at}.foe: '${v.foe}' is a summoner, and a summoner does not call a summoner`);
  if (v.count !== undefined && !(Number.isInteger(v.count) && v.count >= 1 && v.count <= 8)) throw new Error(`${at}.count is a whole number, 1 to 8`);
  if (v.bound !== undefined && typeof v.bound !== 'boolean') throw new Error(`${at}.bound is true (they fall with it) or false (they fight on)`);
  return { foe: v.foe, ...(v.count !== undefined ? { count: v.count } : {}), ...(v.bound !== undefined ? { bound: v.bound } : {}) };
}
const LEVEL_KEYS = ['from', 'count', 'win', 'density', 'band'];
/** ENEMY DENSITY, a trail's: foes per free beat of a stage (its beats but the trailhead and the exit), as a number 0 … 4
 * or a word; per trail node as { <node>: density }, a node it does not name standing the even one. Below one the beats
 * are skipped evenly, above it the extra foes stand round a beat (as `count` laps them). `count` is a total, density a
 * rate: a level names one. */
export const DENSITY_WORDS = Object.freeze({ none: 0, sparse: 0.5, even: 1, dense: 2, swarm: 3 });
export const MAX_DENSITY = 4;
const readRate = (v, at) => {
  const d = typeof v === 'string' ? DENSITY_WORDS[v] : v;
  if (!(Number.isFinite(d) && d >= 0 && d <= MAX_DENSITY)) throw new Error(`gameworld: ${at} is foes per free beat, 0 to ${MAX_DENSITY}, or a word (${Object.entries(DENSITY_WORDS).map(([w, n]) => `${w} ${n}`).join(', ')})`);
  return v;
};
/** A stage's density: its node's, else the level's one rate, else none said (null). */
export const densityAt = (density, node) => {
  if (density === undefined) return null;
  const v = isObj(density) ? density[node] ?? 'even' : density;
  return typeof v === 'string' ? DENSITY_WORDS[v] : v;
};
/** How a stage its foes stand on is won: `exit` (the default: reach its exit, the foes in the way) or `clear` (every foe on it
 * down, a summoner's summons with it). */
export const FOE_WINS = Object.freeze(['exit', 'clear']);
export const SWARM = 3;
/** How many foes a building's rooms stand when its level names no count (one a room, spread through them). */
export const ROOM_FOES = 6;
export const MAX_FOES = 32;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const r3 = (v) => Math.round(v * 1000) / 1000;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function readBestiary(F) {
  if (!isObj(F) || !Object.keys(F).length) throw new Error('gameworld: foes is the bestiary, { <id>: { class, rank?, skill?, skin?, vanish? } }, at least one (or leave it out)');
  const out = {};
  for (const [id, e] of Object.entries(F)) {
    const at = `gameworld: foes.${id}`;
    if (!ID.test(id)) throw new Error(`${at}: an id is a short lower-case name (letters, digits, hyphens)`);
    if (!isObj(e)) throw new Error(`${at} is { class, rank?, skill?, skin?, vanish? } (classes: ${Object.keys(FOE_CLASSES).join(', ')})`);
    for (const k of Object.keys(e)) if (!ENTRY_KEYS.includes(k)) throw new Error(`${at}.${k} is not a foe setting (${ENTRY_KEYS.join(', ')})`);
    try { resolveFoe(specOf(e)); } catch (err) { throw new Error(`${at}: ${err.message.replace(/^foe: /, '')}`); }
    const vanish = e.vanish !== undefined ? readVanish(e.vanish, `${at}.vanish`) : undefined;
    const states = e.states !== undefined ? readStates(e.states, `${at}.states`) : undefined;
    if (e.vehicle !== undefined && !(VEHICLES[e.vehicle] && VEHICLES[e.vehicle].figure)) throw new Error(`${at}.vehicle is a boss of the boss shelf drawn as a beast (${Object.keys(VEHICLES).filter((k) => VEHICLES[k].figure).join(', ')})`);
    if (e.dragon !== undefined && !DRAGONS[e.dragon]) throw new Error(`${at}.dragon is one of the dragons (${Object.keys(DRAGONS).join(', ')})`);
    if (e.dragon !== undefined && e.vehicle !== undefined) throw new Error(`${at}: a boss of the shelf is a vehicle or a dragon, not both`);
    // (how it walks, a person's or a kin's: one of the walk styles, gameworld/foe-families.js FOE_WALKS)
    if (e.walk !== undefined && !FOE_WALKS[e.walk]) throw new Error(`${at}.walk is how it walks: ${Object.keys(FOE_WALKS).join(', ')}`);
    if (e.hp !== undefined && !(Number.isFinite(e.hp) && e.hp > 0 && e.hp <= 100000)) throw new Error(`${at}.hp is its health as the game plays it, a number over 0`);
    // (a LANTERN hung behind its shoulder, the light in it this colour: scene/channels/controllable/lantern.js)
    if (e.lantern !== undefined && !(typeof e.lantern === 'string' && /^#[0-9a-f]{6}$/i.test(e.lantern))) throw new Error(`${at}.lantern is the colour of the light in a lantern hung behind its shoulder ('#rrggbb')`);
    out[id] = { class: e.class, ...(e.rank !== undefined ? { rank: e.rank } : {}), ...(e.skill !== undefined ? { skill: e.skill } : {}), ...(e.skin !== undefined ? { skin: e.skin } : {}), ...(e.attack !== undefined ? { attack: e.attack } : {}), ...(e.downs !== undefined ? { downs: e.downs } : {}), ...(e.hp !== undefined ? { hp: e.hp } : {}), ...(e.also !== undefined ? { also: e.also } : {}), ...(e.walk !== undefined ? { walk: e.walk } : {}), ...(e.vehicle !== undefined ? { vehicle: e.vehicle } : {}), ...(e.dragon !== undefined ? { dragon: e.dragon } : {}), ...(vanish !== undefined ? { vanish } : {}), ...(states !== undefined && Object.keys(states).length ? { states } : {}) , ...(e.lantern !== undefined ? { lantern: e.lantern } : {}) };
  }
  // (what a summoner calls: read once every entry is known)
  for (const [id, e] of Object.entries(F)) {
    const at = `gameworld: foes.${id}`;
    if (e.class === 'summoner' && e.summons === undefined) throw new Error(`${at}: a summoner names what it calls, summons: { foe, count?, bound? }`);
    if (e.summons !== undefined && e.class !== 'summoner') throw new Error(`${at}.summons: only a summoner calls (its class is ${e.class})`);
    if (e.summons !== undefined) out[id].summons = readSummons(e.summons, `${at}.summons`, id, F);
    if (e.pair !== undefined && e.summons !== undefined) throw new Error(`${at}: a summoner and a pair are two relations; name one`);
    if (e.pair !== undefined) out[id].pair = readPair(e.pair, `${at}.pair`, id, F);
    // MODES (`becomes`: the entry it becomes when defeated, docs/foes.md): another entry, no loop, at most MAX_MODES in all
    if (e.becomes !== undefined) {
      if (typeof e.becomes !== 'string' || !F[e.becomes] || e.becomes === id) throw new Error(`${at}.becomes is the foe of the bestiary it becomes when defeated (${Object.keys(F).filter((k) => k !== id).join(', ') || 'none yet'})`);
      const seen = new Set([id]);
      for (let x = e.becomes; x !== undefined; x = F[x].becomes) {
        if (seen.has(x)) throw new Error(`${at}.becomes: its modes loop back (${[...seen, x].join(' → ')})`);
        seen.add(x);
        if (F[x].summons !== undefined || F[x].pair !== undefined) throw new Error(`${at}.becomes: '${x}' has a relation of its own (a mode is a body, its relations its first's)`);
      }
      if (seen.size > MAX_MODES) throw new Error(`${at}.becomes: ${seen.size} modes, at most ${MAX_MODES}`);
      out[id].becomes = e.becomes;
    }
  }
  return out;
}

// (a summoner on its stand-in calls the walker's)
const fallback = () => Object.fromEntries(Object.keys(FOE_CLASSES).map((c) => [c, { class: c, ...(c === 'summoner' ? { summons: { foe: 'walker' } } : {}) }]));
export const bestiaryOf = (G) => G.foes ?? fallback();

export function readLevelFoes(LF, bestiary, at) {
  const B = bestiary ?? fallback(), ids = Object.keys(B);
  if (LF === true) return { from: ids };
  if (!isObj(LF)) throw new Error(`gameworld: ${at}.foes is true (the bestiary) or { from?: [<id>], count? }`);
  for (const k of Object.keys(LF)) if (!LEVEL_KEYS.includes(k)) throw new Error(`gameworld: ${at}.foes.${k} is not a level's foes setting (${LEVEL_KEYS.join(', ')})`);
  const from = LF.from ?? ids;
  if (!Array.isArray(from) || !from.length) throw new Error(`gameworld: ${at}.foes.from is a list of the bestiary's ids, at least one (${ids.join(', ')})`);
  for (const id of from) if (!B[id]) throw new Error(`gameworld: ${at}.foes.from: '${id}' is not in the bestiary (${ids.join(', ')})`);
  if (LF.count !== undefined && !(Number.isInteger(LF.count) && LF.count >= 1 && LF.count <= MAX_FOES)) throw new Error(`gameworld: ${at}.foes.count is a whole number, 1 to ${MAX_FOES}`);
  if (LF.win !== undefined && !FOE_WINS.includes(LF.win)) throw new Error(`gameworld: ${at}.foes.win is how the stage is won: exit (reach it) or clear (every foe down)`);
  if (LF.density !== undefined && LF.count !== undefined) throw new Error(`gameworld: ${at}.foes: count is a total and density a rate; name one`);
  if (LF.density !== undefined) {
    if (isObj(LF.density)) { if (!Object.keys(LF.density).length) throw new Error(`gameworld: ${at}.foes.density is a rate or { <trail node>: rate }, at least one node`); for (const [n, v] of Object.entries(LF.density)) readRate(v, `${at}.foes.density.${n}`); }
    else readRate(LF.density, `${at}.foes.density`);
  }
  return { from: [...from], ...(LF.count !== undefined ? { count: LF.count } : {}), ...(LF.win !== undefined ? { win: LF.win } : {}), ...(LF.density !== undefined ? { density: LF.density } : {}), ...(LF.band !== undefined ? { band: readBand(LF.band, `${at}.foes.band`) } : {}) };
}

/**
 * A BAND (`levels.<id>.foes.band`): a level's foes fighting as one, so a crowd never swamps the hero. Each fight (a
 * scenario beat's foes, or the level's where its foes name no beat) is a group (worlds/controllable/group.js): only
 * `attackers` of it press in at a time (its attack tokens, dealt to those nearest the hero), the rest holding a ring
 * round her at `ring` metres, spaced apart, until one falls and the next comes in; each is aware of her all round
 * within `aware` metres (mind.js `near`: whichever way it faces, a clear line still needed), and what one sees the whole
 * fight sees (`shareSight`). Unwoken, a fight holds where it stands. `faces`: a cast member the story stands among them
 * (a merchant they hold), each foe within twice the ring of it turned to it as the level starts. `true` is the band's
 * defaults; absent, every foe its own mind, as it always was.
 */
export const BAND = Object.freeze({ attackers: 2, aware: 20, ring: 6 });
const BAND_KEYS = ['attackers', 'aware', 'ring', 'faces'];
export function readBand(b, at) {
  if (b === true) return { ...BAND };
  if (!isObj(b)) throw new Error(`gameworld: ${at} is true (the band's defaults: ${JSON.stringify(BAND)}) or { ${BAND_KEYS.join('?, ')}? }`);
  for (const k of Object.keys(b)) if (!BAND_KEYS.includes(k)) throw new Error(`gameworld: ${at}.${k} is not a band's setting (${BAND_KEYS.join(', ')})`);
  if (b.attackers !== undefined && !(Number.isInteger(b.attackers) && b.attackers >= 1)) throw new Error(`gameworld: ${at}.attackers is how many press in at a time, a whole number from 1`);
  for (const k of ['aware', 'ring']) if (b[k] !== undefined && !(Number.isFinite(b[k]) && b[k] > 0)) throw new Error(`gameworld: ${at}.${k} is metres, over 0`);
  if (b.faces !== undefined && !(typeof b.faces === 'string' && b.faces)) throw new Error(`gameworld: ${at}.faces is a cast member's id`);
  return { ...BAND, ...b };
}
/** A band's conduct on each of a stage's foes (stood by hostileCast): each fight a group, each foe aware all round. */
function bandEntities(entities, band, level, beatOf) {
  return entities.map((e) => {
    if (e.team !== 'foes' || !e.rule?.mind || e.rule.mind.group !== undefined) return e;
    const id = `band-${level}-${beatOf[e.id] ?? 'level'}`;
    const group = { id, plan: [{ pattern: 'encircle', radius: band.ring }], attackers: band.attackers, shareSight: true, travel: 'hold', spacing: 2.5 };
    return { ...e, rule: { ...e.rule, mind: { ...e.rule.mind, group }, near: { r: band.aware, back: 0 }, sightRange: Math.max(e.rule.sightRange ?? 0, band.aware) } };
  });
}
/** The band's foes turned to the one it holds (its `faces`, a cast member stood among them), as the level starts. */
export function bandFaces(G, level, entities) {
  const LF = G.levels?.[level]?.foes, who = isObj(LF) && isObj(LF.band) ? LF.band.faces : undefined;
  const held = who ? entities.find((e) => e.id === who) : null;
  if (!held) return entities;
  const q = held.transform.pos, near = 2 * readBand(LF.band, `levels.${level}.foes.band`).ring;
  return entities.map((e) => {
    if (e.team !== 'foes' || !e.transform?.pos) return e;
    const p = e.transform.pos, dx = q[0] - p[0], dy = q[1] - p[1];
    return Math.hypot(dx, dy) <= near ? { ...e, transform: { ...e.transform, heading: r3(Math.atan2(dy, dx)) } } : e;
  });
}

export function fieldedIds(G0) {
  const used = new Set();
  // (only the levels built: a megaworld's slice leaves the rest on the horizon, their foes never met)
  const cut = sliceOf(G0.megaworld), G = cut ? { ...G0, ids: G0.ids.filter((id) => cut.has(id)), levels: Object.fromEntries(Object.entries(G0.levels).filter(([id]) => cut.has(id))) } : G0;
  for (const id of G.ids) { const LF = G.levels[id].foes; if (LF !== undefined) for (const f of readLevelFoes(LF, G.foes, `levels.${id}`).from) used.add(f); }
  // (and what a level's wave gauntlet wakes: gauntlet.js)
  for (const f of gauntletIds(G)) used.add(f);
  // (and what its tasks' fights wake: fights.js)
  for (const f of taskFoeIds(G)) used.add(f);
  // (and who its streets bring: brawl-cast.js)
  for (const f of streetFoeIds(G)) used.add(f);
  // (and who its factions fight with: factions.js)
  for (const f of factionFoeIds(G.factions)) used.add(f);
  // (and who answers mayhem: law.js)
  for (const f of lawFoeIds(G.law)) used.add(f);
  // (and what a summoner it fields calls, and who a pair stands with)
  for (const id of [...used]) { const E = bestiaryOf(G)[id]; if (E?.summons) used.add(E.summons.foe); if (E?.pair) used.add(E.pair.foe); }
  // (and the modes each of them becomes)
  for (const id of [...used]) for (const m of modeChain(bestiaryOf(G), id)) used.add(m);
  return Object.keys(bestiaryOf(G)).filter((id) => used.has(id));
}

/** The throw a people foe's card asks it be made with (foes/attacks.js isThrow), or null. */
export const foeThrowOf = (entry) => { try { const w = resolveFoe(specOf(entry)).attack.way; return isThrow(w) ? w : null; } catch { return null; } };
export const foeLook = (entry) => { const f = resolveFoe(specOf(entry)); return { ...f.skin, ...(f.strike ? { strike: f.strike } : {}), ...(f.strike && f.attack.way ? { way: f.attack.way } : {}), ...(f.attack.also ? { also: { way: f.attack.also.way, timing: f.attack.also.timing } } : {}) }; };

/** A people's roll (foes/people.js): its class's role, its people and facets, in the game's setting, on the entry's own
 * seed. The run makes its sheet from it, and the field rolls the same sheet to draw it. */
export const peopleRollOf = (G, id, entry) => peopleRoll(entry.skin, foeClass(entry.class), { seed: peopleSeed(G.seed, id), setting: settingOfGame(G) });
export const isPeople = (entry) => entry?.skin?.people !== undefined;
export const isDressed = (entry) => entry?.skin?.dress !== undefined;
export const dressOf = (G, id, entry) => dressOrders(entry.skin, { seed: peopleSeed(G.seed, id), tradition: settingOfGame(G).tradition ?? null, title: `${G.name ?? G.id} ${id}` });
export const isModel = (entry) => isModelSkin(entry?.skin);
/** A BOT of the run and gun's (gameworld/bots.js): a humanoid made through the hero door (`skin.bot`), or a drone drawn on
 * the page from its groundforce card (`skin.drone`). */
export const isBot = (entry) => entry?.skin?.bot !== undefined;
export const isDrone = (entry) => entry?.skin?.drone !== undefined;

const freeBeats = (ends) => (ends?.beats ?? []).filter((b) => b.beat !== 'exit' && b.beat !== 'trailhead');
// A SNEAK's stage (`ends.sneak`, levels.js levelOrder: a stage with guards): a foe stands on no guard's post and on no beat
// its sight reaches the spawn from (the farthest-seeing class it may be, mind/vocab.js SIGHTS, and SNEAK_MARGIN more), so
// nobody sees the hero before its first press; a beat that close is left to the guards' own spacing, empty.
const SNEAK_MARGIN = 2, POSTED = 1.5;
function sneakBeats(beats, ends, from, B) {
  if (!ends?.sneak) return beats;
  const reach = Math.max(0, ...from.map((eid) => SIGHTS[foeClass(B[eid].class).mind?.sight]?.knobs.sightRange ?? 0)) + SNEAK_MARGIN;
  const near = (a, b, r) => Math.hypot(a[0] - b[0], a[1] - b[1]) < r;
  return beats.filter((b) => !(ends.sneak.posts ?? []).some((p) => near(p, b.at, POSTED)) && !near(ends.spawn, b.at, reach));
}
// the k-th of n bodies round a point, `r` out, the first on it
const round = (at, k, n, r) => (k === 0 ? at : [r3(at[0] + r * Math.cos((2 * Math.PI * k) / n)), r3(at[1] + r * Math.sin((2 * Math.PI * k) / n)), at[2]]);

export function foePlacements(G, level, ends) {
  const LF = G.levels[level]?.foes;
  if (LF === undefined) return [];
  // A SKETCHED MAP's fights (grid-ends.js `encounters`, an approved sketch's marks): its foes stand round each mark, as
  // many as it says, of the bestiary entry its kind names; a mark of a kind the bestiary has not is left a mark. The
  // walk's beats are the stand-in only where a map says nothing of its fights.
  // THE PLAY LAYER's foes (level/grid-ends.js `placed`, level design's): each where it was placed, facing its yaw; with a
  // sketched map's remaining fights (a block level design cast stands only its own)
  if (ends.placed?.length) {
    const B = bestiaryOf(G), read = readLevelFoes(LF, G.foes, `levels.${level}`), out = [];
    for (const p of ends.placed) {
      if (!B[p.eid] || !read.from.includes(p.eid)) continue;
      out.push({ id: `foe-${p.eid}-${out.filter((x) => x.eid === p.eid).length + 1}`, eid: p.eid, entry: B[p.eid], at: p.at, heading: p.heading, encounter: p.segment, piece: p.id });
    }
    if (ends.encounters) for (const x of foePlacements(G, level, { ...ends, placed: undefined })) out.push({ ...x, id: `foe-${x.eid}-${out.filter((y) => y.eid === x.eid).length + 1}` });
    return out;
  }
  if (ends.encounters) {
    const B = bestiaryOf(G), out = [], read = readLevelFoes(LF, G.foes, `levels.${level}`);
    for (const E of ends.encounters) {
      const eid = E.kind && B[E.kind] && read.from.includes(E.kind) ? E.kind : null;
      if (!eid) continue;
      const entry = B[eid];
      for (let j = 0; j < E.count; j++) out.push({ id: `foe-${eid}-${out.filter((p) => p.eid === eid).length + 1}`, eid, entry, at: round(E.at, j, E.count, 2.5), heading: facing(E.at, ends.spawn), encounter: E.segment, ...(E.beat ? { beat: E.beat } : {}), ...(E.after ? { after: E.after } : {}) });
    }
    return out;
  }
  const read = readLevelFoes(LF, G.foes, `levels.${level}`), B = bestiaryOf(G), out = [];
  const free = sneakBeats(freeBeats(ends), ends, read.from, B);
  if (!free.length) return [];
  // (a stage whose beats name their trail node, a side strip's segments: each node's beats at that node's density, in
  // order along the way; else the stage's node for all of them)
  const groups = free.some((b) => b.node !== undefined) ? free.reduce((g, b) => { const last = g[g.length - 1]; if (last && last.node === b.node) last.beats.push(b); else g.push({ node: b.node, beats: [b] }); return g; }, []) : [{ node: ends.node, beats: free }];
  let gk = 0;
  for (const { node, beats } of groups) placeAlong(beats, node);
  return out;
  function placeAlong(beats, node) {
    // (a building's rooms are many: it stands ROOM_FOES by default, spread through them from the way in to the goal)
    // (a density, the trail's: its node's rate of foes per free beat)
    const rate = densityAt(read.density, node);
    const indoors = ends.use !== undefined, { from, count = rate !== null ? Math.min(MAX_FOES, Math.round(rate * beats.length)) : indoors ? Math.min(ROOM_FOES, beats.length) : beats.length } = read;
    if (!count) return;
    const along = (indoors || rate !== null) && count < beats.length ? Array.from({ length: count }, (_, k) => beats[Math.floor(((k + 0.5) * beats.length) / count)]) : beats;
    for (let k = 0; k < count; k++) {
      const beat = along[k % along.length], lap = Math.floor(k / along.length), eid = from[k % from.length], entry = B[eid];
      const back = (k % along.length) ? along[(k % along.length) - 1].at : ends.spawn;
      const at = lap ? round(beat.at, lap, Math.ceil(count / along.length), 2.5) : beat.at;
      const pack = MOVES[foeClass(entry.class).move].group ? SWARM : 1;
      for (let j = 0; j < pack; j++) out.push({ id: `foe-${eid}-${out.filter((p) => p.eid === eid).length + 1}`, eid, entry, at: round(at, j, pack, 1.2), heading: facing(at, back), ...(pack > 1 ? { group: `${eid}-${gk + k + 1}` } : {}) });
    }
    gk += count;   // (a pack's name counts on along the stage, past the node before)
  }
}

// a beast's body in the field, by its grown size (foes/fit.js bodyOf) drawn at its game scale (its class's presence):
// what it collides with and where it is hit
function beastBody(measured, scale) {
  const extent = measured.extent * scale, height = measured.height * scale;
  return {
    rule: { eye: 0, step: 0.3, stride: r3(Math.max(0.3, extent * 0.6)), collideRadius: r3(clamp(extent * 0.25, 0.15, 2.5)), collideHeight: r3(Math.max(0.2, height)) },
    egg: { a: r3(clamp(extent * 0.3, 0.2, 3)), c: r3(Math.max(0.15, height / 2)), cz: r3(Math.max(0.15, height / 2)) },
  };
}

// a people's body in the field: a person's, at its rolled stature grown by its rank
function peopleBody(height, scale) {
  const h = height * scale;
  return {
    rule: { eye: 0, step: 0.3, stride: r3(1.6 * scale), collideRadius: r3(0.3 * scale), collideHeight: r3(h) },
    egg: { a: r3(PERSON.a * scale), c: r3(h / 2), cz: r3(h / 2) },
  };
}

// a foe's figure into the part, by its skin (a game's own, a model, a people, a beast), and the body it stands in
// (a routed rail's foe WALKS AS ITS BODY DOES, foe-families.js: on the library it runs the library's run and walks its
// walk, its own door gaits (a jog and a walk, solved on its rig) over them where it was made with them; a body of its
// own clips walks its walk; the page fits each to the body, gaitFit)
const walkedOn = (F) => {
  if (F.library) {
    const L = LIBRARY_STATES[F.library];
    return { ...F, clips: { ...F.clips, forward: L.forward, strafe: L.strafe, walk: L.walk }, moves: { ...(F.moves ?? {}), forward: 'jog', strafe: 'jog', walk: 'walk' } };
  }
  return F.clips?.turn && !F.clips.walk ? { ...F, clips: { ...F.clips, walk: F.clips.turn } } : F;
};

// (a foe that carries a LANTERN behind its shoulder, its entry's `lantern`: its figure says it, behind the shoulder away
// from its weapon hand, and the page hangs it)
function figureFor(G, C, part, id, eid, entry, f, opts = {}) {
  const had = part.figures[id], out = figureFor0(G, C, part, id, eid, entry, f, opts);
  if (entry.lantern && !had && part.figures[id]) part.figures[id] = { ...part.figures[id], lantern: { colour: entry.lantern, side: entry.skin?.gear?.right ? 'L' : 'R' } };
  return out;
}
function figureFor0(G, C, part, id, eid, entry, f, { ref = null, figure = null } = {}) {
  // (and a thrower's THROW, a card's: its `throw` state the throw it was made with, foes/attacks.js; worlds/controllable/mind.js
  // plays it before its round leaves)
  const throwWord = isThrow(f.attack.way) ? f.attack.way : null;
  // (and a world whose people go on FOOT as persons, foot.js: its people walk under their walk's pace and jog over it,
  // each gait on its own measured stride, as a routed rail's do; none, as it was)
  const gait = gaitRouted(G) ? foeGaitOf(entry) : null, walked0 = (F) => (gait || G?.foot ? walkedOn(F) : F);
  const walked = (F) => { const W = walked0(F); return throwWord ? { ...W, moves: { ...(W.moves ?? {}), throw: throwWord } } : W; };
  const had = part.figures[id];
  if (figure) {
    // a game's own person, made by its own door: drawn as it is, at a person's height grown by its rank
    part.figures[id] = figure;
    return peopleBody(2 * PERSON.c, f.scale);
  }
  if (isModel(entry)) {
    // a MODEL made elsewhere (foes/model.js): worn as a person on the library, stood at its height grown by its rank
    part.figures[id] = had ?? walked(gait ? { ...modelFigure(ref, f.measured.height), castLit: true } : modelFigure(ref, f.measured.height));
    return peopleBody(f.measured.height, f.scale);
  }
  if (isBot(entry)) {
    // a BOT (gameworld/bots.js), made through the hero door: on the library as any made person is, at the hero's height
    part.figures[id] = had ?? walked(libraryFigure(ref));
    return peopleBody(f.measured.height, f.scale);
  }
  if (isDrone(entry)) {
    // a DRONE (gameworld/bots.js): its groundforce card drawn on the page in the cel at its span, nothing minted
    part.figures[id] = had ?? { unit: droneUnit(entry.skin.drone) };
    return beastBody(f.measured, f.scale);
  }
  if (isDressed(entry)) {
    // a person dressed as a crew's (foes/dress.js), made through the hero door: on the library as any made person is
    part.figures[id] = had ?? walked(libraryFigure(ref));
    return peopleBody(f.measured.height, f.scale);
  }
  if (isPeople(entry)) {
    // a people plays its own moves as a cast member does (casting.js fieldOf: a person, and a beast-kin on the tiered
    // body, over the library's; a people of the operator's own below the hero door on its creature clips), drawn from
    // the sheet the run made it from
    const sheet = C.sheets[eid] ?? (C.sheets[eid] = rollEgocube(peopleRollOf(G, eid, entry)));
    // (a TAUR, its skin's `taur`: its torso stood on that beast's body, the beast's own sketch beside its own (`<ref>-taur`,
    // the runner's step), walking on its gaits: figures/taur.js, world-scene.js)
    const taur = entry.skin?.taur ? { taur: foeFigure(`${ref}-taur`, { species: entry.skin.taur, gait: { fly: false } }) } : {};
    part.figures[id] = had ?? { ...walked(fieldFigure(ref, fieldOf({ body: 'person', sheet }))), ...taur };
    return peopleBody(statureOf({ body: 'person', sheet }) * peopleStands(entry.skin) * (entry.skin?.taur ? TAUR_STANDS : 1), f.scale);
  }
  part.figures[id] = had ?? foeFigure(ref, { species: f.body, ...(f.strike ? { strike: f.strike } : {}), ...(f.strike && f.attack.way ? { way: f.attack.way } : {}), ...(f.attack.also ? { also: { way: f.attack.also.way, timing: f.attack.also.timing } } : {}), ...(gait ? { gait } : {}) });
  return beastBody(f.measured, f.scale);
}

// a held swing's slot and rule thrown at its strike zone (foes/zones.js), for a body `stature` metres tall
// (its aim: the zone's middle on the hero, in the figure's own frame (its height over the body's scale), which the bake
// searches the arm's pitch for on the rig, worlds/world-kinds.js aimedKeys; the pitch from the body's proportions its guess)
function zonedSlot(stature, scale = 1) {
  const zone = zoneOf(stature), Z = STRIKE_ZONES[zone], A = Z.words ? zoneAim(stature, HERO, zone) : null, band = zoneBand(zone);
  return {
    slot: { zone: { id: zone, band }, ...(Z.words ? { words: { ...Z.words } } : {}), ...(A ? { aim: { pitch: Math.round((90 - A.drop) * 10) / 10, height: Math.round(((band[0] + band[1]) / 2 / (scale > 0 ? scale : 1)) * 1000) / 1000, sink: A.sink, bend: A.bend } } : {}), ...(Z.moves.lunge ? { strikeLunge: Z.moves.lunge, ...(Z.moves.stop ? { strikeLungeStop: Z.moves.stop } : {}) } : {}) },
    rule: Z.moves.combo ? { meleeCombo: true } : {},
  };
}

/**
 * THE STAND STEP every hostile goes through (the bestiary's, a shooter's hunters, a sneak's guards): one foe stood into a
 * part's { figures, entities }, its figure and its entity, with everything layer 0 carries (its class's mind and attack,
 * its hit egg and health, its death in the game's register, its base states, the target rim and its bar).
 *   p      { id, eid?, entry, at, heading, group? }   the placement; `entry` a bestiary entry ({ class, skin?, … })
 *   ref    the figure's sketch (its people's, its model's, its beast's)
 *   figure a figure already made (a game's own person on the library): drawn as it is, on a person's body
 *   more   { rule?, dormant?, modeRefs? }   what the bestiary lays beside (a summoner's call, a summons' sleep, its modes'
 *          figures' sketches)
 *   tune   { team?, rule?, body?, weapon? }   a game type's own numbers over the class's (a shooter's gun, a sneak's
 *          unhittable watchers), laid last and kept small: the class says what it is, the game what it plays at
 *   ctx    { rim, sheets }   the world's rim colour and the people's sheets rolled (hostileCast shares them)
 * → the entity. Pure.
 */
export function standFoe(G, part, p, { ref = null, figure = null, more = {}, tune = null, ctx = null } = {}) {
  const C = ctx ?? { rim: targetRimOf(G), sheets: {} };
  const f = resolveFoe({ ...specOf(p.entry), ...(p.group ? { group: p.group } : {}) });
  // A BOSS OF THE BOSS SHELF (`vehicle`, the hydra): stood as the director stands it (boss/stand.js vehicleEntity), under
  // this foe's own id (so a page won by its foes down counts it), on the foes' team, its health its rank's, its figure the
  // beast its row is drawn as, built on the page (`beastBoss`, world-scene.js)
  // A DRAGON (`dragon`): a human boss of the director's, its fight boss/dragons.js's, its body on four legs its primary
  // form and its rise the risen form's figure swapped onto it (both built on the page, `dragon`, world-scene.js); its
  // class's rule moving it between its moves but never its class's weapon (its idioms are all it does: a dragon swings
  // no sword); `more.arena` ({ center, r }) the ground its rise's event burns; `more.room` the span it is kept to (no move
  // till the pilot is in it, worlds/controllable/boss.js) and `more.guard` the metres from where it stands it guards (a
  // target farther is not its business, mind.js: a lair's cave run, lair.js); `more.counts` each of its blows that lands a
  // hit (the level's hp takes it, worlds/controllable/boss.js `counts`: a lair's); `more.meet` off the HUD till the pilot
  // first comes into its room
  if (typeof p.entry.dragon === 'string') {
    const id = p.entry.dragon, fig = p.eid ? `foe-${p.eid}` : p.id, risen = `${fig}-risen`, row = dragonBoss(id), T = tune ?? {};
    part.figures[fig] = { dragon: { id, form: 'primary' } };
    part.figures[risen] = { dragon: { id, form: 'risen' } };
    const { loadout: _lo, meleeCombo: _mc, meleeSeek: _ms, ...moving } = f.entity.rule;
    const e = {
      id: p.id, team: T.team ?? 'foes',
      rule: { ...moving, standoff: DRAGON_BODY.standoff, collideHeight: DRAGON_BODY.height, collideRadius: DRAGON_BODY.radius, boss: { ...bossRule(row, { seed: 1, first: 2.5, figures: { [DRAGON_RISE.look]: risen }, ...(more.arena ? { arena: { ...more.arena } } : {}) }), ...(more.room ? { room: [...more.room] } : {}), ...(more.counts ? { counts: true } : {}), ...(more.meet ? { meet: true } : {}) }, ...(more.guard ? { post: [...p.at], guardRadius: more.guard } : {}), mind: { ...(f.entity.rule.mind ?? {}), ...bossMind(row), rank: 'boss', ...(more.guard ? { motivation: 'guard' } : {}) } },
      body: { type: 'figure-rig', figure: fig, hittable: true, hp: f.toll.hp, poise: 2, radius: DRAGON_BODY.radius, egg: { ...DRAGON_BODY.egg }, hpBar: 'none', ...struckBody(G) },
      transform: { pos: p.at, heading: p.heading ?? 0 },
    };
    part.entities.push(e);
    return e;
  }
  if (isDirected(p.entry)) {
    const fig = p.eid ? `foe-${p.eid}` : p.id;
    part.figures[fig] = { beastBoss: p.entry.vehicle };
    const e = vehicleEntity(p.entry.vehicle, { at: p.at, heading: p.heading ?? 0, hp: f.toll.hp, team: (tune ?? {}).team ?? 'foes', name: p.id, figure: fig, seed: 1 });
    part.entities.push(e);
    return e;
  }
  // (its figure is its ENTRY's, `foe-<entry>`, shared by every body that entry stands, a summons or a mode included: the
  // page builds each body its own rig from one pack; a game's own figure, made per body, keeps the body's name)
  const fig = !figure && p.eid ? `foe-${p.eid}` : p.id;
  const b = figureFor(G, C, part, fig, p.eid, p.entry, f, { ref, figure });
  // (a STRUCK game's foe reels on its hit, never its broken guard: gameworld/struck.js struckMoves)
  if (part.figures[fig]) part.figures[fig] = struckMoves(G, part.figures[fig]);
  // its MODES (`becomes`): each a figure of its own on the same stick figure, its health and its class's rule; only the
  // last, layer 0, dies (worlds/controllable/vanish.js), so the death is the last's
  const B = G ? bestiaryOf(G) : null, chain = B && p.eid && p.entry.becomes !== undefined ? modeChain(B, p.eid) : null;
  const modes = chain ? chain.map((eid, k) => {
    if (!k) return { figure: fig, hp: f.toll.hp };
    const fk = resolveFoe(specOf(B[eid])), id = `foe-${eid}`;
    figureFor(G, C, part, id, eid, B[eid], fk, { ref: more.modeRefs?.[eid] ?? null });
    const lo = fk.entity.rule.loadout ? { loadout: fk.entity.rule.loadout.map((slot) => ({ ...slot, figure: id })) } : {};
    return { figure: id, hp: fk.toll.hp, rule: { ...fk.entity.rule, ...lo } };
  }) : null;
  const last = chain ? B[chain[chain.length - 1]] : p.entry;
  // (a blade's slot names the body's own figure: the World page draws a body with a loadout as its slots' figures, one
  // per weapon, so a slot naming none would leave the body undrawn)
  // (a routed rail's held swing thrown AT the hero: its STRIKE ZONE by how tall it stands against the hero, foes/zones.js,
  // each direction's verb, the swing aimed at the zone, the step in with it and, low, the string from side to side)
  const zoned = gaitRouted(G) && !figure ? zonedSlot(b.rule.collideHeight, f.scale) : null;
  // (a BEAST's blow at its zone too: its bite measured off its head on the page, gameworld/foe-blade.js; its way its card's)
  const beastZone = zoned && f.strike && !isPeople(p.entry) && !isModel(p.entry) && !isBot(p.entry) && !isDrone(p.entry) ? { zone: zoned.slot.zone, bite: 'head' } : null;
  const loadout = f.entity.rule.loadout ? { loadout: f.entity.rule.loadout.map((slot) => ({ ...slot, figure: fig, ...(zoned && slot.swing ? zoned.slot : {}), ...(beastZone && slot.strike === 'melee' && !slot.swing ? beastZone : {}) })) } : {};
  // (a machine's PATTERN, gameworld/bots.js: its move's words and its gun over its class's, under a game type's own tune)
  const MP = machinePattern(p.entry, f);
  const T = tune ?? {}, weapon = T.weapon ?? MP?.weapon ?? f.entity.weapon;
  const e = {
    id: p.id, team: T.team ?? 'foes',
    rule: { ...f.entity.rule, ...(MP?.rule ?? {}), ...b.rule, ...loadout, ...(zoned && (f.entity.rule.loadout ?? []).some((l) => l.swing) ? zoned.rule : {}), ...(more.rule || {}), ...(T.rule || {}), ...((gaitRouted(G) || G?.foot) && !figure ? { gaitFit: true } : {}),
      // (a routed beast's own move POSED: its brace, its dive and its stun each a state, worlds/controllable/foe.js)
      ...(gaitRouted(G) && !figure && f.entity.rule.foe && !isPeople(p.entry) && !isModel(p.entry) && !isBot(p.entry) && !isDrone(p.entry) ? { foe: { ...f.entity.rule.foe, poses: true } } : {}) },
    ...(weapon ? { weapon: { ...weapon } } : {}),
    // (its hp bar over it only while the hero targets it, clear of its body: the World page's foe bars)
    // (and a rim of light round it while it is the one targeted, in the world's accent: the page's target rim)
    // (its base STATES, born in: foes/states.js, carried by layer 0 and so by every mode it wears)
    body: { type: 'figure-rig', figure: fig, hittable: true, hp: f.toll.hp, poise: 2, radius: b.rule.collideRadius, egg: b.egg, hpBar: 'target', targetRim: C.rim, ...(gaitRouted(G) ? { targetRimOn: 'lock' } : {}), ...(f.scale !== 1 ? { scale: f.scale } : {}), vanish: vanishOf(G, last), ...(modes ? { modes } : {}), ...(p.entry && p.entry.states ? { born: stateBirth(p.entry.states, { height: 2 * b.egg.cz }) } : {}), ...struckBody(G), ...(solidOf(G) ? { collide: foeCollide(b.rule.collideRadius, 2 * b.egg.cz) } : {}), ...(T.body || {}) },
    transform: { pos: p.at, heading: p.heading },
    ...(more.dormant ? { dormant: true } : {}),
    // (one kept away until it is brought, and where it may be set down then: the law's police, levels.js policeCast)
    ...(more.gone ? { gone: true } : {}), ...(Array.isArray(more.posts) ? { posts: more.posts } : {}),
  };
  // (its genre's row: how hard a game's foes are, hero-rows.js rowFoe; and its own health over all of it, the entry's `hp`)
  const row = rowFoe(G, e), made = Number.isFinite(p.entry.hp) && row.body ? { ...row, body: { ...row.body, hp: p.entry.hp } } : row;
  part.entities.push(made);
  return made;
}

/** THE RAIL a side strip's foes fight on (worlds/controllable/foe.js RAIL). A foe STANDS ON THE RAIL from the start, in
 * the hero's plane, so it is seen coming and a jump is timed on it. An AMBUSH is rare: one foe in `ambush` (never one of
 * the first `ambushAfter`, which teach the stomp) waits on the land behind the lane (`back` m behind it, a little under
 * its floor) and comes in on an arc when the hero is within `wake` m of its place. */
export const RAIL = Object.freeze({ back: -5.5, drop: 0.85, wake: 9, time: 0.7, arc: 1.4, ambush: 6, ambushAfter: 4, apart: 1.3 });
/** Does the k-th foe laid on a rail wait off it (an ambush)? Rare, and never among the first. */
export const railAmbush = (k) => k >= RAIL.ambushAfter && (k - RAIL.ambushAfter) % RAIL.ambush === RAIL.ambush - 1;

export function hostileCast(G, level, ends, { refs, hero = true, hurt = null, rail = null } = {}) {
  const P = foePlacements(G, level, ends);
  if (!P.length) return null;
  const figures = {}, entities = [], part = { figures, entities };
  // the target rim's colour: the world's accent (its juice's trail palette), the same on every foe it lays
  const ctx = { rim: targetRimOf(G), sheets: {} };
  const standOne = (p, more = {}) => standFoe(G, part, p, { ref: refs[p.eid], more: { ...more, modeRefs: refs }, ctx });
  const B = bestiaryOf(G);
  // A FIGHT THAT COMES (a scenario beat's `after`, level/map-sketch.js): its foes are minted asleep and woken when every
  // foe of the fight before it is down, a banner saying so: the trail's fights come one at a time, in their order
  const came = [...new Set(P.filter((p) => p.after && P.some((q) => q.beat === p.after)).map((p) => p.beat))];
  const waits = (p) => !!p.after && came.includes(p.beat);
  for (const p of P) {
    const S = p.entry.summons, Q = p.entry.pair;
    if (Q) {
      // a PAIR (worlds/controllable/pair.js): its partner stands beside it, each naming the other
      const h = p.heading ?? 0, side = [Math.cos(h + Math.PI / 2) * PAIR.apart, Math.sin(h + Math.PI / 2) * PAIR.apart];
      const pid = `${p.id}-p`, rows = { cover: Q.cover ?? true, down: Q.down ?? 'enrage', ...(Q.swap !== undefined ? { swap: Q.swap, back: PAIR.back } : {}) };
      standOne(p, { rule: { pair: { with: pid, ...rows } } });
      standOne({ id: pid, eid: Q.foe, entry: B[Q.foe], at: [r3(p.at[0] + side[0]), r3(p.at[1] + side[1]), p.at[2]], heading: p.heading }, { rule: { pair: { with: p.id, ...rows } } });
      continue;
    }
    if (!S) { standOne(p, waits(p) ? { dormant: true } : {}); continue; }
    // a SUMMONER (foes/classes/summoner.js): its summons minted with it, asleep where it stands, called a few at a time
    // (worlds/controllable/summon.js); bound, they fall with it
    standSummoner(p, B, standOne);
  }
  // on a side strip's rail: each body that stands (a summons sleeps on its summoner) is ON the rail where it was stood,
  // held to the lane in all it does; a rare one (railAmbush) waits behind the lane and comes in
  // (a side map says its own rail in its ends: side-map/cast.js sideMapEnds)
  rail = rail ?? ends?.rail ?? null;
  if (rail) {
    let k = 0;
    const taken = [];
    for (const e of entities) {
      if (e.dormant) continue;
      // (its place ON the lane: a foe stood round a beat, a swarm's, is brought onto it, and along it clear of the last
      // one stood there, so no two stand in one spot)
      let y = e.transform.pos[1];
      while (taken.some((t) => Math.abs(t - y) < RAIL.apart)) y = r3(y + RAIL.apart);
      taken.push(y);
      const at = [0, y, e.transform.pos[2]], wait = railAmbush(k++), line = { a: [0, -RAIL.wake], b: [0, r3(rail.length + RAIL.wake)], join: at, heading: e.transform.heading };
      e.rule = { ...e.rule, rail: wait ? { ...line, wait: true, wake: RAIL.wake, time: RAIL.time, arc: RAIL.arc } : line };
      e.transform = wait ? { ...e.transform, pos: [RAIL.back, at[1], r3(at[2] - RAIL.drop)], heading: 0 } : { ...e.transform, pos: at };
    }
  }
  // (a BAND: each fight a group, each foe aware all round, readBand)
  const band = readLevelFoes(G.levels[level].foes, G.foes, `levels.${level}`).band;
  if (band) entities.splice(0, entities.length, ...bandEntities(entities, band, level, Object.fromEntries(P.filter((p) => p.beat).map((p) => [p.id, p.beat]))));
  // the hero takes their hits: hittable (a person's egg over its feet, or under the eye a first-person walker walks at);
  // a hero with legs stomps them (worlds/controllable/foe.js)
  const pilot = { ...(hero ? { rule: { stomp: { ...stompOf(G), ...(hurt > 0 ? { hurt } : {}) } } } : {}), body: { hittable: true, radius: 0.5, egg: { ...PERSON, cz: hero ? PERSON.c : PERSON.c - 1.7 } } };
  // (the cues that bring a waiting fight: each fall of the fight before it counted, the wave woken at the count)
  const cues = came.flatMap((beat) => {
    const mine = P.filter((p) => p.beat === beat), before = P.filter((p) => p.beat === mine[0].after), v = `__came_${beat.replace(/[^a-z0-9]+/gi, '_')}`;
    return [...before.map((q) => ({ id: `fell-${q.id}`, when: { down: q.id }, once: true, then: { add: v, by: 1 } })),
      { id: `come-${beat}`, when: { var: v, gte: before.length }, once: true, then: mine.map((p) => ({ spawn: p.id })) }];
  });
  return { figures, entities, pilot, ...(cues.length ? { play: { cues } } : {}) };
}

/** The hero's stomp (worlds/controllable/foe.js `rule.stomp`): the world's feel card's bounce when it stomps (its
 * `land: stomp`), else the action lab's platformer card's; a blow of the hero's (HERO.blow, the foes' hp frame); the
 * mercy after a touch, its card's `hit.mercy` frames. */
export function stompOf(G) {
  const own = G.feel ? feelCard(G.feel) : null, C = own && own.land?.model === 'stomp' ? own : FEELS.platformer;
  const r3 = (v) => Math.round(v * 1000) / 1000, mercy = (own ?? C).hit?.mercy || C.hit.mercy;
  return { low: C.land.low, high: r3(C.land.high), blow: HERO.blow, mercy: r3(mercy / FPS) };
}

/** A stage won by clearing it (`levels.<id>.foes.win: 'clear'`): its mechanics with the exit's reach replaced by every
 * foe stood on it down (game/mechanics.js defeat-all over the cast's own falls: a summoner's summons counted, those it
 * never called dropped as it falls); a stage that names no clear, or stands none, as it was. */
export function withFoeWin(G, level, ends, mechanics) {
  const LF = G.levels[level]?.foes;
  if (LF === undefined || readLevelFoes(LF, G.foes, `levels.${level}`).win !== 'clear') return mechanics;
  const B = bestiaryOf(G), P = foePlacements(G, level, ends);
  const count = P.reduce((n, p) => n + 1 + (B[p.eid]?.summons ? B[p.eid].summons.count ?? SUMMON.count : 0) + (B[p.eid]?.pair ? 1 : 0), 0);
  if (!count) return mechanics;
  const clear = { kind: 'defeat-all', who: 'foe-*', count, label: 'Down' };
  return mechanics.some((m) => m.kind === 'reach-exit') ? mechanics.map((m) => (m.kind === 'reach-exit' ? clear : m)) : [...mechanics, clear];
}

export function withFoeHits(mechanics, { bar = false } = {}) {
  const i = mechanics.findIndex((m) => m.kind === 'fail-on-death');
  if (i >= 0) return mechanics.map((m, j) => (j === i && m.hits === undefined ? { ...m, hits: LEVEL_GOAL.hit } : m));
  // (`bar`: the hp read as a health bar, a hero designed for its genre's: hero-rows.js)
  const death = { kind: 'fail-on-death', startHp: LEVEL_GOAL.hp, hits: LEVEL_GOAL.hit, ...(bar ? { bar: true } : {}) };
  return [...mechanics.slice(0, -1), death, ...mechanics.slice(-1)];
}

/** A BOSS'S BLOW, weighed: what each of a counting boss's blows (`counts`) that lands on the hero takes of the level's
 * hp, twice a foe's touch (LEVEL_GOAL.hit, `bossBlowCost()`), so a boss is felt as the worst thing in the level. `bossBlow(player, boss)`
 * the bus reaction that takes the rest over the touch the hit already cost (fail-on-death's `hits`), matched on the
 * boss that dealt it (the hit's `by`); and its ENTRANCE, `bossEntrance(boss)`: its name as a banner the first time the
 * pilot comes into its room (a boss MET there, `meet`: worlds/controllable/boss.js `boss:met:<id>`). */
// (read when asked, not as the module loads: quick.js, which holds LEVEL_GOAL, imports this module in turn)
export const bossBlowCost = () => 2 * LEVEL_GOAL.hit;
export function bossBlow(player, boss) { return { on: `hit:${player}`, match: { by: boss.id }, do: 'inc', var: 'hp', by: -(bossBlowCost() - LEVEL_GOAL.hit), min: 0 }; }
export function bossEntrance(boss) { return { on: `boss:met:${boss.id}`, text: boss.rule.boss.name, slot: 'center', ttl: 2.6 }; }

/** The TARGET RIM's colour (the World page's rim of light round the foe the hero targets): the world's accent, its
 * juice's trail palette, rounded; a world with none, a warm white. */
export function targetRimOf(G) {
  let c = null; try { c = resolveTrailColor('palette', trailContext(G)); } catch { c = null; }
  return Array.isArray(c) && c.length === 3 ? c.map((x) => Math.round(x * 1000) / 1000) : [1, 0.86, 0.6];
}

/** A level whose hp is the hero's body's own (a world whose systems bind the hp stat to the hero's body, the stats' bar
 * its readout): fail-on-death and the hazards on the body (`of: 'body'`), each cost the same share of the body's hp
 * (the stat's base) as of the level's (LEVEL_GOAL.hp), and what a foe's touch takes (`hurt`, hostileCast's), so the bar
 * the player watches is the one that ends the level. A level with no hp of its own passes as it was. */
export function onBody(mechanics, hpBase) {
  const scale = hpBase / LEVEL_GOAL.hp, r2 = (v) => Math.round(v * 100) / 100;
  const death = mechanics.find((m) => m.kind === 'fail-on-death');
  if (!death || !(scale > 0)) return { mechanics, hurt: null };
  const out = mechanics.map((m) => {
    if (m.kind === 'fail-on-death') return { kind: 'fail-on-death', of: 'body' };
    if (m.kind === 'hazard-damage') { const { startHp, ...rest } = m; return { ...rest, of: 'body', hazards: m.hazards.map((h) => ({ ...h, damage: r2((h.damage ?? 20) * scale) })) }; }
    return m;
  });
  return { mechanics: out, hurt: death.hits ? r2(death.hits * scale) : null };
}

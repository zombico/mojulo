/**
 * CUES — one primitive for the UI answering the game. A cue says, in game words, WHEN the UI acts (a happening in
 * the world), WHAT it does (an effect on the UI) and UNTIL when; the pickup toast, the locked-door prompt, the
 * area-name banner, the low-health alert and the tutorial hint are all cues, not functions of their own.
 *
 *   play.cues: [{ id,
 *     when:  { enter | leave | near: '<zone>' | { anchor, r?, who? } | { at, r, who? } | { at, half, who? } }  (who: the one it watches)
 *                                                                       the figure walks into / out of / up to a zone (an
 *                                                                       anchor: any thing or place a map carries)
 *          | { use: '<place>' | '<id>' | { anchor, r? } | { at, r }, prompt? }   the figure uses a place (stands in reach and
 *                                                                       presses interact; the page shows the key and the prompt)
 *                                                                       or a thing (its `use-<id>` event, a door's click)
 *          | { take: '<item>' }                                             the figure picks an item up (its contact)
 *          | { var: '<name>', gte | gt | lte | lt | eq | ne }               a value crosses a line
 *          | { on: '<event>', match? }                                      any bus event
 *          | { start: true }                                                the level starts
 *          | { every: <seconds> }                                           a heartbeat: each time that many seconds pass
 *          | { down | gone | spawned | stuck: '<who>' } | { arrive: '<who>' | { who, at? } }   the cast (cast.js)
 *          | { levelled | bought | denied | epoch | opened: … }              the stats (stats/stats.js)
 *     then:  effect | [effect, …]:
 *            { say: '<text>', as?: 'banner' | 'toast' | 'prompt', at?, ttl? }   words on screen
 *            { show: '<part id>' } | { hide: '<part id>' }                      a part comes or goes
 *            { state: '<part id>', to: '<UI state>' }                          a part's appearance state
 *            { phase: '<phase>' }                                              the level's phase
 *            { open: '<menu id>' } | { close: '<menu id>' | true }             a menu (menus.js) comes up or goes
 *            { set: '<var>', to } | { add: '<var>', by, min?, max? } | { emit: '<event>' }   the game's own state
 *            { weather: '<state>' | { is, for?, blend? } }                     the sky takes a state (weather/weather.js) for `for` seconds, or until the cue ends
 *            { sound: '<word>' }                                              a sound off the SFX shelf by its word (sfx-shelf/),
 *                                                                       played as it fires (`sfx:<word>` on the bus: the
 *                                                                       level's sound sheet voices it, beats/beats-world.js)
 *            { warning: '<words>' | { say, title?, ttl? } }                    a boss coming: a red band across the screen,
 *                                                                       its title over the words, its own klaxon
 *                                                                       (scene/channels/warning.js)
 *            { screen: { fade?: out | in, tint?: '#rrggbb' | none, flash?: '#rrggbb', for? } }   the screen itself: a fade to
 *                                                                       black (and back in), the world washed in a colour, a
 *                                                                       flash; `for` seconds, or until the cue ends, then as it was
 *                                                                       (the page's screen layer, scene/channels/screen-fx.js)
 *            { music: '<mood>' | 'stop' | 'place' }                            the music changes: a mood off the score
 *                                                                       (beats/field-score.js, club-score.js) in the level's
 *                                                                       key in place of the place's, silence, or the place's
 *                                                                       own again (`music:<word>` on the bus, the page's audio)
 *            { spawn | vanish | kill | hurt | heal | walk | stop: … }        the cast: a character (cast.js)
 *            { raise | grant | xp | level | buy: … }                       the stats (stats/stats.js); a cast number may be a scaling
 *     until?: a when | { ttl },                                             the effects end (shown → hidden, a prompt goes)
 *     once?:  true,                                                         the first time only
 *     if?:    { var, gte | gt | lte | lt | eq | ne } | [ … ],               it fires only while each holds, read as it happens
 *     else?:  effect | [effect, …] }]                                       what happens instead when an if does not hold
 *
 * Every cue fires one bus event, `cue:<id>` (and `cue-end:<id>` when it ends), so any part can bind { on: 'cue:<id>' }.
 * `near` is an enter whose until is leaving the same zone. A zone given as an area becomes the cue's own planar zone.
 *
 *   CUE_WHEN, CUE_THEN       what a cue may name, one line each (the drawer's card)
 *   readCues(play)           → [{ id, when, then, until, once, page }] or throws, teaching
 *   readEffect(t, where, ctx) one effect, read (menus.js reads a choice's effects with it)
 *   lowerCues(play, { anchors, player, places }) → an events fragment (vars, sources, reactions, watches, initial, sequences, hud), or
 *                              null; `anchors` (the built map's, era/anchors.js) place a zone named by an anchor;
 *                              `player` (the walker's id) is the one a cue's zone watches; `places` (spots + anchors)
 *                              resolve the cast's walks and spawns
 *   lowerEffects(ts, on, frag, ctx)  effects onto the bus on one event (menus.js lowers its choices with it)
 *   unplacedAnchors(play, anchors)   the anchors cues name that the map does not carry
 *   cueVar(part), menuVar(menu), PHASE_VAR   the bus vars a show / hide / state / open / phase sets (the page reads them
 *                            in a later step)
 */
import { UI_STATES } from './parts.js';
import { STATE_NAMES } from '../../weather/weather.js';
import { regionOf, HUD_REGIONS } from './regions.js';
import { SCORE_MOODS } from '../../beats/field-score.js';
import { CLUB_MOODS } from '../../beats/club-score.js';
import { orchestrate } from '../../vfx-shelf/orchestration.js';
import { CAST_WHEN, CAST_THEN, readCastWhen, readCastEffect, castFire, lowerCastEffect } from './cast.js';
import { itemKey, lowerMove, NOWHERE } from './items.js';
import { readLooks } from '../elements/elements.js';
import { readBeams } from '../elements/beams.js';
import { readExplosions } from '../elements/explosions.js';
import { STAT_WHEN, STAT_THEN, SCALABLE, readStats, readStatWhen, readStatEffect, readScaling, isScaling, readMods, statFire, lowerStatEffect, lowerStatusMods } from '../stats/stats.js';

export const CUE_WHEN = Object.freeze({
  enter: 'the figure walks into a zone: a zone the world declares, an anchor of the map { anchor, r? }, or an area { at, r } | { at, half }',
  leave: 'the figure walks out of a zone',
  near: 'the figure comes up to a zone; the cue ends when it walks away (the "press E" prompt)',
  use: 'the figure uses a place (a spot or an anchor, { anchor, r } or { at, r }: it stands there and presses interact, E; prompt: the word the page shows beside the key) or a thing (its use-<id> event)',
  take: 'the figure picks an item up (the item touching the figure)',
  var: 'a value crosses a line: { var, gte | gt | lte | lt | eq | ne }, each time it becomes true',
  on: 'any bus event (a glob), with match: { field: pattern }',
  start: 'the level starts',
  every: 'a heartbeat: each time that many seconds pass, for as long as the level runs (the loop the bus lacked: "every 300 s the fog rolls in")',
  ...CAST_WHEN,
  ...STAT_WHEN,
});
export const CUE_THEN = Object.freeze({
  say: 'words on screen: a banner (replaces), a toast (stacks) or a prompt (at the bottom while the cue lasts; 4 s on the page today); {name} reads a var',
  show: 'a part (by its id) comes on',
  hide: 'a part goes',
  state: 'a part takes an appearance state: ' + UI_STATES.join(', '),
  phase: 'the level moves to a phase',
  open: 'a menu comes up (play.menus, by id): a sign to read, a talk, a shop, a chest, a save point…',
  close: 'a menu goes (by id, or true for whichever is up)',
  set: 'a game var takes a value ({ set: var, to }), for the game\'s rules to read',
  add: 'a game var counts up or down ({ add: var, by, min?, max? }): gold spent, a score, lives',
  emit: 'a bus event, for the game\'s rules to react to',
  give: 'items into the bag: { give: item | { item, n? } } (play.items names them, card ui-menus; any word is an item, a thing)',
  use: 'spend one of an item from the bag and do its use effects (play.items[item].use); when the bag has none it says so',
  equip: 'wear an item from the bag in its slot (play.items[item].equip): what wore the slot goes back to the bag',
  unequip: 'take a worn item off, back into the bag',
  sound: 'a sound off the SFX shelf by its word (a chime, a door, a roar), played as it fires: the level\'s sound sheet voices it',
  music: 'the music changes, crossfaded: a mood off the score in the level\'s key in place of the place\'s (\'sorrow\', \'tension\'…), \'stop\' (silence) or \'place\' (the place\'s own again)',
  screen: 'the screen itself: { fade: out | in, tint: "#rrggbb" | "none", flash: "#rrggbb", for? } (a fade to black and back, the world washed in a colour, a flash; for `for` seconds, or until the cue ends, then as it was)',
  warning: 'a boss coming: { warning: words | { say, title?, ttl? } } a red band across the screen, its title (WARNING; CAUTION) over the words, and its own klaxon',
  weather: `the sky takes a state (${STATE_NAMES.join(', ')}) for \`for\` seconds, or until the cue ends: { is, for?, blend? } (blend: seconds the change takes, else the climate's)`,
  ...CAST_THEN,
  ...STAT_THEN,
});
export const SAY_AS = Object.freeze(['banner', 'toast', 'prompt']);
export const PROMPT_TTL = 4;
export const PHASE_VAR = 'phase';
/** The bus vars the page's sky reads: the state a cue forces ('' = the schedule's own), and how long the change takes. Each
 *  cue has its own pair (`weather-force:<event>`), so one cue's end or timer never clears another's; the page takes the
 *  newest force that is still set. */
export const WEATHER_VAR = 'weather-force', WEATHER_BLEND_VAR = 'weather-blend';
/** The bus vars the page's screen layer reads (scene/channels/screen-fx.js): faded to black (1), the tint ('' none), the
 *  flashes counted and the last one's colour. */
export const SCREEN_VARS = Object.freeze({ fade: 'screen-fade', tint: 'screen-tint', flash: 'screen-flash', flashColour: 'screen-flash-colour' });
/** The bus vars the page's warning reads (scene/channels/warning.js): the warnings counted, the last one's words, its
 *  title and its seconds. */
export const WARNING_VARS = Object.freeze({ n: 'warning-n', text: 'warning-text', title: 'warning-title', ttl: 'warning-ttl' });
const HEX = /^#[0-9a-f]{6}$/i;
/** The bus event a cue's `sound` raises: the level's sound sheet voices `sfx:<word>` (beats/beats-world.js). */
export const SOUND_EVENT = 'sfx:', soundEvent = (word) => `${SOUND_EVENT}${word}`;
/** The bus event a cue's `music` raises: the page's audio plays `music:<mood>` (beats/beats-world.js `pieces`), or stops
 *  (`music:stop`), or the place's own again (`music:place`). */
export const MUSIC_EVENT = 'music:', musicEvent = (word) => `${MUSIC_EVENT}${word}`, MUSIC_WORDS = Object.freeze(['stop', 'place']);
const musicMood = (w) => (Object.prototype.hasOwnProperty.call(SCORE_MOODS, w) && !SCORE_MOODS[w].stinger) || Object.prototype.hasOwnProperty.call(CLUB_MOODS, w);
export const weatherVar = (on) => `${WEATHER_VAR}:${on}`, weatherBlendVar = (on) => `${WEATHER_BLEND_VAR}:${on}`;
export const cueVar = (part, state = false) => `ui-${part}${state ? '-state' : ''}`;
export const menuVar = (menu) => `ui-menu-${menu}`;
export const ANCHOR_REACH = 1.5;   // m round an anchor named with no r: arm's length and a step

const CMP = ['gte', 'gt', 'lte', 'lt', 'eq', 'ne'];
const ID = /^[a-z][a-z0-9-]*$/;
const isStr = (v) => typeof v === 'string' && v.length > 0;
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const pt = (p) => Array.isArray(p) && p.length >= 2 && p.slice(0, 3).every(Number.isFinite);

// a zone: a name the world declares, or an area the cue declares
function readZone(z, where) {
  if (isStr(z)) return { zone: z, area: null };
  // `who`: the character the zone watches (a glob) in place of the player
  if (isObj(z) && z.who !== undefined && !isStr(z.who)) throw new Error(`${where}.who is a character's id (a glob): the zone watches it in place of the player`);
  const who = isObj(z) && isStr(z.who) ? { who: z.who } : {};
  if (isObj(z) && isStr(z.anchor)) {
    if (z.r !== undefined && !(Number.isFinite(z.r) && z.r > 0)) throw new Error(`${where}.r is the distance round the anchor, in the world's units (a stage's metres, a building's feet)`);
    // (no r of its own: the anchor's reach, when the map gives it one (a building's, in feet), else the arm's length)
    return { zone: null, area: null, anchor: z.anchor, r: z.r ?? ANCHOR_REACH, ...(z.r === undefined ? { reachOf: true } : {}), ...who };
  }
  if (isObj(z) && pt(z.at) && ((Number.isFinite(z.r) && z.r > 0) || (Array.isArray(z.half) && z.half.length >= 2 && z.half.every((h) => Number.isFinite(h) && h > 0)))) {
    return { zone: null, area: { at: [z.at[0], z.at[1], z.at[2] ?? 0], ...(z.half ? { half: [z.half[0], z.half[1], z.half[2] ?? 1] } : { r: z.r }) }, ...who };
  }
  throw new Error(`${where} is a zone's name, an anchor { anchor: '<id>', r?, who? }, or an area { at: [x, y], r, who? } | { at, half: [hx, hy] }`);
}

function readWhen(w, where, ctx = {}) {
  if (!isObj(w)) throw new Error(`${where} is one happening: ${Object.keys(CUE_WHEN).join(', ')}`);
  const keys = Object.keys(CUE_WHEN).filter((k) => w[k] !== undefined);
  if (keys.length !== 1) throw new Error(`${where} names one happening (${Object.keys(CUE_WHEN).join(', ')}), not ${keys.length ? keys.join(' and ') : 'none'}`);
  const k = keys[0];
  if (k === 'enter' || k === 'leave' || k === 'near') return { kind: k, ...readZone(w[k], `${where}.${k}`) };
  if (k === 'use') {
    if (w.prompt !== undefined && !isStr(w.prompt)) throw new Error(`${where}.prompt is the word shown beside the interact key ('talk', 'open', 'read')`);
    const prompt = w.prompt ?? null;
    if (isStr(w.use)) return { kind: 'use', id: w.use, prompt };
    const z = readZone(w.use, `${where}.use`);
    return { kind: 'use', id: z.anchor || null, ...z, prompt };
  }
  if (k === 'take') { if (!isStr(w[k])) throw new Error(`${where}.${k} is a thing's id`); return { kind: k, id: w[k] }; }
  if (k === 'var') {
    if (!isStr(w.var)) throw new Error(`${where}.var is a bus var's name`);
    const c = CMP.filter((x) => w[x] !== undefined);
    if (!c.length) throw new Error(`${where}: a var crossing names its line: ${CMP.join(' | ')}`);
    return { kind: 'var', var: w.var, ...Object.fromEntries(c.map((x) => [x, w[x]])) };
  }
  if (CAST_WHEN[k]) return readCastWhen(k, w, where);
  if (STAT_WHEN[k]) return readStatWhen(k, w, where, ctx);
  if (k === 'on') {
    if (!isStr(w.on)) throw new Error(`${where}.on is a bus event (a glob)`);
    if (w.match !== undefined && !isObj(w.match)) throw new Error(`${where}.match is { field: pattern }`);
    return { kind: 'on', on: w.on, match: w.match || null };
  }
  if (k === 'every') {
    if (!(Number.isFinite(w.every) && w.every >= 1)) throw new Error(`${where}.every is seconds, 1 or more`);
    return { kind: 'every', every: w.every };
  }
  if (w.start !== true) throw new Error(`${where}.start is true`);
  return { kind: 'start' };
}

export function readEffect(t, where, ctx = {}) {
  const { partIds = new Set(), phases = ['playing'], menuIds = new Set() } = ctx;
  if (!isObj(t)) throw new Error(`${where} is an effect: ${Object.keys(CUE_THEN).join(', ')}`);
  const keys = Object.keys(CUE_THEN).filter((k) => t[k] !== undefined);
  if (keys.length !== 1) throw new Error(`${where} does one thing (${Object.keys(CUE_THEN).join(', ')}), not ${keys.length ? keys.join(' and ') : 'none'}`);
  const k = keys[0];
  if (STAT_THEN[k]) return readStatEffect(k, t, where, ctx);
  // a stat-affected phenomenon: a scaling where the cast takes a number is read here, the rest as the cast reads it
  if (CAST_THEN[k] && SCALABLE[k] && isObj(t[k]) && SCALABLE[k].some((f) => isScaling(t[k][f])) && !(k === 'status' && t[k].mods !== undefined)) {
    const v = { ...t[k] }, sc = {};
    for (const f of SCALABLE[k]) if (isScaling(v[f])) { sc[f] = readScaling(v[f], `${where}.${k}.${f}`, ctx.stats); v[f] = 1; }
    return Object.assign(readCastEffect(k, { [k]: v }, where, ctx), sc);
  }
  // a status that carries modifiers on a holder's stats while it lasts (mods), and a lift that takes them off again
  if (k === 'status' && isObj(t.status) && t.status.mods !== undefined) {
    const { mods, ...rest } = t.status, w = `${where}.status`;
    if (!(ctx.stats && ctx.stats.holders.includes(rest.who))) throw new Error(`${w}.mods: modifiers go on a holder's stats (play.stats.holders: ${ctx.stats ? ctx.stats.holders.join(', ') : 'none'}), and '${rest.who}' is none`);
    if (isScaling(rest.for)) throw new Error(`${w}.for is seconds (a status that carries mods keeps a fixed time)`);
    return { ...readEffect({ status: rest }, where, ctx), mods: readMods(mods, `${w}.mods`, ctx.stats) };
  }
  if (CAST_THEN[k]) {
    const out = readCastEffect(k, t, where, ctx);
    if (out.op === 'lift' && ctx.stats && ctx.stats.holders.includes(out.who)) out.unbuff = true;
    return out;
  }
  if (k === 'say') {
    if (!isStr(t.say)) throw new Error(`${where}.say is the words`);
    const as = t.as ?? 'banner';
    if (!SAY_AS.includes(as)) throw new Error(`${where}.as is one of: ${SAY_AS.join(', ')}`);
    const region = t.at === undefined ? (as === 'prompt' ? 'bottom' : 'center') : regionOf(t.at);
    if (!region) throw new Error(`${where}.at is a screen region`);
    if (t.ttl !== undefined && !(Number.isFinite(t.ttl) && t.ttl > 0)) throw new Error(`${where}.ttl is seconds`);
    return { kind: 'say', say: t.say, as, region, ttl: t.ttl ?? null, page: HUD_REGIONS.includes(region) };
  }
  if (k === 'open' || k === 'close') {
    if (k === 'close' && t.close === true) return { kind: 'close', menu: null, page: false };
    if (!menuIds.has(t[k])) throw new Error(`${where}.${k} '${t[k]}' is no menu's id (${menuIds.size ? [...menuIds].join(', ') : 'play.menus is empty'})`);
    return { kind: k, menu: t[k], page: false };
  }
  if (k === 'set') {
    if (!isStr(t.set)) throw new Error(`${where}.set is a var's name`);
    if (!(typeof t.to === 'number' || typeof t.to === 'string' || typeof t.to === 'boolean')) throw new Error(`${where}.to is a number, a word or true / false`);
    return { kind: 'set', var: t.set, to: t.to, page: true };
  }
  if (k === 'add') {
    if (!isStr(t.add)) throw new Error(`${where}.add is a var's name`);
    if (!Number.isFinite(t.by)) throw new Error(`${where}.by is a number (negative counts down)`);
    for (const x of ['min', 'max']) if (t[x] !== undefined && !Number.isFinite(t[x])) throw new Error(`${where}.${x} is a number`);
    return { kind: 'add', var: t.add, by: t.by, ...(t.min !== undefined ? { min: t.min } : {}), ...(t.max !== undefined ? { max: t.max } : {}), page: true };
  }
  if (k === 'sound') {
    if (!(typeof t.sound === 'string' && /^[a-z][a-z0-9-]*$/.test(t.sound))) throw new Error(`${where}.sound is a sound's word on the SFX shelf (lower case, hyphens: a chime, door-creak)`);
    return { kind: 'sound', word: t.sound, page: true };
  }
  if (k === 'music') {
    if (!(typeof t.music === 'string' && (MUSIC_WORDS.includes(t.music) || musicMood(t.music)))) throw new Error(`${where}.music is a mood of the score (${Object.keys(SCORE_MOODS).filter(musicMood).join(', ')}; or the club's: ${Object.keys(CLUB_MOODS).join(', ')}), 'stop' or 'place'`);
    return { kind: 'music', word: t.music, page: true };
  }
  if (k === 'warning') {
    const o = typeof t.warning === 'string' ? { say: t.warning } : t.warning;
    if (!isObj(o) || !isStr(o.say) || o.say.length > 60) throw new Error(`${where}.warning is the words (up to 60 letters), or { say, title?, ttl? }`);
    for (const x of Object.keys(o)) if (!['say', 'title', 'ttl'].includes(x)) throw new Error(`${where}.warning.${x} is not part of a warning (say, title, ttl)`);
    if (o.title !== undefined && !(isStr(o.title) && o.title.length <= 16)) throw new Error(`${where}.warning.title is its title, up to 16 letters (WARNING, CAUTION)`);
    if (o.ttl !== undefined && !(Number.isFinite(o.ttl) && o.ttl > 0 && o.ttl <= 12)) throw new Error(`${where}.warning.ttl is the seconds it stands, up to 12`);
    return { kind: 'warning', say: o.say, title: o.title ?? null, ttl: o.ttl ?? null, page: true };
  }
  if (k === 'screen') {
    const o = t.screen;
    if (!isObj(o)) throw new Error(`${where}.screen is { fade?: out | in, tint?: '#rrggbb' | none, flash?: '#rrggbb', for? }`);
    for (const x of Object.keys(o)) if (!['fade', 'tint', 'flash', 'for'].includes(x)) throw new Error(`${where}.screen.${x} is not a screen effect setting (fade, tint, flash, for)`);
    if (o.fade !== undefined && o.fade !== 'out' && o.fade !== 'in') throw new Error(`${where}.screen.fade is out (to black) or in (back)`);
    if (o.tint !== undefined && o.tint !== 'none' && !(typeof o.tint === 'string' && HEX.test(o.tint))) throw new Error(`${where}.screen.tint is a colour '#rrggbb', or none`);
    if (o.flash !== undefined && !(typeof o.flash === 'string' && HEX.test(o.flash))) throw new Error(`${where}.screen.flash is a colour '#rrggbb'`);
    if (o.for !== undefined && !(Number.isFinite(o.for) && o.for > 0)) throw new Error(`${where}.screen.for is seconds`);
    if (o.fade === undefined && o.tint === undefined && o.flash === undefined) throw new Error(`${where}.screen says what it does: fade, tint or flash`);
    return { kind: 'screen', fade: o.fade ?? null, tint: o.tint ?? null, flash: o.flash ?? null, for: o.for ?? null, page: true };
  }
  if (k === 'weather') {
    const o = typeof t.weather === 'string' ? { is: t.weather } : t.weather;
    if (!isObj(o)) throw new Error(`${where}.weather is a state (${STATE_NAMES.join(', ')}) or { is, for?, blend? }`);
    for (const x of Object.keys(o)) if (!['is', 'for', 'blend'].includes(x)) throw new Error(`${where}.weather.${x} is not a weather effect setting (is, for, blend)`);
    if (!STATE_NAMES.includes(o.is)) throw new Error(`${where}.weather.is '${o.is}' is not a state (${STATE_NAMES.join(', ')})`);
    for (const x of ['for', 'blend']) if (o[x] !== undefined && !(Number.isFinite(o[x]) && o[x] >= (x === 'for' ? 1 : 0))) throw new Error(`${where}.weather.${x} is seconds${x === 'for' ? ', 1 or more' : ''}`);
    return { kind: 'weather', is: o.is, for: o.for ?? null, blend: o.blend ?? null, page: true };
  }
  if (k === 'emit') {
    if (!isStr(t.emit)) throw new Error(`${where}.emit is a bus event's name`);
    return { kind: 'emit', event: t.emit, page: true };
  }
  if (k === 'give') {
    const o = isStr(t.give) ? { item: t.give } : t.give;
    if (!isObj(o) || !isStr(o.item)) throw new Error(`${where}.give is an item, or { item, n? }`);
    if (o.n !== undefined && !(Number.isInteger(o.n) && o.n > 0)) throw new Error(`${where}.give.n is how many, 1 or more`);
    return { kind: 'give', item: itemKey(o.item), n: o.n ?? 1, page: true };
  }
  if (k === 'use') {
    if (!isStr(t.use)) throw new Error(`${where}.use is an item`);
    return { kind: 'use', item: itemKey(t.use), page: true };
  }
  if (k === 'equip' || k === 'unequip') {
    if (!isStr(t[k])) throw new Error(`${where}.${k} is an item`);
    return { kind: 'wear', verb: k, item: itemKey(t[k]), page: true };
  }
  if (k === 'phase') {
    if (!phases.includes(t.phase)) throw new Error(`${where}.phase '${t.phase}' is not a phase of this play (${phases.join(', ')})`);
    return { kind: 'phase', phase: t.phase, page: false };
  }
  const part = t[k];
  if (!partIds.has(part)) throw new Error(`${where}.${k} '${part}' is no part's id (${partIds.size ? [...partIds].join(', ') : 'give a part an id: play.parts[i].id'})`);
  if (k === 'state') {
    if (!UI_STATES.includes(t.to)) throw new Error(`${where}.to is a UI state: ${UI_STATES.join(', ')}`);
    return { kind: 'state', part, to: t.to, page: false };
  }
  return { kind: k, part, page: false };
}

/** What effects may name in a play block: its part ids, its phases, its menu ids. */
export function effectContext(play, phases = (play && play.phases) || ['playing']) {
  const partIds = new Set();
  for (const p of (play && play.parts) || []) if (p && isStr(p.id)) { if (partIds.has(p.id)) throw new Error(`play.parts: two parts called '${p.id}'`); partIds.add(p.id); }
  const menuIds = new Set(((play && play.menus) || []).map((m) => m && m.id).filter(isStr));
  // (the chests looted whole as they open, menus.js loot: 'all': their open says menu-open:<id>, which loots them)
  const loots = new Set(((play && play.menus) || []).filter((m) => m && m.kind === 'chest' && m.loot === 'all').map((m) => m.id));
  return { partIds, phases, menuIds, loots, looks: readLooks(play), explosions: readExplosions(play), beams: readBeams(play), stats: readStats(play) };
}

/** The cues of a play block, read; shape errors throw and teach. */
export function readCues(play, phases = (play && play.phases) || ['playing'], fxStyle) {
  const list = play && play.cues;
  if (list === undefined) return [];
  if (!Array.isArray(list)) throw new Error('play.cues is a list of { id, when, then, until?, once? }');
  const ctx = effectContext(play, phases), seen = new Set();
  return list.map((c, i) => {
    const where = `play.cues[${i}]`;
    if (!isObj(c)) throw new Error(`${where} is { id, when, then, until?, once? }`);
    if (!isStr(c.id) || !ID.test(c.id)) throw new Error(`${where}.id '${c.id}' is a lower-case word`);
    if (seen.has(c.id)) throw new Error(`play.cues: two cues called '${c.id}'`);
    seen.add(c.id);
    const when = readWhen(c.when, `${where}.when`, ctx);
    const then = (Array.isArray(c.then) ? c.then : [c.then]).flatMap((t, k) => {
      const path = where + '.then' + (Array.isArray(c.then) ? '[' + k + ']' : '');
      if (!isObj(t) || !Object.hasOwn(t, 'vfx')) return [readEffect(t, path, ctx)];
      if (Object.keys(t).length !== 1 || !isObj(t.vfx) || !t.vfx.who) throw Error(path + ' needs a vfx score with who');
      const request = { ...t.vfx };
      if (isObj(fxStyle) && (request.style === undefined || isObj(request.style)))
        request.style = { ...fxStyle, ...request.style };
      const {bindings} = orchestrate(request);
      return bindings.map(({then, cue, at}) => ({
        ...readEffect(then, path + '.' + cue, ctx), beat: { slot: k, cue, at },
      }));
    });
    if (!then.length) throw new Error(`${where}.then is one effect or a list of them`);
    if (then.filter((t) => t.kind === 'weather').length > 1) throw new Error(`${where}.then forces one weather: a cue that changes the sky twice is two cues`);
    let until = null;
    if (c.until !== undefined) {
      if (isObj(c.until) && Object.keys(c.until).length === 1 && c.until.ttl !== undefined) {
        if (!(Number.isFinite(c.until.ttl) && c.until.ttl > 0)) throw new Error(`${where}.until.ttl is seconds`);
        until = { kind: 'ttl', ttl: c.until.ttl };
      } else until = readWhen(c.until, `${where}.until`, ctx);
    } else if (when.kind === 'near') until = { kind: 'leave', zone: when.zone, area: when.area, anchor: when.anchor, r: when.r, ...(when.reachOf ? { reachOf: true } : {}), ...(when.who ? { who: when.who } : {}), same: true };
    if (c.once !== undefined && typeof c.once !== 'boolean') throw new Error(`${where}.once is true or false`);
    const guard = c.if === undefined ? null : (Array.isArray(c.if) ? c.if : [c.if]).map((g, k) => readGuard(g, `${where}.if${Array.isArray(c.if) ? `[${k}]` : ''}`));
    if (guard && !guard.length) throw new Error(`${where}.if is a condition or a list of them`);
    if (c.else !== undefined && !guard) throw new Error(`${where}.else goes with an if`);
    const otherwise = c.else === undefined ? null : (Array.isArray(c.else) ? c.else : [c.else]).map((t, k) => readEffect(t, `${where}.else${Array.isArray(c.else) ? `[${k}]` : ''}`, ctx));
    return { id: c.id, when, then, until, once: c.once === true, page: then.every((t) => t.page), ...(guard ? { guard } : {}), ...(otherwise ? { otherwise } : {}) };
  });
}

// a cue's condition: one comparison on a var, read as the cue happens (the bus's reaction if)
const FLIP = { gte: 'lt', gt: 'lte', lte: 'gt', lt: 'gte', eq: 'ne', ne: 'eq' };
function readGuard(g, where) {
  const cmp = isObj(g) ? CMP.filter((k) => g[k] !== undefined) : [];
  if (!isObj(g) || !isStr(g.var) || cmp.length !== 1 || Object.keys(g).length !== 2) throw new Error(`${where} is { var, ${CMP.join(' | ')}: value }: one comparison (a list for several)`);
  return { var: g.var, [cmp[0]]: g[cmp[0]] };
}
const flipped = (g) => { const k = CMP.find((x) => g[x] !== undefined); return { var: g.var, [FLIP[k]]: g[k] }; };

/** The anchors the cues name that the built map does not carry. */
export function unplacedAnchors(play, anchors = []) {
  const have = new Set((anchors || []).map((a) => a.id)), out = [];
  for (const c of readCues(play)) for (const w of [c.when, c.until]) if (w && w.anchor && !have.has(w.anchor) && !out.includes(w.anchor)) out.push(w.anchor);
  return out;
}

// the zone round an anchor the cue names: a disc at its feet, of the cue's own r, else the anchor's reach, else the arm's
// length. An anchor on a map whose floors stack (a building's: it gives `span`, the heights its floor's walker stands
// between) is watched as a box over that floor alone, so the floor above or below never reaches it; a room's (`half`,
// its own extent) is the room itself when the cue gives no r
function anchorArea(a, w) {
  const r = w.anchor && !w.reachOf ? w.r : null, at = [a.at[0], a.at[1], a.at[2] ?? 0];
  if (!Array.isArray(a.span)) return { at, r: r ?? a.reach ?? ANCHOR_REACH };
  const z = (a.span[0] + a.span[1]) / 2, hz = (a.span[1] - a.span[0]) / 2, k = r ?? a.reach ?? ANCHOR_REACH;
  return { at: [at[0], at[1], z], half: r == null && Array.isArray(a.half) ? [a.half[0], a.half[1], hz] : [k, k, hz], planar: false };
}

// where a use happens: a place the map or the play carries (an anchor, a spot) or the cue's own area; null when the use
// names a thing (the event alone) or an anchor the map doesn't carry
function usePlace(w, zoneId, anchors) {
  if (w.area) return { id: zoneId, zone: `use-${zoneId}`, at: w.area.at, r: w.area.r, half: w.area.half };
  const a = (anchors || []).find((x) => x.id === (w.anchor || w.id));
  if (!a) return null;
  return { id: a.id, zone: `use-${a.id}`, ...anchorArea(a, w) };
}

// the bus side of a happening: the events that fire it, as reactions emitting `type`, plus the sources it needs
function fire(w, type, zoneId, anchors, player = null) {
  const out = { sources: [], reactions: [], watches: [], initial: [], timers: [] };
  if (w.kind === 'enter' || w.kind === 'near' || w.kind === 'leave') {
    const zone = w.zone || zoneId;
    // an anchor's zone is a disc round it, where the built map put it (unplaced, nothing fires: the laws say so)
    const a = w.anchor ? (anchors || []).find((x) => x.id === w.anchor) : null, area = a ? anchorArea(a, w) : w.area;
    if (w.anchor && !a) return out;
    // the zone watches its `who`, else the player when the world names one (a walker's own props stand in their zones too)
    const watch = w.who || player;
    if (area && !w.same) out.sources.push({ type: 'zone', zone, at: area.at, ...(area.half ? { half: area.half } : { radius: area.r }), planar: area.planar !== false, ...(watch ? { watch } : {}) });
    out.reactions.push({ on: w.kind === 'leave' ? 'exit' : 'enter', match: { zone }, do: 'emit', type });
  } else if (w.kind === 'use') {
    // a place to use: a planar zone flagged `use` (standing in it is reach; the page sends use-<id> on the interact press)
    const u = usePlace(w, zoneId, anchors);
    if (u) out.sources.push({ type: 'zone', zone: u.zone, at: u.at, ...(u.half ? { half: u.half } : { radius: u.r }), planar: u.planar !== false, ...(player ? { watch: player } : {}), use: u.id, ...(w.prompt ? { prompt: w.prompt } : {}) });
    out.reactions.push({ on: `use-${u ? u.id : w.id}`, do: 'emit', type });
  }
  else if (w.kind === 'take') out.reactions.push({ on: 'contact', match: { a: w.id }, do: 'emit', type });
  else if (w.kind === 'on') out.reactions.push({ on: w.on, ...(w.match ? { match: w.match } : {}), do: 'emit', type });
  else if (w.kind === 'var') out.watches.push({ type, when: Object.fromEntries(['var', ...CMP].filter((k) => w[k] !== undefined).map((k) => [k, w[k]])) });
  else if (w.kind === 'start') out.initial.push({ type });
  else if (w.kind === 'every') out.timers.push({ every: w.every, emit: { type } });
  else if (CAST_WHEN[w.kind]) out.reactions.push(castFire(w, type));
  else if (STAT_WHEN[w.kind]) out.reactions.push(statFire(w, type));
  return out;
}

const emptyFrag = () => ({ vars: {}, sources: [], reactions: [], watches: [], initial: [], sequences: [], hud: [], timers: [] });
const shown = UI_STATES.indexOf('shown');

/**
 * Effects onto the bus, on one event: words become hud rows; show / hide / state / open / close / phase set the UI's
 * vars; set and emit are the game's own. `end` (when given) undoes what came up: a show is hidden, a state goes back
 * to shown, an opened menu closes (a phase, a set and an emit stay: they are the game's, not the moment's).
 */
export function lowerEffects(ts, on, frag, { phases = ['playing'], menuIds = new Set(), end = null, ttl = null, places = [], loots = null } = {}) {
  for (const t of ts) {
    if (t.kind === 'stat') { lowerStatEffect(t, on, frag); continue; }
    if (t.kind === 'cast') {
      lowerCastEffect(t, on, frag, places);
      if (t.op === 'status' && t.mods) lowerStatusMods(t, on, frag, end);
      if (t.op === 'lift' && t.unbuff) frag.reactions.push({ on, do: 'ctrl', op: 'unbuff', of: t.who, id: t.is ? `status:${t.is}` : 'status:*' });
      // a status with no time of its own comes off when the cue ends (as a shown part hides)
      if (end && t.op === 'status' && t.for === undefined) frag.reactions.push({ on: end, do: 'ctrl', op: 'lift', who: t.who, is: t.is });
      continue;
    }
    if (t.kind === 'say') {
      const life = t.ttl ?? ttl ?? (t.as === 'prompt' ? PROMPT_TTL : undefined);
      if (t.page) frag.hud.push({ on, ...(t.as === 'toast' ? { as: 'toast' } : {}), text: t.say, slot: t.region, ...(life ? { ttl: life } : {}) });
      continue;
    }
    if (t.kind === 'set') { frag.reactions.push({ on, do: 'set', var: t.var, to: t.to }); continue; }
    if (t.kind === 'add') { frag.reactions.push({ on, do: 'inc', var: t.var, by: t.by, ...(t.min !== undefined ? { min: t.min } : {}), ...(t.max !== undefined ? { max: t.max } : {}) }); continue; }
    if (t.kind === 'emit') { frag.reactions.push({ on, do: 'emit', type: t.event }); continue; }
    if (t.kind === 'wear') { frag.reactions.push({ on, do: 'emit', type: `${t.verb}:${t.item}` }); continue; }
    if (t.kind === 'give') { lowerMove({ item: t.item, n: t.n, from: NOWHERE, to: 'bag', on }, frag); continue; }
    if (t.kind === 'use') { const { ok } = lowerMove({ item: t.item, from: 'bag', to: NOWHERE, on, deny: `No ${t.item.replace(/-/g, ' ')} left` }, frag); frag.reactions.push({ on: ok, do: 'emit', type: `used:${t.item}` }); continue; }
    if (t.kind === 'sound') { frag.reactions.push({ on, do: 'emit', type: soundEvent(t.word) }); continue; }
    if (t.kind === 'music') { frag.reactions.push({ on, do: 'emit', type: musicEvent(t.word) }); continue; }
    if (t.kind === 'warning') {
      // the page's warning reads its vars (warning.js): the words, the title and the seconds set, then the count, its cue
      const V = WARNING_VARS;
      frag.vars[V.n] ??= 0; frag.vars[V.text] ??= ''; frag.vars[V.title] ??= ''; frag.vars[V.ttl] ??= 0;
      frag.reactions.push({ on, do: 'set', var: V.text, to: t.say }, { on, do: 'set', var: V.title, to: t.title ?? '' }, { on, do: 'set', var: V.ttl, to: t.ttl ?? 0 }, { on, do: 'inc', var: V.n, by: 1 });
      continue;
    }
    if (t.kind === 'screen') {
      // the page's screen layer reads its vars (screen-fx.js); what a cue faded or tinted is undone after `for`, or when it ends
      const V = SCREEN_VARS;
      frag.vars[V.fade] ??= 0; frag.vars[V.tint] ??= ''; frag.vars[V.flash] ??= 0; frag.vars[V.flashColour] ??= '';
      if (t.fade) frag.reactions.push({ on, do: 'set', var: V.fade, to: t.fade === 'out' ? 1 : 0 });
      if (t.tint) frag.reactions.push({ on, do: 'set', var: V.tint, to: t.tint === 'none' ? '' : t.tint });
      if (t.flash) frag.reactions.push({ on, do: 'set', var: V.flashColour, to: t.flash }, { on, do: 'inc', var: V.flash, by: 1 });
      const undo = [...(t.fade === 'out' ? [{ do: 'set', var: V.fade, to: 0 }] : []), ...(t.tint && t.tint !== 'none' ? [{ do: 'set', var: V.tint, to: '' }] : [])];
      if (t.for && undo.length) frag.sequences.push({ id: `screen-${on}`, scope: `screen-${on}`, trigger: { on }, steps: [{ await: { timer: t.for } }, ...undo] });
      if (end) for (const u of undo) frag.reactions.push({ on: end, ...u });
      continue;
    }
    if (t.kind === 'weather') {
      // the page's sky reads two vars: the state forced, and the change's length; cleared after `for`, or when the cue ends
      const fv = weatherVar(on), bv = weatherBlendVar(on);
      frag.vars[fv] ??= ''; frag.vars[bv] ??= -1;
      frag.reactions.push({ on, do: 'set', var: bv, to: t.blend ?? -1 }, { on, do: 'set', var: fv, to: t.is });
      if (t.for) frag.sequences.push({ id: `weather-${on}`, scope: `weather-${on}`, trigger: { on }, steps: [{ await: { timer: t.for } }, { do: 'set', var: fv, to: '' }] });
      if (end) frag.reactions.push({ on: end, do: 'set', var: fv, to: '' });
      continue;
    }
    if (t.kind === 'close' && !t.menu) {
      for (const m of menuIds) { if (!(menuVar(m) in frag.vars)) frag.vars[menuVar(m)] = 0; frag.reactions.push({ on, do: 'set', var: menuVar(m), to: 0 }); }
      continue;
    }
    const menu = t.kind === 'open' || t.kind === 'close';
    const v = t.kind === 'phase' ? PHASE_VAR : menu ? menuVar(t.menu) : cueVar(t.part, t.kind === 'state');
    const to = t.kind === 'phase' ? phases.indexOf(t.phase) : t.kind === 'state' ? UI_STATES.indexOf(t.to) : t.kind === 'show' || t.kind === 'open' ? 1 : 0;
    if (!(v in frag.vars)) frag.vars[v] = t.kind === 'phase' ? 0 : t.kind === 'state' ? shown : t.kind === 'hide' ? 1 : 0;
    frag.reactions.push({ on, do: 'set', var: v, to });
    if (t.kind === 'open' && loots && loots.has(t.menu)) frag.reactions.push({ on, do: 'emit', type: `menu-open:${t.menu}` });
    if (end && t.kind !== 'phase') frag.reactions.push({ on: end, do: 'set', var: v, to: t.kind === 'state' ? shown : t.kind === 'show' || t.kind === 'open' ? 0 : 1 });
  }
  return frag;
}

const tidy = (frag) => { for (const k of Object.keys(frag)) if (Array.isArray(frag[k]) ? !frag[k].length : !Object.keys(frag[k]).length) delete frag[k]; return frag; };
export { emptyFrag, tidy };

// Wait from the common trigger, never from a rounded previous frame.
// One live sequence per cue slot until its last dispatch. Native tails
// finish independently. Ordinary bus listeners can follow every beat.
function scheduleBeats(effects, id, on, frag, places) {
  const slots = new Map();
  for (const t of effects) if (t.beat) {
    const {slot, cue, at} = t.beat;
    const prefix = 'vfx:' + id + ':' + slot;
    const start = prefix + ':begin', type = prefix + ':' + cue;
    slots.set(prefix, Math.max(slots.get(prefix) || 0, at));
    // Bus siblings sort by canonical event data. Preserve authored order on a hitch.
    const beatOrder = String(Math.round(at * 1000)).padStart(9, '0');
    if (at) frag.sequences.push({ id: type, scope: prefix, trigger: {on:start},
      steps: [{await:{timer:at}}, {do:'emit', type, beatOrder}] });
    else frag.reactions.push({on:start, do:'emit', type});
    lowerCastEffect(t, type, frag, places);
  }
  for (const [prefix, last] of slots) {
    const steps = [{do:'emit', type:prefix + ':begin'}];
    if (last) steps.push({await:{timer:last}});
    frag.sequences.push({id:prefix, scope:prefix, trigger:{on}, steps});
  }
}

/** A play block's cues → one events fragment the bus runs unchanged (compose-ready), or null when it has none. */
export function lowerCues(play, { anchors = [], player = null, places = anchors, fxStyle } = {}) {
  const phases = (play && play.phases) || ['playing'];
  const cues = readCues(play, phases, fxStyle);
  if (!cues.length) return null;
  const { menuIds, loots } = effectContext(play, phases), frag = emptyFrag();
  const add = (f) => { for (const k of ['sources', 'reactions', 'watches', 'initial', 'timers']) frag[k].push(...f[k]); };
  for (const c of cues) {
    const on = `cue:${c.id}`, end = `cue-end:${c.id}`, zone = `cue-${c.id}`;
    // if: the happening fires a try, and each condition hops it on while it holds (read once, as it happens, so the
    // cue's own effects never undo it); the first that fails fires the else. once: what passes is a hit, and a watch on
    // the count of hits fires the cue the first time only
    const pass = c.once ? `cue-hit:${c.id}` : on, hit = c.guard ? `cue-try:${c.id}` : pass;
    if (c.guard) {
      c.guard.forEach((g, k) => {
        const from = k ? `cue-try:${c.id}:${k}` : hit, to = k === c.guard.length - 1 ? pass : `cue-try:${c.id}:${k + 1}`;
        frag.reactions.push({ on: from, if: g, do: 'emit', type: to });
        if (c.otherwise) frag.reactions.push({ on: from, if: flipped(g), do: 'emit', type: `cue-else:${c.id}` });
      });
      if (c.otherwise) lowerEffects(c.otherwise, `cue-else:${c.id}`, frag, { phases, menuIds, loots, places });
    }
    if (c.once) frag.watches.push({ type: on, when: { count: pass, gte: 1 } });
    add(fire(c.when, hit, zone, anchors, player));
    // until a time: a sequence per cue waits it out after each firing, then ends the cue
    if (c.until && c.until.kind === 'ttl') frag.sequences.push({ id: `cue-${c.id}`, scope: c.id, trigger: { on }, steps: [{ await: { timer: c.until.ttl } }, { do: 'emit', type: end }] });
    else if (c.until) add(fire(c.until, end, c.until.same ? zone : `${zone}-end`, anchors, player));
    // a use at a place ends, as a near does, when the figure walks off it (what it opened closes)
    const used = !c.until && c.when.kind === 'use' ? usePlace(c.when, zone, anchors) : null;
    if (used) frag.reactions.push({ on: 'exit', match: { zone: used.zone }, do: 'emit', type: end });
    scheduleBeats(c.then, c.id, on, frag, places);
    lowerEffects(c.then.filter(t => !t.beat), on, frag, { phases, menuIds, loots, places, end: c.until || used ? end : null, ttl: c.until && c.until.kind === 'ttl' ? c.until.ttl : null });
  }
  // two cues on one place share its zone (one enter, one exit); the first prompt given is its word
  const byZone = new Map();
  frag.sources = frag.sources.filter((x) => {
    const had = byZone.get(x.zone);
    if (!had) { byZone.set(x.zone, x); return true; }
    if (x.prompt && !had.prompt) had.prompt = x.prompt;
    return false;
  });
  return tidy(frag);
}

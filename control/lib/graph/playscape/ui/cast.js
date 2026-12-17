/**
 * THE CAST IN CUES — the happenings a character gives the bus and the effects a cue (or a menu's choice) has on one.
 * The character world runs them (worlds/controllable/cast.js); this module reads them and lowers them onto the bus
 * as `{ do: 'ctrl', op, who, … }` intents.
 *
 *   when: { down | gone | spawned | stuck: '<who>' }   it falls / is sent away / appears / can't get through (a glob)
 *       | { arrive: '<who>' | { who, at? } }             it reaches a point of its walk (`at`: the place's name)
 *   then: { spawn: '<who>' | { who, at?, face? } }      wake one minted asleep (dormant: true) or sent away
 *       | { vanish | kill | stop: '<who>' }            send away · fell · end its walk or hold
 *       | { hurt: { who, by } } | { heal: '<who>' | { who, by? } }   its body.hp
 *       | { rearm: '<who>' | { who, by? } }            rounds for its weapon (by: into its reserve; no by: a full magazine)
 *       | { walk: { who, to, speed?, then?, face?, pose?, find? } }   a path through places: straight lines (the world's
 *                                                      walls push it out), or with `find` each leg walked round what
 *                                                      stands in the way (worlds/controllable/route-find.js)
 *       | { glide: { who, to, seconds? | speed?, face? } }   a body CARRIED along straight lines, its height with it (a
 *                                                      place [x, y, z]): a ship come in, a pod lowered on its cables, a
 *                                                      lift; no ground, walls or gait, each leg eased; it holds at the last
 *       | { blast: { at, radius?, hurt? } } | { collapse: group | { group, how?, storey?, stagger? } } | { break: id }
 *       | { dig: who | { who? | at, to?, scoop? } }   the shovel, in a physical level's ground
 *                                                    the world's breaks, set off (worlds/controllable/trigger.js)
 *   when: { breached | fell: '<group>' }              a building's first block breaks · half of it is down
 *
 * A PLACE is a spot's id, an anchor's id (the built map's) or a point [x, y]. SPOTS are action points the play
 * declares: play.spots: [{ id, at: [x, y, z?], face?: degrees, pose?: 'stand' | 'sit' | 'use' | 'talk' | 'lean' }];
 * a walk that ends on one takes its facing and pose, and a cue's zone may be named by one like an anchor.
 *
 *   CAST_WHEN, CAST_THEN, SPOT_POSES, WALK_THEN   the vocabulary, one line each
 *   readSpots(play)                 → [{ id, at, face, pose }] or throws, teaching
 *   spotAnchors(play)               the spots as anchors ({ id, kind: 'spot', at }) for zones
 *   standPoints(anchors)            where a figure stands at a doorway (`<id>@<room>`, each side) or a door (`<id>@front`
 *                                   along its normal, `<id>@back`): DOOR_STAND off the sill, facing it
 *   withStands(anchors)             the anchors and their stand points: what places, zones and the laws look up
 *   readCastWhen(k, w, where) / readCastEffect(k, t, where)   one happening / effect, read
 *   castFire(w, type)               its reaction onto the bus
 *   lowerCastEffect(t, on, frag, places)   an effect onto the bus (an unplaced place drops; the laws name it)
 *   castRefs(play)                  { who: [..], places: [..], spawns: [..], vanished: [..] } every name the cast effects use
 */
import { DOOR_STAND } from '../objects/door.js';
import { readLook, readColor, LOOK_NAMES } from '../elements/elements.js';
import { PUFFS } from '../elements/moments.js';
import { readSwirl } from '../../vfx-shelf/swirl.js';
import { readBeam, beamLanding, BEAM_NAMES } from '../elements/beams.js';
import { readExplosion, EXPLOSION_NAMES } from '../elements/explosions.js';

export const CAST_WHEN = Object.freeze({
  down: 'a character falls: killed, or its hp runs out (its id, a glob)',
  gone: 'a character is sent away (vanish, a wreck that burst)',
  spawned: 'a character appears (a spawn)',
  arrive: 'a character reaches a point of its walk: { arrive: who } any point, or { arrive: { who, at: place } }',
  stuck: "a character's walk can't get through (a second without progress); the walk drops",
  faded: 'a status comes off a character: it ran out or was lifted: { faded: who } any, or { faded: { who, is } }',
  struck: 'a beam reaches a character (its id, a glob)',
  seen: 'a character with sight (rule.mind.perception) newly sees its target (its id, a glob; the target rides as target)',
  breached: "a building's or a block's first block breaks: { breached: group } (a block's id, a structure's id, a house's id)",
  fell: 'half of a building\'s blocks are broken or have fallen: { fell: group }',
});
// a world listens for hits when a reaction waits on `hit:<id>` (hp-pool lowers to one): the page then reads the
// cast's facts, where a hit is counted, even when no cue reaches the cast
// (or on `seen`: a sighting is counted there too; or `broke`: a block's break; or `down`: a fall, what defeat-all's
// `who` counts; or `journey`: a castle segment's gain, worlds/controllable/held-gates.js)
// (or on the runner's `runner:` facts: worlds/controllable/runner.js wraps the cast's facts with them)
const RUNTIME_FACT = (on) => String(on).startsWith('hit:') || on === 'seen' || on === 'broke' || on === 'journey' || on === 'down' || String(on).startsWith('runner:') || String(on).startsWith('heave:');
// (a sequence on what the runtime alone says, a script's line or call on a garrison's alarm or a hand on a ledge:
// worlds/controllable/alarm.js, ledge.js)
const RUNTIME_SAYS = (on) => /^(alarm|ledge):/.test(String(on));
export const listensForHits = (events) => !!events && ((Array.isArray(events.reactions) && events.reactions.some((r) => r && RUNTIME_FACT(r.on)))
  || (Array.isArray(events.sequences) && events.sequences.some((q) => q && q.trigger && RUNTIME_SAYS(q.trigger.on))));
const TRANSITS_WORDS = 'smoke | hologram | scan | transporter | galvatron';
export const CAST_THEN = Object.freeze({
  spawn: `wake a character minted asleep (dormant: true) or sent away: { spawn: who | { who, at?: place, face?: degrees, with?: ${TRANSITS_WORDS} } }`,
  vanish: `send a character away (asleep again: hidden, untouchable): { vanish: who | { who, with? } }`,
  kill: 'a character falls (it lies down; down fires)',
  hurt: '{ hurt: { who, by } } takes from its body.hp; at 0 it falls',
  heal: '{ heal: who | { who, by? } } gives back body.hp (no by: all of it)',
  rearm: '{ rearm: who | { who, by? } } rounds for the weapon in its hand: by more in its reserve, or (no by, or no reserve) a full magazine',
  walk: "{ walk: { who, to: place | [places], speed?, then?: 'stay' | 'loop' | 'back', face?, pose?, find? } } a path: straight lines, the world's walls push it out; find: true walks each leg round what stands in the way",
  form: '{ form: { who, to } } a body with forms takes another (a rigged frame: walker or tank): its own transform clip played over its beat',
  pin: '{ pin: { who, target, bone } } carry a prop on handL, handR or head until its next glide or exit',
  glide: '{ glide: { who, to: place | [places], seconds? | speed?, face?, walk? } } a body carried along straight lines, its height with it (a point [x, y, z], a spot\'s z; [x, y] keeps the height it has: a ship come in, a pod lowered on its cables, a lift): no ground, walls or gait, each leg eased in and out, over seconds (the whole way) or at speed m/s (4); it holds at the last; arrive fires at each point; walk: true it walks its gait along the way instead, at an even pace, facing where it goes. Use walk: "paced" for one destination with a speed-selected walk, jog or sprint and a braking turn',
  stop: 'end a walk, or a hold at a spot',
  rise: '{ rise: who } a body lying knocked out (a level\'s `lying`, a sleeper) gets up off its back, a body to walk again',
  holster: '{ holster: who } its weapon put away: nothing in its hands (the weapon menu\'s unarmed)',
  arm: '{ arm: { who, slot, draw? } } a weapon of its loadout (its index or its name) in its hands: picked up if it was not carried; draw: true takes one it carries back in hand',
  strike: '{ strike: { who, target, push? } } a blow lands: who turns to target, target flinches (its hit shown) and is knocked back push metres (0.45), turned to face who; no hp taken',
  aim: '{ aim: { who, target? } } it turns to target (a character) and raises its gun at it, a round never fired; no target: it lowers it',
  status: `{ status: { who, is, look?, for?, color? } } the character carries a status: is is any name you give it; look is how it shows on the body as it moves (a preset: ${LOOK_NAMES.join(', ')}; a name in play.looks; or its layers), defaulting to the look called is; for seconds, until lifted, or until the cue ends`,
  lift: '{ lift: who | { who, is? } } take a status off (no is: all of them)',
  transfigure: '{ transfigure: { who, into, with? } } who becomes into (a character minted asleep): into wakes where who stands and who goes; with: galvatron (default: skin to wire, the form morphs, re-skin), any transit, or cut (swapped in a frame: a machine run through its fold\'s poses)',
  puff: `{ puff: who | { who? | at: place, is?, color?, shake?: 0..1 } } a moment at a character's feet or a place: is ${PUFFS.join(', ')} (smoke by default); shake shakes the camera too`,
  shake: '{ shake: k | { k, for? } } the camera shakes, k 0..1 (0.5 a thump, 1 a quake), over for seconds (0.4), dying away',
  explode: `{ explode: who | { who? | at: place, is?, color?, scale? } } an explosion at a character's feet or a place: is a preset (${EXPLOSION_NAMES.join(', ')}), a name in play.explosions, or its parts (blast by default); scale sizes it`,
  beam: `{ beam: { who, to: who | place | { nearest: { range?, cone? } }, is?, color?, hurt? } } who fires an attack from its hand at a character, a place, or the nearest foe in front of it (within range m, 30, and cone radians, 0.7; none, straight ahead): is a preset (${BEAM_NAMES.join(', ')}), a name in play.beams, or its strands (orb by default); struck fires when it lands on a character, and hurt is the hp it takes then (a number, or { by: 'power', per, base }: the caster's power stat as it fires × per); knock { kinetic?, impact?, lift? } its knockback apart from its hurt (joules or tap | light | heavy | massive)`,
  blast: '{ blast: { at: place, radius?, hurt? } } a charge goes off at a place: it breaks what the world lets break in its radius (2.5 m), as a grenade would; hurt takes that much hp from each body in it',
  collapse: "{ collapse: group | { group, how?: 'base' | 'whole', storey?, stagger? } } a building comes down: base breaks what stands within storey metres (3) of its foot and the rest falls on it; whole breaks every block; stagger seconds between blocks, bottom up",
  break: '{ break: id } one block breaks (or each block of a group)',
  dig: "{ dig: who | { who? | at: place, to?: place, scoop?: 'hand' | 'bucket' | 'excavator' | m³ } } the shovel: a scoop out of a physical level's ground in front of who (or at a place), its soil piled beside them (or at to)",
});
// the effects that break the world (worlds/controllable/trigger.js): no one is named, a place or a group is
const BREAK_OPS = ['blast', 'collapse', 'break', 'dig'];
// how a character comes or goes (the page plays it on the body, or on a ghost of it as it goes)
export const TRANSITS = Object.freeze(['smoke', 'hologram', 'scan', 'transporter', 'galvatron']);
export const SPOT_POSES = Object.freeze(['stand', 'sit', 'use', 'talk', 'lean']);
export const WALK_THEN = Object.freeze(['stay', 'loop', 'back']);

const isStr = (v) => typeof v === 'string' && v.length > 0;
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const isPt = (p) => Array.isArray(p) && (p.length === 2 || p.length === 3) && p.every(Number.isFinite);
const ID = /^[a-z][a-z0-9-]*$/;

/** play.spots, read. */
export function readSpots(play) {
  const list = play && play.spots;
  if (list === undefined) return [];
  if (!Array.isArray(list)) throw new Error('play.spots is a list of { id, at: [x, y, z?], face?, pose? }');
  const seen = new Set();
  return list.map((s, i) => {
    const where = `play.spots[${i}]`;
    if (!isObj(s)) throw new Error(`${where} is { id, at: [x, y, z?], face?, pose? }`);
    if (!isStr(s.id) || !ID.test(s.id)) throw new Error(`${where}.id '${s.id}' is a lower-case word`);
    if (seen.has(s.id)) throw new Error(`play.spots: two spots called '${s.id}'`);
    seen.add(s.id);
    if (!isPt(s.at)) throw new Error(`${where}.at is a point [x, y] or [x, y, z]`);
    if (s.face !== undefined && !Number.isFinite(s.face)) throw new Error(`${where}.face is degrees (0 looks along +x, 90 along +y)`);
    if (s.pose !== undefined && !SPOT_POSES.includes(s.pose)) throw new Error(`${where}.pose is one of: ${SPOT_POSES.join(', ')}`);
    return { id: s.id, at: [s.at[0], s.at[1], s.at[2] ?? 0], face: s.face ?? null, pose: s.pose ?? null };
  });
}

/** The spots as anchors, so a cue's zone may be named by one. */
export const spotAnchors = (play) => readSpots(play).map((s) => ({ id: s.id, kind: 'spot', at: s.at }));

/** The stand points of the anchors with a normal (doorways, doors): places like spots, facing the opening. */
export function standPoints(anchors) {
  const out = [];
  for (const a of anchors || []) {
    if (!a || (a.kind !== 'doorway' && a.kind !== 'door') || !Array.isArray(a.N) || !Array.isArray(a.at)) continue;
    const l = Math.hypot(a.N[0], a.N[1]);
    if (!(l > 0)) continue;
    const nx = a.N[0] / l, ny = a.N[1] / l, deg = (x, y) => r3((Math.atan2(y + 0, x + 0) * 180) / Math.PI);
    const side = (s, name) => ({ id: `${a.id}@${name}`, kind: 'stand', of: a.id, at: [r3(a.at[0] + s * nx * DOOR_STAND), r3(a.at[1] + s * ny * DOOR_STAND), a.at[2] ?? 0], face: deg(-s * nx, -s * ny), pose: null });
    // a doorway's normal runs from its first room into its second
    if (a.kind === 'doorway' && Array.isArray(a.between)) out.push(side(-1, a.between[0]), side(1, a.between[1]));
    else out.push(side(1, 'front'), side(-1, 'back'));
  }
  return out;
}
/** The anchors and their stand points. */
export const withStands = (anchors) => (anchors ? [...anchors, ...standPoints(anchors)] : anchors);
const r3 = (x) => Math.round(x * 1000) / 1000 + 0;

function readPlace(p, where) {
  if (isStr(p)) return p;
  if (isPt(p)) return [p[0], p[1], p[2] ?? 0];
  throw new Error(`${where} is a place: a spot's or an anchor's id, or a point [x, y]`);
}

export function readCastWhen(k, w, where) {
  const v = w[k];
  if (k === 'arrive' && isObj(v)) {
    if (!isStr(v.who)) throw new Error(`${where}.arrive.who is a character's id`);
    if (v.at !== undefined && !isStr(v.at)) throw new Error(`${where}.arrive.at is a place's name (a spot or an anchor)`);
    return { kind: 'arrive', who: v.who, at: v.at ?? null };
  }
  if (k === 'faded' && isObj(v)) {
    if (!isStr(v.who)) throw new Error(`${where}.faded.who is a character's id`);
    if (v.is !== undefined && !(isStr(v.is) && ID.test(v.is))) throw new Error(`${where}.faded.is is a status's name`);
    return { kind: 'faded', who: v.who, at: null, ...(v.is ? { is: v.is } : {}) };
  }
  if (!isStr(v)) throw new Error(`${where}.${k} is a character's id (a glob)${k === 'arrive' ? ', or { who, at }' : k === 'faded' ? ', or { who, is }' : ''}`);
  return { kind: k, who: v, at: null };
}

export function readCastEffect(k, t, where, ctx = {}) {
  const v = t[k], w = `${where}.${k}`;
  // a puff stands at a place, or at a character
  if (k === 'puff' && isObj(v) && v.who === undefined) {
    if (v.at === undefined) throw new Error(`${w} is a character's id, or { at: place, is? }`);
    return { kind: 'cast', op: 'puff', who: null, at: readPlace(v.at, `${w}.at`), ...puffOpts(v, w), page: true };
  }
  // an explosion is a puff carrying its parts: at a place, or at a character's feet
  if (k === 'explode') {
    const o = isStr(v) ? { who: v } : v;
    if (!isObj(o) || (o.who === undefined && o.at === undefined)) throw new Error(`${w} is a character's id, or { who | at: place, is?, color?, scale? }`);
    const name = isStr(o.is) ? o.is : o.is === undefined ? 'blast' : null;
    const out = { kind: 'cast', op: 'puff', who: isStr(o.who) ? o.who : null, is: name || 'explosion', spec: readExplosion(o.is ?? 'blast', `${w}.is`, ctx.explosions), page: true };
    if (o.who === undefined) out.at = readPlace(o.at, `${w}.at`);
    if (o.color !== undefined) out.color = readColor(o.color, `${w}.color`);
    if (o.scale !== undefined) { if (!(Number.isFinite(o.scale) && o.scale > 0 && o.scale <= 10)) throw new Error(`${w}.scale is how big, 0.1 to 10`); out.scale = o.scale; }
    return out;
  }
  // the world's breaks: a charge at a place, a building down, a block
  if (k === 'blast') {
    const o = isObj(v) ? v : null;
    if (!o || o.at === undefined) throw new Error(`${w} is { at: place, radius?, hurt? }: a charge set off at a place`);
    const out = { kind: 'cast', op: 'blast', who: null, at: readPlace(o.at, `${w}.at`), radius: 2.5, page: true };
    if (o.radius !== undefined) { if (!(Number.isFinite(o.radius) && o.radius > 0 && o.radius <= 30)) throw new Error(`${w}.radius is metres, above 0 and at most 30`); out.radius = o.radius; }
    if (o.hurt !== undefined) { if (!(Number.isFinite(o.hurt) && o.hurt > 0)) throw new Error(`${w}.hurt is the hp it takes from each body in it`); out.hurt = o.hurt; }
    return out;
  }
  if (k === 'collapse') {
    const o = isStr(v) ? { group: v } : v;
    if (!isObj(o) || !isStr(o.group)) throw new Error(`${w} is a building's id (a structure's, a house's, a block's), or { group, how?, storey?, stagger? }`);
    const out = { kind: 'cast', op: 'collapse', who: null, group: o.group, page: true };
    if (o.how !== undefined) { if (!['base', 'whole'].includes(o.how)) throw new Error(`${w}.how is base (its foot goes, the rest falls) or whole (every block)`); out.how = o.how; }
    if (o.storey !== undefined) { if (!(Number.isFinite(o.storey) && o.storey > 0)) throw new Error(`${w}.storey is metres above 0`); out.storey = o.storey; }
    if (o.stagger !== undefined) { if (!(Number.isFinite(o.stagger) && o.stagger >= 0 && o.stagger <= 2)) throw new Error(`${w}.stagger is seconds between blocks, 0 to 2`); out.stagger = o.stagger; }
    return out;
  }
  if (k === 'break') {
    if (!isStr(v)) throw new Error(`${w} is a block's id (or a building's: each of its blocks)`);
    return { kind: 'cast', op: 'break', who: null, id: v, page: true };
  }
  if (k === 'dig') {
    const o = isStr(v) ? { who: v } : v;
    if (!isObj(o) || (o.who === undefined && o.at === undefined)) throw new Error(`${w} is a character's id, or { who | at: place, to?, scoop? }`);
    const out = { kind: 'cast', op: 'dig', who: isStr(o.who) ? o.who : null, page: true };
    if (o.at !== undefined) out.at = readPlace(o.at, `${w}.at`);
    if (o.to !== undefined) out.to = readPlace(o.to, `${w}.to`);
    if (o.scoop !== undefined) { if (!(['hand', 'bucket', 'excavator'].includes(o.scoop) || (Number.isFinite(o.scoop) && o.scoop > 0 && o.scoop <= 20))) throw new Error(`${w}.scoop is hand, bucket, excavator, or cubic metres (to 20)`); out.scoop = o.scoop; }
    return out;
  }
  // a shake is the camera's: no one, no place
  if (k === 'shake') {
    const o = Number.isFinite(v) ? { k: v } : v;
    if (!isObj(o) || !(Number.isFinite(o.k) && o.k > 0 && o.k <= 1)) throw new Error(`${w} is how hard, 0..1, or { k, for? }`);
    if (o.for !== undefined && !(Number.isFinite(o.for) && o.for > 0 && o.for <= 3)) throw new Error(`${w}.for is seconds (to 3)`);
    return { kind: 'cast', op: 'shake', who: null, k: o.k, ...(o.for !== undefined ? { for: o.for } : {}), page: true };
  }
  const who = isStr(v) ? v : isObj(v) && isStr(v.who) ? v.who : null;
  if (!who) throw new Error(k === 'hurt' || k === 'walk' || k === 'glide' || k === 'status' ? `${w}.who is a character's id` : `${w} is a character's id, or { who, … }`);
  const o = isObj(v) ? v : {};
  const out = { kind: 'cast', op: k, who, page: true };
  if (k === 'hurt') {
    if (!(Number.isFinite(o.by) && o.by > 0)) throw new Error(`${w}.by is how much hp it takes`);
    out.by = o.by;
  }
  if (k === 'rearm' && o.by !== undefined) { if (!(Number.isInteger(o.by) && o.by > 0)) throw new Error(`${w}.by is how many rounds`); out.by = o.by; }
  if (k === 'heal' && o.by !== undefined) { if (!(Number.isFinite(o.by) && o.by > 0)) throw new Error(`${w}.by is how much hp it gives`); out.by = o.by; }
  if ((k === 'spawn' || k === 'vanish' || k === 'transfigure') && o.with !== undefined) {
    if (!TRANSITS.includes(o.with) && !(k === 'transfigure' && o.with === 'cut')) throw new Error(`${w}.with is how it comes or goes: ${TRANSITS.join(', ')}${k === 'transfigure' ? ', or cut (no transit: the one swapped for the other in a frame)' : ''}`);
    out.with = o.with;
  }
  if (k === 'transfigure') { if (!isStr(o.into) || o.into === who) throw new Error(`${w}.into is the character it becomes (minted asleep)`); out.into = o.into; }
  if (k === 'arm') {
    if (!(Number.isInteger(o.slot) && o.slot >= 0) && !isStr(o.slot)) throw new Error(`${w}.slot is the loadout's index or a weapon's name`);
    out.slot = o.slot;
    if (o.draw !== undefined) { if (typeof o.draw !== 'boolean') throw new Error(`${w}.draw is true or false`); out.draw = o.draw; }
  }
  if (k === 'strike') {
    if (!isStr(o.target) || o.target === who) throw new Error(`${w}.target is the character the blow lands on`);
    out.target = o.target;
    if (o.push !== undefined) { if (!(Number.isFinite(o.push) && o.push >= 0 && o.push <= 3)) throw new Error(`${w}.push is metres, 0 to 3`); out.push = o.push; }
  }
  if (k === 'aim' && o.target !== undefined) { if (!isStr(o.target) || o.target === who) throw new Error(`${w}.target is the character it aims at`); out.target = o.target; }
  if (k === 'puff') Object.assign(out, puffOpts(o, w));
  if (k === 'spawn') {
    if (o.at !== undefined) out.at = readPlace(o.at, `${w}.at`);
    if (o.face !== undefined) { if (!Number.isFinite(o.face)) throw new Error(`${w}.face is degrees`); out.face = o.face; }
  }
  if (k === 'status') {
    if (!(isStr(o.is) && ID.test(o.is))) throw new Error(`${w}.is is the status's name, a lower-case word ('poisoned', 'blessed', 'marked')`);
    out.is = o.is;
    // its look: given, or the one called by its name (play.looks, then the presets)
    out.look = o.look !== undefined ? readLook(o.look, `${w}.look`, ctx.looks) : readLook(o.is, `${w}.is`, ctx.looks);
    if (o.for !== undefined) { if (!(Number.isFinite(o.for) && o.for > 0)) throw new Error(`${w}.for is seconds`); out.for = o.for; }
    if (o.color !== undefined) out.color = readColor(o.color, `${w}.color`);
  }
  if (k === 'beam') {
    if (o.to === undefined) throw new Error(`${w}.to is a character's id, a place, or { nearest: { range?, cone? } }`);
    if (o.to && typeof o.to === 'object' && !Array.isArray(o.to)) {
      const N = o.to.nearest;
      if (Object.keys(o.to).join() !== 'nearest' || !N || typeof N !== 'object' || Array.isArray(N) || Object.keys(N).some((k) => !['range', 'cone'].includes(k)) || [N.range, N.cone].some((v) => v !== undefined && !(Number.isFinite(v) && v > 0))) throw new Error(`${w}.to: the nearest foe is { nearest: { range?: metres, cone?: radians } }`);
      out.to = { nearest: { ...(N.range !== undefined ? { range: N.range } : {}), ...(N.cone !== undefined ? { cone: N.cone } : {}) } };
    } else out.to = isStr(o.to) ? o.to : readPlace(o.to, `${w}.to`);
    if (o.hurt !== undefined) {
      // (a number, or by the caster's power as it fires: { by: 'power', per, base })
      const H = o.hurt, byPower = H && typeof H === 'object' && !Array.isArray(H);
      if (byPower ? !(H.by === 'power' && Object.keys(H).every((k) => ['by', 'per', 'base'].includes(k)) && Number.isFinite(H.per) && H.per > 0 && Number.isFinite(H.base) && H.base > 0) : !(Number.isFinite(H) && H > 0)) throw new Error(`${w}.hurt is the hp it takes when it lands, above 0, or { by: 'power', per, base } (its caster's power stat × per; base where it has none)`);
      out.hurt = byPower ? { by: 'power', per: H.per, base: H.base } : H;
    }
    // (its knockback, apart from its hurt: { kinetic?, impact?, lift? }, joules or a word; worlds/controllable/knock.js)
    if (o.knock !== undefined) {
      const K = o.knock, W = ['tap', 'light', 'heavy', 'massive'], en = (v) => (Number.isFinite(v) && v > 0) || W.includes(v);
      if (!K || typeof K !== 'object' || Array.isArray(K) || Object.keys(K).some((k) => !['kinetic', 'impact', 'lift'].includes(k)) || (K.kinetic !== undefined && !en(K.kinetic)) || (K.impact !== undefined && !en(K.impact)) || (K.lift !== undefined && !(Number.isFinite(K.lift) && K.lift >= 0 && K.lift <= 1))) throw new Error(`${w}.knock is { kinetic?, impact?, lift? }: the energy it pushes its target with and the energy it releases where it lands (joules, or ${W.join(', ')}), lift 0–1`);
      out.knock = { ...K };
    }
    out.spec = readBeam(o.is ?? 'orb', `${w}.is`, ctx.beams, ctx.explosions);
    if (o.visualSeed !== undefined) {
      if (!Number.isInteger(o.visualSeed) || o.visualSeed < 0 || o.visualSeed > 0xffffffff || !out.spec.strands.some(s => s.twist))
        throw new Error(w + '.visualSeed needs a twisted beam and an unsigned 32-bit integer');
      out.spec = { ...out.spec, visualSeed: o.visualSeed };
    }
    if (isStr(o.is)) out.name = o.is;
    if (o.color !== undefined) out.color = readColor(o.color, `${w}.color`);
  }
  if (k === 'lift' && o.is !== undefined) { if (!(isStr(o.is) && ID.test(o.is))) throw new Error(`${w}.is is a status's name`); out.is = o.is; }
  if (k === 'walk') {
    if (o.to === undefined) throw new Error(`${w}.to is a place or a list of places`);
    out.to = (isPt(o.to) || !Array.isArray(o.to) ? [o.to] : o.to).map((p, i) => readPlace(p, `${w}.to${Array.isArray(o.to) && !isPt(o.to) ? `[${i}]` : ''}`));
    if (!out.to.length) throw new Error(`${w}.to names at least one place`);
    if (o.speed !== undefined) { if (!(Number.isFinite(o.speed) && o.speed > 0)) throw new Error(`${w}.speed is metres a second`); out.speed = o.speed; }
    if (o.then !== undefined) { if (!WALK_THEN.includes(o.then)) throw new Error(`${w}.then is one of: ${WALK_THEN.join(', ')}`); out.then = o.then; }
    if (o.face !== undefined) { if (!Number.isFinite(o.face)) throw new Error(`${w}.face is degrees`); out.face = o.face; }
    if (o.pose !== undefined) { if (!SPOT_POSES.includes(o.pose)) throw new Error(`${w}.pose is one of: ${SPOT_POSES.join(', ')}`); out.pose = o.pose; }
    if (o.find !== undefined) { if (o.find !== true) throw new Error(`${w}.find is true: each leg walked round what stands in the way`); out.find = true; }
  }
  // (carried: a ship's pass, a pod lowered, a lift; through the air, its height with it)
  if (k === 'pin') {
    if (!isStr(o.target) || o.target === who || !['handL','handR','head'].includes(o.bone)) throw new Error(w + ' needs another target and handL, handR or head');
    out.target = o.target;
    out.bone = o.bone;
  }
  if (k === 'glide') {
    if (o.clip !== undefined) {
      if (!['offer','gather','reach','rush','snatch','brace','recover','rollForward','lookUp','flinch','regret'].includes(o.clip) || o.walk || !o.seconds) throw new Error(w + ' needs a timed performance clip without walk');
      out.clip = o.clip;
    }
    if (o.to === undefined) throw new Error(`${w}.to is a place or a list of places (a point [x, y, z] sets its height)`);
    // (a point keeps its own height, [x, y] none: the body's as it starts)
    out.to = (isPt(o.to) || !Array.isArray(o.to) ? [o.to] : o.to).map((p, i) => (isPt(p) ? [p[0], p[1], p[2] ?? null] : readPlace(p, `${w}.to${Array.isArray(o.to) && !isPt(o.to) ? `[${i}]` : ''}`)));
    if (!out.to.length) throw new Error(`${w}.to names at least one place`);
    if (o.seconds !== undefined && o.speed !== undefined) throw new Error(`${w} is carried over seconds or at a speed, not both`);
    if (o.seconds !== undefined) { if (!(Number.isFinite(o.seconds) && o.seconds >= 0.2 && o.seconds <= 120)) throw new Error(`${w}.seconds is how long the whole way takes, 0.2 to 120`); out.seconds = o.seconds; }
    if (o.speed !== undefined) { if (!(Number.isFinite(o.speed) && o.speed > 0 && o.speed <= 400)) throw new Error(`${w}.speed is metres a second (to 400)`); out.speed = o.speed; }
    if (o.face !== undefined) { if (!Number.isFinite(o.face)) throw new Error(`${w}.face is degrees`); out.face = o.face; }
    if (o.walk === 'paced') {
      if (out.to.length !== 1) throw new Error(w + '.walk paced needs a single destination');
      out.walk = 'paced';
    } else if (o.walk !== undefined) { if (o.walk !== true) throw new Error(`${w}.walk is true for steady travel or paced for a single approach and stop`); out.walk = true; }
  }
  // (a body with forms takes another: a rigged frame folds into its tank form and back, its own clip played)
  if (k === 'form') { if (!isStr(o.to)) throw new Error(`${w}.to is the form it takes (a rigged frame's: walker or tank)`); out.to = o.to; }
  return out;
}

// a puff's kind, its colour and how hard it shakes the camera
function puffOpts(o, w) {
  const out = {};
  if (o.swirl !== undefined) {
    if (o.is !== 'radiance' || o.solarSeed !== undefined || o.color !== undefined) throw new Error(w + '.swirl takes radiance and per-layer colors');
    out.spec=readSwirl(o.swirl);
  }
  if (o.fineness !== undefined && (o.solarSeed === undefined || !Number.isFinite(o.fineness) || o.fineness < 0 || o.fineness > 1))
    throw new Error(w + '.fineness needs a solar cast and a number in [0,1]');
  if (o.solarSeed !== undefined) {
    if (o.is !== 'radiance' || !Number.isInteger(o.solarSeed) || o.solarSeed < 0 || o.solarSeed > 0xffffffff)
      throw new Error(w + '.solarSeed needs radiance and an unsigned 32-bit integer');
    out.spec = { solarSeed: o.solarSeed, ...(o.fineness !== undefined ? { fineness: o.fineness } : {}), dur: 7 };
  }
  if (o.is !== undefined) { if (!PUFFS.includes(o.is)) throw new Error(`${w}.is is one of: ${PUFFS.join(', ')}`); out.is = o.is; }
  if (o.color !== undefined) out.color = readColor(o.color, `${w}.color`);
  if (o.shake !== undefined) { if (!(Number.isFinite(o.shake) && o.shake > 0 && o.shake <= 1)) throw new Error(`${w}.shake is how hard the camera shakes, 0..1`); out.shake = o.shake; }
  return out;
}

/** A cast happening's reaction: the character world's event, matched to the who (and the place). */
export const castFire = (w, type) => ({ on: w.kind, match: { entity: w.who, ...(w.at ? { at: w.at } : {}), ...(w.is ? { is: w.is } : {}) }, do: 'emit', type });

const placeAt = (ref, places) => (Array.isArray(ref) ? { at: ref, name: null } : (places || []).find((p) => p.id === ref) || null);

/** A cast effect onto the bus, on one event. Places resolve here; one the map doesn't carry drops the effect. */
export function lowerCastEffect(t, on, frag, places = []) {
  const r = { on, do: 'ctrl', op: t.op, who: t.who };
  if (t.by !== undefined) r.by = t.by;
  for (const k of ['is', 'for', 'color', 'with', 'into', 'shake', 'k', 'spec', 'scale', 'slot', 'draw', 'target', 'push']) if (t[k] !== undefined) r[k] = t[k];
  if (t.op === 'pin') r.bone = t.bone;
  if (t.op === 'form') r.to = t.to;
  if (t.op === 'shake') delete r.who;
  if (BREAK_OPS.includes(t.op)) {
    if (!(t.op === 'dig' && t.who)) delete r.who;
    for (const k of ['radius', 'hurt', 'group', 'how', 'storey', 'stagger', 'id', 'scoop']) if (t[k] !== undefined) r[k] = t[k];
    if (t.op === 'blast') { const p = placeAt(t.at, places); if (!p) return frag; r.at = p.at.slice(); }
    if (t.op === 'dig') for (const k of ['at', 'to']) if (t[k] !== undefined) { const p = placeAt(t[k], places); if (!p) return frag; r[k] = p.at.slice(0, 2); }
  }
  if (t.op === 'beam') {
    // at a place when one is called so, else at the character of that name
    const p = t.to && t.to.nearest ? null : placeAt(t.to, places);
    r.to = p ? p.at.slice() : t.to;
    r.spec = t.spec; r.land = beamLanding(t.spec);
    if (t.name) r.name = t.name;
    if (t.hurt !== undefined) r.hurt = t.hurt;
    if (t.knock !== undefined) r.knock = t.knock;
  }
  if (t.op === 'puff') { if (!t.who) delete r.who; if (t.at !== undefined) { const p = placeAt(t.at, places); if (!p) return frag; r.at = p.at.slice(); } }
  if (t.op === 'spawn') {
    if (t.at !== undefined) { const p = placeAt(t.at, places); if (!p) return frag; r.at = p.at.slice(); if (t.face === undefined && Number.isFinite(p.face)) r.face = p.face; }
    if (t.face !== undefined) r.face = t.face;
  }
  if (t.op === 'walk') {
    const ps = t.to.map((x) => placeAt(x, places));
    if (ps.some((p) => !p)) return frag;
    r.points = ps.map((p) => [p.at[0], p.at[1]]);
    r.names = t.to.map((x, i) => (Array.isArray(x) ? String(i) : x));
    const end = ps[ps.length - 1];
    for (const k of ['speed', 'then', 'find']) if (t[k] !== undefined) r[k] = t[k];
    const face = t.face ?? end.face, pose = t.pose ?? end.pose;
    if (Number.isFinite(face)) r.face = face;
    if (pose) r.pose = pose;
  }
  // (a glide keeps a place's height: a spot's or a point's z, else the body's own as it starts)
  if (t.op === 'glide') {
    const ps = t.to.map((x) => placeAt(x, places));
    if (ps.some((p) => !p)) return frag;
    r.points = ps.map((p) => [p.at[0], p.at[1], Number.isFinite(p.at[2]) ? p.at[2] : null]);
    r.names = t.to.map((x, i) => (Array.isArray(x) ? String(i) : x));
    for (const k of ['seconds', 'speed', 'walk', 'clip']) if (t[k] !== undefined) r[k] = t[k];
    const face = t.face ?? ps[ps.length - 1].face;
    if (Number.isFinite(face)) r.face = face;
  }
  frag.reactions.push(r);
  return frag;
}

/** Every name the play's cast effects and happenings use (for the laws). */
export function castRefs(effects, whens) {
  const who = new Set(), places = new Set(), spawns = new Set(), vanished = new Set();
  for (const t of effects) {
    if (t.kind !== 'cast') continue;
    if (t.who) who.add(t.who);
    if (t.op === 'pin') who.add(t.target);
    if (t.op === 'spawn') { spawns.add(t.who); if (isStr(t.at)) places.add(t.at); }
    if (t.op === 'vanish' || t.op === 'kill' || t.op === 'transfigure') vanished.add(t.who);
    if (t.op === 'transfigure') { who.add(t.into); spawns.add(t.into); }
    if ((t.op === 'puff' || t.op === 'blast' || t.op === 'dig') && isStr(t.at)) places.add(t.at);
    if (t.op === 'dig' && isStr(t.to)) places.add(t.to);
    if (t.op === 'walk' || t.op === 'glide') for (const p of t.to) if (isStr(p)) places.add(p);
  }
  // a cast happening's character, and the one a zone watches in place of the player
  // (a building's breach or fall names a group of blocks, not a character)
  for (const w of whens) if (w && w.kind !== 'breached' && w.kind !== 'fell' && (CAST_WHEN[w.kind] || w.who) && isStr(w.who) && !w.who.includes('*')) who.add(w.who);
  return { who: [...who], places: [...places], spawns: [...spawns], vanished: [...vanished] };
}

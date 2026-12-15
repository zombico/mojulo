/**
 * THE OPERATION — what a frame level is fought for (an airspace level with a `frame`, assault-frame/): groups of the enemy
 * on the field, the ground force's units (groundforce/: a gun emplacement, a hover tank, a personnel walker, at a frame's
 * scale) and enemy frames (assault-frame/ STOCK builds on the frame rule, each with its own mind), and tasks done in order on
 * the objectives mechanic (game/objectives.js), in the level's own words.
 *
 *   goal: { operation: { groups: [...], tasks: [...], time? } }
 *     groups   [{ id, kind: 'turret' | 'tank' | 'walker' | 'crawler' (a spider bot, on the ground) | 'gnat' | 'wasp' | 'kite' | 'harrow' | 'thunderhead' (fliers, stood
 *              in the air, the last two gunships with a boss's bar) | 'hammer' (a missile
 *              launcher) | 'bastion' (a shield-bearer) | 'frame', count?, at: [x, y] (a share of the field: −1..1 each
 *              way, the frame starting at [0, −0.55]), spread? (m), build? (a frame's: a STOCK name), palette?,
 *              ace? (a frame's: an ace off assault-frame/aces.js, its build, paint, armour and phases; one), mt? (a frame's:
 *              a smaller frame off assault-frame/mts.js, its build, scale, armour and mind), reserve?
 *              (true: held back dormant until an ace's phase calls it in) }]
 *     tasks    [{ down: <group id> | [ids] | true, text? } | { reach: [x, y], radius?, text? } | { scan: [x, y], radius?,
 *              seconds?, found?, text? } (stay in the ring while the readout fills) | { hold: seconds, text? }]
 *              a down task's groups stand dormant until it begins (objectives wake them); true: every group;
 *              any task's `pause`: the seconds after the one before is met that it begins (a beat let breathe);
 *              { learn: <FRAME_LESSONS word>, text? } a control shown and met only as it is done; { act: <bus event>,
 *              text? } met as the level says it (a scene's end: `scene-end:<id>`)
 *     marks    { <name>: [x, y] } named places on the field, each a spot of its name for the level's scenes
 *     a scan's `specimen` (prospect/specimens.js) and `amount` + `unit`: what it finds, revealed as it is met (the game
 *     stopped for it, the specimen in wireframe, its yield: scene/channels/find-reveal.js)
 *     a group's `wary: true`: a unit that holds its fire until it is hit (a survey drone spotted, pointed out, engaged)
 *     a group's `comes: <task number>`: it stands dormant till that task begins and comes then, not that task's to down
 *     (a frame that comes with the one fought, to be led off by an ally in a split)
 *     any task's `alarm: '<words>'`: as it begins the enemy is heard coming (OP_ALARM: a warning, the cue's: a red band
 *     across the screen, the words under its title, its own klaxon)
 *     an ASSET defended (GUARD): a prop with armour, `props[].hp` (and its `name` on the HUD), the foes' to hit and never
 *     the pilot's side's (its rounds go through it, its lock passes it over); a group's `target: <prop id> | [ids]` sends a
 *     unit's mind at it (the nearest standing, the pilot once they are down); a task's `guard: [prop ids]` keeps it up
 *     (game/objectives.js `keep`: one down while the task is in hand fails it, or with `retry` begins it again, whole)
 *     a frame group's `squad: { id, way: 'pack' | 'team-aware' }`: frames that fight as one (the cosmos mind facet's squad,
 *     SQUAD_WAYS; rules-frame.js squadPlan), a mate that reels covered
 *     crew   [{ id, name?, hero, at, raise?, face?, set? }] people off the field for its scenes (CREW: a captain on a bridge,
 *            drawn live in the talk box as they speak)
 *     ship   { id, name?, at, alt?, heading?, guns?, regen?, comes?, roam? } a patrol ship over the field (SHIP), fought in two
 *            steps by its two groups, `<id>-pods` then `<id>-guns` (shielded till then, each rebuilt unless all are down
 *            together), its bar the sum of its parts'
 *     allies[].hold   true: it stands its ground, an instructor on the range; <task number>: till that task begins,
 *                     then it fights and keeps by the pilot (the cast's `unhold`, rules-frame.js)
 *     retry  true: the pilot down begins the task in hand again (game/objectives.js RETRY: the screen faded, the pilot up
 *            whole where it fell, each fought group put back where it stood, whole), not the level lost
 *     split  { ally, foe: <group id>, at: <task number>, to: [x, y], back?: <task number>, title?, line?: { who, say } }
 *            as task `at` begins, a scene: the foe's group shown (its title a banner), the ally and the foe in one frame,
 *            the line said, and the two of them off together toward `to` and gone, a fight of their own off the field;
 *            as task `back` begins the ally comes back from there, alone (SPLIT)
 *
 *   OPERATION                      the numbers: a unit's armour and guns at a frame's scale, a reach's radius
 *   readOperation(v, at)           → the operation; throws, teaching
 *   operationMechanics(op, ends)   → the level's mechanics: the objectives, the frame's armour its life (fail-on-death)
 *   operationCast(op, ends)        → { entities, figures } the groups stood on the field
 *   OPERATION_LEGEND               the keys the play adds to the level's legend
 *
 * Pure: the dice are the field's, seeded by the group's id.
 */
import { FRAME_WEARS } from '../assault-frame/body.js';
import { readFrameProfile, unitLivery } from '../assault-frame/identity.js';
import { FRAME_TRACKS } from './frame-score.js';
import { SPECIMENS, readSpecimen, specimenWire } from '../prospect/specimens.js';
import { unitRadius, GROUND_UNITS, GROUNDFORCE_SCALE, PATROL_PODS, PATROL_GUNS, FORTRESS_GUNS, FORTRESS_CELLS } from '../groundforce/index.js';
import { playerStates } from '../playscape/player.js';
import { FIGURE_LIBRARY } from './stage-figures.js';
import { ACES, readAce } from '../assault-frame/aces.js';
import { MTS, readMt } from '../assault-frame/mts.js';
import { frameEntity } from '../assault-frame/pilot.js';
import { STOCK, PARTS } from '../assault-frame/parts.js';
import { readBuild } from '../assault-frame/assemble.js';
import { readScript } from './script.js';
import { PARTS_SLICE, WALLET_SLICE, MONEY } from '../assault-frame/hangar.js';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const r2 = (v) => Math.round(v * 100) / 100;

/** A unit at a frame's scale: its armour against a frame's rounds, its gun's damage, rate and reach. */
export const OPERATION = Object.freeze({
  units: Object.freeze({
    turret: Object.freeze({ hp: 3200, damage: 90, rof: 3, range: 520, speed: 340 }),
    tank: Object.freeze({ hp: 4200, damage: 260, rof: 0.6, range: 480, speed: 260, move: 9 }),
    walker: Object.freeze({ hp: 2600, damage: 70, rof: 5, range: 360, speed: 380, move: 6 }),
    // (a spider bot: a crawler on the ground, quick on its six legs, closing right in (`standoff`) to cut at what it is sent
    // at with the plasma at its mouth, short and hot; `crawl` the metres a stride of its legs covers, drawn; `fireArc` the
    // degrees off its line it cuts at: right under a tall thing, it cuts upward at its middle)
    // (the patrol ship's parts, SHIP: its lift pods and its gun turrets, never fielded alone)
    'patrol-pod': Object.freeze({ hp: 9000, damage: 0, rof: 0, range: 0, speed: 0 }),
    'patrol-gun': Object.freeze({ hp: 4200, damage: 180, rof: 1.2, range: 900, speed: 420 }),
    // (a mobile refinery's in fortress mode: its heavy guns on the bastions, its power cells on its deck, FORTRESS)
    'fortress-gun': Object.freeze({ hp: 6500, damage: 240, rof: 0.9, range: 850, speed: 380 }),
    'fortress-cell': Object.freeze({ hp: 8000, damage: 0, rof: 0, range: 0, speed: 0 }),
    crawler: Object.freeze({ hp: 1600, damage: 120, rof: 5, range: 45, speed: 240, move: 14, standoff: 14, crawl: 5, fireArc: 55 }),
    // (a flier, one of a swarm: light, quick, close, weaving round the frame; `air` the metres it is stood over the ground,
    // `standoff` the reach it closes to, `turn` how quick it comes round, `floor` the least it flies over the land)
    // (a launcher: no gun, homing missiles off its rack, the engine's launcher, worlds/controllable/combat-ranged.js
    // `rule.missiles`, its impact a share of a frame's bar; it hangs back at its standoff behind what screens it. Its
    // splash wider than its fuse's reach and its round's: a missile that bursts as it passes still lands)
    hammer: Object.freeze({ hp: 3600, range: 650, move: 4, standoff: 420, turn: 0.9, missiles: Object.freeze({ count: 40, lockTime: 1.6, cone: 40, range: 650, speed: 115, turn: 1.3, damage: 520, splash: 9, prox: 4, fuse: 9, cooldown: 1.1, impact: 0.12 }) }),
    // (a shield-bearer: the engine's frontal shield, combat-hit.js `body.shield` { hp, arc }: shots from in front are eaten
    // until it breaks, a flank goes round it; broken, it staggers and raises it again `shieldRaise` s on, a frame's lunge
    // knocks it aside, rules-frame.js)
    bastion: Object.freeze({ hp: 5200, damage: 150, rof: 1.6, range: 380, speed: 360, move: 3.5, standoff: 150, shield: Object.freeze({ hp: 4200, arc: 120 }), shieldRaise: 7 }),
    // (the fliers that fly, rules-frame.js `frame-flight`: the AI aims and fires them, their `flight` flies them. A Wasp
    // strafes, a Kite perches high with missiles, the Harrow gunship circles and hangs to barrage, a boss: its `boss` the
    // name on the HUD's bar, assault-frame/aces.js's shape)
    wasp: Object.freeze({ hp: 1100, damage: 45, rof: 6, range: 300, speed: 480, air: 55, turn: 2.6, floor: 8, flight: Object.freeze({ mode: 'strafe', speed: 64, alt: 50, low: 14, out: 260, turn: 1.8 }) }),
    kite: Object.freeze({ hp: 2200, range: 720, air: 70, turn: 1.4, floor: 20, flight: Object.freeze({ mode: 'perch', alt: 70, range: 320, speed: 20, every: 9 }), missiles: Object.freeze({ count: 30, lockTime: 1.8, cone: 50, range: 720, speed: 105, turn: 1.2, damage: 420, splash: 8, prox: 4, fuse: 10, cooldown: 2.4, impact: 0.1 }) }),
    // (the Thunderhead, the heavy gunship: a quad drone at a gunship's scale, orbiting the frame at height nose on: its
    // chin gun's stream and its rail cannon's slugs, which barely turn but land hard; its guns are slung forward and
    // cannot bear past `under` degrees down, so a frame right under it is safe while it stays there; its rotors spin at
    // `spin` turns a second; its hit and aim at its hull, `hitAt` m up, not up among its rotors)
    thunderhead: Object.freeze({ hp: 64000, damage: 60, rof: 10, range: 820, speed: 560, air: 115, turn: 0.9, floor: 60, boss: 'Thunderhead', hitAt: 2.2, flight: Object.freeze({ mode: 'orbit', radius: 260, alt: 115, speed: 44, turn: 0.7, under: 55, spin: 3.2 }), missiles: Object.freeze({ count: 80, lockTime: 2.4, cone: 40, range: 850, speed: 150, turn: 0.3, damage: 1500, splash: 16, prox: 5, fuse: 8, cooldown: 5, impact: 0.5 }) }),
    harrow: Object.freeze({ hp: 32000, damage: 90, rof: 7, range: 520, speed: 520, air: 45, turn: 1.4, floor: 18, boss: 'Harrow', flight: Object.freeze({ mode: 'circuit', radius: 170, alt: 42, speed: 26, hover: Object.freeze([3.5, 11]), turn: 1.2 }), missiles: Object.freeze({ count: 120, lockTime: 1.2, cone: 60, range: 650, speed: 115, turn: 1.3, damage: 480, splash: 9, prox: 4, fuse: 9, cooldown: 1.4, impact: 0.1 }) }),
    gnat: Object.freeze({ hp: 1400, damage: 32, rof: 4, range: 260, speed: 170, move: 30, air: 30, standoff: 55, turn: 3.2, floor: 10 }),
  }),
  reach: 60,
  // (a scan's ring and how long it takes inside it)
  scan: Object.freeze({ radius: 40, seconds: 6 }),
  // (an enemy frame fights with the pilot's own weapons and armour, kept off its own team's rounds)
  frameRange: 140,
});
// (the enemy's rounds: a hot red-orange in the shot's look, scene/channels/controllable/index.js foeLooks)
const FOE_ROUND = Object.freeze({ color: 0xff5a36, size: 0.42 });
export const OPERATION_LEGEND = 'mouse  turn & aim · W A S D  move · Shift  boost · C  quick boost · X  assault boost · F  kick · Space  jump, hold to climb · click / right click  hands · Q / E  shoulders';
// (the ways a squad of frames fights as one: the cosmos mind facet's squad that coordinates)
export const SQUAD_WAYS = Object.freeze(['pack', 'team-aware']);
const KINDS = ['turret', 'tank', 'walker', 'crawler', 'gnat', 'wasp', 'kite', 'harrow', 'thunderhead', 'hammer', 'bastion', 'frame'];

export function readOperation(v, at = 'goal.operation') {
  if (!isObj(v)) throw new Error(`${at} is { groups, tasks, time? }: the enemy on the field and what is done about it`);
  for (const k of Object.keys(v)) if (!['groups', 'tasks', 'time', 'reward', 'briefing', 'lessons', 'allies', 'script', 'props', 'marks', 'split', 'retry', 'ship', 'crew', 'score', 'pay', 'fortress'].includes(k)) throw new Error(`${at}.${k} is not part of an operation (score, groups, tasks, time, reward, briefing, lessons, allies, script, props, marks, ship, crew)`);
  // (its briefing: told on the holo table before the drop, campaign/operation-brief.js reads it whole)
  if (v.briefing !== undefined && !(v.briefing && typeof v.briefing === 'object' && Array.isArray(v.briefing.steps))) throw new Error(`${at}.briefing is { region?, steps: [{ title, say, show?, routes? }] }: the operation told on the holo table`);
  // (its score: the field's loops it plays by name, frame-score.js FRAME_TRACKS; absent, the score's first pair)
  if (v.score !== undefined) {
    if (!isObj(v.score) || Object.keys(v.score).some((k) => !['explore', 'combat'].includes(k))) throw new Error(`${at}.score is { explore?, combat? }: the field's loops by name`);
    for (const k of ['explore', 'combat']) if (v.score[k] !== undefined && !FRAME_TRACKS[k][v.score[k]]) throw new Error(`${at}.score.${k} is one of ${Object.keys(FRAME_TRACKS[k]).join(', ')}`);
  }
  // (its reward: the parts its win adds to the garage's, assault-frame/parts.js ids)
  if (v.reward !== undefined && !(Array.isArray(v.reward) && v.reward.every((id) => typeof id === 'string' && Object.values(PARTS).some((T) => T[id])))) throw new Error(`${at}.reward is a list of parts (assault-frame/parts.js ids) its win adds to the garage`);
  // (its pay: the company's dollars for the job, into the save's wallet as it is won, assault-frame/hangar.js WALLET_SLICE)
  if (v.pay !== undefined && !(Number.isInteger(v.pay) && v.pay >= 0 && v.pay <= 10000000)) throw new Error(`${at}.pay is the operation's pay in whole dollars (0 to 10,000,000), into the wallet as it is won`);
  // (its groups, the enemy's; none at all for an operation with no fight, a dock's or a briefing's: its tasks then only
  // scenes and what the pilot does, `act`)
  if (!Array.isArray(v.groups) || (!v.groups.length && !(Array.isArray(v.tasks) && v.tasks.length && v.tasks.every((t) => isObj(t) && t.act !== undefined)))) throw new Error(`${at}.groups is a list of the enemy's groups (none only where every task is an act: an operation with no fight)`);
  const ids = new Set();
  const groups = v.groups.map((g, i) => {
    const gat = `${at}.groups[${i}]`;
    if (!isObj(g) || typeof g.id !== 'string' || !/^[a-z][a-z0-9-]{0,23}$/.test(g.id)) throw new Error(`${gat} is { id, kind, count?, at, spread?, build?, ace?, mt?, reserve? } (id a short lower-case name)`);
    if (ids.has(g.id)) throw new Error(`${gat}.id '${g.id}' is used twice`);
    ids.add(g.id);
    if (!KINDS.includes(g.kind)) throw new Error(`${gat}.kind is one of ${KINDS.join(', ')}`);
    if (!(Array.isArray(g.at) && g.at.length === 2 && g.at.every((x) => Number.isFinite(x) && Math.abs(x) <= 1))) throw new Error(`${gat}.at is [x, y], each −1..1: a share of the field`);
    const count = g.count ?? 1;
    if (!(Number.isInteger(count) && count >= 1 && count <= 12)) throw new Error(`${gat}.count is 1 to 12`);
    if (g.profile !== undefined && g.kind !== 'frame') throw new Error(`${gat}.profile applies to a frame`);
    if (g.livery !== undefined) {
      if (g.kind === 'frame') throw new Error(`${gat}.livery applies to a unit. Use palette for a frame`);
      unitLivery(g.livery, gat);
    }
    if (g.build !== undefined && (g.kind !== 'frame' || !STOCK[g.build])) throw new Error(`${gat}.build is a frame's: ${Object.keys(STOCK).join(', ')}`);
    // (an ace, assault-frame/aces.js: a named frame with its own build and paint and its phases; one of it)
    if (g.ace !== undefined) { if (g.kind !== 'frame') throw new Error(`${gat}.ace is a frame's`); readAce(g.ace, `${gat}.ace`); if (count !== 1) throw new Error(`${gat}.count: an ace is one`); }
    // (an MT, assault-frame/mts.js: a smaller frame off its shelf, its build, scale, armour and mind its row's)
    if (g.mt !== undefined) { if (g.kind !== 'frame' || g.ace !== undefined) throw new Error(`${gat}.mt is a frame's, not an ace's`); readMt(g.mt, `${gat}.mt`); }
    // (a reserve: held back, dormant, until an ace's phase calls it in)
    if (g.reserve !== undefined && g.reserve !== true) throw new Error(`${gat}.reserve is true: held back till an ace calls it`);
    // (wary: it goes about its own work, holding its fire until it is hit: a survey drone spotted before it is fought,
    // the mind's `defensive` temperament, worlds/controllable/mind.js; a unit's, not a frame's)
    if (g.wary !== undefined && (g.wary !== true || g.kind === 'frame')) throw new Error(`${gat}.wary is true: a unit that holds its fire until it is hit (not a frame)`);
    // (comes: dormant till a task begins, then woken, not that task's to down; checked against the tasks below)
    if (g.comes !== undefined && !(Number.isInteger(g.comes) && g.comes >= 2)) throw new Error(`${gat}.comes is the number of the task it comes with (2 or later: one awake from the start needs none)`);
    // (its target: the props it is sent at, an asset to defend (a prop with armour, checked once the props are read):
    // a unit's mind takes the nearest of them standing for its foe, the pilot once they are down; not a frame's)
    if (g.target !== undefined && (g.kind === 'frame' || !(Array.isArray(g.target) ? g.target : [g.target]).every((x) => typeof x === 'string' && x))) throw new Error(`${gat}.target is a prop's id or ids, an asset it is sent at (a unit's, not a frame's)`);
    // (its squad: frames that fight as one, the cosmos mind facet's squad (cosmos/facets/mind.js): { id (shared by every
    // group of it), way: 'pack' (one foe, from both sides) | 'team-aware' (split one to each of the pilot's side) }, a mate
    // that reels covered (rules-frame.js squadPlan); a frame's)
    if (g.squad !== undefined && !(g.kind === 'frame' && isObj(g.squad) && typeof g.squad.id === 'string' && /^[a-z][a-z0-9-]{0,23}$/.test(g.squad.id) && SQUAD_WAYS.includes(g.squad.way))) throw new Error(`${gat}.squad is a frame's: { id, way: ${SQUAD_WAYS.join(' | ')} } (the cosmos mind facet's squad)`);
    // (an intro: a short scene as it first comes, FOE_INTRO)
    const intro = g.intro === undefined || g.intro === false ? null : readIntro(g.intro, `${gat}.intro`);
    return { id: g.id, kind: g.kind, count, at: g.at.slice(), spread: g.spread ?? 40, ...(g.kind === 'frame' ? { build: g.ace ? ACES[g.ace].build : g.mt ? MTS[g.mt].build : g.build ?? 'raptor' } : {}), ...(g.mt ? { mt: g.mt, palette: MTS[g.mt].palette } : {}), ...(g.ace ? { ace: g.ace, palette: ACES[g.ace].palette } : {}), ...(g.palette ? { palette: g.palette } : {}), ...readFrameProfile(g.profile, gat), ...(g.livery ? { livery: g.livery } : {}), ...(g.wary ? { wary: true } : {}), ...(intro ? { intro } : {}), ...(g.reserve ? { reserve: true } : {}), ...(g.comes ? { comes: g.comes } : {}) , ...(g.target !== undefined ? { target: [].concat(g.target) } : {}) , ...(g.squad ? { squad: { id: g.squad.id, way: g.squad.way } } : {}) };
  });
  // (its ship: a patrol ship over the field, SHIP; its pods and its guns two groups of its own, `<id>-pods` and
  // `<id>-guns`, a task's to down, each part riding at its place on the hull)
  const ship = v.ship === undefined ? null : readShip(v.ship, ids, `${at}.ship`);
  if (ship) for (const [role, kind, count] of [['pods', 'patrol-pod', PATROL_PODS.length], ['guns', 'patrol-gun', ship.guns]]) {
    const gid = `${ship.id}-${role}`;
    ids.add(gid);
    groups.push({ id: gid, kind, count, at: ship.at.slice(), spread: 0, part: { ship: ship.id, host: ship.id, role, each: role === 'pods' ? 'pod' : 'gun' }, ...(ship.comes ? { comes: ship.comes } : {}) });
  }
  // (its fortress: a mobile refinery on the ground, FORTRESS; its guns and its power cells two groups of its own,
  // `<id>-guns` and `<id>-cells`, asleep till the task it wakes with (fortress mode), each part on its shell or deck)
  const fortress = v.fortress === undefined ? null : readFortress(v.fortress, ids, `${at}.fortress`);
  if (fortress && Array.isArray(v.tasks) && fortress.wakes > v.tasks.length) throw new Error(`${at}.fortress.wakes is the number of a task (1 to ${v.tasks.length}): the one fortress mode comes with`);
  if (fortress) for (const [role, kind, count, each] of [['guns', 'fortress-gun', fortress.guns, 'gun'], ['cells', 'fortress-cell', fortress.cells, 'cell']]) {
    const gid = `${fortress.id}-${role}`;
    ids.add(gid);
    groups.push({ id: gid, kind, count, at: fortress.at.slice(), spread: 0, part: { fortress: fortress.id, host: fortress.id, role, each, name: fortress.name }, comes: fortress.wakes });
  }
  if (!Array.isArray(v.tasks) || !v.tasks.length) throw new Error(`${at}.tasks is a list: { down }, { reach }, { hold }`);
  const tasks = v.tasks.map((t, i) => {
    const tat = `${at}.tasks[${i}]`;
    if (!isObj(t)) throw new Error(`${tat} is { down } | { reach } | { scan } | { hold }`);
    if (t.down !== undefined) {
      const of = t.down === true ? [...ids] : [].concat(t.down);
      for (const id of of) if (!ids.has(id)) throw new Error(`${tat}.down names '${id}', not a group (${[...ids].join(', ')})`);
      return { down: of, ...(t.text ? { text: t.text } : {}) };
    }
    if (t.reach !== undefined) {
      if (!(Array.isArray(t.reach) && t.reach.length === 2 && t.reach.every((x) => Number.isFinite(x) && Math.abs(x) <= 1))) throw new Error(`${tat}.reach is [x, y], each −1..1`);
      return { reach: t.reach.slice(), radius: t.radius ?? OPERATION.reach, ...(t.text ? { text: t.text } : {}) };
    }
    if (t.scan !== undefined) {
      // (a scan: the ring stood in while the readout fills, what it found said as it is met; game/objectives.js `scan`)
      if (!(Array.isArray(t.scan) && t.scan.length === 2 && t.scan.every((x) => Number.isFinite(x) && Math.abs(x) <= 1))) throw new Error(`${tat}.scan is [x, y], each −1..1: the place scanned`);
      if (t.seconds !== undefined && !(Number.isFinite(t.seconds) && t.seconds > 0 && t.seconds <= 60)) throw new Error(`${tat}.seconds is how long the scan takes, 0 to 60`);
      if (t.found !== undefined && !(typeof t.found === 'string' && t.found && t.found.length <= 120)) throw new Error(`${tat}.found is what the scan found, in words (up to 120 letters)`);
      // (what it finds, revealed as it is met: a specimen off the shelf, prospect/specimens.js, and the yield reckoned)
      if (t.specimen !== undefined) readSpecimen(t.specimen, `${tat}.specimen`);
      if (t.amount !== undefined && !(Number.isFinite(t.amount) && t.amount > 0 && typeof t.unit === 'string' && t.unit && t.unit.length <= 8)) throw new Error(`${tat}.amount is the yield reckoned, a number above 0, with its unit ('t', 'kt', 'Mt')`);
      if (t.amount !== undefined && t.specimen === undefined) throw new Error(`${tat}.amount is a specimen's yield: name its specimen`);
      return { scan: t.scan.slice(), radius: t.radius ?? OPERATION.scan.radius, seconds: t.seconds ?? OPERATION.scan.seconds, ...(t.found ? { found: t.found } : {}), ...(t.specimen ? { specimen: t.specimen } : {}), ...(t.amount ? { amount: t.amount, unit: t.unit } : {}), ...(t.text ? { text: t.text } : {}) };
    }
    if (t.learn !== undefined) {
      // (a control learnt: the pilot shown its keys and told what it does, and the task met only as it is done, the
      // guide's lesson saying so on the bus: FRAME_LESSONS, game/objectives.js `act`)
      if (!(typeof t.learn === 'string' && FRAME_LESSONS[t.learn] && FRAME_LESSONS[t.learn].fact)) throw new Error(`${tat}.learn is a control the frame shows it is done: ${Object.keys(FRAME_LESSONS).filter((k) => FRAME_LESSONS[k].fact).join(', ')}`);
      return { learn: t.learn, ...(t.text ? { text: t.text } : {}) };
    }
    if (t.act !== undefined) {
      // (an event waited on: met as the level's bus says it, a scene's end (`scene-end:<id>`) or any other: no clock)
      if (!(typeof t.act === 'string' && /^[a-z][a-z0-9:_-]{0,63}$/i.test(t.act))) throw new Error(`${tat}.act is the bus event that meets it (a scene's end is scene-end:<id>)`);
      return { act: t.act, ...(t.text ? { text: t.text } : {}) };
    }
    if (t.hold !== undefined) {
      if (!(Number.isFinite(t.hold) && t.hold > 0)) throw new Error(`${tat}.hold is seconds`);
      return { hold: t.hold, ...(t.text ? { text: t.text } : {}) };
    }
    throw new Error(`${tat} is { down } | { reach } | { scan } | { hold } | { learn } | { act }`);
  });
  // (a task's pause: the seconds after the one before is met that it begins, a beat let breathe, game/objectives.js)
  v.tasks.forEach((t, i) => {
    if (t.pause === undefined) return;
    if (!(Number.isFinite(t.pause) && t.pause > 0 && t.pause <= 30)) throw new Error(`${at}.tasks[${i}].pause is the seconds after the one before is met that it begins, up to 30`);
    tasks[i] = { ...tasks[i], pause: t.pause };
  });
  // (a task's alarm: the enemy heard coming as it begins, OP_ALARM)
  v.tasks.forEach((t, i) => {
    if (t.alarm === undefined) return;
    if (!(typeof t.alarm === 'string' && t.alarm && t.alarm.length <= 40)) throw new Error(`${at}.tasks[${i}].alarm is the words on its banner as the enemy is heard coming, up to 40 letters`);
    tasks[i] = { ...tasks[i], alarm: t.alarm };
  });
  // (a task's guard: the props it keeps up, an asset defended (GUARD): one of them down while it is in hand fails it)
  v.tasks.forEach((t, i) => {
    if (t.guard === undefined) return;
    if (!(Array.isArray(t.guard) && t.guard.length && t.guard.every((x) => typeof x === 'string' && x))) throw new Error(`${at}.tasks[${i}].guard is the props it keeps up (their ids), at least one`);
    tasks[i] = { ...tasks[i], guard: t.guard.slice() };
  });
  for (const g of groups) if (g.comes && g.comes > tasks.length) throw new Error(`${at}.groups: '${g.id}' comes with task ${g.comes}, and there are ${tasks.length}`);
  // (its allies: frames on the pilot's side, a wingman who leads it through the operation's places and fights beside it)
  const allies = v.allies === undefined ? null : readAllies(v.allies, ids, `${at}.allies`, tasks.length);
  // (its script: the spoken lines on its moments, gameworld/script.js; its allies speak under their own names)
  const script = v.script === undefined ? null : (() => { const S = readScript(v.script, { tasks: tasks.length, at: `${at}.script` }); for (const a of allies ?? []) S.speakers[a.id] ??= { name: a.name }; return S; })();
  // (its lessons: the frame's controls taught one at a time, each group as its task begins: FRAME_LESSONS)
  const lessons = v.lessons === undefined ? null : readFrameLessons(v.lessons, tasks.length, `${at}.lessons`);
  // (its marks: named places on the field for its scenes, a walk's end, a shot's place: each a spot of its name)
  const marks = v.marks === undefined ? null : readMarks(v.marks, `${at}.marks`);
  // (its retry: the pilot down begins the task in hand again, game/objectives.js RETRY)
  if (v.retry !== undefined && typeof v.retry !== 'boolean') throw new Error(`${at}.retry is true: the pilot down begins the task in hand again (its foes up and whole, where they stood), not the level lost`);
  // (its split: an ally and a foe off together, SPLIT)
  const split = v.split === undefined ? null : readSplit(v.split, { allies: allies ?? [], groups, tasks: tasks.length, speakers: script ? Object.keys(script.speakers) : (allies ?? []).map((a) => a.id) }, `${at}.split`);
  // (its props: things stood on the field for its scenes to move, PROP)
  const props = v.props === undefined ? null : readProps(v.props, new Set([...ids, ...(allies ?? []).map((a) => a.id)]), `${at}.props`);
  // (its crew: people off the field, CREW: a captain on a ship's bridge, seen in its scenes and drawn live as they speak)
  const crew = v.crew === undefined ? null : readCrew(v.crew, new Set([...ids, ...(allies ?? []).map((a) => a.id), ...(props ?? []).map((p) => p.id)]), `${at}.crew`);
  if (crew && script) for (const c of crew) script.speakers[c.id] ??= { name: c.name };
  // (an asset: a prop with armour; what a group is sent at and what a task guards are assets)
  const assets = new Set((props ?? []).filter((p) => p.hp).map((p) => p.id));
  for (const g of groups) for (const x of g.target ?? []) if (!assets.has(x)) throw new Error(`${at}.groups: '${g.id}' is sent at '${x}', which is not a prop with armour (hp): ${[...assets].join(', ') || 'none'}`);
  tasks.forEach((t, i) => { for (const x of t.guard ?? []) if (!assets.has(x)) throw new Error(`${at}.tasks[${i}].guard: '${x}' is not a prop with armour (hp): ${[...assets].join(', ') || 'none'}`); });
  return { groups, tasks, ...(v.time ? { time: v.time } : {}), ...(v.reward?.length ? { reward: [...new Set(v.reward)] } : {}), ...(v.pay ? { pay: v.pay } : {}), ...(fortress ? { fortress } : {}), ...(lessons ? { lessons } : {}), ...(allies ? { allies } : {}), ...(script ? { script } : {}), ...(props ? { props } : {}), ...(marks ? { marks } : {}), ...(split ? { split } : {}), ...(v.retry ? { retry: true } : {}), ...(ship ? { ship } : {}), ...(crew ? { crew } : {}), ...(v.score ? { score: { ...v.score } } : {}) };
}
/** A FOE'S INTRO (a group's `intro: true | { title?, line?, who? }`): the first time the group comes (its down task
 *  begins, or the level starts for a group awake from the start), a short scene: the letterbox, the camera pushed in on
 *  it, its name as a banner (`title`, else its card's label), a line said over it where one is written (`who` says
 *  `line`, its id a speaker's), then the play back. Skippable as every scene is (Esc). */
export const FOE_INTRO = Object.freeze({ hold: 3, banner: 2.6 });
function readIntro(v, at) {
  if (v === true) return {};
  if (!isObj(v)) throw new Error(`${at} is true, or { title?, line?, who? }`);
  for (const k of Object.keys(v)) if (!['title', 'line', 'who'].includes(k)) throw new Error(`${at}.${k} is not part of an intro (title, line, who)`);
  if (v.title !== undefined && !(typeof v.title === 'string' && v.title && v.title.length <= 40)) throw new Error(`${at}.title is its name on the banner, up to 40 letters`);
  if (v.line !== undefined && !(typeof v.line === 'string' && v.line && v.line.length <= 240)) throw new Error(`${at}.line is what is said over it, up to 240 letters`);
  if ((v.line === undefined) !== (v.who === undefined) || (v.who !== undefined && !/^[a-z][a-z0-9-]{0,40}$/.test(v.who))) throw new Error(`${at}: a line needs its who (a speaker's id), and a who its line`);
  return { ...(v.title ? { title: v.title } : {}), ...(v.line ? { line: v.line, who: v.who } : {}) };
}
/** A task's ALARM, as it begins: a warning (the cue's `warning`, scene/channels/warning.js: a red band across the screen,
 *  its `title` over the words, its own klaxon), standing `ttl` s. A level cue: no scene, the fight goes on under it. */
export const OP_ALARM = Object.freeze({ title: 'WARNING', ttl: 3.2 });
/** A SPLIT: an ally and a foe leave the field together, a fight of their own off it (a level's economy: it is never
 *  played). As its task begins, a scene: the foe's group in a wide push (its `title` a banner), the ally and the foe in
 *  one frame, its `line` said, then both off toward `to` at `speed` m/s and gone after `leave` s; as task `back` begins,
 *  the ally comes back from there alone (spawned at its place, let go of any hold), the foe it went with never seen again. */
export const SPLIT = Object.freeze({ speed: 34, leave: 3.2, banner: 2.6 });
function readSplit(v, { allies, groups, tasks, speakers }, at) {
  if (!isObj(v)) throw new Error(`${at} is { ally, foe, at, to, back?, title?, line? }: an ally and a foe off the field together`);
  for (const k of Object.keys(v)) if (!['ally', 'foe', 'at', 'to', 'back', 'title', 'line'].includes(k)) throw new Error(`${at}.${k} is not part of a split (ally, foe, at, to, back, title, line)`);
  if (!allies.some((a) => a.id === v.ally)) throw new Error(`${at}.ally is one of the operation's allies (${allies.map((a) => a.id).join(', ') || 'none'})`);
  const G = groups.find((g) => g.id === v.foe);
  if (!G || G.count !== 1) throw new Error(`${at}.foe is a group of one (${groups.filter((g) => g.count === 1).map((g) => g.id).join(', ')})`);
  if (!(Number.isInteger(v.at) && v.at >= 1 && v.at <= tasks)) throw new Error(`${at}.at is the number of the task that begins it (1 to ${tasks})`);
  if (G.comes && G.comes > v.at) throw new Error(`${at}.foe '${v.foe}' comes with task ${G.comes}, after the split's`);
  if (!(Array.isArray(v.to) && v.to.length === 2 && v.to.every((x) => Number.isFinite(x) && Math.abs(x) <= 1))) throw new Error(`${at}.to is [x, y], each −1..1 of the field: where the two go`);
  if (v.back !== undefined && !(Number.isInteger(v.back) && v.back > v.at && v.back <= tasks)) throw new Error(`${at}.back is the number of a task after the split's that brings the ally back (${v.at + 1} to ${tasks})`);
  if (v.title !== undefined && !(typeof v.title === 'string' && v.title && v.title.length <= 40)) throw new Error(`${at}.title is the foe's name on the banner, up to 40 letters`);
  if (v.line !== undefined && !(isObj(v.line) && typeof v.line.say === 'string' && v.line.say && v.line.say.length <= 240 && speakers.includes(v.line.who))) throw new Error(`${at}.line is { who, say }: a speaker's id (${speakers.join(', ')}) and what is said, up to 240 letters`);
  return { ally: v.ally, foe: v.foe, at: v.at, to: v.to.slice(), ...(v.back ? { back: v.back } : {}), ...(v.title ? { title: v.title } : {}), ...(v.line ? { line: { who: v.line.who, say: v.line.say } } : {}) };
}
// (an operation's marks: { <name>: [x, y] }, each a share of the field, at most 16)
function readMarks(v, at) {
  if (!isObj(v) || !Object.keys(v).length || Object.keys(v).length > 16) throw new Error(`${at} is { <name>: [x, y] }, 1 to 16 places (each −1..1 of the field)`);
  return Object.fromEntries(Object.entries(v).map(([k, p]) => {
    if (!/^[a-z][a-z0-9-]{0,30}$/.test(k) || /^t\d+$/.test(k)) throw new Error(`${at}.${k}: a mark's name is lower-case, not a task's (t<n>)`);
    if (!(Array.isArray(p) && p.length === 2 && p.every((x) => Number.isFinite(x) && Math.abs(x) <= 1))) throw new Error(`${at}.${k} is [x, y], each −1..1 of the field`);
    return [k, p.slice()];
  }));
}

/** THE PATROL SHIP over a frame's field (an operation's `ship`): a building-sized ship hanging on its lift pods over
 *  the field (groundforce/ `patrol`), its pods and its gun turrets bodies of their own riding on it (rules-frame.js
 *  `frame-perch`, a part's `perch`). Fought in two steps, each a task's: its PODS (`<id>-pods`), and with them all down it sinks, listing
 *  (crippled: `frame-ship`); then its GUNS (`<id>-guns`), shielded until the task that downs them begins, each rebuilt
 *  `regen` s after it falls unless every one is down together (game/objectives.js a clear's `regen`). Its bar on the HUD
 *  under its `name`, its armour the sum of its parts'. Where no task downs its guns, its pods are the fight: their last
 *  down, the ship is beaten whole, its guns (armoured turrets till then) going down with it (`whole`, frame-ship).
 *  It comes with task `comes` (asleep till then). With `roam` it is
 *  a moving target: a slow loop of that many metres round where it came, turned along it, settling where it sinks.
 *    { id, name?, at: [x, y], alt? (m over the land), heading? (deg), guns? (1 to PATROL_GUNS.length), regen? (s),
 *      comes?: <task number>, roam?: <m> } */
export const SHIP = Object.freeze({ alt: 70, sink: 0.4, fall: 5, bob: 1.6, regen: 14, pod: 9000, gun: 4200, roamSpeed: 14 });
function readShip(v, taken, at) {
  if (!isObj(v)) throw new Error(`${at} is { id, name?, at: [x, y], alt?, heading?, guns?, regen?, comes?, roam? }`);
  for (const k of Object.keys(v)) if (!['id', 'name', 'at', 'alt', 'heading', 'guns', 'regen', 'comes', 'roam'].includes(k)) throw new Error(`${at}.${k} is not part of a ship (id, name, at, alt, heading, guns, regen, comes, roam)`);
  if (typeof v.id !== 'string' || !/^[a-z][a-z0-9-]{0,17}$/.test(v.id) || taken.has(v.id)) throw new Error(`${at}.id is its own short lower-case name, not a group's`);
  if (!(Array.isArray(v.at) && v.at.length === 2 && v.at.every((x) => Number.isFinite(x) && Math.abs(x) <= 1))) throw new Error(`${at}.at is [x, y], each −1..1: a share of the field`);
  if (v.alt !== undefined && !(Number.isFinite(v.alt) && v.alt >= 20 && v.alt <= 300)) throw new Error(`${at}.alt is the metres it hangs over the land, 20 to 300`);
  if (v.heading !== undefined && !Number.isFinite(v.heading)) throw new Error(`${at}.heading is degrees`);
  if (v.guns !== undefined && !(Number.isInteger(v.guns) && v.guns >= 1 && v.guns <= PATROL_GUNS.length)) throw new Error(`${at}.guns is 1 to ${PATROL_GUNS.length}`);
  if (v.regen !== undefined && !(Number.isFinite(v.regen) && v.regen > 0 && v.regen <= 120)) throw new Error(`${at}.regen is the seconds a gun takes to be rebuilt, up to 120`);
  if (v.comes !== undefined && !(Number.isInteger(v.comes) && v.comes >= 2)) throw new Error(`${at}.comes is the number of the task it comes with (2 or later)`);
  // (roam: the metres of the slow loop it flies round where it came, a moving target to fight under; none, it holds)
  if (v.roam !== undefined && !(Number.isFinite(v.roam) && v.roam >= 20 && v.roam <= 600)) throw new Error(`${at}.roam is the metres of the loop it flies round where it came, 20 to 600`);
  if (v.name !== undefined && !(typeof v.name === 'string' && v.name && v.name.length <= 32)) throw new Error(`${at}.name is what its bar says, up to 32 letters`);
  return { id: v.id, name: v.name ?? 'Patrol ship', at: v.at.slice(), alt: v.alt ?? SHIP.alt, ...(v.heading !== undefined ? { heading: v.heading } : {}), guns: v.guns ?? PATROL_GUNS.length, regen: v.regen ?? SHIP.regen, ...(v.comes ? { comes: v.comes } : {}), ...(v.roam ? { roam: v.roam } : {}) };
}
// (a ship's part's place on its hull, drawn metres in its frame [right, front, up], and the way it faces)
const partPlace = (role, k, fortress = false) => {
  const S = GROUNDFORCE_SCALE;
  if (fortress) { const [x, y, z, f] = role === 'guns' ? FORTRESS_GUNS[k] : [...FORTRESS_CELLS[k], 0]; return { at: [r2(x * S), r2(y * S), r2(z * S)], face: ((f ?? 0) * Math.PI) / 180 }; }
  if (role === 'pods') { const [x, y] = PATROL_PODS[k]; return { at: [r2(x * S), r2(y * S), r2(-0.6 * S)], face: 0 }; }
  const [x, y, z, f] = PATROL_GUNS[k]; return { at: [r2(x * S), r2(y * S), r2(z * S)], face: (f * Math.PI) / 180 };
};

/** THE FORTRESS on a frame's field (an operation's `fortress`): a mobile refinery parked on the ground working its rock
 *  (groundforce/ `refinery`), harmless to look at. As the task it `wakes` with begins it goes into FORTRESS MODE: its
 *  armour shell rises round it (`fortress-shell`) and its heavy GUNS and power CELLS come up, each a body of its own
 *  riding on it (`frame-perch`), two groups a task's to down (`<id>-guns`, `<id>-cells`), shielded till their tasks
 *  begin. Its bar on the HUD under its `name`, its armour the sum of its parts' (the ship's `overfield` at no height);
 *  its cells all down, it powers down, listing on its tracks.
 *    { id, name?, at: [x, y], heading? (deg), guns? (1 to FORTRESS_GUNS.length), cells? (1 to FORTRESS_CELLS.length),
 *      wakes: <task number> } */
export const FORTRESS = Object.freeze({ fall: 3 });
function readFortress(v, taken, at) {
  if (!isObj(v)) throw new Error(`${at} is { id, name?, at: [x, y], heading?, guns?, cells?, wakes }`);
  for (const k of Object.keys(v)) if (!['id', 'name', 'at', 'heading', 'guns', 'cells', 'wakes'].includes(k)) throw new Error(`${at}.${k} is not part of a fortress (id, name, at, heading, guns, cells, wakes)`);
  if (typeof v.id !== 'string' || !/^[a-z][a-z0-9-]{0,17}$/.test(v.id) || taken.has(v.id)) throw new Error(`${at}.id is its own short lower-case name, not a group's`);
  if (!(Array.isArray(v.at) && v.at.length === 2 && v.at.every((x) => Number.isFinite(x) && Math.abs(x) <= 1))) throw new Error(`${at}.at is [x, y], each −1..1: a share of the field`);
  if (v.heading !== undefined && !Number.isFinite(v.heading)) throw new Error(`${at}.heading is degrees`);
  if (v.guns !== undefined && !(Number.isInteger(v.guns) && v.guns >= 1 && v.guns <= FORTRESS_GUNS.length)) throw new Error(`${at}.guns is 1 to ${FORTRESS_GUNS.length}`);
  if (v.cells !== undefined && !(Number.isInteger(v.cells) && v.cells >= 1 && v.cells <= FORTRESS_CELLS.length)) throw new Error(`${at}.cells is 1 to ${FORTRESS_CELLS.length}`);
  if (!(Number.isInteger(v.wakes) && v.wakes >= 1)) throw new Error(`${at}.wakes is the number of the task fortress mode comes with`);
  if (v.name !== undefined && !(typeof v.name === 'string' && v.name && v.name.length <= 32)) throw new Error(`${at}.name is what its bar says, up to 32 letters`);
  return { id: v.id, name: v.name ?? 'Mobile refinery', at: v.at.slice(), ...(v.heading !== undefined ? { heading: v.heading } : {}), guns: v.guns ?? FORTRESS_GUNS.length, cells: v.cells ?? FORTRESS_CELLS.length, wakes: v.wakes };
}

/** An operation's CREW (`crew`): people off the field, stood for its scenes (a captain on the bridge of a ship, heard over
 *  the comms): each a character from the hero door's words (`hero`, inline: the world builds it), stood at its place `at`
 *  and `raise` metres over it (high over the field, out of the fight's sight), turned `face` degrees, on a bridge set
 *  (`set: true`, groundforce/ `bridge-set`: a back wall of viewports behind it, consoles each side) so its live face in
 *  the talk box (scene/channels/talk-face.js) has the bridge behind it; a speaker in the operation's script under its
 *  `name`. [{ id, name?, hero, at: [x, y], raise?, face?, set? }] */
export const CREW = Object.freeze({ most: 4, raise: 3000 });
function readCrew(v, taken, at) {
  if (!Array.isArray(v) || !v.length || v.length > CREW.most) throw new Error(`${at} is 1 to ${CREW.most} people: [{ id, name?, hero, at: [x, y], raise?, face?, set? }]`);
  return v.map((c, i) => {
    const cat = `${at}[${i}]`;
    if (!isObj(c)) throw new Error(`${cat} is { id, name?, hero, at, raise?, face?, set? }`);
    for (const k of Object.keys(c)) if (!['id', 'name', 'hero', 'at', 'raise', 'face', 'set'].includes(k)) throw new Error(`${cat}.${k} is not part of a crew member (id, name, hero, at, raise, face, set)`);
    if (typeof c.id !== 'string' || !/^[a-z][a-z0-9-]{0,23}$/.test(c.id) || taken.has(c.id)) throw new Error(`${cat}.id is its own short lower-case name, not a group's, an ally's or a prop's`);
    taken.add(c.id);
    if (!isObj(c.hero)) throw new Error(`${cat}.hero is the character in the hero door's words ({ form?, cast, face?, hair?, outfit?, headgear?, palette? })`);
    if (!(Array.isArray(c.at) && c.at.length === 2 && c.at.every((x) => Number.isFinite(x) && Math.abs(x) <= 1))) throw new Error(`${cat}.at is [x, y], each −1..1`);
    if (c.raise !== undefined && !(Number.isFinite(c.raise) && c.raise >= 0 && c.raise <= CREW.raise)) throw new Error(`${cat}.raise is metres over its place, 0 to ${CREW.raise}`);
    if (c.face !== undefined && !Number.isFinite(c.face)) throw new Error(`${cat}.face is degrees`);
    if (c.set !== undefined && typeof c.set !== 'boolean') throw new Error(`${cat}.set is true: it stands on a bridge set`);
    if (c.name !== undefined && !(typeof c.name === 'string' && c.name && c.name.length <= 32)) throw new Error(`${cat}.name is what it is called, up to 32 letters`);
    return { id: c.id, name: c.name ?? c.id, hero: { ...c.hero }, at: c.at.slice(), raise: c.raise ?? 0, face: c.face ?? 0, ...(c.set ? { set: true } : {}) };
  });
}

/** An operation's PROPS checked (throws, teaching): [{ id, unit, at, raise?, hidden?, face? }]. A thing stood on the field
 *  for the level's scenes to move (the world's `scenes`, playscape/ui/scenes.js): a body drawn as a card (groundforce/,
 *  a prop's card or any unit's), no mind, nothing hits it, unless it is an ASSET (`hp`, `name`: GUARD): the foes'
 *  to hit (a group's `target` sends them at it) and the pilot's to keep up (a task's `guard`). It stands `raise` metres over its place, asleep while
 *  `hidden` (a scene's spawn wakes it), and its place, where it is set down, is a spot of its own id for the scenes
 *  (`{ glide: { who: 'candle', to: 'candle' } }` lowers it onto it); each reach's and scan's place is the spot `t<n>`. */
// AN ASSET defended (a prop with armour: the Roman Candles burning on a rock being pushed): the most armour one takes,
// and a task's `guard` (game/objectives.js `keep`: one of them down while the task is in hand fails it, or begins it
// again where the operation retries, the assets stood up whole)
export const GUARD = Object.freeze({ hp: 400000 });
export const PROP = Object.freeze({ most: 12, raise: 3000 });
/** A prop's plume's colour unsaid: the argon drive's muted violet (assault-frame/parts.js PROPELLANTS' argon). */
export const PLUME_COLOUR = '#8673bd';
function readProps(v, taken, at) {
  if (!Array.isArray(v) || !v.length || v.length > PROP.most) throw new Error(`${at} is 1 to ${PROP.most} props: [{ id, unit, at, raise?, hidden?, face? }]`);
  const seen = new Set();
  return v.map((p, i) => {
    const pat = `${at}[${i}]`;
    if (!isObj(p)) throw new Error(`${pat} is { id, unit, at, raise?, hidden?, face? }`);
    for (const k of Object.keys(p)) if (!['id', 'unit', 'at', 'raise', 'hidden', 'face', 'plume', 'hp', 'name'].includes(k)) throw new Error(`${pat}.${k} is not part of a prop (id, unit, at, raise, hidden, face, plume, hp, name)`);
    // (an ASSET: a prop with armour, `hp`, the foes' to hit and the pilot's to keep up (GUARD), its `name` on the HUD)
    if (p.hp !== undefined && !(Number.isFinite(p.hp) && p.hp > 0 && p.hp <= GUARD.hp)) throw new Error(`${pat}.hp is its armour, above 0 and up to ${GUARD.hp}: an asset the foes are sent at`);
    if (p.name !== undefined && !(typeof p.name === 'string' && p.name && p.name.length <= 24)) throw new Error(`${pat}.name is what the HUD calls it, up to 24 letters`);
    if (p.name !== undefined && p.hp === undefined) throw new Error(`${pat}.name is an asset's: give it its armour (hp)`);
    if (typeof p.id !== 'string' || !/^[a-z][a-z0-9-]{0,30}$/.test(p.id) || seen.has(p.id) || taken.has(p.id) || /^t\d+$/.test(p.id)) throw new Error(`${pat}.id is its own name, lower-case, not a group's, an ally's or a task's (t<n>)`);
    seen.add(p.id);
    if (!GROUND_UNITS[p.unit]) throw new Error(`${pat}.unit is the card it is drawn as: ${Object.keys(GROUND_UNITS).join(', ')}`);
    if (!(Array.isArray(p.at) && p.at.length === 2 && p.at.every((x) => Number.isFinite(x) && x >= -1 && x <= 1))) throw new Error(`${pat}.at is its place, [x, y] each -1 to 1 of the field`);
    if (p.raise !== undefined && !(Number.isFinite(p.raise) && p.raise >= 0 && p.raise <= PROP.raise)) throw new Error(`${pat}.raise is metres over its place, 0 to ${PROP.raise}`);
    if (p.hidden !== undefined && typeof p.hidden !== 'boolean') throw new Error(`${pat}.hidden is true where it waits asleep for a scene to spawn it`);
    if (p.face !== undefined && !Number.isFinite(p.face)) throw new Error(`${pat}.face is degrees`);
    // (its plume: its drive lit as the level's bus says ignite:<id>, scene/channels/plume.js; a card with a bell)
    if (p.plume !== undefined && !((p.plume === true || (isObj(p.plume) && (p.plume.colour === undefined || /^#[0-9a-f]{6}$/i.test(p.plume.colour)))) && GROUND_UNITS[p.unit].bell)) throw new Error(`${pat}.plume is true or { colour?: '#rrggbb' }, on a card with a bell (${Object.keys(GROUND_UNITS).filter((k) => GROUND_UNITS[k].bell).join(', ')})`);
    return { id: p.id, unit: p.unit, at: p.at.slice(), ...(p.raise ? { raise: p.raise } : {}), ...(p.hidden ? { hidden: true } : {}), ...(p.face !== undefined ? { face: p.face } : {}), ...(p.plume ? { plume: p.plume === true ? {} : { ...p.plume } } : {}), ...(p.hp ? { hp: p.hp, name: p.name ?? p.id } : {}) };
  });
}

/** An operation's allies checked (throws, teaching): [{ id, name, build?, palette?, profile?, wear?, ap?, lead? }]. A wingman: a frame on
 *  the pilot's side (no team, as the pilot has none), its mind an ally's (rules-frame.js): it fights the nearest foe
 *  awake near it, and with none it leads to the operation's places in order (its reaches' and its scans'), waiting at
 *  each for the pilot, then keeps by the pilot. `ap` its armour's share over its build's (a wingman is hard to lose). */
export const ALLY = Object.freeze({ most: 3, ap: 3, engage: 500, palette: 'federation', build: 'raptor' });
function readAllies(v, groupIds, at, taskCount = Infinity) {
  if (!Array.isArray(v) || !v.length || v.length > ALLY.most) throw new Error(`${at} is 1 to ${ALLY.most} allies: [{ id, name, build?, palette?, profile?, wear?, ap?, lead? }]`);
  const seen = new Set();
  return v.map((a, i) => {
    const aat = `${at}[${i}]`;
    if (!isObj(a)) throw new Error(`${aat} is { id, name, build?, palette?, profile?, wear?, ap?, lead? }`);
    for (const k of Object.keys(a)) if (!['id', 'name', 'build', 'palette', 'profile', 'wear', 'ap', 'lead', 'hold'].includes(k)) throw new Error(`${aat}.${k} is not part of an ally (id, name, build, palette, profile, ap, lead, hold)`);
    if (typeof a.id !== 'string' || !/^[a-z][a-z0-9-]{0,30}$/.test(a.id) || seen.has(a.id) || groupIds.has(a.id)) throw new Error(`${aat}.id is its own name, lower-case, not a group's`);
    seen.add(a.id);
    if (typeof a.name !== 'string' || !a.name || a.name.length > 24) throw new Error(`${aat}.name is what it is called, up to 24 letters`);
    if (a.build !== undefined) readBuild(a.build, `${aat}.build`);
    if (a.wear !== undefined && !FRAME_WEARS.includes(a.wear)) throw new Error(`${aat}.wear must be one of ${FRAME_WEARS.join(', ')}`);
    if (a.ap !== undefined && !(Number.isFinite(a.ap) && a.ap > 0 && a.ap <= 10)) throw new Error(`${aat}.ap is its armour's share over its build's, 0 to 10`);
    if (a.lead !== undefined && typeof a.lead !== 'boolean') throw new Error(`${aat}.lead is true where it leads the pilot through the operation's places`);
    // (hold: it stands its ground where it was stood, facing the pilot, an instructor on the range; it fights only a foe
    // that comes within its reach, and leads nowhere)
    // (or a task's number: it holds till that task begins, then fights and keeps by the pilot)
    if (a.hold !== undefined && typeof a.hold !== 'boolean' && !(Number.isInteger(a.hold) && a.hold >= 2 && a.hold <= taskCount)) throw new Error(`${aat}.hold is true where it stands its ground, an instructor, and leads nowhere; or the number of the task it holds till (2 to ${taskCount})`);
    return { id: a.id, name: a.name, build: a.build ?? ALLY.build, palette: a.palette ?? ALLY.palette, ...readFrameProfile(a.profile, aat), ...(a.wear ? { wear: a.wear } : {}), ap: a.ap ?? ALLY.ap, lead: a.lead !== false && !a.hold, ...(a.hold ? { hold: a.hold } : {}) };
  });
}

/**
 * THE FRAME'S LESSONS: what a frame level can teach, one control at a time, each line kept up until the pilot does it
 * (its `fact`, the guide channel's: scene/channels/guide.js) or its patience runs out. A word a line: its keys and what
 * it is. An operation's `lessons` are groups, `{ teach: [<word>…], at?: <task number> }`, the group shown as its task
 * begins (the first, as the level starts, where it says none): a training level's movement as it starts, its weapons
 * as its drones come.
 */
export const FRAME_LESSONS = Object.freeze({
  move: Object.freeze({ keys: 'W A S D  move', fact: 'move' }),
  look: Object.freeze({ keys: 'mouse  turn and aim', fact: 'look' }),
  boost: Object.freeze({ keys: 'Shift  boost: skate over the ground on your thrusters', fact: 'boost' }),
  'quick-boost': Object.freeze({ keys: 'C  quick boost: a sudden dash, the way you are moving', fact: 'quick-boost' }),
  jump: Object.freeze({ keys: 'Space  jump', fact: 'jump' }),
  climb: Object.freeze({ keys: 'Space  hold in the air to climb on your thrusters', fact: 'climb' }),
  'assault-boost': Object.freeze({ keys: 'X  assault boost: a charge straight ahead', fact: 'assault-boost' }),
  energy: Object.freeze({ keys: 'EN  the bar under your armour: boosting spends it, it fills again on the ground' }),
  lock: Object.freeze({ keys: 'aim at a foe  the sight locks on', fact: 'lock' }),
  'right-hand': Object.freeze({ keys: 'click  fire the right hand', fact: 'fire-armR' }),
  'left-hand': Object.freeze({ keys: 'right-click  fire the left hand', fact: 'fire-armL' }),
  'left-shoulder': Object.freeze({ keys: 'Q  fire the left shoulder', fact: 'fire-backL' }),
  'right-shoulder': Object.freeze({ keys: 'E  fire the right shoulder', fact: 'fire-backR' }),
  kick: Object.freeze({ keys: 'F  kick: a boosting frame\'s blow at close range' }),
});
// (the objectives mechanic's task in hand, game/objectives.js objectiveNames: the operation's is the default id's)
export const FRAME_LESSON_TASK = '__obj';
// (a learnt control's words on the objective line, from its lesson: what follows its keys, `W A S D  move` → `Move`)
const learnText = (L) => { const w = L.keys.split(/\s{2,}/).slice(1).join(' ') || L.keys; return w[0].toUpperCase() + w.slice(1); };
// (the lessons the operation shows, in the order its tasks come: its own groups, each as its task begins, and each
// learn task's control, shown once that task has begun (its begun flag, game/objectives.js), so it is never done in the
// pause before it)
function lessonsOf(op) {
  const own = (op.lessons ?? []).map((l) => ({ l, at: l.when ? l.when.gte : 0 }));
  const learnt = op.tasks.map((t, i) => (t.learn ? { l: { ...FRAME_LESSONS[t.learn], when: { var: `${FRAME_LESSON_TASK}_in${i}`, gte: 1 } }, at: i } : null)).filter(Boolean);
  return [...own, ...learnt].map((x, n) => ({ ...x, n })).sort((a, b) => a.at - b.at || a.n - b.n).map((x) => x.l);
}

/** An operation's lessons checked (throws, teaching) and lowered to the guide's: [{ keys, fact?, when? }]. */
export function readFrameLessons(v, taskCount, at = 'operation.lessons') {
  if (!Array.isArray(v) || !v.length) throw new Error(`${at} is [{ teach: [<word>…], at?: <task number> }]: the frame's controls taught a group at a time (words: ${Object.keys(FRAME_LESSONS).join(', ')})`);
  const out = [];
  v.forEach((g, i) => {
    const gat = `${at}[${i}]`;
    if (!g || typeof g !== 'object' || Array.isArray(g)) throw new Error(`${gat} is { teach: [<word>…], at?: <task number> }`);
    for (const k of Object.keys(g)) if (!['teach', 'at'].includes(k)) throw new Error(`${gat}.${k} is not part of a lesson group (teach, at)`);
    if (!Array.isArray(g.teach) || !g.teach.length) throw new Error(`${gat}.teach is the words it teaches, in order (${Object.keys(FRAME_LESSONS).join(', ')})`);
    for (const w of g.teach) if (!FRAME_LESSONS[w]) throw new Error(`${gat}.teach names '${w}': one of ${Object.keys(FRAME_LESSONS).join(', ')}`);
    const n = g.at ?? 1;
    if (!(Number.isInteger(n) && n >= 1 && n <= taskCount)) throw new Error(`${gat}.at is the task (1 to ${taskCount}) whose beginning shows it`);
    for (const w of g.teach) out.push({ ...FRAME_LESSONS[w], ...(n > 1 ? { when: { var: FRAME_LESSON_TASK, gte: n - 1 } } : {}) });
  });
  return out;
}

// the field's half-size, and a share of it as a place on the ground (round the field's middle: a geocube's land is
// not laid about the origin, assault-frame/field.js)
const halfOf = (ends) => ends.frame?.half ?? 600;
const placeOf = (ends, s) => { const h = halfOf(ends), [cx, cy] = ends.frame?.centre ?? [0, 0]; return [r2(cx + s[0] * h), r2(cy + s[1] * h)]; };
// a group's members: spread round its place by the field's dice, seeded by its id
function membersOf(g, ends) {
  // (a ship's or a fortress's part: its own id, `<host>-<each>-<n>`, at its place on the hull, the hull over its place)
  if (g.part) {
    const [cx, cy] = placeOf(ends, g.at);
    return Array.from({ length: g.count }, (_, k) => ({ id: `${g.part.host}-${g.part.each}-${k + 1}`, at: [cx, cy, r2(ends.ground(cx, cy))] }));
  }
  let seed = 2166136261;
  for (const c of g.id) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const [cx, cy] = placeOf(ends, g.at), out = [];
  for (let k = 0; k < g.count; k++) {
    const a = rnd() * Math.PI * 2, d = g.count === 1 ? 0 : g.spread * (0.4 + 0.6 * rnd());
    const x = r2(cx + Math.cos(a) * d), y = r2(cy + Math.sin(a) * d);
    out.push({ id: g.count === 1 ? g.id : `${g.id}-${k + 1}`, at: [x, y, r2(ends.ground(x, y))] });
  }
  return out;
}
const idsOf = (op, ends, groupIds) => op.groups.filter((g) => groupIds.includes(g.id)).flatMap((g) => membersOf(g, ends).map((m) => m.id));

export function operationMechanics(op, ends) {
  const tasks = op.tasks.map((t, i) => {
    if (t.down) {
      const names = op.groups.filter((g) => t.down.includes(g.id)).map((g) => `${g.count > 1 ? g.count + ' ' : ''}${g.kind === 'frame' ? 'enemy frame' : g.kind}${g.count > 1 ? 's' : ''}`).join(', ');
      return { id: `t${i + 1}`, kind: 'clear', text: t.text ?? `Destroy: ${names}`, foes: idsOf(op, ends, t.down) };
    }
    if (t.reach) { const [x, y] = placeOf(ends, t.reach); return { id: `t${i + 1}`, kind: 'reach', text: t.text ?? 'Move to the waypoint', at: [x, y, r2(ends.ground(x, y))], radius: t.radius, planar: true }; }
    if (t.scan) { const [x, y] = placeOf(ends, t.scan); return { id: `t${i + 1}`, kind: 'scan', text: t.text ?? 'Scan the site: stay inside the ring', at: [x, y, r2(ends.ground(x, y))], radius: t.radius, seconds: t.seconds, planar: true, ...(t.found ? { found: t.found } : {}) }; }
    if (t.act) return { id: `t${i + 1}`, kind: 'act', on: t.act, text: t.text ?? 'Stand by' };
    if (t.learn) { const L = FRAME_LESSONS[t.learn]; return { id: `t${i + 1}`, kind: 'act', on: `lesson:${L.fact}`, text: t.text ?? learnText(L) }; }
    return { id: `t${i + 1}`, kind: 'hold', text: t.text ?? `Hold for ${t.hold} s`, seconds: t.hold };
  });
  // (what each task's begin sets moving: the groups that come with it, the allies let go, the ally back from a split)
  const ops = tasks.map(() => []);
  for (const g of op.groups) if (g.comes) for (const m of membersOf(g, ends)) ops[g.comes - 1].push({ op: 'spawn', who: m.id, fresh: true });
  for (const a of op.allies ?? []) if (Number.isInteger(a.hold)) ops[a.hold - 1].push({ op: 'unhold', who: a.id });
  // (a ship: its hull comes with its task; the task that downs its guns takes their shields off as it begins, and each
  // gun it downs is rebuilt after the ship's regen unless every one is down together, SHIP)
  const S = op.ship, gunsOf = S ? `${S.id}-guns` : null;
  if (S?.comes) ops[S.comes - 1].push({ op: 'spawn', who: S.id, fresh: true });
  if (S) op.tasks.forEach((t, i) => { if (t.down?.includes(gunsOf)) for (const m of membersOf(op.groups.find((g) => g.id === gunsOf), ends)) ops[i].push({ op: 'expose', who: m.id }); });
  // (a fortress: fortress mode with its wake, its shell up with its parts; each task that downs its guns or its cells takes
  // their shields off as it begins)
  const F = op.fortress;
  if (F) {
    ops[F.wakes - 1].push({ op: 'spawn', who: `${F.id}-shell`, fresh: true });
    op.tasks.forEach((t, i) => { for (const gid of [`${F.id}-guns`, `${F.id}-cells`]) if (t.down?.includes(gid)) for (const m of membersOf(op.groups.find((g) => g.id === gid), ends)) ops[i].push({ op: 'expose', who: m.id }); });
  }
  if (op.split?.back) { const S = op.split, [x, y] = placeOf(ends, S.to); ops[S.back - 1].push({ op: 'spawn', who: S.ally, at: [x, y, r2(ends.ground(x, y))] }, { op: 'unhold', who: S.ally }); }
  // (a retry: each fought group put back where it stood as its task is begun again; the pilot down is no loss then)
  const again = op.retry ? op.tasks.map((t) => (t.down ? op.groups.filter((g) => t.down.includes(g.id)).flatMap((g) => membersOf(g, ends).map((m) => ({ op: 'spawn', who: m.id, at: m.at, fresh: true }))) : [])) : null;
  // (quiet: the frame's own HUD says what it needs; the objectives show the task in hand and its own clock, no count)
  return [{ kind: 'objectives', tasks: tasks.map((o, i) => ({ ...o, ...(S && op.tasks[i].down?.includes(gunsOf) ? { regen: S.regen } : {}), ...(op.tasks[i].guard ? { keep: op.tasks[i].guard.slice() } : {}), ...(op.tasks[i].pause ? { pause: op.tasks[i].pause } : {}), ...(ops[i].length ? { ops: ops[i] } : {}), ...(again?.[i].length ? { again: again[i] } : {}) })), say: 'line', quiet: true, ...(op.retry ? { retry: true } : {}) }, ...(op.retry ? [] : [{ kind: 'fail-on-death', of: 'body' }])];
}

// a ship's pods or guns, or a fortress's guns or cells, each mounted at its place on the hull; its guns (and every part of
// a fortress) shielded till the task that downs them begins
function shipParts(g, op, ends, asleep, entities, figures) {
  const U = OPERATION.units[g.kind], fig = `unit-${g.kind}${g.livery ? `-${g.livery}` : ''}`, R = unitRadius(g.kind), dormant = asleep.has(g.id), guns = g.part.role === 'guns', fort = !!g.part.fortress;
  figures[fig] = { unit: { kind: g.kind, form: true, ...(g.livery ? { livery: g.livery } : {}) } };
  membersOf(g, ends).forEach((m, k) => {
    const P = partPlace(g.part.role, k, fort);
    entities.push({
      id: m.id, team: 'foes', ...(dormant ? { dormant: true } : {}), ...(guns || fort ? { shielded: true } : {}),
      perch: { on: g.part.host, at: P.at, face: P.face },
      ...(guns ? { rule: { type: 'ai', space: true, speed: 0, turn: 1.1, standoff: 0, fireArc: 10, burst: 0.8, pause: 1.6, sightRange: U.range, eye: R * 0.5 },
        weapon: { foeRound: true, fxColor: 0xff5a3a, fxScale: FOE_ROUND.size * 1.6, fireClass: 'lob', auto: true, rof: U.rof, damage: U.damage, impact: 0.05, range: U.range, coreAngle: 2, assistAngle: 5, eye: R * 0.5, lobAngle: 0, projectileSpeed: U.speed, projectileGravity: 0, projRadius: 1.2, splashRadius: 6, fuse: (U.range / U.speed) * 1.3, noGround: true, passTeam: true, magazine: 9999 } } : {}),
      body: { type: 'figure-rig', figure: fig, hittable: true, hp: U.hp, hpMax: U.hp, poise: 99, radius: R, egg: { a: R, c: r2(R * 0.6), cz: r2(R * 0.3) }, aimH: r2(R * 0.3), blast: 6 },
      transform: { pos: [m.at[0] + P.at[0], m.at[1] + P.at[1], r2(m.at[2] + (fort ? 0 : op.ship.alt) + P.at[2])], heading: P.face, pitch: 0 },
    });
  });
}

export function operationCast(op, ends) {
  const entities = [], figures = {};
  const p0 = ends.spawn;
  const toward = (at) => Math.atan2(p0[1] - at[1], p0[0] - at[0]);
  // (a group a down task names stands dormant until its task begins: the objectives wake it)
  const parts = new Set(op.groups.filter((g) => g.part).map((g) => g.id));
  const asleep = new Set([...op.tasks.filter((t, i) => t.down && i > 0).flatMap((t) => t.down).filter((id) => !parts.has(id)), ...op.groups.filter((g) => g.reserve || g.comes).map((g) => g.id)]);
  for (const g of op.groups) {
    if (g.part) { shipParts(g, op, ends, asleep, entities, figures); continue; }
    for (const m of membersOf(g, ends)) {
      const dormant = asleep.has(g.id);
      if (g.kind === 'frame') {
        const T = g.mt ? MTS[g.mt] : null;
        const baseFigure = g.ace ? `frame-ace-${g.ace}` : T ? `frame-mt-${g.mt}` : `frame-${g.build}${g.palette ? `-${g.palette}` : ''}`;
        const fig = g.profile ? `${baseFigure}-profile-${g.id}` : baseFigure;
        figures[fig] = { assault: { build: g.build, palette: g.palette ?? 'ash', ...readFrameProfile(g.profile), ...(T ? { scale: T.scale } : {}) } };
        // (an ace: its phases on its mind, its armour its row's share over its build's, its name on it for the HUD)
        const A = g.ace ? ACES[g.ace] : null;
        const mind0 = A ? { range: A.phases[0].range, aggression: A.phases[0].aggression, dodge: A.phases[0].dodge, phases: A.phases } : T ? { ...T.mind } : { range: OPERATION.frameRange };
        const mind = g.squad ? { ...mind0, squad: { ...g.squad } } : mind0;
        const e = frameEntity(g.build, { id: m.id, at: m.at, heading: toward(m.at), team: 'foes', mind, figure: fig, gravity: ends.frame?.gravity, bound: ends.frame?.bound, ...(T ? { scale: T.scale, ap: T.ap } : {}), ...(ends.frame?.probe ? { probe: ends.frame.probe, collide: ends.frame.collide } : {}) });
        if (A) { const hp = Math.round(e.body.hp * A.ap); e.body = { ...e.body, hp, hpMax: hp }; e.ace = { id: g.ace, name: A.name }; }
        entities.push({ ...e, ...(dormant ? { dormant: true } : {}) });
        continue;
      }
      const U = OPERATION.units[g.kind], fig = `unit-${g.kind}${g.livery ? `-${g.livery}` : ''}`, R = unitRadius(g.kind);
      // (drawn in the form render as the frames are: its metal lit by the world, its round parts round)
      figures[fig] = { unit: { kind: g.kind, form: true, ...(g.livery ? { livery: g.livery } : {}) } };
      entities.push({
        id: m.id, team: 'foes', ...(dormant ? { dormant: true } : {}),
        rule: { type: 'ai', space: true, ...(g.target ? { target: g.target.slice() } : {}), ...(U.crawl ? { crawl: { stride: U.crawl } } : {}), speed: U.flight ? 0 : U.move ?? 0, turn: U.turn ?? 1.4, standoff: U.standoff ?? (U.move ? 120 : 0), ...(U.floor ? { floor: U.floor } : {}), ...(U.missiles ? { missiles: { ...U.missiles } } : {}), ...(U.shieldRaise ? { shieldRaise: U.shieldRaise } : {}), ...(U.flight ? { flight: { ...U.flight } } : {}), fireArc: U.fireArc ?? 14, burst: 0.6, pause: 1.8, sightRange: U.range, eye: R * 0.6, ...(g.wary ? { mind: { aggressiveness: 'defensive' } } : {}) },
        ...(!U.rof ? {} : { weapon: { foeRound: true, fxColor: FOE_ROUND.color, fxScale: FOE_ROUND.size, fireClass: 'lob', auto: true, rof: U.rof, damage: U.damage, impact: 0.02, range: U.range, coreAngle: 2, assistAngle: 5, eye: R * 0.6, lobAngle: 0, projectileSpeed: U.speed, projectileGravity: 0, projRadius: 0.8, splashRadius: g.kind === 'tank' ? 4 : 0, fuse: U.range / U.speed * 1.3, noGround: true, passTeam: true, smokeTrail: g.kind === 'tank', fxColor: 0xff5a3a, foeRound: true, magazine: 9999 } }),
        body: { type: 'figure-rig', figure: fig, hittable: true, hp: U.hp, hpMax: U.hp, poise: 99, ...(U.shield ? { shield: { ...U.shield } } : {}), radius: R, egg: { a: R, c: r2(R * 0.6), cz: r2(U.hitAt ?? R * 0.4) }, aimH: r2(U.hitAt ?? R * 0.4), blast: 4 },
        transform: { pos: U.air ? [m.at[0], m.at[1], r2(m.at[2] + U.air)] : m.at, heading: toward(m.at), pitch: 0 },
        ...(U.boss ? { ace: { id: g.kind, name: U.boss } } : {}),
      });
    }
  }
  // (its ship's hull, over its place, hanging on its pods: its bar the sum of its parts', never locked onto)
  if (op.ship) {
    const S = op.ship, [x, y] = placeOf(ends, S.at), R = unitRadius('patrol');
    figures['unit-patrol'] = { unit: { kind: 'patrol', form: true } };
    entities.push({ id: S.id, team: 'foes', ...(S.comes ? { dormant: true } : {}), ace: { id: 'patrol', name: S.name },
      overfield: { alt: S.alt, sink: SHIP.sink, fall: SHIP.fall, bob: SHIP.bob, ...(S.roam ? { roam: S.roam, roamSpeed: SHIP.roamSpeed } : {}), ...(op.tasks.some((t) => t.down?.includes(`${S.id}-guns`)) ? {} : { whole: true }), pods: PATROL_PODS.map((_, k) => `${S.id}-pod-${k + 1}`), guns: Array.from({ length: S.guns }, (_, k) => `${S.id}-gun-${k + 1}`) },
      body: { type: 'figure-rig', figure: 'unit-patrol', hittable: true, noLock: true, hp: 1, hpMax: 1, poise: 99, radius: R, egg: { a: R, c: r2(R * 0.35), cz: r2(R * 0.3) }, aimH: r2(R * 0.3) },
      transform: { pos: [x, y, r2(ends.ground(x, y) + S.alt)], heading: S.heading !== undefined ? (S.heading * Math.PI) / 180 : toward([x, y]), pitch: 0 } });
  }
  // (its fortress's hull on the ground at its place, its bar the sum of its parts' (the ship's carriage at no height), never
  // locked onto; its shell asleep on it till fortress mode)
  if (op.fortress) {
    const F = op.fortress, [x, y] = placeOf(ends, F.at), R = unitRadius('refinery'), z = r2(ends.ground(x, y)), h = F.heading !== undefined ? (F.heading * Math.PI) / 180 : toward([x, y]);
    const ids = (role, each, n) => Array.from({ length: n }, (_, k) => `${F.id}-${each}-${k + 1}`);
    figures['unit-refinery'] = { unit: { kind: 'refinery', form: true } };
    figures['unit-fortress-shell'] = { unit: { kind: 'fortress-shell', form: true } };
    // (never itself destroyed: it is taken, not wrecked, shielded for good (no task exposes it), its bar only its parts')
    entities.push({ id: F.id, team: 'foes', shielded: true, ace: { id: 'refinery', name: F.name },
      overfield: { alt: 0, sink: 1, fall: FORTRESS.fall, bob: 0, pods: ids('cells', 'cell', F.cells), guns: ids('guns', 'gun', F.guns) },
      body: { type: 'figure-rig', figure: 'unit-refinery', hittable: true, noLock: true, hp: 1, hpMax: 1, poise: 99, radius: R, egg: { a: R, c: r2(R * 0.45), cz: r2(R * 0.3) }, aimH: r2(R * 0.3) },
      transform: { pos: [x, y, z], heading: h, pitch: 0 } });
    entities.push({ id: `${F.id}-shell`, dormant: true, perch: { on: F.id, at: [0, 0, 0], face: 0 },
      body: { type: 'figure-rig', figure: 'unit-fortress-shell', hittable: false, radius: R },
      transform: { pos: [x, y, z], heading: h, pitch: 0 } });
  }
  // (its reward: each part granted to the save's parts as the operation is won, the game channel's `wins`; its pay, its
  // dollars into the save's wallet)
  // (its allies: stood beside the drop, a little behind, facing the way on; a leader's places the operation's reaches' and
  // scans', in order, each with the radius the pilot meets it in)
  const places = op.tasks.map((t) => t.reach ?? t.scan ? (() => { const [x, y] = placeOf(ends, t.reach ?? t.scan); return { at: [x, y, r2(ends.ground(x, y))], r: t.radius }; })() : null).filter(Boolean);
  (op.allies ?? []).forEach((a, i) => {
    const fig = `frame-ally-${a.id}`, side = i % 2 ? -1 : 1, x = r2(p0[0] + side * (40 + 20 * i)), y = r2(p0[1] - 20), at = [x, y, r2(ends.ground(x, y))];
    figures[fig] = { assault: { build: a.build, palette: a.palette, ...readFrameProfile(a.profile), ...(a.wear ? { wear: a.wear } : {}) } };
    const e = frameEntity(a.build, { id: a.id, at, heading: ends.heading ?? Math.PI / 2, mind: { range: OPERATION.frameRange, aggression: 0.5, dodge: 0.5, ally: true, engage: a.hold ? ALLY.engage / 2 : ALLY.engage, ...(a.lead && places.length ? { lead: places } : {}), ...(a.hold ? { hold: true } : {}) }, figure: fig, gravity: ends.frame?.gravity, bound: ends.frame?.bound, ap: a.ap, ...(ends.frame?.probe ? { probe: ends.frame.probe, collide: ends.frame.collide } : {}) });
    entities.push({ ...e, ally: { name: a.name } });
  });
  // (its props: each stood raised over its place, asleep while hidden; its place a spot of its id, and each task's place
  // the spot t<n>, for the scenes to frame and to set things down on)
  const spots = [];
  op.tasks.forEach((t, i) => { if (t.reach ?? t.scan) { const [x, y] = placeOf(ends, t.reach ?? t.scan); spots.push({ id: `t${i + 1}`, at: [x, y, r2(ends.ground(x, y))] }); } });
  // (each group's intro, a scene on the moment it first comes)
  const intros = op.groups.filter((g) => g.intro).map((g) => {
    const k = op.tasks.findIndex((t) => t.down && t.down.includes(g.id)), ids = membersOf(g, ends).map((m) => m.id), I = g.intro;
    const title = I.title ?? (g.kind === 'frame' ? (g.ace ? ACES[g.ace].name : 'enemy frame') : GROUND_UNITS[g.kind]?.label ?? g.kind).toUpperCase();
    return { id: `intro-${g.id}`, when: k >= 0 ? { on: 'objective:begin', match: { task: `t${k + 1}` } } : { start: true }, beats: [
      { shot: { frame: 'wide', on: ids, move: 'push' }, for: 0.6 },
      { do: { say: title, as: 'banner', ttl: FOE_INTRO.banner } },
      ...(I.line ? [{ line: { who: I.who, say: I.line } }] : [{ wait: FOE_INTRO.hold }]),
    ] };
  });
  // (the split: the scene of an ally and a foe off together, SPLIT; where they go a spot of its own)
  const S = op.split, splits = [];
  if (S) {
    const [x, y] = placeOf(ends, S.to), to = `split-${S.ally}`, G = op.groups.find((g) => g.id === S.foe);
    spots.push({ id: to, at: [x, y, r2(ends.ground(x, y))] });
    const fought = op.tasks[S.at - 1].down ?? [], shown = [...new Set([S.foe, ...fought])].flatMap((id) => membersOf(op.groups.find((g) => g.id === id), ends).map((m) => m.id));
    splits.push({ id: `split-${S.ally}`, when: { on: 'objective:begin', match: { task: `t${S.at}` } }, beats: [
      ...(S.title ? [{ shot: { frame: 'wide', on: shown, move: 'push' }, for: 0.6 }, { do: { say: S.title, as: 'banner', ttl: SPLIT.banner } }, { wait: SPLIT.banner }] : []),
      // (the ally alone as it speaks: two bodies a fight apart are specks in one frame; then the two of them as they go,
      // drawing together toward where they fight)
      { shot: { frame: 'low', on: [S.ally], move: 'track' }, for: 0.6 },
      ...(S.line ? [{ line: { who: S.line.who, say: S.line.say } }] : []),
      { do: [{ walk: { who: S.ally, to, speed: SPLIT.speed } }, { walk: { who: S.foe, to, speed: SPLIT.speed } }] },
      { shot: { frame: 'wide', on: [S.ally, membersOf(G, ends)[0].id], move: 'track' }, for: 0.6 },
      { wait: SPLIT.leave },
      { do: [{ vanish: S.ally }, { vanish: S.foe }] },
    ] });
  }
  // (each task's alarm: a level cue as it begins, OP_ALARM)
  const alarms = op.tasks.map((t, i) => (t.alarm ? { id: `alarm-t${i + 1}`, once: true, when: { on: 'objective:begin', match: { task: `t${i + 1}` } }, then: { warning: { say: t.alarm, title: OP_ALARM.title, ttl: OP_ALARM.ttl } } } : null)).filter(Boolean);
  for (const [k, m] of Object.entries(op.marks ?? {})) { const [x, y] = placeOf(ends, m); spots.push({ id: k, at: [x, y, r2(ends.ground(x, y))] }); }
  for (const p of op.props ?? []) {
    const [x, y] = placeOf(ends, p.at), z = r2(ends.ground(x, y)), fig = `prop-${p.unit}`, face = p.face !== undefined ? (p.face * Math.PI) / 180 : toward([x, y]);
    figures[fig] = { unit: { kind: p.unit, form: true } };
    // (an asset: hittable by the foes alone, `ward` (the pilot's side's rounds go through it, its lock passes it over), its
    // armour on the HUD under its name, `guard`)
    // (its height: to its bell where it has one, a rocket's, else twice its radius)
    const R = unitRadius(p.unit), B = GROUND_UNITS[p.unit].bell, H = B ? r2(B.at[2] * GROUNDFORCE_SCALE) : R * 2;
    entities.push({ id: p.id, ...(p.hidden ? { dormant: true } : {}), ...(p.hp ? { guard: p.name } : {}), body: { type: 'figure-rig', figure: fig, hittable: !!p.hp, radius: R, ...(p.hp ? { hp: p.hp, hpMax: p.hp, ward: true, poise: 99, egg: { a: R, c: r2(H * 0.5), cz: r2(H * 0.5) }, aimH: r2(H * 0.4) } : {}) }, transform: { pos: [x, y, r2(z + (p.raise ?? 0))], heading: face, pitch: 0 } });
    spots.push({ id: p.id, at: [x, y, z], face: r2((face * 180) / Math.PI) });
  }
  // (its crew: each a character stood at its place, raised, on its bridge set where it has one)
  for (const c of op.crew ?? []) {
    const [x, y] = placeOf(ends, c.at), z = r2(ends.ground(x, y) + c.raise), h = (c.face * Math.PI) / 180, fig = `crew-${c.id}`;
    figures[fig] = { hero: { ...c.hero }, library: FIGURE_LIBRARY, clips: { ...playerStates([], FIGURE_LIBRARY), forward: 'Walk_Loop' } };
    entities.push({ id: c.id, body: { type: 'figure-rig', figure: fig }, transform: { pos: [x, y, z], heading: h, pitch: 0 } });
    if (c.set) {
      figures['prop-bridge-set'] = { unit: { kind: 'bridge-set', form: true } };
      entities.push({ id: `${c.id}-set`, body: { type: 'figure-rig', figure: 'prop-bridge-set', hittable: false, radius: unitRadius('bridge-set') }, transform: { pos: [x, y, z], heading: h, pitch: 0 } });
    }
    spots.push({ id: c.id, at: [x, y, z], face: r2(c.face) });
  }
  const scenes = [...intros, ...splits];
  // (each scan's find, revealed as it is met: find-reveal.js; a scan with no specimen is found in words alone)
  // (each prop with a plume: its bell's mouth off its foot and its radius as drawn, its axis up, its plasma's colour)
  const plumes = (op.props ?? []).filter((p) => p.plume).map((p) => { const B = GROUND_UNITS[p.unit].bell, k = GROUNDFORCE_SCALE; return { who: p.id, at: B.at.map((v) => r2(v * k)), r: r2(B.r * k), dir: [0, 0, 1], colour: p.plume.colour ?? PLUME_COLOUR }; });
  const finds = op.tasks.map((t, i) => (t.specimen ? (() => { const S = SPECIMENS[t.specimen]; return { task: `t${i + 1}`, name: S.name, grade: S.grade, about: S.about, ...(t.amount ? { amount: { approx: t.amount, unit: t.unit } } : {}), wire: specimenWire(t.specimen) }; })() : null)).filter(Boolean);
  return { entities, figures, ...(finds.length ? { finds } : {}), ...(plumes.length ? { plumes } : {}), ...(op.props || op.marks || op.crew || scenes.length || alarms.length ? { play: { spots, ...(scenes.length ? { scenes } : {}), ...(alarms.length ? { cues: alarms } : {}) } } : {}), ...(op.reward || op.pay ? { wins: [...(op.reward ?? []).map((item) => ({ type: 'grant', slice: PARTS_SLICE, item, count: 1 })), ...(op.pay ? [{ type: 'grant', slice: WALLET_SLICE, item: MONEY, count: op.pay }] : [])] } : {}), ...(op.lessons || op.tasks.some((t) => t.learn) ? { lessons: lessonsOf(op) } : {}), ...(op.script ? { script: op.script } : {}), ...(op.score ? { score: { ...op.score } } : {}) };
}

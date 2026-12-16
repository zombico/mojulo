/**
 * LEVEL SIM — a level's world and bus stepped together in Node, in the page's order (scene/channels/events.js), with no
 * rendering: the walkers' zone facts and the cast's facts join the frame's events, the bus processes them, its watches,
 * timers and sagas run, the character intents it queued reach the world, then the world steps. For laws that play a
 * level through (a defence held, a race run) where the page would take minutes and a hidden tab barely ticks.
 *
 *   simLevel({ entities, events, colliders?, camera?, roll?, world? }, { ground?, surface?, beat?, powers?, seed? }) → { world, bus, input, frame(dt, events?), run(seconds, at?) }
 *     `roll`, `seed`: a level's roll (payload.roll) applied as the page applies it at its start, by the session's seed
 *     `world`: the page's world options (WORLD_OPTIONS: the lock, the minds' tuning, a match…), as a payload carries
 *     them; absent, the world has none of them
 *     `beat`: { every, lead } (audio.beat): the music's pulse on the bus from the level's own clock, as the page says it
 *     from its music's (beats/beat-clock.js); absent, no beat
 *     `at`: { <second>: [events] } pushed into the frame that reaches that time (an interact press: { type: 'use-<id>' })
 *     `input`: the pilot's held input every frame (set its fields: { fire: 1, … }), as the page's keys and mouse give it
 *
 * POWERS (game.powers: { target, grants: { <power>: { <rule knob>: number } } }): a power the bus hears picked up
 * (pickup:<power>) merges its knobs into its holder's rule once, as the page's game channel grants it (__grant).
 *
 * SCENES (events.scenes, scenes.js's program) play as the page plays them (channels/scene-channel.js): after the bus and
 * its ops, the runner hears the log since the last frame and steps with the frame's presses (`scene`: { next, held,
 * skip, move, pick }), its beats go to the bus and its camera ops to the cast; while one plays, the pilot's input is
 * held (the world steps on).
 *
 * A MENU UP FREEZES THE WORLD, as the page's does (channels/interact-channel.js __syncMenus: a menu whose var is 1 is
 * open, read after the bus): the world does not step at all while one is up (the page's stepControllable skips it; a
 * zero dt would not do, stepWorld reads it as 1/60), from the step right after the bus that opened it, and the next
 * frame's clock is 0 for the bus's timers and sagas.
 *
 * STATS (events.stats, play.stats: playscape/stats/kernel.js) run as the page runs them (channels/events.js __watchFix):
 * in each pass of the watch loop the stats kernel takes its ops off the bus's queue before the watches are read, and the
 * stats bound to bodies (the hero's hp, its speed) reach the world before the bus's intents do. Absent, nothing of it.
 *
 * Deterministic: a fixed dt (1/30 s), the bus's own content order, the world's seeded rules.
 */
import { composeLive } from '../worlds/controllable/compose.js';
import { buildBus } from '../worlds/event-bus.js';
import { beatsDue } from '../beats/beat-clock.js';
import { buildSceneRunner } from '../playscape/ui/scene-runner.js';
import { stepStats, applyStatBodies } from '../playscape/stats/kernel.js';

let E = null;
const B = buildBus();

/** A roll's picks for a seed (worlds/controllable/roll.js rollOf), for a reader that needs them before a world is made. */
export function rollOf(roll, seed = 1) { E ??= composeLive(); return E.rollOf(roll, seed); }

// the world's own options the page hands its runtime beside the entities (channels/controllable createWorld): the lock,
// the minds' tuning, a match, the seats, the tempo, the knock, the style meter, a metroidvania's held gates. (rupa's ground and the vayo air need more than the world:
// not carried.)
export const WORLD_OPTIONS = Object.freeze(['pilot', 'spectate', 'seats', 'ai', 'breakables', 'match', 'wreckExplodes', 'tutorial', 'aiDifficulty', 'lock', 'runner', 'tempo', 'knock', 'styleMeter', 'heldGates', 'trees', 'explored']);

export function simLevel({ entities = [], events = {}, colliders, camera, roll, world: options = null } = {}, { ground = () => 0, surface = null, beat = null, powers = null, seed = 1 } = {}) {
  E ??= composeLive();
  // the page's camera (payload.camera: { rule, target, … }), stepped last as the page steps it; a key never carries it
  const own = options ? Object.fromEntries(WORLD_OPTIONS.filter((k) => options[k] != null && options[k] !== false).map((k) => [k, options[k]])) : {};
  const world = E.createWorld({ entities, ...(colliders ? { colliders } : {}), ...(camera && typeof camera.rule === 'string' ? { camera } : {}), ...(roll ? { roll } : {}), ...own });
  // a level's ROLL (worlds/controllable/roll.js), as the page applies it at its start: `seed` the session's (1: the reference roll)
  const rolled = roll ? E.applyRoll(world, seed) : null;
  const bus = B.createBusState(events, events.entities);
  // the items the roll left out (the page's __mojUnlay): their zones are no source and their markers are off
  const unlaid = rolled && rolled.unlaid.length ? new Set(rolled.unlaid) : null;
  const sources = unlaid ? (events.sources || []).filter((s) => !(s && s.type === 'zone' && unlaid.has(s.zone))) : events.sources;
  if (unlaid) for (const e of bus.entities) if (unlaid.has(e.id)) e.on = false;
  const hooks = { ground, ...(surface ? { surface } : {}) };
  let zonePrev, castPrev, t = 0;
  const pulse = beat && beat.every > 0 ? { n: 0 } : null;
  const menuVars = (events.menus || []).map((m) => m && (m.var || `ui-menu-${m.id}`)).filter(Boolean);
  let frozen = false, mt = 0;
  const input = {};
  const SR = Array.isArray(events.scenes) && events.scenes.length ? buildSceneRunner() : null;
  const scn = SR ? SR.create(events.scenes) : null;
  let scnSeen = 0, sceneCtl = {};
  const granted = {};
  const grant = (from) => {
    if (!powers || !powers.grants) return;
    for (let i = from; i < bus.log.length; i++) {
      const ev = bus.log[i], id = ev && typeof ev.type === 'string' && ev.type.startsWith('pickup:') ? ev.type.slice(7) : null;
      const g = id != null ? powers.grants[id] : null, e = world.byId[powers.target === '$pilot' ? world.pilotId : powers.target];
      if (!g || !e || granted[id]) continue;
      granted[id] = true;
      const apply = rule => { if (rule) Object.assign(rule, g, powers.target === '$pilot' && g.airJumps !== undefined ? { airJumps: Math.max(rule.airJumps || 0, g.airJumps) } : {}); };
      apply(e.rule);
      if (e.pilotRule !== e.rule) apply(e.pilotRule);
    }
  };
  const process = (list) => { const n0 = bus.log.length; B.processEvents(bus, list); grant(n0); };
  const stats = events.stats && typeof events.stats === 'object' ? events.stats : null;
  // (the page's watch loop: with stats, each pass the kernel's ops first, then the watches, to a fixed point)
  const pump = stats ? (list) => {
    if (list.length) process(list);
    for (let k = 0; k < 8; k++) {
      const st = stepStats(stats, bus);
      if (st.length) process(st);
      const w = B.watchEvents(bus);
      if (!w.length && !st.length) break;
      if (w.length) process(w);
    }
  } : (list) => {
    if (list.length) process(list);
    let w = B.watchEvents(bus);
    for (let k = 0; w.length && k < 8; k++) { process(w); w = B.watchEvents(bus); }
  };
  pump(events.initial || []);
  const frame = (dt, extra = []) => {
    // the beat reads the music, which plays on under a menu: its own clock, never frozen
    const incoming = [...extra, ...(pulse ? beatsDue(pulse, mt + (beat.lead || 0), beat.every) : [])];
    mt += dt;
    const z = B.deriveZoneEvents(world.entities, zonePrev, sources); zonePrev = z.prev; incoming.push(...z.events);
    const c = E.castFacts(world, castPrev); castPrev = c.prev; incoming.push(...c.events);
    pump(incoming);
    const live = frozen ? 0 : dt;
    pump(B.tickTimers(bus, live));
    pump(B.stepTime(bus, live));
    if (stats) applyStatBodies(bus, world);
    B.syncToCtrl(bus, world.entities, (ops) => E.castOps(world, ops));
    let held = false;
    if (scn) {
      SR.hear(scn, bus.log.slice(scnSeen).map((x) => x && x.type).filter((t) => typeof t === 'string'));
      scnSeen = bus.log.length;
      const o = SR.step(scn, dt, { ...sceneCtl, vars: bus.vars });
      sceneCtl = {};
      if (o.fire.length) { pump(o.fire.map((type) => ({ type }))); B.syncToCtrl(bus, world.entities, (ops) => E.castOps(world, ops)); }
      if (o.ops.length) E.castOps(world, o.ops);
      held = SR.view(scn).on;
    }
    // the page reads its menus after the bus (__syncMenus) and steps no world while one is up
    frozen = menuVars.some((v) => bus.vars[v] === 1);
    if (!frozen) E.stepWorld(world, held ? {} : input, live, hooks);
    t += live;
  };
  const run = (seconds, at = {}) => {
    const due = Object.keys(at).map(Number).sort((a, b) => a - b);
    for (let n = Math.round(seconds * 30); n > 0; n--) {
      const now = [];
      while (due.length && due[0] <= t + 1e-9) now.push(...at[due.shift()]);
      frame(1 / 30, now);
    }
  };
  return { world, bus, input, frame, run, get time() { return t; }, scene: (ctl) => { sceneCtl = ctl || {}; }, get sceneView() { return scn ? SR.view(scn) : null; } };
}

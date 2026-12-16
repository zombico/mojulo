/**
 * game mechanics — reusable level verbs that lower into world + contract at once.
 * A mechanic is a pure function of (params, ctx) → fragments:
 *   world    — an events-manifest fragment (idiom-shaped: sources/reactions/watches/timers/
 *              entities/hud/vars), reusing the zone fact source (deriveZoneEvents) and the
 *              existing bus verbs. This is the world side a level used to hand-author.
 *   produces/on/consumes — the `game:` level-contract fragment (the wiring that used to be
 *              written by hand, synthesized here).
 *   audit    — a G4 completability recipe hint (walkto / idle / waypoints), so a mechanic that
 *              knows its win condition can be auto-verified (M3 consumes this).
 *
 * `composeMechanics(list, ctx)` merges the fragments, enforces the two rules — at least one
 * SUCCESS-capable terminal, and every required store slice present — and lowers the cross-cutting
 * `fall` policy (catch-zone → clamped penalty + respawn). It throws a teaching error listing every
 * fault, like the other game validators. Closed vocabulary: a mechanic lowers to existing primitives
 * or it doesn't ship (no runtime mechanic code, ever).
 */
import { heldVar, itemKey } from '../playscape/ui/items.js';
import { lowerEscapeRoom } from './escape-room.js';
import { lowerTrade, lowerCargo, lowerBounty, lowerDeliver, lowerOffer, lowerCall, lowerTask, lowerJoin, lowerAct, lowerShift } from './errand-mechanics.js';
import { lowerWanted } from './law-mechanics.js';
import { lowerVitals } from './vitals-mechanics.js';
import { lowerRespray, lowerGunshop, lowerForger } from './shop-mechanics.js';
import { lowerRequest } from './request-mechanics.js';
import { lowerMovers } from './movers-mechanics.js';
import { lowerMission } from './mission-mechanics.js';
import { lowerWaveGauntlet } from './wave-gauntlet.js';
import { lowerObjectives } from './objectives.js';
import { lowerGrade } from './grade.js';
import { lowerWake } from './wake.js';
import { lowerSortie } from './sortie.js';
import { lowerWork, SEAT_CORNERS } from './work-mechanics.js';
import { SEATS as SEATS_KERNEL } from '../controls/seats-kernel.js';

const { SEAT_COLORS, SEAT_LABELS } = SEATS_KERNEL;

const ARRAY_CHANNELS = ['entities', 'timers', 'reactions', 'watches', 'inputs', 'hud', 'sources', 'sequences', 'initial'];

// resolve the concrete slice NAME a mechanic acts on: params.<key> names it, else the first slice
// of the required kind. Returns { name } or { error }.
function resolveSlice(storeSchema, kind, named, where) {
  // No store schema (a level lowered standalone, before it's assembled into a game): trust the
  // named slice; store PRESENCE is validated later at create_game (validateLevelContract). A
  // mechanic that touches the store must then NAME its slice, since there's nothing to infer from.
  if (!storeSchema) {
    if (named) return { name: named };
    return { error: `${where}: name the ${kind} slice (e.g. into:'<sliceName>') — no store to infer it from at level-resolve time` };
  }
  const slices = storeSchema.slices || [];
  if (named) {
    const s = slices.find((x) => x.name === named);
    if (!s) return { error: `${where}: slice '${named}' is not in the store` };
    if (s.kind !== kind) return { error: `${where}: slice '${named}' is a ${s.kind}, not a ${kind}` };
    return { name: named };
  }
  const first = slices.find((x) => x.kind === kind);
  if (!first) return { error: `${where}: needs a ${kind} slice in the store (declare one, or name it)` };
  return { name: first.name };
}

// comparator keys a watch `when` predicate understands (event-bus.js cmp) — win-when validates
// its predicate against these so a typo'd comparator fails at compose, not silently at play.
const CMP_KEYS = ['gte', 'gt', 'lte', 'lt', 'eq', 'ne'];

// ── the mechanic registry ───────────────────────────────────────────────────────────────────────
// role: terminal | emitter | gate ; ends (terminals only): which results it can end in.
// requires: store slice KINDS. lower(params, ctx) → { world, produces?, on?, consumes?, audit? }.
// ctx = { i (index, for namespacing), player, spawn, storeSchema, seats? (a level with seats: the bodies seats 2 … take;
// a mechanic a seat works lowers a hand a seat, the work shift's), seatLives? (true: the seats count lives, so a seat's
// hp spent is a seat down, rules-basic.js seat-falls, never the level lost), seatContest? ('versus' | 'free-for-all' |
// 'teams': the seats against each other, soul.contest; absent, co-op) }.
// A MATCH'S SIDES name the player as 'player' (the quick door's word, gameworld/quick.js deathmatchSides) where its pilot
// is a designed hero ('hero'): the word is the level's player, unless a rival is so named
const sidesOf = (T, P, rivals = []) => (P !== 'player' && !rivals.includes('player') && T && typeof T === 'object' && !Array.isArray(T)
  ? Object.fromEntries(Object.entries(T).map(([k, L]) => [k, Array.isArray(L) ? L.map((c) => (c === 'player' ? P : c)) : L]))
  : T);

// THE BODIES A SHARED ZONE ANSWERS TO (a level with seats): seat 1's and every seat's (a list, the bus's zone `watch`),
// so any of them takes a pickup or the way out; without seats seat 1's alone, as it was
const takers = (ctx) => (Array.isArray(ctx.seats) && ctx.seats.length ? [ctx.player, ...ctx.seats.slice(0, 3)] : ctx.player);
const seated = (ctx) => Array.isArray(ctx.seats) && ctx.seats.length > 0;
// a seat's corner of the screen (work-mechanics.js SEAT_CORNERS); on a split screen (ctx.seatSplit) seat 4's is the top left,
// its own view's (controllable/index.js __splitViews lays the views as the corners)
const seatCorner = (ctx, n) => (ctx && ctx.seatSplit && n === 4 ? 'top-left' : SEAT_CORNERS[n]);
// (a pickup is taken once: its reactions only while its zone is on, the zone shut last; two seats in it on one frame, or
// one walking back over it, take nothing more)
const whileOn = (zone) => ({ if: { entity: zone, field: 'on', eq: true } });

// FAIL-ON-DEATH WITH SEATS (a level with seats keeping the level's hp, docs/local-multiplayer-principles.md principle 4):
// every seat its own hp, seat 1's the level's `hp` as it was, seat n's `hp:<n>`, each taken by the hits on its own body
// (where hits are counted) and by the hazards it walks into (hazard-damage's)
// and shown in its own corner in its colour. A seat's spent is a seat down: its hp whole again and its body felled (the
// cast's `kill`), which the world takes as a fall (rules-basic.js seat-falls: a life where lives are counted, up beside
// the others, or out). Seat 1's spent is the level lost, as before, unless the seats count lives (ctx.seatLives): then it
// is a seat down like the others, and the level is lost when no seat is left.
function seatedDeath(p, ctx, hits) {
  const start = Number.isFinite(p.startHp) ? p.startHp : 100;
  const hit = (ent, v) => (hits ? [{ on: `hit:${ent}`, do: 'inc', var: v, by: -hits, min: 0 }] : []);
  const row = (v, n) => (p.bar === true ? { var: v, label: n === 1 ? 'Health' : SEAT_LABELS[n - 1], as: 'bar', max: start, color: n === 1 ? 'harm' : SEAT_COLORS[n - 1] } : { var: v, label: n === 1 ? 'HP' : `${SEAT_LABELS[n - 1]} HP`, ...(n === 1 ? {} : { color: SEAT_COLORS[n - 1] }) });
  const seats = [...(ctx.seatLives ? [{ n: 1, v: 'hp', ent: ctx.player }] : []), ...ctx.seats.slice(0, 3).map((ent, k) => ({ n: k + 2, v: `hp:${k + 2}`, ent }))];
  const vars = { hp: start }, watches = [], reactions = hit(ctx.player, 'hp'), hud = [row('hp', 1)];
  if (!ctx.seatLives) watches.push({ type: 'dead', when: { var: 'hp', lte: 0 } });
  for (const S of seats) {
    const down = `seat-down:${S.n}`;
    if (S.n > 1) {
      vars[S.v] = start;
      reactions.push(...hit(S.ent, S.v));
      hud.push({ ...row(S.v, S.n), slot: seatCorner(ctx, S.n) });
    }
    watches.push({ type: down, when: { var: S.v, lte: 0 } });
    reactions.push({ on: down, do: 'set', var: S.v, to: start }, { on: down, do: 'ctrl', op: 'kill', who: S.ent });
  }
  return { world: { vars, watches, reactions, hud }, on: { dead: { end: 'fail' } } };
}

const MECHANICS = {
  // reach a goal zone → success. The walkability audit IS its completability check.
  'reach-exit': {
    role: 'terminal', ends: ['success'], requires: [],
    lower(p, ctx) {
      const zone = `exit_${ctx.i}`;
      const at = p.at || [0, 0, 0];
      const shape = Array.isArray(p.half) ? { half: p.half } : { radius: p.radius != null ? p.radius : 2 };
      // `needs`: a story flag the way waits on (the flag's var, set where it is set or carried in: playscape/ui/scenes.js);
      // shut, walking into it does nothing
      // `holds`: { who?, count } the way held until that many of `who` (a glob, the foes' by default) are down, counted as
      // defeat-all counts them: a page's ways out held while its fights stand (map-sketch.js concept `hold`); it holds in
      // place of `needs` where a way has both
      const held = p.holds && Number.isFinite(p.holds.count) && p.holds.count > 0 ? { v: `__held_${ctx.i}`, who: typeof p.holds.who === 'string' && p.holds.who ? p.holds.who : 'foe-*', count: p.holds.count } : null;
      const gate = held ? { if: { var: held.v, gte: held.count } } : typeof p.needs === 'string' && p.needs ? { if: { var: `flag-${p.needs}`, eq: 1 } } : {};
      // `by`: an event that takes the way, never walked into (a save point's yes: levels.js stageWays `savePoint`)
      if (typeof p.by === 'string' && p.by) {
        const type = p.exit ? `goal:reached:${p.exit}` : 'goal:reached';
        return { world: { reactions: [{ on: p.by, do: 'emit', type }] }, on: { [type]: p.exit ? { end: 'success', exit: p.exit } : { end: 'success' } } };
      }
      return {
        world: {
          ...(held ? { vars: { [held.v]: 0 } } : {}),
          sources: [{ type: 'zone', zone, at, ...shape, planar: p.planar !== false, watch: takers(ctx) }],
          reactions: [...(held ? [{ on: 'down', match: { entity: held.who }, do: 'inc', var: held.v, by: 1 }] : []), { on: 'enter', match: { zone }, do: 'emit', type: p.exit ? `goal:reached:${p.exit}` : 'goal:reached', ...gate }],
        },
        // `exit`: one of a level's several ways out, named on the envelope (a map game travels by it)
        on: p.exit ? { [`goal:reached:${p.exit}`]: { end: 'success', exit: p.exit } } : { 'goal:reached': { end: 'success' } },
        // `via`: the waypoints the audit walks first (a building level's stairs); absent, the straight walk
        audit: { kind: 'walkto', target: at, ...(Array.isArray(p.via) && p.via.length ? { via: p.via } : {}) },
      };
    },
  },

  // a DOOR to another level (scene change): walking into its zone leaves this level by it, the game shell loading
  // the level its link names, entered at the door that link pairs with. Not an end: the session carries on there.
  // `spawn`/`heading`: where a walker entering BY this door stands and faces (inside, away from the door).
  door: {
    role: 'emitter', requires: [],
    lower(p, ctx) {
      const id = String(p.id ?? `door${ctx.i}`), zone = `door_${id}`, at = p.at || [0, 0, 0], type = `door:${id}`;
      const shape = Array.isArray(p.half) ? { half: p.half } : { radius: p.radius != null ? p.radius : 1.2 };
      return {
        world: {
          sources: [{ type: 'zone', zone, at, ...shape, planar: p.planar !== false, watch: ctx.player }],
          reactions: [{ on: 'enter', match: { zone }, do: 'emit', type }],
        },
        on: { [type]: { door: id } },
        doors: [{ id, at, spawn: Array.isArray(p.spawn) ? p.spawn : at, heading: Number.isFinite(p.heading) ? p.heading : 0 }],
      };
    },
  },

  // a LOCK across the way (a walled core's gated door, met in play): a seal in a doorway that walking into opens for good
  // where the bag holds its key (kept), else says what opens it and puts the walker back where it came from. Not an end:
  // the way on is only barred. { id, key: '<bag item>', name?: its key's name, at, radius?, planar?, back }
  //   lock:open:<id>   it opens (its seal off, `lock-<id>` set)
  //   lock:shut:<id>   tried without its key (the walker put back)
  lock: {
    role: 'emitter', requires: [],
    lower(p, ctx) {
      const isVec = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
      if (typeof p.id !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/.test(p.id)) throw new Error(`lock[${ctx.i}]: id is a lower-case word`);
      if (typeof p.key !== 'string' || !p.key) throw new Error(`lock[${ctx.i}]: key is the bag item that opens it`);
      if (!isVec(p.at) || !isVec(p.back)) throw new Error(`lock[${ctx.i}]: at is where it stands and back where a walker without its key is put, each [x, y, z]`);
      const id = p.id, zone = `lock_${id}`, seal = `lock-${id}`, flag = `lock-${id}`, held = `held:bag:${p.key}`, name = p.name || p.key;
      const tryT = `lock:try:${id}`, openT = `lock:open:${id}`, shutT = `lock:shut:${id}`;
      return {
        world: {
          vars: { [flag]: 0 },
          sources: [{ type: 'zone', zone, at: p.at.slice(), radius: Number.isFinite(p.radius) ? p.radius : 1.4, planar: p.planar !== false, watch: ctx.player }],
          entities: [{ id: seal, type: 'seal', on: true, position: p.at.slice(), radius: 0.9, color: '#7a1f1a' }],
          reactions: [
            // (its key held: the flag set at once, so the shut below sees it open; an unheld key is no var at all)
            { on: 'enter', match: { zone }, if: { var: flag, eq: 0 }, do: 'emit', type: tryT },
            { on: tryT, if: { var: held, gte: 1 }, do: 'set', var: flag, to: 1 },
            { on: tryT, if: { var: held, gte: 1 }, do: 'emit', type: openT },
            { on: tryT, if: { var: flag, eq: 0 }, do: 'emit', type: shutT },
            { on: openT, do: 'toggle', target: seal, to: false },
            { on: shutT, do: 'move', target: ctx.player, to: p.back.slice() },
          ],
          hud: [
            { on: shutT, text: `Locked: the ${name} opens it`, as: 'toast', ttl: 1.6 },
            { on: openT, text: `The ${name} opens the way`, as: 'toast', ttl: 1.6 },
          ],
        },
        emits: [openT, shutT],
      };
    },
  },

  // a WARP within the level: walking into its zone moves the walker to `to` (its position, as its spawn is given: a fall
  // caught moves it the same way), and says `then` (an event a scene starts on: the arrival shown). Not an end: a
  // subway's tunnel left at one station and its next station's platform arrived on.
  warp: {
    role: 'emitter', requires: [],
    lower(p, ctx) {
      const at = p.at ?? [0, 0, 0], to = p.to ?? at;
      if (!Array.isArray(at) || at.length !== 3 || !Array.isArray(to) || to.length !== 3) throw new Error(`warp[${ctx.i}]: at and to are [x, y, z] (its zone; where it sends the walker)`);
      const zone = `warp_${ctx.i}`, shape = Array.isArray(p.half) ? { half: p.half } : { radius: p.radius != null ? p.radius : 1.2 };
      return {
        world: {
          sources: [{ type: 'zone', zone, at, ...shape, planar: p.planar !== false, watch: ctx.player }],
          reactions: [
            { on: 'enter', match: { zone }, do: 'move', target: ctx.player, to },
            ...(typeof p.then === 'string' ? [{ on: 'enter', match: { zone }, do: 'emit', type: p.then }] : []),
          ],
        },
      };
    },
  },

  // survive a countdown → success (modeled on the countdownClock idiom, self-gated).
  survive: {
    role: 'terminal', ends: ['success'], requires: [],
    lower(p, ctx) {
      const secs = Number.isFinite(p.seconds) ? p.seconds : 30;
      const v = `__surv_${ctx.i}`, tick = `__surv_tick_${ctx.i}`, gate = `__surv_over_${ctx.i}`;
      return {
        world: {
          vars: { [v]: secs, [gate]: 0 },
          timers: [{ every: 1, emit: { type: tick }, while: { var: gate, eq: 0 } }],
          reactions: [
            { on: tick, do: 'inc', var: v, by: -1 },
            { on: 'time:up', do: 'set', var: gate, to: 1 },   // freeze the clock once survived
          ],
          watches: [{ type: 'time:up', when: { var: v, lte: 0 } }],
          hud: [{ var: v, label: 'Time' }],
        },
        on: { 'time:up': { end: 'success' } },
        audit: { kind: 'idle', seconds: secs },
      };
    },
  },

  // touch a pickup → grant it into inventory (emitter). Groups the contract on-map by item so the
  // static game emit carries the right item (no event templating needed).
  collect: {
    role: 'emitter', requires: ['inventory'],
    lower(p, ctx) {
      const inv = ctx.resolve('inventory', p.into, `collect[${ctx.i}]`);
      const pickups = Array.isArray(p.pickups) ? p.pickups : [];
      if (!pickups.length) throw new Error(`collect[${ctx.i}]: needs pickups: [{ item, at, radius? }]`);
      // each pickup counts into the bag on the bus too (playscape/ui/items.js: held:bag:<item>), on the HUD by name
      const world = { vars: {}, sources: [], reactions: [], entities: [], hud: [] };
      const items = new Set();
      pickups.forEach((pk, j) => {
        const zone = `pk_${ctx.i}_${j}`;
        const item = pk.item || 'item';
        items.add(item);
        world.entities.push({ id: zone, on: true, position: pk.at || [0, 0, 0] });
        // planar unless the pickup says otherwise (one raised on a ledge is reached by climbing to it, not by walking under it)
        world.sources.push({ type: 'zone', zone, at: pk.at || [0, 0, 0], radius: pk.radius != null ? pk.radius : 1.4, planar: pk.planar !== false, watch: takers(ctx) });
        // (taken once, by any seat into the one bag: its reactions while its zone is on, the zone shut last; walked back
        // over, nothing more, 11-28)
        world.reactions.push({ on: 'enter', match: { zone }, ...whileOn(zone), do: 'emit', type: 'pickup:' + item });
        world.reactions.push({ on: 'enter', match: { zone }, ...whileOn(zone), do: 'inc', var: heldVar('bag', item), by: 1 });
        world.reactions.push({ on: 'enter', match: { zone }, do: 'toggle', target: zone, to: false });
      });
      for (const item of items) { world.vars[heldVar('bag', item)] = 0; world.hud.push({ var: heldVar('bag', item), label: itemKey(item).replace(/-/g, ' ') }); }
      const on = {};
      for (const item of items) on['pickup:' + item] = { emit: { type: 'grant', slice: inv, item, count: 1 } };
      return { world, produces: [{ type: 'grant', slice: inv, max: pickups.length }], on };
    },
  },

  // walk into a hazard → lose in-level hp (emitter). In-level only in M0 (feeds fail-on-death /
  // the HUD); persisting final hp to the store is a later stat-carry concern.
  'hazard-damage': {
    role: 'emitter', requires: ['character'],
    lower(p, ctx) {
      const hazards = Array.isArray(p.hazards) ? p.hazards : [];
      if (!hazards.length) throw new Error(`hazard-damage[${ctx.i}]: needs hazards: [{ at, radius?, damage? }]`);
      // `of: 'body'`: the player's body's own hp takes it (the stats' hp, its bar), no level hp beside it
      const body = ofBody(p, ctx, 'hazard-damage');
      const world = { sources: [], reactions: [], ...(body ? {} : { vars: { hp: Number.isFinite(p.startHp) ? p.startHp : 100 }, hud: [{ var: 'hp', label: 'HP' }] }) };
      // (seats keeping the level's hp: each seat's own, `hp:<n>`, as fail-on-death declares it)
      if (!body && seated(ctx)) ctx.seats.slice(0, 3).forEach((_, k) => { world.vars[`hp:${k + 2}`] = world.vars.hp; });
      hazards.forEach((hz, j) => {
        const zone = `hz_${ctx.i}_${j}`, by = Number.isFinite(hz.damage) ? hz.damage : 20;
        // (planar, as a hazard on a floor is; `planar: false` meets it at its height: a pillar or a rock in a flight's way)
        world.sources.push({ type: 'zone', zone, at: hz.at || [0, 0, 0], ...(Array.isArray(hz.half) ? { half: hz.half } : { radius: hz.radius != null ? hz.radius : 1.5 }), planar: hz.planar !== false, watch: takers(ctx) });
        if (seated(ctx)) {
          // (seats: whoever walks in is hurt, its body or its own hp: seat 1's the level's `hp`, seat n's `hp:<n>`)
          takers(ctx).forEach((ent, k) => world.reactions.push(body ? { on: 'enter', match: { zone, entity: ent }, do: 'ctrl', op: 'hurt', who: ent, by } : { on: 'enter', match: { zone, entity: ent }, do: 'inc', var: k ? `hp:${k + 1}` : 'hp', by: -by, min: 0 }));
          return;
        }
        world.reactions.push(body ? { on: 'enter', match: { zone }, do: 'ctrl', op: 'hurt', who: ctx.player, by } : { on: 'enter', match: { zone }, do: 'inc', var: 'hp', by: -by, min: 0 });
      });
      return { world };
    },
  },

  // hp ≤ 0 → fail (a lethality opt-in terminal, split from hazard-damage). Owns the hp var init so a
  // level can be lethal with or without hazards; the shared `hp` default dedupes with hazard-damage.
  // A CRASH brought back (a flight that is not a race: skyscape/dogfight.js): each `crash` (the page's: a rock flown
  // into, a touchdown off every pad) answered by `respawn:0` carrying the start's `spot`, `heading` and `aloft` (the
  // page carries it out, as for laps' respawns), and with `hurt` that much off the player's hp (fail-on-death's).
  respawn: {
    role: 'emitter', requires: [],
    lower(p, ctx) {
      // a point ([x, y, z]) or { spot, heading?, aloft? }; absent, the level's spawn
      const R = Array.isArray(p.at) ? { spot: p.at } : p.at ?? (Array.isArray(ctx.spawn) ? { spot: ctx.spawn } : null);
      if (!R || !Array.isArray(R.spot) || R.spot.length !== 3) throw new Error(`respawn[${ctx.i}]: at is { spot: [x, y, z], heading?, aloft? }: where a crash comes back`);
      const hurt = Number.isFinite(p.hurt) && p.hurt > 0 ? p.hurt : 0;
      return {
        world: {
          reactions: [
            { on: 'crash', do: 'emit', type: 'respawn:0', spot: R.spot, heading: R.heading ?? 0, aloft: R.aloft ? 1 : 0 },
            ...(hurt ? [{ on: 'crash', do: 'inc', var: 'hp', by: -hurt, min: 0 }] : []),
            // nothing to land on in a fight: a touchdown after flying (the page's) is a crash too, unless declined
            ...(p.touchdown === 'land' ? [] : [{ on: 'touchdown', do: 'emit', type: 'crash', why: 'ground' }]),
          ],
          hud: [{ on: 'crash', text: 'crashed', as: 'toast', ttl: 1.6 }],
        },
      };
    },
  },

  // CRASH (a flight that is not a race: a lesson, a sortie, a stage): what a crash is and what it costs. A touchdown
  // harder than the gear takes (the page's `touchdown`, `hard: 1`), or a soft one outside every `pads` box (the runways
  // and pads a craft may set down on; none: any touchdown after flying), is a `crash`; the page says one itself for a
  // surface in space. `then: 'fail'` (a lesson: the attempt is over) ends the level; `'respawn'` brings the craft back at
  // `at` ({ spot, heading?, aloft? }: the respawn mechanic's point), `hurt` hp the less.
  crash: {
    role: 'terminal', ends: ['fail'], requires: [],
    lower(p, ctx) {
      const then = p.then ?? 'fail';
      if (then !== 'fail' && then !== 'respawn') throw new Error(`crash[${ctx.i}]: then is 'fail' (the attempt is over) or 'respawn' (it comes back at at)`);
      const pads = p.pads === undefined ? [] : p.pads;
      if (!Array.isArray(pads) || !pads.every((q) => q && Array.isArray(q.at) && q.at.length === 3 && Array.isArray(q.half) && q.half.length === 3)) throw new Error(`crash[${ctx.i}]: pads is [{ at: [x, y, z], half: [hx, hy, hz] }]: the boxes a craft may set down in`);
      const R = Array.isArray(p.at) ? { spot: p.at } : p.at ?? (Array.isArray(ctx.spawn) ? { spot: ctx.spawn } : null);
      if (then === 'respawn' && !(R && Array.isArray(R.spot) && R.spot.length === 3)) throw new Error(`crash[${ctx.i}]: at is { spot: [x, y, z], heading?, aloft? }: where a crash comes back`);
      const hurt = Number.isFinite(p.hurt) && p.hurt > 0 ? p.hurt : 0, i = ctx.i;
      const world = { vars: {}, sources: [], reactions: [{ on: 'touchdown', match: { hard: 1 }, do: 'emit', type: 'crash', why: 'hard' }], hud: [{ on: 'crash', text: 'crashed', as: 'toast', ttl: 1.6 }] };
      if (pads.length) {
        // off every pad: the count of the pads' boxes it is not in equals their number (as the laps mechanic's landing)
        const offs = `__crash_off_${i}`;
        world.vars[offs] = pads.length;
        pads.forEach((q, k) => {
          const zone = `crash_pad_${i}_${k}`;
          world.sources.push({ type: 'zone', zone, at: q.at.slice(), half: q.half.slice(), planar: false, watch: ctx.player });
          world.reactions.push({ on: 'enter', match: { zone }, do: 'inc', var: offs, by: -1 }, { on: 'exit', match: { zone }, do: 'inc', var: offs, by: 1 });
        });
        world.reactions.push({ on: 'touchdown', match: { hard: 0 }, if: { var: offs, eq: pads.length }, do: 'emit', type: 'crash', why: 'off' });
      } else world.reactions.push({ on: 'touchdown', match: { hard: 0 }, do: 'emit', type: 'crash', why: 'ground' });
      if (then === 'respawn') {
        world.reactions.push({ on: 'crash', do: 'emit', type: 'respawn:0', spot: R.spot, heading: R.heading ?? 0, aloft: R.aloft ? 1 : 0 });
        if (hurt) world.reactions.push({ on: 'crash', do: 'inc', var: 'hp', by: -hurt, min: 0 });
        return { world };
      }
      return { world, on: { crash: { end: 'fail' } } };
    },
  },

  'fail-on-death': {
    role: 'terminal', ends: ['fail'], requires: ['character'],
    lower(p, ctx) {
      // (`bar: true`: the hp read as a bar of its start, labelled Health, where a number chip reads as a debug readout)
      // `hits`: what each hit the player takes (the cast's hit:<player>: a round, a blade, a splash) costs it, on the HUD
      const hits = Number.isFinite(p.hits) && p.hits > 0 ? p.hits : null;
      if (p.hits !== undefined && !hits) throw new Error(`fail-on-death[${ctx.i}]: hits is the hp a hit on the player takes, above 0`);
      // `of: 'body'`: the level is lost when the player's body is down (its own hp, the stats' hp and its bar, taken by
      // whatever hurts it: a blow, a beam, a foe's touch, a hazard); no level hp, no readout of its own
      if (ofBody(p, ctx, 'fail-on-death')) {
        if (p.startHp !== undefined || p.hits !== undefined) throw new Error(`fail-on-death[${ctx.i}]: of: 'body' takes no startHp or hits: the body's hp is its own, and each hit takes what its source deals`);
        // (seats counting lives: seat 1's body down is a seat down like the others', the level lost when no seat is left)
        if (ctx.seatLives) return { world: {}, on: { dead: { end: 'fail' } } };
        return { world: { reactions: [{ on: 'down', match: { entity: ctx.player }, do: 'emit', type: 'dead' }] }, on: { dead: { end: 'fail' } } };
      }
      if (seated(ctx)) return seatedDeath(p, ctx, hits);
      return {
        world: {
          vars: { hp: Number.isFinite(p.startHp) ? p.startHp : 100 },
          watches: [{ type: 'dead', when: { var: 'hp', lte: 0 } }],
          ...(hits ? { reactions: [{ on: `hit:${ctx.player}`, do: 'inc', var: 'hp', by: -hits, min: 0 }], hud: [p.bar === true ? { var: 'hp', label: 'Health', as: 'bar', max: Number.isFinite(p.startHp) ? p.startHp : 100, color: 'harm' } : { var: 'hp', label: 'HP' }] } : {}),
        },
        on: { dead: { end: 'fail' } },
      };
    },
  },

  // LIVES (a platformer's, not hp): the player starts with `start` lives (3); each hit it takes (the cast's
  // hit:<player>, a foe's touch) costs one, and so does each fall into one of `falls` (the catch zones a course lays,
  // which also put it back on the floor it left); a `oneup` (coins' every so many) gives one back, `max` at most (9).
  // None left: fail. On the HUD as Lives. Requires no store slice.
  // ENERGY (opt-in, `energy: { max, hit, down? }`; absent, a hit costs a life as above): the action platformer's, a hit
  // takes `hit` of the `energy` (`max`, 28, its ticks) and spent it costs a life, the energy full again. A fall costs a
  // life and fills the energy. `down` [x, y, z]: where the body is dropped as it is spent, to fall out as a fall does
  // (a side map's: under its frame, side-map/play.js SIDE_DOWN), the fall taking the life. On the HUD as Energy.
  // CONTINUES (opt-in, `continues: true`; absent, none left fails at once): none left waits on the player, as a GAME OVER
  // with a continue (a HUD that draws one: the side map's, side-map/hud.js): `continue` on the bus gives the lives back
  // (and the energy), `giveup` fails the level.
  lives: {
    role: 'terminal', ends: ['fail'], requires: [],
    lower(p, ctx) {
      const start = Number.isInteger(p.start) && p.start > 0 ? p.start : 3, max = Number.isInteger(p.max) && p.max >= start ? p.max : 9;
      if (p.falls !== undefined && !(Array.isArray(p.falls) && p.falls.every((z) => typeof z === 'string' && z))) throw new Error(`lives[${ctx.i}]: falls are the catch zones' names a fall into costs a life`);
      const falls = p.falls ?? [], E = p.energy;
      if (p.continues !== undefined && typeof p.continues !== 'boolean') throw new Error(`lives[${ctx.i}]: continues is true or false: whether none left waits on a continue`);
      // (none left: the level failed, or a continue waited on)
      const out = (top) => (p.continues ? {
        reactions: [{ on: 'continue', do: 'set', var: 'lives', to: start }, ...(top ? [{ on: 'continue', do: 'set', var: 'energy', to: top }] : [])],
        on: { giveup: { end: 'fail' } },
      } : { reactions: [], on: { dead: { end: 'fail' } } });
      if (E !== undefined && !(E && typeof E === 'object' && Number.isInteger(E.max ?? 28) && (E.max ?? 28) > 0 && Number.isInteger(E.hit ?? 4) && (E.hit ?? 4) > 0 && (E.down === undefined || (Array.isArray(E.down) && E.down.length === 3 && E.down.every(Number.isFinite))))) throw new Error(`lives[${ctx.i}]: energy is { max (28), hit (4), down? [x, y, z] }: the ticks a body has, what a hit takes, where it goes spent`);
      if (E) {
        const top = E.max ?? 28, hit = E.hit ?? 4, O = out(top);
        return {
          world: {
            vars: { lives: start, energy: top },
            reactions: [
              { on: `hit:${ctx.player}`, do: 'inc', var: 'energy', by: -hit, min: 0 },
              // (spent: dropped to fall out, the fall taking the life; else the life taken here)
              ...(E.down ? [{ on: 'drained', do: 'move', target: ctx.player, to: E.down.slice() }]
                : [{ on: 'drained', do: 'inc', var: 'lives', by: -1, min: 0 }, { on: 'drained', do: 'set', var: 'energy', to: top }]),
              ...falls.flatMap((zone) => [{ on: 'enter', match: { zone }, do: 'inc', var: 'lives', by: -1, min: 0 }, { on: 'enter', match: { zone }, do: 'set', var: 'energy', to: top }]),
              { on: 'oneup', do: 'inc', var: 'lives', by: 1, max },
              ...O.reactions,
            ],
            watches: [{ type: 'drained', when: { var: 'energy', lte: 0 } }, { type: 'dead', when: { var: 'lives', lte: 0 } }],
            hud: [{ var: 'energy', label: 'Energy', as: 'bar', max: top, color: 'harm' }, { var: 'lives', label: 'Lives', as: 'counter' }],
          },
          on: O.on,
        };
      }
      const O = out(0);
      return {
        world: {
          vars: { lives: start },
          reactions: [
            { on: `hit:${ctx.player}`, do: 'inc', var: 'lives', by: -1, min: 0 },
            ...falls.map((zone) => ({ on: 'enter', match: { zone }, do: 'inc', var: 'lives', by: -1, min: 0 })),
            { on: 'oneup', do: 'inc', var: 'lives', by: 1, max },
            ...O.reactions,
          ],
          watches: [{ type: 'dead', when: { var: 'lives', lte: 0 } }],
          hud: [{ var: 'lives', label: 'Lives', as: 'counter' }],   // (a counter: mana-ui draws its heart, hud-mana.js)
        },
        on: O.on,
      };
    },
  },

  // COINS along the way (a platformer's collectibles, no store): each a pickup that pops when touched (a sphere of
  // `radius`, 0.9: a coin over a gap is taken in the air), counted on the HUD as Coins; every `oneup` coins (30) says
  // `oneup` on the bus (lives gives one back).
  coins: {
    role: 'emitter', requires: [],
    lower(p, ctx) {
      const pickups = Array.isArray(p.pickups) ? p.pickups : [];
      if (!pickups.length) throw new Error(`coins[${ctx.i}]: needs pickups: [{ at }]`);
      const every = Number.isInteger(p.oneup) && p.oneup > 0 ? p.oneup : 30, run = `__coins_run_${ctx.i}`;
      const world = { vars: { coins: 0, [run]: 0 }, sources: [], reactions: [], entities: [], watches: [{ type: 'oneup', when: { var: run, gte: every } }], hud: [{ var: 'coins', label: 'Coins', as: 'counter' }] };
      pickups.forEach((pk, j) => {
        const zone = `cn_${ctx.i}_${j}`, at = pk.at || [0, 0, 0];
        world.entities.push({ id: zone, on: true, position: at });
        world.sources.push({ type: 'zone', zone, at, radius: pk.radius != null ? pk.radius : 0.9, planar: false, watch: takers(ctx) });
        // (taken once, by any seat into the one count: its reactions while its zone is on, the zone shut last; walked back
        // over, nothing more, 11-28) (the coin heard: its chime)
        const g = whileOn(zone);
        world.reactions.push({ on: 'enter', match: { zone }, ...g, do: 'emit', type: 'coin' }, { on: 'enter', match: { zone }, ...g, do: 'inc', var: 'coins', by: 1 }, { on: 'enter', match: { zone }, ...g, do: 'inc', var: run, by: 1 });
        // (seats, 11-28: each coin its taker's too, `coins:<n>`, beside the one count: a score a seat)
        if (seated(ctx)) takers(ctx).forEach((ent, k) => world.reactions.push({ on: 'enter', match: { zone, entity: ent }, ...g, do: 'inc', var: `coins:${k + 1}`, by: 1 }));
        world.reactions.push({ on: 'enter', match: { zone }, do: 'toggle', target: zone, to: false });
      });
      world.reactions.push({ on: 'oneup', do: 'set', var: run, to: 0 });
      if (seated(ctx)) takers(ctx).forEach((_, k) => { world.vars[`coins:${k + 1}`] = 0; world.hud.push({ var: `coins:${k + 1}`, label: `${SEAT_LABELS[k]} coins`, as: 'counter', slot: seatCorner(ctx, k + 1), color: SEAT_COLORS[k] }); });
      return { world, emits: ['coin', 'oneup'] };
    },
  },

  // ── the mechanics vocabulary's V1 words ────────────────────────────────────

  // generic predicate terminal: any numeric truth reaching a threshold → success. Clears the
  // "win condition lives in runtime code" flag class for every level whose victory is a number.
  // A generic predicate cannot synthesize its own completability recipe — the optional `audit`
  // param is HAND-NAMED (walkto / idle); absent it, promotion stays manual (see the card).
  'win-when': {
    role: 'terminal', ends: ['success'], requires: [],
    lower(p, ctx) {
      const w = p.when;
      if (!w || typeof w.var !== 'string' || !CMP_KEYS.some((k) => w[k] !== undefined)) {
        throw new Error(`win-when[${ctx.i}]: needs when: { var:'<name>', ${CMP_KEYS.join('|')}:<n> }`);
      }
      const event = typeof p.event === 'string' && p.event ? p.event : 'win:met';
      const world = { watches: [{ type: event, when: { ...w } }] };
      if (typeof p.hud === 'string' && p.hud) world.hud = [{ var: w.var, label: p.hud, ...(p.progress === true && w.gte > 0 ? { as: 'bar', max: w.gte } : {}) }];
      const out = { world, on: { [event]: { end: 'success' } } };
      if (p.audit) {
        const a = p.audit;
        const ok = (a.kind === 'walkto' && Array.isArray(a.target)) || (a.kind === 'idle' && Number.isFinite(a.seconds));
        if (!ok) throw new Error(`win-when[${ctx.i}]: audit must be { kind:'walkto', target:[x,y,z] } or { kind:'idle', seconds:N }`);
        out.audit = { ...a };
      }
      return out;
    },
  },

  // per-entity health (emitter): namespaced `__hp_<id>` vars, a clamped decrement on `hit:<id>`,
  // and an edge-watch that emits `enemy:down` (carrying the entity id) + toggles the entity off at
  // zero. The declarative PRODUCER that makes win-when / defeat-all honest for combat levels.
  'hp-pool': {
    role: 'emitter', requires: [],
    lower(p, ctx) {
      const ents = Array.isArray(p.entities) ? p.entities : [];
      if (!ents.length) throw new Error(`hp-pool[${ctx.i}]: needs entities: [{ id, hp?, at? }]`);
      const hpDefault = Number.isFinite(p.hp) ? p.hp : 3;
      const perHit = Number.isFinite(p.perHit) ? p.perHit : 1;
      const world = { vars: {}, reactions: [], watches: [], entities: [] };
      for (const ent of ents) {
        if (!ent || typeof ent.id !== 'string' || !ent.id) throw new Error(`hp-pool[${ctx.i}]: every entity needs an id`);
        const v = `__hp_${ent.id}`;
        world.vars[v] = Number.isFinite(ent.hp) ? ent.hp : hpDefault;
        world.reactions.push({ on: `hit:${ent.id}`, do: 'inc', var: v, by: -perHit, min: 0 });
        world.watches.push({ type: 'enemy:down', entity: ent.id, when: { var: v, lte: 0 } });
        world.reactions.push({ on: 'enemy:down', match: { entity: ent.id }, do: 'toggle', target: ent.id, to: false });
        if (Array.isArray(ent.at)) world.entities.push({ id: ent.id, type: ent.type || 'enemy', on: true, position: ent.at });
      }
      if (world.entities.length === 0) delete world.entities;
      return { world, emits: ['enemy:down'] };
    },
  },

  // success terminal: N `enemy:down` events → success. Deliberately split from HOW enemies go
  // down; `count` is explicit, or inferred from sibling hp-pool entities at compose time. No
  // auto-audit — nothing in the vocabulary can deal hits yet (melee-strike is V3), so promotion
  // stays manual (allow_unaudited or a hand-authored motion_ref); the card says so plainly.
  'defeat-all': {
    role: 'terminal', ends: ['success'], requires: [],
    lower(p, ctx) {
      const count = Number.isFinite(p.count) ? p.count : (ctx.hints && ctx.hints.enemyCount);
      if (!Number.isFinite(count) || count < 1) {
        throw new Error(`defeat-all[${ctx.i}]: needs count:N — or compose with an hp-pool to infer it from the entity list`);
      }
      // `who`: a glob over the characters whose falls count (the cast's own `down`: their body.hp ran out), so the
      // world's own combat produces it, no hp-pool
      const who = typeof p.who === 'string' && p.who ? p.who : null;
      const v = `__downs_${ctx.i}`;
      // `bar` { of, hp, label? }: ONE body's health as the HUD's bar (a boss's, read in the HUD and never over its head):
      // its hp from `hp`, each hit's damage off it (the hit fact's `harm`), none at its fall; the bar in place of the count
      const B = p.bar && typeof p.bar.of === 'string' && p.bar.of && Number.isFinite(p.bar.hp) && p.bar.hp > 0 ? p.bar : null, bv = B ? `boss_${ctx.i}` : null;
      const label = typeof p.label === 'string' && p.label ? p.label : 'Defeated';
      return {
        world: {
          vars: { [v]: 0, ...(B ? { [bv]: B.hp } : {}) },
          reactions: [who ? { on: 'down', match: { entity: who }, do: 'inc', var: v, by: 1 } : { on: 'enemy:down', do: 'inc', var: v, by: 1 },
            ...(B ? [{ on: `hit:${B.of}`, do: 'inc', var: bv, by: 'event.harm', min: 0 }, { on: 'down', match: { entity: B.of }, do: 'set', var: bv, to: 0 }] : [])],
          watches: [{ type: 'all:defeated', when: { var: v, gte: count } }],
          hud: [B ? { var: bv, label: typeof B.label === 'string' && B.label ? B.label : label, as: 'bar', max: B.hp, slot: 'top-right' } : { var: v, label }],
        },
        on: { 'all:defeated': { end: 'success' } },
        needs: p.producer === 'runtime' || who ? [] : ['enemy:down'],
      };
    },
  },

  // walk over a supply → it gives (emitter): health back into the level's hp (to `max`), or rounds for the player's
  // weapon (the cast's rearm: into its reserve, or a full magazine). Each is taken once, unless it comes back:
  //   respawn   seconds after it is taken it is there again (`p.respawn`, or a drop's own): an arena's item timing
  //   armor     `gives: 'armor'`: into the level's `armor` (to `armorMax`, 100), which takes whole rounds while it lasts
  //             (frags' `armor`)
  //   overdrive `gives: 'overdrive'`: the cast's status for `amount` seconds (10): its taker's rounds hit harder
  //   takers    a glob of the others who may take them too (`'bot-*'`): health and armor heal them (the cast's heal),
  //             rounds rearm them, overdrive drives them; whoever takes one, it is gone for everyone
  //   weapon    `gives: 'weapon', slot`: the cast's arm, a loadout slot (its name or index) carried from then on (a slot
  //             `held: false` waits for it), drawn; a gun carried already takes its rounds full
  supplies: {
    role: 'emitter', requires: [],
    lower(p, ctx) {
      const drops = Array.isArray(p.drops) ? p.drops : [];
      if (!drops.length) throw new Error(`supplies[${ctx.i}]: needs drops: [{ at, gives: '${SUPPLIES.join("' | '")}', amount? }]`);
      const max = Number.isFinite(p.max) && p.max > 0 ? p.max : 100, armorMax = Number.isFinite(p.armorMax) && p.armorMax > 0 ? p.armorMax : 100;
      if (p.takers !== undefined && !(typeof p.takers === 'string' && p.takers)) throw new Error(`supplies[${ctx.i}].takers is a glob of who else may take them ('bot-*')`);
      const world = { vars: {}, sources: [], reactions: [], entities: [] };
      drops.forEach((d, j) => {
        if (!d || !(SUPPLIES.includes(d.gives) || d.gives === 'weapon')) throw new Error(`supplies[${ctx.i}].drops[${j}].gives is one of ${SUPPLIES.join(', ')}, weapon`);
        if (d.gives === 'weapon' && !((typeof d.slot === 'string' && d.slot) || Number.isInteger(d.slot))) throw new Error(`supplies[${ctx.i}].drops[${j}]: a weapon names its loadout slot (slot: its name or index)`);
        if (d.amount !== undefined && !(Number.isFinite(d.amount) && d.amount > 0)) throw new Error(`supplies[${ctx.i}].drops[${j}].amount is above 0`);
        const back = d.respawn ?? p.respawn;
        if (back !== undefined && !(Number.isFinite(back) && back > 0)) throw new Error(`supplies[${ctx.i}].drops[${j}]: respawn is the seconds it takes to come back, above 0`);
        const zone = `sp_${ctx.i}_${j}`, at = Array.isArray(d.at) ? d.at : [0, 0, 0], got = `__${zone}`, untaken = { var: got, eq: 0 };
        world.vars[got] = 0;
        world.entities.push({ id: zone, on: true, position: at });
        world.sources.push({ type: 'zone', zone, at, radius: d.radius != null ? d.radius : 1.4, planar: true, watch: ctx.player });
        const give = {
          health: { do: 'inc', var: 'hp', by: d.amount ?? 25, max },
          ammo: { do: 'ctrl', op: 'rearm', who: ctx.player, ...(d.amount !== undefined ? { by: d.amount } : {}) },
          armor: { do: 'inc', var: 'armor', by: d.amount ?? 50, max: armorMax },
          overdrive: { do: 'ctrl', op: 'status', who: ctx.player, is: 'overdrive', for: d.amount ?? 10 },
          weapon: { do: 'ctrl', op: 'arm', who: ctx.player, slot: d.slot },
        }[d.gives];
        world.reactions.push({ on: 'enter', match: { zone }, if: untaken, ...give });
        world.reactions.push({ on: 'enter', match: { zone }, if: untaken, do: 'emit', type: `supply:${d.gives}`, ...(d.gives === 'weapon' ? { slot: d.slot } : {}) });
        if (back !== undefined) world.reactions.push({ on: 'enter', match: { zone }, if: untaken, do: 'emit', type: `__${zone}_taken` });
        // the others who may take it: their own zone at the same place, the same once (or until it is back)
        if (p.takers) {
          const theirs = `${zone}_t`, them = 'event.entity';
          world.sources.push({ type: 'zone', zone: theirs, at, radius: d.radius != null ? d.radius : 1.4, planar: true, watch: p.takers });
          const giveThem = {
            health: { do: 'ctrl', op: 'heal', who: them, by: d.amount ?? 25 },
            armor: { do: 'ctrl', op: 'heal', who: them, by: d.amount ?? 50 },
            ammo: { do: 'ctrl', op: 'rearm', who: them, ...(d.amount !== undefined ? { by: d.amount } : {}) },
            overdrive: { do: 'ctrl', op: 'status', who: them, is: 'overdrive', for: d.amount ?? 10 },
            weapon: { do: 'ctrl', op: 'arm', who: them, slot: d.slot },
          }[d.gives];
          world.reactions.push(
            { on: 'enter', match: { zone: theirs }, if: untaken, ...giveThem },
            { on: 'enter', match: { zone: theirs }, if: untaken, do: 'emit', type: `supply:${d.gives}`, by: them, ...(d.gives === 'weapon' ? { slot: d.slot } : {}) },
            ...(back !== undefined ? [{ on: 'enter', match: { zone: theirs }, if: untaken, do: 'emit', type: `__${zone}_taken` }] : []),
            { on: 'enter', match: { zone: theirs }, do: 'toggle', target: zone, to: false },
            { on: 'enter', match: { zone: theirs }, do: 'set', var: got, to: 1 },
          );
        }
        // SEATS 2 to 4 (a level with seats, 11-28): each its own zone at the same place, the same once: health its own hp
        // (`hp:<n>`, fail-on-death's or frags' with seats), rounds, overdrive and a gun its body's; armor is seat 1's
        // level meter alone, so a seat leaves it lie
        if (seated(ctx) && d.gives !== 'armor') ctx.seats.slice(0, 3).forEach((S, k) => {
          const mine = `${zone}_s${k + 2}`, n = k + 2;
          world.sources.push({ type: 'zone', zone: mine, at, radius: d.radius != null ? d.radius : 1.4, planar: true, watch: S });
          const giveSeat = {
            health: { do: 'inc', var: `hp:${n}`, by: d.amount ?? 25, max },
            ammo: { do: 'ctrl', op: 'rearm', who: S, ...(d.amount !== undefined ? { by: d.amount } : {}) },
            overdrive: { do: 'ctrl', op: 'status', who: S, is: 'overdrive', for: d.amount ?? 10 },
            weapon: { do: 'ctrl', op: 'arm', who: S, slot: d.slot },
          }[d.gives];
          world.reactions.push(
            { on: 'enter', match: { zone: mine }, if: untaken, ...giveSeat },
            { on: 'enter', match: { zone: mine }, if: untaken, do: 'emit', type: `supply:${d.gives}`, by: S, ...(d.gives === 'weapon' ? { slot: d.slot } : {}) },
            ...(back !== undefined ? [{ on: 'enter', match: { zone: mine }, if: untaken, do: 'emit', type: `__${zone}_taken` }] : []),
            { on: 'enter', match: { zone: mine }, do: 'toggle', target: zone, to: false },
            { on: 'enter', match: { zone: mine }, do: 'set', var: got, to: 1 },
          );
        });
        world.reactions.push({ on: 'enter', match: { zone }, do: 'toggle', target: zone, to: false });
        world.reactions.push({ on: 'enter', match: { zone }, do: 'set', var: got, to: 1 });
        // back after its time: there again, to be taken again
        if (back !== undefined) {
          (world.sequences ||= []).push({ id: `__${zone}_back`, trigger: { on: `__${zone}_taken` }, steps: [{ await: { timer: back } }, { do: 'set', var: got, to: 0 }, { do: 'toggle', target: zone, to: true }, { do: 'emit', type: 'supply:back', zone }] });
        }
      });
      return { world, emits: [...SUPPLIES, ...(drops.some((d) => d.gives === 'weapon') ? ['weapon'] : [])].map((g) => `supply:${g}`) };
    },
  },

  // ── the genre snipe (10-12): stealth, racing and the kept number. Each lowers to zones, vars, guarded reactions
  // (a reaction's `if`), timers and watches; the only new fact is the cast's `seen` (a sighting, worlds/controllable).

  // seen by a watcher → fail (a terminal). A character with sight (rule.mind.perception) that newly sees its target
  // says `seen` on the bus; `alarms` sightings end the level (1: the first). `who` globs the watchers (default all).
  unseen: {
    role: 'terminal', ends: ['fail'], requires: [],
    lower(p, ctx) {
      const alarms = Number.isInteger(p.alarms) && p.alarms > 0 ? p.alarms : 1;
      const match = { entity: typeof p.who === 'string' && p.who ? p.who : '*' };
      if (alarms === 1) {
        return {
          world: { reactions: [{ on: 'seen', match, do: 'emit', type: 'spotted' }], hud: [{ on: 'spotted', text: typeof p.text === 'string' && p.text ? p.text : 'Spotted!', ttl: 2 }] },
          on: { spotted: { end: 'fail' } },
        };
      }
      const v = `__seen_${ctx.i}`;
      return {
        world: {
          vars: { [v]: 0 },
          reactions: [{ on: 'seen', match, do: 'inc', var: v, by: 1 }],
          watches: [{ type: 'spotted', when: { var: v, gte: alarms } }],
          hud: [{ var: v, label: 'Seen', as: 'counter', max: alarms }, { on: 'seen', text: 'Seen!', as: 'toast', ttl: 1.2 }],
        },
        on: { spotted: { end: 'fail' } },
      };
    },
  },

  // pass the checkpoints in order, `laps` times → success, against the clock (a terminal). The last checkpoint is the
  // finish line; one out of order does nothing. The run's time (tenths of a second) is the level's kept number: the
  // shell remembers the lowest.
  // RIVALS (`rivals: [entity id]`): each passes the same checkpoints, counted on the bus by its own zones. Per rival a
  // lead (the player's passes less its own) and an ahead flag; the place is one more than the rivals ahead (a tie goes
  // to whoever passed first). The finish is `race:won` at a place of `win` or better (1 by default), else `race:lost`;
  // the best place is kept too.
  // A FLIGHT (`land`, `respawn`; absent, nothing below changes): a checkpoint may be a box (`half: [hx, hy, hz]`) and the
  // last one `land: true`, passed only by a `touchdown` (the page's: a craft's wheels meet the ground, `hard: 1` when it
  // sank faster than its gear takes) while inside it. `land.pads` are the boxes a craft may set down in; a touchdown
  // outside them all, or a hard one, is a `crash`. `respawn` (one per checkpoint, in order: where a craft comes back
  // when it crashes having last passed the one before — the first is its start) answers a crash with `respawn:<k>`, its
  // reaction carrying the point's `spot`, `heading` and `aloft`, which the page carries out.
  laps: {
    role: 'terminal', ends: ['success', 'fail'], requires: [],
    lower(p, ctx) {
      const cps = Array.isArray(p.checkpoints) ? p.checkpoints : [];
      if (!cps.length || !cps.every((c) => c && Array.isArray(c.at))) throw new Error(`laps[${ctx.i}]: needs checkpoints: [{ at, radius? }, …] in order, the last the finish`);
      const laps = Number.isInteger(p.laps) && p.laps > 0 ? p.laps : 1, i = ctx.i, last = cps.length - 1;
      const next = `__cp_${i}`, lap = `__lap_${i}`, t = `__race_${i}`, ts = `__race_s_${i}`, over = `__race_over_${i}`;
      const world = {
        vars: { [next]: 0, [lap]: 0, [t]: 0, [ts]: 0, [over]: 0 },
        sources: [], reactions: [],
        timers: [
          { every: 0.1, emit: { type: `__race_tick_${i}` }, while: { var: over, eq: 0 } },
          { every: 1, emit: { type: `__race_sec_${i}` }, while: { var: over, eq: 0 } },
        ],
        watches: [{ type: 'laps:done', when: { var: lap, gte: laps } }],
        hud: [{ var: ts, label: 'Time', as: 'clock' }, ...(laps > 1 ? [{ var: lap, label: 'Lap', as: 'counter', max: laps }] : []), { on: 'checkpoint', text: 'checkpoint', as: 'toast', ttl: 1 }],
      };
      const rivals = Array.isArray(p.rivals) ? p.rivals.filter((r) => typeof r === 'string' && r) : [];
      const pass = `__pass_${i}`;
      // a rival's own checkpoints, as many as the player's (a duel's other lane: the place is counted in passes)
      const own = {};
      for (const [r, list] of Object.entries(p.rivalCheckpoints ?? {})) {
        if (!rivals.includes(r)) throw new Error(`laps[${ctx.i}]: rivalCheckpoints names '${r}', no rival`);
        if (!(Array.isArray(list) && list.length === cps.length && list.every((c) => c && Array.isArray(c.at)))) throw new Error(`laps[${ctx.i}]: rivalCheckpoints.${r} is ${cps.length} checkpoints, as many as the player's, in order`);
        own[r] = list;
      }
      // the rivals' zones watch what their ids share (rival-1, rival-2 … → rival-*)
      let share = rivals[0] ?? '';
      for (const r of rivals) while (!r.startsWith(share)) share = share.slice(0, -1);
      const zoneOf = (c) => (Array.isArray(c.half) && c.half.length === 3 ? { half: c.half } : { radius: Number.isFinite(c.radius) ? c.radius : 3 });
      // a flight: in a pad's box or not (the bus has no conjunctions, so each box keeps its own flag and a touchdown is
      // judged against each), what a touchdown is, and where a crash comes back
      const land = p.land && Array.isArray(p.land.pads) ? p.land.pads.filter((q) => q && Array.isArray(q.at) && Array.isArray(q.half)) : null;
      if (land) {
        // off every pad: the count of the pads' boxes it is not in equals their number
        const landed = `__landed_${i}`, offs = `__off_${i}`;
        world.vars[offs] = land.length;
        land.forEach((q, k) => {
          const zone = `pad_${i}_${k}`;
          world.sources.push({ type: 'zone', zone, at: q.at, half: q.half, planar: false, watch: ctx.player });
          world.reactions.push({ on: 'enter', match: { zone }, do: 'inc', var: offs, by: -1 }, { on: 'exit', match: { zone }, do: 'inc', var: offs, by: 1 });
        });
        world.reactions.push(
          { on: 'touchdown', match: { hard: 1 }, do: 'emit', type: 'crash', why: 'hard' },
          { on: 'touchdown', match: { hard: 0 }, if: { var: offs, eq: land.length }, do: 'emit', type: 'crash', why: 'off' },
          { on: 'touchdown', match: { hard: 0 }, if: { var: offs, lt: land.length }, do: 'emit', type: landed },
        );
        world.hud.push({ on: 'crash', text: 'crashed', as: 'toast', ttl: 1.6 }, { on: landed, text: 'landed', as: 'toast', ttl: 1.2 });
      }
      const respawn = Array.isArray(p.respawn) && p.respawn.length === cps.length ? p.respawn : null;
      const resp = `__resp_${i}`;
      if (respawn) {
        world.vars[resp] = 0;
        // `respawn:<k>`, carrying its point (the log keeps an event's type, so the page reads the point off this reaction)
        respawn.forEach((r, k) => world.reactions.push({ on: 'crash', if: { var: resp, eq: k }, do: 'emit', type: `respawn:${k}`, spot: r.spot, heading: r.heading ?? 0, aloft: r.aloft ? 1 : 0 }));
      }
      cps.forEach((c, j) => {
        const zone = `cp_${i}_${j}`;
        world.sources.push({ type: 'zone', zone, at: c.at, ...zoneOf(c), planar: c.planar !== false, watch: ctx.player });
        const due = { var: next, eq: j };
        if (respawn && j < last) world.reactions.push({ on: 'enter', match: { zone }, if: due, do: 'set', var: resp, to: j + 1 });
        if (land && c.land && j === last) {
          // landed on: inside this box when the wheels touch (its flag), and due
          const inBox = `__inbox_${i}`, touched = `__touched_${i}`;
          world.vars[inBox] = 0;
          world.reactions.push(
            { on: 'enter', match: { zone }, do: 'set', var: inBox, to: 1 },
            { on: 'exit', match: { zone }, do: 'set', var: inBox, to: 0 },
            { on: `__landed_${i}`, if: { var: inBox, eq: 1 }, do: 'emit', type: touched },
          );
          if (rivals.length) world.reactions.push({ on: touched, if: due, do: 'emit', type: pass });
          world.reactions.push({ on: touched, if: due, do: 'emit', type: 'lap' });
          return;
        }
        if (j < last) {
          // the emit first: the set after it moves the guard on
          world.reactions.push({ on: 'enter', match: { zone }, if: due, do: 'emit', type: 'checkpoint', at: j });
          if (rivals.length) world.reactions.push({ on: 'enter', match: { zone }, if: due, do: 'emit', type: pass });
          world.reactions.push({ on: 'enter', match: { zone }, if: due, do: 'set', var: next, to: j + 1 });
        } else {
          if (rivals.length) world.reactions.push({ on: 'enter', match: { zone }, if: due, do: 'emit', type: pass });
          world.reactions.push({ on: 'enter', match: { zone }, if: due, do: 'emit', type: 'lap' });
        }
        // the rivals' passes: one zone for them all, each rival its own next checkpoint; a rival with its own ring
        // (`rivalCheckpoints`: a duel's other lane) its own zone at its own j-th
        if (rivals.length) {
          const rz = `rcp_${i}_${j}`;
          if (rivals.some((r) => !own[r])) world.sources.push({ type: 'zone', zone: rz, at: c.at, ...zoneOf(c), planar: c.planar !== false, watch: `${share}*` });
          rivals.forEach((r) => {
            if (own[r]) {
              const oc = own[r][j], oz = `${rz}_${r}`, rnext = `__cp_${i}_${r}`, rdue = { var: rnext, eq: j };
              world.sources.push({ type: 'zone', zone: oz, at: oc.at, ...zoneOf(oc), planar: oc.planar !== false, watch: r });
              world.reactions.push({ on: 'enter', match: { zone: oz, entity: r }, if: rdue, do: 'emit', type: `__rpass_${i}_${r}` });
              world.reactions.push({ on: 'enter', match: { zone: oz, entity: r }, if: rdue, do: 'set', var: rnext, to: j < last ? j + 1 : 0 });
              return;
            }
            const rnext = `__cp_${i}_${r}`, rdue = { var: rnext, eq: j };
            world.reactions.push({ on: 'enter', match: { zone: rz, entity: r }, if: rdue, do: 'emit', type: `__rpass_${i}_${r}` });
            world.reactions.push({ on: 'enter', match: { zone: rz, entity: r }, if: rdue, do: 'set', var: rnext, to: j < last ? j + 1 : 0 });
          });
        }
      });
      world.reactions.push(
        { on: 'lap', do: 'inc', var: lap, by: 1 },
        { on: 'lap', do: 'set', var: next, to: 0 },
        { on: `__race_tick_${i}`, do: 'inc', var: t, by: 1 },
        { on: `__race_sec_${i}`, do: 'inc', var: ts, by: 1 },
        { on: 'laps:done', do: 'set', var: over, to: 1 },
      );
      if (rivals.length) {
        // the place: the lead over each rival moves at every pass; crossing zero flips its ahead flag and the place
        const place = `__place_${i}`, win = Number.isInteger(p.win) && p.win >= 1 ? p.win : 1;
        world.vars[place] = 1;
        rivals.forEach((r) => {
          const lead = `__lead_${i}_${r}`, ahead = `__ahead_${i}_${r}`, gets = `__gets_${i}_${r}`, falls = `__falls_${i}_${r}`;
          Object.assign(world.vars, { [`__cp_${i}_${r}`]: 0, [lead]: 0, [ahead]: 0 });
          world.reactions.push(
            { on: `__rpass_${i}_${r}`, do: 'inc', var: lead, by: -1 },
            { on: `__rpass_${i}_${r}`, if: { var: lead, lt: 0 }, do: 'emit', type: gets },
            { on: gets, if: { var: ahead, eq: 0 }, do: 'inc', var: place, by: 1 },
            { on: gets, if: { var: ahead, eq: 0 }, do: 'set', var: ahead, to: 1 },
            { on: pass, do: 'inc', var: lead, by: 1 },
            { on: pass, if: { var: lead, gt: 0 }, do: 'emit', type: falls },
            { on: falls, if: { var: ahead, eq: 1 }, do: 'inc', var: place, by: -1 },
            { on: falls, if: { var: ahead, eq: 1 }, do: 'set', var: ahead, to: 0 },
          );
        });
        world.hud.push({ var: place, label: 'Place', as: 'counter', max: rivals.length + 1 });
        world.reactions.push(
          { on: 'laps:done', if: { var: place, lte: win }, do: 'emit', type: 'race:won' },
          { on: 'laps:done', if: { var: place, gt: win }, do: 'emit', type: 'race:lost' },
        );
        return {
          world,
          on: { 'race:won': { end: 'success' }, 'race:lost': { end: 'fail' } },
          keep: [{ var: t, label: typeof p.label === 'string' && p.label ? p.label : 'Time', best: 'low', scale: 0.1, unit: 's' }, { var: place, label: 'Place', best: 'low' }],
          audit: { kind: 'walkto', target: cps[last].at, ...(last ? { via: cps.slice(0, last).map((c) => c.at) } : {}) },
        };
      }
      return {
        world,
        on: { 'laps:done': { end: 'success' } },
        keep: [{ var: t, label: typeof p.label === 'string' && p.label ? p.label : 'Time', best: 'low', scale: 0.1, unit: 's' }],
        audit: { kind: 'walkto', target: cps[last].at, ...(last ? { via: cps.slice(0, last).map((c) => c.at) } : {}) },
      };
    },
  },

  // ON THE BEAT (an emitter): each `beat` on the bus (the music's: a level's audio.beat says them, `lead` early) opens a
  // window `window` seconds wide; a press inside it is `beat:hit` (once a beat), one outside it `beat:miss`. `misses`
  // ends the level in fail; pair with score (points on beat:hit) and a terminal. `key` is the press (Space: the jump).
  'on-beat': {
    role: 'emitter', requires: [],
    lower(p, ctx) {
      const w = Number.isFinite(p.window) && p.window > 0.02 && p.window <= 0.5 ? p.window : 0.3, i = ctx.i;
      const win = `__win_${i}`, press = `__press_${i}`, missed = `__miss_${i}`;
      const misses = Number.isInteger(p.misses) && p.misses > 0 ? p.misses : null;
      const world = {
        vars: { [win]: 0, ...(misses ? { [missed]: 0 } : {}) },
        inputs: [{ on: 'key', key: typeof p.key === 'string' && p.key ? p.key : ' ', once: true, emit: { type: press } }],
        // the window: open on the beat, shut `window` later (a saga per beat; a beat's window ends before the next)
        sequences: [{ id: `__beatwin_${i}`, trigger: { on: 'beat' }, steps: [{ do: 'set', var: win, to: 1, await: { timer: w } }, { do: 'set', var: win, to: 0 }] }],
        reactions: [
          { on: press, if: { var: win, eq: 1 }, do: 'emit', type: 'beat:hit' },
          { on: press, if: { var: win, eq: 0 }, do: 'emit', type: 'beat:miss' },
          { on: 'beat:hit', do: 'set', var: win, to: 2 },   // one hit a beat: a second press in its window is neither
          ...(misses ? [{ on: 'beat:miss', do: 'inc', var: missed, by: 1 }] : []),
        ],
        ...(misses ? { watches: [{ type: 'offbeat', when: { var: missed, gte: misses } }] } : {}),
        hud: [
          { on: 'beat', text: '♪', as: 'toast', slot: 'bottom', ttl: 0.35 },
          { on: 'beat:hit', text: 'on the beat!', as: 'toast', ttl: 0.6, color: 'goal' },
          { on: 'beat:miss', text: 'off', as: 'toast', ttl: 0.6, color: 'harm' },
          ...(misses ? [{ var: missed, label: 'Misses', as: 'counter', max: misses }] : []),
        ],
      };
      return { world, emits: ['beat:hit', 'beat:miss'], ...(misses ? { on: { offbeat: { end: 'fail' } } } : {}) };
    },
  },

  // WAVES (a terminal: success and fail). Foes minted asleep (dormant) wake in waves and walk `path` to the base; one
  // that arrives costs a life and is sent away, one that falls pays `bounty` into the purse. Every foe accounted for:
  // success; no lives left: fail. `waves`: [{ after: s, foes: [id], every?: s }], after the previous wave's last foe.
  // HUNTING waves (no `path`: a dogfight's wings, skyscape/dogfight.js): the woken foes fight with their own minds, no
  // base, no lives; every one down is success. `clear: true`: each wave waits for the one before to be shot down
  // (then its `after`).
  waves: {
    role: 'terminal', ends: ['success', 'fail'], requires: [],
    lower(p, ctx) {
      const waves = Array.isArray(p.waves) ? p.waves : [];
      const path = Array.isArray(p.path) ? p.path.filter((q) => Array.isArray(q) && q.length >= 2) : [];
      if (!waves.length || !waves.every((w) => w && Array.isArray(w.foes) && w.foes.length && w.foes.every((f) => typeof f === 'string' && f))) throw new Error(`waves[${ctx.i}]: needs waves: [{ after?, foes: [id, …], every? }] (foes minted dormant)`);
      const hunt = !path.length && (p.hunt === true || p.path === undefined);
      if (!path.length && !hunt) throw new Error(`waves[${ctx.i}]: needs path: [[x, y], …], the foes' walk to the base (or none, to hunt)`);
      const i = ctx.i, lives = Number.isInteger(p.lives) && p.lives > 0 ? p.lives : 5, total = waves.reduce((n, w) => n + w.foes.length, 0);
      const L = `__lives_${i}`, done = `__done_${i}`, who = typeof p.who === 'string' && p.who ? p.who : 'foe-*';
      const purse = p.purse && typeof p.purse.var === 'string' ? p.purse : null, bounty = Number.isFinite(p.bounty) ? p.bounty : 1;
      const speed = Number.isFinite(p.speed) && p.speed > 0 ? p.speed : 2.2;
      const steps = [], clears = [];
      let cum = 0;
      waves.forEach((w, k) => {
        // (clear: after the wave before is down: a watch on the downs so far says so)
        if (p.clear && k) { const ev = `__wave_clear_${i}_${k}`; clears.push({ type: ev, when: { var: done, gte: cum } }); steps.push({ await: { on: ev } }); }
        steps.push({ await: { timer: Number.isFinite(w.after) ? w.after : k ? (p.clear ? 2 : 8) : (hunt ? 1 : 4) } }, { do: 'emit', type: 'wave', n: k + 1, of: waves.length });
        w.foes.forEach((f, j) => {
          if (j) steps.push({ await: { timer: Number.isFinite(w.every) ? w.every : (hunt ? 0.4 : 1.6) } });
          steps.push({ do: 'ctrl', op: 'spawn', who: f }, ...(hunt ? [] : [{ do: 'ctrl', op: 'walk', who: f, points: path.map((q) => [q[0], q[1]]), speed, then: 'stay' }]));
        });
        cum += w.foes.length;
      });
      const world = {
        vars: { ...(hunt ? {} : { [L]: lives }), [done]: 0, ...(purse ? { [purse.var]: Number.isFinite(purse.start) ? purse.start : 0 } : {}) },
        initial: [{ type: `__waves_go_${i}` }],
        sequences: [{ id: `__waves_${i}`, trigger: { on: `__waves_go_${i}` }, steps }],
        reactions: [
          ...(hunt ? [] : [
            { on: 'arrive', match: { entity: who, last: 1 }, do: 'emit', type: 'leak', entity: 'event.entity' },
            { on: 'leak', do: 'inc', var: L, by: -1, min: 0 },
            { on: 'leak', do: 'inc', var: done, by: 1 },
            { on: 'leak', do: 'ctrl', op: 'vanish', who: 'event.entity' },
          ]),
          { on: 'down', match: { entity: who }, do: 'inc', var: done, by: 1 },
          ...(purse ? [{ on: 'down', match: { entity: who }, do: 'inc', var: purse.var, by: bounty }] : []),
        ],
        watches: [...(hunt ? [] : [{ type: 'base:fallen', when: { var: L, lte: 0 } }]), { type: 'waves:cleared', when: { var: done, gte: total } }, ...clears],
        hud: [
          ...(hunt ? [{ var: done, label: 'Down', as: 'counter', max: total }] : [{ var: L, label: 'Lives', as: 'counter', max: lives }]),
          ...(purse ? [{ var: purse.var, label: typeof purse.label === 'string' ? purse.label : 'Gold', as: 'counter' }] : []),
          { on: 'wave', text: 'Wave {event.n} of {event.of}', ttl: 2 },
          { on: 'leak', text: 'one got through', as: 'toast', ttl: 1.2, color: 'harm' },
        ],
      };
      return { world, on: { 'waves:cleared': { end: 'success' }, ...(hunt ? {} : { 'base:fallen': { end: 'fail' } }) } };
    },
  },

  // NOTES (a terminal: success, and fail with `misses`): a rhythm game's chart played by bodies the level mints asleep.
  // Each lane is a straight path in the air toward the player, `from` its far end and `to` the cutting line, and owns a
  // `pool` of note bodies (minted asleep, each floating at the lane's height: its rule's eye). A note of the chart
  // ({ beat, lane, dir, hand }) wakes its lane's next body `lead` beats before its beat at `from` and walks it in at the
  // pace that puts it on `to` on its beat, then on `beyond` metres past. A CUT of it (worlds/controllable/sweep.js: a
  // headset's swing) in its direction (`up` | `down` | `left` | `right` | `any`) and with its hand (`left` | `right` |
  // `any`) scores it (`note:hit`) and sends it away; one that walks past the line is a `note:miss`. Every note scored
  // or missed: `notes:done`. The beat is the level's music's (audio.beat, as on-beat's); `bpm` its tempo.
  notes: {
    role: 'terminal', ends: ['success', 'fail'], requires: [],
    lower(p, ctx) {
      const i = ctx.i, where = `notes[${i}]`;
      const lanes = p.lanes && typeof p.lanes === 'object' ? p.lanes : null, chart = Array.isArray(p.chart) ? p.chart : null;
      const xy = (q) => Array.isArray(q) && q.length >= 2 && Number.isFinite(q[0]) && Number.isFinite(q[1]);
      if (!lanes || !Object.keys(lanes).length || !Object.values(lanes).every((L) => L && xy(L.from) && xy(L.to) && Array.isArray(L.pool) && L.pool.length && L.pool.every((id) => typeof id === 'string' && id))) {
        throw new Error(`${where}: needs lanes: { <name>: { from: [x, y], to: [x, y], pool: [id, …] } } (the pool's bodies minted asleep, floating at the lane's height)`);
      }
      const every = Number.isFinite(p.every) && p.every > 0 ? p.every : Number.isFinite(p.bpm) && p.bpm > 0 ? 60 / p.bpm : null;
      if (!every) throw new Error(`${where}: needs bpm (the music's tempo) or every (seconds a beat)`);
      const lead = Number.isInteger(p.lead) && p.lead >= 1 ? p.lead : 4, beyond = Number.isFinite(p.beyond) && p.beyond > 0 ? p.beyond : 2;
      // (the music's clock says each beat `early` seconds before it sounds, audio.beat's lead: a note walks that much longer)
      const early = Number.isFinite(p.early) && p.early >= 0 ? p.early : 0.15;
      const DIRS = ['up', 'down', 'left', 'right', 'any'], HANDS = { left: 'L', right: 'R', any: 'any' };
      if (!chart || !chart.length) throw new Error(`${where}: needs chart: [{ beat, lane, dir?, hand? }, …]`);
      const notes = chart.map((n, k) => {
        if (!n || !Number.isInteger(n.beat) || n.beat < lead || !lanes[n.lane]) throw new Error(`${where}: chart[${k}] is { beat (a whole beat, ${lead} or later: it walks in for ${lead}), lane (one of ${Object.keys(lanes).join(', ')}), dir?, hand? }`);
        const dir = n.dir ?? 'any', hand = n.hand ?? 'any';
        if (!DIRS.includes(dir)) throw new Error(`${where}: chart[${k}].dir is one of ${DIRS.join(', ')}`);
        if (!HANDS[hand]) throw new Error(`${where}: chart[${k}].hand is left, right or any`);
        return { k, beat: n.beat, lane: n.lane, dir, hand: HANDS[hand] };
      }).sort((a, b) => a.beat - b.beat || a.k - b.k);
      // the lane's bodies in turn; a body comes back only once its last note has walked past the line
      const r3 = (x) => Math.round(x * 1000) / 1000, used = {}, last = {}, bodies = new Set();
      for (const n of notes) {
        const L = lanes[n.lane], j = used[n.lane] = (used[n.lane] ?? -1) + 1, id = L.pool[j % L.pool.length];
        const dist = Math.hypot(L.to[0] - L.from[0], L.to[1] - L.from[1]), past = dist > 0 ? Math.ceil((beyond / dist) * lead) + 1 : 1;
        if (last[id] != null && n.beat - lead < last[id]) throw new Error(`${where}: lane '${n.lane}' needs more bodies in its pool: note ${n.k} (beat ${n.beat}) would wake '${id}' while its note before is still walking (a note walks ${lead + past} beats, from waking to past the line)`);
        last[id] = n.beat + past; n.id = id; bodies.add(id);
        const u = [(L.to[0] - L.from[0]) / (dist || 1), (L.to[1] - L.from[1]) / (dist || 1)];
        n.points = [[L.to[0], L.to[1]], [r3(L.to[0] + u[0] * beyond), r3(L.to[1] + u[1] * beyond)]];
        n.from = [L.from[0], L.from[1], Number.isFinite(L.from[2]) ? L.from[2] : 0];
        n.speed = r3(dist / (lead * every + early));
      }
      const D = (id) => `__nd_${i}_${id}`, Hh = (id) => `__nh_${i}_${id}`, hits = `__nhits_${i}`, miss = `__nmiss_${i}`, done = `__ndone_${i}`;
      const misses = Number.isInteger(p.misses) && p.misses > 0 ? p.misses : null;
      const reactions = [];
      // each note: on the beat `lead` before its own, its body wakes at the lane's far end, takes the note's cut and walks in
      for (const n of notes) {
        const on = { on: 'beat', match: { n: n.beat - lead } };
        reactions.push(
          { ...on, do: 'set', var: D(n.id), to: n.dir }, { ...on, do: 'set', var: Hh(n.id), to: n.hand },
          { ...on, do: 'ctrl', op: 'spawn', who: n.id, at: n.from },
          { ...on, do: 'ctrl', op: 'walk', who: n.id, points: n.points, names: ['line', 'past'], speed: n.speed, then: 'stay' },
        );
      }
      // each body: a cut in its note's direction, then with its note's hand, is a hit; past the line, a miss
      for (const id of bodies) {
        reactions.push(
          { on: 'cut', match: { entity: id }, if: { var: D(id), eq: 'any' }, do: 'emit', type: `__ncut_${i}`, entity: 'event.entity', hand: 'event.hand' },
          ...['up', 'down', 'left', 'right'].map((d) => ({ on: 'cut', match: { entity: id, dir: d }, if: { var: D(id), eq: d }, do: 'emit', type: `__ncut_${i}`, entity: 'event.entity', hand: 'event.hand' })),
          { on: `__ncut_${i}`, match: { entity: id }, if: { var: Hh(id), eq: 'any' }, do: 'emit', type: 'note:hit', entity: 'event.entity' },
          ...['L', 'R'].map((h) => ({ on: `__ncut_${i}`, match: { entity: id, hand: h }, if: { var: Hh(id), eq: h }, do: 'emit', type: 'note:hit', entity: 'event.entity' })),
          { on: 'arrive', match: { entity: id, last: 1 }, do: 'emit', type: 'note:miss', entity: 'event.entity' },
          // (a note something stopped on its walk, a wall in its lane: a miss, so the chart always ends)
          { on: 'stuck', match: { entity: id }, do: 'emit', type: 'note:miss', entity: 'event.entity' },
        );
      }
      reactions.push(
        // (a note scored once: its cut cleared, so a second blade in the same pass finds nothing)
        ...[...bodies].map((id) => ({ on: 'note:hit', match: { entity: id }, do: 'set', var: D(id), to: '' })),
        { on: 'note:hit', do: 'inc', var: hits, by: 1 }, { on: 'note:hit', do: 'inc', var: done, by: 1 }, { on: 'note:hit', do: 'ctrl', op: 'vanish', who: 'event.entity' },
        { on: 'note:miss', do: 'inc', var: miss, by: 1 }, { on: 'note:miss', do: 'inc', var: done, by: 1 }, { on: 'note:miss', do: 'ctrl', op: 'vanish', who: 'event.entity' },
      );
      const world = {
        vars: { [hits]: 0, [miss]: 0, [done]: 0, ...Object.fromEntries([...bodies].flatMap((id) => [[D(id), ''], [Hh(id), 'any']])) },
        reactions,
        watches: [{ type: 'notes:done', when: { var: done, gte: notes.length } }, ...(misses ? [{ type: 'notes:failed', when: { var: miss, gte: misses } }] : [])],
        hud: [
          { var: hits, label: 'Notes', as: 'counter', max: notes.length },
          ...(misses ? [{ var: miss, label: 'Misses', as: 'counter', max: misses }] : []),
          { on: 'note:miss', text: 'miss', as: 'toast', ttl: 0.5, color: 'harm' },
        ],
      };
      return { world, on: { 'notes:done': { end: 'success' }, ...(misses ? { 'notes:failed': { end: 'fail' } } : {}) } };
    },
  },
  // THE WAVE GAUNTLET (a terminal): sealed in until nothing is left alive, arenas × waves, each wave after the last is
  // down, death beginning the arena (or its checkpoint) again (game/wave-gauntlet.js; "gauntlet" alone is the glove)
  'wave-gauntlet': { role: 'terminal', ends: ['success', 'fail'], requires: [], lower: lowerWaveGauntlet },

  // OBJECTIVES (objectives.js): a level's tasks done in order, a section each: walked into, it begins (its foes woken);
  // met, its way on opens; the last met wins. A mission's structure (gameworld/mission-level.js)
  objectives: { role: 'terminal', ends: ['success', 'fail'], requires: [], lower: lowerObjectives },
  // THE GRADE (grade.js): a level's medal read off what it kept when it is won, each criterion's bounds of gold, silver
  // and bronze; the worst a criterion gives is the medal, kept by its name
  grade: { role: 'emitter', requires: [], lower: lowerGrade },
  // WAKE (wake.js): foes asleep until the player passes a mark of one of its facts (a rail stage's waves by the distance
  // along its path), each wave woken once
  wake: { role: 'emitter', requires: [], lower: lowerWake },
  // a mission's goals together, its craft arriving through it (game/sortie.js): a space-combat sim's sortie
  sortie: { role: 'terminal', ends: ['success', 'fail'], requires: [], lower: lowerSortie },

  // PUSH (a terminal): a grid of cells (`cols` × `rows`, `cell` metres, from `origin` its corner) with boulders on some
  // and plates on others. Walking into a boulder's cell from a side pushes it one cell on, if that cell is free (in
  // the grid, no wall, no boulder); else the walker is put back. Every plate under a boulder: success. All on the bus:
  // a zone per cell, the walker's last cell a var, guarded reactions per cell and side, a marker per cell shown while
  // a boulder stands there.
  push: {
    role: 'terminal', ends: ['success'], requires: [],
    lower(p, ctx) {
      const cols = p.cols, rows = p.rows, cell = Number.isFinite(p.cell) && p.cell > 0.5 ? p.cell : 2.5, o = p.origin;
      const ok = (q) => Array.isArray(q) && Number.isInteger(q[0]) && Number.isInteger(q[1]) && q[0] >= 0 && q[1] >= 0 && q[0] < cols && q[1] < rows;
      if (!(Number.isInteger(cols) && Number.isInteger(rows) && cols >= 2 && rows >= 2 && cols * rows <= 144) || !Array.isArray(o)) throw new Error(`push[${ctx.i}]: needs origin: [x, y, z], cols and rows (2 or more, 144 cells at most), cell?`);
      for (const k of ['blocks', 'plates']) if (!Array.isArray(p[k]) || !p[k].length || !p[k].every(ok)) throw new Error(`push[${ctx.i}]: ${k} are cells [col, row] inside the grid`);
      const walls = Array.isArray(p.walls) ? p.walls.filter(ok) : [];
      if (p.plates.length > p.blocks.length) throw new Error(`push[${ctx.i}]: more plates than boulders can never all be held`);
      const i = ctx.i, key = (q) => `${q[0]}_${q[1]}`, has = (list, q) => list.some((x) => x[0] === q[0] && x[1] === q[1]);
      // `heights`: each cell's ground, row by row (a grid laid on uneven land), else the origin's
      const hz = (q) => (Array.isArray(p.heights) && Array.isArray(p.heights[q[1]]) && Number.isFinite(p.heights[q[1]][q[0]]) ? p.heights[q[1]][q[0]] : o[2] ?? 0);
      const at = (q) => [Math.round((o[0] + (q[0] + 0.5) * cell) * 1000) / 1000, Math.round((o[1] + (q[1] + 0.5) * cell) * 1000) / 1000, hz(q)];
      const occ = (q) => `__occ_${i}_${key(q)}`, blk = (q) => `__blk_${i}_${key(q)}`, last = `__pc_${i}`, held = `__held_${i}`, idx = (q) => q[0] + q[1] * cols;
      const world = { vars: { [last]: -1, [held]: p.plates.filter((q) => has(p.blocks, q)).length }, sources: [], reactions: [], entities: [], watches: [], hud: [] };
      const cells = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!has(walls, [c, r])) cells.push([c, r]);
      const free = (q) => ok(q) && !has(walls, q);
      for (const q of cells) {
        world.vars[occ(q)] = has(p.blocks, q) ? 1 : 0;
        world.entities.push({ id: blk(q), type: 'boulder', on: has(p.blocks, q), position: [at(q)[0], at(q)[1], at(q)[2] + cell * 0.36], radius: cell * 0.36, color: has(p.plates, q) ? '#c9a24a' : '#8a8178' });
        world.sources.push({ type: 'zone', zone: `cell_${i}_${key(q)}`, at: at(q), half: [cell / 2, cell / 2, 4], planar: true, watch: ctx.player });
      }
      for (const q of cells) {
        const zone = `cell_${i}_${key(q)}`;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const from = [q[0] - dx, q[1] - dy], to = [q[0] + dx, q[1] + dy];
          if (!free(from)) continue;
          const t1 = `__push_${i}_${key(q)}_${dx}_${dy}`, t2 = `${t1}:b`;
          world.reactions.push({ on: 'enter', match: { zone }, if: { var: last, eq: idx(from) }, do: 'emit', type: t1 });
          world.reactions.push({ on: t1, if: { var: occ(q), eq: 1 }, do: 'emit', type: t2 });
          const bump = [{ on: t2, do: 'move', target: ctx.player, to: at(from) }, { on: t2, do: 'emit', type: 'bump' }];
          if (!free(to)) { world.reactions.push(...bump); continue; }
          world.reactions.push(
            { on: t2, if: { var: occ(to), eq: 1 }, do: 'move', target: ctx.player, to: at(from) },
            { on: t2, if: { var: occ(to), eq: 1 }, do: 'emit', type: 'bump' },
            // the boulder moves on: the cell it leaves clears after its next one is taken (the guard reads the old value)
            { on: t2, if: { var: occ(to), eq: 0 }, do: 'emit', type: `${t1}:go` },
            { on: `${t1}:go`, do: 'set', var: occ(to), to: 1 },
            { on: `${t1}:go`, do: 'set', var: occ(q), to: 0 },
            { on: `${t1}:go`, do: 'toggle', target: blk(q), to: false },
            { on: `${t1}:go`, do: 'toggle', target: blk(to), to: true },
            { on: `${t1}:go`, do: 'emit', type: 'pushed' },
            ...(has(p.plates, q) ? [{ on: `${t1}:go`, do: 'inc', var: held, by: -1 }] : []),
            ...(has(p.plates, to) ? [{ on: `${t1}:go`, do: 'inc', var: held, by: 1 }] : []),
          );
        }
        // after the pushes were tried (they read where the walker came from), this is its cell
        world.reactions.push({ on: 'enter', match: { zone }, do: 'set', var: last, to: idx(q) });
      }
      // the plates, drawn flat (a marker per plate under the grid's boulders), and the count held
      p.plates.forEach((q, k) => world.entities.push({ id: `__plate_${i}_${k}`, type: 'plate', on: true, position: [at(q)[0], at(q)[1], at(q)[2] + 0.05], radius: cell * 0.18, color: '#e8c35a' }));
      world.watches.push({ type: 'plates:held', when: { var: held, gte: p.plates.length } });
      world.hud.push({ var: held, label: 'Plates', as: 'counter', max: p.plates.length }, { on: 'bump', text: 'it will not move', as: 'toast', ttl: 0.8 });
      return { world, on: { 'plates:held': { end: 'success' } }, emits: ['pushed'] };
    },
  },

  // THE CLOCK (an emitter): the world's time of day on the bus. `minute` (0 to 1439) runs `rate` game minutes a real
  // second (2: a day in twelve minutes) from `start` (an hour, 8); `hour` and `day` (from 1) follow it; `dawn` at six,
  // `dusk` at eighteen, `midnight` as a day turns. With `seasons` (days each, 4 names), `season` (0 to 3) turns with the
  // days. What reads it: the sky (a level with a clock darkens at night: the weather channel), a cue on `hour`, crops.
  clock: {
    role: 'emitter', requires: [],
    lower(p, ctx) {
      const start = Number.isFinite(p.start) && p.start >= 0 && p.start < 24 ? p.start : 8, rate = Number.isFinite(p.rate) && p.rate > 0 && p.rate <= 60 ? p.rate : 2;
      const m0 = Math.round(start * 60), seasons = Number.isInteger(p.seasons) && p.seasons > 0 ? p.seasons : 0;
      const world = {
        vars: { __clock: 1, minute: m0, hour: Math.floor(start), day: 1, ...(seasons ? { season: 0 } : {}) },
        timers: [{ every: 1, emit: { type: '__tick_clock' } }],
        reactions: [{ on: '__tick_clock', do: 'inc', var: 'minute', by: rate }],
        watches: [],
        hud: p.dial === true ? [{ var: 'minute', label: 'Time', as: 'clock' }] : [{ var: 'day', label: 'Day' }, { var: 'hour', label: 'Hour' }, { on: 'dawn', text: 'Day {day}', ttl: 2 }],
      };
      // each hour as the minutes cross it (a watch fires once a day, on its edge)
      for (let h = 1; h < 24; h++) {
        world.watches.push({ type: `__hour_${h}`, when: { var: 'minute', gte: h * 60 } });
        // (only the hour the minute is in: a clock set forward many hours at once crosses them all on one frame)
        world.reactions.push({ on: `__hour_${h}`, if: { var: 'minute', lt: (h + 1) * 60 }, do: 'set', var: 'hour', to: h });
      }
      world.watches.push({ type: 'midnight', when: { var: 'minute', gte: 1440 } });
      world.reactions.push(
        { on: 'midnight', do: 'inc', var: 'minute', by: -1440 }, { on: 'midnight', do: 'inc', var: 'day', by: 1 },
        // the hour the turned minute is in (a fast clock may run past midnight within a tick): midnight's own, then each
        // hour it has already passed, each taking only if the minute is in it
        { on: 'midnight', if: { var: 'minute', lt: 60 }, do: 'set', var: 'hour', to: 0 },
        ...Array.from({ length: 23 }, (_, k) => ({ on: 'midnight', if: { var: 'minute', gte: (k + 1) * 60 }, do: 'emit', type: `__hour_${k + 1}` })),
        { on: '__hour_6', do: 'emit', type: 'dawn' }, { on: '__hour_18', do: 'emit', type: 'dusk' },
      );
      if (seasons) {
        // the season turns every `seasons` days: a count of days into it, back to 0 at each turn
        world.vars.__sday = 0;
        world.reactions.push({ on: 'midnight', do: 'inc', var: '__sday', by: 1 });
        world.watches.push({ type: '__season_turn', when: { var: '__sday', gte: seasons } });
        world.reactions.push({ on: '__season_turn', do: 'set', var: '__sday', to: 0 });
        for (let s = 0; s < 4; s++) world.reactions.push({ on: '__season_turn', if: { var: 'season', eq: s }, do: 'emit', type: `__season_${(s + 1) % 4}` });
        for (let s = 0; s < 4; s++) world.reactions.push({ on: `__season_${s}`, do: 'set', var: 'season', to: s }, { on: `__season_${s}`, do: 'emit', type: 'season' });
      }
      return { world, emits: ['dawn', 'dusk', 'midnight'] };
    },
  },

  // CROPS (an emitter). Plots the walker uses (E): an empty one is planted for `cost` from the purse; at each dawn a
  // crop grows a stage (sprout, grown, ripe: `days` dawns to ripen, 2 at least); a ripe one is harvested for `price`
  // into the purse. `by` (a day): when it passes, fail. Needs a clock (its dawn); win it with win-when on the purse.
  // Each stage is a marker on the plot.
  crops: {
    role: 'emitter', requires: [],
    lower(p, ctx) {
      const plots = Array.isArray(p.plots) ? p.plots.filter((x) => x && Array.isArray(x.at)) : [];
      if (!plots.length) throw new Error(`crops[${ctx.i}]: needs plots: [{ at }, …]`);
      const purse = p.purse && typeof p.purse.var === 'string' ? p.purse : { var: 'gold', start: 10 };
      const cost = Number.isFinite(p.cost) ? p.cost : 2, price = Number.isFinite(p.price) ? p.price : 6, days = Number.isInteger(p.days) && p.days >= 2 ? p.days : 2, i = ctx.i;
      const world = { vars: { [purse.var]: Number.isFinite(purse.start) ? purse.start : 10 }, sources: [], reactions: [], entities: [], watches: [], hud: [{ var: purse.var, label: purse.label || 'Gold', as: 'counter' }] };
      // stages: 0 empty, 1 … days-1 growing, days ripe; the growing markers grow
      plots.forEach((pl, k) => {
        const id = `plot-${i}-${k + 1}`, st = `__crop_${i}_${k}`, at = pl.at;
        world.vars[st] = 0;
        world.sources.push({ type: 'zone', zone: `use-${id}`, at, radius: 1.6, planar: true, watch: ctx.player, use: id, prompt: `plant (${cost}) · harvest` });
        world.entities.push({ id: `__soil_${i}_${k}`, type: 'soil', on: true, position: [at[0], at[1], (at[2] ?? 0) + 0.05], radius: 0.9, color: '#5a3d26' });
        for (let s = 1; s <= days; s++) world.entities.push({ id: `__sprout_${i}_${k}_${s}`, type: 'crop', on: false, position: [at[0], at[1], (at[2] ?? 0) + 0.15 + 0.2 * s], radius: 0.15 + (0.35 * s) / days, color: s === days ? '#e8b923' : '#5fae3a' });
        const use = `use-${id}`;
        world.reactions.push(
          // plant: an empty plot, the purse holding the cost
          { on: use, if: { var: st, eq: 0 }, do: 'emit', type: `__plant_${i}_${k}` },
          { on: `__plant_${i}_${k}`, if: { var: purse.var, gte: cost }, do: 'emit', type: `__planted_${i}_${k}` },
          { on: `__plant_${i}_${k}`, if: { var: purse.var, lt: cost }, do: 'emit', type: 'crops:poor' },
          { on: `__planted_${i}_${k}`, do: 'inc', var: purse.var, by: -cost },
          { on: `__planted_${i}_${k}`, do: 'set', var: st, to: 1 },
          { on: `__planted_${i}_${k}`, do: 'toggle', target: `__sprout_${i}_${k}_1`, to: true },
          { on: `__planted_${i}_${k}`, do: 'emit', type: 'planted' },
          // harvest: a ripe one
          { on: use, if: { var: st, eq: days }, do: 'emit', type: `__harvest_${i}_${k}` },
          { on: `__harvest_${i}_${k}`, do: 'set', var: st, to: 0 },
          { on: `__harvest_${i}_${k}`, do: 'toggle', target: `__sprout_${i}_${k}_${days}`, to: false },
          { on: `__harvest_${i}_${k}`, do: 'inc', var: purse.var, by: price },
          { on: `__harvest_${i}_${k}`, do: 'emit', type: 'harvested' },
        );
        // each dawn a growing crop takes its next stage (the highest stage first: one step a dawn)
        for (let s = days - 1; s >= 1; s--) {
          world.reactions.push({ on: 'dawn', if: { var: st, eq: s }, do: 'emit', type: `__grow_${i}_${k}_${s}` });
          world.reactions.push(
            { on: `__grow_${i}_${k}_${s}`, do: 'set', var: st, to: s + 1 },
            { on: `__grow_${i}_${k}_${s}`, do: 'toggle', target: `__sprout_${i}_${k}_${s}`, to: false },
            { on: `__grow_${i}_${k}_${s}`, do: 'toggle', target: `__sprout_${i}_${k}_${s + 1}`, to: true },
          );
        }
      });
      world.hud.push({ on: 'planted', text: 'planted', as: 'toast', ttl: 0.8 }, { on: 'harvested', text: '+' + price, as: 'toast', ttl: 0.8, color: 'value' }, { on: 'crops:poor', text: `seed costs ${cost}`, as: 'toast', ttl: 1 });
      const out = { world, emits: ['planted', 'harvested'], needs: ['dawn'] };
      if (Number.isInteger(p.by)) {
        world.watches.push({ type: 'crops:late', when: { var: 'day', gt: p.by } });
        out.on = { 'crops:late': { end: 'fail' } };
      }
      return out;
    },
  },

  // AFTERMATH (an emitter): what broke here stays broken. Each block that breaks (the level's destruction) is kept as a
  // flag (`broke:<id>`) in a flags slice the game carries; entering again, the level takes those blocks away at the
  // start, without the shatter. The world remembers the damage done to it.
  aftermath: {
    role: 'emitter', requires: ['flags'],
    lower(p, ctx) {
      const slice = ctx.resolve('flags', p.slice, `aftermath[${ctx.i}]`);
      return {
        world: { vars: { __broken: 0 }, reactions: [{ on: 'broke', do: 'inc', var: '__broken', by: 1 }] },
        produces: [{ type: 'setFlag', slice }],
        on: { 'broke:*': { emit: { type: 'setFlag', slice, key: '{event}', value: true } } },
        consumes: [{ slice }],
        aftermath: { slice },
      };
    },
  },

  // the JOURNEY (an emitter): a metroidvania castle cut into segments, each its own level (gameworld/metroidvania
  // castle.js segmentsOf), keeps what the hero gains as it goes. Each gain the runtime raises as `journey:<what>:<id>`
  // (worlds/controllable/held-gates.js: a relic taken, a boss felled, a gate opened, a tile walked, a node learned, a
  // foe's souls) is kept as a flag of that name in a flags slice the game carries; entering the next segment, the page
  // puts each back as it stood (carryIn), so her powers, the map and the castle's fallen go with her.
  // THE PINS (an emitter): a world map's own marks, set by the player on its map (scene/channels/map-channel.js) and kept
  // as flags in a flags slice the game carries, so a region's pins stand on every page of it. Each pin is raised as
  // `pin:|<region>|<x>|<y>|<k>` and lifted as `unpin:|…|<k>` (its k-th setting there: a pin stands while its latest
  // setting outnumbers its latest lifting); a flag of that name each, put back as the next page opens
  pins: {
    role: 'emitter', requires: ['flags'],
    lower(p, ctx) {
      const slice = ctx.resolve('flags', p.slice, `pins[${ctx.i}]`);
      return {
        produces: [{ type: 'setFlag', slice }],
        on: { 'pin:*': { emit: { type: 'setFlag', slice, key: '{event}', value: true } }, 'unpin:*': { emit: { type: 'setFlag', slice, key: '{event}', value: true } } },
        consumes: [{ slice }],
        pins: { slice },
      };
    },
  },
  journey: {
    role: 'emitter', requires: ['flags'],
    lower(p, ctx) {
      const slice = ctx.resolve('flags', p.slice, `journey[${ctx.i}]`);
      return {
        // (a gain counted: the page reads the world's happenings where a reaction hears one, playscape/ui/cast.js)
        world: { vars: { __gains: 0 }, reactions: [{ on: 'journey', do: 'inc', var: '__gains', by: 1 }] },
        produces: [{ type: 'setFlag', slice }],
        on: { 'journey:*': { emit: { type: 'setFlag', slice, key: '{event}', value: true } } },
        consumes: [{ slice }],
        journey: { slice },
      };
    },
  },

  // the BAG carried (an emitter): what the player holds goes from level to level. The level starts with the inventory
  // slice's items in its bag (held:bag:<item>, playscape/ui/items.js), and every item that comes into or leaves the
  // bag on the bus (`bag:in` / `bag:out`: a buy, a take, a give, a use) goes back to the slice as grant / consume. A
  // collect into the same slice grants its own pickups (its bag counts are the same numbers).
  // `worn`: an inventory slice what the player wears is carried in (playscape/ui/items.js equip; its on effects done
  // again as a level starts); `holders`: a flags slice what each chest and counted shop of the level still holds is kept
  // in, so a chest emptied stays empty
  bag: {
    role: 'emitter', requires: ['inventory'],
    lower(p, ctx) {
      const slice = ctx.resolve('inventory', p.slice, `bag[${ctx.i}]`);
      const worn = p.worn === undefined ? null : ctx.resolve('inventory', p.worn, `bag[${ctx.i}].worn`);
      const holders = p.holders === undefined ? null : ctx.resolve('flags', p.holders, `bag[${ctx.i}].holders`);
      if (worn && worn === slice) throw new Error(`bag[${ctx.i}]: worn is its own inventory slice, not the bag's`);
      return {
        produces: [{ type: 'grant', slice }, { type: 'consume', slice }, ...(worn ? [{ type: 'grant', slice: worn }, { type: 'consume', slice: worn }] : []), ...(holders ? [{ type: 'setFlag', slice: holders }] : [])],
        consumes: [{ slice }, ...(worn ? [{ slice: worn }] : []), ...(holders ? [{ slice: holders }] : [])],
        bag: { slice, ...(worn ? { worn } : {}), ...(holders ? { holders } : {}) },
      };
    },
  },

  // THE ERRAND'S verbs (game/errand-mechanics.js): a place an item is had (its price spent), a carried item's condition
  // (fragile, perishable), a foe's fall dropping its proof, the giver's hand-in and its reward; each on the bag's guarded transfer, so what is carried rides the store
  trade: { role: 'emitter', requires: ['inventory'], lower: lowerTrade },
  cargo: { role: 'emitter', requires: ['inventory'], lower: lowerCargo },
  bounty: { role: 'emitter', requires: ['inventory'], lower: lowerBounty },
  deliver: { role: 'terminal', ends: ['success'], requires: ['inventory'], lower: lowerDeliver },
  // (where a job is taken: its giver's place; its quest begins and its legs open)
  offer: { role: 'emitter', lower: lowerOffer },
  // (a job offered by phone, by a giver already met, when the one before it is done)
  call: { role: 'emitter', lower: lowerCall },
  // (a job given by a phone app, subscribed to and taken on the phone: no one to meet)
  task: { role: 'emitter', lower: lowerTask },
  // (a driving job in a city vehicle, from its depot and back: gameworld/jobsified.js)
  shift: { role: 'emitter', requires: ['inventory'], lower: lowerShift },
  // (a faction joined where its contact stands; its board's posting, finished by an act done)
  join: { role: 'emitter', lower: lowerJoin },
  act: { role: 'emitter', lower: lowerAct },
  // (THE LAW, gameworld/law.js: the wanted level, raised by mayhem, its police coming star by star; game/law-mechanics.js)
  wanted: { role: 'emitter', lower: lowerWanted },
  // (the street's health: blows off it, mended when quiet, WASTED at none; game/vitals-mechanics.js)
  vitals: { role: 'emitter', lower: lowerVitals },
  // (the city's shops: a respray that loses the law, a gun shop's rounds; game/shop-mechanics.js)
  respray: { role: 'emitter', requires: ['inventory'], lower: lowerRespray },
  gunshop: { role: 'emitter', requires: ['inventory'], lower: lowerGunshop },
  // (a forger's papers: a licence a driving job may ask for, gameworld/jobsified.js `licence`)
  forger: { role: 'emitter', requires: ['inventory'], lower: lowerForger },
  // (a constituent's infra request: a work order, its material from the yard, its spots fixed; game/request-mechanics.js)
  request: { role: 'emitter', requires: ['inventory'], lower: lowerRequest },
  // (a mover's house emptied into the truck: each piece carried out counted, the truck full paid; game/movers-mechanics.js)
  movers: { role: 'emitter', requires: ['inventory'], lower: lowerMovers },
  // (a story mission: a job with ways to fail, started again after; game/mission-mechanics.js)
  mission: { role: 'emitter', lower: lowerMission },

  // the PARTY carried (an emitter): the battle party of play.rpg (playscape/rpg) goes from level to level in a party
  // slice: each member's level, xp, hp, mp, class, class ranks and points, and the skills learned (the kernel's save:
  // numbers only). The level's rpg channel loads the roster as it starts, and puts each changed number back as a
  // setStat after every fight, class switch, skill bought and rest
  // a BOARD battle (a terminal): the level is a tactics battle on its own ground (its `board.battle`, board/), won and
  // lost where the board page says so on the bus (board-won; board-lost, or a draw at the turn cap)
  // `exit`: the way the level is left when won (a map game's: back to its epoch's map)
  board: {
    role: 'terminal', ends: ['success', 'fail'], requires: [],
    lower(p) {
      const won = { end: 'success', ...(typeof p.exit === 'string' && p.exit ? { exit: p.exit } : {}) };
      return { on: { 'board-won': won, 'board-lost': { end: 'fail' }, 'board-draw': { end: 'fail' } } };
    },
  },

  // an epoch's MAP (a terminal): the level is the map a tactics game is travelled from (board/board-map.js); choosing a
  // dot leaves it by that dot's exit (map-go:<dot> on the bus), the game travelling to the dot's level. It reads which
  // levels are cleared from the progression slice (`slice`), so the roads open as the story moves.
  map: {
    role: 'terminal', ends: ['success'], requires: [],
    lower(p, ctx) {
      const dots = Array.isArray(p.dots) ? p.dots.filter((d) => typeof d === 'string' && d) : [];
      if (!dots.length) throw new Error(`map[${ctx.i}]: dots are the ids of the map's dots, each a way out`);
      const slice = ctx.resolve('progression', p.slice, `map[${ctx.i}]`);
      return { on: Object.fromEntries(dots.map((d) => [`map-go:${d}`, { end: 'success', exit: d }])), consumes: [{ slice }], world: { vars: { 'map-ready': 1 } } };
    },
  },

  party: {
    role: 'emitter', requires: ['party'],
    lower(p, ctx) {
      const slice = ctx.resolve('party', p.slice, `party[${ctx.i}]`);
      return { produces: [{ type: 'setStat', slice }, { type: 'rename', slice }], consumes: [{ slice }], party: { slice } };
    },
  },

  // the RUN (a terminal): an endless runner's (worlds/controllable/runner.js), scored off its bus: ten metres a `run`,
  // a coin a `coin`; the distance, the coins and the score shown, the best kept. With `distance` (metres) reaching it
  // wins and a crash fails; without, the run is endless and its crash ends it, the score its result.
  runner: {
    role: 'terminal', ends: ['success', 'fail'], requires: [],
    lower(p, ctx) {
      const goal = p.distance === undefined ? null : p.distance;
      if (goal !== null && !(Number.isInteger(goal) && goal >= 10)) throw new Error(`runner[${ctx.i}]: distance is the metres a run is won at, a whole number of 10 or more (or leave it out: endless)`);
      const coin = Number.isFinite(p.coin) ? p.coin : 25, metres = Number.isFinite(p.metres) ? p.metres : 10;
      return {
        world: {
          vars: { distance: 0, coins: 0, score: 0 },
          reactions: [
            { on: 'runner:run', do: 'inc', var: 'distance', by: 10 },
            { on: 'runner:run', do: 'inc', var: 'score', by: metres },
            { on: 'runner:coin', do: 'inc', var: 'coins', by: 1 },
            { on: 'runner:coin', do: 'inc', var: 'score', by: coin },
          ],
          ...(goal !== null ? { watches: [{ type: 'run-won', when: { var: 'distance', gte: goal } }] } : {}),
          hud: [{ var: 'score', label: 'Score', as: 'counter' }, { var: 'distance', label: 'Metres' }, { var: 'coins', label: 'Coins' }],
        },
        on: goal !== null ? { 'run-won': { end: 'success' }, 'runner:crash': { end: 'fail' } } : { 'runner:crash': { end: 'success' } },
        keep: [{ var: 'score', label: 'Score', best: 'high' }, { var: 'distance', label: 'Distance', best: 'high' }],
      };
    },
  },

  // a SCORE (an emitter): a var the level counts up, shown, and kept: the shell remembers the best (`best: 'high'`, or
  // 'low' for a count to keep down). `points` scores bus events: [{ on: '<event>', by?: 1 }].
  score: {
    role: 'emitter', requires: [],
    lower(p, ctx) {
      const v = typeof p.var === 'string' && /^[a-z][a-z0-9_-]{0,31}$/.test(p.var) ? p.var : 'score';
      const label = typeof p.label === 'string' && p.label ? p.label : 'Score';
      const best = p.best === 'low' ? 'low' : 'high';
      const points = Array.isArray(p.points) ? p.points : [];
      if (!points.every((x) => x && typeof x.on === 'string' && x.on)) throw new Error(`score[${ctx.i}]: points are [{ on: '<bus event>', by?: n }]`);
      return {
        world: {
          vars: { [v]: 0 },
          reactions: points.map((x) => ({ on: x.on, ...(x.match ? { match: x.match } : {}), do: 'inc', var: v, by: Number.isFinite(x.by) ? x.by : 1 })),
          hud: [{ var: v, label, as: 'counter' }],
        },
        keep: [{ var: v, label, best }],
      };
    },
  },

  // FRAGS (a terminal): a deathmatch. The player and `rivals` (the others' ids, each a character with hp) are contenders;
  // a fall is credited to whoever hit the fallen last (its hit:<id>'s `by`), said on the bus as `kill { killer,
  // victim }`, and the fallen comes back `respawn` seconds later at the one of `spawns` farthest from the living (the
  // cast's `among`), guarded `guard` seconds (2; 0: none) or until it fires. The player's hp is the level's (`hp`, `hits` a hit): at 0 it falls as the others
  // do (the cast's kill holds it), back with full hp. First to `frags` wins it (the player: `frags:won`; anyone else:
  // `frags:lost`); with `seconds`, the clock ends it too and the place decides (`win` or better wins). The place is the
  // laps rivals' lead: one more than the contenders strictly ahead, a tie to whoever got there first. Its frags and
  // place are kept. Lowers to vars, guarded reactions, watches, a timer, a sequence per contender and the cast's kill
  // and spawn: every verb Godot's bus performs. `damage: true`: the player's hp takes each round's own damage (a web
  // round's: Godot's hits say none).
  // TEAMS (`teams: { <name>: [ids], <name>: [ids] }`, two of them, every contender in one): a fall counts for the
  // felling side only when it felled the other side (a teammate's hit is never credited); the first SIDE to `frags`
  // wins; at the horn the side ahead wins (a tie is lost); each side comes back at its own spawns (`spawns` keyed by
  // side) or the shared ones. Kept: the player's frags and its side's.
  frags: {
    role: 'terminal', ends: ['success', 'fail'], requires: [],
    lower(p, ctx) {
      const i = ctx.i, P = ctx.player;
      const who = Array.isArray(p.rivals) ? p.rivals.filter((w) => typeof w === 'string' && w && w !== P) : [];
      if (!who.length || new Set(who).size !== who.length) throw new Error(`frags[${i}]: needs rivals: ['<id>', …], the others in the match (characters with hp), each once`);
      const frags = Number.isInteger(p.frags) && p.frags >= 1 ? p.frags : 10;
      if (p.frags !== undefined && p.frags !== frags) throw new Error(`frags[${i}]: frags is the limit that wins, a whole number from 1`);
      const seconds = p.seconds === undefined ? null : Number.isInteger(p.seconds) && p.seconds >= 10 ? p.seconds : NaN;
      if (Number.isNaN(seconds)) throw new Error(`frags[${i}]: seconds is the time limit, a whole number from 10`);
      const respawn = p.respawn === undefined ? 3 : Number.isFinite(p.respawn) && p.respawn >= 0 ? p.respawn : NaN;
      if (Number.isNaN(respawn)) throw new Error(`frags[${i}]: respawn is the seconds the fallen lie, 0 or more`);
      // the sides (two), each contender in one
      let side = null, sides = null;
      if (p.teams !== undefined) {
        const T = sidesOf(p.teams, P, who), names = T && typeof T === 'object' && !Array.isArray(T) ? Object.keys(T) : [];
        const all = [P, ...who], listed = names.flatMap((k) => (Array.isArray(T[k]) ? T[k] : [null]));
        if (names.length !== 2 || listed.length !== all.length || new Set(listed).size !== listed.length || !all.every((c) => listed.includes(c))) throw new Error(`frags[${i}]: teams are two sides { <name>: ['<id>', …], <name>: […] }, the player and every rival in one, once`);
        sides = names; side = Object.fromEntries(names.flatMap((k) => T[k].map((c) => [c, k])));
      }
      // SEATS (a level with seats, docs/local-multiplayer-principles.md): every seat a contender as the player is, its own
      // hp (`hp:<n>`), its fall, its frags in its corner. Co-op, the seats are the player's own side (none frags another);
      // against each other (ctx.seatContest versus, free-for-all, teams), each is a foe to the rest (teams: two sides, the
      // odd seats the player's and the even the other's). With sides (a team deathmatch's) seats against each other join
      // them so, the odd the player's (gameworld/levels.js seatPart lays their teams the same way).
      const S = seated(ctx) ? ctx.seats.slice(0, 3) : [], seatN = (c) => S.indexOf(c) + 2, against = !!ctx.seatContest;
      const twoSides = ctx.seatContest === 'teams';
      if (side && S.length) S.forEach((c) => { side[c] = !against || seatN(c) % 2 ? side[P] : sides.find((k) => k !== side[P]); });
      const spawnList = (L) => Array.isArray(L) && L.every((s) => Array.isArray(s) && s.length >= 2 && s.every(Number.isFinite));
      const spawns = Array.isArray(p.spawns) ? p.spawns : [], spawnsOf = sides && p.spawns && !Array.isArray(p.spawns) ? p.spawns : null;
      if (spawnsOf ? !sides.every((k) => spawnList(spawnsOf[k])) : !spawnList(spawns)) throw new Error(`frags[${i}]: spawns are [[x, y, z?], …], where the fallen come back${sides ? ' (or { <side>: [[x, y, z?], …] } per side)' : ''}`);
      const guard = p.guard === undefined ? 2 : Number.isFinite(p.guard) && p.guard >= 0 ? p.guard : NaN;
      if (Number.isNaN(guard)) throw new Error(`frags[${i}]: guard is the seconds a body back on its feet is not hurt, 0 or more`);
      const hp = Number.isFinite(p.hp) && p.hp > 0 ? p.hp : 100, hits = Number.isFinite(p.hits) && p.hits > 0 ? p.hits : 10;
      const C = [P, ...S, ...who], n = C.length, win = Number.isInteger(p.win) && p.win >= 1 ? Math.min(p.win, n) : 1;
      // (no sides: the seats' own relation, co-op allies or each against each; teams, odd with odd)
      const ally = (a, c) => !side && (S.includes(a) || a === P) && (S.includes(c) || c === P) && (!against || (twoSides && (a === P ? 1 : seatN(a)) % 2 === (c === P ? 1 : seatN(c)) % 2));
      const team = (k) => `__team_${i}_${k}`, frag = (c) => `__frag_${i}_${c}`, last = (c) => `__lh_${i}_${c}`, fell = (c) => `__fell_${i}_${c}`, rise = (c) => `__rise_${i}_${c}`;
      const tlead = `__tlead_${i}`, over = `__frags_over_${i}`, place = `__place_${i}`, clock = `__frags_t_${i}`, deaths = `__deaths_${i}`, mine = `__pf_${i}`, live = { var: over, eq: 0 };
      const world = { vars: { hp, [over]: 0, [place]: 1, [deaths]: 0, ...(S.length ? { [`__winner_${i}`]: 0 } : {}) }, reactions: [], watches: [], sequences: [], timers: [], hud: [] };
      C.forEach((c) => {
        Object.assign(world.vars, { [frag(c)]: 0, [last(c)]: 0 });
        // who hit it last (0: nobody since it last came back); with sides, only the other side's hits count
        const foe = (a) => a !== c && (!side || side[a] !== side[c]) && !ally(a, c);
        C.forEach((a, j) => { if (foe(a)) world.reactions.push({ on: `hit:${c}`, match: { by: a }, do: 'set', var: last(c), to: j + 1 }); });
        // its fall, credited to the last hitter, said as a kill (and counted for the hitter's side)
        C.forEach((a, j) => {
          if (!foe(a)) return;
          const got = { var: last(c), eq: j + 1 };
          world.reactions.push(
            { on: fell(c), if: got, do: 'inc', var: frag(a), by: 1 },
            { on: fell(c), if: got, do: 'emit', type: 'kill', killer: a, victim: c },
            ...(side ? [{ on: fell(c), if: got, do: 'inc', var: team(side[a]), by: 1 }, { on: fell(c), if: got, do: 'inc', var: tlead, by: side[a] === side[P] ? 1 : -1 }] : []),
            { on: fell(c), if: got, do: 'emit', type: a === P ? mine : S.includes(a) ? `__sf_${i}_${a}` : `__bf_${i}_${a}` },
          );
        });
        world.reactions.push({ on: fell(c), do: 'set', var: last(c), to: 0 });
        // back after its time, at the spawn farthest from the living (none: where it lies), fresh (the loadout it was minted
        // with, rounds full) and guarded
        world.sequences.push({ id: `__respawn_${i}_${c}`, trigger: { on: fell(c) }, steps: [{ await: { timer: respawn } }, { do: 'emit', type: rise(c) }] });
        const own = spawnsOf ? spawnsOf[side[c]] : spawns;
        world.reactions.push({ on: rise(c), do: 'ctrl', op: 'spawn', who: c, ...(own.length ? { among: own.map((s) => s.slice(0, 3)) } : {}), fresh: true, ...(guard ? { guard } : {}) });
        // the limit (a side's, with sides)
        if (!side) {
          world.watches.push({ type: `__top_${i}_${c}`, when: { var: frag(c), gte: frags } });
          world.reactions.push({ on: `__top_${i}_${c}`, if: live, do: 'emit', type: c === P || S.includes(c) ? 'frags:won' : 'frags:lost' });
          // (seats: who won it, the seat's number, for the results)
          if (S.length && (c === P || S.includes(c))) world.reactions.push({ on: `__top_${i}_${c}`, if: live, do: 'set', var: `__winner_${i}`, to: c === P ? 1 : seatN(c) });
        }
      });
      if (sides) sides.forEach((k) => {
        world.vars[team(k)] = 0;
        world.watches.push({ type: `__ttop_${i}_${k}`, when: { var: team(k), gte: frags } });
        // (a side a seat plays on wins it for the couch, the side named; a side of bots alone, lost)
        const ours = k === side[P] || S.some((c) => side[c] === k);
        world.reactions.push({ on: `__ttop_${i}_${k}`, if: live, do: 'emit', type: ours ? 'frags:won' : 'frags:lost' });
        // (seats: which side won it, 1 the player's, 2 the other, for the results)
        if (S.length) world.reactions.push({ on: `__ttop_${i}_${k}`, if: live, do: 'set', var: `__winner_${i}`, to: k === side[P] ? 1 : 2 });
      });
      // the others fall as the cast says (their hp ran out); the player when the level's hp does, held down by the cast
      who.forEach((c) => world.reactions.push({ on: 'down', match: { entity: c }, do: 'emit', type: fell(c) }));
      world.watches.push({ type: fell(P), when: { var: 'hp', lte: 0 } });
      // the player's hp: a flat `hits` a hit, or (`damage: true`) what each round dealt (the hit fact's `harm`, a head
      // hit's included: combat-ranged.js); a hit that says no damage then costs none
      // `armor` (with damage): the level's `armor` takes whole rounds while it lasts, then the hp does
      const armored = p.damage === true && p.armor !== undefined && p.armor !== false;
      const harm = armored
        ? [...['0', '1'].flatMap((h) => [
          { on: `hit:${P}`, match: { head: h }, if: { var: 'armor', gt: 0 }, do: 'emit', type: `__armored_${i}`, harm: 'event.harm' },
          { on: `hit:${P}`, match: { head: h }, if: { var: 'armor', lte: 0 }, do: 'emit', type: `__bare_${i}`, harm: 'event.harm' },
        ]),
        { on: `__armored_${i}`, if: live, do: 'inc', var: 'armor', by: 'event.harm', min: 0 },
        { on: `__bare_${i}`, if: live, do: 'inc', var: 'hp', by: 'event.harm', min: 0 }]
        : p.damage === true
          ? ['0', '1'].map((h) => ({ on: `hit:${P}`, match: { head: h }, if: live, do: 'inc', var: 'hp', by: 'event.harm', min: 0 }))
          : [{ on: `hit:${P}`, if: live, do: 'inc', var: 'hp', by: -hits, min: 0 }];
      if (armored) { world.vars.armor = 0; world.hud.push({ var: 'armor', label: 'Armor' }); }
      world.reactions.push(
        ...harm,
        { on: fell(P), do: 'ctrl', op: 'kill', who: P },
        { on: fell(P), do: 'inc', var: deaths, by: 1 },
        ...(armored ? [{ on: fell(P), do: 'set', var: 'armor', to: 0 }] : []),
        { on: rise(P), do: 'set', var: 'hp', to: hp },
      );
      // each seat as the player: its hp (a flat `hits` a hit, or what each round dealt), its fall when it runs out, felled
      // by the cast and its hp whole when it rises; its hp and frags in its corner, in its colour
      S.forEach((c) => {
        const k = seatN(c), v = `hp:${k}`, at = { slot: seatCorner(ctx, k), color: SEAT_COLORS[k - 1] };
        world.vars[v] = hp;
        world.watches.push({ type: fell(c), when: { var: v, lte: 0 } });
        world.reactions.push(
          ...(p.damage === true ? ['0', '1'].map((h) => ({ on: `hit:${c}`, match: { head: h }, if: live, do: 'inc', var: v, by: 'event.harm', min: 0 })) : [{ on: `hit:${c}`, if: live, do: 'inc', var: v, by: -hits, min: 0 }]),
          { on: fell(c), do: 'ctrl', op: 'kill', who: c },
          { on: rise(c), do: 'set', var: v, to: hp },
        );
        world.hud.push({ var: v, label: `${SEAT_LABELS[k - 1]} HP`, ...at }, { var: frag(c), label: `${SEAT_LABELS[k - 1]} frags`, as: 'counter', ...(side ? {} : { max: frags }), ...at });
      });
      // the place: per other, the lead (the player's frags less its own) and an ahead flag (laps' rivals); with sides,
      // the side's lead over the other (`__tlead_<i>`) decides instead
      if (side) world.vars[tlead] = 0;
      if (!side) who.forEach((c) => {
        const lead = `__lead_${i}_${c}`, ahead = `__ahead_${i}_${c}`, gets = `__gets_${i}_${c}`, falls = `__falls_${i}_${c}`;
        Object.assign(world.vars, { [lead]: 0, [ahead]: 0 });
        world.reactions.push(
          { on: `__bf_${i}_${c}`, do: 'inc', var: lead, by: -1 },
          { on: `__bf_${i}_${c}`, if: { var: lead, lt: 0 }, do: 'emit', type: gets },
          { on: gets, if: { var: ahead, eq: 0 }, do: 'inc', var: place, by: 1 },
          { on: gets, if: { var: ahead, eq: 0 }, do: 'set', var: ahead, to: 1 },
          { on: mine, do: 'inc', var: lead, by: 1 },
          { on: mine, if: { var: lead, gt: 0 }, do: 'emit', type: falls },
          { on: falls, if: { var: ahead, eq: 1 }, do: 'inc', var: place, by: -1 },
          { on: falls, if: { var: ahead, eq: 1 }, do: 'set', var: ahead, to: 0 },
        );
      });
      // the clock: at the horn the place decides
      if (seconds) {
        world.vars[clock] = seconds;
        world.timers.push({ every: 1, emit: { type: `__frags_sec_${i}` }, while: live });
        world.reactions.push({ on: `__frags_sec_${i}`, do: 'inc', var: clock, by: -1, min: 0 });
        world.watches.push({ type: `__horn_${i}`, when: { var: clock, lte: 0 } });
        world.reactions.push(...(side ? [
          { on: `__horn_${i}`, if: { var: tlead, gt: 0 }, do: 'emit', type: 'frags:won' },
          { on: `__horn_${i}`, if: { var: tlead, lte: 0 }, do: 'emit', type: 'frags:lost' },
        ] : [
          { on: `__horn_${i}`, if: { var: place, lte: win }, do: 'emit', type: 'frags:won' },
          { on: `__horn_${i}`, if: { var: place, gt: win }, do: 'emit', type: 'frags:lost' },
        ]));
        world.hud.push({ var: clock, label: 'Time', as: 'clock' });
      }
      world.reactions.push({ on: 'frags:won', do: 'set', var: over, to: 1 }, { on: 'frags:lost', do: 'set', var: over, to: 1 });
      world.hud.push(
        { var: 'hp', label: 'HP' },
        { var: frag(P), label: 'Frags', as: 'counter', ...(side ? {} : { max: frags }) },
        ...(side ? [{ var: team(side[P]), label: 'Ours', as: 'counter', max: frags }, { var: team(sides.find((k) => k !== side[P])), label: 'Theirs', as: 'counter', max: frags }]
          : [{ var: place, label: 'Place', as: 'counter', max: n }]),
        { on: mine, text: 'Frag!', as: 'toast', ttl: 1 },
        { on: fell(P), text: 'Fragged', as: 'toast', ttl: Math.max(1, respawn) },
      );
      return {
        world,
        on: { 'frags:won': { end: 'success' }, 'frags:lost': { end: 'fail' } },
        keep: [{ var: frag(P), label: 'Frags', best: 'high' }, side ? { var: team(side[P]), label: 'Side', best: 'high' } : { var: place, label: 'Place', best: 'low' }],
      };
    },
  },

  // MASH (a terminal, docs/local-multiplayer-principles.md principle 12): a contest read over a window of every seat's
  // presses, a pure function of them: for `seconds` (10) each seat's fresh presses (the page's `press:<n>`, its jump or
  // A) are counted, each in its corner in its colour, the window's clock between; at the horn the most wins (kept as
  // `__mash_winner_<i>`: the seat's number, 0 a draw). `to`: a race to that count, the first to it the winner, the
  // window shut at once. Without seats it is the player's alone: a count against the clock, or to break free. No
  // physics, no camera.
  mash: {
    role: 'terminal', ends: ['success'], requires: [],
    lower(p, ctx) {
      const i = ctx.i;
      const seconds = p.seconds === undefined ? 10 : Number.isInteger(p.seconds) && p.seconds >= 1 ? p.seconds : NaN;
      if (Number.isNaN(seconds)) throw new Error(`mash[${i}]: seconds is the window, a whole number from 1`);
      const to = p.to === undefined ? null : Number.isInteger(p.to) && p.to >= 1 ? p.to : NaN;
      if (Number.isNaN(to)) throw new Error(`mash[${i}]: to is the count a race runs to, a whole number from 1`);
      const n = 1 + (seated(ctx) ? ctx.seats.slice(0, 3).length : 0), ks = Array.from({ length: n }, (_, k) => k + 1), count = (k) => `presses:${k}`;
      const open = `__mash_open_${i}`, clock = `__mash_t_${i}`, winner = `__mash_winner_${i}`, horn = `__mash_horn_${i}`, live = { var: open, eq: 1 };
      const world = { vars: { [open]: 1, [clock]: seconds, [winner]: 0 }, reactions: [], watches: [], timers: [], hud: [] };
      for (const k of ks) {
        world.vars[count(k)] = 0;
        world.reactions.push({ on: `press:${k}`, if: live, do: 'inc', var: count(k), by: 1 });
        world.hud.push({ var: count(k), label: SEAT_LABELS[k - 1], as: 'counter', slot: seatCorner(ctx, k), color: SEAT_COLORS[k - 1] });
        if (to) {
          const got = `__mash_to_${i}_${k}`;
          world.watches.push({ type: got, when: { var: count(k), gte: to } });
          world.reactions.push({ on: got, if: live, do: 'set', var: winner, to: k }, { on: got, if: live, do: 'emit', type: 'mash:end' }, { on: got, do: 'set', var: open, to: 0 });
        }
      }
      world.timers.push({ every: 1, emit: { type: `__mash_sec_${i}` }, while: live });
      world.reactions.push({ on: `__mash_sec_${i}`, do: 'inc', var: clock, by: -1, min: 0 });
      world.watches.push({ type: horn, when: { var: clock, lte: 0 } });
      world.reactions.push(
        { on: horn, if: live, do: 'argmax', of: ks.map(count), var: winner },
        { on: horn, if: live, do: 'emit', type: 'mash:end' },
        { on: horn, do: 'set', var: open, to: 0 },
      );
      world.hud.push({ var: clock, label: 'Time', as: 'clock' }, { on: 'mash:end', text: 'Time!', as: 'toast', ttl: 2 });
      return { world, emits: ['mash:end'], on: { 'mash:end': { end: 'success' } } };
    },
  },

  // CONTROL (a terminal): a point two sides fight over (`teams`, as frags' sides). Every second the side alone on it (a
  // ring `radius` round `at`, its standing bodies: a fallen one holds nothing) scores one; contested (both there) or
  // empty, nobody does. The first side to `hold` seconds wins it (the player's: `control:won`; the other's:
  // `control:lost`). Lowers to a zone per contender, counts and flags, a timer and watches. Kept: the player's side's seconds on the point.
  control: {
    role: 'terminal', ends: ['success', 'fail'], requires: [],
    lower(p, ctx) {
      const i = ctx.i, P = ctx.player; let T = sidesOf(p.teams, P); const names = T && typeof T === 'object' && !Array.isArray(T) ? Object.keys(T) : [];
      const all = names.flatMap((k) => (Array.isArray(T[k]) ? T[k] : [null]));
      if (names.length !== 2 || !all.every((c) => typeof c === 'string' && c) || new Set(all).size !== all.length || !all.includes(P)) throw new Error(`control[${i}]: teams are two sides { <name>: ['<id>', …], <name>: […] }, the player in one, each id once`);
      if (!(Array.isArray(p.at) && p.at.length >= 2 && p.at.every(Number.isFinite))) throw new Error(`control[${i}]: at is the point, [x, y, z?]`);
      const radius = p.radius === undefined ? 4 : Number.isFinite(p.radius) && p.radius > 0 ? p.radius : NaN;
      const hold = p.hold === undefined ? 60 : Number.isInteger(p.hold) && p.hold >= 5 ? p.hold : NaN;
      if (Number.isNaN(radius) || Number.isNaN(hold)) throw new Error(`control[${i}]: radius is the point's reach in metres (4), hold the seconds on it that win (60, from 5)`);
      const at = [p.at[0], p.at[1], p.at[2] ?? 0], mineSide = names.find((k) => T[k].includes(P)), other = (k) => names.find((x) => x !== k);
      // SEATS (a level with seats, 11-28): each on a side as frags lays it, co-op the player's, against each other the odd
      // seats the player's and the even the other's; on the point as the player is. A side a seat holds wins it for the couch
      const S = seated(ctx) ? ctx.seats.slice(0, 3) : [];
      if (S.length) { const T2 = Object.fromEntries(names.map((k) => [k, [...T[k]]])); S.forEach((c, k) => T2[!ctx.seatContest || (k + 2) % 2 ? mineSide : other(mineSide)].push(c)); T = T2; }
      const couch = (k) => k === mineSide || S.some((c) => T[k].includes(c));
      const n = (k) => `__cpn_${i}_${k}`, sc = (k) => `__cps_${i}_${k}`, inn = (c) => `__cpin_${i}_${c}`, over = `__cp_over_${i}`, live = { var: over, eq: 0 }, tick = `__cp_tick_${i}`;
      const world = { vars: { [over]: 0, ...(S.length ? { [`__cp_winner_${i}`]: 0 } : {}) }, sources: [], reactions: [], watches: [], timers: [], entities: [{ id: `cp_${i}`, on: true, position: at }], hud: [] };
      names.forEach((k) => {
        Object.assign(world.vars, { [n(k)]: 0, [sc(k)]: 0 });
        T[k].forEach((c) => {
          const zone = `cp_${i}_${c}`, flag = inn(c);
          world.vars[flag] = 0;
          world.sources.push({ type: 'zone', zone, at, radius, planar: true, watch: c });
          world.reactions.push(
            { on: 'enter', match: { zone }, if: { var: flag, eq: 0 }, do: 'inc', var: n(k), by: 1 },
            { on: 'enter', match: { zone }, do: 'set', var: flag, to: 1 },
            { on: 'exit', match: { zone }, if: { var: flag, eq: 1 }, do: 'inc', var: n(k), by: -1 },
            { on: 'exit', match: { zone }, do: 'set', var: flag, to: 0 },
            { on: 'down', match: { entity: c }, if: { var: flag, eq: 1 }, do: 'inc', var: n(k), by: -1 },
            { on: 'down', match: { entity: c }, do: 'set', var: flag, to: 0 },
          );
        });
        // a second on the point: the other side none there, this side some
        world.reactions.push(
          { on: tick, if: { var: n(other(k)), eq: 0 }, do: 'emit', type: `__cpa_${i}_${k}` },
          { on: `__cpa_${i}_${k}`, if: { var: n(k), gt: 0 }, do: 'inc', var: sc(k), by: 1 },
        );
        world.watches.push({ type: `__cpw_${i}_${k}`, when: { var: sc(k), gte: hold } });
        world.reactions.push({ on: `__cpw_${i}_${k}`, if: live, do: 'emit', type: couch(k) ? 'control:won' : 'control:lost' });
        if (S.length) world.reactions.push({ on: `__cpw_${i}_${k}`, if: live, do: 'set', var: `__cp_winner_${i}`, to: k === mineSide ? 1 : 2 });
      });
      world.timers.push({ every: 1, emit: { type: tick }, while: live });
      world.reactions.push({ on: 'control:won', do: 'set', var: over, to: 1 }, { on: 'control:lost', do: 'set', var: over, to: 1 });
      world.hud.push({ var: sc(mineSide), label: 'Point (ours)', as: 'counter', max: hold }, { var: sc(other(mineSide)), label: 'Point (theirs)', as: 'counter', max: hold });
      return { world, on: { 'control:won': { end: 'success' }, 'control:lost': { end: 'fail' } }, keep: [{ var: sc(mineSide), label: 'Held', best: 'high' }] };
    },
  },

  // REGEN (an emitter): the player's hp comes back once it has gone `after` seconds unhurt, `rate` hp a second, to `max`.
  // A body at 0 does not mend (a match's fall is its own).
  regen: {
    role: 'emitter', requires: [],
    lower(p, ctx) {
      const i = ctx.i, calm = `__calm_${i}`, tick = `__regen_tick_${i}`, step = 0.25;
      const after = Number.isFinite(p.after) && p.after >= 0 ? p.after : 4, rate = Number.isFinite(p.rate) && p.rate > 0 ? p.rate : 20, max = Number.isFinite(p.max) && p.max > 0 ? p.max : 100;
      return {
        world: {
          vars: { [calm]: 0 },
          timers: [{ every: step, emit: { type: tick } }],
          reactions: [
            { on: tick, do: 'inc', var: calm, by: step },
            { on: `hit:${ctx.player}`, do: 'set', var: calm, to: 0 },
            // (a reaction's guard is one predicate: the second rides an event of its own)
            { on: tick, if: { var: calm, gte: after }, do: 'emit', type: `__regen_due_${i}` },
            { on: `__regen_due_${i}`, if: { var: 'hp', gt: 0 }, do: 'inc', var: 'hp', by: rate * step, max },
          ],
        },
      };
    },
  },

  // ABILITIES (an emitter): the player's kit on its keys, each on its cooldown, on the bus.
  //   heal       { key ('q'), amount (50), cooldown (10), max (100) }   hp back, at once
  //   ultimate   { key ('x'), per (5), rivals: [ids], for (6), max }    charged by every hit the player lands on a rival
  //              (`per` a hit, to 100); spent, it puts the player in OVERDRIVE (the cast's status: its rounds hit harder,
  //              combat-ranged.js) for `for` seconds and fills its hp
  // Every key press is `ability:<name>`; a spent one is `ability:<name>:used`.
  abilities: {
    role: 'emitter', requires: [],
    lower(p, ctx) {
      const i = ctx.i, P = ctx.player, world = { vars: {}, reactions: [], timers: [], inputs: [], hud: [] };
      const tick = `__ab_tick_${i}`, step = 0.5;
      if (!p.heal && !p.ultimate) throw new Error(`abilities[${i}]: name a heal { key?, amount?, cooldown? } or an ultimate { key?, per?, rivals, for? }`);
      world.timers.push({ every: step, emit: { type: tick } });
      if (p.heal) {
        const H = p.heal === true ? {} : p.heal, cd = `__cd_heal_${i}`, key = H.key ?? 'q', amount = H.amount ?? 50, cool = H.cooldown ?? 10, max = H.max ?? 100;
        world.vars[cd] = 0;
        world.inputs.push({ on: 'key', key, once: true, emit: { type: 'ability:heal' } });
        world.reactions.push(
          { on: 'ability:heal', if: { var: cd, lte: 0 }, do: 'emit', type: `__heal_ready_${i}` },
          { on: `__heal_ready_${i}`, if: { var: 'hp', gt: 0 }, do: 'emit', type: 'ability:heal:used' },
          { on: 'ability:heal:used', do: 'inc', var: 'hp', by: amount, max },
          { on: 'ability:heal:used', do: 'set', var: cd, to: cool },
          { on: tick, do: 'inc', var: cd, by: -step, min: 0 },
        );
        world.hud.push({ var: cd, label: `Heal (${key.toUpperCase()})`, as: 'counter' });
      }
      if (p.ultimate) {
        const U = p.ultimate, ult = `__ult_${i}`, key = U.key ?? 'x', per = U.per ?? 5, dur = U.for ?? 6, max = U.max ?? 100;
        const rivals = Array.isArray(U.rivals) ? U.rivals : [];
        if (!rivals.length) throw new Error(`abilities[${i}].ultimate: rivals: ['<id>', …], whose hits charge it`);
        world.vars[ult] = 0;
        world.inputs.push({ on: 'key', key, once: true, emit: { type: 'ability:ultimate' } });
        for (const r of rivals) world.reactions.push({ on: `hit:${r}`, match: { by: P }, do: 'inc', var: ult, by: per, max: 100 });
        world.reactions.push(
          { on: 'ability:ultimate', if: { var: ult, gte: 100 }, do: 'emit', type: `__ult_ready_${i}` },
          { on: `__ult_ready_${i}`, if: { var: 'hp', gt: 0 }, do: 'emit', type: 'ability:ultimate:used' },
          { on: 'ability:ultimate:used', do: 'set', var: ult, to: 0 },
          { on: 'ability:ultimate:used', do: 'set', var: 'hp', to: max },
          { on: 'ability:ultimate:used', do: 'ctrl', op: 'status', who: P, is: 'overdrive', for: dur },
        );
        world.hud.push({ var: ult, label: `Ultimate (${key.toUpperCase()})`, as: 'bar', max: 100 }, { on: 'ability:ultimate:used', text: 'Overdrive!', as: 'toast', ttl: 1.5 });
      }
      return { world };
    },
  },

  // THE ESCAPE ROOM (a terminal): held in until its locks open, each by a key found inside or a step on the bus; its way
  // out sealed until then (game/escape-room.js, its names recipe-derived for the handoff)
  'escape-room': { role: 'terminal', ends: ['success'], requires: [], lower: lowerEscapeRoom },
  // WORK (a terminal, game/work-mechanics.js): a Shovels & Buckets card played on the level: crates, stations worked by
  // standing at them (progress kept when left), what runs alone and burns if left, orders at a hand-in, the bell
  work: { role: 'terminal', ends: ['success', 'fail'], requires: [], lower: lowerWork },
};

// (a mechanic whose hp is the player's body's own, `of: 'body'`: the only value it takes)
function ofBody(p, ctx, kind) {
  if (p.of === undefined) return false;
  if (p.of !== 'body') throw new Error(`${kind}[${ctx.i}]: of is 'body' (the player's body's own hp, the stats' hp), or absent (the level's hp)`);
  return true;
}

export const MECHANIC_KINDS = Object.keys(MECHANICS);
// what a supply gives
export const SUPPLIES = Object.freeze(['health', 'ammo', 'armor', 'overdrive']);
export const TERMINAL_KINDS = MECHANIC_KINDS.filter((k) => MECHANICS[k].role === 'terminal');

export function lowerMechanic(kind, params, ctx) {
  const def = MECHANICS[kind];
  if (!def) throw new Error(`unknown mechanic '${kind}'. Known: ${MECHANIC_KINDS.join(', ')}`);
  const errors = [];
  const cx = {
    i: ctx.i != null ? ctx.i : 0,
    player: (ctx && ctx.player) || 'player',
    spawn: (ctx && ctx.spawn) || [0, 0, 2],
    storeSchema: ctx && ctx.storeSchema,
    hints: (ctx && ctx.hints) || {},
    ...(ctx && Array.isArray(ctx.seats) && ctx.seats.length ? { seats: ctx.seats } : {}),
    ...(ctx && ctx.seatLives === true ? { seatLives: true } : {}),
    ...(ctx && typeof ctx.seatContest === 'string' ? { seatContest: ctx.seatContest } : {}),
    ...(ctx && ctx.seatSplit === true ? { seatSplit: true } : {}),
    resolve(reqKind, named, where) {
      const r = resolveSlice(ctx && ctx.storeSchema, reqKind, named, where);
      if (r.error) { errors.push(r.error); return null; }
      return r.name;
    },
  };
  const out = def.lower(params || {}, cx);
  return { kind, role: def.role, ends: def.ends || null, requires: def.requires, errors, ...out };
}

// merge var bags with dedup: same key + same value is fine (shared level vars like hp); a genuine
// conflict (two mechanics want the same var at different values) is an authoring error.
function mergeVars(target, vars, where, errors) {
  for (const k in (vars || {})) {
    if (Object.prototype.hasOwnProperty.call(target, k) && JSON.stringify(target[k]) !== JSON.stringify(vars[k])) {
      errors.push(`${where}: var '${k}' conflicts (${JSON.stringify(target[k])} vs ${JSON.stringify(vars[k])})`);
      continue;
    }
    target[k] = vars[k];
  }
}

/**
 * Compose a level's mechanics (+ optional `fall` policy) into one world events fragment and one
 * contract fragment. ctx: { storeSchema, player?, spawn?, fallZ?, fallHalf? }.
 * @returns {{ events, produces, on, consumes, requires, audits }}
 * @throws with every fault listed (unknown mechanic, missing slice, no success terminal, var/on conflict).
 */
export function composeMechanics(mechanics, ctx = {}) {
  const list = Array.isArray(mechanics) ? mechanics : [];
  const errors = [];
  const events = { vars: {} };
  for (const ch of ARRAY_CHANNELS) events[ch] = [];
  const produces = [];
  const on = {};
  const consumes = [];
  const requires = new Set();
  const audits = [];
  const doors = [];
  const keep = [];
  let aftermath = null, bag = null, party = null, journey = null, pins = null;
  let successTerminals = 0;

  const player = ctx.player || 'player';
  const spawn = ctx.spawn || [0, 0, 2];

  // compose-time hints, from a prepass over the RAW list (params are data): lets defeat-all
  // infer its count from sibling hp-pool entities without coupling the lowering functions.
  const enemyCount = list.reduce((n, m) => n + (m && m.kind === 'hp-pool' && Array.isArray(m.entities) ? m.entities.length : 0), 0);
  const hints = enemyCount > 0 ? { enemyCount } : {};

  const emitted = new Set();      // event types some mechanic declaratively produces (hp-pool → enemy:down)
  const needed = [];              // { event, where } a mechanic requires a producer for (defeat-all)

  list.forEach((m, i) => {
    if (!m || !m.kind) { errors.push(`mechanics[${i}] must be { kind, ... }`); return; }
    let low;
    try { low = lowerMechanic(m.kind, m, { i, player, spawn, storeSchema: ctx.storeSchema, hints, ...(Array.isArray(ctx.seats) && ctx.seats.length ? { seats: ctx.seats } : {}), ...(ctx.seatLives === true ? { seatLives: true } : {}), ...(typeof ctx.seatContest === 'string' ? { seatContest: ctx.seatContest } : {}), ...(ctx.seatSplit === true ? { seatSplit: true } : {}) }); }
    catch (e) { errors.push(e.message); return; }
    low.errors.forEach((e) => errors.push(e));
    (low.emits || []).forEach((e) => emitted.add(e));
    (low.needs || []).forEach((e) => needed.push({ event: e, where: `mechanics[${i}] (${m.kind})` }));
    (low.requires || []).forEach((r) => requires.add(r));
    if (low.role === 'terminal' && low.ends && low.ends.includes('success')) successTerminals++;
    if (low.world) {
      mergeVars(events.vars, low.world.vars, `mechanics[${i}] (${m.kind})`, errors);
      for (const ch of ARRAY_CHANNELS) if (Array.isArray(low.world[ch])) events[ch].push(...low.world[ch]);
    }
    for (const e of (low.produces || [])) produces.push(e);
    for (const k in (low.on || {})) {
      if (Object.prototype.hasOwnProperty.call(on, k)) errors.push(`mechanics[${i}] (${m.kind}): on-map key '${k}' already mapped by another mechanic`);
      else on[k] = low.on[k];
    }
    for (const c of (low.consumes || [])) consumes.push(c);
    if (low.aftermath) aftermath = low.aftermath;
    if (low.journey) journey = low.journey;
    if (low.pins) pins = low.pins;
    if (low.bag) bag = low.bag;
    if (low.party) party = low.party;
    for (const k of (low.keep || [])) { if (keep.some((x) => x.var === k.var)) errors.push(`mechanics[${i}] (${m.kind}): var '${k.var}' is kept twice`); else keep.push(k); }
    for (const d of (low.doors || [])) { if (doors.some((x) => x.id === d.id)) errors.push(`mechanics[${i}] (door): door id '${d.id}' is used twice`); else doors.push(d); }
    if (low.audit && low.role === 'terminal' && low.ends && low.ends.includes('success')) audits.push({ mechanic: m.kind, ...low.audit });
  });

  // the fall POLICY (cross-cutting, not a mechanic): a catch-box below the world → respawn + a
  // clamped penalty that can never reach 0. Default respawn/penalty-0; opt-in penalty floors hp at 1.
  const fall = ctx.fall !== undefined ? ctx.fall : { mode: 'respawn' };
  if (fall && fall !== 'none') {
    const mode = typeof fall === 'string' ? fall : (fall.mode || 'respawn');
    const fallZ = Number.isFinite(ctx.fallZ) ? ctx.fallZ : -20;
    const half = Number.isFinite(ctx.fallHalf) ? ctx.fallHalf : 400;
    const depth = 200;
    events.sources.push({ type: 'zone', zone: '__catch__', at: [spawn[0], spawn[1], fallZ - depth / 2], half: [half, half, depth / 2], watch: player });
    if (mode === 'lethal') {
      // → fail-on-death if present (on the body's own hp, its body downed)
      const onBody = list.some((m) => m && m.kind === 'fail-on-death' && m.of === 'body');
      events.reactions.push(onBody ? { on: 'enter', match: { zone: '__catch__' }, do: 'ctrl', op: 'kill', who: player } : { on: 'enter', match: { zone: '__catch__' }, do: 'set', var: 'hp', to: 0 });
    } else {   // respawn (default)
      const penalty = typeof fall === 'object' && Number.isFinite(fall.penalty) ? fall.penalty : 0;
      const to = (typeof fall === 'object' && Array.isArray(fall.to)) ? fall.to : spawn;
      if (penalty > 0) {
        requires.add('character');
        const floor = typeof fall === 'object' && Number.isFinite(fall.floor) ? fall.floor : 1;
        events.reactions.push({ on: 'enter', match: { zone: '__catch__' }, do: 'inc', var: 'hp', by: -penalty, min: floor });
      }
      events.reactions.push({ on: 'enter', match: { zone: '__catch__' }, do: 'move', target: player, to });
    }
  }

  if (!successTerminals) {
    const successKinds = MECHANIC_KINDS.filter((k) => MECHANICS[k].role === 'terminal' && (MECHANICS[k].ends || []).includes('success'));
    errors.push(`a level needs at least one SUCCESS-capable terminal mechanic (${successKinds.join(' / ')}) — as declared it can never be won`);
  }
  // a terminal that counts events nothing produces would assess clean and never be winnable —
  // the V0 correctness warning, enforced. `producer:'runtime'` is the explicit acknowledgment
  // that hand-authored world reactions (outside this list) emit the event.
  for (const n of needed) {
    if (!emitted.has(n.event)) {
      errors.push(`${n.where}: no mechanic in this level emits '${n.event}' — add an hp-pool, or declare producer:'runtime' if hand-authored reactions emit it`);
    }
  }
  // every required slice kind must be present in the store — only when a store is in hand (at
  // level-resolve there's none; create_game re-checks the synthesized contract against the store).
  if (ctx.storeSchema) {
    for (const kind of requires) {
      const has = (ctx.storeSchema.slices || []).some((s) => s.kind === kind);
      if (!has) errors.push(`the store has no ${kind} slice, but a mechanic requires one`);
    }
  }

  if (errors.length) throw new Error(`cannot compose mechanics:\n- ${errors.join('\n- ')}`);

  // two mechanics producing the same event into the same slice declare it once: unbounded when either is, else the sum
  // of their maxes (a collect's pickups and the bag's own grants into one inventory)
  const merged = [];
  for (const e of produces) {
    const had = merged.find((x) => x.type === e.type && x.slice === e.slice);
    if (!had) { merged.push({ ...e }); continue; }
    if (had.max === undefined || e.max === undefined) delete had.max; else had.max += e.max;
  }
  produces.length = 0; produces.push(...merged);

  // drop empty channels so the emitted manifest reads like a hand-written one
  for (const ch of ARRAY_CHANNELS) if (events[ch].length === 0) delete events[ch];
  if (Object.keys(events.vars).length === 0) delete events.vars;

  return { events, produces, on, consumes, requires: [...requires], audits, ...(doors.length ? { doors } : {}), ...(keep.length ? { keep } : {}), ...(aftermath ? { aftermath } : {}), ...(journey ? { journey } : {}), ...(pins ? { pins } : {}), ...(bag ? { bag } : {}), ...(party ? { party } : {}) };
}

/**
 * versus core — the fight as a pure function of two players' buttons.
 *
 *   stepVersus(state, [pad1, pad2], ctx) → state      one frame at 60 Hz
 *   ctx = { fighters: [compiled, compiled] }            (versus-compile.js; constant through a match)
 *
 * No clock, no Math.random, no DOM: the state is plain integers and small arrays, so the same start and the same
 * pads are the same fight to the byte (a replay is the pad log), a snapshot is a clone (rollback stays possible),
 * and two CPUs can fight a thousand matches headless.
 *
 * The plane is x (mm, 0 mid-stage) and y (mm, 0 the floor). What it holds: walking, crouching, jumping with
 * prejump, dashing, auto-facing, push boxes, walls and the camera's span; strikes resolved hitbox against hurtbox
 * for both players at once (a trade, or the higher priority's hit alone), blocking by holding back (low must be crouched, overhead stood), chip,
 * pushback (the attacker takes it at a wall), hitstop, hitstun and blockstun, counter hits, damage scaling,
 * knockdowns, launches and juggles, wake-up, throws with a tech window, command throws, projectiles that trade
 * with each other, invincibility, meter, supers with a freeze, and rounds: an intro, a timer, KO, time over,
 * best of three.
 *
 * A STATE (versus-library.js STATES; an install super grants one as it starts, `p.ist` [id, frames left], carried only
 * while held): the holder's blows deal its `damage` %, its walk and dashes go at its `speed` %, and under `armor` a strike
 * or a shot lands its damage without its stun. A move with a PRICE (the desperation's) costs its thrower that much
 * health the first time it lands, never the last of it.
 *
 * A LOCK super (its move's `lock`, versus-compile.js): the first blow that lands (not blocked) catches, and the rest
 * is a script, no longer boxes: `s.lock` counts its frames, a blow every `every` (each its share of the damage, scaled
 * once by the combo it caught), the caught body held `gap` in front, both untouchable and unthrowable, then the finish (down or
 * launch) and the attacker's recovery. 'combo' plays in the fight (the clock runs); 'cutscene' stops the clock for it
 * (the page cuts away: versus-runtime.client.js). Blocked, it is a blocked hit; whiffed, a whiff.
 */

import { recordInput, readCommand, autoNext, consume, pressed, traced, currentDir, downish, BTN, SCHEMES, ZERO_PAD, CHARGE_KEEP } from './versus-input.js';
import { METER_MAX, SYSTEMS, STATES } from './versus-library.js';
import { kindRules } from './versus-kinds.js';

export const VERSUS_RULES = Object.freeze({
  half: 3800,       // the walls, from mid-stage
  span: 3300,       // the furthest two fighters can be apart (the screen)
  start: 900,       // each fighter's start, from mid-stage
  timer: 99,        // seconds
  rounds: 2,        // rounds to win
  intro: 90,        // frames of ROUND n / FIGHT
  koHold: 150,      // frames between KO and the round's end
  roundGap: 60,     // frames of the round-end card before the next intro
  down: 36, rise: 10, juggle: 3, cancelLate: 8, throwInvulnAfter: 5,
  scaling: [100, 100, 80, 70, 60, 50, 40, 30, 20, 10],
  // the systems' dials (read only when the system is on)
  parryWindow: 6,   // frames a forward (or down) tap parries for
  parryFreeze: 16,  // frames the parried attacker is held
  burstReach: 1600, // mm the burst knocks an attacker away from
  guardMax: 1000, guardRegen: 3, guardRest: 60, crushStun: 40,
  airActions: 1,    // air dashes and air jumps a jump allows (airdash, airjump)
  airDashDist: 1100, airDashFrames: 14,   // mm an air dash covers, over frames
  airJumpVy: 90,    // an air jump's rise, % of the ground jump's
  resetCost: 500,   // meter a reset spends (reset)
  boundVy: 80, boundJuggle: 2,   // the bound's pop (mm a frame up) and the juggle hits it gives back (bound)
  sidestepFrames: 16, sidestepInvuln: 10,   // a sidestep's length and its frames strikes pass through (sidestep)
  sparkStop: 14, sparkMeter: 120,   // a spark's moment held (frames of hitstop more) and the meter it gives (spark)
});

// the rules a game may set (the rest are the sim's own): whole numbers from a floor, the scaling row, the systems
const RULE_FLOORS = { half: 1500, span: 1500, start: 300, timer: 10, rounds: 1, down: 1, rise: 1, juggle: 0, cancelLate: 0, parryWindow: 1, parryFreeze: 0, burstReach: 0, guardMax: 100, guardRegen: 0, guardRest: 0, crushStun: 1, airActions: 1, airDashDist: 0, airDashFrames: 1, airJumpVy: 10, resetCost: 0, boundVy: 10, boundJuggle: 0, sidestepFrames: 4, sidestepInvuln: 0, sparkStop: 0, sparkMeter: 0 };

/** A game's rules as written → the overrides newVersus takes; throws on a key or value it cannot read. */
export function readRules(r) {
  if (r === undefined || r === null) return {};
  if (typeof r !== 'object' || Array.isArray(r)) throw new Error('versus: rules is an object');
  // a KIND of fighting game (versus-kinds.js): its systems and dials under the game's own
  if (r.kind !== undefined) { const { kind, ...rest } = r; return readRules(kindRules(kind, rest)); }
  const out = {};
  for (const [k, v] of Object.entries(r)) {
    if (k in RULE_FLOORS) {
      if (!Number.isInteger(v) || v < RULE_FLOORS[k] || v > 99999) throw new Error(`versus: rules.${k} is a whole number from ${RULE_FLOORS[k]}`);
      out[k] = v;
    } else if (k === 'finish') {
      if (!['touch','throw','ring','ko'].includes(v)) throw Error('versus: unknown round finish');
      if (v !== 'ko') out.finish = v;
    } else if (k === 'scaling') {
      if (!Array.isArray(v) || !v.length || v.length > 20 || !v.every((n) => Number.isInteger(n) && n >= 0 && n <= 200)) throw new Error('versus: rules.scaling is a list of percentages, one per hit of a combo');
      out[k] = v.slice();
    } else if (k === 'systems') {
      if (!Array.isArray(v) || !v.every((w) => SYSTEMS[w])) throw new Error(`versus: rules.systems is a list of ${Object.keys(SYSTEMS).join(', ')}`);
      if (v.length) out[k] = [...new Set(v)];
    } else throw new Error(`versus: rules has no '${k}' (one of ${[...Object.keys(RULE_FLOORS), 'scaling', 'systems', 'kind'].join(', ')})`);
  }
  return out;
}

/**
 * The rules a hosted match fights by: the host's whole block when it sends one (its edits win, and a system it
 * dropped stays dropped), else the arena's own (an arena played on its own); the walls are always the arena's.
 */
export function hostedRules(own, sent, half) {
  return { ...(sent ?? own ?? {}), half };
}

const sys = (s, w) => !!s.rules.systems && s.rules.systems.includes(w);

const NEUTRAL = new Set(['stand', 'walkF', 'walkB', 'crouch']);
const sign = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);
// a STATE's factor on a body (100 when it holds none, or its state does not touch it)
const stateFactor = (p, k) => (p.ist ? STATES[p.ist[0]][k] ?? 100 : 100);
const byState = (p, k, v) => (p.ist ? Math.floor((v * stateFactor(p, k)) / 100) : v);

function newPlayer(i, fighter, rules, meter = 0, scheme = 'modern') {
  return {
    x: i === 0 ? -rules.start : rules.start, y: 0, vx: 0, vy: 0, face: i === 0 ? 1 : -1,
    hp: fighter.hp, meter, st: 'stand', sf: 0, mv: null, mf: 0, hs: 0, stun: 0, low: 0,
    hitN: 0, hitAt: 0, conn: 0, combo: 0, jug: 0, pushv: 0, pushn: 0, jx: 0, airMove: 0, air: 0,
    landing: 0, inv: 0, tinv: 0, tb: 0, clinch: 0, techable: 0, throwDmg: 0, ko: 0, counter: 0, rx: 0,
    hist: [], held: 0, scheme: rules.systems && rules.systems.includes('limbs') ? 'limbs' : scheme,
    ...(rules.systems && rules.systems.includes('guard') ? { gd: rules.guardMax, gdT: 0 } : {}),
    ...(rules.systems && rules.systems.includes('burst') ? { burst: 0 } : {}),
    // the air actions (airdash, airjump): `aa` spent this jump, `ad` the air dash's frames left, `adv` its step
    ...(rules.systems && (rules.systems.includes('airdash') || rules.systems.includes('airjump')) ? { aa: 0, ad: 0, adv: 0 } : {}),
    // the bound spent this combo (bound)
    ...(rules.systems && rules.systems.includes('bound') ? { bnd: 0 } : {}),
  };
}

/** A match's first state. opts: { schemes: ['modern', 'classic'], rules: {…overrides} } */
export function newVersus(ctx, opts = {}) {
  const rules = { ...VERSUS_RULES, ...(opts.rules ?? {}) };
  if (rules.finish === 'ring') {
    rules.edge = Math.min(1800, rules.half - 350);
    if (rules.start >= rules.edge) throw Error('versus: start both fighters inside the ring');
  }
  const schemes = opts.schemes ?? ['modern', 'modern'];
  for (const s of schemes) if (!SCHEMES.includes(s)) throw new Error(`versus: scheme '${s}' is one of ${SCHEMES.join(', ')}`);
  return {
    f: 0, phase: 'intro', pf: 0, round: 1, wins: [0, 0], timer: rules.timer * 60, freeze: 0, freezeBy: -1,
    winner: null, roundWinner: null, rules,
    p: [newPlayer(0, ctx.fighters[0], rules, 0, schemes[0]), newPlayer(1, ctx.fighters[1], rules, 0, schemes[1])],
    shots: [], events: [], nextShot: 1,
  };
}

/** A deep copy (state is plain data). */
export function cloneVersus(s) {
  return {
    ...s, wins: s.wins.slice(), rules: s.rules,
    p: s.p.map((p) => ({ ...p, hist: p.hist.slice() })),
    shots: s.shots.map((t) => ({ ...t })), events: [],
    ...(s.lock ? { lock: { ...s.lock } } : {}),
  };
}

// ── boxes ────────────────────────────────────────────────────────────────────────────────────────────────────

const worldBox = (b, x, y, face) => (face > 0 ? [x + b[0], y + b[1], x + b[2], y + b[3]] : [x - b[2], y + b[1], x - b[0], y + b[3]]);
const overlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

function moveFrame(p, F) {
  if (!p.mv) return null;
  const m = F.moves[p.mv];
  return m.frames[Math.max(1, Math.min(p.mf, m.total))];
}

function stanceOf(p) {
  if (p.st === 'air' || p.st === 'fall' || p.air || p.y > 0) return p.st === 'fall' || p.st === 'ko' ? 'fall' : 'air';
  if (p.st === 'crouch' || ((p.st === 'block' || p.st === 'hit') && p.low)) return 'crouch';
  if (p.mv) return p.mv.startsWith('crouch') ? 'crouch' : 'stand';
  return 'stand';
}

/** The player's hurtboxes this frame, in the world (none while lying down, rising, or in a throw). */
export function hurtBoxes(p, F) {
  if (p.st === 'down' || p.st === 'rise' || p.st === 'thrown' || p.st === 'throwing' || p.st === 'locking' || p.st === 'locked' || (p.st === 'ko' && p.y <= 0)) return [];
  const fr = moveFrame(p, F);
  const boxes = fr ? fr.hurt : F.idle[stanceOf(p)].hurt;
  return boxes.map((b) => worldBox(b, p.x, p.y, p.face));
}

/** The player's push box in the world. */
export function pushBox(p, F) {
  return worldBox(F.idle[stanceOf(p)].push, p.x, p.y, p.face);
}

/** The active hitbox this frame, or null. */
export function hitBox(p, F) {
  const fr = moveFrame(p, F);
  return fr && fr.hit ? worldBox(fr.hit, p.x, p.y, p.face) : null;
}

// where a blow lands: the middle of its box's overlap with the hurtbox it meets (mm, whole: an effect's place)
const contactAt = (a, b) => [Math.round((Math.max(a[0], b[0]) + Math.min(a[2], b[2])) / 2), Math.round((Math.max(a[1], b[1]) + Math.min(a[3], b[3])) / 2)];
const LIMB_WORD = { fist: 'fist', toe: 'foot', ankle: 'foot', knee: 'knee', elbow: 'elbow', head: 'head' };
/** What a blow is, for what is drawn of it (the sim never reads it): where it landed, how heavy (0 light … 3 a super),
 * what struck (fist, foot, knee, elbow, head, blade, shot) and the move's kind (normal, special, super, shot) */
function blowOf(m, shot, at) {
  if (shot) return { at, w: shot.sup ? 3 : 1, limb: 'shot', kind: 'shot' };
  return { at, w: m.kind === 'super' ? 3 : ({ L: 0, M: 1, H: 2 })[m.strength] ?? 1, limb: m.armed ? 'blade' : LIMB_WORD[m.limb.replace(/[FB]$/, '')] ?? 'fist', kind: m.kind };
}
const shotBox = (t) => [t.x - t.w / 2, t.y - t.h / 2, t.x + t.w / 2, t.y + t.h / 2];

function invulnTo(p, F, kind) {
  if (p.inv > 0 && kind !== 'throw') return true;
  if (p.st === 'down' || p.st === 'rise' || p.st === 'thrown' || p.st === 'throwing' || p.st === 'tech' || p.st === 'ko' || p.st === 'burst' || p.st === 'locking' || p.st === 'locked') return true;
  if (p.mv) {
    const m = F.moves[p.mv];
    for (const [a, b, k] of m.invuln) if (p.mf >= a && p.mf <= b && k === kind) return true;
  }
  if (kind === 'throw') {
    if (p.y > 0 || p.air || p.st === 'air' || p.st === 'fall' || p.st === 'hit' || p.st === 'block' || p.tinv > 0) return true;
  }
  return false;
}

// ── the frame ────────────────────────────────────────────────────────────────────────────────────────────────

/** One frame. `pads` is [pad1, pad2], each { x, y, b }. */
export function stepVersus(prev, pads, ctx) {
  const s = cloneVersus(prev);
  const R = s.rules;
  s.f++;
  // the buffer holds still while a player is frozen (hitstop, super freeze): presses made then are kept
  for (let i = 0; i < 2; i++) {
    const p = s.p[i];
    const pad = pads[i] ?? ZERO_PAD;
    const frozen = p.hs > 0 || s.freeze > 0;
    const rec = recordInput(p, pad, p.face);
    if (frozen && p.hist.length) {
      const last = rec.hist.pop();
      const prevLast = p.hist[p.hist.length - 1];
      rec.hist = p.hist.slice(0, -1);
      rec.hist.push((last & 15) | ((((prevLast >> 4) | (last >> 4))) << 4));
    }
    p.hist = rec.hist;
    p.held = rec.held;
    if (ctx.fighters[i].charge && !frozen) chargeStep(p);
  }

  if (s.phase === 'intro') {
    if (s.pf === 0) s.events.push({ t: 'round', n: s.round });
    s.pf++;
    if (s.pf === R.intro - 30) s.events.push({ t: 'fight' });
    if (s.pf >= R.intro) { s.phase = 'fight'; s.pf = 0; }
    for (const p of s.p) p.sf++;
    return s;
  }
  if (s.verdict && s.phase !== 'fight') {
    rounds(s, ctx);
    return s;
  }
  if (s.freeze > 0) { s.freeze--; return s; }

  const before = s.p.map((p) => p.x);
  for (let i = 0; i < 2; i++) think(s, i, ctx);
  for (let i = 0; i < 2; i++) advance(s, i, ctx);
  advanceShots(s);
  separate(s, ctx, before);
  for (let i = 0; i < 2; i++) autoFace(s, i);
  resolve(s, ctx);
  if (s.phase === 'fight' && R.finish) scoreFinish(s);
  rounds(s, ctx);
  return s;
}

// THE CHARGE (a fighter with a charge special, versus-input.js charged): how long back and down have been held, and
// what was held when the stick left, kept CHARGE_KEEP frames. p.chg = [back, back kept, since, down, down kept, since];
// a fighter with no charge special carries none (its state, its hash, as they were)
function chargeStep(p) {
  const c = p.chg ?? (p.chg = [0, 0, 99, 0, 0, 99]), dir = currentDir(p.hist);
  const step = (k, on) => { if (on) { c[k]++; c[k + 2] = 0; c[k + 1] = 0; } else { if (c[k]) { c[k + 1] = c[k]; c[k + 2] = 0; c[k] = 0; } else if (c[k + 2] < 99) c[k + 2]++; } };
  step(0, dir === 1 || dir === 4 || dir === 7);
  step(3, dir === 1 || dir === 2 || dir === 3);
}
const chargeOf = (p) => (p.chg ? { b: Math.max(p.chg[0], p.chg[2] <= CHARGE_KEEP ? p.chg[1] : 0), d: Math.max(p.chg[3], p.chg[5] <= CHARGE_KEEP ? p.chg[4] : 0) } : undefined);

// ── decisions ────────────────────────────────────────────────────────────────────────────────────────────────

function think(s, i, ctx) {
  if (s.phase !== 'fight') return;
  const p = s.p[i];
  const F = ctx.fighters[i];
  if (p.burst === 0 && (p.st === 'hit' || p.st === 'fall') && !p.ko && pressed(p.hist, BTN.S, 4) && pressed(p.hist, BTN.T, 4)) { burst(s, i); return; }
  if (p.mv && (p.st === 'move' || p.st === 'air') && sys(s, 'reset') && p.meter >= s.rules.resetCost && pressed(p.hist, BTN.L | BTN.M | BTN.H, 3) === (BTN.L | BTN.M | BTN.H)) { reset(s, i); return; }
  if (p.hs > 0) return;
  const dir = currentDir(p.hist);
  const hasShot = s.shots.some((t) => t.o === i);
  const opts = { hasShot, meter: p.meter, ...(p.chg ? { charge: chargeOf(p) } : {}) };

  // a connected move cancels into what its record allows, while the hit is fresh
  if (p.mv && (p.st === 'move' || p.st === 'air')) {
    const m = F.moves[p.mv];
    // a string follows on hit, block or whiff, from its first active frame (strings); anything else only off a connect
    const onString = !!(F.strings && p.spath && sys(s, 'strings'));
    // (a REKKA's stage goes on to the next on the same motion again, hit, block or whiff, from its first active frame)
    const onRekka = !!m.rekka && p.mf >= m.startup;
    if (p.mf > m.startup + m.active - 1 + R_CANCEL(s) || (!p.conn && !(onString && p.mf >= m.startup) && !onRekka)) return;
    // (a rekka typed through its blow's hitstop: the buffer keeps the button while the body is frozen, not the motion's
    // turns, so the motion's last direction and a button go on to the next stage, as the whole motion does)
    if (onRekka && pressed(p.hist, BTN.L | BTN.M | BTN.H) && dir === Number(String(m.motion).slice(-1))) { start(s, i, ctx, { type: 'special', slot: m.rekka }); return; }
    const auto = p.scheme === 'simple' ? autoNext(F, p.mv) : null;
    const cmd = readCommand(p.hist, p.scheme, F, { ...opts, stance: p.st === 'air' ? 'air' : (downish(dir) ? 'crouch' : 'stand'), auto });
    if (!cmd) return;
    const path = onString && cmd.type === 'normal' ? stringStep(F, p.spath, cmd.slot) : null;
    if (path) { start(s, i, ctx, cmd); p.spath = path; return; }
    if (onRekka && cmd.type === 'special' && cmd.slot.split('.')[1] === p.mv.split('.')[1]) { start(s, i, ctx, { type: 'special', slot: m.rekka }); return; }
    if (!p.conn) return;
    const kind = cmd.type === 'normal' ? cmd.slot : cmd.type;
    if (m.cancel.includes(kind) || m.chain.includes(cmd.slot) || (auto && cmd === auto) || gatling(s, p.mv, cmd)) start(s, i, ctx, cmd);
    return;
  }
  if (p.st === 'air') {
    if (p.aa !== undefined && !p.mv && airAction(s, i, ctx, dir)) return;
    if (p.airMove || p.mv) return;
    const cmd = readCommand(p.hist, p.scheme, F, { ...opts, stance: 'air' });
    if (cmd && cmd.type === 'normal') start(s, i, ctx, cmd);
    return;
  }
  if (!NEUTRAL.has(p.st)) return;
  p.combo = 0;
  p.jug = 0;
  if (p.bnd) p.bnd = 0;
  const cmd = readCommand(p.hist, p.scheme, F, { ...opts, stance: downish(dir) ? 'crouch' : 'stand' });
  if (cmd) { start(s, i, ctx, cmd); return; }
  if (dir >= 7) {
    p.st = 'prejump'; p.sf = 0; p.jx = dir === 9 ? 1 : dir === 7 ? -1 : 0; p.airMove = 0;
    return;
  }
  if (traced(p.hist, '66')) { p.st = 'dashF'; p.sf = 0; p.hist = p.hist.map(() => 5); return; }
  if (traced(p.hist, '44')) { p.st = 'dashB'; p.sf = 0; p.hist = p.hist.map(() => 5); return; }
  const next = downish(dir) ? 'crouch' : dir === 6 ? 'walkF' : dir === 4 ? 'walkB' : 'stand';
  if (next !== p.st) { p.st = next; p.sf = 0; }
}
const R_CANCEL = (s) => s.rules.cancelLate;
// STRINGS: the path pressed so far (slots joined by '>') and the next press → the longer path when a string of the
// fighter's goes on that way, else null
function stringStep(F, path, slot) {
  const next = `${path}>${slot}`;
  return F.strings.some((st) => st === next || st.startsWith(`${next}>`)) ? next : null;
}
// GATLING: a normal cancels into a stronger normal of the same stance (stand.L → stand.M, crouch.M → stand.H …: the
// stance is the stick's, as any normal's; an air normal into a stronger air normal)
const RANK = { L: 0, M: 1, H: 2 };
function gatling(s, from, cmd) {
  if (!sys(s, 'gatling') || cmd.type !== 'normal') return false;
  const [a, x] = from.split('.'), [b, y] = cmd.slot.split('.');
  if (!(x in RANK) || !(y in RANK) || (a === 'air') !== (b === 'air')) return false;
  return RANK[y] > RANK[x];
}
// THE AIR ACTIONS (airdash, airjump): one of `airActions` a jump, while no air move plays. An air dash is forward (or back)
// twice: level through the air for airDashFrames, airDashDist covered; an air jump is up again, a fresh press: the ground
// jump's rise × airJumpVy %, its lean from the stick, and the air normal spent before it is given back.
function airAction(s, i, ctx, dir) {
  const p = s.p[i], R = s.rules, J = ctx.fighters[i].jump;
  if (p.ad > 0 || p.aa >= R.airActions) return false;
  if (sys(s, 'airdash')) {
    const f = traced(p.hist, '66'), b = !f && traced(p.hist, '44');
    if (f || b) {
      p.aa++; p.ad = R.airDashFrames; p.adv = Math.round(R.airDashDist / R.airDashFrames) * (f ? 1 : -1) * p.face; p.vy = 0; p.vx = 0;
      p.hist = p.hist.map(() => 5);
      s.events.push({ t: 'airdash', p: i, x: p.x, y: p.y });
      return true;
    }
  }
  if (sys(s, 'airjump') && dir >= 7 && p.hist.length > 1 && (p.hist[p.hist.length - 2] & 15) < 7) {
    p.aa++; p.vy = Math.round((J.vy * R.airJumpVy) / 100); p.vx = (dir === 9 ? 1 : dir === 7 ? -1 : 0) * J.vx * p.face; p.airMove = 0;
    s.events.push({ t: 'airjump', p: i, x: p.x, y: p.y });
    return true;
  }
  return false;
}

function start(s, i, ctx, cmd) {
  const p = s.p[i];
  const F = ctx.fighters[i];
  const m = F.moves[cmd.slot];
  p.hist = consume(p.hist);
  p.mv = cmd.slot;
  p.mf = 0;
  p.conn = 0;
  p.hitN = 0;
  p.hitAt = 0;
  p.air = 0;
  if (p.ad) p.ad = 0;
  if (F.strings) p.spath = cmd.type === 'normal' ? cmd.slot : '';
  if (m.armor) p.armorN = 0;
  if (m.stance === 'air') { p.airMove = 1; return; }
  p.st = 'move';
  p.sf = 0;
  p.vx = 0;
  p.tb = cmd.back ? 1 : 0;
  if (cmd.type === 'super') {
    p.meter -= m.cost;
    s.freeze = m.freeze;
    s.freezeBy = i;
    s.events.push({ t: 'super', p: i, x: p.x });
    // (an install: its state from now, a new one in place of any held)
    if (m.install) { p.ist = [m.install, STATES[m.install].frames]; s.events.push({ t: 'state', p: i, id: m.install, x: p.x }); }
  }
  if (cmd.type === 'special') s.events.push({ t: 'special', p: i, slot: cmd.slot });
}

// ── motion ───────────────────────────────────────────────────────────────────────────────────────────────────

function advance(s, i, ctx) {
  const p = s.p[i];
  const F = ctx.fighters[i];
  if (p.inv > 0) p.inv--;
  if (p.tinv > 0) p.tinv--;
  if (p.ist && --p.ist[1] <= 0) { delete p.ist; s.events.push({ t: 'stateEnd', p: i }); }
  if (p.gd !== undefined && p.st !== 'block') {
    p.gdT++;
    if (p.gdT > s.rules.guardRest) p.gd = Math.min(s.rules.guardMax, p.gd + s.rules.guardRegen);
  }
  if (p.hs > 0) { p.hs--; return; }
  p.sf++;
  if (p.pushn > 0) { p.x += p.pushv; p.pushn--; }
  const J = F.jump;
  switch (p.st) {
    case 'walkF': p.x += byState(p, 'speed', F.walk.f) * p.face; break;
    case 'walkB': p.x -= byState(p, 'speed', F.walk.b) * p.face; break;
    case 'prejump':
      // a tap of up let go before take-off steps aside (sidestep): strikes pass through while it is off the line
      if (sys(s, 'sidestep') && p.sf < J.prejump && currentDir(p.hist) < 7) { p.st = 'side'; p.sf = 0; p.inv = s.rules.sidestepInvuln; s.events.push({ t: 'sidestep', p: i, x: p.x }); break; }
      if (p.sf >= J.prejump) { p.st = 'air'; p.sf = 0; p.vy = J.vy; p.vx = p.jx * J.vx * p.face; p.y = 0; if (p.aa !== undefined) { p.aa = 0; p.ad = 0; } }
      break;
    case 'air':
      if (p.mv) { p.mf++; if (p.mf > F.moves[p.mv].total) p.mv = null; }
      if (p.ad > 0) { p.ad--; p.x += p.adv; } else fly(p, J.g);
      if (p.y <= 0 && p.vy < 0) land(p, J.landing);
      break;
    case 'land': if (p.sf >= p.landing) { p.st = 'stand'; p.sf = 0; } break;
    case 'side': if (p.sf >= s.rules.sidestepFrames) { p.st = 'stand'; p.sf = 0; } break;
    case 'dashF': {
      const d = F.dash.f;
      p.x += byState(p, 'speed', Math.round(d.dist / d.frames)) * p.face;
      if (p.sf >= d.frames) { p.st = 'stand'; p.sf = 0; }
      break;
    }
    case 'dashB': {
      const d = F.dash.b;
      if (p.sf === 1) p.inv = d.invuln;
      p.x -= byState(p, 'speed', Math.round(d.dist / d.frames)) * p.face;
      if (p.sf >= d.frames) { p.st = 'stand'; p.sf = 0; }
      break;
    }
    case 'move': {
      const m = F.moves[p.mv];
      p.mf++;
      if (m.travel && p.mf >= 2 && p.mf <= m.startup + m.active - 1) p.x += m.travel * p.face;
      if (m.airborne && p.mf === m.airborne[0]) { p.air = 1; p.vx = m.vel[m.airborne[0]][0] * p.face; p.vy = m.vel[m.airborne[0]][1]; }
      if (m.projectile && p.mf === m.startup) spawnShot(s, i, m);
      if (p.air) {
        fly(p, J.g);
        if (p.mf > m.total) p.mf = m.total;
        if (p.y <= 0 && p.vy < 0) { land(p, m.landing); p.mv = null; p.air = 0; }
      } else if (p.mf >= m.total) {
        if (m.throw) { /* a whiffed throw ends like any move */ }
        p.st = m.stance === 'crouch' ? 'crouch' : 'stand'; p.sf = 0; p.mv = null;
      }
      break;
    }
    case 'hit':
    case 'block':
      if (--p.stun <= 0) { p.st = p.low ? 'crouch' : 'stand'; p.sf = 0; p.tinv = s.rules.throwInvulnAfter; }
      break;
    case 'fall':
      fly(p, J.g);
      if (p.y <= 0 && p.vy < 0) { p.y = 0; p.vy = 0; p.vx = 0; p.st = p.ko ? 'ko' : 'down'; p.sf = 0; s.events.push({ t: 'land', p: i, x: p.x }); }
      break;
    case 'ko':
      if (p.y > 0) fly(p, J.g);
      if (p.y < 0) { p.y = 0; p.vy = 0; p.vx = 0; }
      break;
    case 'down': if (p.sf >= s.rules.down) { p.st = 'rise'; p.sf = 0; } break;
    case 'rise': if (p.sf >= s.rules.rise) { p.st = 'stand'; p.sf = 0; } break;
    case 'throwing': {
      const o = s.p[1 - i];
      if (o.st === 'thrown' && o.techable && p.sf <= o.techable && pressedThrow(o)) {
        tech(s, i);
        break;
      }
      if (p.sf >= p.clinch) {
        const gain = ctx.fighters[i].moves[p.mv].meter;
        o.hp -= scaled(s, o, p.throwDmg);
        o.st = 'fall'; o.sf = 0; o.vy = 60;
        react(o, 'throw', 1, 2);
        const away = p.tb ? -p.face : p.face;
        if (p.tb) o.x = p.x - p.face * 300;
        o.vx = away * 22;
        o.combo++;
        if (o.hp <= 0) { o.hp = 0; o.ko = 1; }
        p.st = 'land'; p.sf = 0; p.landing = 12; p.mv = null;
        p.meter = Math.min(METER_MAX, p.meter + gain);
        s.events.push({ t: 'throw', p: i, x: o.x, y: 900 });
      }
      break;
    }
    case 'thrown': break; // the thrower moves this body
    case 'locking': lockStep(s, ctx, i); break;
    case 'locked': break; // the locking body moves this one
    case 'tech': if (p.sf >= 14) { p.st = 'stand'; p.sf = 0; } break;
    case 'burst':
      if (p.y > 0 || p.vy > 0) fly(p, J.g);
      if (p.y <= 0) { p.y = 0; p.vy = 0; p.vx = 0; if (p.sf >= 24) { p.st = 'stand'; p.sf = 0; } }
      break;
    case 'win': case 'lose': break;
    default: break;
  }
}

// a lock super's script: the caught body held in front (the attacker steps off a wall instead of pushing it through),
// the active frames run over again a blow a beat, a blow every `every`, then the finish
function lockStep(s, ctx, i) {
  const p = s.p[i], o = s.p[1 - i], m = ctx.fighters[i].moves[p.mv], L = m.lock;
  const k = ++s.lock.k;
  const lim = s.rules.half - ctx.fighters[1 - i].idle.stand.push[2];
  let at = p.x + p.face * L.gap;
  if (Math.abs(at) > lim) { at = sign(at) * lim; p.x = at - p.face * L.gap; }
  o.x = at;
  p.mf = m.startup + Math.min(m.active - 1, Math.floor(((k % L.every) * m.active) / L.every));
  if (k % L.every) return;
  const n = k / L.every;
  if (n < L.beats.length) { lockBeat(s, i, m, n); return; }
  o.st = 'fall'; o.sf = 0; o.mv = null; o.vy = L.finish === 'launch' ? 105 : 45; o.vx = p.face * (L.finish === 'launch' ? 10 : 20);
  if (o.y <= 0) o.y = 1;
  o.jug++;
  react(o, L.finish === 'launch' ? 'launch' : 'down', 1, 2);
  p.st = 'land'; p.sf = 0; p.landing = m.recovery; p.mv = null;
  delete s.lock;
  s.events.push({ t: 'unlock', p: i, kind: L.kind });
  if (o.hp <= 0) ko(s, 1 - i, p.face);
}
// one blow of the script: its share of the damage (scaled once, by the combo it caught, so the script deals the
// super's damage and no more for its own blows), the impact replayed, both frozen a moment
function lockBeat(s, i, m, n) {
  const p = s.p[i], o = s.p[1 - i];
  const T = s.rules.scaling, dmg = Math.max(1, Math.floor((m.lock.beats[n] * T[Math.min(s.lock.c0, T.length - 1)]) / 100));
  o.hp = Math.max(0, o.hp - dmg); o.combo++; o.sf = 0;
  react(o, 'hit', n % 2, 2);
  p.hs = m.hitstop; o.hs = m.hitstop;
  s.events.push({ t: 'hit', p: i, dmg, x: o.x - p.face * 150, y: 1100, combo: o.combo, lock: m.lock.kind, beat: n + 1, of: m.lock.beats.length });
}

const pressedThrow = (p) => pressed(p.hist, BTN.T, 4) || ((pressed(p.hist, BTN.L, 4) && pressed(p.hist, BTN.M, 4)) ? 1 : 0);

function fly(p, g) {
  p.vy -= g;
  p.x += p.vx;
  p.y += p.vy;
}

function land(p, landing) {
  p.y = 0; p.vy = 0; p.vx = 0; p.st = 'land'; p.sf = 0; p.landing = landing; p.mv = null; p.air = 0; p.airMove = 0;
}

// RESET (the Roman cancel): the move ends where it is, its hitstop too, the meter paid; a body in the air floats free there
// (its fall starts over), one on the ground stands
function reset(s, i) {
  const p = s.p[i];
  p.meter -= s.rules.resetCost; p.hist = consume(p.hist);
  const aloft = p.air || p.y > 0 || p.st === 'air';
  p.mv = null; p.mf = 0; p.hs = 0; p.air = 0; p.airMove = 0; p.vx = 0; p.vy = 0; p.sf = 0;
  p.st = aloft ? 'air' : 'stand';
  s.events.push({ t: 'reset', p: i, x: p.x, y: p.y + 1000 });
}

function tech(s, i) {
  const p = s.p[i], o = s.p[1 - i];
  for (const [q, dir] of [[p, -p.face], [o, -o.face]]) {
    q.st = 'tech'; q.sf = 0; q.mv = null; q.pushv = dir * 25; q.pushn = 10;
  }
  s.events.push({ t: 'tech', x: (p.x + o.x) / 2 });
}

// the burst (system 'burst'): once a round, the one being hit breaks free and knocks a close attacker away
function burst(s, i) {
  const p = s.p[i], o = s.p[1 - i];
  p.burst = 1;
  p.hist = consume(p.hist);
  p.st = 'burst'; p.sf = 0; p.mv = null; p.air = 0; p.hs = 0; p.stun = 0; p.combo = 0; p.jug = 0; p.inv = 30; p.pushn = 0;
  p.vx = 0; if (p.y > 0) p.vy = Math.max(p.vy, 20);
  if (Math.abs(o.x - p.x) <= s.rules.burstReach && !o.ko && o.st !== 'down') {
    const away = sign(o.x - p.x) || -p.face;
    o.st = 'fall'; o.sf = 0; o.mv = null; o.air = 0; o.hs = 0; o.vy = 60; o.vx = away * 34; if (o.y <= 0) o.y = 1;
    react(o, 'blown', 1, 2);
  }
  s.events.push({ t: 'burst', p: i, x: p.x, y: p.y + 1000 });
}

function spawnShot(s, i, m) {
  const p = s.p[i];
  const fr = m.frames[m.startup];
  const [sx, sy] = fr.spawn ?? [400, 1200];
  const P = m.projectile;
  s.shots.push({
    id: s.nextShot++, o: i, x: p.x + sx * p.face, y: p.y + sy + P.y, vx: P.speed * p.face, w: P.w, h: P.h,
    life: P.life, hits: P.hits, rehit: P.rehit, hitAt: -999, dmg: P.damage, chip: P.chip, hitstun: P.hitstun,
    blockstun: P.blockstun, hitstop: P.hitstop, push: P.push, sup: m.kind === 'super' ? 1 : 0, meter: m.meter ?? 0,
  });
}

function advanceShots(s) {
  const R = s.rules;
  for (const t of s.shots) { t.x += t.vx; t.life--; }
  s.shots = s.shots.filter((t) => t.life > 0 && t.hits > 0 && Math.abs(t.x) < R.half + 800);
}

const passing = (p, F) => { const m = p.mv && p.st === 'move' ? F.moves[p.mv] : null; return !!(m && m.through && p.mf >= m.through[0] && p.mf <= m.through[1]); };
function separate(s, ctx, before) {
  const R = s.rules;
  const [a, b] = s.p;
  // the screen: whoever moved away is held
  const dist = Math.abs(a.x - b.x);
  if (dist > R.span) {
    const excess = dist - R.span;
    const away = s.p.map((p, i) => sign(p.x - before[i]) === sign(p.x - s.p[1 - i].x) && p.x !== before[i]);
    const share = away[0] && away[1] ? [excess / 2, excess / 2] : away[0] ? [excess, 0] : away[1] ? [0, excess] : [excess / 2, excess / 2];
    for (let i = 0; i < 2; i++) {
      const p = s.p[i];
      p.x -= sign(p.x - s.p[1 - i].x) * Math.round(share[i]);
    }
  }
  // push boxes (none while a body passes THROUGH: a roll, a blink, as it travels)
  const pa = pushBox(a, ctx.fighters[0]), pb = pushBox(b, ctx.fighters[1]);
  if (overlap(pa, pb) && a.st !== 'thrown' && b.st !== 'thrown' && !passing(a, ctx.fighters[0]) && !passing(b, ctx.fighters[1])) {
    const left = a.x < b.x || (a.x === b.x && a.face > 0) ? 0 : 1;
    const L = s.p[left], Rr = s.p[1 - left];
    const pl = left === 0 ? pa : pb, pr = left === 0 ? pb : pa;
    const over = pl[2] - pr[0];
    if (over > 0) {
      const lw = pl[0] <= -R.half + 1, rw = pr[2] >= R.half - 1;
      const sl = lw ? 0 : rw ? over : Math.ceil(over / 2);
      L.x -= sl;
      Rr.x += over - sl;
    }
  }
  // walls: no body's push box past one
  for (let i = 0; i < 2; i++) {
    const p = s.p[i];
    const box = pushBox(p, ctx.fighters[i]);
    if (box[0] < -R.half) p.x += -R.half - box[0];
    else if (box[2] > R.half) p.x -= box[2] - R.half;
  }
  // a thrown body rides the thrower's hands
  for (let i = 0; i < 2; i++) {
    const p = s.p[i], o = s.p[1 - i];
    if (p.st === 'throwing' && o.st === 'thrown') { o.x = p.x + p.face * 360; o.y = 0; }
  }
}

function autoFace(s, i) {
  const p = s.p[i], o = s.p[1 - i];
  if (!(NEUTRAL.has(p.st) || p.st === 'land' || p.st === 'rise' || p.st === 'down' || p.st === 'prejump' || p.st === 'burst')) return;
  const f = sign(o.x - p.x);
  if (f) p.face = f;
}

// ── contact ──────────────────────────────────────────────────────────────────────────────────────────────────

function activeMove(p, F) {
  if (!p.mv) return null;
  const m = F.moves[p.mv];
  if (p.mf < m.startup || p.mf > m.startup + m.active - 1) return null;
  if (m.projectile) return null;
  if (p.hitN >= m.hits) return null;
  if (p.hitN > 0 && p.mf - p.hitAt < m.rehit) return null;
  return m;
}

function canBlock(d, guard) {
  if (!(NEUTRAL.has(d.st) || d.st === 'block')) return false;
  const dir = currentDir(d.hist);
  if (dir !== 4 && dir !== 1) return false;
  if (guard === 'low') return dir === 1;
  if (guard === 'overhead') return dir === 4;
  return true;
}

// a fresh tap of `dir` within the last `within` frames: the direction arrives (it was not held the frame before)
function tapped(hist, dir, within) {
  for (let i = hist.length - 1; i >= 1 && i >= hist.length - within; i--) {
    if ((hist[i] & 15) === dir && (hist[i - 1] & 15) !== dir) return true;
  }
  return false;
}

function scaled(s, d, dmg) {
  const T = s.rules.scaling;
  return Math.max(1, Math.floor((dmg * T[Math.min(d.combo, T.length - 1)]) / 100));
}

function resolve(s, ctx) {
  if (s.phase !== 'fight' && s.phase !== 'ko') return;
  const F = ctx.fighters;
  const contacts = [];
  // throws: a throw's active frame against a throwable body within reach
  const throws = [0, 1].map((i) => {
    const p = s.p[i], o = s.p[1 - i];
    if (!p.mv || p.st !== 'move') return false;
    const m = F[i].moves[p.mv];
    if (!m.throw || p.mf < m.startup || p.mf > m.startup + m.active - 1 || p.hitN) return false;
    if (Math.abs(o.x - p.x) > m.throw.range + F[1 - i].idle.stand.push[2]) return false;
    if (sign(o.x - p.x) !== p.face && o.x !== p.x) return false;
    return !invulnTo(o, F[1 - i], 'throw');
  });
  // blades that meet on the same frame clash: neither lands, both recoil
  const clashed = [false, false];
  const blades = [0, 1].map((i) => {
    const m = activeMove(s.p[i], F[i]);
    const fr = m && m.armed ? moveFrame(s.p[i], F[i]) : null;
    return fr && fr.blade ? worldBox(fr.blade, s.p[i].x, s.p[i].y, s.p[i].face) : null;
  });
  if (blades[0] && blades[1] && overlap(blades[0], blades[1])) {
    for (let i = 0; i < 2; i++) {
      const p = s.p[i];
      p.hitN = F[i].moves[p.mv].hits; p.hs = 12; p.pushv = -p.face * 30; p.pushn = 8;
      clashed[i] = true;
    }
    s.events.push({ t: 'clash', x: (blades[0][2] + blades[0][0] + blades[1][0] + blades[1][2]) / 4, y: (blades[0][1] + blades[0][3]) / 2 });
  }
  // strikes
  for (let i = 0; i < 2; i++) {
    const p = s.p[i], o = s.p[1 - i];
    const m = activeMove(p, F[i]);
    if (!m || m.throw || o.ko || clashed[i]) continue;
    const hb = hitBox(p, F[i]);
    if (!hb) continue;
    // (under the bound, the iron kind's juggles, a normal juggles too)
    if (o.st === 'fall' && (!(m.juggle || (m.kind === 'normal' && sys(s, 'bound'))) || o.jug >= s.rules.juggle)) continue;
    if (invulnTo(o, F[1 - i], 'strike')) continue;
    const hurt = hurtBoxes(o, F[1 - i]).find((h) => overlap(hb, h));
    if (hurt) contacts.push({ a: i, m, at: contactAt(hb, hurt) });
  }
  // shots against bodies, and against each other
  for (const t of s.shots) {
    const o = s.p[1 - t.o];
    if (s.f - t.hitAt < t.rehit || t.hits <= 0) continue;
    const sb = shotBox(t);
    for (const u of s.shots) {
      if (u.o !== t.o && u.hits > 0 && t.hits > 0 && overlap(sb, shotBox(u))) {
        t.hits--; u.hits--; s.events.push({ t: 'clash', x: (t.x + u.x) / 2, y: (t.y + u.y) / 2 });
      }
    }
    if (t.hits <= 0 || o.ko) continue;
    if (o.st === 'fall' && (!t.sup || o.jug >= s.rules.juggle)) continue;
    if (invulnTo(o, F[1 - t.o], 'projectile')) continue;
    const hurt = hurtBoxes(o, F[1 - t.o]).find((h) => overlap(sb, h));
    if (hurt) contacts.push({ a: t.o, shot: t, at: contactAt(sb, hurt) });
  }
  // PRIORITY (versus-library.js): two strikes landing on the same frame, the higher level's lands and the other's does
  // not; equal levels trade. A move compiled before the scale carries none and trades as it always did
  const struck = contacts.filter((c) => c.m);
  if (struck.length === 2 && Number.isInteger(struck[0].m.priority) && Number.isInteger(struck[1].m.priority) && struck[0].m.priority !== struck[1].m.priority) {
    const [win, lose] = struck[0].m.priority > struck[1].m.priority ? struck : [struck[1], struck[0]];
    contacts.splice(contacts.indexOf(lose), 1);
    s.events.push({ t: 'priority', p: win.a, over: [win.m.priority, lose.m.priority], x: (s.p[0].x + s.p[1].x) / 2, y: 1100 });
  }
  // a strike that lands on a throw's startup stops it; two throws on the same frame tech
  if (throws[0] && throws[1]) { tech(s, 0); return; }
  for (const c of contacts) applyHit(s, ctx, c);
  for (let i = 0; i < 2; i++) {
    const p = s.p[i], o = s.p[1 - i];
    if (throws[i] && p.st === 'move' && o.st !== 'hit' && o.st !== 'fall') applyThrow(s, ctx, i);
  }
}

/**
 * What a body is reacting to (`rx`, read by the page's reactions, versus-react.js; the sim itself never reads it):
 *   k   the kind: hit, block, crush, launch, down (a knockdown), sweep (a low knockdown), air (hit in the air),
 *       grab, throw, blown (burst away)
 *   h   where it landed: 0 high (the head), 1 the body, 2 low (the legs), from the box that hit against the body's own
 *   w   how hard: 0 light, 1 medium, 2 heavy (by the damage it carried)
 *   c   1 on a counter hit
 */
function react(d, k, h = 1, w = 1, c = 0) { d.rx = { k, h, w, c }; }
function heightOf(box, d, F) {
  const top = Math.max(...hurtBoxes(d, F).map((b) => b[3]), d.y + 1);
  const rel = ((box[1] + box[3]) / 2 - d.y) / Math.max(1, top - d.y);
  return rel > 0.7 ? 0 : rel < 0.38 ? 2 : 1;
}
const weightOf = (dmg) => (dmg < 45 ? 0 : dmg < 85 ? 1 : 2);

function applyThrow(s, ctx, i) {
  const p = s.p[i], o = s.p[1 - i];
  const m = ctx.fighters[i].moves[p.mv];
  p.hitN = 1;
  p.st = 'throwing'; p.sf = 0; p.clinch = m.throw.clinch; p.throwDmg = m.damage;
  o.st = 'thrown'; o.sf = 0; o.mv = null; o.techable = m.throw.tech; o.pushn = 0;
  react(o, 'grab', 1, weightOf(m.damage));
  s.events.push({ t: 'grab', p: i, x: (p.x + o.x) / 2 });
}

function applyHit(s, ctx, { a, m, shot, at: contact }) {
  const p = s.p[a], d = s.p[1 - a];
  const blow = blowOf(m, shot, contact ?? null);
  const src = shot ?? m;
  const guard = shot ? 'mid' : m.guard;
  const face = shot ? sign(shot.vx) : p.face;
  const hitstop = src.hitstop ?? 10;
  const push = src.push ?? 150;
  if (shot) { shot.hits--; shot.hitAt = s.f; } else { p.hitN++; p.hitAt = p.mf; }
  const airborne = d.y > 0 || d.air || d.st === 'air' || d.st === 'fall';
  const dm = d.st === 'move' && d.mv ? ctx.fighters[1 - a].moves[d.mv] : null;
  // where the blow lands and how hard (what the body reacts to)
  const box = shot ? shotBox(shot) : hitBox(p, ctx.fighters[a]);
  const at = guard === 'low' ? 2 : box ? heightOf(box, d, ctx.fighters[1 - a]) : 1;
  const hard = (shot && shot.sup) || (!shot && m.kind === 'super') ? 2 : weightOf(src.dmg ?? src.damage ?? 30);

  // a riposte catches a strike in its window and answers it
  if (!shot && dm && dm.riposte && d.mf >= dm.riposte[0] && d.mf <= dm.riposte[1] && d.hs === 0) {
    const [, , rdmg, knock] = dm.riposte;
    d.mf = dm.riposte[1]; d.hs = 0;
    p.hp -= scaled(s, p, rdmg); p.combo++; p.mv = null; p.air = 0; p.hs = hitstop;
    if (knock === 'none') { p.st = 'hit'; p.sf = 0; p.stun = 20; p.low = 0; react(p, 'hit', 1, 1, 1); }
    else { p.st = 'fall'; p.sf = 0; p.vy = knock === 'launch' ? 105 : 50; p.vx = -face * 20; if (p.y <= 0) p.y = 1; p.jug++; react(p, knock === 'launch' ? 'launch' : 'down', 1, 2, 1); }
    s.events.push({ t: 'riposte', p: 1 - a, x: d.x + d.face * 300, y: 1100 });
    if (p.hp <= 0) ko(s, a, -face);
    return;
  }
  // a parry (system 'parry'): a fresh tap toward the attacker (down for a low) as it lands
  if (sys(s, 'parry') && !airborne && NEUTRAL.has(d.st) && tapped(d.hist, guard === 'low' ? 2 : 6, s.rules.parryWindow)) {
    if (!shot) { p.hs = s.rules.parryFreeze; p.conn = 0; }
    d.hs = 0;
    d.hist = consume(d.hist);
    d.meter = Math.min(METER_MAX, d.meter + 30);
    s.events.push({ t: 'parry', p: 1 - a, x: shot ? shot.x : d.x - face * 200, y: shot ? shot.y : 1100 });
    return;
  }
  // armor absorbs a strike or a shot in its window: the damage lands, the stun does not
  if (dm && dm.armor && d.mf >= dm.armor[0] && d.mf <= dm.armor[1] && (d.armorN ?? 0) < dm.armor[2]) {
    d.armorN = (d.armorN ?? 0) + 1;
    d.hp -= scaled(s, d, src.dmg ?? src.damage);
    d.hs = hitstop;
    if (!shot) { p.hs = hitstop; p.conn = 2; }
    s.events.push({ t: 'armor', p: a, x: shot ? shot.x : d.x - face * 200, y: shot ? shot.y : 1100 });
    if (d.hp <= 0) ko(s, 1 - a, face);
    return;
  }
  const atWall = (dx) => Math.abs(d.x + dx) >= s.rules.half + ctx.fighters[1 - a].idle.stand.push[0] - 30;   // its back to it
  const pushOut = (amount) => {
    const per = Math.round(amount / 8);
    if (atWall(face * 40) && !shot) { p.pushv = -face * per; p.pushn = 8; }
    else { d.pushv = face * per; d.pushn = 8; }
  };

  // AIR BLOCKING (system 'airblock'): a body in the air, in no move of its own, holding back, blocks an air attack or a
  // shot (a strike from the ground still hits it); its arc goes on, pushed back, no air normal after it
  if (airborne && d.st === 'air' && !d.mv && sys(s, 'airblock') && (shot || m.stance === 'air') && [1, 4, 7].includes(currentDir(d.hist))) {
    const lethal = shot ? shot.sup : m.kind === 'super';
    d.hp = Math.max(lethal ? 0 : Math.min(d.hp, 1), d.hp - (src.chip ?? 0));
    d.hs = hitstop - 2;
    if (!shot) { p.hs = hitstop - 2; p.conn = p.conn || 2; }
    d.vx = face * 12; d.airMove = 1;
    d.meter = Math.min(METER_MAX, d.meter + 10);
    s.events.push({ t: 'block', p: a, air: 1, x: shot ? shot.x : d.x - face * 200, y: shot ? shot.y : d.y + 1100, ...blow });
    if (d.hp <= 0) ko(s, 1 - a, face);
    return;
  }
  if (!airborne && canBlock(d, guard)) {
    // the guard bar (system 'guard'): a block wears it, an empty one is crushed open
    if (d.gd !== undefined) {
      d.gd -= Math.round((src.dmg ?? src.damage ?? 30) * 1.5) + 20;
      d.gdT = 0;
      if (d.gd <= 0) {
        d.gd = s.rules.guardMax;
        d.st = 'hit'; d.sf = 0; d.stun = s.rules.crushStun; d.low = 0; d.mv = null; d.hs = hitstop;
        react(d, 'crush', at, 2);
        if (!shot) { p.hs = hitstop; p.conn = 1; }
        s.events.push({ t: 'crush', p: a, x: d.x, y: 1300 });
        return;
      }
    }
    const chip = src.chip ?? 0;
    const lethal = shot ? shot.sup : m.kind === 'super';
    d.hp = Math.max(lethal ? 0 : Math.min(d.hp, 1), d.hp - chip);
    d.st = 'block'; d.sf = 0; d.stun = src.blockstun; d.low = currentDir(d.hist) === 1 ? 1 : 0; d.mv = null;
    react(d, 'block', at, hard);
    d.hs = shot ? hitstop - 2 : hitstop - 2;
    if (!shot) { p.hs = hitstop - 2; p.conn = p.conn || 2; }
    pushOut(push);
    d.meter = Math.min(METER_MAX, d.meter + 10);
    p.meter = Math.min(METER_MAX, p.meter + Math.round((src.meter ?? 20) / 2));
    s.events.push({ t: 'block', p: a, x: (shot ? shot.x : d.x - face * 200), y: shot ? shot.y : 1100, ...blow });
    if (d.hp <= 0) ko(s, 1 - a, face);
    return;
  }

  // IRON (a state's `armor`): the blow lands its damage, not its stun
  if (stateFactor(d, 'armor') === true) {
    d.hp -= byState(p, 'damage', scaled(s, d, src.dmg ?? src.damage));
    d.hs = hitstop;
    if (!shot) { p.hs = hitstop; p.conn = 1; }
    s.events.push({ t: 'armor', p: a, x: shot ? shot.x : d.x - face * 200, y: shot ? shot.y : 1100, state: d.ist[0] });
    if (d.hp <= 0) ko(s, 1 - a, face);
    return;
  }
  // a lock super catches: the rest is its script (lockStep)
  if (!shot && m.lock) {
    p.st = 'locking'; p.sf = 0; p.hitN = m.hits; p.conn = 1; p.air = 0; p.vx = 0;
    d.st = 'locked'; d.sf = 0; d.mv = null; d.air = 0; d.vx = 0; d.vy = 0; d.pushn = 0; d.stun = 0;
    s.lock = { by: a, kind: m.lock.kind, k: 0, c0: d.combo };
    s.events.push({ t: 'lock', p: a, kind: m.lock.kind, hits: m.lock.beats.length });
    lockBeat(s, a, m, 0);
    return;
  }
  const counter = d.st === 'move' && d.mv && d.mf < ctx.fighters[1 - a].moves[d.mv].startup;
  // the SPARK (system 'spark'): a counter hit struck on the strike's very first active frame, the blow and the opening
  // met in one frame: half again the damage, the moment held (rules.sparkStop more hitstop), meter
  const spark = !shot && counter && sys(s, 'spark') && p.mf === m.startup;
  let dmg = byState(p, 'damage', scaled(s, d, src.dmg ?? src.damage));
  if (spark) dmg = Math.floor((dmg * 3) / 2);
  else if (counter) dmg = Math.floor((dmg * 6) / 5);
  d.hp -= dmg;
  // (a move's PRICE, the first time it lands: the thrower's own health, never the last of it)
  if (!shot && m.price && !p.conn) p.hp = Math.max(1, p.hp - m.price);
  d.combo++;
  d.mv = null;
  d.air = 0;
  d.hs = hitstop + (spark ? s.rules.sparkStop : 0);
  if (!shot) { p.hs = d.hs; p.conn = 1; }
  p.meter = Math.min(METER_MAX, p.meter + (src.meter ?? 20) + (spark ? s.rules.sparkMeter : 0));
  d.meter = Math.min(METER_MAX, d.meter + Math.round((src.meter ?? 20) / 2));
  const knock = shot ? (shot.sup ? 'down' : 'none') : m.knock;
  // the BOUND (bound): a heavy blow on a body already falling in a juggle slams it to the floor and it bounds back up,
  // once a combo, the juggle given back boundJuggle hits
  const bound = d.bnd === 0 && !shot && d.st === 'fall' && m.strength === 'H' && sys(s, 'bound');
  if (airborne || knock === 'launch' || knock === 'down') {
    d.st = 'fall'; d.sf = 0;
    react(d, knock === 'launch' ? 'launch' : airborne ? 'air' : guard === 'low' ? 'sweep' : 'down', at, hard, counter ? 1 : 0);
    d.vy = knock === 'launch' ? 105 : airborne ? 55 : 45;
    d.vx = face * (knock === 'launch' ? 10 : 20);
    if (d.y <= 0) d.y = 1;
    d.jug++;
    if (bound) { d.bnd = 1; d.y = 1; d.vy = s.rules.boundVy; d.vx = face * 6; d.jug = Math.max(0, d.jug - s.rules.boundJuggle); s.events.push({ t: 'bound', p: a, x: d.x, y: 200 }); }
  } else {
    d.low = stanceOf(d) === 'crouch' ? 1 : 0;
    d.st = 'hit'; d.sf = 0; d.stun = src.hitstun + (counter ? 2 : 0);
    react(d, 'hit', at, hard, counter ? 1 : 0);
    pushOut(push);
  }
  if (spark) s.events.push({ t: 'spark', p: a, dmg, ...blow });
  s.events.push({ t: counter ? 'counter' : 'hit', p: a, dmg, x: shot ? shot.x : d.x - face * 150, y: shot ? shot.y : 1100, combo: d.combo, ...blow, ...(spark ? { spark: 1 } : {}) });
  if (d.hp <= 0) ko(s, 1 - a, face);
}

function ko(s, i, face) {
  const d = s.p[i];
  d.hp = 0; d.ko = 1; d.st = 'fall'; d.sf = 0; d.vy = Math.max(d.vy, 70); d.vx = face * 24; d.mv = null;
  if (d.y <= 0) d.y = 1;
  if (s.phase === 'fight') { s.phase = 'ko'; s.pf = 0; s.events.push({ t: 'ko', p: i }); }
}

// ── rounds ───────────────────────────────────────────────────────────────────────────────────────────────────

// Resolve after both players and all contacts. Neither seat wins on processing order.
// A grab must survive the escape window. An airborne fighter can recover over a line.
function scoreFinish(s) {
  const why = s.rules.finish;
  const scored = [false, false];
  if (why === 'ring') {
    s.p.forEach((p,i) => {
      if (p.y <= 0 && p.st !== 'air' && p.st !== 'thrown' && p.st !== 'locked' &&
          Math.abs(p.x) >= s.rules.edge) scored[1-i] = true;
    });
  } else {
    for (const e of s.events) {
      if (e.t === 'throw' || (why === 'touch' && ['hit','counter','riposte'].includes(e.t))) scored[e.p] = true;
    }
  }
  if (!scored[0] && !scored[1]) return;
  const w = scored[0] === scored[1] ? -1 : scored[0] ? 0 : 1;
  s.verdict = { why, w, frame:s.f };
  s.roundWinner = w;
  s.phase = 'ko';
  s.pf = 0;
  s.events.push({t:'verdict', ...s.verdict});
}

function rounds(s, ctx) {
  const R = s.rules;
  if (s.phase === 'fight') {
    if (s.lock?.kind === 'cutscene') return;   // the clock stops for a cutscene
    s.timer--;
    if (s.timer <= 0) {
      s.timer = 0;
      const r = s.p.map((p, i) => (p.hp * 1000) / ctx.fighters[i].hp);
      s.roundWinner = r[0] > r[1] ? 0 : r[1] > r[0] ? 1 : -1;
      s.phase = 'ko'; s.pf = 0;
      s.events.push({ t: 'time' });
    }
    return;
  }
  if (s.phase === 'ko') {
    s.pf++;
    if (s.pf === 1 && s.roundWinner === null) {
      const k = s.p.map((p) => p.ko);
      s.roundWinner = k[0] && k[1] ? -1 : k[0] ? 1 : 0;
    }
    if (s.pf >= R.koHold) {
      const w = s.roundWinner;
      if (w >= 0) s.wins[w]++;
      for (let i = 0; i < 2; i++) {
        const p = s.p[i];
        if (NEUTRAL.has(p.st) || p.st === 'land') { p.st = i === w ? 'win' : (w === -1 ? 'stand' : 'lose'); p.sf = 0; }
      }
      const done = s.wins.some((n) => n >= R.rounds) || s.round >= R.rounds * 2 + 1;
      s.phase = done ? 'matchEnd' : 'roundEnd';
      s.pf = 0;
      if (done) s.winner = s.wins[0] > s.wins[1] ? 0 : s.wins[1] > s.wins[0] ? 1 : -1;
      s.events.push({ t: done ? 'match' : 'roundEnd', w: done ? s.winner : w });
    }
    return;
  }
  if (s.phase === 'roundEnd') {
    s.pf++;
    if (s.pf >= R.roundGap) nextRound(s, ctx);
    return;
  }
  if (s.phase === 'matchEnd') s.pf++;
}

function nextRound(s, ctx) {
  const meters = s.p.map((p) => p.meter);
  const schemes = s.p.map((p) => p.scheme);
  const hist = s.p.map((p) => p.hist);
  s.p = [0, 1].map((i) => ({ ...newPlayer(i, ctx.fighters[i], s.rules, meters[i], schemes[i]), hist: hist[i] }));
  s.shots = [];
  delete s.lock;
  delete s.verdict;
  s.round++;
  s.timer = s.rules.timer * 60;
  s.phase = 'intro';
  s.pf = 0;
  s.roundWinner = null;
}

/** A short, stable fingerprint of a state (replay checks): all of it but the rules it was given and the frame's events. */
export function versusHash(s) {
  const { rules: _r, events: _e, ...fight } = s;
  const str = JSON.stringify(fight);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

/**
 * A LEVEL'S TASKS — its fights in order, each one of the game's kept fights (fights.js `gameworld.fights`, settled in the
 * practice door's game room) laid in a place the level gives, by the room's own rules (gameroom/fight.js layFight). The
 * level is the geocube's (a building's rooms); the fight is the room's; this lays one in the other.
 *
 *   goal: { tasks: [{ fight: '<a kept fight's name>', at: '<a room of the building>' }, …] }
 *     in the order they are fought. Each is sealed at its room's doorways from the moment the hero steps into its ring
 *     until its last wave is down; the last one down ends the level. The hero's hp is the tasks' (a hit FIGHT_HIT of a
 *     hundred); a death begins the fight it fell in again, at the doorway it came in by.
 *   { rest: true, at: '<a room>' } a SHRINE between them (the Ebon Spirits rail's): a font at the room's middle, walked
 *     into it is the rest (the health full, the flasks refilled) and the place a death goes back to, every fight from the
 *     next one on begun again (wave-gauntlet.js `rests`). A hero whose feel carries a flask (feel/lower.js) drinks it on
 *     the tasks' own hp, its flasks counted on the HUD (wave-gauntlet.js `flask`).
 *
 *   TASK_KINDS                 the closed table (a new kind a row): fight, rest
 *   readTasks(v, { fights, at }) → v, checked (throws, teaching): each names a kept fight and a room
 *   taskFoeIds(G)              → the bestiary ids the levels' tasks wake (they are fielded, so they are made)
 *   layTasks(G, level, stage)  → { laid: [{ task, fight, room, fight: the laid fight, placed, laws }], props, mechanic,
 *                                audits, findings } for a building stage: each fight laid in its room (its doorways the
 *                                ways), its pieces as the stage's props (era/compose-dress.js PIECES), its foes placed,
 *                                the wave gauntlet over them all (an arena a task: entered at its ring, its doorways
 *                                sealed while it stands), and the way a scripted player walks them; `start` where the
 *                                hero begins when the level opens in a pit it fights in (on its sand, at its way in)
 *   tasksCast(G, level, stage, { refs, hero }) → { figures, entities, pilot, props } the foes stood asleep, the pilot
 *                                made hittable, the props (a stage's extra, as a gauntlet's cast is)
 *   PROP_OF                    a room primitive's piece on a stage
 *
 * Pure.
 */
import { pitRadius } from '../era/pit.js';
import { layFight } from '../gameroom/fight.js';
import { roomNeeds } from '../gameroom/needs.js';
import { fightLaws, fitsLaw } from '../gameroom/laws.js';
import { PRIMITIVES } from '../gameroom/primitives.js';
import { withProgram } from '../era/programs.js';
import { townPlan } from './town-places.js';
import { readStoreys } from '../era/storeys.js';
import { feelRule, feelCard } from './feel/lower.js';
/** a world's feel's card's `hurt` (what a blow does to the hero, feel/cards.js), or null */
const hurtOf = (G) => { try { return G.feel ? feelCard(G.feel).hurt ?? null : null; } catch { return null; } };
import { PRAETORS, PRAETOR_SHIELD, PRAETOR_MOVES, PRAETOR_ARM, praetorBoss, praetorPace } from './praetors.js';
import { libraryFigure } from './stage-figures.js';
import { bossRule, bossMind } from '../boss/stand.js';
import { fightOf, fightCast, fightWaves, fightPlacements, FIGHT_HIT, taskFoeIds } from './fights.js';
export { taskFoeIds };
import { standFoe, standSummoner, summonIds, bestiaryOf, stompOf, targetRimOf } from './foes.js';
import { PERSON } from './quick.js';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const r3 = (v) => Math.round(v * 1000) / 1000;
/** A room primitive's piece on a stage (era/compose-dress.js PIECES); a mark and a deck stand none. */
export const PROP_OF = Object.freeze({ 'cover-low': 'barrier', 'cover-tall': 'shelves', pillar: 'pillar', perch: 'perch', urn: 'urn', font: 'font', dais: 'dais', crate: 'crate' });

export { TASK_KINDS, readTasks } from './task-read.js';

// where two joined rooms' doorway stands: the middle of the wall they share
function doorway(a, b) {
  const lo = (u0, u1, v0, v1) => (Math.max(u0, v0) + Math.min(u1, v1)) / 2;
  if (Math.abs(a.x + a.w - b.x) < 1e-6) return [a.x + a.w, lo(a.y, a.y + a.d, b.y, b.y + b.d)];
  if (Math.abs(b.x + b.w - a.x) < 1e-6) return [a.x, lo(a.y, a.y + a.d, b.y, b.y + b.d)];
  if (Math.abs(a.y + a.d - b.y) < 1e-6) return [lo(a.x, a.x + a.w, b.x, b.x + b.w), a.y + a.d];
  if (Math.abs(b.y + b.d - a.y) < 1e-6) return [lo(a.x, a.x + a.w, b.x, b.x + b.w), a.y];
  return null;
}

/** the id of the wave gauntlet a building's tasks are fought as (its bus vars named by it: wave-gauntlet.js) */
export const TASKS_GAUNTLET = 'tasks';
/** how fast a Praetor turns to keep the knight before it between its moves, radians a second (about 230 degrees) */
const PRAETOR_TURN = 4;
/** and one behind a tall shield, slower (about 86 degrees a second): the shield's weight, so the knight can come round it, as
 *  its habit teaches; walking his guard round it at two metres he gains on it, a roll past it puts him at its back */
export const PRAETOR_SHIELD_TURN = 1.5;
/** the light a Praetor's guard flashes when it blocks a blow (its body's `blockTint`: cold steel, told from the hit's ember) */
const PRAETOR_BLOCK_TINT = '#9cc4ff';
/** the patterns whose blow lands away from the body that throws it (boss/patterns.js): their floor marks kept where a
 *  Praetor's others are read off its body (`marked`) */
const THROWN = Object.freeze(['rain', 'barrage', 'lock', 'strafe', 'grid', 'toss', 'venom', 'boulder', 'lances', 'volley']);
/** the light a Praetor flashes when a blow lands on it (its body's `hitTint`: a hot ember over its own, read in any arena's
 *  light, the barrow's cold white among them) */
const PRAETOR_HIT_TINT = '#ff7a2a';
/** how far outside a pit's ring the hero comes onto its sand, metres */
const PIT_STEP = 0.6;

export function layTasks(G, level, stage) {
  // (a TOWN's places in place of a building's rooms, town-places.js: a geotown walked down its main street, its fights
  // laid along it, each place's ends sealed across the street)
  const town = stage.manifest?.kind === 'geocube' && stage.manifest.show === 'geotown';
  const tasks = G.levels[level]?.goal?.tasks ?? [], plan = town ? townPlan(stage.manifest) : withProgram(stage.manifest), needs = roomNeeds(G);
  // (the building's fog gate, `gate`: the colour of every fight's seals across its doorways; unsaid, the gauntlet's own)
  const gate = G.levels[level]?.building?.gate;
  // (each room on its own floor: a room a storey up stands on the floor its storey's rooms are raised to, era/storeys.js;
  // the plan's rooms say their storey and the stage sets the floors as it assembles, so a fight or a shrine up the stair
  // is laid at that floor, not under it)
  const storeyed = plan.rooms.some((r) => r.storey > 0) ? plan.rooms.map((r) => ({ ...r, storey: r.storey ?? 0, box: [r.x, r.y, r.x + r.w, r.y + r.d] })) : plan.rooms;
  if (storeyed !== plan.rooms) readStoreys(storeyed);
  const rooms = new Map(storeyed.map((r) => [r.id, r])), findings = [...(plan.findings ?? [])];
  // each room's doorways, and the one it is come into by (the link that leads to it from the way in); a town's places
  // carry their own
  const doors = plan.doors ?? new Map(plan.rooms.map((r) => [r.id, []]));
  for (const L of plan.links) {
    const a = rooms.get(L.from), b = rooms.get(L.to), at = a && b ? doorway(a, b) : null;
    if (!at) continue;
    doors.get(a.id).push({ id: `${L.from}>${L.to}`, at, to: L.to });
    doors.get(b.id).push({ id: `${L.from}>${L.to}`, at, to: L.from, into: true });
  }
  const laid = [], props = [], arenas = [], via = [], rests = [], bestiary = bestiaryOf(G);
  let start = null;
  tasks.forEach((T, k) => {
    // (a REST: the shrine at the room's middle, before the next fight; a font drawn there. After the last fight there is
    // no fight to go back to: it is left out, said)
    if (T.rest) {
      const R = rooms.get(T.at);
      if (!R) { findings.push(`task ${k + 1}: the ${town ? 'town has no place' : 'building has no room'} '${T.at}' (${plan.rooms.map((r) => r.id).join(', ')})`); return; }
      if (!tasks.slice(k + 1).some((x) => x.fight !== undefined)) { findings.push(`task ${k + 1} (the shrine in the ${T.at}): no fight after it to go back to: left out`); return; }
      const at = [r3(R.x + R.w / 2), r3(R.y + R.d / 2), r3(R.z0 ?? 0)];
      // (a shrine up the stair rests only on its own floor: its zone is not planar there, era/storeys.js)
      rests.push({ at, arena: arenas.length, ...(at[2] > 0 ? { planar: false } : {}) });
      props.push({ id: `${T.at}/rest`, kind: 'font', room: R.id, at: [at[0], at[1]], facing: '+y' });
      via.push(at.slice());
      return;
    }
    const F = fightOf(G, T.fight), R = rooms.get(T.at);
    if (!F) { findings.push(`task ${k + 1}: no kept fight '${T.fight}'`); return; }
    if (!R) { findings.push(`task ${k + 1}: the ${town ? 'town has no place' : 'building has no room'} '${T.at}' (${plan.rooms.map((r) => r.id).join(', ')})`); return; }
    // (the room it is come into by: a doorway from the way in's side; the building's first room, by its front, -y)
    const ways = doors.get(R.id), entry = ways.find((w) => w.into)?.id ?? null, from = entry ? null : [R.x + R.w / 2, R.y];
    // (a room made a fighting PIT, its plot's `pit`: the fight laid on the square round its sand, so its ring and its boss
    // stand on the sand and the tiers bound it, and the sand left bare of the fight's pieces: era/pit.js)
    const pitW = plan.plot && plan.plot[R.id] && plan.plot[R.id].pit, sandR = pitW ? pitRadius(R.w, R.d, pitW) : 0;
    const box = pitW ? { x: r3(R.x + R.w / 2 - sandR), y: r3(R.y + R.d / 2 - sandR), w: r3(sandR * 2), d: r3(sandR * 2), h: R.h, z: R.z0 ?? 0 }
      : { x: R.x, y: R.y, w: R.w, d: R.d, h: R.h, z: R.z0 ?? 0 };
    const fight = layFight(needs, { kind: F.kind, seed: F.seed, box, ways: ways.map((w) => ({ id: w.id, at: w.at })), entry, from });
    const laws = [...fightLaws(fight.local, needs), fitsLaw(box, needs, F.kind)];
    // (in a PIT the way in is up its tiers: the hero comes onto the sand at the ring's edge on the way in, PIT_STEP outside
    // it, so the follow camera stands clear of the tiers behind him; where a level opens and where a death there puts
    // it. Any other room's way in is its doorway, as it was)
    const onSand = (q) => {
      if (!pitW) return q.slice();
      const G0 = fight.anchors.ring, dx = q[0] - G0.at[0], dy = q[1] - G0.at[1], l = Math.hypot(dx, dy) || 1, k = G0.r + PIT_STEP;
      const x = G0.at[0] + (dx / l) * k, y = G0.at[1] + (dy / l) * k, m = 1.5;
      return [r3(Math.min(box.x + box.w - m, Math.max(box.x + m, x))), r3(Math.min(box.y + box.d - m, Math.max(box.y + m, y))), box.z];
    };
    const placed = fightPlacements(G, fight, fightCast(G, F.kind, F.waves ?? null), { tag: `t${k + 1}` });
    for (const p of pitW ? [] : fight.primitives) {
      const kind = PROP_OF[p.kind];
      if (!kind || PRIMITIVES[p.kind].mark) continue;
      props.push({ id: `${T.at}/fight/${p.id}`, kind, room: R.id, at: [p.at[0], p.at[1]], facing: p.rot === 90 ? '+x' : '+y' });
    }
    arenas.push({
      waves: placed.map((wave) => ({ foes: wave.map((f) => ({ id: f.id, at: f.at })) })),
      enter: { at: fight.anchors.ring.at.slice(), radius: fight.anchors.ring.r },
      // (a town's place its own lines of seals across its open ends, town-places.js; a room its doorways)
      seals: R.seals ? R.seals.map((q) => ({ at: q.at.slice(), radius: 1.4, back: q.back.slice() })) : fight.anchors.ways.map((w) => ({ at: w.at.slice(), radius: 1.4, back: w.back.slice() })),
      start: onSand(fight.anchors.spawn),
      ...(gate ? { gate: { color: gate } } : {}),
      // (a summoner's summons, put away with its fight at a death so its duel begins clean: never woken by it, its own call's)
      ...((kin) => (kin.length ? { kin } : {}))(placed.flat().flatMap((f) => (bestiary[f.eid]?.summons ? summonIds(f.id, bestiary[f.eid].summons) : []))),
    });
    // (a level begun IN a pit, its first fight in the room it is entered by: the hero starts on the sand at the fight's
    // way in, never up the tiers outside it; any other room is fought from where the hero comes in, as before)
    if (pitW && !arenas.slice(0, -1).length && R.id === plan._program?.entry) start = onSand(fight.anchors.spawn);
    // (the way a scripted player takes it: in by its doorway, to its ring)
    via.push(fight.anchors.spawn.slice(), fight.anchors.ring.at.slice());
    laid.push({ task: k + 1, name: T.fight, room: T.at, kind: F.kind, fight, placed, laws, waves: fightWaves(G, F.kind, F.waves ?? null) });
    for (const l of laws) if (!l.holds) findings.push(`task ${k + 1} (${T.fight} in the ${T.at}): ${l.law}: ${l.says}`);
    if (fight.left.length) findings.push(`task ${k + 1} (${T.fight} in the ${T.at}): left out before a doorway: ${fight.left.join(', ')}`);
  });
  // (the hero's FLASK, where its feel carries one (feel/lower.js): its heal on the gauntlet's own hp, and its count)
  const FL = (() => { try { return G.feel ? feelRule(G.feel).flask ?? null : null; } catch { return null; } })();
  // (and a blow the hero takes felt, where its feel's card says so: its `hurt.shake`, the camera shaken, wave-gauntlet.js
  // `struck`)
  const HS = hurtOf(G)?.shake;
  // (a level with shrines, the knight's, is walked as the player likes: a room passed by never keeps its boss away)
  const mechanic = arenas.length ? { kind: 'wave-gauntlet', id: TASKS_GAUNTLET, arenas, hits: FIGHT_HIT, checkpoint: 1, ...(rests.length ? { rests, skip: arenas.some((A) => A.enter) } : {}), ...(FL ? { flask: { heal: FL.heal, charges: FL.charges } } : {}), ...(HS > 0 ? { struck: { shake: HS } } : {}) } : null;
  const last = via.length ? via[via.length - 1] : null;
  const audits = last ? [{ kind: 'walkto', via: via.slice(0, -1).map((p) => p.map(r3)), target: last.map(r3) }] : [];
  return { laid, props, mechanic, audits, findings, ...(rests.length ? { rests } : {}), ...(start ? { start } : {}) };
}

/** A Praetor stood as its duel (above): the director's rule over its moves and phases, its boss's mind, its size */
function praetorFoe(e, id, k, box = null) {
  const P = PRAETORS[id], H = r3(2 * PERSON.c * P.tier), R = r3(0.3 * P.tier);
  // (kept to its fight's ground, a pit's sand: its charges and carried lunges stop at its edge, a body's width in)
  const m = R + 0.3, field = box ? [r3(box.x + m), r3(box.y + m), r3(box.x + box.w - m), r3(box.y + box.d - m)] : null;
  // (its blows its WEAPON's, `arm` (boss.js): every hazard of a move it does not throw held to the weapon's reach, each
  // such move taken only from within it (the director's `reach`, `closes`), and its mind's plain blow struck at it)
  const arm = P.arm ?? PRAETOR_ARM, B0 = bossRule(praetorBoss(id), { seed: k, first: 2 });
  const marked = Object.keys(P.moves).filter((mv) => THROWN.includes(P.moves[mv].pattern));
  const moves = Object.fromEntries(Object.entries(B0.moves).map(([mv, M]) => [mv, marked.includes(mv) || M.pattern === 'charge' || M.carries ? M : { ...M, reach: r3(Math.min(M.reach ?? arm, arm * 0.9)) }]));
  const { scale: _s, ...body } = e.body;
  // (a blow that lands on it lights it a moment, `hitTint`: the knight sees his cut land)
  return { ...e, body: { ...body, scale: P.tier, hpBar: 'none', radius: R, egg: { a: r3(0.42 * P.tier), c: r3(H / 2), cz: r3(H / 2) }, hitTint: PRAETOR_HIT_TINT, ...(P.shield ? { blockTint: PRAETOR_BLOCK_TINT } : {}),
    // (a SOLID body, its egg's: the knight is stopped at it and never walks through, core.js stepBodyCollisions)
    collide: { a: r3(0.42 * P.tier), c: r3(H / 2), cz: r3(H / 2) } },
    // (its pace its own walk's, praetors.js praetorPace: the class's speed over a slow walk slid its feet and read as a body
    // that only follows)
    rule: { ...e.rule, ...praetorPace(id), collideHeight: H, collideRadius: R, boss: { ...B0, moves, praetor: id, title: '', arm, closes: true, counts: true, marks: 'none', recover: true, faces: P.shield ? PRAETOR_SHIELD_TURN : PRAETOR_TURN, ...(marked.length ? { marked } : {}), ...(field ? { field } : {}), ...(P.shield ? { shield: true } : {}) },
      // (its SHIELD, a Praetor's that carries one: the guard rule's block (worlds/controllable/boss.js raises it between its
      // moves), never a parry (`parry: 0`), three blows blocked and it breaks into a stagger two and a half seconds long)
      ...(P.shield ? { guard: { ...PRAETOR_SHIELD } } : {}),
      // (it always knows where the knight is and never gives up its blade: a mind that sees, or remembers, searches when
      // the knight is out of its eye, and one whose swings do not land for five seconds stands off four, both of which a
      // duel read as a body wandering with no aim; `perception` unsaid is the arena's brain, knowing)
      meleeGiveUp: 0,
      ...(Array.isArray(e.rule.loadout) ? { loadout: e.rule.loadout.map((l) => (l && l.strike === 'melee' ? { ...l, strikeReach: r3(arm * 0.85) } : l)) } : {}),
      mind: Object.fromEntries(Object.entries({ ...(e.rule.mind ?? {}), ...bossMind(praetorBoss(id)), rank: 'boss' }).filter(([k]) => k !== 'perception')) } };
}

export function tasksCast(G, level, stage, { refs = {}, hero = true } = {}) {
  const L = layTasks(G, level, stage);
  if (!L.mechanic) return null;
  const B = bestiaryOf(G), figures = {}, entities = [], part = { figures, entities }, ctx = { rim: targetRimOf(G), sheets: {} };
  let k = 0;
  for (const t of L.laid) for (const p of t.placed.flat()) {
    // (a Praetor stands on the figure the hero door made from its words, where the run made one: in its own stance
    // standing and stalking on its own walk, its figure's clips: praetors.js PRAETOR_MOVES)
    // (its weapon DRAGGED where its row says so: praetors.js `drag`, the page's chain and ball)
    const own = PRAETORS[p.eid] && refs[p.eid] ? { figure: { ...libraryFigure(refs[p.eid], { moves: { ...PRAETOR_MOVES } }), ...(PRAETORS[p.eid].drag ? { drag: { ...PRAETORS[p.eid].drag } } : {}) } } : {};
    const one = (q, more = {}) => standFoe(G, part, q, { ref: refs[q.eid] ?? null, more: { dormant: true, modeRefs: refs, ...more }, ctx, ...(q.id === p.id ? own : {}) });
    const q = { id: p.id, eid: p.eid, entry: p.rank ? { ...B[p.eid], rank: p.rank } : B[p.eid], at: p.at.slice(), heading: p.heading };
    // (a SUMMONER (a Praetor that calls the dead): its summons stood asleep with it, called by it once it is woken)
    const e = q.entry?.summons ? standSummoner(q, B, one) : one(q);
    // (an EBON PRAETOR, its bestiary id a Praetor's (praetors.js): its duel the boss director's (its named moves at its
    // phases' tempo, each told and opened after; its class's own blows between them), its mind a boss's crossing its
    // phases, its height its tier's, its bar across the top)
    if (PRAETORS[p.eid] && e) part.entities[part.entities.indexOf(e)] = praetorFoe(e, p.eid, ++k, t.fight.box);
  }
  // (the hero SOLID where a Praetor is (it is stopped at the Praetor's body, core.js), and lit its feel's colour when a blow
  // lands on it, its card's `hurt.tint`, the page's hitTint)
  const solid = hero && entities.some((e) => e.body?.collide), tint = hurtOf(G)?.tint;
  const pilot = { ...(hero ? { rule: { stomp: stompOf(G) } } : {}), body: { hittable: true, radius: 0.5, egg: { ...PERSON, cz: hero ? PERSON.c : PERSON.c - 1.7 }, ...(solid ? { collide: { a: 0.35, c: PERSON.c, cz: PERSON.c } } : {}), ...(hero && typeof tint === 'string' ? { hitTint: tint } : {}) } };
  return { figures, entities, pilot, props: L.props };
}

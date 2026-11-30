/**
 * BATTLE LEVELS — a book whose battles are fought on boards (`battles.on: 'board'`): each stage that meets packs is a
 * tactics battle on its own ground, the whole level. The stage is laid as ever (its trail, its geocube or kit); its
 * `board` is the battle (board/board-scene.js boardOverWorld lays it over the stage when the level is made): the party
 * the book's (battles.js battleParty: the hero and the cast who join, each in a class, standing as their own stored
 * heroes), deployed on the board's near rows; the stage's packs the foes, in its far rows; the hero's fall the battle
 * lost. The level ends where the board says (the `board` mechanic), and the party and bag are carried as the party
 * battles carry them (the `party` and `bag` mechanics).
 *
 * The book's stages are an epoch's dots (board/board-map.js): its first level the epoch's map, a diorama in the first
 * stage's geocube, each stage a dot on it in story order, each dot's road opening when the dot before it is won; every
 * dot's level is left, when won, back to the map (its `map` exit), and the map is left by the dot the party walks to.
 *
 *   boardLevelOrder(G, stage, { ref, title, packs, figures?, seed?, exit?, scenes? }) → { tool: 'create_sketch', args: { title, manifest } }
 *     figures: { <member id>: <stored hero ref> }; exit: the way the level is left when won (the map's);
 *     draw: a skirmish's packs (weakest first): no packs of its own, one drawn from these as the party stands
 *   mapLevelOrder(G, { ref, dots, geocube?, name?, seed?, scenes? }) → { tool: 'create_sketch', args: { title, manifest } }
 *     scenes: the story's, in the level's slots (story.js: a battle's before and after, a map's begin), the story slice
 *     carried when the book's scenes use flags; none, no play at all
 *     dots: [{ id, name, kind, ref, gate? }] (board-map.js's, each its level's ref)
 *   epochDots(stages, refs, battles, skirmish?) → dots   the stages as the epoch's dots: a stage that meets packs a battle,
 *     any other a story stop; each gated on the story dot before it. skirmish: { <stage index>: ref }, a skirmish dot after
 *     that stage's, open once it is won, fought again as often as the party likes
 *   skirmishStages(stages, battles) → [stage index]   where an area's skirmish stands: on the ground of its first battle
 *   bookEpochs(G, stages) → [{ name, at: [stage index] }]   the book's epochs (battles.board.epochs; else each level its
 *     own), each its stages in play order
 *   epochDraw(G, stages, battles, at) → [pack]   a skirmish's packs in an epoch: the book's packs met by the epoch's end
 *     (two at least), so a later epoch's skirmish meets harder foes
 *   rtsLevelOrder(G, stage, { ref, title?, quick }) → { tool: 'create_sketch', args: { title, manifest } }   a quick
 *     skirmish (goal conquer): the stage laid as ever, a skirmish over its spots (board-rts.js; the player's base its
 *     near side, the enemy's its far), the level ending on the board; its economy and commanders where the quick says
 *   tdLevelOrder(G, stage, { ref, title?, quick }) → { tool: 'create_sketch', args: { title, manifest } }   a quick
 *     defence on a board (quick.board): the stage laid as ever, a tower defence over its spots (board-td.js; the
 *     spawns its far row, the base its near), its waves and lives the quick's; the level ends on the board
 *   BOARD_CAP   how many of the party fight a battle, unless the book's board says
 *   MAP_DOTS    the most dots one map holds (a longer book keeps its levels in a row, with no map)
 */
import { battleParty, PARTY_SLICE, BAG_SLICE, PACKS } from './battles.js';
import { storyCarried, STORY_SLICE } from './levels.js';
import { resolveTechDirection } from './tech-direction.js';
import { technologyOfWords } from './compose.js';
import { interfaceLook } from '../playscape/ui/interface-look.js';

// a world's `ui` as a board takes it (board/board-ui.js): the look the interface department resolved, its languages; a
// world without `ui` gives none, and its boards draw their own panels
const boardUi = (G) => (G.ui === undefined ? {} : { ui: { theme: interfaceLook(G).theme, ...(G.ui.languages ? { languages: G.ui.languages } : {}), ...(G.ui.language ? { language: G.ui.language } : {}) } });

export const BOARD_CAP = 4;
export const MAP_DOTS = 24;
export const MAP_SLICE = 'campaign';
const MAP_SIZE = { cols: 16, rows: 12 };
const MAX_FOES = 8;
const OWN = ['classes', 'skills', 'foes', 'items', 'gear'];

export function boardLevelOrder(G, stage, { ref, title, packs = [], figures = {}, seed = 1, exit = null, draw = false, scenes = [] } = {}) {
  const B = G.battles ?? {}, opts = B.board ?? {};
  const name = title ?? `${G.name ?? G.id} · ${stage.level} · ${stage.node}`;
  const party = battleParty(G).map((p) => ({ id: p.id, class: p.class, name: p.name, ...['level', 'bonus', 'classes', 'gear'].reduce((o, k) => (p[k] !== undefined ? { ...o, [k]: p[k] } : o), {}), ...(figures[p.id] ? { figure: figures[p.id] } : {}) }));
  let n = 0;
  const foes = packs.flat().slice(0, MAX_FOES).map((foe) => ({ id: `foe-${++n}`, foe }));
  const own = Object.fromEntries(OWN.filter((k) => B[k] !== undefined).map((k) => [k, B[k]]));
  const battle = { party, ...(draw ? { draw: draw.map((p) => p.slice(0, MAX_FOES)) } : { foes }), deploy: 'near', cap: opts.cap ?? BOARD_CAP, seed: `${G.id}:${seed}`, rules: { lose: { leader: 'hero' }, ...(opts.rules ?? {}) }, ...(Object.keys(own).length ? { rpg: own } : {}) };
  const board = { ...(opts.cols !== undefined ? { cols: opts.cols } : {}), ...(opts.rows !== undefined ? { rows: opts.rows } : {}), battle, ...(opts.talk ? { talk: opts.talk } : {}), ...boardUi(G) };
  const game = { levelRef: ref, mechanics: [{ kind: 'board', ...(exit ? { exit } : {}) }, { kind: 'party', slice: PARTY_SLICE }, { kind: 'bag', slice: BAG_SLICE }] };
  return { tool: 'create_sketch', args: { title: name, manifest: { ...stage.manifest, title: name, board, ...slotPlay(G, scenes), game } } };
}
// a level's story slots, as its play: its scenes, and the story slice they ride
const slotPlay = (G, scenes) => (scenes.length ? { play: { scenes, ...(storyCarried(G) ? { carry: STORY_SLICE } : {}) } } : {});

// a skirmish's side, as its level keeps it: a civilization in its own words (the world's, by its id, or one composed from
// words), the kit and seed it is tunnelled on, its colour (board/board-rts-look.js rtsSides)
function rtsSide(G, W, v, at) {
  const kit = W?.style?.kit ?? 'isekai-meadow', seed = W?.seed ?? 1, civ = W?.civilizations?.[v];
  if (civ) {
    const D = resolveTechDirection(G, v);
    return { civ, kit, seed, ...(D ? { team: D.team } : {}) };
  }
  const T = technologyOfWords(v);
  if (!T.technology) throw new Error(`gameworld: quick.sides[${at}] '${v}' is neither a civilization of the world (${Object.keys(W?.civilizations ?? {}).join(', ') || 'it keeps none'}) nor words naming what one crafts ('armoured walkers, laser carbines, a sentry turret')`);
  const first = String(v).split(/[,;:]/)[0].trim();
  return { civ: { name: first.charAt(0).toUpperCase() + first.slice(1), technology: T.technology }, kit, seed };
}

export function rtsLevelOrder(G, stage, { ref, title, quick: Q, world: W } = {}) {
  const name = title ?? `${G.name ?? G.id} · ${stage.level} · ${stage.node}`, own = Q.board === undefined || Q.board === true ? {} : Q.board;
  const sides = Q.sides ? Object.fromEntries(Q.sides.map((v, i) => [i ? 'enemy' : 'player', rtsSide(G, W, v, i)])) : null;
  const rts = { ...(own.gold !== undefined ? { gold: own.gold } : {}), ...(sides ? { sides } : {}), ...(Q.doctrine ? { doctrine: { player: Q.doctrine } } : {}), ...(Q.match ? { match: true } : {}),
    // the economy (a commander brings it): one resource, battery depots and their charge, exchanges
    ...(Q.economy || Q.commander ? { economy: Q.economy && Q.economy !== true ? { ...Q.economy } : true } : {}),
    ...(Q.commander ? { commander: typeof Q.commander === 'string' ? { player: Q.commander } : { ...Q.commander } } : {}) };
  const board = { ...(own.cols !== undefined ? { cols: own.cols } : {}), ...(own.rows !== undefined ? { rows: own.rows } : {}), rts };
  return { tool: 'create_sketch', args: { title: name, manifest: { ...stage.manifest, title: name, board, game: { levelRef: ref, mechanics: [{ kind: 'board' }] } } } };
}

export function tdLevelOrder(G, stage, { ref, title, quick: Q } = {}) {
  const name = title ?? `${G.name ?? G.id} · ${stage.level} · ${stage.node}`, own = Q.board === true ? {} : Q.board;
  const td = { ...(Q.waves !== undefined ? { waves: Q.waves } : {}), ...(Q.lives !== undefined ? { lives: Q.lives } : {}), ...(own.gold !== undefined ? { gold: own.gold } : {}) };
  const board = { ...(own.cols !== undefined ? { cols: own.cols } : {}), ...(own.rows !== undefined ? { rows: own.rows } : {}), td, ...boardUi(G) };
  return { tool: 'create_sketch', args: { title: name, manifest: { ...stage.manifest, title: name, board, game: { levelRef: ref, mechanics: [{ kind: 'board' }] } } } };
}

const dotId = (s) => `${s.level}-${s.index}`.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'dot';
const words = (s) => String(s).replace(/[-_]/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase());

export function skirmishStages(stages, battles = []) {
  const seen = new Set();
  return stages.map((s, i) => i).filter((i) => battles[i]?.length && !seen.has(stages[i].level) && seen.add(stages[i].level));
}

export function epochDots(stages, refs, battles = [], skirmish = {}) {
  const seen = new Set(), out = [];
  const unique = (base) => { let id = base; for (let n = 2; seen.has(id); n++) id = `${base}-${n}`; seen.add(id); return id; };
  let story = null;
  stages.forEach((s, i) => {
    const d = { id: unique(dotId(s)), name: words(s.node === s.level ? s.level : s.node), kind: battles[i]?.length ? 'battle' : 'story', ref: refs[i], ...(story ? { gate: story } : {}) };
    out.push(d);
    story = d.id;
    if (skirmish[i]) out.push({ id: unique(`${dotId({ level: s.level, index: 'skirmish' })}`), name: `${words(s.level)} wilds`, kind: 'skirmish', ref: skirmish[i], gate: d.id });
  });
  return out;
}

export function bookEpochs(G, stages) {
  const E = G.battles?.board?.epochs ?? [...new Set(stages.map((s) => s.level))].map((l) => ({ name: words(l), levels: [l] }));
  return E.map((e, k) => ({ name: e.name ?? `Chapter ${k + 1}`, at: stages.map((s, i) => (e.levels.includes(s.level) ? i : -1)).filter((i) => i >= 0) })).filter((e) => e.at.length);
}

export function epochDraw(G, stages, battles, at) {
  const packs = G.battles?.packs ?? PACKS, end = at[at.length - 1];
  const met = stages.slice(0, end + 1).reduce((n, _, i) => n + (battles[i]?.filter((p) => p !== G.battles?.boss).length ?? 0), 0);
  return packs.slice(0, Math.min(packs.length, Math.max(2, met)));
}

export function mapLevelOrder(G, { ref, dots, geocube, name: epoch = 'map', seed = 'map', scenes = [] } = {}) {
  const name = `${G.name ?? G.id} · ${epoch}`;
  const board = { from: 'blocks', side: 'outside', ...MAP_SIZE, seed: `${G.id}:${seed}`, relief: 0.45, ...(geocube !== undefined ? { geocube } : {}) };
  const game = { levelRef: ref, mechanics: [{ kind: 'map', slice: MAP_SLICE, dots: dots.map((d) => d.id) }] };
  const talk = G.battles?.board?.talk;
  return { tool: 'create_sketch', args: { title: name, manifest: { kind: 'board', title: name, board, map: { dots }, ...(talk ? { talk } : {}), ...boardUi(G), ...slotPlay(G, scenes), game } } };
}

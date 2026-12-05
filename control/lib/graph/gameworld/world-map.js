/**
 * THE WORLD MAP a genre's cube asks for (its `space.worldMap: 'zones'` on `space.levelForm: 'map'`: the action RPG): what
 * the sentence door lays for it in place of a run of trail walks. One planned map (level/plan.js), walked block by block,
 * built a zone a page (level/zones.js) and travelled zone to zone (topology `interconnected`). It STARTS as a game
 * starts (the opening sequence is the flow's own step before it, a cinematic: game/flow.js, never the level's):
 *
 *   THE OPENING   its first block alone, a page of its own and no bigger than its tasks. The CONTROLS first, explained
 *                 with the hero in hand (the arrival teaches moving, looking, the jump and the sprint: the guide's
 *                 lessons, each until it is done); then THE ENEMY TRAIL, its fights ON the way and the way out HELD
 *                 until they are won, each where a fight's controls are taught: a lone foe and the blow, then a pair
 *                 with the lock-on and the dodge. Its foes COME (a band's rank and file are pursuers: foes/classes): the
 *                 lone one is posted at the far end, beyond its sight of the start, and comes down the way once the
 *                 hero heads up it; the pair come from the same way out only when it has fallen (`after`)
 *   THE FIRST ZONE  the next two blocks on one page: what was taught is tested (the road run, a pack, a find), its
 *                 captain held as its way out
 *
 * then each further block a zone of its own (a fight held as its way out, a breath after it), the last the climb to the
 * goal and the climax.
 *
 * IT IS AN OPEN WORLD, not a corridor of blocks:
 *   THE WAYS     each block is laid by a template of the trail library (level/block-fills.js): the village a street, the
 *                road a ring round its middle, the ruins a crossroads with dead ends for its finds, the zones after in
 *                turn, the goal ringed by a way; never one line from gate to gate through every block
 *   THE JOINS    wherever two blocks lie side by side and the walk does not step between them, a side way joins them
 *                (the plan's `joins`), so the map has loops and a block is reached two ways; the opening alone keeps its
 *                one way out, the game's first lesson
 *   A SHORTCUT COSTS MORE   a side way that skips blocks of the walk is never free: it is HELD, a band standing at its
 *                gate in the block it comes out in, significantly more of them than any block's own fight
 *                (WORLD_MAP.shortcut), off the walk so only one who takes the shortcut meets them. The long way is the
 *                taught way; the short way is paid for in skill
 *   THE CLIFFS   the land climbs a step a block along the walk to the goal's heights, each block a terrace; a way climbs
 *                a step a tile at most, cut down into the higher terrace where it must, and where two terraces stand
 *                two steps or more apart with no way between them the land is a cliff (level/map-cliffs.js). So a cliff
 *                is always the edge of somewhere higher, and a trail is where it is passed The scenario (level/map-sketch.js `scenario`) stands each beat on a tile of the default fill's ways,
 * so the map plays as laid: its fights stand where their marks are, the guide teaches where its beats are.
 *
 * It is the floor to beat, never the level design: each block's sketch (its ground, its heights, its marks) is its
 * author's (gameworld/segments.js, a `level:<id>/<segment>` req), and its play layer level design's (level/play-brief.js,
 * the worked example docs/examples/the-old-keep/); the readout's `worldmap` step says so.
 *
 *   worldMapLevel({ n, landscape?, roles?, town?, names?, climax?, opening? }) → { level, zoned } the map's level recipe (`glyphs` a planned map, its sketch's
 *                                             scenario, its blocks approved as laid; its beats' foes the casting call's
 *                                             roles, which stand them: foe-casting.js) for n levels'
 *                                             worth of world: the opening (one block), the first zone (two) and
 *                                             n − 1 zones more; `zoned` its pages of several blocks
 *                                             (a REGION of a chain, gameworld/artesia.js: `names` its blocks' names by
 *                                             their place on the walk, `climax` the foes its climax stands (its dragon),
 *                                             `opening: false` come into with nothing taught; each absent, as before)
 *                                             `written`: { <block letter>: { rows, height, top?, say? } } a block
 *                                             WRITTEN as an approach's layout is (rows its ways, height a digit a
 *                                             tile over its terrace, its gates at 0 so its neighbours meet them, each
 *                                             way a step a tile at most); `top` [row, col] a VISTA at its high place,
 *                                             said `say`, after its fight (a story's end can stand there). Not the
 *                                             village's or the town's, which lay their own. `captain`: the foes
 *                                             who stand with the first zone's captain ({ grunt: 2 }), its guard;
 *                                             the captain then a MINI-BOSS (the foe kind `captain`: the elite's body
 *                                             at a mini-boss's rank, foe-casting.js) and the fight as written, `own`
 *                                             (nothing joins it)
 *   wildsLevel({ landscape?, at? })           → a PARTY RPG's wilds (compose.js, a turn-based round's second ring):
 *                                             the same blocks, a stretch of them walked out from the town, a block a
 *                                             page (zoned), each laid by its template; a pack on each block's way past the first
 *                                             (level/map-items.js: the far block a passage, its way going on to the
 *                                             next ring), none in the block the town opens on. `at`: which stretch
 *   WILDS                                    → its blocks: each a name and a template, the first where it sets out
 *   WORLD_MAP                                → its numbers (the block's size and tile, the first zone's blocks, the
 *                                             blocks' templates)
 *   PLACE_LIGHT                              → each place's light, a shift on the world's palette (a row a place)
 * Pure: numbers and words in, a recipe out.
 */
import { readPlan, fillSegment, gateTile, MID } from '../level/plan.js';
import { readGrid, SIDES, tileCentre } from '../level/grid.js';
import { SKETCH } from '../level/map-sketch.js';

// (`fills`: the first zone's two blocks, the zones after in turn, the goal's: level/block-fills.js)
export const WORLD_MAP = Object.freeze({ size: 5, tile: 24, opening: 1, first: 3, wide: 3,
  // (the bushes beside a tile's way: a trail's fourteen over its 72 m, by a tile's 24)
  shrubs: 5,
  // (a shortcut's band: how many hold a side way, against a block's own fight of three)
  shortcut: Object.freeze({ grunt: 5, elite: 2 }),
  fills: Object.freeze({ road: 'loop', ruins: 'crossroads', town: 'crossroads', zones: Object.freeze(['loop', 'round', 'spur']), goal: 'loop' }) });
/** THE PLAINS (`plains`, a region's open country, gameworld/artesia.js): open blocks between the first zone and the town,
 * a road straight across each (`fill`), and a band camped beside it, off the road, to fight or to ride past (`band`);
 * each RIDDEN (`ride`: the world's horses on its pages, gameworld/levels.js). */
/** A DENSE map's words (worldMapLevel `dense`): what a block holds beyond its fight (an ambush where the way comes in, a secret off it, the town's folk and its inn, a last fire
 *  before the climax), the secrets' finds in turn; and its play layer (level/play-layer.js): cover round each fight at a
 *  share of a tile out, an obstacle by a way tile at this chance, banners at the vistas, a cairn at the climb, fire round
 *  the climax. */
export const DENSE = Object.freeze({
  ambush: 2,
  secrets: Object.freeze(['a silver ring', 'an old map', 'a sealed letter', 'a pouch of coins', 'a healing draught']),
  cover: Object.freeze({ count: 3, out: 0.32, shapes: Object.freeze(['barricade', 'crate', 'log', 'wall']) }),
  litter: Object.freeze({ chance: 0.5, out: 0.3, shapes: Object.freeze(['crate', 'log', 'crate', 'pillar']) }),
});
export const PLAINS = Object.freeze({ most: 3, fill: 'through', names: Object.freeze(['the {land} plains', 'the long fields', 'the open downs']), band: Object.freeze({ grunt: 3, harrier: 1 }) });
// (the blocks' names, by their place on the walk: the first zone's three, the zones between, the goal's)
const MIDDLE_NAMES = ['the river town', 'the high pass', 'the old outpost', 'the marsh crossing', 'the watchtower'];
/** EACH PLACE ITS OWN LIGHT, DERIVED: the world's palette is home's (the village and its road, unmoved), and every
 * other block is that palette MOVED (a region's `palette: { shift }`, color-theorist/solve.js: the same seed and hue
 * relations, its values, chroma and warmth moved), so the map reads as one world and each place as itself. A row a
 * place, said in a sentence; a block with no row is home's. The cast is painted clear of every one (gameworld/colour.js). */
export const PLACE_LIGHT = Object.freeze({
  'the old ruins': Object.freeze({ says: 'older and quieter: the green greyed, the light cooler', shift: Object.freeze({ chroma: 0.7, warm: -0.3, light: -0.15 }) }),
  'the river town': Object.freeze({ says: 'by the water: a little cooler, the colour held', shift: Object.freeze({ warm: -0.2, chroma: 0.9 }) }),
  'the high pass': Object.freeze({ says: 'high and thin: pale, cold, the colour washed', shift: Object.freeze({ warm: -0.5, light: 0.2, chroma: 0.6 }) }),
  'the old outpost': Object.freeze({ says: 'abandoned: darker, the colour drained', shift: Object.freeze({ chroma: 0.7, light: -0.2 }) }),
  'the marsh crossing': Object.freeze({ says: 'low and wet: dim, greyed, the greens turned toward teal', shift: Object.freeze({ warm: -0.2, chroma: 0.6, light: -0.3, turn: -15 }) }),
  'the watchtower': Object.freeze({ says: 'late light: warm and lowering', shift: Object.freeze({ warm: 0.3, light: -0.2 }) }),
  'the castle heights': Object.freeze({ says: 'the end reads as the end: darker and colder than anywhere before it', shift: Object.freeze({ light: -0.45, warm: -0.4, chroma: 0.75 }) }),
});
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** The blocks laid out as a snake WORLD_MAP.wide abreast: east along the first row, back west along the next. */
function layout(k) {
  const W = WORLD_MAP.wide, rows = Math.ceil(k / W), grid = Array.from({ length: rows }, () => Array(W).fill('.'));
  for (let i = 0; i < k; i++) { const r = Math.floor(i / W), c = r % 2 === 0 ? i % W : W - 1 - (i % W); grid[r][c] = LETTERS[i]; }
  return grid.map((r) => r.join(' '));
}

// a block's rows as glyph grids, and the tiles on them
const gridOf = (rows) => rows.map((r) => r.replace(/\s+/g, '').split(''));
const rowsOf = (G) => G.map((r) => r.join(' '));
const pathTiles = (G) => G.flatMap((r, i) => r.map((g, j) => (g === '#' ? [i, j] : null))).filter(Boolean);
/** the open-land tile beside the block's ways nearest its middle (with `toward`, nearest that tile, so a find lies on
 * the way on and never back along it), off the block's border: a find's place, a house's */
function landBeside(G, taken = [], toward = null) {
  const n = G.length, m = MID(n), paths = pathTiles(G), near = (t) => paths.some((p) => Math.abs(p[0] - t[0]) + Math.abs(p[1] - t[1]) === 1);
  const all = []; for (let r = 1; r < n - 1; r++) for (let c = 1; c < n - 1; c++) all.push([r, c]);
  const d = (t, o) => Math.abs(t[0] - o[0]) + Math.abs(t[1] - o[1]);
  return all.filter((t) => G[t[0]][t[1]] === '.' && near(t) && !taken.some((x) => x[0] === t[0] && x[1] === t[1]))
    .sort((a, b) => (toward ? d(a, toward) - d(b, toward) : 0) || d(a, [m, m]) - d(b, [m, m]) || b[0] - a[0] || a[1] - b[1])[0] ?? null;
}
/** the path tile of a block nearest its middle (its heart: where its fight stands), toward `toward` on a tie */
function heartOf(G, toward = null) {
  const m = MID(G.length), d = (t, o) => Math.abs(t[0] - o[0]) + Math.abs(t[1] - o[1]);
  return pathTiles(G).sort((a, b) => d(a, [m, m]) - d(b, [m, m]) || (toward ? d(a, toward) - d(b, toward) : 0) || a[0] - b[0] || a[1] - b[1])[0] ?? [m, m];
}

/** THE JOINS: every pair of blocks side by side the walk does not step between, the opening's aside (its one way out). */
function joinsOf(rows, route) {
  const L = rows.map((r) => r.split(' ')), out = [], step = (a, b) => Math.abs(route.indexOf(a) - route.indexOf(b)) === 1;
  L.forEach((row, r) => row.forEach((a, c) => {
    for (const b of [L[r][c + 1], L[r + 1]?.[c]]) if (a !== '.' && b && b !== '.' && !step(a, b) && a !== route[0] && b !== route[0]) out.push([a, b].sort((x, y) => route.indexOf(x) - route.indexOf(y)));
  }));
  return out.sort((x, y) => route.indexOf(x[0]) - route.indexOf(y[0]) || route.indexOf(x[1]) - route.indexOf(y[1]));
}

/**
 * THE TERRACES: each block's height in sketch steps (the opening and the block after it on the low ground, then a step a
 * block up the walk), and each tile's: a block's land its terrace, its ways a step a tile at most from the ways they
 * join (the lowest that holds: a way up from a low block is cut down into the higher terrace, a cutting).
 * → { <S>: [rows of digits] }
 */
function terraces(G, steps) {
  const P = G.plan, n = P.size, k = (x) => x.r * G.cols + x.c, z = G.cells.map((x) => steps[x.region] ?? 0);
  const net = G.cells.filter((x) => x.kind === 'path' || (x.kind === 'place' && x.open?.length));
  for (let moved = true; moved;) {
    moved = false;
    for (const x of net) for (const s of x.open) {
      const y = G.at(x.r + SIDES[s][0], x.c + SIDES[s][1]);
      if (!y || !(y.kind === 'path' || y.kind === 'place')) continue;
      if (z[k(x)] > z[k(y)] + 1) { z[k(x)] = z[k(y)] + 1; moved = true; }
      if (z[k(y)] > z[k(x)] + 1) { z[k(y)] = z[k(x)] + 1; moved = true; }
    }
  }
  return Object.fromEntries(Object.entries(P.segments).map(([S, v]) => [S, Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => z[(v.at[0] + r) * G.cols + v.at[1] + c]).join(' '))]));
}

/**
 * AN APPROACH (a game's first page before its first region, gameworld/artesia.js): ONE BLOCK, a lone block of the plan
 * (level/plan.js), its road straight across it from the map's west edge, where the hero arrives, to its east, the way on.
 * The controls first, explained with the hero in hand: getting down (`ridden`: she arrives on her horse, the `dismount`
 * lesson first), then moving, looking, the jump and the sprint (the guide's lessons). Then THE AMBUSH up the road, short
 * of the way on (out of sight of the start, so the lessons have their room): one foe and the blow, then two more with the
 * lock-on and the dodge (`after` the first), the way on held until both are won. Then the road on (`on`: what the way
 * on is said to be, a story's follow).
 *
 *   approachLevel({ name, town?, ridden?, foe?, on?, inSight?, waves?, teach?, layout? }) → { level, ambush: <beat id>, tile, crest? }   the level
 *                                             recipe, the ambush's beat id (a story's place: levels.js stageSpots) and
 *                                             its tile. `inSight`: the ambush a tile up from where she arrives, in
 *                                             sight of it, for a story that opens on it in a scene (play starts in the
 *                                             fight, the lessons in it). `waves`: how many stand in the ambush and how
 *                                             many come after it ([1, 2]: a lesson; a band an action game cuts through)
 *                                             `teach`: the arrival's lessons (the guide's verbs; absent, as above)
 *   `layout` (opt-in; absent, the road straight across as above): the block WRITTEN, a story's own ground —
 *     { rows, height, crest?, say?, ledge? }   rows: its ways, a glyph row a tile ('#' a way, '.' open land, '~' water),
 *                                             the gates as the lone block's (west and east, the middle row); height:
 *                                             a digit a tile (steps of SKETCH.step metres), stood as cliffs where no way
 *                                             crosses; crest: [row, col] of a VISTA beat (`crest`, said `say`), the high
 *                                             place the arrival sets out facing and a story's moment can name; ledge:
 *                                             [row, col] of a low rock across the way there, the jump's lesson;
 *     camp?: true                              THE CAMP at the ambush: a campfire burning off the way (a play marker,
 *                                             level/play-layer.js: its smoke the thing seen from the crest) and crates
 *                                             spilled round it, the fight's cover
 */
export const APPROACH = Object.freeze({ ambush: 'ambush', rest: 'ambush-rest', road: 'road-on', crest: 'crest' });
const LEDGE = Object.freeze({ scale: 0.75, north: 0.25 });
// (the camp: each piece [kind, of, dx, dy, yaw, scale?] from the ambush tile's middle, metres: the fire in its south-west
// quarter, off the way that comes down from the north and leaves east; the crates spilled beyond it, one on its side)
const CAMP = Object.freeze([
  ['marker', 'campfire', -5, -5, 0], ['obstacle', 'crate', -8.5, -3.5, 20], ['obstacle', 'crate', -7.6, -7.8, 55, 0.8],
  ['cover', 'crate', -3.8, -9, 10], ['cover', 'log', -9.5, -6.5, 80, 0.8],
]);   // (the jump's rock: 0.8 m high, a quarter tile north of its tile's middle, across a way north)
function readApproachLayout(L, size) {
  const rowsOf = (v, re, what) => { if (!Array.isArray(v) || v.length !== size || v.some((r) => typeof r !== 'string' || r.replace(/\s+/g, '').length !== size || !re.test(r.replace(/\s+/g, '')))) throw new Error(`world-map: approachLevel layout.${what} is ${size} rows of ${size} glyphs`); return v.map((r) => r.replace(/\s+/g, '').split('').join(' ')); };
  const tileOf = (t, what) => { if (t === undefined) return null; if (!(Array.isArray(t) && t.length === 2 && t.every((x) => Number.isInteger(x) && x >= 0 && x < size))) throw new Error(`world-map: approachLevel layout.${what} is [row, col], a tile of the block`); return [...t]; };
  if (L.camp !== undefined && typeof L.camp !== 'boolean') throw new Error('world-map: approachLevel layout.camp is true (a campfire and its crates at the ambush) or false');
  return { rows: rowsOf(L.rows, /^[#.~]+$/, 'rows'), height: rowsOf(L.height, /^[0-9]+$/, 'height'), crest: tileOf(L.crest, 'crest'), ledge: tileOf(L.ledge, 'ledge'), say: typeof L.say === 'string' ? L.say : null, camp: L.camp === true };
}
export function approachLevel({ name = 'the road', town = null, ridden = false, foe = 'grunt', on = null, inSight = false, waves = [1, 2], teach = null, layout = null } = {}) {
  const size = WORLD_MAP.size, m = MID(size), S = 'A', W = layout ? readApproachLayout(layout, size) : null;
  const plan = { size, rows: [S], route: [S], key: { [S]: { name, fill: 'through', ...(town ? { town } : {}), ...(ridden ? { ride: 'up' } : {}) } } };
  const L = PLACE_LIGHT[name];
  if (L) plan.key[S] = { ...plan.key[S], palette: { shift: { ...L.shift } } };
  const P = readPlan(plan), out = gateTile(size, P.sides[S].out);
  // (the ambush a tile short of the way on: the road's far half, beyond a foe's sight of where she arrives; in sight, a
  // tile up from it)
  const tile = [m, inSight ? 1 : size - 2], cap = name[0].toUpperCase() + name.slice(1);
  const beats = [
    { id: 'controls', at: S, kind: 'arrival', say: cap, teach: [...(ridden ? ['dismount'] : []), ...(teach ?? ['move', 'look', 'jump', 'sprint'])], pace: 'calm', ...(W?.crest ? { faces: APPROACH.crest } : {}) },
    ...(W?.crest ? [{ id: APPROACH.crest, at: S, tile: W.crest, kind: 'vista', say: W.say ?? `Over ${name}`, pace: 'calm' }] : []),
    { id: APPROACH.ambush, at: S, tile, kind: 'fight', say: `An ambush on ${name}`, foes: { [foe]: waves[0] }, teach: 'strike', pace: 'tension' },
    { id: APPROACH.rest, at: S, tile, kind: 'fight', say: `More come on ${name}`, foes: { [foe]: waves[1] }, teach: ['lock', 'dodge'], pace: 'peak', opens: true, after: APPROACH.ambush },
    { id: APPROACH.road, at: S, tile: out, kind: 'traverse', say: on ?? `On along ${name}`, pace: 'calm' },
  ];
  const heights = W ? { [S]: W.height } : terraces(readGrid({ tile: WORLD_MAP.tile, plan }, 'glyphs'), { [S]: 0 });
  const sketch = { scenario: { beats }, cliffs: true, segments: { [S]: { status: 'approved', height: heights[S] } } };
  // (the jump's rock: across the way north out of its tile, a little short of its far edge, settled on the land)
  const ledge = W?.ledge ? (() => { const [x, y] = tileCentre({ tile: WORLD_MAP.tile }, W.ledge[0], W.ledge[1]); return { id: 'jump-ledge', kind: 'obstacle', of: 'ledge', at: [x, y + LEDGE.north * WORLD_MAP.tile, 0], yaw: 0, scale: LEDGE.scale, why: 'the jump\'s lesson: a low rock across the way' }; })() : null;
  const camp = W?.camp ? (() => { const [x, y] = tileCentre({ tile: WORLD_MAP.tile }, tile[0], tile[1]); return CAMP.map(([kind, of, dx, dy, yaw, scale], i) => ({ id: i ? `camp-${of}-${i}` : 'camp-fire', kind, of, at: [x + dx, y + dy, 0], yaw, ...(scale ? { scale } : {}), beat: APPROACH.ambush, why: i ? 'the camp\'s spill: cover round the fight' : 'the camp\'s fire: its smoke seen from the crest' })); })() : [];
  const pieces = [...(ledge ? [ledge] : []), ...camp];
  const glyphs = { tile: WORLD_MAP.tile, plan, ...(W ? { segments: { [S]: { rows: W.rows } } } : {}), sketch, ...(pieces.length ? { play: { [S]: { pieces } } } : {}), zoned: [], far: true, shrubs: { count: WORLD_MAP.shrubs } };
  return { level: { name: cap, glyphs }, ambush: APPROACH.ambush, tile, ...(W?.crest ? { crest: W.crest } : {}) };
}

/** A PARTY RPG'S WILDS: the blocks walked out from the town, in turn; the second of a round's wilds on is its own
 * stretch (`at`), the same blocks under other names, so no two stretches read alike. A row a block. */
export const WILDS = Object.freeze([
  Object.freeze({ names: Object.freeze(['the {land} road', 'the river path', 'the hill road']), fill: 'through' }),
  Object.freeze({ names: Object.freeze(['the old ruins', 'the marsh crossing', 'the high pass']), fill: 'loop' }),
  Object.freeze({ names: Object.freeze(['the far wilds', 'the old outpost', 'the watchtower']), fill: 'crossroads' }),
]);
export function wildsLevel({ landscape = 'meadow', at = 0 } = {}) {
  const letters = LETTERS.slice(0, WILDS.length).split(''), last = letters[letters.length - 1];
  const name = (b) => b.names[at % b.names.length].replace('{land}', landscape);
  // (the far block a passage, not a climax: the boss is the core's, and the way goes on from here)
  const key = Object.fromEntries(WILDS.map((b, i) => [letters[i], { name: name(b), fill: b.fill, ...(letters[i] === last ? { role: 'passage' } : {}) }]));
  // (each place's light, as the world map's: a row a place, home's where none)
  for (const S of letters) { const L = PLACE_LIGHT[key[S].name]; if (L) key[S] = { ...key[S], palette: { shift: { ...L.shift } } }; }
  const plan = { size: WORLD_MAP.size, rows: [letters.join(' ')], route: letters, key };
  // (a block a page, level/zones.js, as the world map's zones after its first: three blocks on one page weigh as much as
  // a whole town's; each crossed into at the plan's gates)
  return { glyphs: { tile: WORLD_MAP.tile, plan, zoned: [], far: true, shrubs: { count: WORLD_MAP.shrubs } } };
}

/** The world map's level for n levels' worth of world (1 to 6): its plan, its blocks' rows, its scenario. */
// (a block WRITTEN on a world map: an approach's rows and heights (readApproachLayout's), its gates the plan's at the
// block's own terrace (0) and its ways climbing a step a tile at most, so its heights stand on the terrace the walk gave it)
function readWrittenBlock(L, size, S, sides) {
  const where = `world-map: worldMapLevel written.${S}`;
  if (!L || typeof L !== 'object' || Array.isArray(L)) throw new Error(`${where} is { rows, height, top?, say? }`);
  const extra = Object.keys(L).filter((k) => !['rows', 'height', 'top', 'say'].includes(k));
  if (extra.length) throw new Error(`${where}.${extra[0]} is not a written block's word (rows, height, top, say)`);
  const W = readApproachLayout({ rows: L.rows, height: L.height, crest: L.top, say: L.say }, size), G = gridOf(W.rows), H = W.height.map((r) => r.split(/\s+/).map(Number));
  for (const sd of [sides.in, sides.out].filter(Boolean)) { const [r, c] = gateTile(size, sd); if (G[r][c] !== '#' || H[r][c] !== 0) throw new Error(`${where}: its gate on the ${sd} side, [${r}, ${c}], is a way ('#') at height 0, where its neighbour meets it`); }
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    const r2 = r + dr, c2 = c + dc;
    if (r2 < size && c2 < size && G[r][c] === '#' && G[r2][c2] === '#' && Math.abs(H[r][c] - H[r2][c2]) > 1) throw new Error(`${where}: the ways at [${r}, ${c}] and [${r2}, ${c2}] stand ${Math.abs(H[r][c] - H[r2][c2])} steps apart; a way climbs a step a tile at most`);
  }
  if (W.crest && G[W.crest[0]][W.crest[1]] !== '#') throw new Error(`${where}.top [${W.crest}] is a way tile ('#'), its high place walked to`);
  return { rows: W.rows, H, top: W.crest, say: W.say };
}
export function worldMapLevel({ n = 3, landscape = 'meadow', roles = ['grunt', 'harrier', 'elite', 'boss'], town = null, names = null, climax = null, opening = true, plains = 0, dense = false, written: writ = null, captain = null } = {}) {
  // (`plains`: open blocks laid between the first zone and the town, PLAINS: none unless asked)
  const p = Math.max(0, Math.min(PLAINS.most, plains | 0)), k = WORLD_MAP.first + Math.max(0, Math.min(6, n) - 1) + (n > 1 ? p : 0), size = WORLD_MAP.size, letters = LETTERS.slice(0, k).split('');
  const [A, B, C] = letters, last = letters[k - 1], middles0 = letters.slice(WORLD_MAP.first, -1), F = WORLD_MAP.fills;
  const flats = middles0.slice(0, middles0.length > p ? p : 0), middles = middles0.slice(flats.length);
  const has = (r) => roles.includes(r), grunt = has('grunt') ? 'grunt' : roles[0], harrier = has('harrier') ? 'harrier' : grunt;
  const elite = has('elite') ? 'elite' : grunt, boss = has('boss') ? 'boss' : elite;
  // (each block its name and its template of the trail library: the opening the plain way through, its street)
  const key = { [A]: { name: 'the village' }, [B]: { name: `the ${landscape} road`, fill: F.road }, [C]: { name: 'the old ruins', fill: F.ruins } };
  middles.forEach((S, i) => { key[S] = { name: MIDDLE_NAMES[i % MIDDLE_NAMES.length], fill: i === 0 ? F.town : F.zones[(i - 1) % F.zones.length] }; });
  flats.forEach((S, i) => { key[S] = { name: PLAINS.names[i % PLAINS.names.length].replace('{land}', landscape), fill: PLAINS.fill, ride: true }; });
  key[last] = { ...(key[last] ?? {}), name: last === C ? 'the old ruins' : 'the castle heights', fill: F.goal, goal: { use: 'keep' } };
  // (a REGION's own names, `names`: a block's name by its place on the walk, each one given over the map's own)
  if (names) letters.forEach((S, i) => { if (typeof names[i] === 'string' && names[i]) key[S] = { ...key[S], name: names[i] }; });
  // (each place's light: its row's shift on the world's palette, a region's word)
  for (const S of letters) { const L = PLACE_LIGHT[key[S].name]; if (L) key[S] = { ...key[S], palette: { shift: { ...L.shift } } }; }
  const rows = layout(k), joins = joinsOf(rows, letters);
  const plan = { size, rows, route: letters, ...(joins.length ? { joins } : {}), key }, P = readPlan(plan);
  // (the blocks WRITTEN, `written`: read against the plan's gates; not the village's, nor the town's, which lay their own)
  const W = Object.fromEntries(Object.entries(writ ?? {}).map(([S, L]) => {
    if (!letters.includes(S)) throw new Error(`world-map: worldMapLevel written.${S} is not a block (blocks: ${letters.join(', ')})`);
    const town0 = letters.slice(WORLD_MAP.first, -1).filter((x) => !(key[x]?.ride))[0];
    if (S === A || S === town0) throw new Error(`world-map: worldMapLevel written.${S} is ${S === A ? 'the village' : 'the town'}, laid by its own street and houses`);
    return [S, readWrittenBlock(L, size, S, P.sides[S])];
  }));
  if (captain !== null && !(captain && typeof captain === 'object' && !Array.isArray(captain) && Object.entries(captain).every(([r, k]) => roles.includes(r) && Number.isInteger(k) && k >= 1 && k <= 6))) throw new Error(`world-map: worldMapLevel captain is the foes who stand with the captain, { <role>: 1..6 } (roles: ${roles.join(', ')})`);
  // THE BLOCKS' ROWS: each its template's ways; the village's street run across it with its hall and a house beside it,
  // a town's houses and its tavern round its ways; the rest as laid (their authors' to write)
  const segments = {}, G = Object.fromEntries(letters.map((S) => [S, gridOf(W[S] ? W[S].rows : fillSegment(P, S).rows)])), m = MID(size);
  for (const S of Object.keys(W)) segments[S] = { rows: [...W[S].rows] };
  const besideWay = (S, words) => {
    const g = G[S], key2 = {}, taken = [];
    words.forEach(([glyph, use]) => { const t = landBeside(g, taken); if (!t) return; g[t[0]][t[1]] = glyph; taken.push(t); key2[glyph] = { use }; });
    return key2;
  };
  // (the village: its street from the map's west edge through its middle, its hall north of it, a house south)
  // (a village a region gives its town's look, `town`, lets beds too: its inn beside the street, a step west of its hall)
  if (P.sides[A].out === 'e') { for (let c = 0; c < m; c++) G[A][m][c] = '#'; G[A][m - 1][m] = 'l'; G[A][m + 1][m] = 'h'; if (town) G[A][m - 1][m - 1] = 'i'; segments[A] = { rows: rowsOf(G[A]), key: { l: { use: 'hall' }, h: { use: 'dwelling' }, ...(town ? { i: { use: 'tavern' } } : {}) } }; }
  // (the first zone past the ruins is a town: its tavern and a house)
  // (with its look, `town`, a town of the trades a journey stops for, era/town-trades.js: its inn, its temple, its smithy, a
  // shop and a house; the folk keep them, gameworld/folk-cast.js)
  if (middles.length) { const S = middles[0], kk = besideWay(S, town ? [['t', 'tavern'], ['p', 'temple'], ['w', 'workshop'], ['s', 'shop'], ['h', 'dwelling']] : [['t', 'tavern'], ['h', 'dwelling']]); segments[S] = { rows: rowsOf(G[S]), key: kk }; }
  // (THE SETTLEMENTS' LOOK, `town` (era/village-look.js): the village's block and the town's a region that says it, their
  // land laid level, their buildings in a palette of their own and dressed, their ground cleared; absent, as laid)
  if (town) for (const S of Object.keys(segments)) if (!W[S]) key[S] = { ...key[S], town };   // (a written block is no settlement)
  // THE SCENARIO, beat by beat on the blocks' own tiles (map-sketch.js): the first zone's teaching order, then each
  // zone's fight and its breath, the climb and the climax
  const inOf = (S) => gateTile(size, P.sides[S].in), outOf = (S) => gateTile(size, P.sides[S].out), mid = [m, m];
  // (a block's heart: the tile of its ways nearest its middle, toward its way out, where its fight stands)
  const heart = (S) => heartOf(G[S], P.sides[S].out ? outOf(S) : null);
  const finds = {}, findAt = (S) => (finds[S] ??= landBeside(G[S], [], P.sides[S].out ? outOf(S) : null));
  const beats = [
    // THE OPENING (its own page): the controls with the hero in hand, then the enemy trail, each fight on the way and
    // the way out held until both are won. A region past the first (`opening: false`) is come into, nothing taught: a
    // breath, then a pair on its way out
    ...(opening ? [
      { id: 'controls', at: A, kind: 'arrival', say: `Find your feet in ${key[A].name}`, teach: ['move', 'look', 'jump', 'sprint'], pace: 'calm' },
      // (the lone foe is posted at the far end of the way, out of its sight of the start: the controls have their room,
      // and it comes down the trail once the hero heads up it; the pair come from the same way out when it falls)
      { id: 'lone', at: A, tile: outOf(A), kind: 'fight', say: `A lone foe comes down the way through ${key[A].name}`, foes: { [grunt]: 1 }, teach: 'strike', pace: 'tension' },
      { id: 'pair', at: A, tile: outOf(A), kind: 'fight', say: `Two more come from the way out of ${key[A].name}`, foes: { [grunt]: 2 }, teach: ['lock', 'dodge'], pace: 'peak', opens: true, after: 'lone' },
    ] : [
      { id: 'arrival', at: A, kind: 'arrival', say: `Into ${key[A].name}`, pace: 'calm' },
      { id: 'pair', at: A, tile: outOf(A), kind: 'fight', say: `Foes on the way out of ${key[A].name}`, foes: { [grunt]: 2 }, pace: 'peak', opens: true },
    ]),
    // THE FIRST ZONE: what the opening taught, tested
    { id: 'road', at: B, tile: inOf(B), kind: 'traverse', say: `Run ${key[B].name}`, pace: 'calm' },
    { id: 'pack', at: B, tile: heart(B), kind: 'fight', say: `Foes hold ${key[B].name}`, foes: harrier === grunt ? { [grunt]: 3 } : { [grunt]: 2, [harrier]: 1 }, pace: 'peak' },
    ...(findAt(B) ? [{ id: 'cache', at: B, tile: findAt(B), kind: 'find', say: `A cache off ${key[B].name}: a healing draught`, item: 'healing draught', pace: 'rest' }] : []),
  ];
  if (last === C) beats.push(
    { id: 'climb', at: C, tile: inOf(C), kind: 'climb', say: `Climb to ${key[C].name}`, pace: 'tension' },
    { id: 'gate-fight', at: C, tile: mid, kind: 'climax', say: `What holds ${key[C].name} waits at its heart`, foes: climax ?? { [boss]: 1 }, pace: 'peak' });
  else {
    beats.push({ id: 'gate-fight', at: C, tile: heart(C), kind: 'fight', say: `The first zone's captain holds ${key[C].name}`, foes: captain ? { captain: 1, ...captain } : { [elite]: 1 }, ...(captain ? { own: true } : {}), pace: 'peak', opens: true },
      ...(findAt(C) ? [{ id: 'ruins-find', at: C, tile: findAt(C), kind: 'find', say: `The captain's spoils in ${key[C].name}: a healing draught`, item: 'healing draught', pace: 'rest' }] : []));
    // (THE PLAINS: open land a road runs straight across, ridden; a band beside the road, off it, fought or ridden past:
    // it holds no way shut)
    for (const S of flats) beats.push(
      { id: `${S.toLowerCase()}-ride`, at: S, tile: inOf(S), kind: 'traverse', say: `Across ${key[S].name}`, pace: 'calm' },
      ...(landBeside(G[S], [], mid) ? [{ id: `${S.toLowerCase()}-band`, at: S, tile: landBeside(G[S], [], mid), kind: 'fight', say: `A band camps beside the road across ${key[S].name}`, foes: { [grunt]: PLAINS.band.grunt, [harrier]: PLAINS.band.harrier }, pace: 'tension' }] : []));
    for (const S of middles) beats.push(
      { id: `${S.toLowerCase()}-vista`, at: S, tile: inOf(S), kind: 'vista', say: `${key[S].name[0].toUpperCase()}${key[S].name.slice(1)} below`, pace: 'calm' },
      { id: `${S.toLowerCase()}-fight`, at: S, tile: heart(S), kind: 'fight', say: `Foes hold ${key[S].name}`, foes: { [grunt]: 2, [elite]: 1 }, pace: 'peak', opens: true },
      ...(findAt(S) ? [{ id: `${S.toLowerCase()}-find`, at: S, tile: findAt(S), kind: 'find', say: `The foes' spoils in ${key[S].name}: a healing draught`, item: 'healing draught', pace: 'rest' }] : []));
    beats.push(
      { id: 'climb', at: last, tile: inOf(last), kind: 'climb', say: `Climb to ${key[last].name}`, pace: 'tension' },
      { id: 'climax', at: last, tile: mid, kind: 'climax', say: `What holds ${key[last].name} waits before its keep`, foes: climax ?? { [boss]: 1 }, pace: 'peak' });
  }
  // (a written block's HIGH PLACE, its `top`: a vista after the block's own beats, walked to past its fight)
  for (const S of Object.keys(W)) if (W[S].top) {
    const j = beats.map((b) => b.at).lastIndexOf(S), nm = key[S].name;
    beats.splice(j + 1, 0, { id: `${S.toLowerCase()}-top`, at: S, tile: [...W[S].top], kind: 'vista', say: W[S].say ?? `Over ${nm}`, pace: 'calm' });
  }
  // A SHORTCUT COSTS MORE: each side way's band at its gate in the later block, after that block's first beat (so the
  // walk's own beats keep their order and their pace), off the walk's way
  for (const [X, Y] of joins) {
    const side = Object.keys(P.ways[Y]).find((sd) => P.ways[Y][sd] === X), i = beats.findIndex((b) => b.at === Y), K = WORLD_MAP.shortcut;
    const foes = elite === grunt ? { [grunt]: K.grunt + K.elite } : { [grunt]: K.grunt, [elite]: K.elite };
    beats.splice(i + 1, 0, { id: `${X.toLowerCase()}-${Y.toLowerCase()}-shortcut`, at: Y, tile: gateTile(size, side), kind: 'fight', say: `A band holds the short way from ${key[X].name} up to ${key[Y].name}`, foes, pace: 'tension' });
  }
  // DENSE (`dense`, DENSE): every block more to do than walk it. Beyond its own beats, an ambush where the way comes
  // into it, a secret off its way; the town's folk to meet and its inn to rest at; a word in the opening; a last fire
  // before the climb. Its play layer laid to them: cover round every fight, the way littered, banners at the vistas,
  // a cairn at the climb, fire round the climax
  const T = WORLD_MAP.tile;
  let play = null;
  if (dense) {
    const taken = Object.fromEntries(letters.map((S) => [S, findAt(S) ? [findAt(S)] : []]));
    const free = (S, toward = null) => { const t = landBeside(G[S], taken[S], toward); if (t) taken[S].push(t); return t; };
    const first = {}, after = {};
    letters.forEach((S, i) => {
      const nm = key[S].name, lo = S.toLowerCase(), town0 = middles[0] === S;
      const put = (to, b) => (to[S] ??= []).push({ at: S, ...b });
      if (S === A) { const t = free(S); if (t) put(after, { id: `${lo}-meet`, tile: t, kind: 'meet', say: `Someone in ${nm} has a word for you`, pace: 'calm' }); return; }
      if (S !== last && !town0) put(first, { id: `${lo}-ambush`, tile: inOf(S), kind: 'fight', say: `An ambush where the way comes into ${nm}`, foes: { [grunt]: DENSE.ambush }, pace: 'tension' });
      if (town0) {
        const t = free(S); if (t) put(after, { id: `${lo}-meet`, tile: t, kind: 'meet', say: `The folk of ${nm} ask for your help`, pace: 'calm' });
        const r = free(S); if (r) put(after, { id: `${lo}-rest`, tile: r, kind: 'rest', say: `Rest at the inn in ${nm}`, pace: 'rest' });
      }
      const c = free(S, [0, 0]); if (c) put(after, { id: `${lo}-secret`, tile: c, kind: 'secret', say: `Something hidden off the way in ${nm}: ${DENSE.secrets[i % DENSE.secrets.length]}`, item: DENSE.secrets[i % DENSE.secrets.length], pace: 'rest' });
      if (S === last) { const r = free(S, inOf(S)); if (r) put(first, { id: `${lo}-rest`, tile: r, kind: 'rest', say: `A last fire below ${nm}`, pace: 'rest' }); }
    });
    // (each block's own beats keep their order: an ambush after its first beat (the way in), the rest after its last; the
    // goal's fire before its climb. A block that opens on a peak (a gate's fight) has its ambush before it, the tension
    // that builds to it, never after it where a breath is owed)
    for (const S of letters) {
      if (first[S]) { const j = beats.findIndex((b) => b.at === S); beats.splice(S === last || beats[j].pace === 'peak' ? j : j + 1, 0, ...first[S]); }
      if (after[S]) { const j = beats.map((b) => b.at).lastIndexOf(S); beats.splice(S === last ? beats.findIndex((b) => b.at === S && b.kind === 'climb') : j + 1, 0, ...after[S]); }
    }
    // THE PLAY LAYER, in world metres (a tile's middle on the land; the build settles each piece onto it)
    const dice = (S, i, k) => { let h = 2166136261; for (const ch of `${S}|${i}|${k}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h / 4294967296; };
    const r2 = (v) => Math.round(v * 100) / 100 + 0;
    play = {};
    for (const S of letters) {
      const [r0, c0] = P.at[S], mid0 = (t) => [(c0 + t[1] + 0.5) * T, -(r0 + t[0] + 0.5) * T], pieces = [], id = (k) => `${k}-${pieces.filter((x) => x.kind === k).length + 1}`;
      const piece = (kind, at, of, more = {}) => pieces.push({ id: id(kind), kind, at: [r2(at[0]), r2(at[1]), 0], of, ...more });
      const mine = beats.filter((b) => b.at === S), beatTiles = new Set();
      for (const b of mine) {
        const t = b.tile ?? mid, [x, y] = mid0(t), a0 = dice(S, b.id, 'a') * Math.PI * 2;
        beatTiles.add(`${t[0]},${t[1]}`);
        if (b.kind === 'fight' || b.kind === 'climax') for (let k = 0; k < DENSE.cover.count; k++) {
          const a = a0 + (k * 2 * Math.PI) / DENSE.cover.count, R = T * DENSE.cover.out;
          piece('cover', [x + R * Math.cos(a), y + R * Math.sin(a)], DENSE.cover.shapes[(k + Math.floor(dice(S, b.id, k) * 4)) % 4], { yaw: r2(((a * 180) / Math.PI + 90) % 360), beat: b.id, why: `something to fight round at ${b.id}` });
        }
        if (b.kind === 'climax') for (const k of [0, 1]) { const a = a0 + Math.PI / 3 + k * Math.PI; piece('hazard', [x + T * 0.42 * Math.cos(a), y + T * 0.42 * Math.sin(a)], 'fire', { beat: b.id, why: 'the climax ringed by fire' }); }
        if (b.kind === 'vista') piece('marker', [x + T * 0.3 * Math.cos(a0), y + T * 0.3 * Math.sin(a0)], 'banner', { beat: b.id, why: 'a banner the walk steers by' });
        if (b.kind === 'climb') piece('marker', [x + T * 0.3 * Math.cos(a0), y + T * 0.3 * Math.sin(a0)], 'cairn', { beat: b.id, why: 'a cairn where the climb starts' });
      }
      // (the way littered between the beats: an obstacle beside a way tile, off its middle, to route round)
      pathTiles(G[S]).forEach((t, k) => {
        if (beatTiles.has(`${t[0]},${t[1]}`) || dice(S, k, 'litter') > DENSE.litter.chance) return;
        const [x, y] = mid0(t), a = Math.PI / 4 + Math.floor(dice(S, k, 'side') * 4) * (Math.PI / 2), R = T * DENSE.litter.out;
        piece('obstacle', [x + R * Math.cos(a), y + R * Math.sin(a)], DENSE.litter.shapes[Math.floor(dice(S, k, 'shape') * 4) % 4], { yaw: r2(dice(S, k, 'yaw') * 180), why: 'something on the way to go round or over' });
      });
      if (pieces.length) play[S] = { pieces };
    }
  }
  const written = Object.keys(segments).length ? { segments } : {};
  // THE TERRACES AND THEIR CLIFFS: the opening and the road on the low ground, then a step a block up the walk to the
  // goal's heights; each way a step a tile at most; a cliff where two terraces stand apart and no way joins them
  const steps = Object.fromEntries(letters.map((S, i) => [S, Math.min(9, Math.max(0, i - 1))]));
  const heights = terraces(readGrid({ tile: T, plan, ...written }, 'glyphs'), steps);
  // (a written block's own heights over its terrace: its gates at it, its climb above)
  for (const S of Object.keys(W)) heights[S] = heights[S].map((r, i) => r.split(' ').map((z, j) => Math.min(SKETCH.steps, Number(z) + W[S].H[i][j])).join(' '));
  // (each block approved as laid: its marks the scenario's, its heights its terrace's, its ground its region's until its
  // author writes them)
  const sketch = { scenario: { beats }, cliffs: true, segments: Object.fromEntries(letters.map((S) => [S, { status: 'approved', height: heights[S] }])) };
  // (the opening block a page of its own, as every block no page names is; the first zone the two after it, one page)
  const zoned = [[B, C]];
  const level = {
    name: `The ${landscape} realm`,
    // (`shrubs`: a tile's way is a third of a trail's length, so a third of a trail's bushes stand by it)
    glyphs: { tile: T, plan, ...written, sketch, zoned, far: true, shrubs: { count: WORLD_MAP.shrubs }, ...(play ? { play } : {}) },
  };
  return { level, zoned };
}

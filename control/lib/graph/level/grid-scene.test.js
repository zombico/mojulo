import { describe, it, expect, vi } from 'vitest';
import { assembleGridScene, gridScene } from './grid-scene.js';

// THE GLYPH MAP'S PAGE: every tile set at its square and composed into one; its laws say it is one walkable level.
// Stand-in tile pages (a flat ground sheet over the tile, nothing else) show the composing and the laws exactly.

const T = 24;
// a stand-in tile: its ground a grid of 4 m quads at height `h(x, y)` of the LEVEL's frame, plus anything `extra` adds
const tileStage = (h, extra = () => ({})) => async (m) => {
  const [ox, oy] = m.tile.origin, faces = [];
  for (let x = 0; x < T; x += 4) for (let y = 0; y < T; y += 4) {
    const c = [[x, y], [x + 4, y], [x + 4, y + 4], [x, y + 4]].map(([a, b]) => [a, b, h(ox + a, oy + b)]);
    faces.push({ corners: c, normal: [0, 0, 1], group: 'isekai:ground', fill: '#7aa04a' });
  }
  return { faces, walk: { speed: 6, minEye: 1.7 }, sky: { day: 1 }, ...extra(m) };
};
const level = (rows, key) => ({ kit: 'isekai-meadow', seed: 2, grid: { tile: T, rows, ...(key ? { key } : {}) } });
const law = (P, name) => P.map.laws.find((l) => l.law === name);

describe('the glyph map\'s page', () => {
  it('composes every tile into one page, each at its square, and its laws hold', async () => {
    const P = await assembleGridScene({ level: level(['# #', '. #']) }, {}, { buildStage: tileStage((x, y) => 0.01 * x) });
    expect(P.map.cells).toHaveLength(4);
    // (the north-east tile's ground stands at its square: x from 24 to 48, y from −24 to 0)
    const ne = P.faces.filter((f) => f.group === 'isekai:ground' && f.corners.every((c) => c[0] >= 24 && c[1] >= -24));
    expect(ne.length).toBeGreaterThan(0);
    for (const l of P.map.laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    // the map is closed: walls on its four sides, a rim beyond
    expect(P.colliders.filter((c) => /^map:edge:/.test(c.of))).toHaveLength(4);
    // (its edge is not a wall to climb: a wall's hero never takes hold of it, wall.js `hold: false`)
    expect(P.colliders.filter((c) => /^map:edge:/.test(c.of)).every((c) => c.hold === false)).toBe(true);
    expect(P.faces.some((f) => f.group === 'map:rim')).toBe(true);
    // the walk starts at the first path end
    expect(P.walk.spawn[0]).toBeCloseTo(12, 5); expect(P.walk.spawn[1]).toBeCloseTo(-12, 5);
  });

  it('the laws see a seam that does not meet and a wall across a path', async () => {
    // (each tile's own height: the west tile a metre lower than the east one at their shared edge)
    const stepped = await assembleGridScene({ level: level(['# #']) }, {}, { buildStage: async (m) => (await tileStage(() => (m.tile.origin[0] > 0 ? 1 : 0))(m)) });
    expect(law(stepped, 'seams').ok).toBe(false);
    // a wall standing across the east tile's path
    const walled = await assembleGridScene({ level: level(['# #']) }, {}, { buildStage: tileStage(() => 0, (m) => (m.tile.origin[0] > 0 ? { colliders: [{ min: [8, 0, -1], max: [9, 24, 4] }] } : {})) });
    expect(law(walled, 'paths-clear').ok).toBe(false);
    expect(law(walled, 'paths-clear').value).toMatch(/row 1 column 2/);
  });
});

// THE RULES PASSED DOWN: what a stage's page says beyond its faces reaches the map's page, and what a stage has one
// of, a map has one of (a horizon a map, a hero tree a region), not one a tile.
describe('the map takes what a stage gives', () => {
  const two = { rows: ['a a', 'b b'], key: { a: { name: 'the town' }, b: { name: 'the meadows' } } };
  const levelR = (rows, regions) => ({ kit: 'isekai-meadow', seed: 2, grid: { tile: T, rows, regions } });

  it('names one hero tree a region and one horizon a map', async () => {
    const seen = [];
    await assembleGridScene({ level: levelR(['# #', '. #'], two) }, {}, { buildStage: async (m) => { seen.push(m.tile); return tileStage(() => 0)(m); } });
    // (the town's one bending tile holds its hero; the meadows have no straight or bending path, so none)
    expect(seen.filter((t) => t.hero).map((t) => t.origin)).toEqual([[T, -T]]);
    // (the first tile rings the map; every other tile lays no horizon of its own)
    expect(seen.filter((t) => t.backdrop !== false).map((t) => t.origin)).toEqual([[0, -T]]);
    // (but a place's tile keeps its far land: its building is seated on it)
    const placeSeen = [];
    await assembleGridScene({ level: level(['# h'], { h: { use: 'dwelling' } }) }, {}, { buildStage: async (m) => { placeSeen.push(m.tile); return tileStage(() => 0)(m); } });
    expect(placeSeen.find((t) => t.origin[0] === T).backdrop).toBeUndefined();
  });

  it('a town\'s region: its tiles carry the village\'s look, its land laid level by the map\'s rise; any other as it was', async () => {
    const seen = [], regions = { rows: ['a a', 'b b'], key: { a: { name: 'the village', town: 'storybook' }, b: { name: 'the meadows' } } };
    await assembleGridScene({ level: { ...levelR(['# h', '# #'], regions), grid: { ...levelR(['# h', '# #'], regions).grid, key: { h: { use: 'dwelling' } } } } }, {}, { buildStage: async (m) => { seen.push(m); return tileStage(() => 0)(m); } });
    const north = seen.filter((m) => m.tile.origin[1] === -T), south = seen.filter((m) => m.tile.origin[1] === -2 * T);
    for (const m of north) expect(m._village).toEqual({ look: 'storybook' });
    for (const m of south) expect(m._village).toBeUndefined();
    // (the map's rise carries the town's mask, 1 a town's tile; every reader of the land reads it)
    expect(north[0].tile.level.rise.flat).toEqual([1, 1, 0, 0]);
    // (its ways paved in brick; a straight way's tile with open land beside it lays its street's houses on their places)
    const st = [], R3 = { rows: ['a a a', 'a a a', 'a a a'], key: { a: { name: 'the village', town: 'storybook' } } };
    await assembleGridScene({ level: levelR(['. . .', '# # #', '. . .'], R3) }, {}, { buildStage: async (m) => { st.push(m); return tileStage(() => 0)(m); } });
    const mid = st.find((m) => m.tile.origin[0] === T && m.tile.origin[1] === -2 * T);
    expect(mid.tile.dress?.surface).toBe('brick-paving');
    expect(mid.town.places.map((p) => p.facing).sort()).toEqual(['+y', '-y']);
    expect(mid.town.houses).toBe(2);
    const plain = [];
    await assembleGridScene({ level: levelR(['# #', '# #'], two) }, {}, { buildStage: async (m) => { plain.push(m); return tileStage(() => 0)(m); } });
    for (const m of plain) { expect(m._village).toBeUndefined(); expect(m.town).toBeUndefined(); expect(m.tile.level.rise.flat).toBeUndefined(); }
  });

  it('carries the soft groups, the cloud deck, the fauna and the trunks of every tile, on the level\'s frame', async () => {
    const b64 = (a) => ({ __b64: Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'), t: a.constructor.name });
    const unb64 = (v) => { const b = Buffer.from(v.__b64, 'base64'); return new globalThis[v.t](b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
    const grid = { x0: 0, y0: 0, cell: 4, nx: 7, ny: 7, zlo: 0, zsc: 1e-6, z: b64(new Int16Array(49).fill(-32768)), m: b64(new Uint8Array(36).fill(1)) };
    const extra = (m) => {
      const east = m.tile.origin[0] > 0;
      return {
        soft: [east ? 'flora:brush' : 'isekai:soft'],
        ...(east ? {} : { effects: [{ kind: 'cloud-deck' }] }),
        liveGrass: { grid, cards: ['isekai:grass'], crowns: { groups: ['isekai:wood'], trunks: b64(Float32Array.from([1, 2, 0, 1, 2, 5, 0.3, 0.2])) } },
        fauna: { seed: 1, gnats: { colour: [1, 1, 1], per: 3, clouds: [[2, 3, 0]] } },
        faunaUnits: { entities: [{ id: 'fauna:deer:0:0', transform: { pos: [4, 5, 0], heading: 0 }, rule: { type: 'ai' }, body: { type: 'figure-rig', figure: 'fauna:deer' } }], figures: { 'fauna:deer': { species: 'deer' } } },
      };
    };
    const P = await assembleGridScene({ level: level(['# #']) }, {}, { buildStage: tileStage(() => 0, extra) });
    expect(P.soft).toEqual(['isekai:soft', 'flora:brush']);
    expect(P.effects).toEqual([{ kind: 'cloud-deck' }]);
    // (the east tile's swarm and herd moved by its square, x + 24; every unit its own name)
    expect(P.fauna.gnats.clouds).toEqual([[2, -21, 0], [26, -21, 0]]);
    expect(P.faunaUnits.entities.map((e) => e.transform.pos)).toEqual([[4, -19, 0], [28, -19, 0]]);
    expect(new Set(P.faunaUnits.entities.map((e) => e.id)).size).toBe(2);
    // (both tiles' trunks, each on the level's frame: the wood on the east tile is held by its own)
    const tr = Array.from(unb64(P.liveGrass.crowns.trunks));
    expect(tr).toHaveLength(16);
    expect(tr.slice(0, 2)).toEqual([1, -22]); expect(tr.slice(8, 10)).toEqual([25, -22]);
  });

  it('rings the map with its first tile\'s horizon, its heights scaled with its reach', async () => {
    // (a ring of ridges 30 m round the first tile's middle, 5 m tall: pushed out past the map, it stands taller by as much)
    const ridge = () => Array.from({ length: 16 }, (_, k) => { const a = (2 * Math.PI * k) / 16, b = (2 * Math.PI * (k + 1)) / 16, P = (t, z) => [12 + 30 * Math.cos(t), 12 + 30 * Math.sin(t), z]; return { corners: [P(a, 0), P(b, 0), P(b, 5), P(a, 5)], normal: [0, 0, 1], group: 'isekai:ridge', fill: '#556' }; });
    const build = async (m) => { const p = await tileStage(() => 0)(m); if (m.tile.origin[0] === 0) p.faces.push(...ridge()); return p; };
    const P = await assembleGridScene({ level: level(['# #']) }, {}, { buildStage: build });
    const R = P.faces.filter((f) => f.group === 'isekai:ridge');
    expect(R.length).toBeGreaterThan(0);
    const top = Math.max(...R.flatMap((f) => f.corners.map((c) => c[2]))), reach = Math.min(...R.flatMap((f) => f.corners.map((c) => Math.hypot(c[0] - 24, c[1] + 12))));
    expect(top / 5).toBeCloseTo(reach / 30, 1);
    expect(top).toBeGreaterThan(5);
  });

  it('builds each tile with the world\'s whole context, as the stage kind is built', async () => {
    const { WORLD_KINDS } = await import('../worlds/world-kinds.js');
    const spy = vi.spyOn(WORLD_KINDS.stage, 'resolve').mockImplementation((m) => tileStage(() => 0)(m));
    try {
      await WORLD_KINDS.map.resolve({ level: level(['# #']) }, { title: 'the valley', liveSun: true, unshaded: false, form: true });
      expect(spy).toHaveBeenCalledTimes(2);
      for (const [, ctx] of spy.mock.calls) expect(ctx).toMatchObject({ title: 'the valley', liveSun: true, form: true });
    } finally { spy.mockRestore(); }
  });

  it('stands the kit\'s hero tree only on the tile its map names, beside the path\'s middle and clear of the seams', async () => {
    const { isekaiTileCasters } = await import('../era/isekai.js');
    const tile = (more) => ({ kind: 'stage', kit: 'isekai-meadow', seed: 5, tile: { size: 48, open: ['n', 's'], origin: [0, -48], ...more } });
    const heroOf = (m) => isekaiTileCasters(m).trees.filter((t) => t.hero);
    expect(heroOf(tile())).toEqual([]);
    const [H] = heroOf(tile({ hero: true }));
    // (an I north to south: the hero beside its middle, its offset clear of every seam)
    expect(H.y).toBeCloseTo(24, 5);
    expect(Math.min(H.x, H.y, 48 - H.x, 48 - H.y)).toBeGreaterThan(5);
    // (a tile too small to hold one clear of its seams has none, named or not)
    expect(heroOf({ ...tile({ hero: true }), tile: { size: 12, open: ['n', 's'], origin: [0, -12], hero: true } })).toEqual([]);
  });

  it('refuses snow by name: no tile of a map lies on a polygon land yet', async () => {
    await expect(assembleGridScene({ level: { ...level(['# #']), snow: true } }, {}, { buildStage: tileStage(() => 0) })).rejects.toThrow(/the level says snow/);
    const snowy = { rows: ['a a'], key: { a: { name: 'the pass', snow: true } } };
    await expect(assembleGridScene({ level: levelR(['# #'], snowy) }, {}, { buildStage: tileStage(() => 0) })).rejects.toThrow(/region 'a' says snow/);
  });
});

// WHAT EACH TILE IS HANDED: the map's cube lowered onto it, its way's rank, the water near it (the tiles' own stages are
// stand-ins here: what reaches them is what is tested; a built map is the e2e tier's)
describe('what a glyph map hands its tiles', () => {
  const handed = async (lv) => { const got = new Map(); await assembleGridScene({ level: lv }, {}, { buildStage: async (m) => { got.set(m.tile.origin.join(','), m); return tileStage(() => 0)(m); } }); return got; };
  const at = (got, r, c) => got.get(`${c * T},${-(r + 1) * T}`);

  it('a geocube paints every tile: each lowered under it, the cube\'s look its kit; its words without a cube refused', async () => {
    const { kit: _k, ...lv } = level(['# #', '. #']);
    const got = await handed({ ...lv, geocube: 'valley-morning' });
    for (const m of got.values()) { expect(m.geocube).toBeUndefined(); expect(typeof m.kit).toBe('string'); expect(m.kit).not.toBe('isekai-meadow'); }
    await expect(assembleGridScene({ level: { ...level(['# #']), hour: 'dusk' } }, {}, { buildStage: tileStage(() => 0) })).rejects.toThrow(/name the level's geocube/);
  });

  it('hands every tile a geocube scene\'s stage words (SCENE_STAGE_WORDS: its crowns, its wet), a region\'s over the level\'s', async () => {
    const { kit: _k, ...lv } = level(['# #']);
    const got = await handed({ ...lv, geocube: 'valley-morning', crowns: 'realistic', wet: 0.4 });
    for (const m of got.values()) { expect(m.crowns).toBe('realistic'); expect(m.wet).toBe(0.4); }
    for (const m of (await handed({ ...lv, geocube: 'valley-morning' })).values()) { expect(m.crowns).toBeUndefined(); expect(m.wet).toBeUndefined(); }
  });

  it('each path tile its way: its rank\'s width and dress, its edges; `ways: \'one\'` the kit\'s one width', async () => {
    const lv = level(['h # #', '. . #'], { h: { use: 'dwelling' } });
    const got = await handed(lv), m = at(got, 0, 1);
    expect(m.tile.way.width).toBeGreaterThan(at(got, 1, 2).tile.way.width);   // (the road by the house, the track beyond)
    expect(m.tile.dress.surface).not.toBe('earth');
    expect(at(got, 1, 0).tile.way).toBeUndefined();                          // (open land: no way)
    for (const t of (await handed({ ...lv, ways: 'one' })).values()) expect(t.tile.way).toBeUndefined();
    await expect(assembleGridScene({ level: { ...lv, ways: 'lanes' } }, {}, { buildStage: tileStage(() => 0) })).rejects.toThrow(/ways is/);
  });

  it('the tiles near water are handed it, at the kit\'s own cell; the map reads its bodies out', async () => {
    const lv = level(['. ~ . . .', '# # # # #']);
    const got = await handed(lv);
    expect(at(got, 0, 1).tile.water.cells).toEqual([[0, 1, 0]]);
    expect(at(got, 0, 2).tile.water).toBeDefined();
    expect(at(got, 0, 2).tile.cell).toBeUndefined();                        // (a shore: drawn fine)
    expect(at(got, 0, 4).tile.water).toBeUndefined();                       // (three tiles off: none)
    expect(at(got, 0, 4).tile.cell).toBe(1);
    const P = await assembleGridScene({ level: lv }, {}, { buildStage: tileStage(() => 0) });
    expect(P.map.water).toHaveLength(1);
    expect(P.map.water[0].tiles).toEqual([[0, 1]]);
    expect(law(P, 'paths-dry')).toBeDefined();
  });

  it('carries its tiles\' plants (a form read\'s) onto the level\'s frame; a painted read none', async () => {
    const withPlants = (m) => tileStage(() => 0, () => ({ plants: { form: 'blob', kinds: null, bushKinds: null, trees: [{ x: 2, y: 3, z: 0, h: 8, kind: -1, cluster: 0 }], bushes: [], shrubs: [], clear: [[2, 3, 0.7]] } }))(m);
    const P = await assembleGridScene({ level: level(['# #']) }, {}, { buildStage: withPlants });
    expect(P.plants.trees.map((t) => [t.x, t.y])).toEqual([[2, 3 - T], [2 + T, 3 - T]]);
    expect(P.plants.clear).toEqual([[2, 3 - T, 0.7], [2 + T, 3 - T, 0.7]]);
    expect((await assembleGridScene({ level: level(['# #']) }, {}, { buildStage: tileStage(() => 0) })).plants).toBeUndefined();
  });

  it('carries how its tiles\' crowns are read onto the map\'s plants (era/isekai.js readCrowns); none read, none written', async () => {
    const crowned = (m) => tileStage(() => 0, () => ({ plants: { form: 'blob', kinds: null, bushKinds: null, crowns: 'realistic', trees: [], bushes: [], shrubs: [], clear: [] } }))(m);
    expect((await assembleGridScene({ level: level(['# #']) }, {}, { buildStage: crowned })).plants.crowns).toBe('realistic');
    const plain = (m) => tileStage(() => 0, () => ({ plants: { form: 'blob', kinds: null, bushKinds: null, trees: [], bushes: [], shrubs: [], clear: [] } }))(m);
    expect('crowns' in (await assembleGridScene({ level: level(['# #']) }, {}, { buildStage: plain })).plants).toBe(false);
  });
});


it('keeps shadow build order distinct from page order when releasing tile sources', () => {
  const built = [];
  const P = gridScene({ level: level(['##H'], { H: { use: 'house' } }) }, {}, {
    tileCasters: () => ({ trees: [], rocks: [] }),
    buildStage: ({ tile }) => {
      const x = tile.origin[0];
      built.push(x);
      return { faces: [], walk: {}, soft: ['soft-' + x], sky: { x } };
    },
  });
  expect(built).toEqual([48, 0, 24]);
  expect(P.soft).toEqual(['soft-48', 'soft-0', 'soft-24']);
  expect(P.sky).toEqual({ x: 0 });
  expect(P.map.cells.map((c) => c.c)).toEqual([0, 1, 2]);
});

describe('reference paint on a retained glyph map', () => {
  it('keeps the same walk and geometry, spans only the straight tile, and leaves the default page bare', async () => {
    const buildStage = tileStage(x => x / 100);
    const base = level(['###']);
    const paint = { ground: '#c28030', lanterns: '#ffa300', leaves: '#dd2222', horizon: '#ffaa80' };
    const before = await assembleGridScene({ level: base }, {}, { buildStage });
    const after = await assembleGridScene({ level: { ...base, paint } }, {}, { buildStage });
    expect(before.mapDecor).toBeUndefined();
    expect(after.walk).toEqual(before.walk);
    expect(after.colliders).toEqual(before.colliders);
    expect(after.faces.map(f => f.corners)).toEqual(before.faces.map(f => f.corners));
    expect(after.faces[0].fill).not.toBe(before.faces[0].fill);
    expect(after.sky.horizon).toEqual([255, 170, 128]);
    expect(after.mapDecor.spans).toHaveLength(1);
    expect(after.mapDecor.spans[0][0][0]).toBe(36);
    expect(after.mapDecor.leaves).toEqual(['#dd2222']);
  });
});

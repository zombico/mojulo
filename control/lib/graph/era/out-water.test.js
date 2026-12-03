// The water on a trail's land (out-water.js): a lake beside the walk, the open side falling to the sea, a river beside
// the walk, the falls off the far cliff; cut into the ground after the walk is laid, drawn as a surface in the land's
// look. The cube names it (`outside.water`) and every trail it paints takes it, a game's levels as well as a scene's.
import { describe, expect, it } from 'vitest';
import { outTrailOf } from './out-trail-board.js';
import { treeItems } from './nature.js';
import { readWater, WATER, UNDERGROUND } from './out-water.js';
import { CAVERN } from './cavern.js';
import { withGeocube, assembleGeocubeScene, readGeocube } from './geocube.js';
import { assembleStageScene } from './stage.js';
import { layLevel } from '../level/index.js';
import { layerFaces, ISEKAI_STYLES } from './isekai.js';

const built = new Map(), once = (k, make) => (built.has(k) ? built.get(k) : built.set(k, make()).get(k));
const trail = (ground, beats) => once(JSON.stringify([ground, beats]), () => outTrailOf({ kit: 'isekai-meadow', seed: 5, trail: { run: 14, ...(beats ? { beats } : {}), ...(ground ? { ground } : {}) } }));
const zOf = (t) => Buffer.from(t.site.grid.z.buffer);
// the walk's own line, its ground under it: the water never moves it
const walkZ = ({ site }) => Array.from({ length: Math.floor(site.D) }, (_, y) => site.ground(site.trailX(y), y));

describe('a trail\'s water, cut into its land', () => {
  it('absent adds nothing: no water, false, or an empty one build the same ground', () => {
    const a = trail();
    for (const g of [{ water: false }, { water: {} }]) expect(zOf(trail(g)).equals(zOf(a))).toBe(true);
    expect(a.site.water).toBeUndefined();
    expect(a.site.wet).toBeUndefined();
  });

  it('a lake: a basin off the walk, its water under its shore, a sand shore, no tree in it, the walk where it was', () => {
    const t = trail({ water: { lake: true } }), W = t.site.water, [L] = W.forms;
    expect(L).toMatchObject({ form: 'lake', side: 'open' });
    const [cx, cy, level] = L.at;
    expect(cx).toBeGreaterThan(t.site.trailX(cy));
    expect(W.wet(cx, cy)).toBe(true);
    expect(t.site.ground(cx, cy)).toBeLessThan(level - 0.5);
    // the shore stands over the water all round
    for (let k = 0; k < 16; k++) { const a = (k / 16) * 2 * Math.PI, r = L.r * 1.5; expect(t.site.ground(cx + r * Math.cos(a), cy + r * Math.sin(a))).toBeGreaterThan(level); }
    expect(W.sand(cx + L.r * 1.05, cy)).toBeGreaterThan(-1);
    expect(treeItems(t.st, t.site, 5).filter((q) => W.wet(q.x, q.y))).toEqual([]);
    expect(walkZ(t)).toEqual(walkZ(trail()));
    // drawn: its sheet, a hazard and an anchor on the trail, a still that sees it
    expect(W.faces.length).toBeGreaterThan(10);
    expect(t.site.out.hazards.map((h) => h.id)).toContain('hazard-lake-1');
    expect(W.cameras.map((c) => c.name)).toEqual(['lake']);
  });

  it('a coast: the site runs on past its edge, the land falls through a beach to the sea, the sea to the horizon', () => {
    const t = trail({ water: { coast: true } }), W = t.site.water, base = trail();
    expect(t.site.W).toBe(base.site.W + WATER.coast.room);
    const y = 30, xc = W.coast(y);
    expect(t.site.ground(xc - 2, y)).toBeGreaterThan(W.sea);
    expect(t.site.ground(xc + 6, y)).toBeLessThan(W.sea);
    expect(W.sand(xc - 2, y)).toBeGreaterThan(0);
    expect(W.faces.some((f) => f.corners.some((c) => c[0] > t.site.W + 100))).toBe(true);
    expect(walkZ(t)).toEqual(walkZ(base));
    // the far layers sink into the sea on its side, and stand as they were on the land's
    const st = ISEKAI_STYLES['isekai-meadow'], sea = (a) => (Math.cos(a) > 0.32 ? 0 : 1);
    const top = (fs, side) => Math.max(...fs.filter((f) => f.group === 'isekai:ridge' && Math.sign(f.corners[0][0] - t.site.W / 2) === side).map((f) => Math.max(...f.corners.map((c) => c[2]))));
    expect(top(layerFaces(st, t.site, [0, 0, 1], null, sea), 1)).toBeLessThan(top(layerFaces(st, t.site), 1));
    expect(top(layerFaces(st, t.site, [0, 0, 1], null, sea), -1)).toBe(top(layerFaces(st, t.site), -1));
  });

  it('the ends: both ends of the land break off in a cliff to a sea that runs on past them, the walk between kept', () => {
    const t = trail({ water: { ends: true } }), W = t.site.water, E = W.ends, base = trail(), { D } = t.site;
    const mid = (D / 2), x = t.site.trailX(mid);
    // (between the edges the land as it was; past each, under the sea, the far cliff's rock as well as the open side)
    expect(t.site.ground(x, mid)).toBe(base.site.ground(x, mid));
    for (const y of [1, D - 1]) for (const xx of [t.site.trailX(y), t.site.cliffX(y) - 6]) expect(t.site.ground(xx, y)).toBeLessThan(E.level);
    // (the cliff: `drop` metres from the lowest land on its line to the water)
    expect(Math.min(t.site.ground(x, E.south(x) + 0.5) - E.level, t.site.ground(x, E.north(x) - 0.5) - E.level)).toBeGreaterThan(WATER.ends.drop - 1);
    const inner = Array.from({ length: Math.floor(D) }, (_, y) => y).filter((y) => y > E.south(t.site.trailX(y)) + 2 && y < E.north(t.site.trailX(y)) - 2);
    expect(inner.map((y) => t.site.ground(t.site.trailX(y), y))).toEqual(inner.map((y) => base.site.ground(base.site.trailX(y), y)));
    // (drawn: the sea past both ends to the horizon, a hazard and an anchor at each, nothing growing at its lip)
    expect(W.faces.some((f) => f.corners.some((c) => c[1] < -100))).toBe(true);
    expect(W.faces.some((f) => f.corners.some((c) => c[1] > D + 100))).toBe(true);
    expect(t.site.out.hazards.map((h) => h.id)).toEqual(expect.arrayContaining(['hazard-sea-end-1', 'hazard-sea-end-2']));
    expect(W.clear(x, E.south(x) - 1)).toBe(true);
    expect(W.clear(x, mid)).toBe(false);
    expect(W.coast).toBeUndefined();
  });

  it('a river: beside the walk on the far side, its water never climbing more than a step, off the walk', () => {
    const t = trail({ water: { river: true } }), W = t.site.water, [R] = W.forms, a = W.anchors[0];
    expect(R).toMatchObject({ form: 'river', side: 'far' });
    expect(a.at[0]).toBeLessThan(t.site.trailX(a.at[1]));
    expect(W.wet(a.at[0], a.at[1])).toBe(true);
    expect(walkZ(t)).toEqual(walkZ(trail()));
    // its sheet down its reach: each step down, or up at most the land's step
    const levels = W.faces.map((f) => f.corners[0][2]);
    for (let k = 1; k < levels.length; k++) expect(Math.abs(levels[k] - levels[k - 1])).toBeLessThan(WATER.river.step + 0.01);
  });

  it('the falls: off the far cliff into a pool, the crossing\'s stream rising from it', () => {
    const t = trail({ water: { falls: true } }, ['landmark', 'crossing', 'pocket', 'reveal']), [F] = t.site.water.forms;
    expect(F.form).toBe('falls');
    expect(F.drop).toBeGreaterThan(8);
    expect(F.stream).toBe('crossing-1');
    expect(t.site.water.wet(F.pool[0], F.pool[1])).toBe(true);
    // white water down the face: its sheet spans the drop
    const zs = t.site.water.faces.flatMap((f) => f.corners.map((c) => c[2]));
    expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(F.drop - 1);
  });

  it('teaches what is wrong', () => {
    expect(() => readWater({ sea: true })).toThrow(/water\.sea is not a water \(waters: lake, coast, river, falls, ends\)/);
    expect(() => readWater({ coast: true, ends: true })).toThrow(/ends and the coast are not laid together/);
    expect(() => readWater({ ends: { drop: 80 } })).toThrow(/ends\.drop is the cliff's fall/);
    expect(() => readWater({ lake: { size: 40 } })).toThrow(/lake\.size is the basin's radius/);
    expect(() => readWater({ coast: true, lake: { side: 'open' } })).toThrow(/coast takes the open side/);
    expect(() => readWater({ lake: { side: 'far' }, river: true })).toThrow(/both on the far side/);
    expect(() => trail({ cliff: false, water: { falls: true } })).toThrow(/falls drop off the far cliff/);
  });
});

describe('the water\'s plan: what moves, as data for a render to draw it live (water-live.js)', () => {
  it('a river: its line downstream every metre, its water never climbing down it, its sheets carrying its id', () => {
    const W = trail({ water: { river: true } }).site.water, [P] = W.plan;
    expect(P).toMatchObject({ id: 'river-1', form: 'river', half: WATER.river.width / 2, fill: expect.stringMatching(/^#/) });
    for (let k = 1; k < P.line.length; k++) expect(P.line[k][2]).toBeLessThanOrEqual(P.line[k - 1][2] + WATER.river.step + 1e-6);
    expect(P.line[0][2]).toBeGreaterThanOrEqual(P.line.at(-1)[2]);
    expect(P.fall).toBeCloseTo(P.line[0][2] - P.line.at(-1)[2], 3);
    // (its painted sheets, and only they, carry it)
    const tagged = W.faces.filter((f) => f.waterBody);
    expect(tagged.length).toBe(W.faces.filter((f) => f.water).length);
    expect(new Set(tagged.map((f) => f.waterBody))).toEqual(new Set(['river-1']));
  });

  it('the falls: its lip, its drop, the brook to it, its pool\'s carved bed (wet in it, bank past it)', () => {
    const W = trail({ water: { falls: true } }).site.water, [P] = W.plan, B = P.pool.bed;
    expect(P).toMatchObject({ id: 'falls-1', form: 'falls', dir: [1, 0, 0], width: WATER.falls.width });
    expect(P.drop).toBeCloseTo(P.lip[2] - P.pool.at[2], 4);
    expect(P.brook.line.at(-1)[0]).toBeLessThan(P.lip[0]);
    const at = (x, y) => B.depth[Math.round((y - B.y0) / B.dy) * B.nx + Math.round((x - B.x0) / B.dx)];
    expect(at(P.pool.at[0], P.pool.at[1])).toBeGreaterThan(0);
    expect(at(B.x0, B.y0)).toBeLessThan(0);
    expect(new Set(W.faces.filter((f) => f.waterBody).map((f) => f.waterBody))).toEqual(new Set(['falls-1']));
  });

  it('a lake: still water in its carved bed (wet in it, bank past it), a few leaves at rest on it', () => {
    const W = trail({ water: { lake: true } }).site.water, [P] = W.plan, B = P.pool.bed, [L] = W.forms;
    expect(P).toMatchObject({ id: 'lake-1', form: 'lake', pool: { at: L.at, depth: WATER.lake.depth } });
    const at = (x, y) => B.depth[Math.round((y - B.y0) / B.dy) * B.nx + Math.round((x - B.x0) / B.dx)];
    expect(at(L.at[0], L.at[1])).toBeGreaterThan(0);
    expect(at(B.x0, B.y0)).toBeLessThan(0);
    expect(B.nx).toBeLessThanOrEqual(121);
    // (its leaves on its water)
    for (const f of P.pool.floaters) expect(at(...f.at)).toBeGreaterThan(0);
    expect(new Set(W.faces.filter((f) => f.waterBody).map((f) => f.waterBody))).toEqual(new Set(['lake-1']));
  });

  it('a pool on a river takes the river\'s level there: the fall drops into it, no rim stands between', () => {
    const W = trail({ water: { falls: true, river: true } }).site.water, R = W.plan.find((p) => p.form === 'river'), F = W.plan.find((p) => p.form === 'falls');
    const y = F.pool.at[1], k = R.line.reduce((b, p, i) => (Math.abs(p[1] - y) < Math.abs(R.line[b][1] - y) ? i : b), 0);
    expect(F.pool.at[2]).toBeCloseTo(R.line[k][2], 1);
  });
});

describe('the water underground, under a cavern (cavern.js)', () => {
  const luma = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; };
  it('a river runs between the end walls, rising out of the rock and sinking into it, a mouth at each end', () => {
    const t = trail({ cavern: true, water: { river: true } }), dry = trail({ cavern: true }), S = t.site, sheets = S.water.faces.filter((f) => f.water);
    // (its water on the floor, never up the walls)
    for (const f of sheets) for (const c of f.corners) { expect(c[2]).toBeLessThan(S.cavern.top - 4); expect(c[1]).toBeGreaterThanOrEqual(CAVERN.endRun - 1e-6); expect(c[1]).toBeLessThanOrEqual(S.D - CAVERN.endRun + 1e-6); }
    // (the end walls whole past its channel's cut into their foot)
    const a = S.water.anchors[0], x = a.at[0];
    for (const y of [1, S.D - 1]) expect(S.ground(x, y)).toBe(dry.site.ground(x, y));
    // (a dark mouth at each end, facing into the cavern)
    const mouths = S.water.faces.filter((f) => f.group === 'isekai:water-mouth');
    expect(mouths.length).toBeGreaterThan(0);
    expect(new Set(mouths.map((f) => f.normal[1]))).toEqual(new Set([1, -1]));
    for (const f of mouths) expect(f.corners.every((c) => (f.normal[1] > 0 ? c[1] < CAVERN.endRun : c[1] > S.D - CAVERN.endRun))).toBe(true);
  });

  it('no sea under the rock: a coast is skipped and named, the site not run on for it', () => {
    const t = trail({ cavern: true, water: { coast: true } });
    expect(t.site.water.forms).toEqual([{ form: 'coast', skipped: expect.stringMatching(/cavern/) }]);
    expect(t.site.water.sea).toBeUndefined();
    expect(t.site.W).toBe(trail({ cavern: true }).site.W);
  });

  it('its still water deepened toward the dark, its bed mostly lost; a fall\'s white water stays white', () => {
    const open = trail({ water: { lake: true } }).site.water.faces, under = trail({ cavern: true, water: { lake: true, falls: true } }).site.water.faces;
    // (the open water's one fill; under the rock the still water darker than it, the fall's white lighter)
    const L0 = luma(open[0].fill), white = (f) => luma(f.fill) > L0, still = under.filter((f) => f.water && !white(f));
    expect(new Set(open.map((f) => f.fill)).size).toBe(1);
    expect(still.length).toBeGreaterThan(0);
    expect(Math.max(...still.map((f) => luma(f.fill)))).toBeLessThan(L0);
    expect(Math.min(...still.flatMap((f) => f.cornerAlpha))).toBeGreaterThanOrEqual(UNDERGROUND.alpha[0] - 1e-6);
    expect(under.some((f) => f.water && white(f))).toBe(true);
  });
});

describe('the cube\'s water, on every trail it paints', () => {
  const LAKE = { from: 'island-noon', outside: { water: { lake: true } } };
  it('a trail on the cube takes it; a trail\'s own form wins; its false refuses it; a cube with none leaves the trail', () => {
    expect(withGeocube({ kind: 'stage', geocube: LAKE, trail: { run: 12 } }).trail).toEqual({ run: 12, ground: { water: { lake: true } } });
    expect(withGeocube({ kind: 'stage', geocube: LAKE, trail: { ground: { water: { lake: { size: 4 }, river: true } } } }).trail.ground.water).toEqual({ lake: { size: 4 }, river: true });
    expect(withGeocube({ kind: 'stage', geocube: LAKE, trail: { ground: { water: false } } }).trail.ground.water).toBe(false);
    expect(withGeocube({ kind: 'stage', geocube: 'island-noon', trail: { run: 12 } }).trail).toEqual({ run: 12 });
  });

  it('a fall keeps the cliff it drops from; an open cube with falls is refused', () => {
    const open = { from: 'island-noon', outside: { cliff: false } };
    expect(withGeocube({ kind: 'stage', geocube: open, trail: { ground: { water: { falls: true } } } }).trail.ground.cliff).toBeUndefined();
    expect(() => readGeocube({ from: 'island-noon', outside: { cliff: false, water: { falls: true } } })).toThrow(/outside\.water.*falls drop off the far cliff/);
    expect(() => readGeocube({ from: 'island-noon', outside: { water: { pond: true } } })).toThrow(/outside\.water.*not a water/);
  });

  it('a game\'s level on the cube is cut with it, with no game-side setting', () => {
    const stages = layLevel({ geocube: LAKE, nodes: { a: { trail: true }, b: { trail: true } } }).stages;
    for (const s of stages) expect(withGeocube(s.manifest).trail.ground.water).toEqual({ lake: true });
  });

  it('the geocube kind\'s path shows it: its water drawn, its shores sand, its stills', () => {
    const P = once('path', () => assembleGeocubeScene({ kind: 'geocube', cube: { from: 'island-noon', outside: { water: { coast: true, lake: true } } }, show: 'path', seed: 3, camera: 'overhead' }, {}, assembleStageScene));
    expect(P.faces.filter((f) => f.water).length).toBeGreaterThan(50);
    expect(P.faces.filter((f) => f.group === 'isekai:sand').length).toBeGreaterThan(50);
    expect(P.cameras.map((c) => c.name)).toEqual(expect.arrayContaining(['shore', 'lake']));
    expect((P.anchors ?? []).filter((a) => a.kind === 'water').map((a) => a.id).sort()).toEqual(['coast-1', 'lake-1']);
    // a camera glyph's still, first: overhead, high over what the kind's own frame looks at
    const [still, own] = P.cameras;
    expect(still.name).toBe('still');
    expect(still.worldFraming.cameraPosition[2] - own.worldFraming.lookAt[2]).toBeGreaterThan(30);
    expect(() => assembleGeocubeScene({ kind: 'geocube', cube: 'island-noon', show: 'path', camera: 'drone' }, {}, assembleStageScene)).toThrow(/camera is the still.*low, overhead, wide, close/);
  });
});

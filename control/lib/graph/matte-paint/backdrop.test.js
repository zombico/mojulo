import { describe, it, expect } from 'vitest';
import { readBackdrop, planBackdrop, planHorizon, sizePiece, paintedAngle, BACKDROP_DEFAULT, BACKDROP_RANKS } from './backdrop.js';
import { LANDMARK_FOOTED } from './far-things.js';
import { treeLineKey, readTreeLineKey, paintTreeLine } from './tree-line.js';
import { assembleStageScene } from '../era/stage.js';

describe('the painted backdrop (matte-paint/backdrop.js)', () => {
  it('reads a trail\'s word, its settings checked by name', () => {
    expect(readBackdrop(undefined)).toBeNull();
    expect(readBackdrop(true)).toEqual({ ...BACKDROP_DEFAULT });
    expect(readBackdrop({ peaks: 2, trees: false }).trees).toBe(false);
    expect(() => readBackdrop({ peaks: 9 })).toThrow(/peaks/);
    expect(() => readBackdrop({ river: true })).toThrow(/not a setting/);
  });

  it('plans its ranks back to front: snowy peaks behind, lower ones before them, a tree line in front', () => {
    const P = planBackdrop(BACKDROP_DEFAULT, { seed: 4 }), mounds = P.filter((p) => p.kind === 'mound');
    expect(mounds).toHaveLength(BACKDROP_DEFAULT.peaks);
    expect(P.at(-1).kind).toBe('trees');
    const back = mounds.filter((p) => p.snow > 0), middle = mounds.filter((p) => !p.snow);
    expect(back.length).toBeGreaterThan(0);
    for (const b of back) for (const m of middle) { expect(b.M.distance).toBeGreaterThan(m.M.distance); expect(b.M.height).toBeGreaterThan(m.M.height); }
    // (the back rank painted coarser than the front: the page's cost kept to what it can see)
    expect(BACKDROP_RANKS.back.ppm).toBeLessThan(BACKDROP_RANKS.middle.ppm);
    expect(planBackdrop(BACKDROP_DEFAULT, { seed: 4 })).toEqual(P);
  });

  it('sizes itself from its world: the firs a share of the world\'s own trees, the mountains by its far ridge', () => {
    const fir = (trees) => planBackdrop(BACKDROP_DEFAULT, { seed: 4, scale: { trees } }).find((p) => p.kind === 'trees');
    const short = fir([5, 7.5]), tall = fir([8, 13]);
    expect(tall.trees).toBeGreaterThan(short.trees);
    expect(short.trees).toBeCloseTo(6.25 * BACKDROP_RANKS.scale.trees, 2);
    // (a far wood smaller than the near one it stands behind, and its strip as tall as its firs need)
    expect(short.trees).toBeLessThan(5);
    expect(tall.height).toBeGreaterThan(tall.trees);
    expect(tall.height).toBeLessThan(tall.trees * 1.6);
    const top = (ridge) => Math.max(...planBackdrop(BACKDROP_DEFAULT, { seed: 4, scale: { ridge } }).filter((p) => p.kind === 'mound').map((p) => p.M.height));
    expect(top(20)).toBeLessThan(top(40));
    expect(top(40)).toBe(Math.max(...planBackdrop(BACKDROP_DEFAULT, { seed: 4 }).filter((p) => p.kind === 'mound').map((p) => p.M.height)));
  });

  it('on a land with no green, mesas, bare: no snow and no trees', () => {
    const P = planBackdrop(BACKDROP_DEFAULT, { seed: 4, green: false });
    expect(P.every((p) => p.kind === 'mound' && p.M.shape === 'mesa' && !p.snow)).toBe(true);
  });
});

describe('the painted tree line (matte-paint/tree-line.js)', () => {
  const spec = { seed: 2, trees: 4, R: 70, a0: 1.1, a1: 2.0, zLo: -3, zTop: 14, ppm: 2, foliage: ['#1a3a28', '#2a5a34', '#3e7a40', '#64a050', '#9cc870'], far: ['#6a9cb0', '#80aac8', '#a0c4e0', '#c4dcf0'], sun: [-0.4, -0.3, 0.86], mist: 0.3, mistColour: '#d0e4f2' };
  it('is drawn by its key alone, the same bytes every time, firs to their points against the sky', () => {
    expect(readTreeLineKey(treeLineKey(spec))).toEqual({ ...spec, form: false });
    const a = paintTreeLine(spec), b = paintTreeLine(readTreeLineKey(treeLineKey(spec)));
    expect(Buffer.from(a.rgba).equals(Buffer.from(b.rgba))).toBe(true);
    // (its top row mostly sky, its foot mostly wood)
    const opaque = (y) => { let n = 0; for (let x = 0; x < a.W; x++) if (a.rgba[(y * a.W + x) * 4 + 3]) n++; return n / a.W; };
    expect(opaque(1)).toBeLessThan(0.2);
    expect(opaque(a.H - 4)).toBeGreaterThan(0.5);
  });
});

describe('a trail\'s backdrop on its page', () => {
  it('stands its mounds and its tree line as cut-out cards, lit by the land\'s light; none unasked', () => {
    const P = assembleStageScene({ kind: 'stage', kit: 'isekai-meadow', trail: { backdrop: true } });
    const keys = new Set(P.faces.filter((f) => f.group === 'isekai:mound').map((f) => f.texture.split(':')[0]));
    expect([...keys].sort()).toEqual(['heromound', 'treeline']);
    for (const k of P.faces.filter((f) => f.group === 'isekai:mound').map((f) => f.texture)) expect(P.cutouts).toContain(k);
    expect(assembleStageScene({ kind: 'stage', kit: 'isekai-meadow' }).faces.some((f) => f.group === 'isekai:mound')).toBe(false);
  }, 120000);
});

describe('a composed horizon, painted (planHorizon)', () => {
  const look = (g) => ({ rock: ['#222222', '#888888', '#dddddd'], grass: [g, g, g], far: ['#8899aa', '#aabbcc'], foliage: [g, g], sky: ['#3366cc', '#99bbee'], roof: ['#aa3333', '#ee8866'] });
  const slot = (o) => ({ zone: 'z', role: 'neighbour', turn: 0, distance: 640, rise: 40, angle: Math.atan(0.0625), arc: 0.8, signature: { look: look('#336633'), green: true, silhouette: 'peak', landmark: null, snow: false, water: null, trees: [6, 10] }, ...o, signature: { look: look('#336633'), green: true, silhouette: 'peak', landmark: null, snow: false, water: null, trees: [6, 10], ...o?.signature } });

  it('paints a zone as tall as it stands in the sky, stronger and held under its max', () => {
    const H = BACKDROP_RANKS.horizon, deg = (a) => (a * 180) / Math.PI;
    expect(deg(paintedAngle(Math.atan(H.ref)))).toBeCloseTo(H.refAngle, 3);
    expect(paintedAngle(0.05)).toBeLessThan(paintedAngle(0.2));
    expect(deg(paintedAngle(1.4))).toBeLessThan(H.max);
  });

  it('lays each slot as its silhouette at its turn, in its own colours, nearer zones painted nearer', () => {
    const P = planHorizon([slot({ zone: 'near' }), slot({ zone: 'far', turn: 0.5, distance: 1900, signature: { silhouette: 'mesa', look: look('#aa6644') } })]);
    const mounds = P.filter((p) => p.kind === 'mound');
    expect(mounds.map((m) => m.shape).sort()).toEqual(['mesa', 'peak']);
    expect(mounds.find((m) => m.shape === 'mesa')).toMatchObject({ turn: 0.5, look: { grass: ['#aa6644', '#aa6644', '#aa6644'] } });
    expect(mounds.find((m) => m.shape === 'mesa').distance).toBeGreaterThan(mounds.find((m) => m.shape === 'peak').distance);
    // (the air thickens with its true distance: the nearer zone crisper, none past the page's own mist, none under its floor)
    const [nearM, farM] = ['peak', 'mesa'].map((sh) => mounds.find((m) => m.shape === sh).mist);
    expect(nearM).toBeLessThan(farM);
    expect(farM).toBeLessThanOrEqual(0.5);
    expect(planHorizon([slot({ distance: 10 })], { mist: 0.5 })[0].mist).toBeCloseTo(0.5 * BACKDROP_RANKS.horizon.air, 2);
    // (each zone behind every nearer one, however far: painted distance never stands still past its band)
    const ds = [2600, 3200, 4400].map((d) => planHorizon([slot({ distance: d })])[0].distance);
    expect(ds[0]).toBeLessThan(ds[1]);
    expect(ds[1]).toBeLessThan(ds[2]);
    expect(ds[2]).toBeLessThan(BACKDROP_RANKS.horizon.beyond);
    // (a wood a tree line, the sea water; a ship's crossing water before its isle)
    expect(planHorizon([slot({ signature: { silhouette: 'trees' } })])[0].kind).toBe('trees');
    expect(planHorizon([slot({ signature: { silhouette: 'sea' } })])[0].kind).toBe('lake');
    expect(planHorizon([slot({ role: 'crossing', by: 'ship' })]).map((p) => p.kind)).toEqual(['lake', 'mound']);
    // (an edge is land, never a landmark; the page's own tree line ahead where it asks)
    expect(planHorizon([slot({ role: 'edge', shut: true })]).some((p) => p.kind === 'landmark')).toBe(false);
    expect(planHorizon([slot({})], { trees: { heights: [6, 10] } }).at(-1)).toMatchObject({ kind: 'trees', own: true, turn: 0 });
  });

  it('draws in layers: each landmark behind its land, its foot under that land\'s crest, never a sticker that floats', () => {
    const H = BACKDROP_RANKS.horizon;
    // (a shut way's tower on its mountain's summit: behind the mountain, lifted to `cover` under its crest)
    const shut = planHorizon([slot({ shut: true })]), tower = shut.find((p) => p.kind === 'landmark'), hill = shut.find((p) => p.kind === 'mound');
    expect(tower).toMatchObject({ what: 'tower' });
    expect(shut.indexOf(tower)).toBeLessThan(shut.indexOf(hill));
    expect(tower.distance).toBeGreaterThan(hill.distance);
    expect(tower.perch).toBeCloseTo(hill.angle * (1 - H.cover), 3);
    // (a hold that carries its own rock is its zone's mountain: lifted `footed`, rolling land before it `cover` over its
    // foot, and broader than the zone's arc where its card is)
    const held = planHorizon([slot({ role: 'core', signature: { silhouette: 'mesa', landmark: LANDMARK_FOOTED[0] } })]);
    const hold = held.find((p) => p.kind === 'landmark'), land = held.find((p) => p.kind === 'mound');
    expect(land).toMatchObject({ shape: 'massif' });
    expect(hold.distance).toBeGreaterThan(land.distance);
    expect(land.angle - hold.perch).toBeCloseTo(hold.angle * H.cover, 3);
    // (over the sea, no crest: the landmark stands on the water, before it)
    const isle = planHorizon([slot({ shut: true, signature: { silhouette: 'sea' } })]);
    expect(isle.map((p) => p.kind)).toEqual(['lake', 'landmark']);
    expect(isle[1].perch).toBeUndefined();
  });

  it('sizes a piece where it stands: its height from its angle, a mountain broader than it is tall', () => {
    const [m] = planHorizon([slot({})]), B = sizePiece(m, 100);
    expect(B.M.height).toBeCloseTo(Math.tan(m.angle) * 100, 1);
    expect(B.M.width).toBeGreaterThanOrEqual(B.M.height * BACKDROP_RANKS.horizon.breadth - 0.01);
    expect(sizePiece(planHorizon([slot({ shut: true })]).find((p) => p.kind === 'landmark'), 100).lift).toBeGreaterThan(0);
  });

  it('is read as a backdrop\'s slots, checked; and drawn on a page in each zone\'s colours', () => {
    expect(readBackdrop({ slots: [slot({})] }).slots).toHaveLength(1);
    expect(() => readBackdrop({ slots: [slot({ turn: 9 })] })).toThrow(/turn is/);
    expect(() => readBackdrop({ slots: [slot({ signature: { silhouette: 'volcano' } })] })).toThrow(/far signature/);
    const P = assembleStageScene({ kind: 'stage', kit: 'isekai-meadow', trail: { backdrop: { slots: [slot({}), slot({ turn: 1.2, signature: { look: look('#aa6644') } })] } } });
    // (each zone in its own colours, cast over the page's stone: two zones of two looks, two paintings)
    const keys = new Set(P.faces.filter((f) => f.group === 'isekai:mound' && f.texture.startsWith('heromound:')).map((f) => f.texture));
    const same = assembleStageScene({ kind: 'stage', kit: 'isekai-meadow', trail: { backdrop: { slots: [slot({}), slot({ turn: 1.2 })] } } });
    const sameKeys = new Set(same.faces.filter((f) => f.group === 'isekai:mound' && f.texture.startsWith('heromound:')).map((f) => f.texture));
    // (the second zone's look changed, its painting changed, and the first's did not)
    expect([...keys].filter((k) => !sameKeys.has(k))).toHaveLength(1);
  }, 120000);
});

import { describe, it, expect } from 'vitest';
import { readMachi, designMachi, LENGTH } from './design.js';
import { MACHI_LAWS, openShare } from './laws.js';
import { LOTS, SURFACES, REGIONS } from './plan.js';
import { assembleGeotownScene } from '../scene.js';
import { readGeotown } from '../read.js';

// the smallest post town that still holds its concepts: a short street on a little hill, both ends' houses, a roji, its shrine
const G = { plan: 'machi', length: LENGTH.least + 20, hills: { height: 5 } };
const D = designMachi(G, { seed: 2 });
const law = (d, id) => d.laws.find((l) => l.law === id);

describe('the machi read: a geotown that names its plan', () => {
  it('refuses what is not a setting, a plan it does not know, a street out of its rail', () => {
    expect(() => readMachi({ plan: 'machi', pattern: 'old-town' })).toThrow(/'pattern' is not a setting of a machi/);
    expect(() => readMachi({ plan: 'grid' })).toThrow(/plan is 'machi'/);
    expect(() => readMachi({ plan: 'machi', length: LENGTH.most + 1 })).toThrow(/length is the street's metres/);
    expect(() => readMachi({ plan: 'machi', block: 'suburb' })).toThrow(/block is 'shukuba'/);
  });

  it('leaves the geotown as it was: its own reader still refuses a plan', () => {
    expect(() => readGeotown({ plan: 'machi' })).toThrow(/'plan' is not a setting of a geotown/);
  });
});

describe('the machi designed: lots on a lane, not plots round a back yard', () => {
  it('holds every law of its principles, on level land and on a long hilly street', () => {
    for (const d of [D, designMachi({ plan: 'machi', length: 240, hills: { height: 12 } }, { seed: 9 })]) {
      for (const k of Object.keys(MACHI_LAWS)) expect(law(d, k), k).toBeDefined();
      for (const l of d.laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    }
  });

  it('builds a townhouse to the lane and keeps its open ground behind its house, no yard between', () => {
    const M = D.lots.filter((pl) => pl.type === 'machiya');
    expect(M.length).toBeGreaterThan(8);
    for (const pl of M) {
      expect(pl.plan.house[1]).toBe(0);
      expect(pl.plan.court[1]).toBeGreaterThanOrEqual(pl.plan.house[3] - 1e-9);
      expect(pl.plan.garden[1]).toBeGreaterThan(pl.plan.court[1]);
      expect(openShare(pl)).toBeGreaterThanOrEqual(LOTS.machiya.open - 1e-9);
      expect(pl.w).toBeGreaterThanOrEqual(LOTS.machiya.frontage[0] - 1e-9);
      expect(pl.w).toBeLessThanOrEqual(LOTS.machiya.frontage[1] + 1e-9);
    }
  });

  it('turns a free-standing house\'s garden to the south on either side of the lane', () => {
    const I = D.lots.filter((pl) => pl.type === 'ie');
    expect(new Set(I.map((pl) => pl.side))).toEqual(new Set(['n', 's']));
    expect(law(D, 'sun-side').ok).toBe(true);
    // (the north row's house stands at its back, the south row's at its front: its stall before it either way)
    for (const pl of I) expect(pl.side === 'n' ? pl.plan.body[3] > pl.d / 2 : pl.plan.body[1] < pl.d / 2).toBe(true);
  });

  it('lays no lawn, no verge, no kerb: every surface of its ledger is its own, and the ledger closes', () => {
    for (const k of Object.keys(D.ledger)) expect(SURFACES[k], k).toBeDefined();
    expect(Object.keys(D.ledger).some((k) => /lawn|verge|yard|walk|kerb/.test(k))).toBe(false);
    expect(Object.values(D.ledger).reduce((a, b) => a + b, 0)).toBeCloseTo(D.frame.W * D.frame.D, 0);
  });

  it('is the same town for the same recipe, and a lot\'s plan rolls only its own dice', () => {
    expect(JSON.stringify(designMachi(G, { seed: 2 }).lots)).toBe(JSON.stringify(D.lots));
    const other = designMachi({ ...G, shrine: false }, { seed: 2 });
    expect(other.lots.map((pl) => pl.plan)).toEqual(D.lots.map((pl) => pl.plan));
  });

  it('closes its street at a shrine when it has one, and advises when it has none', () => {
    expect(D.shrine.torii[0]).toBeGreaterThanOrEqual(D.frame.X1);
    const none = designMachi({ ...G, shrine: false }, { seed: 2 });
    expect(none.shrine).toBe(null);
    expect(law(none, 'sacred-in-reach').ok).toBe(false);
    expect(law(none, 'closes').ok).toBe(true);
  });
});

describe('the machi built: its map stood on the cube\'s land', () => {
  const M = { kind: 'geocube', cube: 'valley-morning', show: 'geotown', seed: 2, geotown: G };
  const P = assembleGeotownScene(M);
  it('draws every lot\'s building on its pad, its shrine and its paddies, under its budget, every law kept', () => {
    expect(P.geotown.plan).toBe('machi');
    for (const l of P.geotown.laws) expect(l.ok, `${l.law}: ${l.value}`).toBe(true);
    const houses = P.anchors.filter((a) => a.kind === 'house');
    expect(houses.length).toBe(D.lots.length);
    for (const h of houses) expect(h.floor).toBeCloseTo(D.lots.find((pl) => `house-${pl.id}` === h.id).pad, 4);
    expect(P.anchors.some((a) => a.kind === 'shrine')).toBe(true);
    const groups = new Set(P.faces.map((f) => f.group));
    for (const g of ['geotown:lane', 'geotown:gutter', 'geotown:roof', 'geotown:lattice', 'geotown:torii', 'geotown:paddy', 'geotown:wire']) expect(groups.has(g), g).toBe(true);
    expect([...groups].some((g) => /lawn|verge|kerb|front|back$/.test(g))).toBe(false);
  });

  it('parks its region\'s fleet in its houses\' stalls, and walks up its lane to its shrine', () => {
    expect(P.geotown.counts.cars).toBe(D.lots.filter((pl) => pl.type === 'ie').length);
    expect(Object.keys(REGIONS.japan.cars)).toContain('kei-car');
    const xs = P.route.map((p) => p[0]);
    expect(Math.min(...xs)).toBeCloseTo(D.frame.X0, 3);
    expect(Math.max(...xs)).toBeGreaterThan(D.frame.X1);
  });

  it('is the same scene for the same recipe, and draws no wire where it is asked for none', () => {
    expect(assembleGeotownScene(M).faces.length).toBe(P.faces.length);
    const bare = assembleGeotownScene({ ...M, geotown: { ...G, wires: false } });
    expect(bare.faces.some((f) => f.group === 'geotown:wire')).toBe(false);
    expect(bare.geotown.counts.poles).toBe(0);
  });
});

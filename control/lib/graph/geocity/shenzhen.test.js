// A TIER-ONE CHINESE METRO: the urban village (village.js), the estate's rim of shops (estate.js), the skybridged pair
// and the frontage (blocks.js), and the supertall's opt-in. One case per procedure: the card that names a village, a rim and a skybridge
// is found in code, never by its name.
import { describe, it, expect } from 'vitest';
import { designGeocity } from './design.js';
import { readGeocity, METROS, METRO_IDS } from './metro.js';
import { villageOf, VILLAGE } from './village.js';
import { estateOf, ESTATE } from './estate.js';
import { streamOf } from '../city/plan/dice.js';

const TIER1 = METRO_IDS.find((id) => METROS[id].village && METROS[id].skybridge && METROS[id].frontage && METROS[id].estate?.rim);
const OLDER = METRO_IDS.find((id) => !METROS[id].village && !METROS[id].skybridge && !METROS[id].supertall && !METROS[id].frontage);
const overlap = (p, q) => p[0] < q[2] - 1e-6 && q[0] < p[2] - 1e-6 && p[1] < q[3] - 1e-6 && q[1] < p[3] - 1e-6;

describe('the urban village', () => {
  const rect = [0, 0, 160, 130], L = villageOf(rect, VILLAGE, streamOf(3, 'village', 'v'));
  it('packs its houses a hand\'s reach apart, lanes every few plots, inside its edge', () => {
    expect(L.houses.length).toBeGreaterThan(40);
    for (const h of L.houses) {
      const [x0, y0, x1, y1] = h.rect, e = VILLAGE.edge;
      expect(x0 >= e - 1e-6 && y0 >= e - 1e-6 && x1 <= rect[2] - e + 1e-6 && y1 <= rect[3] - e + 1e-6).toBe(true);
      expect(Math.min(x1 - x0, y1 - y0)).toBeGreaterThanOrEqual(VILLAGE.plot[0] - 1e-6);
      expect(h.storeys).toBeLessThanOrEqual(VILLAGE.storeys[1]);
    }
    // (the gaps along one row: each a hand's reach or a lane, never wider)
    const row = L.houses.filter((h) => h.rect[1] === L.houses[0].rect[1]).map((h) => h.rect).sort((p, q) => p[0] - q[0]);
    const gaps = row.slice(1).map((q, k) => q[0] - row[k][2]).filter((g) => g < VILLAGE.plot[0]);
    expect(gaps.length).toBeGreaterThan(2);
    for (const g of gaps) expect(g >= VILLAGE.gap[0] - 1e-6 && g <= VILLAGE.lane[1] + 1e-6).toBe(true);
    expect(gaps.some((g) => g <= VILLAGE.gap[1] + 1e-6)).toBe(true);
    expect(L.lanes.length).toBeGreaterThan(0);
    // (most are six storeys or more; a few the old low ones)
    expect(L.houses.filter((h) => h.storeys >= VILLAGE.storeys[0]).length / L.houses.length).toBeGreaterThan(0.7);
  });
  it('clears its square of houses, its hall inside it; none in a small block; the same for the same dice', () => {
    expect(L.square && L.hall).toBeTruthy();
    for (const h of L.houses) expect(overlap(h.rect, L.square)).toBe(false);
    expect(L.hall[0] >= L.square[0] && L.hall[2] <= L.square[2] && L.hall[1] >= L.square[1] && L.hall[3] <= L.square[3]).toBe(true);
    expect(villageOf([0, 0, 50, 40], VILLAGE, streamOf(3, 'village', 's')).square).toBeNull();
    expect(villageOf([0, 0, 8, 8], VILLAGE, streamOf(3, 'village', 't')).houses).toEqual([]);
    expect(villageOf(rect, VILLAGE, streamOf(3, 'village', 'v'))).toEqual(L);
  });
});

describe('the estate\'s rim of shops', () => {
  const E = { ...ESTATE, rim: { storeys: [2, 3], depth: 14 } }, rect = [0, 0, 180, 200];
  it('stands along the sides it fronts, its rows behind it', () => {
    const L = estateOf(rect, 30, E, streamOf(3, 'estate', 'r'), 3, ['s', 'e']);
    expect(L.rims.length).toBe(2);
    for (const m of L.rims) for (const q of L.masses) expect(overlap(m.rect, q.rect)).toBe(false);
    const south = L.rims.find((m) => m.rect[1] < 10), east = L.rims.find((m) => m.rect[0] > 150);
    expect(south && east).toBeTruthy();
    for (const q of L.masses) expect(q.rect[1] >= south.rect[3] && q.rect[2] <= east.rect[0]).toBe(true);
  });
  it('adds nothing where it fronts no side, or the card gives it none', () => {
    const plain = estateOf(rect, 30, ESTATE, streamOf(3, 'estate', 'r'), 3);
    expect(estateOf(rect, 30, E, streamOf(3, 'estate', 'r'), 3, [])).toEqual(plain);
    expect(estateOf(rect, 30, ESTATE, streamOf(3, 'estate', 'r'), 3, ['s'])).toEqual(plain);
    expect(plain.rims).toEqual([]);
  });
});

describe('a tier-one card', () => {
  const d = designGeocity({ metro: TIER1 }, { seed: 3 }), blocks = d.regions.flatMap((r) => r.blocks ?? []), M = d.metro;
  it('builds its villages and its rimmed estates, its laws holding', () => {
    expect(TIER1).toBeTruthy();
    const kinds = new Set(blocks.map((b) => b.kind));
    expect(kinds.has('village') && kinds.has('estate')).toBe(true);
    for (const b of blocks.filter((x) => x.kind === 'village')) expect(b.storeys.rail).toEqual(M.village.storeys);
    // (its arterials fronted by its own frontage's segments, never the frame's midrise or the outskirts' edge)
    const named = new Set(Object.values(M.frontage).flatMap((w) => Object.keys(w)));
    expect(blocks.some((b) => (b.ring === 'frame' || b.ring === 'outskirts') && Object.values(b.sides).some((v) => v.kind === 'arterial') && named.has(b.kind))).toBe(true);
    expect(blocks.some((b) => b.kind === 'edge' || (b.kind === 'midrise' && !(M.segments.frame.midrise > 0)))).toBe(false);
    expect(d.laws.filter((l) => !l.ok)).toEqual([]);
  });
  it('stands a share of its tower pairs side by side, bridged across their gap below the lower one\'s top', () => {
    const pairs = blocks.filter((b) => b.bridges);
    expect(pairs.length).toBeGreaterThan(0);
    const b = pairs[0], [p, q] = b.towers, low = Math.min(p.storeys, q.storeys);
    const alongX = Math.max(p.rect[0], q.rect[0]) >= Math.min(p.rect[2], q.rect[2]) - 1e-6;
    const gap = alongX ? Math.max(p.rect[0], q.rect[0]) - Math.min(p.rect[2], q.rect[2]) : Math.max(p.rect[1], q.rect[1]) - Math.min(p.rect[3], q.rect[3]);
    expect(gap).toBeLessThanOrEqual(M.skybridge.gap[1] + 1e-6);
    for (const br of b.bridges) {
      expect(br.at + br.storeys).toBeLessThan(low);
      expect(alongX ? br.rect[2] - br.rect[0] : br.rect[3] - br.rect[1]).toBeCloseTo(gap, 2);
    }
  });
  it('refuses its opt-ins by name; an older card has none and reads as it did', () => {
    expect(() => readGeocity({ metro: TIER1, village: { plot: [1, 2] } })).toThrow(/village is/);
    expect(() => readGeocity({ metro: TIER1, supertall: { from: 60, tiers: 9, step: 0.1, spire: 0.1 } })).toThrow(/supertall is/);
    expect(() => readGeocity({ metro: TIER1, skybridge: { share: 2 } })).toThrow(/skybridge is/);
    expect(() => readGeocity({ metro: TIER1, estate: { rim: { depth: 2 } } })).toThrow(/estate is/);
    expect(() => readGeocity({ metro: TIER1, frontage: { frame: { tower: 1 } } })).toThrow(/frontage is/);
    const old = designGeocity({ metro: OLDER }, { seed: 3 });
    expect(old.metro.village ?? old.metro.supertall ?? old.metro.skybridge ?? old.metro.frontage).toBeUndefined();
    expect(old.regions.flatMap((r) => r.blocks ?? []).some((b) => b.bridges || b.kind === 'village')).toBe(false);
  });
});

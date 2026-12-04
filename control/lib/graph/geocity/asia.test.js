// THE ASIAN METROS: a card's machi neighbourhoods (towns.js machiTowns), the apartment estate (estate.js), the faiths'
// variants and the locales' city flavours. One case per procedure, the cards chosen in code: the card that gives the most
// of its outskirts to the machi, and the card whose frame weighs estates the most.
import { describe, it, expect } from 'vitest';
import { designGeocity } from './design.js';
import { readGeocity, METROS, METRO_IDS } from './metro.js';
import { estateOf, ESTATE } from './estate.js';
import { streamOf } from '../city/plan/dice.js';
import { resolveGrammar } from '../city/plan/grammars.js';
import { normalizeCityFlavor } from '../city/city-flavors.js';
import { REGIONS } from '../geotown/machi/plan.js';

const ASIAN = METRO_IDS.filter((id) => METROS[id].machi);
const MACHI_MOST = ASIAN.slice().sort((a, b) => METROS[b].machi.share.outskirts - METROS[a].machi.share.outskirts)[0];
const ESTATE_MOST = ASIAN.slice().sort((a, b) => (METROS[b].segments.frame.estate ?? 0) - (METROS[a].segments.frame.estate ?? 0))[0];
const area = (r) => (r[2] - r[0]) * (r[3] - r[1]);

describe('a card for each of the machi\'s locales', () => {
  it('names a machi region for each card, its id the region\'s', () => {
    expect(ASIAN.length).toBeGreaterThan(0);
    for (const id of [MACHI_MOST, ESTATE_MOST]) expect(REGIONS[METROS[id].machi.region]).toBeTruthy();
    expect(Object.keys(REGIONS).every((r) => METRO_IDS.includes(r))).toBe(true);
  });
  it('refuses a machi or an estate off the card by name, and a recipe may turn its machi off', () => {
    expect(() => readGeocity({ metro: MACHI_MOST, machi: { region: 'atlantis', share: {} } })).toThrow(/machi is false or/);
    expect(() => readGeocity({ metro: MACHI_MOST, machi: { region: 'japan', share: { downtown: 1 } } })).toThrow(/machi is false or/);
    expect(() => readGeocity({ metro: ESTATE_MOST, estate: { form: { pagoda: 1 } } })).toThrow(/estate is/);
    expect(() => readGeocity({ metro: MACHI_MOST, civic: { variants: { temple: ['gothic'] } } })).toThrow(/civic.variants is/);
    expect(readGeocity({ metro: MACHI_MOST, machi: false }).metro.machi).toBe(false);
    // (a metro of the older cards says neither, and reads as it did)
    const old = readGeocity({ metro: METRO_IDS.find((id) => !METROS[id].machi) }).metro;
    expect(old.machi).toBeUndefined();
    expect(old.estate).toBeUndefined();
  });
});

describe('a card\'s machi neighbourhoods', () => {
  const d = designGeocity({ metro: MACHI_MOST }, { seed: 3 }), towns = d.regions.filter((r) => r.geotown);
  it('gives a share of its neighbourhoods to its region\'s machi, urban and fitted, never a park or its industry', () => {
    expect(towns.length).toBeGreaterThan(0);
    for (const r of towns) {
      expect(r.geotown.spec).toMatchObject({ plan: 'machi', urban: true, region: METROS[MACHI_MOST].machi.region });
      expect(r.geotown.fits).toBe(true);
      expect(r.park || r.industrial).toBeFalsy();
      // (it fills its neighbourhood: what it leaves a strip)
      expect(r.geotown.rest / area(r.rect)).toBeLessThan(0.3);
    }
    expect(d.regions.some((r) => r.industrial)).toBe(true);
    expect(d.laws.filter((l) => !l.ok)).toEqual([]);
  });
  it('lets a recipe compose its own there, or none at all; the same for the same seed', () => {
    const r = towns[0];
    const own = designGeocity({ metro: MACHI_MOST, geotowns: { [r.id]: true } }, { seed: 3 }).regions.find((x) => x.id === r.id);
    expect(own.geotown.spec.plan).toBeUndefined();
    expect(designGeocity({ metro: MACHI_MOST, machi: false }, { seed: 3 }).regions.some((x) => x.geotown)).toBe(false);
    const again = designGeocity({ metro: MACHI_MOST }, { seed: 3 }).regions.filter((x) => x.geotown);
    expect(again.map((x) => `${x.id}:${x.geotown.spec.layout.join('/')}`)).toEqual(towns.map((x) => `${x.id}:${x.geotown.spec.layout.join('/')}`));
  });
});

describe('the apartment estate', () => {
  const d = designGeocity({ metro: ESTATE_MOST }, { seed: 3 }), M = d.metro, E = { ...ESTATE, ...M.estate };
  const estates = d.regions.flatMap((r) => r.blocks ?? []).filter((b) => b.kind === 'estate');
  it('stands in its frame and its outskirts, its storeys its own rail', () => {
    expect(new Set(estates.map((b) => b.ring))).toEqual(new Set(['frame', 'outskirts']));
    for (const b of estates) expect(b.storeys.median >= E.storeys[0] && b.storeys.median <= E.storeys[1]).toBe(true);
  });
  it('lays its rows facing south, each its sunlight apart, inside its fence', () => {
    // (one block of each form, picked from the metro's)
    const of = (b) => estateOf(b.rect, b.storeys.median, E, streamOf(3, 'estate', b.id), 3);
    const byForm = new Map(estates.map((b) => [of(b).form, b]));
    expect([...byForm.keys()].sort()).toEqual(['slab', 'tower']);
    for (const [form, b] of byForm) {
      const L = of(b), [x0, y0, x1, y1] = b.rect, s = E.setback;
      expect(L.masses.length).toBeGreaterThan(0);
      for (const m of L.masses) expect(m.rect[0] >= x0 + s - 1e-6 && m.rect[1] >= y0 + s - 1e-6 && m.rect[2] <= x1 - s + 1e-6 && m.rect[3] <= y1 - s + 1e-6).toBe(true);
      // (a slab's long side east and west, facing south)
      if (form === 'slab') for (const m of L.masses) expect(m.rect[2] - m.rect[0]).toBeGreaterThan(m.rect[3] - m.rect[1]);
      const rows = [...new Set(L.masses.map((m) => m.rect[1]))].sort((p, q) => p - q), dp = L.masses[0].rect[3] - L.masses[0].rect[1];
      for (let k = 1; k < rows.length; k++) expect(rows[k] - rows[k - 1] - dp).toBeGreaterThanOrEqual(Math.max(16, E.sun * b.storeys.median * 3) - 1e-6);
    }
    expect(estateOf([0, 0, 20, 15], 20, E, streamOf(3, 'estate', 'tiny'), 3).masses).toEqual([]);
  });
});

describe('the locales\' city flavours', () => {
  it('reads each locale\'s city by its name, and drives on the left where it does', () => {
    expect(normalizeCityFlavor('Seoul')).toBe('seoul');
    expect(normalizeCityFlavor('Kuala Lumpur')).toBe('kuala-lumpur');
    for (const id of ASIAN) expect(() => resolveGrammar(METROS[id].grammar)).not.toThrow();
    const sides = new Set(ASIAN.map((id) => resolveGrammar(METROS[id].grammar).traffic));
    expect(sides).toEqual(new Set(['left', 'right']));
  });
});

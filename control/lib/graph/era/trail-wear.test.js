import { describe, it, expect } from 'vitest';
import { TRAIL_WEARS, WEAR_IDS, readWear, wearOf, wearMarks, wayLines, driftAt } from './trail-wear.js';
import { TRAIL_GRADES } from './isekai.js';
import { readTrailDress } from './trail-dress.js';
import { natureSite, trailBerms } from './nature.js';
import { outTileSite } from './out-tile.js';
import { WAY_BEND } from '../level/path-ranks.js';
import { ISEKAI_MEADOW } from './style/isekai-meadow.js';
import { AIRLESS_PLAIN } from './style/airless-plain.js';
import { ISEKAI_BAMBOO } from './style/isekai-bamboo.js';

const site = natureSite(ISEKAI_MEADOW, 1);

describe('a way\'s wear in its world (era/trail-wear.js)', () => {
  it('names a grade the library has for every wear, and reads the recipe\'s word', () => {
    for (const w of WEAR_IDS) expect(TRAIL_GRADES[TRAIL_WEARS[w].grade]).toBeDefined();
    expect(readWear(undefined)).toBeNull();
    expect(readWear('snow')).toBe('snow');
    expect(() => readWear('lava')).toThrow(/how the way is worn/);
    expect(readTrailDress({ wear: 'loam' }).wear).toBe('loam');
    expect(readTrailDress({}).wear).toBeUndefined();
  });

  it('takes its world\'s: snow where snow lies, the kit card\'s, dust where an airless world has dunes, sand for a sand way', () => {
    expect(wearOf({})).toBe('earth');
    expect(wearOf({ snow: true, card: 'regolith' })).toBe('snow');
    expect(wearOf({ card: AIRLESS_PLAIN.trail.wear })).toBe('regolith');
    expect(wearOf({ card: AIRLESS_PLAIN.trail.wear, dunes: true })).toBe('dust');
    expect(wearOf({ card: ISEKAI_BAMBOO.trail.wear })).toBe('loam');
    expect(wearOf({ surface: 'sand' })).toBe('sand');
    expect(wearOf({ wear: 'snow', card: 'regolith' })).toBe('snow');
    expect(ISEKAI_MEADOW.trail.wear).toBeUndefined();
  });

  it('lays nothing on the earth, and on a worn way its marks on the way, the same every time', () => {
    expect(wearMarks(site, 'earth')).toEqual([]);
    for (const w of ['snow', 'loam']) {
      const M = wearMarks(site, w, { seed: 3 });
      expect(M).toEqual(wearMarks(site, w, { seed: 3 }));
      const prints = M.filter((m) => m.kind === 'print');
      expect(prints.length).toBeGreaterThan(50);
      // (a print stands on the way: within its half width of the line)
      for (const m of prints) { const c = m.poly[0]; expect(site.trailDist(c[0], c[1])).toBeLessThan(site.halfWAt(c[1]) + 0.3); }
    }
    // (loam's puddles each a rim round a core, its leaves along the verge more than in the middle)
    const L = wearMarks(site, 'loam', { seed: 3 }), rims = L.filter((m) => m.ring === 'rim'), cores = L.filter((m) => m.ring === 'core');
    expect(rims.length).toBe(cores.length);
    expect(cores.length).toBeGreaterThan(0);
    const leaves = L.filter((m) => m.kind === 'leaf').map((m) => site.trailDist(m.poly[0][0], m.poly[0][1]) / site.halfWAt(m.poly[0][1]));
    expect(leaves.filter((t) => t > 0.5).length).toBeGreaterThan(leaves.filter((t) => t < 0.3).length);
  });

  it('keeps out of what a tile keeps clear', () => {
    const all = wearMarks(site, 'snow', { seed: 1 }), none = wearMarks(site, 'snow', { seed: 1, keep: () => false });
    expect(all.length).toBeGreaterThan(0);
    expect(none).toEqual([]);
  });

  it('walks its walkers apart across a wide snowy way', () => {
    const P = wearMarks(site, 'snow', { seed: 2 }).filter((m) => m.kind === 'print').map((m) => Math.sign(m.poly[0][0] - site.trailX(m.poly[0][1])) * site.trailDist(m.poly[0][0], m.poly[0][1]));
    expect(Math.max(...P) - Math.min(...P)).toBeGreaterThan(site.halfW * 0.8);
  });

  it('banks its edges: a crest outside the trail\'s edge, higher than the land there, both sides', () => {
    const B = trailBerms(site, TRAIL_WEARS.snow.berm);
    expect(B.length).toBeGreaterThan(100);
    const crests = B.flatMap((f) => f.corners).filter((c) => Math.abs(site.trailDist(c[0], c[1]) - site.halfWAt(c[1]) - TRAIL_WEARS.snow.berm.out) < 0.05);
    expect(crests.length).toBeGreaterThan(50);
    for (const c of crests) expect(c[2]).toBeCloseTo(site.ground(c[0], c[1]) + TRAIL_WEARS.snow.berm.height, 4);
    expect(new Set(crests.map((c) => Math.sign(c[0] - site.trailX(c[1])))).size).toBe(2);
  });

  it('on a glyph map, banks no way across another where they meet, rounds a junction\'s corners, and closes round a cul-de-sac', () => {
    const shape = { wander: WAY_BEND.track, half: 1.2 }, B = TRAIL_WEARS.regolith.berm;
    const X = outTileSite(ISEKAI_MEADOW, { size: 24, open: ['n', 'e', 's', 'w'], origin: [0, 0], shape }, 1), BX = trailBerms(X, B);
    expect(BX.length).toBeGreaterThan(50);
    for (const f of BX) for (const c of f.corners) expect(X.trailDist(c[0], c[1])).toBeGreaterThan(X.halfWAt(c[1]) - 0.13);
    // (the junction's fillets banked on their land side: bank corners within a fillet's reach of the middle)
    expect(BX.some((f) => f.corners.some((c) => Math.hypot(c[0] - 12, c[1] - 12) < 6))).toBe(true);
    const E = outTileSite(ISEKAI_MEADOW, { size: 24, open: ['s'], origin: [0, 0], shape }, 1), tip = E.tile.tip, q = E.tile.paths[0].at(-2), u = [tip[0] - q[0], tip[1] - q[1]], ul = Math.hypot(...u);
    const past = trailBerms(E, B).flatMap((f) => f.corners).map((c) => ((c[0] - tip[0]) * u[0] + (c[1] - tip[1]) * u[1]) / ul);
    expect(Math.max(...past)).toBeGreaterThan(E.tile.halfAt(tip[0], tip[1]) + B.out);
  });

  it('drifts in streaks, heaviest at its edges, none without a drift', () => {
    const D = TRAIL_WEARS.snow.drift, at = (t) => { let s = 0; for (let y = 0; y < 60; y += 0.5) s += driftAt(D, 3, y, t, 1); return s; };
    expect(at(1)).toBeGreaterThan(at(0));
    expect(driftAt(null, 1, 1, 1)).toBe(0);
  });

  it('walks a trail\'s line by depth, broken where a pit breaks it', () => {
    const L = wayLines(site);
    expect(L.length).toBe(1);
    expect(L[0].pts.length).toBeGreaterThan(50);
    const pitted = { ...site, gapAt: (y) => y > 20 && y < 24 };
    expect(wayLines(pitted)).toHaveLength(2);
  });
});

describe('a regolith way\'s ruts (isekai.js TRAIL_GRADES.regolith)', () => {
  it('cuts its lanes at its ruts, and darkens them', () => {
    const R = TRAIL_GRADES.regolith;
    expect(R.across).toContain(R.ruts.at);
    expect(R.warm).toBe(0);
  });
});

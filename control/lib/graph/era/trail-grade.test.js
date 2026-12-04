import { describe, it, expect } from 'vitest';
import { natureSite, trailFaces } from './nature.js';
import { NATURE_TRAIL } from './style/nature-trail.js';
import { TRAIL_GRADE, TRAIL_GRADES, trailGradeOf, trailGradeAt } from './isekai.js';
import { outTileSite } from './out-tile.js';
import { ISEKAI_MEADOW } from './style/isekai-meadow.js';
import { PATH_RANKS } from '../level/path-ranks.js';
import { TRAIL_SURFACES } from './trail-dress.js';

const site = natureSite(NATURE_TRAIL, 1);
// a station's faces, against the plain ribbon's four (the same stations, the lanes in order)
const STATIONS = trailFaces(NATURE_TRAIL, site).length / 4, perStation = (faces) => faces.length / STATIONS;
const across = (c) => site.trailDist(c[0], c[1]) / site.halfWAt(c[1]);

describe('the ribbon cut across (nature.js trailFaces `across`, `fringe`)', () => {
  it('asks nothing when not asked: the plain ribbon, four lanes a station', () => {
    expect(trailFaces(NATURE_TRAIL, site, {})).toEqual(trailFaces(NATURE_TRAIL, site));
    expect(perStation(trailFaces(NATURE_TRAIL, site))).toBe(4);
  });

  it('cuts each trail lane at the asked fractions of the half width, its edges and its fringe where they were', () => {
    const plain = trailFaces(NATURE_TRAIL, site), cut = trailFaces(NATURE_TRAIL, site, { across: [0.4, 0.75] });
    expect(perStation(cut)).toBe(8);
    expect(cut.filter((f) => f.cls === 'trail').length).toBe(3 * plain.filter((f) => f.cls === 'trail').length);
    const ts = cut.filter((f) => f.cls === 'trail').flatMap((f) => f.corners.map(across));
    for (const t of [0, 0.4, 0.75, 1]) expect(ts.some((v) => Math.abs(v - t) < 0.02)).toBe(true);
    const edges = (fs) => fs.filter((f) => f.cls === 'fringe').flatMap((f) => f.corners).map((c) => c.join(',')).sort();
    expect(edges(cut)).toEqual(edges(plain));
  });

  it('cuts each fringe lane too, from the trail\'s edge out, when asked', () => {
    const cut = trailFaces(NATURE_TRAIL, site, { across: [0.5], fringe: [0.4] });
    expect(perStation(cut)).toBe(8);
    const out = cut.filter((f) => f.cls === 'fringe').flatMap((f) => f.corners).map((c) => (site.trailDist(c[0], c[1]) - site.halfWAt(c[1])) / site.fringeAt(c[1]));
    for (const u of [0, 0.4, 1]) expect(out.some((v) => Math.abs(v - u) < 0.03)).toBe(true);
  });
});

describe('a painted trail\'s grade (isekai.js TRAIL_GRADE)', () => {
  // (a straight trail along y, 3 m wide)
  const S = { halfWAt: () => 1.5, trailX: () => 0, trailDist: (x) => Math.abs(x), fringeAt: () => 0.8 };
  const mean = (x, k) => { let s = 0; for (let y = 0; y < 60; y += 0.75) s += trailGradeAt(S, TRAIL_GRADE, x, y, { FS: 5 })[k]; return s / 80; };

  it('is worn pale down its middle, packed darker to its shoulder, darkest at its edge', () => {
    expect(mean(0, 'v')).toBeGreaterThan(mean(1.125, 'v'));
    expect(mean(1.125, 'v')).toBeGreaterThan(mean(1.5, 'v'));
    expect(mean(-1.5, 'v')).toBeLessThan(0.9);
  });

  it('greys its middle and warms its edges', () => {
    expect(mean(0, 'dust')).toBeGreaterThan(mean(1.5, 'dust'));
    expect(mean(1.5, 'warm')).toBeGreaterThan(mean(0, 'warm'));
  });

  it('varies along the walk, the same every time', () => {
    const vs = Array.from({ length: 40 }, (_, i) => trailGradeAt(S, TRAIL_GRADE, 0, i * 1.5, { FS: 5 }).v);
    expect(Math.max(...vs) - Math.min(...vs)).toBeGreaterThan(0.08);
    expect(vs).toEqual(Array.from({ length: 40 }, (_, i) => trailGradeAt(S, TRAIL_GRADE, 0, i * 1.5, { FS: 5 }).v));
  });
});

describe('the trail library (isekai.js TRAIL_GRADES)', () => {
  it('names a grade for every surface and every way\'s rank, the earth its default', () => {
    expect(TRAIL_GRADE).toBe(TRAIL_GRADES.earth);
    expect(trailGradeOf()).toBe(TRAIL_GRADES.earth);
    for (const w of TRAIL_SURFACES) expect(Object.values(TRAIL_GRADES)).toContain(trailGradeOf(w));
    for (const r of Object.keys(PATH_RANKS)) expect(Object.values(TRAIL_GRADES)).toContain(trailGradeOf(PATH_RANKS[r].surface, r));
    expect(trailGradeOf('earth', 'trace')).toBe(TRAIL_GRADES.trace);
    expect(trailGradeOf('earth', 'path')).toBe(TRAIL_GRADES.path);
    expect(trailGradeOf('gravel')).toBe(TRAIL_GRADES.gravel);
    expect(trailGradeOf('setts')).toBe(TRAIL_GRADES.laid);
  });

  it('wears each kind its own way: the sand drifts furthest into the grass, the laid way least; the gravel greyest', () => {
    const G = TRAIL_GRADES;
    expect(G.sand.feather).toBeGreaterThan(G.earth.feather);
    expect(G.laid.feather).toBeLessThan(G.gravel.feather);
    expect(G.trace.feather).toBeGreaterThan(G.earth.feather);
    expect(G.gravel.grey).toBeGreaterThan(G.laid.grey);
    // (a trace barely worn: its middle nearer its edge than the earth's)
    expect(G.trace.centre - G.trace.edge).toBeLessThan(G.earth.centre - G.earth.edge);
    // (every grade cut at the same lanes but one that wears ruts, cut finer so its tracks have edges; one fringe cut)
    for (const g of Object.values(G)) { if (!g.ruts) expect(g.across).toBe(G.earth.across); expect(g.fringe).toBe(G.earth.fringe); }
    expect(G.regolith.across.length).toBeGreaterThan(G.earth.across.length);
  });
});

describe('a glyph map\'s ways (era/out-tile.js), cut across and met as one ground', () => {
  // (a T: three ways meeting at the tile's middle)
  const T = 24, site = outTileSite(ISEKAI_MEADOW, { size: T, open: ['n', 'e', 's'], origin: [0, 0], level: { seed: 5 } }, 3);
  // (the ribbon's own plain surfaces, as isekai.js hands them in)
  const st = { ...ISEKAI_MEADOW, tiles: { trail: { key: null, scale: 1 }, fringe: { key: null, scale: 1 } } };

  it('cuts each way\'s trail lanes across as a trail\'s', () => {
    const plain = trailFaces(st, site), cut = trailFaces(st, site, { across: [0.4, 0.75] });
    expect(cut.filter((f) => f.cls === 'trail').length).toBe(3 * plain.filter((f) => f.cls === 'trail').length);
    const ts = cut.filter((f) => f.cls === 'trail').flatMap((f) => f.corners.map((c) => site.trailDist(c[0], c[1]) / site.halfWAt(c[1])));
    expect(ts.some((v) => Math.abs(v - 0.4) < 0.03)).toBe(true);
  });

  it('lays no way\'s grass over another\'s trail where they meet', () => {
    for (const fs of [trailFaces(st, site), trailFaces(st, site, { across: [0.4, 0.75], fringe: [0.4] })]) {
      const fringe = fs.filter((f) => f.cls === 'fringe');
      expect(fringe.length).toBeGreaterThan(0);
      for (const f of fringe) for (const c of f.corners) expect(site.trailDist(c[0], c[1])).toBeGreaterThan(site.halfWAt(c[1]) - 0.05);
    }
  });

  it('grades a tile\'s way by its own distance, worn pale down its middle, the same every time', () => {
    const at = (off) => { let v = 0; for (let y = 1; y <= 10; y++) v += trailGradeAt(site, TRAIL_GRADES.earth, T / 2 + off, y, { FS: 5 }).v; return v / 10; };
    expect(at(0)).toBeGreaterThan(at(site.halfWAt(0)));
    expect(trailGradeAt(site, TRAIL_GRADES.earth, 12, 3, { FS: 5 })).toEqual(trailGradeAt(site, TRAIL_GRADES.earth, 12, 3, { FS: 5 }));
  });
});

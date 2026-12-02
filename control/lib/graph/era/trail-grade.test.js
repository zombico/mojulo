import { describe, it, expect } from 'vitest';
import { natureSite, trailFaces } from './nature.js';
import { NATURE_TRAIL } from './style/nature-trail.js';
import { TRAIL_GRADE, trailGradeAt } from './isekai.js';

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

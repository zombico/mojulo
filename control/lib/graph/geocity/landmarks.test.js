// A METRO'S LANDMARKS (metro.js `landmarks`, design.js, blocks.js): the library's own on a core square, or on a site of its
// own where no square holds it. One case per procedure: the card that names its landmarks, and the landmark no square
// holds, each found in code, never by its name.
import { describe, it, expect } from 'vitest';
import { designGeocity } from './design.js';
import { assembleGeocityScene } from './scene.js';
import { readGeocity, METROS, METRO_IDS } from './metro.js';
import { landmarkMass, landmarkSize, LANDMARK_IDS } from '../city/plan/landmarks.js';

const NAMED = METRO_IDS.find((id) => METROS[id].landmarks?.length);
const PLAIN = METRO_IDS.find((id) => !METROS[id].landmarks);
const blocksOf = (d) => d.regions.flatMap((r) => r.blocks ?? []);
const massOf = (b) => landmarkMass(b.landmark, { x0: b.rect[0], y0: b.rect[1], x1: b.rect[2], y1: b.rect[3] });

describe('a metro\'s landmarks', () => {
  it('stands each its card names on a core square, inside it, its laws holding', () => {
    expect(NAMED).toBeTruthy();
    const d = designGeocity({ metro: NAMED }, { seed: 3 }), named = METROS[NAMED].landmarks;
    expect(d.landmarks.map((l) => l.id)).toEqual(named);
    for (const l of d.landmarks) {
      const b = blocksOf(d).find((x) => x.id === l.block);
      expect(b.kind).toBe('square');
      expect(b.ring).toBe('core');
      expect(b.landmark).toBe(l.id);
      const m = massOf(b);
      expect(m.x0 >= b.rect[0] && m.y0 >= b.rect[1] && m.x1 <= b.rect[2] && m.y1 <= b.rect[3]).toBe(true);
      expect(m.scale).toBe(l.scale);
    }
    expect(d.laws.filter((x) => !x.ok)).toEqual([]);
    expect(designGeocity({ metro: NAMED }, { seed: 3 }).landmarks).toEqual(d.landmarks);
  });

  it('gives one no square holds a site of its own, its streets round it, larger than a square would seat it', () => {
    // (the library's largest footprint that a core neighbourhood still holds at its real size)
    const d0 = designGeocity({ metro: PLAIN }, { seed: 3 });
    const squares = blocksOf(d0).filter((b) => b.kind === 'square' && b.ring === 'core');
    const regions = d0.regions.filter((r) => r.ring === 'core' && !r.park && !r.geotown && !r.industrial);
    const fit = (id, q) => landmarkMass(id, { x0: q[0], y0: q[1], x1: q[2], y1: q[3] }).scale;
    const big = LANDMARK_IDS.filter((id) => squares.every((b) => fit(id, b.rect) < 1) && regions.some((r) => fit(id, r.rect) === 1))
      .sort((p, q) => landmarkSize(q).short - landmarkSize(p).short)[0];
    expect(big).toBeTruthy();
    const d = designGeocity({ metro: PLAIN, landmarks: [big] }, { seed: 3 }), [l] = d.landmarks;
    expect(l.block.endsWith('.landmark')).toBe(true);
    expect(l.scale).toBe(1);
    const r = d.regions.find((x) => x.blocks.some((b) => b.id === l.block)), site = r.blocks.find((b) => b.id === l.block).rect;
    // (no street of its neighbourhood runs across its site, no other block stands on it)
    for (const st of r.streets) for (const [a, b] of st.runs) {
      const crosses = st.axis === 'ns' ? st.at > site[0] && st.at < site[2] && a < site[3] && b > site[1] : st.at > site[1] && st.at < site[3] && a < site[2] && b > site[0];
      expect(crosses).toBe(false);
    }
    for (const b of r.blocks.filter((x) => x.id !== l.block)) expect(b.rect[2] <= site[0] || b.rect[0] >= site[2] || b.rect[3] <= site[1] || b.rect[1] >= site[3]).toBe(true);
    expect(d.laws.filter((x) => !x.ok)).toEqual([]);
  });

  it('refuses one not the library\'s, or named twice; a card without them reads as it did', () => {
    expect(() => readGeocity({ metro: PLAIN, landmarks: ['nowhere'] })).toThrow(/landmarks is/);
    expect(() => readGeocity({ metro: PLAIN, landmarks: [LANDMARK_IDS[0], LANDMARK_IDS[0]] })).toThrow(/landmarks is/);
    const d = designGeocity({ metro: PLAIN }, { seed: 3 }), none = designGeocity({ metro: PLAIN, landmarks: [] }, { seed: 3 });
    expect(d.landmarks).toBeUndefined();
    expect(blocksOf(d).some((b) => 'landmark' in b) || d.regions.some((r) => 'landmark' in r)).toBe(false);
    expect(JSON.stringify(none.regions)).toBe(JSON.stringify(d.regions));
  });

  it('draws it on its square as the library builds it, at its height, seen from the skyline too', () => {
    // (a small metro, the card's landmark named on it: the skyline draws it with the tall buildings)
    const geocity = { metro: { from: 'lakeshore', rings: { core: 350, frame: 700 } }, extent: [1800, 1500], water: { sides: ['s'], depth: 200 }, core: [0.5, 0.2] };
    const id = METROS[NAMED].landmarks[0], spec = { ...geocity, landmarks: [id], evoke: 'skyline' };
    const P = assembleGeocityScene({ kind: 'geocube', cube: 'valley-morning', show: 'geocity', seed: 2, hour: 'noon', geocity: spec });
    const d = designGeocity(spec, { seed: 2 }), b = blocksOf(d).find((x) => x.id === d.landmarks[0].block), m = massOf(b);
    expect(P.geocity.counts.landmarks).toBe(1);
    const mine = P.faces.filter((f) => f.group === 'geocity:sacred');
    expect(mine.length).toBeGreaterThan(20);
    const zs = mine.flatMap((f) => f.corners.map((c) => c[2])), xs = mine.flatMap((f) => f.corners.map((c) => c[0]));
    expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(m.h * 0.9);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(m.x0 - 1);
    expect(Math.max(...xs)).toBeLessThanOrEqual(m.x1 + 1);
  });
});

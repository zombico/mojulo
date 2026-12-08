import { describe, it, expect } from 'vitest';
import { designGeotown } from './design.js';
import { PATTERNS } from './pattern.js';
import { readStyle, styleLaws } from '../era/arch-style.js';
import { mainRoute, mainStreet, mainClosures } from './route.js';
import { fitsLaw } from '../gameroom/laws.js';
import { roomNeeds } from '../gameroom/needs.js';
import { assembleGeotownScene, NIGHT_LAMP } from './scene.js';

// the gothic town (pattern.js gothic-town): the old town gone north and dark, its main street a market street, its square
// open before its church; walked as a level down its main street (route.js)
const SPEC = { pattern: 'gothic-town', streetscape: 'old-centre', evoke: 'neighbourhood', neighbourhood: 'street-and-square' };
describe('the gothic town', () => {
  it('speaks a style of its own, dark under steep slate, and holds every law at its neighbourhood of a street and a square', () => {
    const S = readStyle({ from: PATTERNS['gothic-town'].style });
    expect(styleLaws(S).filter((l) => !l.ok)).toEqual([]);
    const T = designGeotown(SPEC, { seed: 3 });
    expect(T.laws.filter((l) => !l.ok).map((l) => l.law)).toEqual([]);
    expect(T.blocks.map((b) => b.use).sort()).toEqual(['main-street', 'main-street', 'main-street', 'square']);
    // (tight: its houses deep in shallow blocks, their backs courts a few metres deep where the old town keeps gardens)
    const backs = (D) => D.plots.filter((p) => p.rear === 'back').map((p) => p.d - p.house.env[3]);
    expect(Math.max(...backs(T))).toBeLessThan(8);
    expect(Math.max(...backs(designGeotown({ ...SPEC, pattern: 'old-town', neighbourhood: 'market-street' }, { seed: 3 })))).toBeGreaterThan(8);
    // (its square open: no fountain where a fight's ring stands, its church across it)
    const sq = T.blocks.find((b) => b.site?.type === 'square');
    expect(sq.site.what.fountain).toBeUndefined();
    expect(T.plots.filter((p) => p.kind === 'church')).toHaveLength(1);
    // (the old town's square keeps its fountain)
    expect(designGeotown({ ...SPEC, pattern: 'old-town', neighbourhood: 'square' }, { seed: 3 }).blocks.find((b) => b.site?.type === 'square').site.what.fountain).toBeTruthy();
  });

  it('has a main street wide enough, wall to wall, for the stylish kit\'s melee', () => {
    const M = mainStreet(designGeotown(SPEC, { seed: 3 })), needs = roomNeeds({ feel: 'fallen-angel', arsenal: { from: 'fallen-angel' } });
    expect(fitsLaw({ w: 2 * M.half, d: 2 * M.half + 4, h: 40 }, needs, 'melee').holds).toBe(true);
    // (the old town's main street is too narrow for one)
    const O = mainStreet(designGeotown({ ...SPEC, pattern: 'old-town', neighbourhood: 'market-street' }, { seed: 3 }));
    expect(fitsLaw({ w: 2 * O.half, d: 2 * O.half + 4, h: 40 }, needs, 'melee').holds).toBe(false);
  });

  it('is walked down its main street from its west end into the square, to the church door', () => {
    const d = designGeotown(SPEC, { seed: 3 }), M = mainStreet(d), R = mainRoute(d, () => 0);
    expect(R[0][0]).toBeCloseTo(M.a0, 2);
    expect(R[0][1]).toBeCloseTo(M.at, 2);
    expect(R[R.length - 1].slice(0, 2).map((v) => Math.round(v * 100))).toEqual(M.door.map((v) => Math.round(v * 100)));
    // (a step apart, about two segments long: a street and a square)
    for (let i = 1; i < R.length; i++) expect(Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1])).toBeLessThanOrEqual(2 + 1e-6);
    const len = R.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - R[i][0], p[1] - R[i][1]), 0);
    expect(len).toBeGreaterThan(90);
    expect(len).toBeLessThan(200);
    // (shut in: a barricade behind its start and past the square, one across each street that opens off it, and the
    // square railed but where it opens to the street; the walk crosses none of them)
    const C = mainClosures(d), cross = (p, q, a, b) => { const o = (u, v, w) => Math.sign((v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0])); return o(p, q, a) !== o(p, q, b) && o(a, b, p) !== o(a, b, q); };
    expect(C.bars.length).toBe(4);
    expect(C.rails.length).toBe(3);
    for (const { a, b } of [...C.bars, ...C.rails]) for (let i = 1; i < R.length; i++) expect(cross(R[i - 1], R[i], a, b)).toBe(false);
    expect(C.bars[0].a[0]).toBeLessThan(R[0][0]);
    // (a town with no main street has no such walk, and nothing shuts it in)
    expect(mainRoute(designGeotown({ pattern: 'gothic-town', segment: 'houses' }, { seed: 3 }), () => 0)).toBeNull();
    expect(mainClosures(designGeotown({ pattern: 'gothic-town', segment: 'houses' }, { seed: 3 }))).toBeNull();
  });

  it('walked as a level and read by the seventh generation at night: shut in, its backs courts, baked under the moon and its lanterns', () => {
    const P = assembleGeotownScene({ kind: 'geocube', show: 'geotown', cube: { from: 'gothic-night', era: 'gen-7' }, hour: 'night', seed: 7, route: 'main', geotown: SPEC }, { form: true, formBuildings: true });
    const T = P.form.town, lamps = T.lights.filter((l) => l.radius < 1e8);
    // (the moon first, far off along its way; then a lamp at every lantern, the street's and the square's, each live for the relief near the eye)
    expect(T.lights[0].radius).toBeGreaterThan(1e8);
    expect(lamps.length).toBeGreaterThan(P.geotown.counts.lights);
    expect(lamps.every((l) => l.live && l.radius === NIGHT_LAMP.radius && l.key[0] > l.key[2])).toBe(true);
    // (the lanterns' glass kept as painted, glowing; the walls baked)
    expect(T.keep).toContain('geotown:lamp');
    const glass = P.faces.filter((f) => f.group === 'geotown:lamp');
    expect(glass.length).toBeGreaterThan(0);
    expect(glass.every((f) => f.fill === NIGHT_LAMP.glow && f.cornerLight === undefined)).toBe(true);
    // (walked as a level: its barricades drawn and each a collider, its railing too; its backs courts, no lawn there)
    expect(P.faces.some((f) => f.group === 'geotown:barricade')).toBe(true);
    expect(P.colliders.filter((c) => c.of === 'walk:barricade')).toHaveLength(4);
    expect(P.colliders.filter((c) => c.of === 'walk:railing')).toHaveLength(3);
    expect(P.faces.some((f) => f.group === 'geotown:back')).toBe(false);
    // (and no car anywhere in it, no stop sign, no signal, no hydrant: its lanterns its only furniture)
    expect(P.geotown.counts.cars).toBe(0);
    expect([P.geotown.counts.stops, P.geotown.counts.signals]).toEqual([0, 0]);
    expect(P.faces.some((f) => f.group === 'geotown:hydrant' || f.group === 'geotown:stop')).toBe(false);
    // (a lamp's pool: the light on the setts under a lantern warmer and brighter than the moonlit street between)
    const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const ground = P.faces.filter((f) => f.cornerLight && f.normal[2] > 0.9);
    const near = (f, d) => lamps.some((l) => f.corners.some((c) => Math.hypot(c[0] - l.at[0], c[1] - l.at[1]) < d));
    const pool = ground.filter((f) => near(f, 1.5)).flatMap((f) => f.cornerLight), dark = ground.filter((f) => !near(f, 9)).flatMap((f) => f.cornerLight);
    const mean = (xs) => xs.reduce((a, c) => a + lum(c), 0) / xs.length;
    expect(mean(pool)).toBeGreaterThan(2 * mean(dark));
  }, 120000);
});

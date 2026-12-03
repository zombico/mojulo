import { describe, it, expect } from 'vitest';
import { outTileSite, tilePath, levelHeight, WAY_FILLET, CUL_DE_SAC, culDeSac } from './out-tile.js';
import { trailFaces } from './nature.js';
import { WAY_BEND } from '../level/path-ranks.js';
import { ISEKAI_MEADOW as MEADOW } from './style/isekai-meadow.js';
import { outTrailStyle } from './out-trail-board.js';

// A TILE of a glyph map as a site: its path from each open edge's middle (an L a quarter arc round its corner), its
// ground the level's one land read in its own place, so two tiles agree along the edge they share.

const { st } = outTrailStyle({ kit: 'isekai-meadow' });
const T = 48;

describe('a glyph map\'s tile', () => {
  it('runs its path from each open edge\'s middle: an I straight through, an L a quarter arc, an X to the centre', () => {
    const I = tilePath(T, ['n', 's']), L = tilePath(T, ['n', 'e']), X = tilePath(T, ['n', 'e', 's', 'w']);
    expect(I).toHaveLength(2);
    expect(L).toHaveLength(1);
    const arc = L[0], ends = [arc[0], arc[arc.length - 1]].map((p) => p.map((v) => +v.toFixed(3)));
    expect(ends).toEqual(expect.arrayContaining([[24, 48], [48, 24]]));
    // (the arc keeps half a tile from the corner it bends round, the north-east one)
    for (const p of arc) expect(Math.hypot(p[0] - T, p[1] - T)).toBeCloseTo(T / 2, 5);
    expect(X).toHaveLength(4);
    for (const P of X) expect(P[P.length - 1]).toEqual([24, 24]);
    expect(tilePath(T, [])).toEqual([]);
  });

  it('meets its neighbour along their shared edge: one land, one path height at the edge\'s middle', () => {
    // two tiles side by side, west and east, the path crossing the edge between them
    const W = outTileSite(st, { size: T, open: ['e', 'w'], origin: [0, 0], level: { seed: 5 } }, 3), E = outTileSite(st, { size: T, open: ['w', 'n'], origin: [T, 0], level: { seed: 5 } }, 9);
    for (let y = 0; y <= T; y += 6) expect(W.ground(T, y)).toBeCloseTo(E.ground(0, y), 2);
    expect(W.ground(T, T / 2)).toBeCloseTo(E.ground(0, T / 2), 2);
    // (and the land itself is the level's, read in place)
    expect(W.valley(10, 40)).toBeCloseTo(levelHeight(10, 40, { seed: 5 }), 6);
  });

  it('lays its path where the path is, and no path on a tile with none', () => {
    const L = outTileSite(st, { size: T, open: ['n', 'e'], origin: [0, 0] }, 1), none = outTileSite(st, { size: T, open: [], origin: [0, 0] }, 1);
    expect(L.trailDist(24, 48)).toBeLessThan(0.01);
    expect(L.trailDist(4, 4)).toBeGreaterThan(20);
    expect(none.trailDist(24, 24)).toBe(Infinity);
  });
});

// A TOWN's land (`rise.flat`, level/grid.js): its tiles laid level, the level's hills eased back in past its edge
import { TOWN_LAND } from './out-tile.js';
describe('a town\'s land is laid level', () => {
  it('its hills kept to a share of the level\'s across its tiles, the land beyond as it was', () => {
    const T = 24, rise = { tile: T, cols: 4, rows: 1, z: [0, 0, 0, 0] }, flat = { ...rise, flat: [1, 1, 0, 0] };
    const spread = (L, x0, x1) => { const zs = []; for (let x = x0; x <= x1; x += 1) for (let y = -T + 2; y <= -2; y += 2) zs.push(levelHeight(x, y, L)); return Math.max(...zs) - Math.min(...zs); };
    const town = spread({ seed: 3, rise: flat }, 6, 30), was = spread({ seed: 3, rise }, 6, 30);
    expect(town).toBeLessThan(was * (TOWN_LAND.hills + TOWN_LAND.roll + 0.1));
    // (the far tile, two tiles out, its own land)
    expect(levelHeight(84, -12, { seed: 3, rise: flat })).toBeCloseTo(levelHeight(84, -12, { seed: 3, rise }), 9);
    // (absent, every height as it was)
    expect(levelHeight(10, -10, { seed: 3, rise })).toBe(levelHeight(10, -10, { seed: 3, rise: { ...rise } }));
  });
});

describe('a map\'s ways shaped as worn (tilePath `shape`, path-ranks.js WAY_BEND)', () => {
  const T = 24, sh = (open, x = {}) => tilePath(T, open, { wander: WAY_BEND.track, half: 1.2, origin: [48, -72], seed: 3, ...x });
  const mids = { n: [12, 24], s: [12, 0], e: [24, 12], w: [0, 12] };

  it('strays off its line, yet meets every open edge at its middle, square to it', () => {
    for (const open of [['n', 's'], ['e', 'w'], ['n', 'e'], ['s'], ['n', 'e', 's'], ['n', 'e', 's', 'w']]) {
      const lines = sh(open).filter((P) => !P.fillet);
      for (const q of open) {
        const P = lines.find((L) => [L[0], L.at(-1)].some((p) => Math.hypot(p[0] - mids[q][0], p[1] - mids[q][1]) < 1e-6));
        expect(P, `${open} meets ${q}`).toBeDefined();
        // (its heading out of the edge square to it: its first half metre strays no more than a hand's breadth across)
        const [a, b] = Math.hypot(P[0][0] - mids[q][0], P[0][1] - mids[q][1]) < 1e-6 ? [P[0], P[1]] : [P.at(-1), P.at(-2)];
        const across = q === 'n' || q === 's' ? Math.abs(b[0] - a[0]) : Math.abs(b[1] - a[1]);
        expect(across).toBeLessThan(0.03);
      }
    }
    // (and strays: an I's middle off the tile's)
    const I = sh(['n', 's'])[0];
    expect(Math.abs(I[Math.floor(I.length / 2)][0] - 12)).toBeGreaterThan(0.05);
  });

  it('is the old ruled way unasked, and a road (no bend) keeps its line', () => {
    expect(tilePath(T, ['n', 's'])).toEqual(tilePath(T, ['n', 's'], null));
    expect(sh(['n', 's'], { wander: 0, half: 0 })).toEqual(tilePath(T, ['n', 's']));
    expect(WAY_BEND.road).toBe(0);
    for (const p of sh(['n', 's'], { wander: 0 })[0]) expect(p[0]).toBeCloseTo(12, 9);
  });

  it('rounds a junction\'s inside corners: a fillet between each pair of neighbouring legs, none on a way alone', () => {
    expect(sh(['n', 'e', 's']).filter((P) => P.fillet)).toHaveLength(2);
    expect(sh(['n', 'e', 's', 'w']).filter((P) => P.fillet)).toHaveLength(4);
    expect(sh(['n', 's']).some((P) => P.fillet)).toBe(false);
    // (each a quarter round of the fillet's radius: its ends WAY_FILLET × half from the junction)
    for (const F of sh(['n', 'e', 's', 'w']).filter((P) => P.fillet)) expect(Math.hypot(F[0][0] - F.at(-1)[0], F[0][1] - F.at(-1)[1])).toBeGreaterThan(1.2 * WAY_FILLET);
  });

  it('opens a dead end into a cul-de-sac: a round place at its end, the way\'s own width away from it', () => {
    const S = outTileSite(MEADOW, { size: T, open: ['s'], origin: [0, 0], shape: { wander: WAY_BEND.track, half: 1.2 } }, 1);
    const tip = S.tile.tip, h = MEADOW.trail.width / 2, R = Math.max(CUL_DE_SAC.radius * h, CUL_DE_SAC.least);
    expect(tip).toEqual(S.tile.paths[0].at(-1));
    expect(S.tile.halfAt(tip[0], tip[1])).toBeCloseTo(R, 1);
    const mouth = S.tile.paths[0][2];
    expect(S.tile.halfAt(mouth[0], mouth[1])).toBeCloseTo(h, 1);
    // (round: as clear of grass a radius past its tip as beside it)
    expect(S.trailDist(tip[0], tip[1] + R - 0.3)).toBeLessThan(h);
    expect(culDeSac(h, 0)).toBeCloseTo(R, 6);
    expect(culDeSac(h, R + 2)).toBeCloseTo(h, 6);
    // (its ribbon rounded past its last station: trail laid beyond the tip, out to the round place's edge)
    const st = { ...MEADOW, tiles: { trail: { key: null, scale: 1 }, fringe: { key: null, scale: 1 } } }, P = S.tile.paths[0], q = P.at(-2), u = [tip[0] - q[0], tip[1] - q[1]], ul = Math.hypot(...u);
    const beyond = trailFaces(st, S).filter((f) => f.cls === 'trail').flatMap((f) => f.corners).map((c) => ((c[0] - tip[0]) * u[0] + (c[1] - tip[1]) * u[1]) / ul);
    expect(Math.max(...beyond)).toBeCloseTo(R, 1);
    // (no cul-de-sac unshaped)
    expect(outTileSite(MEADOW, { size: T, open: ['s'], origin: [0, 0] }, 1).tile.tip).toBeUndefined();
  });
});

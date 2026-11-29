// A TOWN'S WORKS (town-works.js): a world map's town built with stone underfoot (a square at each crossing, a lane along
// each way, a forecourt before each door) and a wall round its block (a gateway where a way leaves it, a tower at its
// corners, each solid); laid over the tiles the page builds, nothing for a page with no town's tile.
import { describe, it, expect } from 'vitest';
import { townWorks, TOWN_WORKS } from './town-works.js';
import { readGrid } from './grid.js';
import { worldMapLevel } from '../gameworld/world-map.js';

const { level } = worldMapLevel({ n: 3, plains: 1, town: 'storybook' });
const G = readGrid({ tile: level.glyphs.tile, plan: level.glyphs.plan, segments: level.glyphs.segments });
const townBlock = Object.keys(G.regions).find((S) => G.regions[S].town !== undefined && G.cells.some((x) => x.region === S && x.kind === 'place' && x.place.use === 'temple'));
const cellsOf = (S) => G.cells.filter((x) => x.region === S).map((x) => ({ r: x.r, c: x.c, kind: x.kind, ...(x.open ? { open: x.open } : {}), region: x.region }));

describe('a town\'s works', () => {
  it('stone underfoot: a square at its crossing, lanes along its ways, a forecourt before each door; its grass kept off', () => {
    const W = townWorks(G, cellsOf(townBlock), { seed: 3 });
    const pave = W.faces.filter((f) => f.group === 'town:paving');
    expect(pave.length).toBeGreaterThan(100);
    expect(new Set(pave.map((f) => f.fill)).size).toBeGreaterThan(2);
    // (the crossing's middle is stone, and so is the ground before a building's door; open land away from it is not)
    const T = G.tile, cross = G.cells.find((x) => x.region === townBlock && x.kind === 'path' && x.open.length >= 3);
    expect(W.paved((cross.c + 0.5) * T, -(cross.r + 0.5) * T)).toBe(true);
    const land = G.cells.find((x) => x.region === townBlock && x.kind === 'land' && x.r !== cross.r && x.c !== cross.c);
    if (land) expect(W.paved((land.c + 0.2) * T, -(land.r + 0.2) * T)).toBe(false);
  });
  it('a wall round its block, a gateway where each way leaves, a tower at each corner, solid; deterministic', () => {
    const W = townWorks(G, cellsOf(townBlock), { seed: 3 });
    expect(W.colliders.filter((b) => b.of === 'town:tower')).toHaveLength(4);
    const walls = W.colliders.filter((b) => b.of === 'town:wall');
    expect(walls.length).toBeGreaterThan(8);
    for (const b of walls) expect(b.max[2] - b.min[2]).toBeGreaterThan(TOWN_WORKS.wall.h);
    // (no wall across a way out: each gate's middle left open)
    const T = G.tile, seg = G.plan.segments[townBlock];
    for (const x of G.cells.filter((y) => y.region === townBlock && y.kind === 'path' && y.r === seg.at[0] && y.open.includes('n'))) {
      const gx = (x.c + 0.5) * T;
      expect(walls.some((b) => b.min[0] < gx && b.max[0] > gx && b.max[1] > -seg.at[0] * T - 3)).toBe(false);
    }
    const again = townWorks(G, cellsOf(townBlock), { seed: 3 });
    expect(again.faces).toEqual(W.faces); expect(again.colliders).toEqual(W.colliders);
  });
  it('a page with no town\'s tile has none', () => {
    const plain = Object.keys(G.regions).find((S) => G.regions[S].town === undefined);
    const W = townWorks(G, cellsOf(plain), { seed: 3 });
    expect(W.faces).toEqual([]); expect(W.colliders).toEqual([]); expect(W.paved(0, 0)).toBe(false);
  });
});

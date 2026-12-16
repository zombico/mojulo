import { describe, expect, it } from 'vitest';
import { assembleStageScene, planStage } from './stage.js';
import { directBays, tideStain } from './dungeon-bays.js';

const BASE = { kind: 'stage', kit: 'gothic-ashlar', seed: 8,
  rooms: [{ id: 'hall', x: 0, y: 0, w: 12, d: 18, h: 8 }, { id: 'passage', x: 2, y: 18, w: 5, d: 8, h: 5 }],
  links: [{ from: 'hall', to: 'passage' }] };
const manifest = (feature, seed = 2, other = {}) => ({
  ...BASE, plot: { hall: { walls: { direction: { side: 'west', feature, seed, ...other } } } },
});
const bays = (p) => p.anchors.filter((a) => a.kind === 'wall-bay');
const featureOf = (p) => bays(p).find((a) => a.role === 'feature');

describe('directed ashlar bays', () => {
  it('sets one focus near the axis and puts a threshold only next to a way', () => {
    const wall = { F: { len: 16 }, ps: [0, 4, 8, 12, 16].map((u) => ({ u })) };
    const roles = directBays(wall, [0, 2, 3], 0.5, (a, b) => a < 4 && b > 0);
    expect([...roles]).toEqual([[0, 'threshold'], [2, 'feature'], [3, 'quiet']]);
    expect(roles.has(1)).toBe(false);
    expect(directBays(wall, [0, 2, 3], 0.5, () => false, 3).get(3)).toBe('feature');
    expect(directBays(wall, [0, 2, 3], 0.5, () => false, 4)).toBeNull(); // reserved for a real doorway, not trimmed by this grammar
  });

  it('checks authored values rather than silently overriding a kit, light opening or named room', () => {
    expect(() => planStage(manifest('rust', 2))).toThrow(/feature: burial/);
    expect(() => planStage(manifest('burial', 2, { waterline: 1 }))).toThrow(/flooded only/);
    expect(() => planStage(manifest('sealed', 1.2))).toThrow(/seed\?: integer/);
    expect(() => planStage({ ...manifest('sealed'), kit: 'gothic-stone' })).toThrow(/gothic-ashlar/);
    expect(() => planStage({ ...manifest('sealed'), rhythm: 'same' })).toThrow(/rhythm: 'same'/);
    expect(() => planStage({ ...BASE, plot: { none: manifest('sealed').plot.hall } })).toThrow(/unknown room/);
  });

  it('keeps actual door triggers, rooms, route spawn and physics fixed over three detail seeds', () => {
    const stock = assembleStageScene(BASE);
    const first = [];
    for (const seed of [2, 5, 8]) {
      const p = assembleStageScene(manifest('burial', seed));
      for (const k of ['walk', 'rooms', 'colliders', 'cameras']) expect(p[k]).toEqual(stock[k]);
      expect(p.anchors.filter((q) => q.kind === 'doorway')).toEqual(stock.anchors.filter((q) => q.kind === 'doorway'));
      expect(bays(p).filter((b) => b.role === 'feature')).toHaveLength(1);
      expect(bays(p).filter((b) => b.role === 'quiet').length).toBeGreaterThan(1);
      const feature = featureOf(p);
      expect(feature.at).toEqual([0.25, 11.1875, 0.55]);
      first.push([feature.width, feature.depth].join(':'));
      expect(p.faces.length).toBeLessThan(stock.faces.length);
      expect(p.lights).toHaveLength(stock.lights.length + 1);
    }
    expect(new Set(first).size).toBe(3);
  }, 150_000);

  it('cuts the masonry and builds a back, sides and setback grille; no false door', () => {
    const p = assembleStageScene(manifest('sealed', 8)), a = featureOf(p);
    const contains = (f, y, z) => {
      const ys = f.corners.map((c) => c[1]), zs = f.corners.map((c) => c[2]);
      return Math.min(...ys) < y && Math.max(...ys) > y && Math.min(...zs) < z && Math.max(...zs) > z;
    };
    expect(p.faces.some((f) => f.group === 'stage:wall' && f.corners.every((q) => q[0] === a.at[0]) && contains(f, a.at[1] + 0.101, a.at[2] + 0.22))).toBe(false);
    const interior = p.faces.filter((f) => f.group === 'stage:directed-back');
    expect(interior.length).toBeGreaterThan(4);
    expect(interior.every((f) => f.corners.every((c) => Math.abs(c[0] - (a.at[0] - a.depth)) < 1e-4))).toBe(true);
    const grille = p.faces.filter((f) => f.group === 'stage:directed-grille');
    expect(grille.length).toBeGreaterThan(10);
    expect(grille.every((f) => f.corners.every((c) => c[0] < a.at[0] && c[0] > a.at[0] - a.depth))).toBe(true);
  }, 90_000);

  it('leaves masonry between opposing recesses on a shared wall', () => {
    const p = assembleStageScene({ ...BASE,
      rooms: [{ id: 'left', x: 0, y: 0, w: 12, d: 18, h: 8 }, { id: 'right', x: 12, y: 0, w: 12, d: 18, h: 8 }],
      links: [{ from: 'left', to: 'right' }],
      plot: { left: { walls: { direction: { side: 'east', feature: 'sealed' } } },
        right: { walls: { direction: { side: 'west', feature: 'sealed' } } } },
    });
    const F = bays(p).filter((b) => b.role === 'feature');
    expect(F).toHaveLength(2);
    expect(F[0].depth + F[1].depth).toBeLessThanOrEqual(0.45);
  }, 90_000);

  it('uses a shared waterline for the wall and the recess, without adding water or touching colliders', () => {
    const p = assembleStageScene(manifest('flooded', 5, { waterline: 1.08 })), a = featureOf(p);
    expect(a.waterline).toBe(1.08);
    expect(p.faces.some((f) => f.group === 'stage:directed-tide' && f.corners.some((c) => c[2] === a.waterline))).toBe(true);
    expect(p.faces.some((f) => f.group === 'stage:wall' && f.tide === a.waterline && f.corners.some((c) => c[2] === a.waterline))).toBe(true);
    expect(p.faces.some((f) => f.group === 'stage:water')).toBe(false);
    const F = { o: [0, 0, 0], U: [0, 1, 0], N: [1, 0, 0], len: 2 };
    const face = { group:'stage:wall', normal:F.N, tint:[1,1,1], corners:[[0,0,0],[0,2,0],[0,2,2],[0,0,2]], uv:[[0,0],[2,0],[2,2],[0,2]] };
    const [lower, upper] = tideStain([face], [{ F, height: 1 }]);
    expect(lower.tint).toEqual([0.71, 0.84, 0.81]);
    expect(upper.uv).toContainEqual([2, 1]);
    expect(lower.uv).toContainEqual([2, 1]);
  }, 90_000);
});

import { describe, expect, it } from 'vitest';
import { assembleStageScene, planStage } from './stage.js';
import { buildBurialWall, burialArch } from './burial-wall.js';

const room = { id: 'hall', x: 0, y: 0, w: 12, d: 18, h: 8 };
const hall = { kind: 'stage', kit: 'gothic-ashlar', seed: 8, rooms: [room, { id: 'passage', x: 2, y: 18, w: 5, d: 8, h: 5 }], links: [{ from: 'hall', to: 'passage' }] };
const manifest = (props = {}) => ({ ...hall, plot: { hall: { walls: { direction: { side: 'west', feature: 'burial', asset: 'burial-wall', ...props } } } } });
const asset = (S) => S.anchors.find((a) => a.kind === 'wall-asset');
const G = (S, g) => S.faces.filter((f) => f.group === `stage:burial-${g}`);
const F = { o: [0, 0, 0], U: [0, -1, 0], N: [1, 0, 0], len: 13 };
const span = [0, 4, 8.4, 12.6];

describe('the carved burial-wall module', () => {
  it('keeps six real openings and a layered, reusable profile at fixed material scale', () => {
    const good = buildBurialWall(F, span, 7.7);
    expect(good).toMatchObject({ width: 12.6, height: 7.7, archDepth: 0.86 });
    expect(buildBurialWall(F, [0, 2, 8.4, 12.6], 7.7)).toBeNull();
    const backs = G(good, 'back'), wall = G(good, 'wall');
    expect(new Set(backs.map((p) => p.corners[0][0]))).toEqual(new Set([-0.14, -0.86, -0.105]));
    expect(wall.every((f) => f.texture?.startsWith('gen:dressed-') && f.uv.length === f.corners.length)).toBe(true);
    expect(G(good, 'trim').some((f) => f.corners.some((p) => p[0] >= 0.19))).toBe(true);
    expect(JSON.stringify(buildBurialWall(F, span, 7.7))).toBe(JSON.stringify(good));
  });

  it('fits the concept elevation within the original mount and makes a true pointed crown', () => {
    const R = buildBurialWall(F, span, 7.7);
    expect(R.width).toBe(12.6);
    expect(R.elevation.width / R.height).toBeCloseTo(1.12);
    expect(R.elevation.course / R.height).toBeCloseTo(0.60);
    expect(R.elevation.crown / R.height).toBeCloseTo(0.553);
    expect(R.elevation.openingWidth / (4.4 * R.elevation.width / R.width)).toBeCloseTo(0.80);
    const [a, b, rise] = [0, 2, 1.04];
    expect(burialArch(a, b, 1, rise, 0.5)).toMatchObject({ u: 1, z: 2.04 });
    expect(burialArch(a, b, 1, rise, 0).n).toEqual([1, -0]);
    expect(burialArch(a, b, 1, rise, 0.499).n[0]).toBeGreaterThan(0.30);
    expect(burialArch(a, b, 1, rise, 0.501).n[0]).toBeLessThan(-0.30);
    expect(R.lightAt[2]).toBeGreaterThan(2.3);
  });

  it('actually replaces the stage wall, yet preserves layout, route, doorways and collision', () => {
    const old = assembleStageScene(hall), newS = assembleStageScene(manifest()), a = asset(newS);
    for (const k of ['walk', 'rooms', 'cameras', 'colliders']) expect(newS[k]).toEqual(old[k]);
    expect(newS.anchors.filter((x) => x.kind === 'doorway')).toEqual(old.anchors.filter((x) => x.kind === 'doorway'));
    expect(asset(old)).toBeUndefined();
    expect(a).toMatchObject({ room: 'hall', side: 'west', depth: 0.86, width: 13.125, height: 7.7 });
    const x = a.at[0], y = a.at[1] + 0.13;
    const covers = (f, d, z) => {
      if (!f.corners.every((p) => Math.abs(p[0] - d) < 1e-4)) return false;
      const sides = f.corners.map((p, i) => {
        const q = f.corners[(i + 1) % f.corners.length];
        return (q[1] - p[1]) * (z - p[2]) - (q[2] - p[2]) * (y - p[1]);
      });
      return sides.every((v) => v >= -1e-6) || sides.every((v) => v <= 1e-6);
    };
    const samples = [1.67, 1.92, 2.17, 2.42, 2.67];
    expect(samples.some((z) => old.faces.some((f) => f.group === 'stage:wall' && covers(f, x, z)))).toBe(true);
    for (const z of samples) {
      expect(newS.faces.some((f) => ['stage:wall', 'stage:burial-wall'].includes(f.group) && covers(f, x, z))).toBe(false);
      expect(G(newS, 'back').some((f) => covers(f, x - 0.86, z))).toBe(true);
    }
    expect(newS.faces.length - old.faces.length).toBeLessThan(1600);
    const candle = newS.lights.find((l) => l.position[0] < x && l.position[1] > a.at[1] && l.position[1] < a.at[1] + 1.3);
    expect(candle).toBeDefined();
    expect(G(newS, 'candle').some((f) => f.emissive && f.corners.some((p) => Math.hypot(...p.map((v, i) => v - candle.position[i])) < 0.15))).toBe(true);
    expect(newS.lights.length).toBeLessThanOrEqual(old.lights.length + 1);
  }, 120_000);

  it('varies the recess depth without moving the visible aperture or the mounting frame', () => {
    const a = buildBurialWall(F, span, 7.7, { archDepth: 0.72 }), b = buildBurialWall(F, span, 7.7, { archDepth: 1.00 });
    expect(a.cut).toEqual(b.cut);
    expect(a.at).toEqual(b.at);
    expect(Math.min(...G(a, 'back').flatMap((f) => f.corners.map((p) => p[0])))).toBe(-0.72);
    expect(Math.min(...G(b, 'back').flatMap((f) => f.corners.map((p) => p[0])))).toBe(-1);
  });

  it('refuses a deep cut on a shared wall, a narrow wall, or the wrong bay feature', () => {
    expect(() => planStage(manifest({ feature: 'sealed' }))).toThrow(/asset/);
    expect(() => planStage(manifest({ depth: 1.4 }))).toThrow(/depth/);
    expect(() => assembleStageScene(manifest({ bay: 1 }))).toThrow(/three consecutive/);
    expect(() => assembleStageScene({ ...manifest(), rooms: [...hall.rooms, { id: 'backing', x: -6, y: 0, w: 6, d: 18, h: 8 }] })).toThrow(/external wall/);
  }, 90_000);
});

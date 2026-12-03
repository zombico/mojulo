import { describe, it, expect } from 'vitest';
import { assembleStageScene, planStage } from './stage.js';
import { pitOf, readPit, PIT } from './pit.js';

// THE PIT (pit.js): a room made a fighting pit, its sand ringed by tiers, its braziers the key, a passage from each
// doorway, its gate across the sand. Built on the smallest kit room that has a doorway in and a room big enough.
const ROOM = { kind: 'stage', kit: 'deep-forge', seed: 3, rooms: [{ id: 'way', x: 0, y: 0, w: 6, d: 10, h: 5 }, { id: 'pit', x: -11, y: 10, w: 28, d: 28, h: 14 }], links: [{ from: 'way', to: 'pit' }] };
const PITTED = { ...ROOM, plot: { pit: { torches: 0, pit: { rows: 4, braziers: 8 }, focus: 'gate' } } };

describe('the pit', () => {
  const plan = planStage(PITTED), P = pitOf(plan), r = plan.rooms.find((q) => q.id === 'pit');
  const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
  it('rings its sand with tiers stepping up to its walls, the sand a disc at its middle', () => {
    expect(P.rooms).toEqual(['pit']);
    // (the tiers' tops: the colonnade's beam and the braziers' pedestals stand over them)
    const tops = P.faces.filter((f) => f.normal[2] === 1 && f.group === 'stage:wall').map((f) => f.corners[0][2]).filter((z) => z <= 4 * PIT.rise + 1e-6);
    expect(Math.max(...tops)).toBeCloseTo(4 * PIT.rise, 3);
    expect(new Set(tops.map((z) => Math.round(z * 100))).size).toBeGreaterThanOrEqual(4);
    const sand = P.faces.filter((f) => f.group === 'stage:floor');
    expect(sand.length).toBeGreaterThan(0);
    expect(sand.every((f) => f.corners.every((c) => Math.hypot(c[0] - cx, c[1] - cy) < Math.min(r.x1 - r.x0, r.y1 - r.y0) / 2))).toBe(true);
  });
  it('cuts a passage from its doorway to the sand, and stands its gate across from it, solid tiers between', () => {
    const inn = plan.links.find((L) => L.to === 'pit' || L.from === 'pit'), mid = (inn.lo + inn.hi) / 2, d = inn.wall.endsWith('y') ? [mid, inn.at] : [inn.at, mid];
    const u = [d[0] - cx, d[1] - cy], l = Math.hypot(u[0], u[1]);
    // (no tier top stands on the passage's line, halfway out from the sand; one does across from it, off the gate's line)
    const onLine = (p, k) => Math.abs((p[0] - cx) * u[1] / l - (p[1] - cy) * u[0] / l) < 1 && (p[0] - cx) * u[0] * k + (p[1] - cy) * u[1] * k > 0;
    const tierTops = P.faces.filter((f) => f.normal[2] === 1 && f.group === 'stage:wall');
    const centreOf = (f) => [f.corners.reduce((a, c) => a + c[0], 0) / f.corners.length, f.corners.reduce((a, c) => a + c[1], 0) / f.corners.length];
    expect(tierTops.filter((f) => onLine(centreOf(f), 1))).toHaveLength(0);
    expect(tierTops.filter((f) => onLine(centreOf(f), -1))).toHaveLength(0);   // the gate's passage
    expect(P.faces.some((f) => f.group === 'stage:focus-iron')).toBe(true);    // its portcullis
    expect(P.colliders.length).toBeGreaterThan(20);
    expect(P.colliders.every((c) => c.of === 'pit:pit')).toBe(true);
  });
  it('lights the room by its braziers on the first tier, none in a passage', () => {
    expect(P.braziers.length).toBeGreaterThan(4);
    expect(P.braziers.length).toBeLessThanOrEqual(8);
    expect(P.braziers.every((b) => b.fixture === 'brazier' && Math.abs(b.at[2] - (PIT.rise + 0.8 + 0.22)) < 1e-3)).toBe(true);
  });
  it('joins the stage: its faces, its braziers lit, its colliders, its sand cleared of the kit\'s set piece', () => {
    const S = assembleStageScene(PITTED, { formLit: true });
    expect(S.colliders.filter((c) => c.of === 'pit:pit').length).toBe(P.colliders.length);
    // (its braziers among the lamps the room is lit by)
    const lamps = S.form.room.lights;
    expect(P.braziers.every((b) => lamps.some((l) => Math.hypot(l.at[0] - b.at[0], l.at[1] - b.at[1], l.at[2] - b.at[2]) < 1e-3))).toBe(true);
    expect((S.anchors || []).some((a) => a.kind === 'set-piece' && a.room === 'pit')).toBe(false);
  });
  it('refuses a word out of its range', () => {
    expect(() => readPit({ rows: 12 }, 'p')).toThrow(/rows/);
    expect(() => readPit({ seats: 3 }, 'p')).toThrow(/takes/);
    expect(() => planStage({ ...ROOM, plot: { pit: { pit: { rise: 9 } } } })).toThrow(/rise/);
  });
});

import { describe, it, expect } from 'vitest';
import { TRAIL_FACE, TRAIL_FACE_SCALE, FORM_FACE, readTrailFace, faceRelief, bandAt, reliefLand } from './face-relief.js';
import { readGeocube, assembleGeocubeScene } from '../era/geocube.js';
import { readGround as readTrailGround } from '../era/out-ground.js';

// a wall: flat ground to x = 0, then rock rising 10 m over 2 m (an 80° face), flat on top
const rock = (x) => (x < 0 ? 0 : x > 2 ? 10 : x * 5);
const R = () => faceRelief(TRAIL_FACE, { seed: 7, floor: 0, rock: (x) => rock(x), scale: TRAIL_FACE_SCALE });

describe('the face\'s relief', () => {
  it('pushes a wall\'s corners and leaves the flat where it is', () => {
    const F = R();
    expect(F.warp(-6, 3, 0)).toEqual([0, 0]);
    expect(F.warp(8, 3, 10)).toEqual([0, 0]);
    const moved = Array.from({ length: 40 }, (_, i) => F.warp(1, i * 0.37, 1 + i * 0.2)).filter(([dx, dy]) => dx || dy);
    expect(moved.length).toBeGreaterThan(30);
    for (const [, dy] of moved) expect(Math.abs(dy)).toBeLessThan(1e-9);   // along the wall's own way out of the rock
  });

  it('parts the column into thin beds of the asked thickness, their partings and middles in order', () => {
    const P = R().partings(0, 10);
    for (let i = 1; i < P.length; i++) expect(P[i]).toBeGreaterThan(P[i - 1]);
    expect(P.length).toBeGreaterThan(2 * Math.floor(10 / TRAIL_FACE.beds[1]));
  });

  it('is still, and asks nothing, when its bulge, undercut and grain are none', () => {
    const F = faceRelief({ beds: [1, 1], bulge: 0, undercut: 0, grain: 0 }, { seed: 1, rock: (x) => rock(x) });
    expect(F.still).toBe(true);
    expect(F.warp(1, 0, 5)).toEqual([0, 0]);
  });

  it('keeps the land closed: two faces that share an edge share its corners after the cut and the push', () => {
    const a = { corners: [[0, 0, 0], [0, 1, 0], [2, 1, 10], [2, 0, 10]], normal: [-1, 0, 0.2], group: 'g' };
    const b = { corners: [[0, 1, 0], [0, 2, 0], [2, 2, 10], [2, 1, 10]], normal: [-1, 0, 0.2], group: 'g' };
    const out = reliefLand([a, b], R(), { isWall: () => true });
    const key = (c) => c.join(',');
    const edgeA = new Set(out.filter((f, i) => i < out.length / 2).flatMap((f) => f.corners).filter((c) => Math.abs(c[1] - 1) < 0.05 || true).map(key));
    const onShared = (f) => f.corners.filter((c) => Math.abs(c[1] - 1) < 0.6);
    const A = new Set(out.slice(0, bandAt(a, R().partings(0, 10)).length).flatMap(onShared).map(key));
    const B = new Set(out.slice(bandAt(a, R().partings(0, 10)).length).flatMap(onShared).map(key));
    expect(edgeA.size).toBeGreaterThan(0);
    expect([...A].filter((k) => B.has(k)).length).toBeGreaterThan(3);
  });
});

describe('a trail\'s face word', () => {
  it('reads true as the trail\'s face, its words over it, and teaches the rest', () => {
    expect(readTrailFace(true)).toEqual({ ...TRAIL_FACE, beds: [...TRAIL_FACE.beds] });
    expect(readTrailFace(undefined)).toBeNull();
    expect(readTrailFace({ bulge: 0.5 }).bulge).toBe(0.5);
    expect(() => readTrailFace({ bulge: 9 })).toThrow(/bulge/);
    expect(() => readTrailFace({ beds: [3, 1] })).toThrow(/beds/);
    expect(() => readTrailFace({ ledge: 1 })).toThrow(/not a setting/);
    expect(() => readTrailGround({ face: 'yes' }, 'ground')).toThrow(/face/);
    expect(FORM_FACE.undercut).toBe(0);
  });

  it('is a cube\'s, carried to the path\'s trail, the trail\'s own over it', () => {
    expect(() => readGeocube({ from: 'toy-hill', outside: { face: { grain: 5 } } })).toThrow(/outside\.face/);
    // (the stage the scene lowers to, caught as it is handed to the builder)
    const STOP = new Error('caught');
    const path = (cube, trail) => { let low = null; try { assembleGeocubeScene({ kind: 'geocube', cube, show: 'path', seed: 1, ...(trail ? { trail } : {}) }, {}, (l) => { low = l; throw STOP; }); } catch (e) { if (e !== STOP) throw e; } return low; };
    expect(path({ from: 'toy-hill', outside: { face: true } }).trail.ground.face).toBe(true);
    expect(path({ from: 'toy-hill', outside: { face: true } }, { ground: { face: false } }).trail.ground.face).toBe(false);
    expect(path('toy-hill').trail.ground?.face).toBeUndefined();
  });
});

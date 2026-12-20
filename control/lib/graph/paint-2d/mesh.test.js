import { describe, it, expect } from 'vitest';
import { newScene, GROUND } from './form.js';
import { resolveLight } from './light.js';
import { standSolid } from './solid.js';
import { standFaces, readFaces } from './mesh.js';
import { arrange } from './arrange.js';
import { planeSet } from './hand.js';

const plate = () => { const s = newScene({ w: 120, h: 80, horizon: 40, eye: 1.6, scale: 1 }); s.ground({ albedo: '#a08060' }); return s; };
// A box as a face list: six faces, each saying which side is out. It stands on z = 0.
const boxFaces = (sx, sy, sz, group) => {
  const c = (x, y, z) => [x * sx / 2, y * sy / 2, (z + 1) * sz / 2], q = (n, pts) => ({ corners: pts.map(p => c(...p)), outNormal: n, ...(group ? { group } : {}) });
  return [q([1, 0, 0], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]), q([-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]), q([0, 1, 0], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]),
    q([0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]), q([0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]), q([0, 0, -1], [[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]])];
};
// A ball as a face list: rings of four-cornered faces, with no word on which side is out.
const ballFaces = (radius, z, rings = 12, around = 20) => {
  const at = (i, j) => { const lat = Math.PI * i / rings, lon = 2 * Math.PI * j / around; return [radius * Math.sin(lat) * Math.cos(lon), radius * Math.sin(lat) * Math.sin(lon), z + radius * Math.cos(lat)]; }, faces = [];
  for (let i = 0; i < rings; i++) for (let j = 0; j < around; j++) faces.push({ corners: [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)] });
  return faces;
};
const solidBox = size => [{ id: 'block', op: 'add', shape: { kind: 'box', center: [0, 0, size[2] / 2], size } }];
const at = (s, x, y) => y * s.W + x;
const face = (s, k) => [s.normal[3 * k], s.normal[3 * k + 1], s.normal[3 * k + 2]];

describe('meshes on a form plate', () => {
  it('reads a face list as the same form a solid of that shape is', () => {
    const m = plate(), s = plate(), how = { at: [0, 8], turn: 35 };
    const thing = standFaces(m, boxFaces(2, 2, 2), how), solid = standSolid(s, solidBox([2, 2, 2]), how);
    let differ = 0, own = 0, off = 0;
    for (let k = 0; k < m.W * m.H; k++) {
      if ((m.owner[k] === thing.id) !== (s.owner[k] === solid.id)) differ++;
      else if (m.owner[k] === thing.id) { own++; off = Math.max(off, Math.abs(m.dist[k] - s.dist[k])); }
    }
    // The same outline to within its edge samples, the same distance, the same flat faces.
    expect(own).toBeGreaterThan(600); expect(differ).toBeLessThan(.08 * own); expect(off).toBeLessThan(.05);
    const left = face(m, at(m, 52, 38));
    expect(face(m, at(m, 54, 42)).map((v, c) => Math.abs(v - left[c])).every(d => d < 1e-6)).toBe(true);
    expect(face(s, at(s, 52, 38)).map((v, c) => Math.abs(v - left[c])).every(d => d < 1e-3)).toBe(true);
    expect(face(m, at(m, 70, 38))[0]).toBeGreaterThan(.3);
    expect(thing.solid).toBe(true);
    // The same list reads to the same plate.
    const again = plate(); standFaces(again, boxFaces(2, 2, 2), how);
    expect(Buffer.from(again.normal.buffer).equals(Buffer.from(m.normal.buffer))).toBe(true);
    expect(Buffer.from(again.dist.buffer).equals(Buffer.from(m.dist.buffer))).toBe(true);
  });

  it('rounds faces that meet gently, keeps a crease, and keeps groups and fills as matter', () => {
    const round = plate(), flat = plate(), ball = ballFaces(1, 1);
    standFaces(round, ball, { at: [0, 8] }); standFaces(flat, ball, { at: [0, 8], crease: 0 });
    // Rounded, the facing turns from sample to sample across one face; creased, a face is one facing.
    const kinds = s => new Set(Array.from({ length: 16 }, (_, i) => face(s, at(s, 52 + i, 49)).map(v => v.toFixed(3)).join())).size;
    expect(kinds(round)).toBeGreaterThan(12); expect(kinds(flat)).toBeLessThan(8);
    expect(face(round, at(round, 60, 49))[2]).toBeLessThan(-.97);
    expect(face(round, at(round, 51, 49))[0]).toBeLessThan(-.4);
    // The drawing is told how each face truly lies.
    expect(round.lie[3 * at(round, 55, 49)]).not.toBeCloseTo(round.normal[3 * at(round, 55, 49)], 4);
    // A group is a part with a name and may have its own matter.
    const s = plate(), list = [...boxFaces(3, 1, 3, 'wall'), ...boxFaces(1, 1.4, 2, 'door')];
    standFaces(s, list, { at: [0, 8], albedo: '#c0a080', matters: { door: '#201810' } });
    const door = at(s, 60, 34), wall = at(s, 45, 34);
    expect(s.parts[s.part[door] - 1].name).toBe('door'); expect(s.parts[s.part[wall] - 1].name).toBe('wall');
    expect(s.albedo[3 * door]).toBeLessThan(s.albedo[3 * wall] / 4);
    // A list written already lit: each joined piece takes the matter of its best-lit faces.
    const lit = plate(), shaded = boxFaces(2, 2, 2).map((f, i) => ({ ...f, fill: i === 2 ? '#c08040' : '#302010' }));
    standFaces(lit, shaded, { at: [0, 8], turn: 35, fills: 'piece' });
    expect(lit.albedo[3 * at(lit, 52, 38)]).toBeCloseTo(lit.albedo[3 * at(lit, 70, 38)], 6);
    const each = plate(); standFaces(each, shaded, { at: [0, 8], fills: true });
    expect(each.albedo[3 * at(each, 60, 36)]).toBeGreaterThan(.4);
  });

  it('casts on the ground and on itself as a solid does, and shuts a nook', () => {
    const s = plate(), sun = { az: 180, el: 50 };
    standFaces(s, ballFaces(1, 3), { at: [0, 8], name: 'ball' });
    const lit = resolveLight(s, sun, { bloom: 0 });
    const far = 1.6 * 120 / (8 + 3 / Math.tan(50 * Math.PI / 180)), under = Math.round(40 + far) * 120 + 60, open = Math.round(40 + far) * 120 + 20;
    expect(lit.seen.owner[under]).toBe(GROUND);
    expect(lit.seen.lit[under]).toBe(0); expect(lit.seen.lit[open]).toBe(1);
    // Its own lit side is not shut by its own stand-in.
    const t = plate(), thing = standFaces(t, ballFaces(1, 1), { at: [0, 8] }), mine = resolveLight(t, sun, { bloom: 0 }).seen;
    let facing = 0, sunlit = 0;
    for (let k = 0; k < t.W * t.H; k++) if (mine.owner[k] === thing.id && t.normal[3 * k + 1] * Math.sin(50 * Math.PI / 180) - t.normal[3 * k + 2] * Math.cos(50 * Math.PI / 180) > .3) { facing++; sunlit += mine.lit[k]; }
    expect(facing).toBeGreaterThan(200); expect(sunlit / facing).toBeGreaterThan(.97);
    // Told not to cast, it does not; and a solid casts on it.
    const u = plate(); standFaces(u, ballFaces(1, 3), { at: [0, 8], shadow: false });
    expect(resolveLight(u, sun, { bloom: 0 }).seen.lit[under]).toBe(1);
    const v = plate(), slab = standFaces(v, boxFaces(4, 4, .4), { at: [0, 9] });
    standSolid(v, [{ id: 'ball', op: 'add', shape: { kind: 'sphere', center: [0, 0, 2], radius: .8 } }], { at: [0, 9] });
    const top = resolveLight(v, { az: 0, el: 89 }, { bloom: 0 }).seen, shut = [], clear = [];
    for (let k = 0; k < v.W * v.H; k++) if (top.owner[k] === slab.id && v.normal[3 * k + 1] > .9) (Math.abs(k % v.W - 60) < 3 && Math.abs(v.dist[k] - 9) < .3 ? shut : clear).push(top.lit[k]);
    expect(Math.max(...shut)).toBe(0); expect(clear.filter(Boolean).length).toBeGreaterThan(clear.length * .5);
    // Beside a mesh wall's foot less of the sky is seen than in the open.
    const w = plate(); standFaces(w, boxFaces(4, 1, 3), { at: [0, 8] });
    expect(w.nook(0, 0, 7.4, 0, 1, 0)).toBeLessThan(.9);
    expect(w.nook(0, 0, 3, 0, 1, 0)).toBe(1);
  });

  it('is restated by a hand and measured by an arrangement', () => {
    const tall = boxFaces(1, 1, 4), own = plate(), led = plate();
    const a = standFaces(own, tall, { at: [0, 9] }), b = standFaces(led, tall, { at: [0, 9], hand: { tall: 1.3, lean: 12 } });
    expect(b.y0).toBeLessThan(a.y0 - 4);
    // Cut to planes: every facing is one of the hand's few.
    const cut = plate(), ball = standFaces(cut, ballFaces(1, 1), { at: [0, 8], hand: { planes: 6 } }), allowed = planeSet(6);
    for (let k = 0; k < cut.W * cut.H; k++) if (cut.owner[k] === ball.id) expect(allowed.some(p => Math.abs(-p[0] - cut.normal[3 * k]) < 1e-6 && Math.abs(p[2] - cut.normal[3 * k + 1]) < 1e-6 && Math.abs(-p[1] - cut.normal[3 * k + 2]) < 1e-6)).toBe(true);
    // A named group too thin for the tool is left out.
    const post = boxFaces(.05, .05, 3, 'post').map(f => ({ ...f, corners: f.corners.map(c => [c[0] + 1.5, c[1], c[2]]) }));
    expect(readFaces([...boxFaces(2, 2, 2, 'block'), ...post], { hand: { omit: 4 }, across: 15 }).names).toEqual(['block']);
    expect(readFaces([...boxFaces(2, 2, 2, 'block'), ...post]).names).toEqual(['block', 'post']);
    // An arrangement measures a mesh placing where the plate then draws it.
    const view = { w: 120, h: 80, horizon: 40, eye: 1.6 }, placing = { faces: boxFaces(2, 2, 2), at: [1, 8], turn: 20, name: 'crate' };
    const r = arrange(view, [placing], null).built.rects[0], s = plate(), thing = standFaces(s, placing.faces, placing);
    expect(Math.abs(r.x0 - thing.x0)).toBeLessThan(2); expect(Math.abs(r.x1 - (thing.x0 + thing.mw))).toBeLessThan(2); expect(Math.abs(r.y0 - thing.y0)).toBeLessThan(2);
    const moved = arrange(view, [{ ...placing, chief: true }], { seat: .3 });
    expect(moved.reads.seat).toBeCloseTo(.3, 2);
  });

  it('adds nothing where it is not, and refuses what it cannot read', () => {
    const bare = plate(), same = plate(), light = { az: -120, el: 30 };
    standFaces(same, ballFaces(.5, .5), { at: [400, 60], shadow: false });
    expect(Buffer.from(resolveLight(same, light).rgb.buffer).equals(Buffer.from(resolveLight(bare, light).rgb.buffer))).toBe(true);
    expect(bare.shade).toBeUndefined(); expect(bare.lie).toBeUndefined();
    expect(() => standFaces(plate(), ballFaces(1, 1), { at: [0, .5] })).toThrow(/in front of the eye/);
    expect(() => standFaces(plate(), [{ corners: [[0, 0, 0], [1, 0, 0]] }], { at: [0, 8] })).toThrow(/list of faces/);
    expect(() => standFaces(plate(), ballFaces(1, 1), { at: [0, 8], fills: 'each' })).toThrow(/mesh takes/);
  });
});

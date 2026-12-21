import { describe, it, expect } from 'vitest';
import { newScene, GROUND } from './form.js';
import { resolveLight } from './light.js';
import { standSolid } from './solid.js';

const plate = () => { const s = newScene({ w: 120, h: 80, horizon: 40, eye: 1.6, scale: 1 }); s.ground({ albedo: '#a08060' }); return s; };
const box = (size = [2, 2, 2]) => [{ id: 'block', op: 'add', shape: { kind: 'box', center: [0, 0, size[2] / 2], size } }];
const ball = (radius = 1, z = radius) => [{ id: 'ball', op: 'add', shape: { kind: 'sphere', center: [0, 0, z], radius } }];
const at = (s, x, y) => y * s.W + x;
const face = (s, k) => [s.normal[3 * k], s.normal[3 * k + 1], s.normal[3 * k + 2]];

describe('solids on a form plate', () => {
  it('takes the true face and the true distance from the field', () => {
    const s = plate(), thing = standSolid(s, ball(1), { at: [0, 8], name: 'ball' });
    // The middle of a ball faces the eye and is its nearest point; its flanks turn away, each to its own side.
    const mid = at(s, 60, 49);
    expect(s.owner[mid]).toBe(thing.id);
    expect(face(s, mid)[2]).toBeLessThan(-.97);
    expect(s.dist[mid]).toBeGreaterThan(6.95); expect(s.dist[mid]).toBeLessThan(7.1);
    expect(face(s, at(s, 51, 49))[0]).toBeLessThan(-.4);
    expect(face(s, at(s, 69, 49))[0]).toBeGreaterThan(.4);
    expect(s.dist[at(s, 51, 49)]).toBeGreaterThan(s.dist[mid]);
    // A box turned shows two faces, each one flat: the same normal all across it, a different one beside it.
    const t = plate(), b = standSolid(t, box(), { at: [0, 8], turn: 35 }), left = face(t, at(t, 52, 38)), right = face(t, at(t, 70, 38));
    expect(t.owner[at(t, 52, 38)]).toBe(b.id);
    expect(face(t, at(t, 54, 42)).map((v, c) => Math.abs(v - left[c])).every(d => d < 1e-3)).toBe(true);
    expect(left[0]).toBeLessThan(-.3); expect(right[0]).toBeGreaterThan(.3);
    // The same recipe traces to the same plate.
    const again = plate(); standSolid(again, box(), { at: [0, 8], turn: 35 });
    expect(Buffer.from(again.normal.buffer).equals(Buffer.from(t.normal.buffer))).toBe(true);
  });

  it('lets the nearer thing cover the farther, in whatever order they stand, and keeps named parts', () => {
    const order = names => {
      const s = plate(), things = {};
      for (const n of names) things[n] = n === 'near' ? standSolid(s, ball(.6), { at: [0, 5], name: n }) : standSolid(s, box([3, 1, 3]), { at: [0, 9], name: n });
      return [s, things];
    };
    const [a, ta] = order(['near', 'far']), [b, tb] = order(['far', 'near']);
    for (const [x, y] of [[60, 50], [60, 30], [40, 30]]) expect(a.owner[at(a, x, y)] === ta.near.id).toBe(b.owner[at(b, x, y)] === tb.near.id);
    expect(a.owner[at(a, 60, 50)]).toBe(ta.near.id);
    expect(a.owner[at(a, 40, 30)]).toBe(ta.far.id);
    // A cut is a part with a name and may have its own matter.
    const s = plate();
    standSolid(s, [...box([3, 1, 3]), { id: 'door', op: 'subtract', shape: { kind: 'box', center: [0, .5, 1], size: [1, .6, 2] } }], { at: [0, 8], albedo: '#c0a080', matters: { door: '#201810' } });
    const door = at(s, 60, 34), wall = at(s, 45, 34);
    expect(s.parts[s.part[door] - 1].name).toBe('door');
    expect(s.parts[s.part[wall] - 1].name).toBe('block');
    expect(s.albedo[3 * door]).toBeLessThan(s.albedo[3 * wall] / 4);
  });

  it('casts as a solid and shuts a nook', () => {
    // A ball hung over the ground with the sun behind the eye: its shadow lies on the ground beyond it.
    const s = plate(), sun = { az: 180, el: 50 };
    standSolid(s, ball(1, 3), { at: [0, 8], name: 'ball' });
    const lit = resolveLight(s, sun, { bloom: 0 });
    const far = 1.6 * 120 / (8 + 3 / Math.tan(50 * Math.PI / 180)), under = Math.round(40 + far) * 120 + 60, open = Math.round(40 + far) * 120 + 20;
    expect(lit.seen.owner[under]).toBe(GROUND);
    expect(lit.seen.lit[under]).toBe(0); expect(lit.seen.lit[open]).toBe(1);
    expect(lit.value[under]).toBeLessThan(lit.value[open] * .8);
    // Told not to cast, it does not.
    const t = plate(); standSolid(t, ball(1, 3), { at: [0, 8], shadow: false });
    expect(resolveLight(t, sun, { bloom: 0 }).seen.lit[under]).toBe(1);
    // Beside a wall's foot less of the sky is seen than in the open.
    const u = plate(); standSolid(u, box([4, 1, 3]), { at: [0, 8] });
    expect(u.nook(0, 0, 7.4, 0, 1, 0)).toBeLessThan(.9);
    expect(u.nook(0, 0, 3, 0, 1, 0)).toBe(1);
  });

  it('adds nothing where it is not, and refuses what it cannot stand', () => {
    const bare = plate(), same = plate();
    // A solid out of the picture that casts nothing leaves every byte of the lit picture alone.
    standSolid(same, ball(.5), { at: [400, 60], shadow: false });
    const light = { az: -120, el: 30 };
    expect(Buffer.from(resolveLight(same, light).rgb.buffer).equals(Buffer.from(resolveLight(bare, light).rgb.buffer))).toBe(true);
    expect(bare.shade).toBeUndefined();
    expect(() => standSolid(plate(), ball(1), { at: [0, .5] })).toThrow(/in front of the eye/);
    expect(() => standSolid(plate(), ball(1), { at: [0, 8], care: 0 })).toThrow(/solid takes/);
    expect(() => standSolid(plate(), [{ id: 'x', op: 'add', shape: { kind: 'sphere', center: [0, 0, 0] } }], { at: [0, 8] })).toThrow();
  });
});

// THE LAND IS COVER (core.js landT, sightBlocked; combat-ranged.js): a rise between a gun and its mark stops its rounds
// and its shots, and cuts a mind's sight, in every world that has a ground, a round that flies over and under the flat
// plane z = 0 (`noGround`) as well; a line over the rise, or one grazing the ground at its own ends, is let be.
import { describe, expect, it } from 'vitest';
import { composeLive } from './compose.js';
import { frameEntity } from '../../assault-frame/pilot.js';

const E = composeLive();
const DT = 1 / 60;
// (a ridge 20 m high across the line at x = 100, 30 m thick; flat at 0 elsewhere)
const ridge = ([x]) => (Math.abs(x - 100) < 15 ? 20 : 0);
const flat = () => 0;

describe('the land is cover', () => {
  it('landT finds where a line goes under the ridge; a line over it, or none ground, is let be', () => {
    const st = E.createWorld({ entities: [] });
    E.stepWorld(st, {}, DT, { ground: ridge });
    const t = E.landT([0, 0, 8], [200, 0, 8]);
    expect(t).toBeGreaterThan(0.42); expect(t).toBeLessThan(0.44);
    expect(E.landT([0, 0, 30], [200, 0, 30])).toBeNull();
    // (sight across it cut; over it, clear; its own ends' ground let be)
    expect(E.sightBlocked([0, 0, 8], [200, 0, 8], null)).toBe(true);
    expect(E.sightBlocked([0, 0, 30], [200, 0, 30], null)).toBe(false);
    E.stepWorld(st, {}, DT, { ground: flat });
    expect(E.sightBlocked([0, 0, 7], [200, 0, 0.2], null)).toBe(false);
    E.stepWorld(st, {}, DT, {});
    expect(E.landT([0, 0, 8], [200, 0, 8])).toBeNull();
  });

  it('a storey over the line is not land: under a deck with a floor beneath, the line is in air; a hill on one layer is not', () => {
    // (a page's ground: the highest surface at or below the point. A floor at 0 everywhere, a deck at 3 m over 40 < x < 60:
    // the line at 2 m passes under it. A solid rise on one layer, nothing under its top: the line at 2 m goes into it.)
    const deck = ([x, , z]) => (Math.abs(x - 50) < 10 && z >= 3 ? 3 : 0);
    const hill = ([x]) => (Math.abs(x - 50) < 10 ? 3 : 0);
    const mesh = ([x, , z]) => { const g = Math.abs(x - 50) < 10 ? 3 : 0; return g <= z + 0.05 ? g : null; };
    const st = E.createWorld({ entities: [] });
    E.stepWorld(st, {}, DT, { ground: deck });
    expect(E.landT([0, 0, 2], [100, 0, 2.6])).toBeNull();
    expect(E.sightBlocked([0, 0, 2], [100, 0, 2.6], null)).toBe(false);
    E.stepWorld(st, {}, DT, { ground: hill });
    expect(E.landT([0, 0, 2], [100, 0, 2.6])).toBeGreaterThan(0.39);
    E.stepWorld(st, {}, DT, { ground: mesh });
    expect(E.landT([0, 0, 2], [100, 0, 2.6])).toBeGreaterThan(0.39);
  });

  it('a line up or down through a floor is cut: a gun below a deck does not reach a body on it but at its edge', () => {
    // (a floor at 0, a deck at 3 m over 40 < x < 60; a chest 1.5 m over each)
    const deck = ([x, , z]) => (Math.abs(x - 50) < 10 && z >= 3 ? 3 : 0);
    const st = E.createWorld({ entities: [] });
    E.stepWorld(st, {}, DT, { ground: deck });
    expect(E.landT([30, 0, 1.5], [55, 0, 4.5])).not.toBeNull();
    expect(E.landT([55, 0, 4.5], [30, 0, 1.5])).not.toBeNull();
    expect(E.sightBlocked([30, 0, 1.5], [55, 0, 4.5], null)).toBe(true);
    // (stood at its edge, seen past it: the line rises through the plane beyond the deck)
    expect(E.sightBlocked([0, 0, 1.5], [41, 0, 4.5], null)).toBe(false);
    // (and on the deck, both: nothing between)
    expect(E.sightBlocked([42, 0, 4.5], [58, 0, 4.5], null)).toBe(false);
  });

  it("a frame's rounds stop on a ridge between it and its mark; with no ridge they reach it", () => {
    const fight = (ground) => {
      const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], heading: 0, pilot: true }), frameEntity('citadel', { id: 'f', at: [200, 0, 0], team: 'foes', mind: {} })], pilot: 'p', ai: 'off' });
      const F = st.byId.f, hp0 = F.body.hp;
      for (let i = 0; i < 60 * 5; i++) E.stepWorld(st, { fire: 1 }, DT, { ground });
      return hp0 - F.body.hp;
    };
    expect(fight(flat)).toBeGreaterThan(0);
    expect(fight(ridge)).toBe(0);
  });

  it("a mind's sight is cut by the ridge: a walker behind it holds its fire; in the open it shoots", () => {
    const shots = (ground) => {
      const walker = { id: 'w', team: 'foes', rule: { type: 'ai', space: true, speed: 0, turn: 3, standoff: 0, fireArc: 14, burst: 1, pause: 0.2, sightRange: 400, eye: 3 }, weapon: { fireClass: 'lob', auto: true, rof: 5, damage: 10, range: 400, projectileSpeed: 300, projectileGravity: 0, projRadius: 0.8, fuse: 2, eye: 3, noGround: true, passTeam: true },
        body: { type: 'box', size: [4, 4, 6], hittable: true, hp: 1000, hpMax: 1000, poise: 99, radius: 3 }, transform: { pos: [200, 0, 0], heading: Math.PI, pitch: 0 } };
      const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), walker], pilot: 'p' });
      let n = 0;
      for (let i = 0; i < 60 * 4; i++) { E.stepWorld(st, {}, DT, { ground }); if (st.byId.w.aiFire) n++; }
      return n;
    };
    expect(shots(flat)).toBeGreaterThan(0);
    expect(shots(ridge)).toBe(0);
  });
});

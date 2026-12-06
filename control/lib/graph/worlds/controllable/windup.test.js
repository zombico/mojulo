import { describe, expect, it } from 'vitest';
import { composeLive } from './compose.js';
import { tellOf, TELL } from './tell.js';

// A GUN THAT WINDS UP (combat-ranged.js `windup`): every shot is meant for `windup` s before it leaves, and its tell
// (tell.js) rises the while, so the shot is seen coming and dodged; a volley winds up once, then fires through; a gun
// with none fires as it did. One round each way: the concept, not the catalog.

const E = composeLive();
const hooks = { ground: () => 0 };
const world = (weapon) => E.createWorld({
  entities: [
    { id: 'p', pilotable: true, rule: { type: 'walk', speed: 0, eye: 0, collideRadius: 0.3, collideHeight: 1.7 }, weapon: { fireClass: 'lob', lobAngle: 0, projectileSpeed: 7, projectileGravity: 0, fuse: 3, damage: 1, cooldown: 1, ...weapon }, body: { type: 'mesh', hittable: true }, transform: { pos: [0, 0, 0], heading: 0, pitch: 0 } },
  ],
});
// hold the trigger: → the time of each shot (its lastShot stamped), over `secs`
const shots = (w, secs, dt = 1 / 60) => {
  const at = [], tells = [];
  for (let k = 0; k * dt < secs; k++) {
    E.stepWorld(w, { fire: 1 }, dt, hooks);
    const P = w.byId.p;
    if (P.lastShot && P.lastShot.t !== at[at.length - 1]) at.push(P.lastShot.t);
    tells.push(tellOf(P, w.time));
  }
  return { at, tells };
};

describe('a gun that winds up', () => {
  it('no round before its wind-up, then one; without one, at once', () => {
    const wound = shots(world({ windup: 0.5 }), 0.8).at, bare = shots(world({}), 0.8).at;
    expect(bare.length).toBeGreaterThan(0);
    expect(bare[0]).toBeLessThan(0.1);
    expect(wound.length).toBeGreaterThan(0);
    expect(wound[0]).toBeGreaterThanOrEqual(0.5 - 1e-6);
  });
  it('its tell rises with the wind-up, from the ember toward full', () => {
    const { tells } = shots(world({ windup: 0.5 }), 0.45);
    expect(tells[2]).toBeGreaterThan(TELL.rest - 1e-9);
    expect(tells[tells.length - 1]).toBeGreaterThan(tells[5]);
  });
  it('a volley winds up once, its rounds then apart at its rate', () => {
    const { at } = shots(world({ windup: 0.4, burst: 3, burstRof: 5, cooldown: 3 }), 1.2);
    expect(at.length).toBe(3);
    expect(at[0]).toBeGreaterThanOrEqual(0.4 - 1e-6);
    expect(at[1] - at[0]).toBeCloseTo(0.2, 1);
  });
});

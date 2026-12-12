import { describe, it, expect } from 'vitest';
import { BREEDS } from './breeds.js';
import { resolveMount } from './build.js';
import { gaitCycle, strideOf } from './gait.js';
import { gaitGates } from './gates.js';
import { mountRiderSync, readMounts, lowerMounts } from '../worlds/mount-units.js';

describe('riding horse breeds', () => {
  for (const breed of Object.keys(BREEDS)) it(breed + ' keeps the saddle on the back and passes the four gait checks', () => {
    const B = resolveMount('horse', { breed });
    expect(B.sockets.saddle[1] - B.trunk.back[1]).toBeCloseTo(.04);
    expect(B.stand.fore.clamped || B.stand.hind.clamped).toBe(false);
    for (const gait of ['walk', 'trot', 'canter', 'gallop']) {
      const { checks } = gaitGates(B, gaitCycle(B, gait));
      expect(checks.filter((c) => !c.pass), gait).toEqual([]);
    }
  }, 30000);

  it('preserves explicit race speeds while varying natural stride', () => {
    const race = resolveMount('horse', { breed: 'thoroughbred' }), pony = resolveMount('horse', { breed: 'pony' });
    expect(strideOf(race, 'gallop', 12).speed).toBe(12);
    expect(strideOf(pony, 'gallop', 12).L).toBeLessThan(strideOf(race, 'gallop', 12).L);
    expect(() => readMounts([{ breed: 'unknown' }])).toThrow(/breed/);
  });

  it('shares a build across coats and keeps separate riders and rules across breeds of the same coat', async () => {
    const mounts = readMounts([{ breed: 'pony' }, { breed: 'pony', coat: 'bay' }, { breed: 'thoroughbred' }]);
    const calls = [];
    const sol = mountRiderSync(mounts, { dz: 1.23 }, (_, { breed, coats }) => {
      calls.push(breed);
      return { clips: { ride_walk: () => breed }, rule: { breed }, mount: { reach: 2 },
        figures: Object.fromEntries(coats.map((coat) => [coat, { coat, breed }])) };
    });
    const world = await lowerMounts({}, mounts, sol);
    expect(calls).toEqual(['pony', 'thoroughbred']);
    expect(world.entities.map((e) => e.body.figure)).toEqual(['mount:pony:palomino', 'mount:pony:bay', 'mount:thoroughbred:bay']);
    for (const e of world.entities) {
      expect(sol.clips[e.mount.riderPrefix + 'ride_walk']()).toBe(e.rule.breed);
      expect(world.figures[e.body.figure].breed).toBe(e.rule.breed);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { collectShadowDecals } from '../figures/face-mesh.js';
import { geoThresholdLight } from './threshold-light.js';

const bay = { at: [0, 0, 5], door: [1.7, 0, 5], width: 5, N: [0, -1, 0], tier: 'near', state: 'open', awning: true };
const walk = { group: 'geocity:walk', normal: [0, -0.05, 0.999],
  corners: [[-6, -4, 4.8], [6, -4, 4.8], [6, 4, 5.2], [-6, 4, 5.2]] };

describe('one GeoCity threshold at dusk', () => {
  it('uses the existing soft pool pass and follows the actual sloped pavement', () => {
    const lamp = { ...walk, group: 'geocity:pool', decal: 'shadow', shadowAlpha: 0.42, shadowColor: [255, 208, 138] };
    const faces = [walk, lamp];
    const light = geoThresholdLight(bay, faces);
    expect(light).toHaveLength(4);
    expect(light).toEqual(geoThresholdLight(bay, faces));
    expect(faces).toHaveLength(2);
    const decals = collectShadowDecals([...faces, ...light]);
    expect(decals[0]).toEqual(collectShadowDecals([lamp])[0]);
    expect(decals.slice(1).every(d => d.profile === 'pool')).toBe(true);
    expect(decals.at(-1).color[0]).toBeGreaterThan(decals.at(-1).color[2]);
    for (const { corners } of light) for (const [, y, z] of corners) {
      expect(y).toBeLessThan(0);
      expect(y).toBeGreaterThan(-2);
      expect(z).toBeCloseTo(5 + y * 0.05, 5);
    }
  });

  it('keeps ground contact at noon but adds no amber light', () => {
    const contact = geoThresholdLight(bay, [walk], { warm: false });
    expect(contact).toHaveLength(2);
    expect(contact.every(f => f.shadowColor[0] < 10)).toBe(true);
  });

  it('rotates the spill with the entrance and grounds it on a terrace, omitting absent awnings', () => {
    const pad = { ...walk, group: 'geocity:paving', corners: walk.corners.map(([x, y]) => [x, y, 5.31]) };
    const east = { ...bay, N: [1, 0, 0], door: [0, 1.7, 5], awning: false };
    const pools = geoThresholdLight(east, [walk, pad]);
    expect(pools).toHaveLength(3);
    expect(pools.flatMap(f => f.corners).every(([x,,z]) => x > 0 && z === 5.31)).toBe(true);
    expect(pools.at(-1).corners.reduce((s, p) => s + p[1], 0) / 4).toBeCloseTo(1.7);
  });

  it('never spills onto a road, past a retaining edge or onto a closed or distant shop', () => {
    const step = { ...walk, group: 'geocity:paving', corners: [[-5,-4,6],[5,-4,6],[5,-0.1,6],[-5,-0.1,6]] };
    expect(geoThresholdLight(bay, [walk, step])).toEqual([]);
    expect(geoThresholdLight(bay, [{ ...walk, group: 'geocity:road' }])).toEqual([]);
    for (const skip of [undefined, { ...bay, tier: 'middle' }, { ...bay, state: 'closed' }]) {
      expect(geoThresholdLight(skip, [walk])).toEqual([]);
    }
  });
});

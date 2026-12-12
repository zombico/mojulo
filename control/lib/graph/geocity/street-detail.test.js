import { describe, expect, it } from 'vitest';
import { assembleGeocityScene } from './scene.js';
import { labelGeoSigns, selectGeoPolish, splitGeoRepeat } from './street-detail.js';
import { readGeocity } from './metro.js';

const base = { metro: { from: 'lakeshore', rings: { core: 350, frame: 700 } }, extent: [1800, 1500],
  water: { sides: ['s'], depth: 200 }, core: [0.5, 0.2], evoke: 'neighbourhood', at: 'core', junctions: 'road' };
const M = { kind: 'geocube', cube: 'valley-morning', show: 'geocity', seed: 2, hour: 'noon', flow: false, geocity: base };
const streetDetail = { at: [390, 198], radius: 180, limit: 10, polish: true };
const streetSigns = { at: [368, 286], radius: 90, limit: 4 };
describe('GeoCity close street layers', () => {
  it('validates the shared recipe fields and does not put them into the metro design dials', () => {
    expect(readGeocity({ streetDetail: false, streetSigns: false })).toEqual(readGeocity({}));
    const t = readGeocity({ streetDetail, streetSigns });
    expect(t.streetSigns.mode).toBe('generated');
    expect(t.streetDetail).toEqual(streetDetail);
    expect(t.metro.streetDetail).toBeUndefined();
    expect(() => readGeocity({ streetSigns: { ...streetSigns, mode: 'auto' } })).toThrow(/streetSigns/);
  });
  it('preserves settled poses, culling and transforms when splitting the near repeat', () => {
    const transforms = Array.from({ length: 40 }, (_, i) => ({ pos: [i, 0, i / 4], tint: [0.1, 0.2, 0.3] }));
    const selected = selectGeoPolish(new Map([['lamp:e', transforms]]), { at: [2, 0], radius: 80, polish: true });
    const repeat = { group: 'geocity:lamp', near: 320, cone: 'kit', transforms, template: [] };
    const [rest, polish] = splitGeoRepeat(repeat, selected, [{}]);
    expect(polish.transforms).toHaveLength(32);
    expect(polish.near).toBe(repeat.near);
    expect(polish.cone).toBe(repeat.cone);
    expect(new Set([...rest.transforms, ...polish.transforms])).toEqual(new Set(transforms));
    expect(polish.transforms[0]).toBe(transforms[0]);
  });
  it('labels eligible existing corners and keeps the road name stable across sign focus', () => {
    const a = { pos: [11, 21, 4] }, b = { pos: [11, 31, 5] }, removed = { pos: [9, 9, 9] };
    const lines = [{ axis: 'ns', at: 10 }, { axis: 'ew', at: 20 }, { axis: 'ew', at: 30 }];
    const roads = new Map([[a, [10, 20]], [b, [10, 30]], [removed, [10, 20]]]);
    const cfg = { mode: 'numeric', at: [11, 21], radius: 50, limit: 2 };
    const full = labelGeoSigns([a, b], roads, lines, cfg, 2, 320, { cone: 'kit' });
    expect(full.signs).toEqual([{ at: a.pos, xRoad: '1 ST', yRoad: '1 AVE' }, { at: b.pos, xRoad: '2 ST', yRoad: '1 AVE' }]);
    const tight = labelGeoSigns([a, b], roads, lines, { ...cfg, at: [11, 31], radius: 1 }, 2, 320, {});
    expect(tight.plain).toEqual([a]);
    expect(tight.signs).toEqual(full.signs.slice(1));
    expect(full.named.every(r => r.near === 320 && r.cone === 'kit')).toBe(true);
  });
  it('ports to a real graded neighborhood without rebuilding roads or changing the route', () => {
    const before = assembleGeocityScene(M), after = assembleGeocityScene({ ...M, geocity: { ...base, streetDetail, streetSigns } });
    expect(after.faces).toEqual(before.faces);
    expect(after.colliders).toEqual(before.colliders);
    expect(after.route).toEqual(before.route);
    expect(after.walk).toEqual(before.walk);
    expect(after.cameras).toEqual(before.cameras);
    expect(after.geocity.counts).toEqual(before.geocity.counts);
    const focus = after.geocity.streetDetail;
    expect(focus.fixtureStamps).toBeGreaterThan(0);
    expect(focus.fixtureStamps).toBeLessThanOrEqual(32);
    expect(focus.frontageStamps).toBeGreaterThan(0);
    expect(focus.frontageStamps).toBeLessThanOrEqual(streetDetail.limit);
    expect(focus.signs).toHaveLength(1);
    const origin = before.repeats.find(r => r.group === 'geocity:sign').transforms;
    for (const r of after.repeats.filter(r => r.group === 'geocity:sign:named')) {
      expect(origin).toContainEqual(r.transforms[0]);
      expect(r.template.some(f => f.fill === '#f2ecda' && f.corners.length === 3)).toBe(true);
    }
    expect(after.repeats.filter(r => r.group.endsWith(':polished')).every(r => r.template.some(f => f.cornerNormals))).toBe(true);
    expect(after.repeats.reduce((sum,r)=>sum+r.transforms.length,0)).toBe(before.repeats.reduce((sum,r)=>sum+r.transforms.length,0));
  }, 60000);
});

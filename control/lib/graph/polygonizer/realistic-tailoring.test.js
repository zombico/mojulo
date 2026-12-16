import { expect, it } from 'vitest';
import { fitRealisticLayers } from './realistic-tailoring.js';

const rig = { joints: { hipR: { at: [.1, 0, 1] } }, bones: ['pelvis', 'thighL', 'thighR'].map(id => ({ id })) };

it('seats a missing collar cap on the rim and preserves explicit cap weights', () => {
  const p = {
    garment: true, caps: { back: [0,0,1], tip: [0,0,2] },
    slots: ['a', 'b'], stations: [{ id: 'rim' }],
    bind: { bone: 'pelvis', blend: { 'rim.a': { torso: 1 }, 'rim.b': { neck: 1 }, tip: { neck: 1 } } },
  };
  const { topCollarFall_neck: fitted } = fitRealisticLayers({ topCollarFall_neck: p }, rig);
  expect(fitted.bind.blend.back).toEqual({ torso: .5, neck: .5 });
  expect(fitted.bind.blend.tip).toEqual({ neck: 1 });
  expect(p.bind.blend.back).toBeUndefined();
});

it('keeps the skirt waist fixed, shares the front hem and skips split fronts', () => {
  const row = (id,z) => ({ id, points: { mid: [0,.15,z], right: [.14,.15,z] } });
  const p = { closure: 'closed', stations: [row('stSkirt20',1.15), row('stSkirt0',.6)], slots: ['mid','right'], bind: { blend: {} } };
  const { skirt_pelvis: fitted } = fitRealisticLayers({ skirt_pelvis: p }, rig);
  expect(fitted.stations).toBe(p.stations);
  expect(fitted.bind.blend['stSkirt20.mid'].pelvis).toBe(1);
  expect(fitted.bind.blend['stSkirt0.mid']).toEqual({ pelvis: 0, thighR: .5, thighL: .5 });
  expect(fitted.bind.blend['stSkirt0.right'].thighR).toBe(1);
  const split = { ...p, fronts: ['a','b'] };
  expect(fitRealisticLayers({ skirt_pelvis: split }, rig).skirt_pelvis).toBe(split);
});

it('fits a covered shirt between jacket rows without moving the exposed hem', () => {
  const row = (id,z) => ({ id, points: { a: [.11,0,z], b: [-.11,0,z] } });
  const shirt = { garment: true, group: 'Top', slots: ['a','b'], stations: [row('hem',.8), row('chest',1.2)], bind: { bone: 'pelvis', blend: {} } };
  const jacket = { ...shirt, closure: 'closed', painted: ['Top'], stations: [row('low',1),row('high',1.4)], bind: { bone: 'torso' } };
  const fit = outer_torso => fitRealisticLayers({ top_body: shirt, outer_torso }, rig).top_body;
  expect(fit({ ...jacket, painted: [] })).toBe(shirt);
  const p = fit(jacket);
  expect(p.stations[0].points).toEqual(shirt.stations[0].points);
  expect(p.stations[1].points.a[0]).toBeLessThan(.11);
  expect(p.stations[1].points.a[2]).toBe(1.2);
  expect(p.bind.blend['chest.a'].torso).toBe(1);
});

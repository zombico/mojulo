import { layeredShadingNormals } from './station-loft-shade.js';
import { fitLumbarLayers } from './garment-transitions.js';
import { expect, it } from 'vitest';
import { lumbarTransition, waistNormals } from './body-lumbar.js';

const origin = [0, 0, 0], navel = [0, 0, .25];
function bone(head, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return { head, restHead: head, m: [[1, 0, 0], [0, c, s], [0, -s, c]] };
}
const parts = ['pelvis', 'top_torso', 'beltBuckleTop_skirt', 'bottomSeat_pelvis', 'skirt_skirt', 'foreArmR', 'topSleeve_upperArmR'];
const mesh = {
  joints: { pelvisHub: origin, navel }, indices: { pelvis: 0, torso: 1 },
  vertices: [...parts.map(() => [0, .08, .15]), [0, .08, .02], [0, .08, .42], [.01, .08, .15], [0, .08, .16]],
  pointIds: [...parts, 'skirt_skirt', 'torso', 'pelvis', 'pelvis'].map(p => p + '/v'),
  faces: [[0, 10, 9]]
};
const frame = { bones: [bone(origin, 0), bone(navel, .5)], vertices: mesh.vertices };
it('carries the petal band, clasp and ribbon root with the waist', () => {
  const ids = ['petalWaist', 'petalClasp', 'adorn.waistRibbonL.sig0', 'adorn.detachedSleeveL.sig0'];
  const sample = { ...mesh, pointIds: ids.map(id => id + '/st0.front') };
  const vertices = frame.vertices.slice(0, ids.length);
  const v = lumbarTransition(sample, { ...frame, vertices });
  expect(v[0]).not.toEqual(vertices[0]);
  expect(v[1]).toEqual(v[0]);
  expect(v[2]).toEqual(v[0]);
  expect(v[3]).toBe(vertices[3]);
});
it('moves fitted layers and hardware together and leaves limbs and endpoints alone', () => {
  const v = lumbarTransition(mesh, frame);
  expect(v[0]).not.toEqual(frame.vertices[0]);
  for (let i = 1; i <= 4; i++) expect(v[i]).toEqual(v[0]);
  for (let i = 5; i <= 8; i++) expect(v[i]).toBe(frame.vertices[i]);
  const normals = waistNormals(mesh, frame, v);
  expect(normals.get(0)[3]).toBeGreaterThan(.95);
  expect(normals.has(1)).toBe(false);
  expect(waistNormals(mesh, frame, v)).toEqual(normals);
});
it('preserves a rigid hinge and fades in continuously', () => {
  const run = a => lumbarTransition(mesh, { ...frame, bones: [bone(origin, .2), bone(navel, .2 + a)] });
  expect(run(0)).toBe(frame.vertices);
  expect(Math.abs(run(.00001)[0][1] - .08)).toBeLessThan(1e-8);
});

it('matches the realistic belt carrier too', () => {
  const pointIds = mesh.pointIds.map(x => x.replace('_skirt/', '_bottom/'));
  const v = lumbarTransition({ ...mesh, pointIds }, frame);
  expect(v[2]).toEqual(v[0]);
});

it('fits the tucked edge and keeps lining clearance without changing the hem', () => {
  const piece = rows => ({ stations: rows.map(([y, z]) => ({ points: { front: [0, y, z], right: [y, 0, z], left: [-y, 0, z], back: [0, -y, z] } })) });
  const top = piece([[.13, 1], [.15, 1.1]]);
  const skirt = piece([[.1, 1], [.12, .9], [.15, .7], [.146, .704], [.116, .9]]);
  fitLumbarLayers({ top_torso: top, belt_pelvis: piece([[.1, .98], [.11, 1.01]]), skirt_skirt: skirt });
  expect(top.stations.map(r => r.points.front[1])).toEqual([.11, .15]);
  expect(skirt.stations.map(r => r.points.front[1])).toEqual([.1, .12, .15, .146, .112]);
});

it('uses the seam target only at assigned shading corners', () => {
  const surface = { ...mesh, groups: ['Skin'] };
  const before = layeredShadingNormals(surface, {}, { proxy: false });
  const after = layeredShadingNormals({ ...surface, lumbarNormals: new Map([[0, [1, 0, 0, 1]]]) }, {}, { proxy: false });
  expect(after[0][0]).toEqual([1, 0, 0]);
  expect(after[0].slice(1)).toEqual(before[0].slice(1));
});

it('keeps the high skirt with the pelvis and releases both walls toward the original hem weights', () => {
  const blend = {};
  const stations = [.8,.7,.6,.5,.4,.3,.2,.204,.4,.5,.6].map((z,i) => {
    blend['s' + i + '.front'] = { pelvis: .1, thighR: .6, thighL: .3 };
    return { id: 's' + i, points: { front: [0,.15,z] } };
  });
  const skirt = { stations, bind: { bone: 'pelvis', blend } };
  fitLumbarLayers({ skirt_skirt: skirt });
  expect(blend['s3.front']).toEqual({ pelvis: 1 });
  expect(blend['s10.front']).toEqual(blend['s3.front']);
  expect(blend['s4.front'].pelvis).toBeGreaterThan(.1);
  expect(blend['s4.front']).toEqual(blend['s9.front']);
  expect(blend['s6.front']).toEqual({ pelvis: .1, thighR: .6, thighL: .3 });
  for (const row of Object.values(blend)) expect(Object.values(row).reduce((a,b) => a+b,0)).toBeCloseTo(1);
});

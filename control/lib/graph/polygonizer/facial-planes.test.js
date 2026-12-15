import { expect, it } from 'vitest';
import { fitFacialPlanes, orbitalSpacing } from './facial-planes.js';
import { corePoints, RELATIONS, RELATION_POLES, relationalHead } from './head-relational.js';
import { GLOBE } from './head-relational-eye.js';

for (const sex of ['female','male']) {
  it(`keeps the ${sex} eye open in profile and covered during a blink`, () => {
    const make = open => relationalHead({ sex, seat: 2, ears: false, globes: false, eyes: { open },
      relations: { ...orbitalSpacing(sex), orbitalWrap: 1, lidRoll: 1, lidDetail: 1, restLids: 1, eyeContact: 3, supportedFold: 1 } });
    const head = make(1), blink = make(0), V = head.relational.V;
    for (const [i,g] of head.globes.entries()) {
      const c = g.centre, y = c.y + GLOBE.back * V;
      expect(c).toEqual(blink.globes[i].centre);
      expect(head.field({ ...c, y })).toBeGreaterThan(0);
      expect(blink.field({ ...c, y })).toBeLessThan(0);
      for (let j = 1; j <= 36; j++) {
        const x = c.x + Math.sign(c.x) * j * 0.005 * V;
        expect(head.field({ ...c, x, y: y - 0.005 * V })).toBeGreaterThan(0);
      }
    }
  });

  it(`fits the ${sex} brow, bridge and temples without moving the nose tip or eye`, () => {
    const points = { temple:[.069,.077,.111], cheek:[.064,.08,.08],
      wall:[.022,.103,.097], opposite:[-.022,.103,.097], lid:[.034,.095,.1],
      root:[0,.1,.094], arch:[.022,.106,.108], anchor:[.009,.098,.097], tip:[0,.117,.062] };
    const mesh = { points, normals: Object.fromEntries(Object.keys(points).map(k => [k,[0,1,0]])) };
    const globe = { points: { top:[.035,.094,.111], bottom:[.035,.094,.089] } };
    const before = structuredClone({mesh,globe});
    const out = fitFacialPlanes(mesh,{k:1.7,men:0,sex},globe);
    expect({mesh,globe}).toEqual(before);
    expect(out.points.temple[0]).toBeCloseTo(.064,5);
    expect(out.points.wall[1]).toBeLessThan(.1);
    expect(out.points.opposite[1]).toBe(out.points.wall[1]);
    expect(out.points.arch[1]).toBeLessThan(points.arch[1]);
    expect(out.points.root[1]).toBeGreaterThan(points.root[1]);
    expect(out.points.lid).toEqual(points.lid);
    expect(out.points.tip).toEqual(points.tip);
    for (const n of Object.values(out.normals)) expect(Math.hypot(...n)).toBeCloseTo(1,6);
  });
}

for (const sex of ['female', 'male']) {
  it(`changes the ${sex} fissure width independently of pupil spacing`, () => {
    const r = { ...RELATIONS, ...RELATION_POLES[sex], globeShift: 0.035, intercanthal: 1.25 };
    const old = corePoints(r);
    expect(Math.abs(old.eyeR.x / old.zyR.x)).toBeCloseTo(r.fifths * (1 + r.intercanthal - 2 * r.globeShift), 10);
    const orbit = { ...r, ...orbitalSpacing(sex) };
    const a = corePoints(orbit), b = corePoints({ ...orbit, fifths: r.fifths + 0.02 });
    for (const side of ['L', 'R']) {
      expect(a['eye' + side].x).toBeCloseTo(b['eye' + side].x, 10);
      expect(Math.abs(a['en' + side].x)).toBeGreaterThan(Math.abs(b['en' + side].x));
      expect(Math.abs(a['ex' + side].x)).toBeLessThan(Math.abs(b['ex' + side].x));
    }
  });
}

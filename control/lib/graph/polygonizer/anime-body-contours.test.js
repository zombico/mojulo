import { describe, expect, it } from 'vitest';
import { heroRecord, heroPlanOf, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { compileLayered, auditLayered } from './station-loft.js';
import { humanoidPlan } from './humanoid-plan.js';
import { animeChest } from './anime-body-contours.js';
import { segmentShape } from './station-loft-plan.js';

const make = (cast, options = {}) => heroRecord({ cast, head: 'anime', animeStyle: 'modern-anime', hair: 'none', ...options });
function previous(hero) {
  const copy = structuredClone(hero);
  delete copy.animeStyleResolved.bodyContour;
  return copy;
}
const get = (plan, name) => plan.segments.find(s => s.name === name);
const addresses = (plan, name) => {
  const s = get(plan, name);
  return segmentShape(plan.joints[s.from], plan.joints[s.to], s.rA, s.rB, s).map(r => r.id);
};

describe('modern anime adult contours', () => {
  for (const [cast, animeBody] of [['male', 'toji'], ['female', 'maki']]) {
    it('blends the ' + cast + ' shoulder into the arm and preserves earlier contours', () => {
      const hero = make(cast);
      expect(hero.animeStyleResolved.bodyContour).toBe(4);
      const plan = heroPlanOf(hero);
      const arm = get(plan, 'upperArmR');
      const stored = structuredClone(hero);
      stored.animeStyleResolved.bodyContour = 1;
      const prior = expandLayeredManifest({ kind: 'layered', hero: stored }).plan;
      expect(get(prior, 'upperArmR').over[0]).toBeLessThan(0);
      expect(arm.over[0]).toBeGreaterThan(0);
      expect(plan.joints).toEqual(prior.joints);
      const [socket, belly, ...rest] = addresses(plan, 'upperArmR');
      expect(rest).toEqual(addresses(prior, 'upperArmR'));
      const weights = ['st0', socket, belly].map(id => arm.bind.blend[id]);
      for (const w of weights) expect(w.clavicleR + w.upperArmR).toBeCloseTo(1);
      expect(weights[0].clavicleR).toBeGreaterThan(weights[1].clavicleR);
      expect(weights[1].clavicleR).toBeGreaterThan(weights[2].clavicleR);
      for (const side of ['R','L']) {
        const fold = get(plan, 'torso').bind.blend['st2_st3_50.side' + side];
        expect(fold['upperArm' + side]).toBeGreaterThan(0);
        expect(Object.values(fold).reduce((a,b) => a+b)).toBeCloseTo(1);
      }
    });

    it('shapes the ' + cast + ' silhouette without moving joints or attachment addresses', () => {
      const hero = make(cast, { animeBody, tune: { shoulders: 1.04 } });
      const old = heroPlanOf(previous(hero)), plan = heroPlanOf(hero);
      expect(plan.joints).toEqual(old.joints);
      expect(plan.rig).toEqual(old.rig);
      for (const limb of ['upperArmR','foreArmR','shankR']) {
        const prior = addresses(old, limb);
        expect(addresses(plan, limb).filter(id => prior.includes(id))).toEqual(prior);
        expect(get(plan, limb).rMid[0]).toBeGreaterThan(get(old, limb).rMid[0]);
      }
      const torso = get(plan, 'torso').stations;
      expect(torso.at(-1).z).toBeLessThan(get(old, 'torso').stations.at(-1).z);
      expect(torso[0].r).toEqual(get(plan, 'pelvis').stations.find(r => r.id === 'st5').r);
      expect(torso.every((r,i) => !i || r.z > torso[i-1].z)).toBe(true);
      const dressed = expandLayeredManifest({ kind: 'layered', hero: make(cast, { animeBody, detail: 'clothed' }) });
      const mesh = compileLayered(dressed.recipe);
      const failures = Object.entries(auditLayered(mesh)).filter(([,a]) => !a.pass).map(([k]) => k);
      expect(failures).toEqual([]);
    });
  }
  it('keeps the prior torso stamp and matches the new waist rims', () => {
    const hero = make('female');
    const plan = heroPlanOf(hero);
    hero.animeStyleResolved.bodyContour = 2;
    const old = expandLayeredManifest({ kind: 'layered', hero }).plan;
    expect(old.joints).toEqual(plan.joints);
    expect(get(old, 'upperArmR')).toEqual(get(plan, 'upperArmR'));
    expect(get(old, 'bustR').stations).not.toEqual(get(plan, 'bustR').stations);
    const waist = get(plan, 'torso').stations[0];
    expect(waist.r[0]).toBeLessThan(get(old, 'torso').stations[0].r[0]);
    const rim = get(plan, 'pelvis').stations.find(r => r.id === 'st5');
    expect([rim.r, rim.yc, rim.push]).toEqual([waist.r, waist.yc, waist.push]);
  });

  it('respects chest overrides and the build’s size control', () => {
    const custom = { width: .85, bust: { size: .7, field: { proj: .8, reach: { up: 1.6 } } } };
    expect(animeChest(custom)).toMatchObject(custom);
    const parts = [0, .65, 1, 1.2].map(size => get(humanoidPlan({
      preset: 'female', head: 'anime', core: 'structured', laws: 22, bodyContour: 3,
      chest: { bust: { size } },
    }), 'bustR'));
    expect(parts[0]).toBeUndefined();
    const peaks = parts.slice(1).map(part => {
      const rows = part.stations.map(r => r.points.front);
      expect(rows.every((p, i) => p.every(Number.isFinite) && (!i || p[2] > rows[i-1][2]))).toBe(true);
      return Math.max(...rows.map(p => p[1]));
    });
    expect(peaks[0]).toBeLessThan(peaks[1]);
    expect(peaks[1]).toBeLessThan(peaks[2]);
  });

  it('preserves youth and other frames and reads an older stored style as authored', () => {
    for (const hero of [make({ pole: 'female', build: 'chibi' }), make('male', { look: 'kid' }), make('male', { proportions: 'hero' })])
      expect(heroPlanOf(hero).segments).toEqual(heroPlanOf(previous(hero)).segments);
    const stored = previous(make('male'));
    const m = expandLayeredManifest({ kind: 'layered', hero: stored });
    expect(m.hero.animeStyleResolved.bodyContour).toBeUndefined();
    expect(m.plan.segments).toEqual(heroPlanOf(stored).segments);
  });
});

for (const cast of ['male', 'female']) {
  it('rounds the ' + cast + ' seat while preserving the v3 waist and rig', () => {
    const hero = make(cast);
    const current = heroPlanOf(hero);
    hero.animeStyleResolved.bodyContour = 3;
    const prior = heroPlanOf(hero);
    const hip = get(current, 'pelvis').stations, old = get(prior, 'pelvis').stations;
    expect(current.joints).toEqual(prior.joints);
    expect(current.rig).toEqual(prior.rig);
    expect(hip.slice(4)).toEqual(old.slice(4));
    expect(hip[1].push.backR[0]).toBeGreaterThan(old[1].push.backR[0]);
    expect(hip[2].push.backR[1]).toBeLessThan(old[2].push.backR[1]);
    expect(hip[2].push.backR[2]).toBeLessThan(hip[2].push.back[2]);
  });
}

for (const [animeStyle, cast] of [['shonen-high', 'female'], ['z-fighter', 'male']]) {
  it('shares the adult finish and preserves the stored ' + animeStyle + ' skeleton', () => {
    const hero = make(cast, { animeStyle });
    const plan = heroPlanOf(hero);
    const old = expandLayeredManifest({ kind: 'layered', hero: previous(hero) }).plan;
    expect(hero.animeStyleResolved.bodyContour).toBe(4);
    expect(plan.joints).toEqual(old.joints);
    expect(get(plan, 'upperArmR').over[0]).toBeGreaterThan(0);
    expect(get(old, 'upperArmR').over[0]).toBeLessThan(0);
  });
}

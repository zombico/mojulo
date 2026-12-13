import { describe, expect, it } from 'vitest';
import { heroRecord, heroPlanOf, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { compileLayered, auditLayered } from './station-loft.js';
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
    it('shapes the ' + cast + ' silhouette without moving joints or attachment addresses', () => {
      const hero = make(cast, { animeBody, tune: { shoulders: 1.04 } });
      const old = heroPlanOf(previous(hero)), plan = heroPlanOf(hero);
      expect(plan.joints).toEqual(old.joints);
      expect(plan.rig).toEqual(old.rig);
      for (const limb of ['upperArmR','foreArmR','shankR']) {
        expect(addresses(plan, limb)).toEqual(addresses(old, limb));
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
  it('preserves youth and other frames and reads an older stored style as authored', () => {
    for (const hero of [make({ pole: 'female', build: 'chibi' }), make('male', { look: 'kid' }), make('male', { proportions: 'hero' })])
      expect(heroPlanOf(hero).segments).toEqual(heroPlanOf(previous(hero)).segments);
    const stored = previous(make('male'));
    const m = expandLayeredManifest({ kind: 'layered', hero: stored });
    expect(m.hero.animeStyleResolved.bodyContour).toBeUndefined();
    expect(m.plan.segments).toEqual(heroPlanOf(stored).segments);
  });
});

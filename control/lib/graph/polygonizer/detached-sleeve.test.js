import { describe, expect, it } from 'vitest';
import { mugenAt, validateKit } from './station-loft-adorn.js';
import { auditLayered, compileLayered } from './station-loft.js';
import { expandLayeredManifest, heroRecord, validateHeroSpec } from '../../mcp/tools/layered.js';

const hero = (options = {}) => ({
  cast: 'female', head: 'anime', animeStyle: 'modern-anime', look: ['rival'], paint: ['tank', 'leggings'],
  outfit: { type: 'outfit', style: 'casual', language: { head: false, top: { sleeve: 'none' } },
    pieces: [{ kind: 'detachedSleeve', ...options }] },
});

describe('detached sleeve', () => {
  it('holds onto the minimum gap independently of the wall and eases out to the lip', () => {
    const A = { mugen: .004, thick: .003, innerTaper: .5, mugenProfile: [
      { at: 0, gap: .02, hold: 0, wall: .006 }, { at: 1, gap: .02, hold: 1 },
    ] };
    expect(mugenAt(A, 0)).toEqual({ gap: .024, wall: .006 });
    expect(mugenAt(A, 0, 1).gap).toBeCloseTo(.014);
    expect(mugenAt(A, .5).gap).toBeCloseTo(.014);
    expect(mugenAt(A, 1)).toEqual({ gap: .004, wall: .003 });
  });

  it('rejects invalid piece settings and unordered profile stops', () => {
    for (const bad of [{ gap: -.01 }, { hold: 1.5 }, { thick: 0 }, { side: 'both' }])
      expect(validateHeroSpec(hero(bad)).join()).toContain('outfit.pieces[0].' + Object.keys(bad)[0]);
    const stop = at => ({ at, gap: .02, hold: 0 });
    const A = { id: 'test', mode: 'shell', part: 'arm', t: 'wrap', s: [0, 1], edge: 'roll',
      mugen: .004, thick: .003, mugenProfile: [stop(0), stop(.6), stop(.5), stop(1)] };
    expect(validateKit([A], { arm: {} }).join()).toContain('mugenProfile');
  });

  it('builds a closed rolled shell per requested arm and leaves the arm exposed', () => {
    const expand = spec => expandLayeredManifest({ kind: 'layered', hero: heroRecord(spec) });
    expect(validateHeroSpec(hero())).toEqual([]);
    const { recipe, plan } = expand(hero());
    expect(validateKit(plan.adorn, recipe.parts)).toEqual([]);
    const mesh = compileLayered(recipe), report = auditLayered(mesh);
    for (const side of ['R', 'L']) {
      expect(report['adorn.detachedSleeve' + side]).toMatchObject({ pass: true, boundaryEdges: 0 });
      expect(mesh.parts['topSleeve_upperArm' + side]).toBeUndefined();
      expect(mesh.faces.some((f, i) => mesh.provenance[f[0]].part === 'upperArm' + side && mesh.groups[i] === 'Skin')).toBe(true);
    }
    expect(expand(hero({ side: 'L' })).plan.adorn.filter(a => a.mugenProfile).map(a => a.part)).toEqual(['upperArmL']);
  }, 60000);
});

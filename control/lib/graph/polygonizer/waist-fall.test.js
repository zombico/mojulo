import { expect, it } from 'vitest';
import { expandLayeredManifest, heroRecord, validateHeroSpec } from '../../mcp/tools/layered.js';
import { auditLayered, compileLayered } from './station-loft.js';
import { validateKit } from './station-loft-adorn.js';
import { flowRig, flowSimulation } from './hero-flow.js';

const hero = pieces => ({ cast: 'female', head: 'anime', animeStyle: 'modern-anime',
  outfit: { type: 'outfit', style: 'casual', pieces } });

it('rejects invalid fall settings at the hero boundary', () => {
  for (const bad of [{ len: 0 }, { side: 'both' }, { pair: 1 }, { rigidity: 2 }])
    expect(validateHeroSpec(hero([{ kind: 'hipPanel', ...bad }])).join()).toContain('outfit.pieces[0].' + Object.keys(bad)[0]);
});

it('closes each cut and gives it an independent, moving strand', () => {
  const spec = hero([{ kind: 'hipPanel', side: 'L' }, { kind: 'coatTails' }, { kind: 'waistRibbon', side: 'R' }]);
  expect(validateHeroSpec(spec)).toEqual([]);
  const { recipe, plan } = expandLayeredManifest({ kind: 'layered', hero: heroRecord(spec) });
  expect(validateKit(plan.adorn, recipe.parts)).toEqual([]);
  const mesh = compileLayered(recipe), report = auditLayered(mesh);
  const H = flowRig(mesh, recipe, { hair: false });
  for (const id of ['hipPanelL', 'coatTailsL', 'coatTailsR', 'waistRibbonR']) {
    const name = 'adorn.' + id + '.sig0';
    expect(report[name]).toMatchObject({ pass: true, boundaryEdges: 0 });
    expect(H.strings.filter(s => s.part === name)).toHaveLength(1);
    expect(recipe.parts[name].root.every(Number.isFinite)).toBe(true);
    expect(Object.values(recipe.parts[name].groups)).toContain('OutfitTrim');
  }
  const sample = wind => {
    const sim = flowSimulation(H);
    for (let i = 0; i < 15; i++) sim.step({}, 1 / 30, wind);
    return sim.positions().map(row => row.at(-1));
  };
  const rest = sample([0, 0, 0]), gust = sample([0, -5, 0]);
  expect(gust.every(v => v.every(Number.isFinite))).toBe(true);
  expect(gust.some((v, i) => v[1] < rest[i][1] - .01)).toBe(true);
}, 60000);

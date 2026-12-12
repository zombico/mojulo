import { describe, expect, it } from 'vitest';
import { heroRecord, normalizeHero, expandLayeredManifest, validateHeroSpec } from '../../mcp/tools/layered.js';
import { heroRemakeOps } from '../../mcp/tools/hero-mint.js';
import { validateRig } from './station-loft-rig.js';
import { henshinAppearance, henshinPerformance, selectHenshin } from './anime-henshin.js';

const spec = { head: 'anime', cast: 'male', animeStyle: 'modern-anime', hair: 'short', palette: { Hair: '#112233' } };
const henshin = {
  dawn: { palette: { Hair: '#ffaa55', Iris: '#337755' }, hair: 'swept-back', faceMarks: ['cheek-stripes'], sculpt: { eyeStyle: 'ink' } },
  dusk: { expression: 'smile' },
  clear: { faceMarks: [] },
};
const build = hero => expandLayeredManifest({ kind: 'layered', hero }).recipe;
describe('on-model henshin', () => {
  it('resolves each selection from the stored character, including after serialization', () => {
    const base = heroRecord({ ...spec, henshin, faceMarks: ['freckles'] });
    const saved = JSON.stringify(base);
    const dawn = selectHenshin(base, 'dawn');
    const dusk = selectHenshin(JSON.parse(JSON.stringify(dawn)), 'dusk');
    expect(henshinAppearance(dusk)).toMatchObject({ hair: base.hair, palette: base.palette, faceMarks: base.faceMarks });
    expect(henshinAppearance(selectHenshin(dusk, 'clear')).faceMarks).toEqual([]);
    expect(JSON.stringify(base)).toBe(saved);
    expect(JSON.stringify(selectHenshin(dusk))).toBe(saved);
    const original = build(base), changed = build(dawn);
    expect(changed.palette.Hair).toBe('#ffaa55');
    expect(changed.rig.joints).toEqual(original.rig.joints);
    expect(JSON.stringify(build(selectHenshin(dusk))) === JSON.stringify(original)).toBe(true);
  });
  it('inherits the base cut for an arrangement and replaces it for a new family', () => {
    const hero = heroRecord({ ...spec, hair: 'bob', henshin: { ...henshin, tied: { hair: 'high-ponytail' } } });
    const hair = state => henshinAppearance(selectHenshin(hero, state)).hair;
    expect(hair('tied').style).toBe('bob');
    expect(hair('tied')).not.toEqual(hero.hair);
    expect(hair('dawn')).toEqual(heroRecord({ ...spec, hair: 'swept-back' }).hair);
  });
  it('keeps the paint path and selection across patches and remakes', () => {
    const hero = normalizeHero({ ...heroRecord(spec), henshin, henshinState: 'dawn' });
    expect(hero.painterly).toBe(true);
    const remake = heroRemakeOps({ spec }, { hero })[0].value;
    expect(remake).toMatchObject({ henshin, henshinState: 'dawn' });
    expect(normalizeHero({ ...hero, henshinState: 'base' }).henshinState).toBeUndefined();
  });
  it('rejects unknown names, invalid controls and changes to identity', () => {
    for (const change of [{ cast: 'female' }, { body: {} }, { sculpt: { chin: 1 } }, { palette: { Hair: 'red' } },
      { hair: 'unknown-cut' }, { faceMarks: ['unknown'] }])
      expect(validateHeroSpec({ ...spec, henshin: { dawn: change } }).join()).toContain('henshin.dawn');
    expect(() => selectHenshin({ henshin }, 'unknown')).toThrow();
    expect(validateHeroSpec({ ...spec, henshin, henshinState: 'unknown' }).join()).toContain('henshinState');
  });
  it('reveals marks and eyes before hair on a mirrored, retimed take', () => {
    const base = heroRecord({ ...spec, henshin });
    const { sample, take } = henshinPerformance(base, 'dawn', validateRig(build(base).rig), { left: true, seconds: 2 });
    expect(sample(.59).hero).toBe(base);
    expect(sample(.6).hero).toMatchObject({ palette: { Hair: '#112233', Iris: '#337755' }, sculpt: { eyeStyle: 'ink' } });
    expect(sample(1.19).hero.faceMarks).toHaveLength(1);
    expect(henshinAppearance(sample(1.2).hero).palette.Hair).toBe('#ffaa55');
    expect(sample(2).pose).toEqual(take.hold);
  });
});

import { inflateSync } from 'node:zlib';
import { faceTexture, faceAtlas } from './face-paint.js';
import { describe, expect, it } from 'vitest';
import { heroRecord, normalizeHero, expandLayeredManifest, validateHeroSpec } from '../../mcp/tools/layered.js';
import { heroRemakeOps } from '../../mcp/tools/hero-mint.js';
import { validateRig } from './station-loft-rig.js';
import { henshinAppearance, henshinPerformance, selectHenshin } from './anime-henshin.js';

const spec = { head: 'anime', cast: 'male', animeStyle: 'modern-anime', hair: 'short', palette: { Hair: '#112233' } };
const henshin = {
  dawn: { eyeEffect: 'slit', palette: { Skin: '#5599bb', Hair: '#ffaa55', Iris: '#337755' }, hair: 'swept-back', faceMarks: ['cheek-stripes'], sculpt: { eyeStyle: 'ink' } },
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
    expect(changed.palette.Skin).toBe('#5599bb');
    expect(changed.parts.face.paint.eyeEffect).toEqual({ motif: 'slit' });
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
    expect(sample(.6).hero.eyeEffect).toEqual({ motif: 'slit' });
    expect(sample(.6).hero.palette.Skin).toBe(base.palette.Skin);
    expect(henshinAppearance(sample(1.2).hero).palette.Skin).toBe('#5599bb');
    expect(sample(1.19).hero.faceMarks).toHaveLength(1);
    expect(henshinAppearance(sample(1.2).hero).palette.Hair).toBe('#ffaa55');
    expect(sample(2).pose).toEqual(take.hold);
  });
});

describe('henshin eyes', () => {
  it('validates motifs and enables face paint independently of marks', () => {
    for (const eyeEffect of [null, 'unknown', { motif: 'ring', side: 'centre' }, { motif: 'star', colour: 'red' }])
      expect(validateHeroSpec({ ...spec, henshin: { cue: { eyeEffect } } }).join()).toContain('cue.eyeEffect');
    expect(heroRecord({ ...spec, henshin: { cue: { eyeEffect: 'flare' } } }).painterly).toBe(true);
  });
  it('clips each motif to one open eye and keeps its drawing on a cropped atlas tile', () => {
    const square = x => [x,1800,x+640,1800,x,2440, x,2440,x+640,1800,x+640,2440];
    const tris = [...square(640), ...square(2816)];
    const layers = ['sclera','iris'].map(kind => ({ kind, tris }));
    const urls = ['ring','slit','star','halo','flare'].map(motif => faceTexture({ layers, eyeEffect: { motif } }).url);
    expect(new Set(urls).size).toBe(5);
    const eyeEffect = { motif: 'star', side: 'left', colour: '#11fe43' };
    const shut = [{ kind: 'lid', tris }];
    expect(faceTexture({ layers: shut, eyeEffect }).url === faceTexture({ layers: shut }).url).toBe(true);
    const rect = [64, 192, 128, 128];
    const atlas = faceAtlas({ layers, eyeEffect }, [{ layers, rect }]);
    const png = Buffer.from(atlas.url.split(',')[1], 'base64'), start = png.indexOf('IDAT') + 4;
    const rgb = inflateSync(png.subarray(start, start + png.readUInt32BE(start - 8)));
    const crop = ([x,y]) => Buffer.concat(Array.from({ length: rect[3] }, (_,row) => {
      const i = (y + row) * (atlas.w * 3 + 1) + 1 + x * 3;
      return rgb.subarray(i, i + rect[2] * 3);
    }));
    const colour = Buffer.from('11fe43','hex');
    expect(crop(rect).includes(colour)).toBe(true);
    expect(crop([336,192]).includes(colour)).toBe(false);
    expect(crop(rect).equals(crop(atlas.at[0]))).toBe(true);
  });
});

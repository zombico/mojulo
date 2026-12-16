import { describe, it, expect } from 'vitest';
import { ANIME_HATS } from './anime-hats.js';
import { headgearErrors, headgearOf } from './wear.js';
import { animeHead } from '../polygonizer/anime-head.js';
import { auditLayered, compileLayered } from '../polygonizer/station-loft.js';
import { heroPlanOf, heroRecord } from '../../mcp/tools/layered.js';

describe('anime hats', () => {
  const spec = { cast: 'female', head: 'anime', animeStyle: 'modern-anime', painterly: true, look: 'heroine', hair: ['bell-cut','high-ponytail'] };
  it('wears a removable hat and lowers a high tie without editing the cut', () => {
    const record = heroRecord({ ...spec, headgear: 'baseballCap', palette: { Hat: '#a53162' } });
    const draw = hero => heroPlanOf(hero).include.find(i => i.name === 'head');
    const worn = draw(record), bare = draw({ ...record, headgear: null });
    expect(worn.palette.Hat).toBe('#a53162');
    expect(worn.parts.hatBill).toBeDefined();
    expect(bare.parts.hatCrown).toBeUndefined();
    expect(worn.parts.tieCuff.offsets).not.toEqual(bare.parts.tieCuff.offsets);
    expect(worn.parts.hairCap.offsets).not.toEqual(bare.parts.hairCap.offsets);
    expect(worn.parts.face.offsets).toEqual(bare.parts.face.offsets);
    expect(record.hair).toEqual(heroRecord(spec).hair);
    expect(record.hair.arrangement).toBe('high-ponytail');
  }, 60000);

  for (const hat of Object.keys(ANIME_HATS)) it(hat + ' fits both budgets and keeps the fringe', () => {
    expect(headgearOf(hat).family).toBe('hat');
    expect(headgearErrors(hat, spec)).toEqual([]);
    expect(headgearErrors(hat, {})).toHaveLength(1);
    expect(headgearErrors(hat, { ...spec, form: 'realistic' })).toHaveLength(1);
    for (const grade of ['play', undefined]) {
      const head = animeHead({ preset: 'male', hat, hair: 'textured-crop', grade });
      expect(head.parts.hatCrown.group).toBe('Hat');
      expect(head.parts.hairFringe1).toBeDefined();
      expect(Object.values(auditLayered(compileLayered(head))).every(r => r.pass)).toBe(true);
    }
  }, 30000);

  it('supports a bare scalp and leaves the loose lower sections of half-up hair', () => {
    const bald = animeHead({ hat: 'beanie', hair: 'none', grade: 'play' });
    expect(bald.parts.hatCuff).toBeDefined();
    expect(bald.parts.hairCap).toBeUndefined();
    const half = animeHead({ hat: 'beret', hair: ['bell-cut','half-up'], grade: 'play' });
    expect(half.parts.hairFormBackC).toBeDefined();
    expect(half.parts.hairTailFall).toBeDefined();
  });
});

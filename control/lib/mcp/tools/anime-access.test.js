import { describe, expect, it } from 'vitest';
import { getSolidVocabHandler } from './mint-solid.js';
import { animeDesign, expandLayeredManifest, heroRecord, validateHeroSpec } from './layered.js';
import { REVIEW_MODES, reviewPanels, reviewCharacter } from './character-review.js';
import { ANIME_STYLE_NAMES } from '@/lib/graph/polygonizer/anime-styles';

const spec = { head: 'anime', cast: 'male', animeStyle: 'modern-anime', animeBody: 'satoru', gesture: 'reserved',
  henshin: { dawn: { hair: 'bob', sculpt: { eyeStyle: 'ink' } } } };
const row = { ref: 'a', manifest: { kind: 'layered', hero: heroRecord(spec), recipe: { locomotion: { walk: {}, jog: {} } } } };

describe('anime access', () => {
  it('serves registry choices and executable example specs through the sectional menu', async () => {
    const names = ['hero-anime', 'hero-anime-style', 'hero-anime-body', 'hero-anime-face', 'hero-anime-hair', 'hero-accessories', 'hero-henshin', 'hero-performance'];
    const { card } = await getSolidVocabHandler({ id: 'layered' });
    const { sections } = await getSolidVocabHandler({ id: 'layered', section: names });
    for (const [i, word] of ['North', 'modern-anime', 'satoru', 'shojo', 'high-ponytail', 'bandana-under', 'cheek-stripes', 'reserved'].entries()) {
      expect(sections[i].body).toContain(word);
      expect(card.sections.find(s => s.name === names[i]).bytes).toBe(Buffer.byteLength(sections[i].body));
    }
    for (const name of ANIME_STYLE_NAMES) expect(sections[1].body).toContain(name);
    const examples = Array.from(sections[0].body.matchAll(/```json\n(.*)\n```/g), m => JSON.parse(m[1]));
    expect(examples).toHaveLength(2);
    for (const example of examples) expect(validateHeroSpec(example.spec)).toEqual([]);
  });

  it('reads the effective state and distinguishes authored, disabled and stamped idle', () => {
    const hero = heroRecord({ ...spec, henshinState: 'dawn' });
    const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
    expect(animeDesign(hero, recipe)).toMatchObject({
      identity: { body: 'satoru', style: 'modern-anime', hair: 'bob', eyes: 'ink' },
      performance: { posture: 'reserved', idle: 'reserved', idleSeconds: 8 },
      transformation: { active: 'dawn', states: ['dawn'] },
    });
    const own = { idle: { seconds: 3, keys: [{}] } };
    expect(animeDesign({ ...hero, clips: own }, { clips: { idle: [{}] } }).performance).toMatchObject({ idle: 'authored', idleSeconds: 3 });
    expect(animeDesign(hero, { clips: {} }).performance.idle).toBeNull();
  });

  it('reads a raw hair edit the same way as a resolved cut and separates jumps from gaits', () => {
    const recipe = { locomotion: { walk: {}, runningJump: {} } };
    const edited = animeDesign({ ...row.manifest.hero, hair: 'swept-back' }, recipe);
    expect(edited.identity).toMatchObject({ hair: 'swept-back', family: 'short' });
    expect(edited.identity).toEqual(animeDesign(heroRecord({ ...spec, hair: 'swept-back' }), recipe).identity);
    expect(edited.performance).toMatchObject({ locomotion: ['walk'], actions: ['runningJump'] });
  });

  it('plans each mode without modifying either saved character', () => {
    const before = JSON.stringify(row);
    const other = { ...row, ref: 'b' };
    for (const mode of REVIEW_MODES) {
      const panels = reviewPanels(row, mode === 'ensemble' ? { mode, values: ['b'] } : { mode }, () => other);
      expect(panels.length).toBeGreaterThan(0);
      if (mode === 'ensemble') expect(panels[1].row).toBe(other);
      if (mode === 'gait') expect(panels.map(p => p.clip)).toEqual(['walk', 'jog']);
      if (mode === 'henshin') expect(panels.map(p => p.change.henshinState)).toEqual(['base', 'dawn']);
    }
    expect(JSON.stringify(row)).toBe(before);
  });

  it('refuses mixed writes, bad variants, unknown refs and oversized sets', async () => {
    await expect(reviewCharacter(row, { ref: 'a', review: { mode: 'idle' }, spec: {} })).rejects.toThrow(/separate/);
    for (const review of [{ mode: 'gait', values: ['nope'] }, { mode: 'hair', values: ['bad-cut'] },
      { mode: 'ensemble', values: ['missing'] }, { mode: 'idle', values: ['a', 'b', 'c', 'd'] }])
      expect(() => reviewPanels(row, review, () => null)).toThrow();
  });
});

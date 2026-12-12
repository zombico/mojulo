import { it, expect } from 'vitest';
import { resolveLook } from './anime-looks.js';
import { resolveAnimeStyle } from './anime-styles.js';
import { compileLayered } from './station-loft.js';
import { faceRigOptions, heroFaceRig } from './anime-face-rig.js';
import { humanoidPlan } from './humanoid-plan.js';

for (const [cast, look] of [['female', 'heroine'], ['male', 'lead']]) {
  it('builds the full modern ' + look + ' performance from existing morphs', () => {
    const hero = { head: 'anime', cast, laws: 20, register: 'round', animeStyle: 'modern-anime',
      animeStyleResolved: resolveAnimeStyle('modern-anime'), look, lookResolved: resolveLook(look), acting: 'full' };
    const { opts, authored } = faceRigOptions(hero);
    const plan = humanoidPlan({ ...opts, expression: authored, head: 'anime', hair: 'none', laws: hero.laws });
    const recipe = plan.include.find((i) => i.name === 'head');
    const rig = heroFaceRig({ hero, plan, recipe }, compileLayered(recipe));
    expect(rig.sevenG).toBe(true);
    const poses = ['suspicious', 'shocked', 'focused', 'delighted', 'vulnerable', 'contempt', 'exhausted'];
    const weights = poses.map((name) => rig.meta.words[name]);
    expect(new Set(weights.map((w) => w.join(','))).size).toBe(poses.length);
    for (const w of weights) {
      expect(w).toHaveLength(rig.targets.length);
      expect(w.every(Number.isFinite) && w.some(Boolean)).toBe(true);
    }
    expect(rig.rows.every(Number.isFinite)).toBe(true);
  }, 180000);
}

import { describe, it, expect } from 'vitest';
import { heroRecord } from '../../mcp/tools/layered.js';
import { animeHeroEffective, heroHeadPole } from './anime-looks.js';
import { animeHead } from './anime-head.js';
import { validateAnimeSculpt } from './anime-sculpt.js';
import { auditLayered, compileLayered } from './station-loft.js';

describe('youth drawings under hero laws 25', () => {
  const make = (cast, edits = {}) => heroRecord({ head: 'anime', cast, ...edits });
  for (const pole of ['male', 'female']) {
    it(`gives the ${pole} chibi a shorter face and larger eyes than the child`, () => {
      const [chibi, child] = ['chibi', 'child'].map(build => {
        const hero = make({ pole, build });
        const effective = animeHeroEffective(hero);
        expect(effective.sculpt).toMatchObject({ finish: 'modern-soft', fissureShape: 'leaf-taper', noseShape: 'button', mouthShape: 'petal' });
        expect(validateAnimeSculpt(effective.sculpt)).toEqual([]);
        const head = animeHead({ ...effective, preset: heroHeadPole(hero), grade: 'play' });
        expect(Object.values(auditLayered(compileLayered(head))).every(r => r.pass)).toBe(true);
        return effective;
      });
      expect(chibi.face.lower).toBeLessThan(child.face.lower);
      expect(chibi.face.eyeHeight).toBeGreaterThan(child.face.eyeHeight);
      expect(chibi.sculpt.eyeLevel).toBeLessThan(child.sculpt.eyeLevel);
    });
  }
  it('keeps authored features, hair and expression on the kid look', () => {
    const kid = animeHeroEffective(make('male', { look: 'kid', animeStyle: 'shonen-high', expression: 'neutral',
      hair: 'none', sculpt: { eyeStyle: 'ink', noseShape: 'wedge' } }));
    expect(kid.sculpt).toMatchObject({ finish: 'modern-soft', eyeStyle: 'ink', noseShape: 'wedge' });
    expect(kid.hair).toBe('none');
    expect(kid.expression).toEqual({ blink: 0, brow: 0, smile: 0, open: 0 });
  });
  it('preserves earlier drawings and the sculpt opt-out', () => {
    for (const cast of ['child', 'chibi', 'male']) {
      const current = animeHeroEffective(make(cast, { sculpt: false }));
      expect(current).toEqual(animeHeroEffective(make(cast, { sculpt: false, laws: 24 })));
      const old = animeHeroEffective(make(cast, { laws: 24 }));
      const next = animeHeroEffective(make(cast));
      if (cast === 'male') expect(next).toEqual(old);
      else expect(next.sculpt).not.toEqual(old.sculpt);
      expect(next.tune).toEqual(old.tune);
    }
  });
});

import { describe, it, expect } from 'vitest';
import { paintFaceRig } from './face-paint-rig.js';
import { facePaintOf } from './face-paint.js';
import { heroFaceRig } from './anime-face-rig.js';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';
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

describe('chibi expression looks', () => {
  const character = (look, edits = {}) => heroRecord({ cast: 'chibi', head: 'anime', look, ...edits });
  it('keeps the four-channel face rig including the mouth opening on the laugh', () => {
    const m = expandLayeredManifest({ kind: 'layered', hero: character('chibi-joy') });
    const rig = heroFaceRig(m, compileLayered(m.recipe));
    expect(rig?.skipped).toBeUndefined();
    expect(rig.authored).toMatchObject({ blink: 1, smile: 1, open: .56 });
    expect(rig.meta.weights[rig.targets.indexOf('mouthOpen')]).toBe(.56);
  });
  it('exports a painted child with closed eyes and speech drawings', () => {
    const hero = character('chibi-smile', { cast: { pole: 'female', build: 'child' }, painterly: true });
    const m = expandLayeredManifest({ kind: 'layered', hero });
    const mesh = compileLayered(m.recipe);
    const rig = paintFaceRig(m, mesh, facePaintOf(mesh, m.recipe.palette));
    expect(rig?.skipped).toBeUndefined();
    expect(rig.targets).toContain('blinkDrawn100L');
    expect(rig.targets.some(t => t.startsWith('mouthDrawn'))).toBe(true);
  });
  it('distinguishes a closed smile from a blink and honours an explicit closure', () => {
    const smile = animeHeroEffective(character('chibi-smile'));
    expect(smile.expression).toMatchObject({ blink: 1, smile: 1, open: 0 });
    expect(smile.sculpt.lidClosure).toBe('arc');
    expect(animeHeroEffective(character('blink')).sculpt.lidClosure).toBeUndefined();
    expect(animeHeroEffective(character('chibi-smile', { sculpt: { lidClosure: 'normal' } })).sculpt.lidClosure).toBe('normal');
    expect(validateAnimeSculpt({ lidClosure: 'invalid' })).toHaveLength(1);
  });
  it('holds air lower in the cheeks and knits the brows for the pout', () => {
    const [puff, pout] = ['chibi-puff', 'chibi-pout'].map(w => animeHeroEffective(character(w)));
    expect(puff.face.lowerCheekVolume).toBeGreaterThan(pout.face.lowerCheekVolume);
    expect(puff.expression.brow).toBeLessThan(pout.expression.brow);
    expect(puff.tune).toEqual(pout.tune);
    expect(puff.hair).toEqual(pout.hair);
  });
});

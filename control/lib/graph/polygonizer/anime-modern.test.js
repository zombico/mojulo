import { describe, it, expect } from 'vitest';
import { animeHead, animeRecipe } from './anime-head.js';
import { animeHeroEffective, heroHeadPole, resolveLook, heroFeatureAdvice } from './anime-looks.js';
import { resolveAnimeStyle, ANIME_STYLE_DEFAULT } from './anime-styles.js';
import { validateAnimeSculpt } from './anime-sculpt.js';
import { buildAnime } from './anime-form.js';
import { resolveCharacterLight, characterLitPieces } from './station-loft-shade.js';
import { faceTexture } from './face-paint.js';
import { auditLayered, compileLayered } from './station-loft.js';

function character(cast, animeStyle = 'modern-anime', look = null) {
  return { head: 'anime', cast, laws: 20, register: 'round', animeStyle, animeStyleResolved: resolveAnimeStyle(animeStyle),
    ...(look ? { look, lookResolved: resolveLook(look) } : {}) };
}

describe('modern-anime', () => {
  it('keeps the classic default and validates the new sculpt words', () => {
    expect(ANIME_STYLE_DEFAULT).toBe('shonen-high');
    expect(validateAnimeSculpt({ finish: 'modern', fissureShape: 'petal' })).toEqual([]);
    expect(validateAnimeSculpt({ finish: 'unknown' })).toHaveLength(1);
  });

  it('keeps the stored first pass and respects an explicit light', () => {
    const hero = character('male');
    expect(animeHeroEffective(hero).sculpt.finish).toBe('modern-soft');
    const light = resolveCharacterLight({ hero });
    expect(light.highlight.Hair.kind).toBe('ring');
    expect(resolveCharacterLight({ hero, toon: { light: { highlight: false } } }).highlight).toBe(false);
    hero.animeStyleResolved.male.sculpt.finish = 'modern';
    expect(animeHeroEffective(hero).sculpt.finish).toBe('modern');
    expect(resolveCharacterLight({ hero }).highlight.Hair.kind).toBe('streak');
  });

  for (const style of ['modern-anime', 'shonen-high']) it(style + ' closes the play crown on its own grid', () => {
    const h = character('female', style, 'heroine');
    const a = animeHead({ ...animeHeroEffective(h), preset: heroHeadPole(h), grade: 'play', register: 'lowpoly' });
    const audit = auditLayered(compileLayered(a));
    expect(audit.hairCap.nonManifold).toBe(0);
    expect(Object.values(audit).every((r) => r.pass)).toBe(true);
  }, 30000);

  it('shades the same lock tones after the character light is serialized', () => {
    const hero = character('male', 'modern-anime', 'lead');
    const recipe = animeHead({ ...animeHeroEffective(hero), preset: heroHeadPole(hero), grade: 'play' });
    const mesh = compileLayered(recipe), light = resolveCharacterLight({ hero, recipe });
    const fills = (light) => characterLitPieces(mesh, { light, palette: recipe.palette })
      .filter((p) => p.part.startsWith('hair')).map((p) => p.fill);
    const tones = fills(light);
    expect(new Set(tones).size).toBeGreaterThan(3);
    expect(fills(JSON.parse(JSON.stringify(light)))).toEqual(tones);
  }, 30000);

  it('applies the iris dial once on the new lenses only, with no extra triangles', () => {
    for (const style of ['shonen-high', 'modern-anime']) {
      const h = character('male', style), eff = animeHeroEffective(h);
      const irisAt = (iris, options) => {
        const r = animeRecipe({ preset: heroHeadPole(h), face: { ...eff.face, iris }, sculpt: eff.sculpt });
        return buildAnime(r, { ...options, sculpt: r.sculpt, weld: true }).parts.iris;
      };
      for (const options of [{}, { coarse: true, budget: 'game' }, { paint: {} }]) {
        const a = irisAt(1, options), b = irisAt(1.1, options);
        expect(a.length).toBeGreaterThan(0);
        expect(a.length).toBe(b.length);
        expect(b.every(Number.isFinite)).toBe(true);
        expect(a.some((x, i) => x !== b[i])).toBe(style === 'modern-anime');
      }
    }
  }, 30000);

  for (const cast of ['male', 'female']) it(cast + ' closes and keeps its painted iris finish through the texture cache', () => {
    const h = character(cast), eff = animeHeroEffective(h);
    const a = animeHead({ ...eff, preset: heroHeadPole(h), hair: 'none', paint: true });
    expect(heroFeatureAdvice(h, a.measures.features)).toEqual([]);
    expect(Object.values(auditLayered(compileLayered(a))).every((v) => v.pass)).toBe(true);
    const p = a.parts.face.paint, classic = structuredClone(p);
    expect(p.layers.find((l) => l.kind === 'iris').modern).toBe(true);
    delete classic.layers.find((l) => l.kind === 'iris').modern;
    expect(faceTexture(p, a.palette).url).not.toBe(faceTexture(classic, a.palette).url);
  }, 30000);

  // Measure the actual painted aperture on both sides. Each vertical cut
  // intersects triangles of the eye white, including the part behind the iris.
  for (const [cast, previous, leaf] of [['female', 'petal', 'leaf'], ['male', 'hooded', 'leaf-hooded']]) {
    it(cast + ' keeps the inner lid and centre but opens the outer third', () => {
      const h = character(cast), eff = animeHeroEffective(h);
      const wall = cast === 'female' ? 'leaf-wall' : 'hooded-wall';
      expect(eff.sculpt.fissureShape).toBe(wall);
      const aperture = (fissureShape) => {
        const a = animeHead({ ...eff, preset: heroHeadPole(h), hair: 'none', paint: true, sculpt: { ...eff.sculpt, fissureShape } });
        return a.parts.face.paint.layers.find((l) => l.kind === 'sclera').tris;
      };
      const before = aperture(previous), after = aperture(leaf), current = aperture(wall);
      const height = (tris, side, fraction) => {
        const xs = tris.filter((_, i) => i % 2 === 0);
        const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
        const eye = xs.map((x) => side * (x - middle)).filter((x) => x > 0);
        const cut = middle + side * (Math.min(...eye) + fraction * (Math.max(...eye) - Math.min(...eye)));
        const ys = [];
        for (let i = 0; i < tris.length; i += 6) for (const j of [0, 2, 4]) {
          const a = i + j, b = i + (j + 2) % 6;
          if ((tris[a] > cut) === (tris[b] > cut)) continue;
          const t = (cut - tris[a]) / (tris[b] - tris[a]);
          ys.push(tris[a + 1] + t * (tris[b + 1] - tris[a + 1]));
        }
        return Math.max(...ys) - Math.min(...ys);
      };
      for (const side of [-1, 1]) {
        // The new shoulder keeps the opening tall far beyond the iris.
        for (const at of [0.2, 0.5]) {
          expect(height(current, side, at) / height(after, side, at)).toBeCloseTo(1, 1);
        }
        expect(height(current, side, 0.95)).toBeGreaterThan(1.35 * height(after, side, 0.95));
        for (const at of [0.2, 0.5, 0.83]) {
          const ratio = height(after, side, at) / height(before, side, at);
          if (at === 0.83) { expect(ratio).toBeGreaterThan(1.16); expect(ratio).toBeLessThan(1.25); }
          else expect(Math.abs(ratio - 1)).toBeLessThan(0.02);
        }
      }
    }, 30000);
  }
});

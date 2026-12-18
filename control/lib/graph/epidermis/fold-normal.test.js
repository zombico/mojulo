import { expect, it } from 'vitest';
import { foldNormalFit } from './dermal-relief.js';

it('fits only the front of the inner fold on a seated head at either scale', () => {
  for (const scale of [0.85, 1.15]) {
    const point = (x, y, z) => [x * scale / 1000, y * scale / 1000, 1 + z * scale / 1000];
    const recipe = { headFit: { k: 1.7 * scale, relations: {} },
      parts: { globeL: { mesh: { points: { a: point(-21,94,11), b: point(-32,80,-11) } } } } };
    expect(foldNormalFit(recipe)).toBeNull();
    recipe.headFit.relations.eyeContact = 3;
    const fit = foldNormalFit(recipe), n = [0, 0.6, 0.8];
    const left = fit(point(-16,92,-2), n), right = fit(point(16,92,-2), n);
    expect(right[1]).toBeGreaterThan(n[1]);
    expect(left[0]).toBeCloseTo(-right[0], 10);
    expect(Math.hypot(...left)).toBeCloseTo(1, 10);
    for (const p of [point(0,94,-2), point(32,94,0), point(16,60,-2), point(16,92,12)]) {
      expect(fit(p,n)).toBe(n);
    }
  }
});

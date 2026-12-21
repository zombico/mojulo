import { describe, it, expect } from 'vitest';
import { newScene } from './form.js';
import { resolveLight, readLight } from './light.js';

// A small plate: sand, one post in the middle distance, one slab near the eye.
function plate() {
  const S = newScene({ w: 160, h: 100, horizon: 50, eye: 2, scale: 2 });
  S.ground({ albedo: '#b0704c' });
  const post = S.stand([[72, 30], [88, 30], [88, 70], [72, 70]], { albedo: '#806040', name: 'post' });
  return { S, post };
}
const at = (p, x, y) => p.value[y * p.w + x];

describe('light on a form plate', () => {
  it('a face is lit by how it turns to the light', () => {
    const turned = facing => {
      const S = newScene({ w: 80, h: 60, horizon: 30, scale: 1 });
      S.ground({ albedo: '#808080' });
      S.stand([[30, 10], [50, 10], [50, 50], [30, 50]], { albedo: '#909090', facing, name: 'slab' });
      return resolveLight(S, { az: 90, el: 30 }, { exposure: 3, bloom: 0 }).reads.things[0];
    };
    const towards = turned('right'), away = turned('left');
    expect(towards.sunlit).toBe(1);
    expect(away.sunlit).toBe(0);
    expect(towards.lit).toBeGreaterThan(away.shade * 1.6);
  });

  it('a shadow is what stands between the ground and the sun, and moves with it', () => {
    const { S } = plate();
    const fromLeft = resolveLight(S, { az: -90, el: 20 }, { exposure: 3, bloom: 0 });
    const fromRight = resolveLight(S, { az: 90, el: 20 }, { exposure: 3, bloom: 0 });
    // Beside the post's foot, on the ground at its own distance.
    expect(at(fromLeft, 100, 70)).toBeLessThan(at(fromLeft, 60, 70) * .8);
    expect(at(fromRight, 60, 70)).toBeLessThan(at(fromRight, 100, 70) * .8);
  });

  it('a low sun is red and a sky is bluest overhead: both follow from the sun\'s height', () => {
    const { S } = plate();
    const high = readLight(S, { az: 0, el: 60 }), low = readLight(S, { az: 0, el: 3 });
    expect(low.sun[0] / low.sun[2]).toBeGreaterThan(5 * high.sun[0] / high.sun[2]);
    const overhead = high.sky([0, 1, 0], []), level = high.sky([1, .02, 0], []);
    expect(overhead[2] / overhead[0]).toBeGreaterThan(level[2] / level[0]);
  });

  it('distance is air: the same matter far away takes the colour of the sky behind it', () => {
    const lit = distance => {
      const S = newScene({ w: 80, h: 60, horizon: 30, scale: 1 });
      S.ground({ albedo: '#808080' });
      S.stand([[30, 10], [50, 10], [50, 31], [30, 31]], { albedo: '#402010', distance, shadow: false });
      const p = resolveLight(S, { az: 150, el: 40 }, { exposure: 3, bloom: 0 });
      return [at(p, 40, 20), at(p, 10, 28)];
    };
    const [near, sky] = lit(200), [far] = lit(60000);
    expect(Math.abs(far - sky)).toBeLessThan(Math.abs(near - sky) * .5);
  });

  it('still water mirrors the sky above it', () => {
    const S = newScene({ w: 80, h: 60, horizon: 30, scale: 1 });
    S.ground({ albedo: '#402818' });
    S.water([[0, 40], [80, 40], [80, 60], [0, 60]], { albedo: '#101820' });
    const p = resolveLight(S, { az: 0, el: 30 }, { exposure: 3, bloom: 0, ripples: 0 });
    expect(p.reads.water.lit).toBeGreaterThan(p.reads.ground.lit);
  });

  it('relighting changes no mark, and the same light gives the same bytes', () => {
    const { S } = plate(), before = S.albedo.slice(), normal = S.normal.slice();
    const a = resolveLight(S, { at: [120, 20] }), b = resolveLight(S, { az: 100, el: 50 }), again = resolveLight(S, { at: [120, 20] });
    expect(S.albedo).toEqual(before);
    expect(S.normal).toEqual(normal);
    expect(Buffer.compare(Buffer.from(a.rgb.buffer), Buffer.from(again.rgb.buffer))).toBe(0);
    expect(Buffer.compare(Buffer.from(a.rgb.buffer), Buffer.from(b.rgb.buffer))).not.toBe(0);
  });

  it('refuses a light below the horizon and a mark on nothing', () => {
    const { S } = plate();
    expect(() => readLight(S, { az: 0, el: -5 })).toThrow(/light/);
    expect(() => S.mark('cloud', [[0, 0], [1, 0], [1, 1]], { albedo: '#ffffff' })).toThrow(/mark lands on/);
  });
});

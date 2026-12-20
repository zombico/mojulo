import { describe, it, expect } from 'vitest';
import { newScene, GROUND } from './form.js';
import { resolveLight } from './light.js';
import { seatSand, wearFace, fitSand } from './sand.js';
import { linToOklab } from '../color-theorist/oklab.js';

// A small plate: sand, and one block of rock in the middle distance.
function plate() {
  const S = newScene({ w: 160, h: 100, horizon: 40, eye: 2, scale: 2 });
  S.ground({ albedo: '#b0704c' });
  const rock = S.stand([[60, 10], [100, 10], [100, 60], [60, 60]], { albedo: '#a05a40', name: 'rock' });
  return { S, rock };
}
// The share of ground samples in a band of rows that a grain has turned from lying flat.
function turned(S, from, to) {
  let hit = 0, all = 0;
  for (let j = from * S.scale; j < to * S.scale; j++) for (let i = 0; i < S.W; i++) { const k = j * S.W + i; if (S.owner[k] !== GROUND) continue; all++; if (S.normal[3 * k + 1] < .999) hit++; }
  return hit / all;
}
const spread = (values) => { let s = 0, q = 0; for (const v of values) { s += v; q += v * v; } return Math.sqrt(q / values.length - (s / values.length) ** 2); };

describe('digital sand on a form plate', () => {
  it('is a budget, and the eye decides where it goes: grit lies thick near and thins to tone with distance', () => {
    const { S } = plate(), told = seatSand(S, { n: 6000, seed: 3 });
    expect(told.pool).toBe(6000);
    expect(told.seated).toBeGreaterThan(0);
    expect(told.seated).toBeLessThanOrEqual(told.pool);
    expect(turned(S, 80, 100)).toBeGreaterThan(3 * turned(S, 42, 56));
  });

  it('is form, not colour: a grain has a side to the light, so the same grains read differently as the light moves', () => {
    const bare = plate().S, sanded = plate().S;
    seatSand(sanded, { n: 6000, seed: 3 });
    const ground = (S, light) => { const p = resolveLight(S, light, { exposure: 3, bloom: 0 }), out = []; for (let y = 85; y < 98; y++) for (let x = 5; x < 50; x++) out.push(p.value[y * p.w + x]); return out; };
    const fromLeft = ground(sanded, { az: -80, el: 20 }), fromRight = ground(sanded, { az: 80, el: 20 });
    expect(spread(fromLeft)).toBeGreaterThan(2 * spread(ground(bare, { az: -80, el: 20 })));
    let moved = 0;
    for (let i = 0; i < fromLeft.length; i++) moved += Math.abs(fromLeft[i] - fromRight[i]);
    expect(moved / fromLeft.length).toBeGreaterThan(.004);
  });

  it('lays rubble at the foot of what shed it', () => {
    const { S, rock } = plate();
    seatSand(S, { n: 3000, seed: 3, sheds: [rock], heap: 1 });
    const beside = (x0, x1) => { let hit = 0, all = 0; for (let j = 60 * S.scale; j < 66 * S.scale; j++) for (let i = x0 * S.scale; i < x1 * S.scale; i++) { all++; if (S.normal[3 * (j * S.W + i) + 1] < .999) hit++; } return hit / all; };
    expect(beside(60, 100)).toBeGreaterThan(.05);
    expect(beside(60, 100)).toBeGreaterThan(4 * beside(0, 30) + .01);
  });

  it('wears a face by letting grains run down it: the ways join into gullies and what was cut heaps at the foot', () => {
    const { S, rock } = plate(), before = Float32Array.from(S.normal);
    const told = wearFace(S, rock, { n: 4000, seed: 5 });
    expect(told.rested).toBeGreaterThan(0);
    // Up on the face the surface now turns left and right where it was one plane.
    const across = [];
    for (let i = 62 * S.scale; i < 98 * S.scale; i++) across.push(S.normal[3 * (25 * S.scale * S.W + i)]);
    expect(spread(across)).toBeGreaterThan(.03);
    expect(spread(Array.from(across, (_, i) => before[3 * (25 * S.scale * S.W + 62 * S.scale + i)]))).toBe(0);
    // At the foot the heap lies back, facing the sky more than the wall does.
    const skyward = buffer => { let sum = 0, count = 0; for (let i = 62 * S.scale; i < 98 * S.scale; i++) { sum += buffer[3 * (59 * S.scale * S.W + i) + 1]; count++; } return sum / count; };
    expect(skyward(S.normal)).toBeGreaterThan(skyward(before) + .4);
  });

  it('is one fall per seed, and refuses a pool it cannot read', () => {
    const run = seed => { const { S, rock } = plate(); wearFace(S, rock, { n: 2000, seed }); seatSand(S, { n: 2000, seed, sheds: [rock] }); return Buffer.from(S.normal.buffer); };
    expect(Buffer.compare(run(4), run(4))).toBe(0);
    expect(Buffer.compare(run(4), run(5))).not.toBe(0);
    const { S, rock } = plate();
    expect(() => seatSand(S, { n: -1 })).toThrow(/sand/);
    expect(() => seatSand(S, { size: [.3, .1] })).toThrow(/sand/);
    expect(() => wearFace(S, rock, { beds: 0 })).toThrow(/sand/);
  });

  // A target with one particular in it: a thin dark line across a plain field. The canvas is the
  // field without the line, its right half painted in broken colour.
  function study() {
    const w = 96, h = 64, target = new Float32Array(3 * w * h), canvas = new Float32Array(3 * w * h), field = [.5, .32, .22], dark = [.08, .05, .04];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x, on = x < 48 && Math.abs(y - 10 - x * .8) < 1.2, lab = linToOklab(on ? dark : field), broken = x >= 48 ? 1 + .12 * (((x >> 2) + (y >> 2)) % 2 ? 1 : -1) : 1;
      for (let c = 0; c < 3; c++) { target[3 * k + c] = lab[c]; canvas[3 * k + c] = field[c] * broken; }
    }
    return { w, h, target, canvas };
  }

  it('moves the pool by score: grains go to the particular the picture lacks, lie along it, and leave broken colour alone', () => {
    const fit = fitSand({ ...study(), n: 400, tile: 16, rounds: 4, seed: 2 });
    expect(fit.dealt.reduce((a, b) => a + b, 0)).toBe(400);
    expect(fit.tiles.reduce((a, b) => a + b, 0)).toBe(fit.grains.length);
    expect(fit.grains.length).toBeLessThanOrEqual(400);
    expect(fit.grains.length).toBeGreaterThan(40);
    const onLine = fit.grains.filter(g => g.x < 50 && Math.abs(g.y - 10 - g.x * .8) < 4).length;
    expect(onLine / fit.grains.length).toBeGreaterThan(.9);
    expect(fit.grains.filter(g => g.x >= 56).length).toBe(0);
    const along = fit.grains.reduce((sum, g) => sum + Math.abs(g.lie[0] * .781 + g.lie[1] * .625), 0) / fit.grains.length;
    expect(along).toBeGreaterThan(.85);
  });

  it('scores better re-seated than seated evenly, and never lays a grain that does not help', () => {
    const fit = fitSand({ ...study(), n: 400, tile: 16, rounds: 4, seed: 2 }), [alone, even, ...later] = fit.score;
    expect(even).toBeLessThan(alone);
    expect(Math.min(...later)).toBeLessThan(even * .8);
    const none = fitSand({ ...study(), n: 0 });
    expect(Buffer.compare(Buffer.from(none.canvas.buffer), Buffer.from(study().canvas.buffer))).toBe(0);
    const again = fitSand({ ...study(), n: 400, tile: 16, rounds: 4, seed: 2 });
    expect(Buffer.compare(Buffer.from(fit.canvas.buffer), Buffer.from(again.canvas.buffer))).toBe(0);
    expect(() => fitSand({ ...study(), tile: 2 })).toThrow(/sand/);
  });
});

import { describe, it, expect } from 'vitest';
import { formGrade, FORM_GRADE, urlOf } from './era-grade.js';
import { readHeroMoundKey } from './hero-mound.js';
import { readTreeLineKey } from './tree-line.js';
import { readFarThingKey } from './far-things.js';
import { resolveWorldScene } from '../worlds/world-scene.js';
import { farStructuresScript } from '../scene/channels/far-structures.js';
import { atmosphereScript } from '../scene/channels/atmosphere.js';

describe('a backdrop read as form (gen-7)', () => {
  it('grades its painting deeper and fuller, and leaves a painted page\'s as it was', () => {
    const px = Uint8Array.from([200, 180, 160, 255]), g = formGrade(Uint8Array.from(px));
    expect(g[0] + g[1] + g[2]).toBeLessThan(px[0] + px[1] + px[2]);
    expect(g[0] - g[2]).toBeGreaterThan(px[0] - px[2] - 1);
    expect(FORM_GRADE.value).toBeLessThan(1);
    const p = { W: 1, H: 1, rgba: px, url: 'data:x' };
    expect(urlOf(p, false, () => Buffer.alloc(0))).toBe('data:x');
  });

  it('draws the same backdrop on a gen-7 page, every painting keyed as form, its planet its own sky', async () => {
    const m = (era) => ({ kind: 'geocube', cube: { from: 'toy-hill', era }, show: 'path', seed: 1, trail: { backdrop: { landmark: 'keep', lake: true, planet: 'moon' } } });
    const built = {}, build = async (era) => (built[era] ??= (await resolveWorldScene({ ref: era, manifest: m(era) }, {})).payload);
    const keysOf = (P) => [...new Set(P.faces.filter((f) => /^(heromound|treeline|farthing):/.test(f.texture || '')).map((f) => f.texture))];
    const read = (k) => readHeroMoundKey(k) ?? readTreeLineKey(k) ?? readFarThingKey(k);
    const K7 = keysOf(await build('gen-7')), K6 = keysOf(await build('gen-6'));
    expect(K7.length).toBe(K6.length);
    for (const k of K7) if (!/planet/.test(k)) expect(read(k).form).toBe(true);
    for (const k of K6) if (!/planet/.test(k)) expect(read(k).form).toBe(false);
    expect((await build('gen-7')).faces.find((f) => /planet/.test(f.texture || '')).group).toBe('isekai:planet');
  }, 180000);

  it('is no structure the form stands in for, and its planet is sky the air leaves clear', () => {
    expect(farStructuresScript()).toContain('isekai:(mound|planet)');
    expect(atmosphereScript({ sigma: 0.01, keepSky: true, sky: 100, band: 50 })).toContain("'isekai:planet'");
  });
});

import { describe, it, expect } from 'vitest';
import { readPlate, paintPlate, PLATE_WORDS } from './story-plate.js';

// a slide's picture painted from words (game/flow-plates.js serves and exports it)
describe('a story plate (matte-paint/story-plate.js)', () => {
  it('reads its words, each defaulted, and says every fault', () => {
    const { plate } = readPlate({ hour: 'storm', far: 'citadel', glow: 'amber' });
    expect(plate).toMatchObject({ hour: 'storm', far: { kind: 'citadel', at: 0, size: 0.5, seed: 1 }, ranks: 2, ground: 'meadow', glow: 'amber', dragons: 0, crystal: false });
    expect(readPlate({ dragons: PLATE_WORDS.dragons + 1 }).errors.join()).toMatch(/dragons is 0 to/);
    expect(readPlate({ figure: { kind: 'knight' } }).errors.join()).toMatch(/figure is a silhouette/);
    expect(readPlate('dawn').errors.join()).toMatch(/painted picture in words/);
  });

  it('paints the same bytes from the same words; what it is told to hold changes the picture', () => {
    const P = (v) => paintPlate(readPlate(v).plate, { W: 96, H: 54 });
    const words = { hour: 'dusk', ranks: 1, far: { kind: 'tower', size: 0.4 }, figure: 'exile', dragons: 2 };
    const a = P(words), b = P(words);
    expect(Buffer.from(a.rgba).equals(Buffer.from(b.rgba))).toBe(true);
    // (opaque, every pixel: it is the whole picture)
    for (let i = 3; i < a.rgba.length; i += 4) expect(a.rgba[i]).toBe(255);
    expect(Buffer.from(P({ ...words, figure: undefined }).rgba).equals(Buffer.from(a.rgba))).toBe(false);
    // (the night darker than the day)
    const lum = (p) => { let t = 0; for (let i = 0; i < p.rgba.length; i += 4) t += p.rgba[i] + p.rgba[i + 1] + p.rgba[i + 2]; return t; };
    expect(lum(P({ hour: 'night', ranks: 0 }))).toBeLessThan(lum(P({ hour: 'day', ranks: 0 })));
  });
});

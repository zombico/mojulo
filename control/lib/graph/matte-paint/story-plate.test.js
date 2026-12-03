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

  it("names a character of the game in a silhouette's place; none named, the plate as it was", () => {
    expect(readPlate({ figure: { kind: 'exile', at: -0.2 } }).plate.figure).toEqual({ kind: 'exile', at: -0.2, size: 0.3 });
    expect(readPlate({ figure: { kind: 'exile', who: 'hero', wear: 'exile', view: 'back-three-quarter', ref: 'g-hero' } }).plate.figure).toEqual({ kind: 'exile', at: -0.4, size: 0.3, who: 'hero', wear: 'exile', view: 'back-three-quarter', ref: 'g-hero' });
    expect(readPlate({ crystal: { who: 'casval' } }).plate.crystal).toEqual({ who: 'casval' });
    expect(readPlate({ figure: { kind: 'guard', who: 'olric', wear: 'exile' } }).errors.join()).toMatch(/wear is one of the hero's/);
    expect(readPlate({ figure: { kind: 'guard', who: 'Hero!' } }).errors.join()).toMatch(/who is a character of the game/);
    expect(readPlate({ figure: { kind: 'guard', view: 'top' } }).errors.join()).toMatch(/view is one of/);
    expect(readPlate({ crystal: { who: 'casval', wear: 'x' } }).errors.join()).toMatch(/a crystal says who/);
  });

  it('lays a cut-out where the silhouette stood, the same bytes each time; the silhouette where it has none', () => {
    // (a cut-out: a red figure 10 by 30, its edge soft)
    const img = { width: 12, height: 32, data: new Uint8ClampedArray(12 * 32 * 4) };
    for (let y = 1; y < 31; y++) for (let x = 1; x < 11; x++) img.data.set([220, 30, 30, 255], (y * 12 + x) * 4);
    const plate = readPlate({ hour: 'day', figure: { kind: 'guard', at: 0, size: 0.5, who: 'hero', ref: 'g-hero' } }).plate;
    const a = paintPlate(plate, { W: 96, H: 54, cast: { figure: img } }), b = paintPlate(plate, { W: 96, H: 54, cast: { figure: img } }), sil = paintPlate(plate, { W: 96, H: 54 });
    expect(Buffer.from(a.rgba).equals(Buffer.from(b.rgba))).toBe(true);
    expect(Buffer.from(a.rgba).equals(Buffer.from(sil.rgba))).toBe(false);
    // (the figure's middle is the cut-out's red, where the silhouette is dark)
    const at = (p, x, y) => [...p.rgba.subarray((y * 96 + x) * 4, (y * 96 + x) * 4 + 3)];
    const mid = [48, Math.round(54 * 0.62)];
    const [r, g] = at(a, ...mid);
    expect(r).toBeGreaterThan(g * 2);
    expect(at(sil, ...mid)[0]).toBeLessThan(r);
    // (the crystal holds one too)
    const C = readPlate({ hour: 'night', crystal: { who: 'casval', ref: 'g-cast-casval' } }).plate;
    expect(Buffer.from(paintPlate(C, { W: 96, H: 54, cast: { crystal: img } }).rgba).equals(Buffer.from(paintPlate(C, { W: 96, H: 54 }).rgba))).toBe(false);
  });
});


import { describe, expect, it } from 'vitest';
import { characterLitPieces, derivedHighlight, hexLch, resolveCharacterLight, satinHairTones } from './station-loft-shade.js';

// A lock with two samples in the highlight band and a return in shadow.
const vertices = [[-.1, 1, .81], [.1, 1, .81], [0, 1, 1], [0, 1, 0], [0, -1, .81]];
const faces = [[0, 1, 2], [1, 0, 3], [0, 2, 4], [3, 0, 4]];
const mesh = {
  vertices, faces, groups: faces.map(() => 'Hair'),
  parts: { hairFringe2: { hairCrest: {} } },
  provenance: vertices.map((_, i) => ({ id: 'hairFringe2/v' + i, part: 'hairFringe2' })),
};
const normals = faces.map(t => t.map(i => [0, i === 4 ? -1 : 1, 0]));
const base = { Hair: '#eee4d4' };
function render(palette = base, options = {}) {
  const light = resolveCharacterLight({
    hero: { head: 'anime', animeStyleResolved: { cuts: {} } },
    recipe: { parts: { ...mesh.parts, face: { softContour: true } } },
    toon: { light: { toLight: [0, 1, 0], ...options } },
  });
  return characterLitPieces(mesh, { light, palette, normals });
}

describe('modern satin hair', () => {
  it('preserves ordered values and adapts the band to the rest silhouette', () => {
    for (const hex of ['#1b2037', '#eee4d4', '#bb5031', '#a998e7', '#949494']) {
      const { highlight, shade, width } = satinHairTones(hex, .65);
      expect(hexLch(highlight)[0]).toBeGreaterThan(hexLch(hex)[0]);
      expect(hexLch(shade)[0]).toBeLessThan(hexLch(hex)[0]);
      expect(width).toBeLessThan(satinHairTones(hex, 1.4).width);
    }
    expect(satinHairTones('#1b2037').width).toBeGreaterThan(satinHairTones(base.Hair).width);
    expect(satinHairTones('#bb5031').reflection).not.toBe(satinHairTones('#1b2037').reflection);
  });

  it('recovers the ivory highlight only on satin and keeps the split deterministic', () => {
    expect(derivedHighlight(base.Hair)).toBeNull();
    const pieces = render(), tones = satinHairTones(base.Hair);
    expect(new Set(pieces.map(p => p.fill))).toEqual(new Set([base.Hair, tones.shade, tones.highlight]));
    expect(render()).toEqual(pieces);
    expect(render(base, { highlight: false }).some(p => p.fill === tones.highlight)).toBe(false);
  });

  it('keeps generic ring lights and unlit hair out of the adaptive ramp', () => {
    const custom = { highlight: { Hair: { kind: 'ring', threshold: .25, band: [.1, .3] } } };
    expect(render(base, custom).some(p => p.fill === satinHairTones(base.Hair).highlight)).toBe(false);
    expect(new Set(render(base, { unlit: ['Hair'] }).map(p => p.fill))).toEqual(new Set([base.Hair]));
  });

  it('changes only corner colours when bounce is enabled', () => {
    const palette = { Hair: '#bb5031' };
    const a = render(palette), b = render(palette, { bounce: .9 });
    expect(b.map(p => p.refs)).toEqual(a.map(p => p.refs));
    expect(b.map(p => p.soft)).not.toEqual(a.map(p => p.soft));
  });

  it('honours each explicitly supplied colour independently', () => {
    const fills = (palette, options) => new Set(render(palette, options).map(p => p.fill));
    const own = { ...base, HairHighlight: '#fffabc' }, shade = { shade: { Hair: '#856c89' } };
    const tones = satinHairTones(base.Hair);
    expect(fills(own)).toEqual(new Set([base.Hair, tones.shade, own.HairHighlight]));
    expect(fills(base, shade)).toEqual(new Set([base.Hair, shade.shade.Hair, tones.highlight]));
    expect(fills(own, shade)).toEqual(new Set([base.Hair, shade.shade.Hair, own.HairHighlight]));
  });
});

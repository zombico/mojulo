import { describe, expect, it } from 'vitest';
import { inflateSync } from 'node:zlib';
import { heroRecord, normalizeHero, expandLayeredManifest, validateHeroSpec } from '../../mcp/tools/layered.js';
import { heroRemakeOps } from '../../mcp/tools/hero-mint.js';
import { animeHead } from './anime-head.js';
import { FACE_MARKS, resolveFaceMarks } from './anime-marks.js';
import { facePaintOf, faceAtlas, faceTexture } from './face-paint.js';
import { paintFaceRig } from './face-paint-rig.js';
import { compileLayered } from './station-loft.js';

const spec = { cast: 'female', head: 'anime', animeStyle: 'modern-anime' };
const marks = ['scar-eye-left', 'freckles', { motif: 'diamond', anchor: 'forehead', colour: '#b73852', scale: .8 }];
const paint = (faceMarks, extra = {}) => animeHead({ preset: 'female', hair: 'none', paint: true, faceMarks, ...extra }).parts.face.paint;

describe('anime face marks', () => {
  it('enables paint only when needed and preserves identity across remakes until cleared', () => {
    const hero = heroRecord({ ...spec, faceMarks: marks });
    expect(hero.painterly).toBe(true);
    expect(heroRecord({ ...spec, faceMarks: [] })).toEqual(heroRecord(spec));
    const patched = normalizeHero({ ...heroRecord(spec), faceMarks: marks });
    expect(patched.faceMarks).toEqual(hero.faceMarks);
    expect(patched.painterly).toBe(true);
    expect(normalizeHero({ ...patched, faceMarks: [] }).faceMarks).toBeUndefined();
    const remake = edits => heroRemakeOps({ spec: { ...spec, ...edits } }, { hero })[0].value;
    expect(remake({ hair: 'bob' }).faceMarks).toEqual(hero.faceMarks);
    expect(remake({ faceMarks: null }).faceMarks).toBeUndefined();
    expect(heroRecord({ ...spec, faceMarks: marks, painterly: { nose: {} } }).painterly).toEqual({ nose: {} });
  });
  it('rejects malformed entries and unsupported heads', () => {
    for (const item of ['unknown', null, { motif: 'dot', anchor: 'cheek', opacity: -1 },
      { motif: 'diamond', anchor: 'forehead', colour: 'red', scale: Infinity }])
      expect(validateHeroSpec({ ...spec, faceMarks: [item] }).join()).toContain('faceMarks[0]');
    expect(validateHeroSpec({ cast: 'male', faceMarks: marks }).join()).toContain('faceMarks');
    expect(resolveFaceMarks(FACE_MARKS)).toHaveLength(FACE_MARKS.length);
  });
  it('anchors to the neutral construction across expressions and follows eye spacing', () => {
    const rest = paint(marks);
    for (const expression of ['blink','smile','open']) expect(paint(marks, { expression }).marks).toEqual(rest.marks);
    expect(paint(marks, { face: { spacing: 1.07 } }).marks[0]).not.toEqual(rest.marks[0]);
    expect(paint(marks).layers).toEqual(paint(null).layers);
    expect(faceTexture(rest).key).not.toBe(faceTexture(paint(null)).key);
  });
  it('paints the exact same mark pixels on a cropped tile and the base', () => {
    const { marks } = paint('cheek-stripes');
    const rect = [60, 220, 390, 145];
    const atlas = faceAtlas({ layers: [], marks }, [{ layers: [], rect }]);
    const png = Buffer.from(atlas.url.split(',')[1], 'base64'), start = png.indexOf('IDAT') + 4;
    const rgb = inflateSync(png.subarray(start, start + png.readUInt32BE(start - 8)));
    const crop = ([x,y]) => Buffer.concat(Array.from({ length: rect[3] }, (_,row) => {
      const i = (y + row) * (atlas.w * 3 + 1) + 1 + x * 3;
      return rgb.subarray(i, i + rect[2] * 3);
    }));
    expect(crop(rect).includes(Buffer.from('ae2747','hex'))).toBe(true);
    expect(crop(rect).equals(crop(atlas.at[0]))).toBe(true);
  });
  it('keeps blink and mouth drawings on the marked, bespectacled hero', () => {
    const hero = heroRecord({ ...spec, faceMarks: marks, headgear: 'roundGlasses' });
    const m = expandLayeredManifest({ kind: 'layered', hero });
    const mesh = compileLayered(m.recipe);
    expect(m.recipe.parts.face.paint.marks).toHaveLength(5);
    const rig = paintFaceRig(m, mesh, facePaintOf(mesh, m.recipe.palette));
    expect(rig.targets).toContain('blinkDrawn100L');
    expect(rig.targets.some(t => t.startsWith('mouthDrawn'))).toBe(true);
  });
});

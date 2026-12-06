import { describe, it, expect } from 'vitest';
import { cubeInEra, stampMapEra, geocubeEraOf } from '../era/geocube.js';
import { stampGlyphEra } from '../gameworld/world.js';
import { gameStages } from '../gameworld/levels.js';

// A NEW GLYPH MAP IS DRAWN IN GEN-7, as a new geocube scene is: a map sketch's own cube, and a world's glyph level the
// style's geocube paints, read in the seventh generation where it names no era; a map already made keeps its render.
// And a map takes a scene's stage words (era/geocube.js SCENE_STAGE_WORDS), so its crowns reach its tiles.

const grid = { tile: 24, rows: ['# #'] };
const world = (glyphs = {}, style = { geocube: 'valley-morning' }) => ({ id: 'w', start: 'a', style, levels: { a: { glyphs: { ...grid, ...glyphs } } } });

describe('a new glyph map\'s era', () => {
  it('a cube read in an era: a preset as { from, era }, one naming its own kept', () => {
    expect(cubeInEra('island-noon', 'gen-7')).toEqual({ from: 'island-noon', era: 'gen-7' });
    expect(cubeInEra({ from: 'island-noon', snow: true }, 'gen-7')).toEqual({ from: 'island-noon', snow: true, era: 'gen-7' });
    const g6 = { from: 'island-noon', era: 'gen-6' };
    expect(cubeInEra(g6, 'gen-7')).toBe(g6);
  });

  it('a map sketch\'s cube stamped gen-7, its page\'s era; a kit\'s map, or a cube naming its era, untouched', () => {
    const m = stampMapEra({ kind: 'map', level: { geocube: 'valley-morning', grid } });
    expect(m.level.geocube).toEqual({ from: 'valley-morning', era: 'gen-7' });
    expect(geocubeEraOf(m)).toBe('gen-7');
    const kit = { kind: 'map', level: { kit: 'isekai-meadow', grid } };
    expect(stampMapEra(kit)).toBe(kit);
    const g6 = { kind: 'map', level: { geocube: { from: 'valley-morning', era: 'gen-6' }, grid } };
    expect(stampMapEra(g6)).toBe(g6);
    const scene = { kind: 'geocube', cube: 'valley-morning', show: 'room' };
    expect(stampMapEra(scene)).toBe(scene);
  });

  it('a world\'s glyph level new to it is stamped gen-7 where a geocube paints it; a held level keeps its own', () => {
    expect(stampGlyphEra(world()).levels.a.glyphs.era).toBe('gen-7');
    // (a kit's map, or a world no geocube paints: the meadow kit's, no cube to read)
    expect(stampGlyphEra(world({ kit: 'isekai-meadow' })).levels.a.glyphs.era).toBeUndefined();
    expect(stampGlyphEra(world({}, {})).levels.a.glyphs.era).toBeUndefined();
    // (a level the stored world holds keeps the render it was made in; re-sent whole without its era, it keeps the stored one)
    expect(stampGlyphEra(world(), world()).levels.a.glyphs.era).toBeUndefined();
    expect(stampGlyphEra(world(), world({ era: 'gen-6' })).levels.a.glyphs.era).toBe('gen-6');
    expect(stampGlyphEra(world({ era: 'gen-6' })).levels.a.glyphs.era).toBe('gen-6');
  });

  it('a glyph level\'s era reads the painting cube in it, its stage words handed on; one no cube paints refused', () => {
    const [S] = gameStages(world({ era: 'gen-7', crowns: 'realistic', wet: 0.3 }));
    expect(S.manifest.level.geocube).toMatchObject({ era: 'gen-7' });
    expect(S.manifest.level.era).toBeUndefined();
    expect(S.manifest.level).toMatchObject({ crowns: 'realistic', wet: 0.3 });
    expect(geocubeEraOf(S.manifest)).toBe('gen-7');
    // (without it, the cube as the style names it: the painted render)
    expect(gameStages(world())[0].manifest.level.geocube.era).toBeUndefined();
    expect(() => gameStages(world({ era: 'gen-9' }))).toThrow(/not an era/);
    expect(() => gameStages(world({ era: 'gen-7' }, {}))).toThrow(/glyphs\.era reads the cube/);
  });
});

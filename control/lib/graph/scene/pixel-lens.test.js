import { describe, it, expect } from 'vitest';
import { readPixelLook, isPixelLens, inkOf, pixelLensBlock, PIXEL_LENS_DEFAULTS } from './pixel-lens.js';
import { emitThreeWorld } from './scene-three.js';
import { readGameworld } from '../gameworld/world.js';
import { platformerGame } from '../gameworld/platformer-game.js';
import { solvePalette } from '../color-theorist/solve.js';
import { pixelPalette } from '../color-theorist/adapters.js';

// THE PIXEL LENS: the scale form keeps its meaning, the lens form is read whole with the community's defaults, a world
// with a palette hands the lens the theorist's ramps, and the page carries the lens only when it is asked for.
const ENT = [{ id: 'hero', body: { type: 'box' }, rule: { type: 'walk' }, transform: { pos: [0, 0, 0], heading: 0 } }];
const moduleOf = (P) => P.slice(P.indexOf('<script type="module">') + 22, P.lastIndexOf('</script>'));
const parses = (P) => () => new Function(moduleOf(P).replace(/^\s*import [^;]+;/gm, '').replace(/await /g, ''));

describe('readPixelLook', () => {
  it('the scale form as before: true is 4, 2 to 8 themselves', () => {
    expect(readPixelLook(true)).toBe(4);
    expect(readPixelLook(2)).toBe(2);
    expect(readPixelLook(8)).toBe(8);
    for (const bad of [1, 9, 2.5, 'big', null, false]) expect(() => readPixelLook(bad)).toThrow(/true, 2 to 8/);
  });

  it('the lens: {} is 320×180, 32 colours read from the level, outlined, the camera in whole pixels', () => {
    expect(readPixelLook({})).toEqual({ lines: 180, colors: 32, palette: 'auto', outline: true, snap: true });
    expect(isPixelLens(readPixelLook({}))).toBe(true);
    expect(isPixelLens(readPixelLook(4))).toBe(false);
    expect(readPixelLook({ lines: 240, outline: false })).toMatchObject({ lines: 240, outline: false, snap: true });
  });

  it('a palette of its own sets the size; over its size, an unknown key, or a bad value is refused', () => {
    expect(readPixelLook({ palette: ['#000000', '#FFFFFF', '#ff0000'] })).toMatchObject({ colors: 3, palette: ['#000000', '#ffffff', '#ff0000'] });
    expect(() => readPixelLook({ palette: ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff'], colors: 4 })).toThrow(/over its 4/);
    expect(() => readPixelLook({ dither: true })).toThrow(/not part of the pixel lens/);
    expect(() => readPixelLook({ lines: 100 })).toThrow(/120 to 360/);
    expect(() => readPixelLook({ colors: 62 })).toThrow(/4 to 61/);
    expect(() => readPixelLook({ palette: ['red'] })).toThrow(/'world'.*or 2 to 61/);
    expect(() => readPixelLook({ snap: 'yes' })).toThrow(/true or false/);
  });

  it('the ink is the palette\'s darkest colour', () => {
    expect(inkOf(['#e0d0a0', '#203048', '#806040'])).toBe('#203048');
  });
});

describe('the lens in a gameworld', () => {
  const words = platformerGame({ pole: 'galaxy-boy' }).words;
  const world = (style) => readGameworld({ id: 'px', name: 'Px', ...words, style: { ...words.style, ...style } });

  it('the scale form reads as it did', () => {
    expect(world({ pixel: true }).style.pixel).toBe(4);
    expect(world({ pixel: 3 }).style.pixel).toBe(3);
  });

  it('palette \'world\': the theorist\'s ramps of the world\'s palette at the lens\'s size, in the recipe', () => {
    const spec = { heat: 0.3, weight: 0, activity: 0.4, seed: 3 };
    const W = world({ palette: spec, pixel: { palette: 'world' } });
    expect(W.style.pixel.palette).toEqual(pixelPalette(solvePalette(spec), 32));
    expect(W.style.pixel.palette).toHaveLength(32);
    expect(world({ palette: spec, pixel: { palette: 'world', colors: 20 } }).style.pixel.palette).toHaveLength(20);
    // (by default the lens reads what the level draws, palette or none: a level need not wear the world's palette)
    expect(world({ palette: spec, pixel: {} }).style.pixel.palette).toBe('auto');
    expect(() => world({ pixel: { palette: 'world' } })).toThrow(/give style.palette/);
  });
});

describe('the lens on the page', () => {
  const page = (o = {}) => emitThreeWorld({ faces: [], entities: ENT, ...o });

  it('absent, or the scale form: no lens bytes', () => {
    for (const P of [page(), page({ pixel: { scale: 3 } })]) expect(P).not.toContain('__mojPixel');
    expect(page({ pixel: { scale: 3 } })).toContain('renderer.setPixelRatio(1 / 3)');
  });

  it('the lens: its block, the bodies exposed for the outline, no pixel budget, and the module parses', () => {
    const P = page({ pixel: { lens: readPixelLook({}), scale: 4 } });
    expect(P).toContain('window.__mojPixel');
    expect(P).toContain('bodies: __bodies');
    expect(P).not.toContain('__budget');
    expect(P).not.toContain('renderer.setPixelRatio(1 / 4)');
    expect(parses(P)).not.toThrow();
  });

  it('a fixed palette is set at load; the auto palette is read on its frames; outline and snap drop their code when off', () => {
    const fixed = pixelLensBlock({ palette: ['#000000', '#ffffff'], outline: false, snap: false });
    expect(fixed).toContain('__pxSetPalette(__pxL.palette);');
    expect(fixed).not.toContain('__pxRead');
    expect(fixed).not.toContain('__pxMaskMat; c.layers');
    expect(fixed).not.toContain('extractBasis');
    const auto = pixelLensBlock(PIXEL_LENS_DEFAULTS);
    expect(auto).toContain('__pxReads < 2 && __pxL.frames >= __pxNext');
    expect(auto).toContain('extractBasis');
  });
});

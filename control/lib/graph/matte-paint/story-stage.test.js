import { describe, it, expect } from 'vitest';
import { solveCamera, stagePicture } from './story-stage.js';
import { STORY_CUBE, STORY_STAGES } from './story-cube.js';
import { readGeocube } from '../era/geocube.js';

// a story plate's stage: the storybook cube shot with the slide's character in it (the shot itself is the browser's;
// here the camera it is shot from, and the cube it is built of)
describe('a story plate\'s stage (matte-paint/story-stage.js)', () => {
  it('solves the camera that stands the character with its feet and its head where the plate asks, the horizon on the plate\'s', () => {
    const W = 960, H = 540, vfov = 30, feet = [300, 450], height = 220, figH = 1.6;
    const { d, e, lateral, pitch, f } = solveCamera({ W, H, vfov, feet, height, figH });
    // (a point `down` below the eye and `ahead` in front of it, seen by a camera pitched up: its row)
    const row = (down, ahead) => H / 2 + f * Math.tan(Math.atan2(down, ahead) + pitch);
    expect(row(0, 1)).toBeCloseTo(H * 0.6, 6);
    expect(row(e, d)).toBeCloseTo(feet[1], 6);
    expect(row(e - figH, d)).toBeCloseTo(feet[1] - height, 6);
    expect(W / 2 + (lateral * f) / d).toBeCloseTo(feet[0], 6);
    // (taller in the picture, nearer)
    expect(solveCamera({ W, H, vfov, feet, height: height * 2, figH }).d).toBeLessThan(d);
  });

  it('is built of a cube the geocube reads, each stage one of its domains; a plate with none has none, no browser asked', async () => {
    const cube = readGeocube(STORY_CUBE);
    for (const S of Object.values(STORY_STAGES)) expect(Object.keys(cube.domains)).toContain(S.domain);
    // (a stage in its own colours, the dungeon's stone, still a cube)
    for (const S of Object.values(STORY_STAGES)) if (S.colour) expect(() => readGeocube({ ...STORY_CUBE, colour: { ...STORY_CUBE.colour, ...S.colour } })).not.toThrow();
    const asked = [];
    expect(await stagePicture({ hour: 'day' }, { getSketch: (r) => asked.push(r) })).toEqual({ stage: null, says: [] });
    expect(asked).toEqual([]);
  });
});

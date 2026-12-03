import { describe, it, expect } from 'vitest';
import { plateCast } from './story-plate-cast.js';
import { readPlate } from './story-plate.js';

// a plate's cast cut out of the game's own figures (the capture itself is the start screen's, front-plates.js; here the
// ways it falls back to the silhouettes, with no browser asked for)
describe('a story plate\'s cast (matte-paint/story-plate-cast.js)', () => {
  it('cuts out none for a plate that names none; a character with no sketch yet is said, its silhouette left standing', async () => {
    const asked = [];
    const getSketch = (r) => { asked.push(r); return null; };
    expect(await plateCast(readPlate({ hour: 'day', figure: 'guard' }).plate, { getSketch })).toEqual({ cast: {}, says: [] });
    expect(asked).toEqual([]);
    const named = readPlate({ hour: 'night', figure: { kind: 'exile', who: 'hero', ref: 'g-hero' }, crystal: { who: 'casval', ref: 'g-cast-casval' } }).plate;
    const { cast, says } = await plateCast(named, { getSketch });
    expect(cast).toEqual({});
    expect(asked).toEqual(['g-hero', 'g-cast-casval']);
    expect(says.join(' ')).toMatch(/plate\.figure: no sketch 'g-hero'.*silhouette stands.*plate\.crystal: no sketch 'g-cast-casval'/);
  });
});

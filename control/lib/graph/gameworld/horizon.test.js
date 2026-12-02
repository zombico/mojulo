import { describe, it, expect } from 'vitest';
import { gameStages } from './levels.js';
import { landmarkOfPlace, readBackdrop } from '../matte-paint/backdrop.js';

// A WORLD'S PAINTED HORIZON (style.horizon, matte-paint/backdrop.js): the backdrop behind every trail, and a landmark
// 'ahead' the place the walk leads to, painted past the trail's exit.
const world = (next, horizon = { landmark: 'ahead' }) => ({ id: 'w', start: 'road', style: { horizon }, levels: { road: { walk: { nodes: { t: { trail: true } } } }, [next]: { building: { use: next } } } });

describe('a world\'s painted horizon (style.horizon)', () => {
  it('lays its backdrop on every trail stage, and on nothing else', () => {
    const S = gameStages(world('keep', true));
    expect(S.find((s) => s.section === 'trail').manifest.trail.backdrop).toBe(true);
    expect(S.filter((s) => s.section !== 'trail').every((s) => s.manifest?.trail?.backdrop === undefined)).toBe(true);
    expect(() => gameStages(world('keep', { peaks: 9 }))).toThrow(/horizon\.peaks/);
  });

  it('paints the place the walk leads to past the trail\'s exit: a keep for a castle, a ruin for a crypt, a tower else', () => {
    for (const [use, kind] of [['keep', 'keep'], ['crypt', 'ruin'], ['temple', 'tower']]) {
      expect(gameStages(world(use))[0].manifest.trail.backdrop.landmark).toEqual({ kind, at: 'exit' });
      expect(landmarkOfPlace(use)).toBe(kind);
    }
    // (unresolved, a stage alone: a tower at its exit)
    expect(readBackdrop({ landmark: 'ahead' }).landmark).toEqual({ kind: 'tower', at: 'exit' });
    expect(readBackdrop({ landmark: 'keep' }).landmark).toEqual({ kind: 'keep', at: 'side' });
  });
});

describe('a glyph map\'s painted backdrop (level/grid-scene.js)', () => {
  it('a world\'s horizon reaches its maps, a map\'s own words over it', async () => {
    const W = (glyphs) => ({ id: 'w', start: 'a', style: { horizon: { peaks: 2 } }, levels: { a: { glyphs: { tile: 24, rows: ['# # #'], ...glyphs } } } });
    expect(gameStages(W({}))[0].manifest.level.backdrop).toEqual({ peaks: 2 });
    expect(gameStages(W({ backdrop: { peaks: 4 } }))[0].manifest.level.backdrop).toEqual({ peaks: 4 });
  });

  it('is aimed at the map\'s goal, its \'ahead\' landmark only where the goal lies past the page', async () => {
    const { mapBackdrop } = await import('../level/grid-scene.js');
    const { readGrid } = await import('../level/grid.js');
    const G = readGrid({ tile: 24, rows: ['h # #', '. . #', '. . #'], key: { h: { use: 'keep', goal: true } } }, 'grid');
    const M = mapBackdrop(G, { backdrop: { landmark: 'ahead' } }, null, 3);
    // (from the walk's start, the far corner's way end, toward the keep at the top left: ahead is up and to the left)
    expect(M.frame.u[0]).toBeLessThan(0);
    expect(M.frame.u[1]).toBeGreaterThan(0);
    expect(M.words.landmark).toBe(false);
    expect(mapBackdrop(G, {}, null, 3)).toBeNull();
    // (a zone whose page leaves the goal off: the goal's place painted toward it)
    const Z = { box: [24, -72, 72, -24], built: new Set(['1,2', '2,2']) };
    expect(mapBackdrop(G, { backdrop: { landmark: 'ahead' } }, Z, 3).words.landmark).toEqual({ kind: 'keep', at: 'exit' });
  });
});

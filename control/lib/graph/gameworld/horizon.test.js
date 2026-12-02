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

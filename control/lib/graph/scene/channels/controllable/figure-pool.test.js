import { describe, it, expect } from 'vitest';
import { poolFigureBuffers } from './index.js';

// a buffer the size the pool takes (256 characters and over)
const buf = (c) => c.repeat(300);
describe('the figure pool: a buffer two figures share is emitted once', () => {
  it('pools what figures share, and a bank with nothing shared as it came', () => {
    const F = { a: { pos: buf('A'), clip: buf('C') }, b: { pos: buf('B'), clip: buf('C') } };
    const P = poolFigureBuffers(F);
    expect(P.pool).toEqual([buf('C')]);
    expect(P.fig.a).toEqual({ pos: buf('A'), clip: { __p: 0 } });
    expect(poolFigureBuffers({ a: { pos: buf('A') } })).toEqual({ fig: { a: { pos: buf('A') } }, pool: [] });
  });
  it('a skin\'s own buffers stay in its figures, never in the pool every page fetches; what the hero shares with it is pooled', () => {
    // (the hero's drawn and sheathed share the body and the clips; the skin's two share its clothes)
    const F = { hero: { body: buf('B'), clip: buf('C') }, 'hero-sheathed': { body: buf('B'), clip: buf('C') },
      'hero~fur': { body: buf('B'), coat: buf('F'), clip: buf('C') }, 'hero-sheathed~fur': { body: buf('B'), coat: buf('F'), clip: buf('C') } };
    const P = poolFigureBuffers(F);
    expect(P.pool.sort()).toEqual([buf('B'), buf('C')].sort());
    expect(P.fig['hero~fur'].coat).toBe(buf('F'));
    expect(P.fig['hero-sheathed~fur'].coat).toBe(buf('F'));
  });
});

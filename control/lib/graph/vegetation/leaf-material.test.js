import { describe, expect, it } from 'vitest';
import { SPECIES } from './species.js';
import { leafCards, leafKind, leafNames } from './leaf-material.js';

describe('broadleaf materials', () => {
  const wood = { kind: 'wood' }, base = [0, 0, .25], tip = [0, 0, 1.25];
  const pair = [wood, ...[[base, [-.28, 0, .65], tip], [base, tip, [.28, 0, .65]]]
    .map(p => ({ kind: 'leaf', p, c: [80, 110, 40] }))];
  it.each(leafNames)('%s preserves triangle count and puts the petiole on the twig', name => {
    expect(SPECIES[name].kind).toBe('tree');
    const cards = leafCards(pair, name);
    expect(cards).toHaveLength(pair.length);
    expect(cards[0]).toBe(wood);
    expect(cards[1].p[0].map((v, i) => (v + cards[1].p[1][i]) / 2)).toEqual([0, 0, 0]);
    expect(cards[1].material).toBe(leafKind(name));
    expect(cards[1].pigment).toBe(cards[2].pigment);
    expect(leafCards(pair, name)).toEqual(cards);
  });
  it('uses distinct float32 material IDs below the grass threshold', () => {
    const ids = Float32Array.from(leafNames, leafKind);
    expect(new Set(ids).size).toBe(leafNames.length);
    expect(Math.max(...ids)).toBeLessThan(1.49);
    expect(() => leafKind('unknown')).toThrow();
    expect(() => leafCards(pair.slice(0, 2))).toThrow();
  });
});

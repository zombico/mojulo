import { describe, it, expect } from 'vitest';
import { STRUCK, struckOf, struckBody, struckMoves } from './struck.js';
import { POLES } from './feel/cards.js';

// a game on a feel whose card says `hit.struck` (the Fable of Artesia's), and one on a card that does not
const struckFeel = Object.keys(POLES).find((k) => POLES[k]?.set?.hit?.struck);
const plainFeel = Object.keys(POLES).find((k) => !POLES[k]?.set?.hit?.struck);

describe('struck: a foe shows the blow that lands on it', () => {
  it('reads its card: the default flash, wash and jolt for `true`; nothing for a card that does not say it', () => {
    expect(struckFeel).toBeTruthy();
    expect(struckOf({ feel: struckFeel })).toEqual({ tint: STRUCK.tint, wash: STRUCK.wash, jolt: { ...STRUCK.jolt } });
    expect(struckOf({ feel: plainFeel })).toBeNull();
    expect(struckOf({})).toBeNull();
    expect(struckBody({ feel: plainFeel })).toEqual({});
  });
  it("a foe's body takes the flash, the wash and the jolt", () => {
    expect(struckBody({ feel: struckFeel })).toEqual({ hitTint: STRUCK.tint, hitWash: STRUCK.wash, jolt: { ...STRUCK.jolt } });
  });
  it('a struck foe reels on the hit, not its broken guard; a figure with no own moves is as it was', () => {
    const fig = { heroRef: 'x', moves: { stagger: 'stagger', topple: 'knockedOutDown' } };
    expect(struckMoves({ feel: struckFeel }, fig).moves).toEqual({ stagger: 'hitHigh', topple: 'knockedOutDown' });
    expect(struckMoves({ feel: plainFeel }, fig)).toBe(fig);
    const lib = { library: 'quaternius-ual', clips: {} };
    expect(struckMoves({ feel: struckFeel }, lib)).toBe(lib);
  });
});

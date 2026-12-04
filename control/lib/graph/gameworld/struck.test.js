import { describe, it, expect } from 'vitest';
import { STRUCK, HERO_EGG, struckOf, struckBody, struckMoves, solidOf, foeCollide, solidFoe } from './struck.js';
import { solidHero } from './levels.js';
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

describe('solid: the hero never walks through a foe', () => {
  const solidFeel = Object.keys(POLES).find((k) => POLES[k]?.set?.ground?.solid === true);
  const looseFeel = Object.keys(POLES).find((k) => POLES[k]?.set?.ground?.solid !== true);
  const foe = (body = {}) => ({ id: 'f', rule: { type: 'ai', collideRadius: 0.3 }, body: { egg: { a: 0.35, c: 0.5, cz: 0.5 }, ...body } });
  const hero = { id: 'hero', pilotable: true, rule: { type: 'platform' }, body: { type: 'figure-rig' } };
  it('reads its card; a standing egg off a foe\'s own collision words', () => {
    expect(solidFeel).toBeTruthy();
    expect(solidOf({ feel: solidFeel })).toBe(true);
    expect(solidOf({ feel: looseFeel })).toBe(false);
    expect(foeCollide(0.3, 1.1)).toEqual({ a: 0.3, c: 0.55, cz: 0.55, ground: true });
  });
  it('a foe stood without the game\'s words takes them; one stood with its own keeps them', () => {
    expect(solidFoe({ feel: solidFeel }, foe()).body.collide).toEqual({ a: 0.3, c: 0.5, cz: 0.5, ground: true });
    const own = foe({ collide: { a: 1, c: 1 } });
    expect(solidFoe({ feel: solidFeel }, own).body.collide).toEqual({ a: 1, c: 1 });
    expect(solidFoe({ feel: looseFeel }, foe()).body.collide).toBeUndefined();
  });
  it('the hero is solid where a foe is, and only there', () => {
    const G = { feel: solidFeel }, F = solidFoe(G, foe());
    expect(solidHero(G, { entities: [hero, F] }).entities[0].body.collide).toEqual({ ...HERO_EGG });
    const none = { entities: [hero, foe()] };
    expect(solidHero(G, none)).toBe(none);
    const loose = { entities: [hero, F] };
    expect(solidHero({ feel: looseFeel }, loose)).toBe(loose);
  });
});

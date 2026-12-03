import { describe, it, expect } from 'vitest';
import { flowPlates, withFlowPlates, castPlates } from './flow-plates.js';
import { readFlow, readSlides } from './flow.js';

// a story slide painted from words: the flow keeps the words, the address is found when the game is served or exported
const flow = (slides) => ({ start: 'opening', steps: { opening: { kind: 'cinematic', slides, next: 'title' }, title: { kind: 'screen', screen: 'title', on: { play: '$first' } }, play: { kind: 'level', level: '$any', on: { won: 'title', lost: 'title' } } } });

describe('a story slide painted from words', () => {
  it('is read as a slide may say it: a plate checked by its words', () => {
    expect(readSlides([{ say: 'Ceres.', plate: { hour: 'dawn', far: { kind: 'citadel', at: 0.2 }, dragons: 3 } }])).toEqual([]);
    expect(readSlides([{ say: 'Ceres.', plate: { hour: 'noonish' } }]).join()).toMatch(/hour is one of/);
    expect(readSlides([{ say: 'Ceres.', plate: { far: 'castle' } }]).join()).toMatch(/far is a far thing/);
    expect(readSlides([{ say: 'Ceres.', plate: { colour: 'red' } }]).join()).toMatch(/a plate says/);
    expect(readSlides([{ say: 'Ceres.', picture: 'x' }]).join()).toMatch(/a slide is \{ say, art\?, plate\? \}/);
    expect(readFlow(flow([{ say: 'Ceres.', plate: { hour: 'night', crystal: true } }]), { levels: ['run-1'] })).toEqual([]);
  });

  it('is pointed at its picture; a slide with its own art keeps it, and a game with none is the same object', () => {
    const m = { kind: 'game', flow: flow([{ say: 'a', plate: { hour: 'day' } }, { say: 'b' }, { say: 'c', art: 'mine.png', plate: { hour: 'dusk' } }]) };
    expect(flowPlates(m.flow)).toEqual([{ step: 'opening', i: 0, plate: { hour: 'day' } }]);
    const out = withFlowPlates(m, (step, i) => `assets/story/${step}-${i + 1}.png`);
    expect(out.flow.steps.opening.slides.map((x) => x.art)).toEqual(['assets/story/opening-1.png', undefined, 'mine.png']);
    // (the recipe untouched: the shell's copy carries the address)
    expect(m.flow.steps.opening.slides[0].art).toBeUndefined();
    const none = { kind: 'game', flow: flow([{ say: 'a' }]) };
    expect(withFlowPlates(none, () => 'x')).toBe(none);
  });

  it('settles the characters a plate names to the sketches the game made of them; none named, the same flow', () => {
    const F = flow([{ say: 'Her post.', plate: { figure: { kind: 'guard', who: 'hero' } } }, { say: 'Away.', plate: { figure: { kind: 'exile', who: 'hero', wear: 'exile' }, crystal: { who: 'casval' } } }, { say: 'Ceres.', plate: { hour: 'day' } }]);
    const refOf = (who, wear) => ({ hero: 'g-hero', 'hero/exile': 'g-hero-skin-exile', casval: 'g-cast-casval' })[wear ? `${who}/${wear}` : who] ?? null;
    const out = castPlates(F, refOf), [a, b, c] = out.steps.opening.slides;
    expect(a.plate.figure).toEqual({ kind: 'guard', who: 'hero', ref: 'g-hero' });
    expect(b.plate.figure.ref).toBe('g-hero-skin-exile'); expect(b.plate.crystal).toEqual({ who: 'casval', ref: 'g-cast-casval' });
    expect(c).toBe(F.steps.opening.slides[2]);
    expect(readFlow(out, { levels: ['run-1'] })).toEqual([]);
    // (none made: as it was)
    expect(castPlates(F, () => null)).toBe(F);
    const plain = flow([{ say: 'Ceres.', plate: { hour: 'day' } }]);
    expect(castPlates(plain, refOf)).toBe(plain);
  });
});


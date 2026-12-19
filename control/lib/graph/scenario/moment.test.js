import { describe, it, expect } from 'vitest';

import { MEADOWMARK_HERO } from '../gameworld/examples.js';
import { readGameworld } from '../gameworld/world.js';
import { storyReport } from '../gameworld/runner.js';
import { gameStages, stageEnds, stageSpots, stageLane } from '../gameworld/levels.js';
import { bindStory } from '../gameworld/story.js';
import { reviewParts } from '../gameworld/review.js';
import { gameworldBibleHtml } from '../gameworld/bible-html.js';

// THE MOMENT'S BRIEF (moment.js): a game's story moment with the person's notes and no beats is to write. It is placed
// as the others are and laid nowhere, and the story's report carries the brief it is written from.
const { review, ...base } = MEADOWMARK_HERO;
const HERO_SHEET = ['walked here from the coast', { says: 'wants the road open before winter', kind: 'want' }, { says: 'answers a question with a question', kind: 'speech' }];
const MAYOR_SHEET = [{ says: 'shut the road herself', kind: 'secret' }, { says: 'wants the town to think it was the guild', kind: 'want' }, { says: 'never finishes a sentence she dislikes', kind: 'speech' }, 'keeps bees', 'lost a brother on that road', 'counts the carts each morning', 'was a ferryman\'s daughter'];
const W = (story, extra = {}) => ({
  ...base,
  characters: { ...base.characters, hero: { ...base.characters.hero, sheet: HERO_SHEET }, cast: { mayor: { name: 'Mayor Ilse', actor: { register: 'anchor' }, sheet: MAYOR_SHEET }, guard: {} } },
  levels: { gate: { name: 'The gate', seed: 8, walk: { nodes: { path: { trail: true } } } }, cave: { name: 'The cave', seed: 8, walk: { nodes: { mouth: { trail: true } } } } },
  links: [{ from: 'gate', to: 'cave' }],
  story, ...extra,
});
const WELCOME = { id: 'welcome', who: ['mayor'], where: { level: 'gate', place: 'pocket' }, when: { reach: true }, sets: ['met-mayor'], notes: 'The mayor meets the hero at the gate and lies about why the road is shut.' };
const TALK = { id: 'talk', who: ['mayor'], where: { level: 'gate', place: 'pocket' }, when: { on: 'bell' }, if: [{ flag: 'met-mayor' }], beats: [{ script: 'MAYOR: The road is shut.\nHERO: Since when?\nMAYOR: Since I said so.' }] };
const LAYOUT = { stageEnds, stageSpots, stageLane };

describe('a moment to write', () => {
  it('is kept apart from the story that is laid: placed, and laid nowhere', () => {
    const world = W([WELCOME, TALK]), G = readGameworld(world);
    expect(G.story.map((m) => m.id)).toEqual(['talk']);
    expect(G.toWrite.map((m) => m.id)).toEqual(['welcome']);
    const b = bindStory(G, gameStages(world), { layout: LAYOUT });
    expect(b.bound.map((x) => x.id)).toEqual(['talk']);
    expect(b.byStage['gate/path'].scenes.map((s) => s.id)).toEqual(['talk']);
    expect(b.open).toEqual([{ id: 'welcome', level: 'gate', node: 'path', place: 'pocket', places: expect.arrayContaining(['start', 'exit', 'pocket']), stands: { mayor: 'pocket' } }]);
    // a story with none to write reads as it always did
    const plain = readGameworld(W([TALK])), pb = bindStory(plain, gameStages(W([TALK])), { layout: LAYOUT });
    expect('toWrite' in plain).toBe(false);
    expect('open' in pb || 'acted' in pb).toBe(false);
    expect(pb.byStage).toEqual(b.byStage);
  });

  it('teaches its shape', () => {
    const bad = (m) => () => readGameworld(W([{ ...WELCOME, ...m }]));
    expect(bad({ notes: undefined })).toThrow(/has beats, or notes: what happens, for a moment still to write/);
    expect(bad({ control: 'all' })).toThrow(/control: notes \| beats \| words/);
    expect(bad({ block: { weight: 2 } })).toThrow(/block\.weight shares out a film's running time: a game has none/);
    expect(bad({ block: { shows: { mayor: [9] } } })).toThrow(/mayor's sheet has 7 points \(not 9\)/);
    expect(bad({ block: { shows: { guard: [1] } } })).toThrow(/'guard' is not in this scene \(hero, mayor\)/);
    expect(bad({ who: ['guard'], block: { shows: { guard: [1] } } })).toThrow(/guard has no sheet yet \(characters\.cast\.guard\.sheet\)/);
    expect(() => readGameworld(W([{ id: 'intro', when: { slot: 'opening' }, slides: [{ say: 'Once.' }], notes: 'x' }]))).toThrow(/notes is for a moment written as a scene/);
    // its when, its conditions and its flags are read now, though it has no beats yet
    expect(bad({ when: { reach: 99 } })).toThrow(/when\.reach is true \(4 m\) or metres up to 30/);
  });

  it('one that cannot be placed says why, and has no brief', () => {
    const r = storyReport(W([{ ...WELCOME, where: { level: 'tower' } }]));
    expect(r.unplaced).toEqual([{ id: 'welcome', why: expect.stringMatching(/no level 'tower'/) }]);
    expect(r.write).toBeUndefined();
  });

  it('counts for the quests: a flag it will set is not unset', () => {
    const quests = [{ id: 'road', steps: [{ done: 'met-mayor', moments: ['welcome'] }] }];
    expect(storyReport(W([WELCOME], { quests })).unset).toEqual([]);
  });
});

describe('the brief a moment is written from', () => {
  const world = W([
    { ...WELCOME, block: { shows: { mayor: [1] }, seconds: 30 } },
    { id: 'gossip', who: ['guard'], where: { level: 'gate' }, when: { start: true }, if: [{ flag: 'met-mayor' }], notes: 'The guard lets slip who gave the order.', control: 'beats' },
    { id: 'theirs', where: { level: 'cave' }, when: { start: true }, notes: 'The hero talks to the dark.', control: 'words' },
    TALK,
  ]);
  const r = storyReport(world), D = r.write[0].doctor;

  it('the first to write carries the whole brief; the others what their block waits on', () => {
    expect(r.write.map((w) => [w.moment, w.step])).toEqual([['welcome', 'write'], ['gossip', 'settle'], ['theirs', 'theirs']]);
    expect(r.write[1]).toMatchObject({ open: ['in', 'turn', 'out'] });
    expect(r.write[1].try).toMatch(/on their yes, and not before: design_game\(\{ ref, patch: \[\{ op: 'set', path: '\/story\/1\/block'.*agreed: true/);
    expect(r.write[2].try).toMatch(/the lines are the person's/);
    expect(D).toMatchObject({ moment: 'welcome', notes: WELCOME.notes, control: 'notes', step: 'write', block: {}, open: ['in', 'turn', 'out'] });
    expect(D.try).toMatch(/design_game\(\{ ref, patch: \[\{ op: 'set', path: '\/story\/0\/block'.*path: '\/story\/0\/beats', value: \[\{ script:/);
    expect(D.says).toMatch(/The player is HERO: what they decide is a choice between two scripts/);
    expect(storyReport(world)).toEqual(r);   // the same world, the same brief
  });

  it('holds where it happens, what starts it and the names a move may go to', () => {
    expect(D.where).toMatchObject({ level: 'gate', stage: 'path', place: 'pocket', starts: 'as the hero comes within 4 m of its place (pocket)', stands: { mayor: 'pocket' } });
    expect(D.where.marks).toEqual(expect.arrayContaining(['start', 'exit', 'pocket']));
    expect(D.camera.style).toBe('classical');
    expect(D.camera.writes.at(-1)).toMatch(/leaves the moment unplaced: this stage's places are .*pocket/);
    expect(D.camera.faces).toContain('worried');
  });

  it('shows each part a few points of its sheet: the ones the block names, the hero\'s too, a secret only where named', () => {
    const [hero, mayor] = D.parts;
    expect(hero).toMatchObject({ who: 'hero', holds: 0 });
    expect(hero.shows.map((p) => p.n)).toEqual([1, 2, 3]);
    expect(mayor).toMatchObject({ who: 'mayor', name: 'Mayor Ilse', register: 'anchor' });
    expect(mayor.shows.find((p) => p.n === 1)).toMatchObject({ kind: 'secret', named: true });
    expect(mayor.holds).toBe(MAYOR_SHEET.length - mayor.shows.length);
    expect(mayor.holds).toBeGreaterThan(0);
    // a part with no sheet is told where to write one
    const g = storyReport(W([{ ...WELCOME, who: ['guard'] }])).write[0].doctor.parts[1];
    expect(g.sheet).toMatch(/none: write guard's points first .*path: '\/characters\/cast\/guard\/sheet'/);
  });

  it('is joined by flags: what it sets, and the moments that wait on it, with the lines a written one begins on', () => {
    expect(D.before).toBeUndefined();
    expect(D.after.sets).toEqual(['met-mayor']);
    expect(D.after.to).toEqual([
      { id: 'talk', needs: ['met-mayor'], begins: ['MAYOR: The road is shut.', 'HERO: Since when?', 'MAYOR: Since I said so.'] },
      { id: 'gossip', needs: ['met-mayor'], notes: 'The guard lets slip who gave the order.' },
    ]);
    // and from the other side: the moment that sets what this one waits on, by its out
    const after = storyReport(W([{ ...WELCOME, block: { in: 'a', turn: 'b', out: 'She is hiding it.' }, beats: [{ script: 'MAYOR: Go home.' }] }, { id: 'gossip', who: ['guard'], where: { level: 'gate' }, when: { start: true }, if: [{ flag: 'met-mayor' }], notes: 'x' }])).write[0].doctor;
    expect(after.before).toEqual({ needs: ['met-mayor'], from: [{ id: 'welcome', sets: ['met-mayor'], notes: WELCOME.notes, out: 'She is hiding it.', ends: ['MAYOR: Go home.'] }] });
  });

  it('solves the block\'s seconds on this cast\'s clock, and says a line also waits for the press', () => {
    expect(D.budget).toMatchObject({ seconds: 30, from: 'seconds' });
    expect(D.budget.words).toBeGreaterThan(20);
    expect(D.budget.says).toMatch(/In play a line also holds for the player's press, so this is the least it runs\.$/);
    expect(storyReport(W([WELCOME])).write[0].doctor.budget).toBeUndefined();
  });
});

describe('a written moment with a block', () => {
  const FORK = { ...WELCOME, notes: undefined, beats: [
    { script: 'MAYOR: The road is shut.\nHERO: Since when?' },
    { choose: { who: 'mayor', say: 'Will you stay?', options: [{ say: 'I will.', beats: [{ script: 'MAYOR: Good.' }] }, { say: 'No.', beats: [{ script: 'MAYOR: Then mind the bees.\nHERO: The bees?\nMAYOR: Mind them.' }] }] } },
  ] };
  const told = (block, control) => storyReport(W([{ ...FORK, block, ...(control ? { control } : {}) }]));

  it('is counted against its budget on its longest way through its answers', () => {
    const [A] = told({ in: 'a', turn: 'b', out: 'c', lines: 4 }).advice;
    expect(A).toMatchObject({ id: 'over-budget', moment: 'welcome', spend: { lines: 5 } });
    expect(A.says).toMatch(/moment welcome, on its longest way through its answers, has 5 lines against its 4/);
    expect(A.try).toMatch(/design_game\(\{ ref, patch: \[\{ op: 'set', path: '\/story\/0\/block\/lines', value: 5 \}\] \}\)/);
    // (the script under the answer not taken is not counted beside it)
    expect(told({ in: 'a', turn: 'b', out: 'c', lines: 5 }).advice).toBeUndefined();
    expect(told({ in: 'a', turn: 'b', out: 'c', seconds: 3 }).advice[0].says).toMatch(/plays [\d.]+ s against its 3 s/);
  });

  it('is unsettled while the person keeps the beats and never agreed them', () => {
    expect(told({ in: 'a', turn: 'b', out: 'c' }, 'beats').advice).toEqual([expect.objectContaining({ id: 'unsettled', moment: 'welcome' })]);
    expect(told({ in: 'a', turn: 'b', out: 'c', agreed: true }, 'beats').advice).toBeUndefined();
    expect(told({ in: 'a', turn: 'b', out: 'c' }).advice).toBeUndefined();
  });

  it('none of the writing reaches the scene it plays', () => {
    const world = W([{ ...FORK, block: { in: 'a', turn: 'b', out: 'c' }, control: 'beats', notes: 'x' }]), bare = W([FORK]);
    const stage = (w) => bindStory(readGameworld(w), gameStages(w), { layout: LAYOUT }).byStage['gate/path'];
    expect(stage(world)).toEqual(stage(bare));
  });
});

describe('the book', () => {
  it('reviews the moments to write with the story, and shows them as to write', () => {
    const world = W([{ ...WELCOME, block: { in: 'The hero thinks the guild shut the road.', lines: 6 }, control: 'beats' }, TALK]);
    const part = reviewParts(world).find((p) => p.id === 'story');
    expect(part.content.map((m) => m.id)).toEqual(['talk', 'welcome']);
    const html = gameworldBibleHtml(world);
    expect(html).toMatch(/To write · gate · path · pocket/);
    expect(html).toMatch(/in: The hero thinks the guild shut the road\./);
    expect(html).toMatch(/up to 6 lines/);
  });
});

describe('the answer that leads to a moment', () => {
  const offer = { ...WELCOME, sets: [], beats: [{ choose: { who: 'mayor', say: 'Stay?', options: [
    { say: 'Yes.', sets: ['stayed'], beats: [{ script: 'MAYOR: Welcome.' }] },
    { say: 'No.', sets: ['left'], beats: [{ script: 'MAYOR: Goodbye.' }] },
  ] } }] };
  const ending = (flag, m = offer) => storyReport(W([m, { ...TALK, beats: undefined, notes: 'A reply.', if: [{ flag }] }])).write[0].doctor.before.from[0].ends;
  it('quotes only the answer that sets the flag, or a shared ending after the choice', () => {
    expect(ending('stayed')).toEqual(['MAYOR: Welcome.']);
    expect(ending('left')).toEqual(['MAYOR: Goodbye.']);
    expect(ending('stayed', { ...offer, beats: [...offer.beats, { script: 'HERO: Wait.' }] })).toEqual(['HERO: Wait.']);
    expect(ending('met-mayor', { ...offer, sets: ['met-mayor'] })).toBeUndefined();
  });
  it('advises on unapproved lines even when the whole block is absent', () => {
    expect(storyReport(W([{ ...TALK, control: 'beats' }])).advice).toContainEqual(expect.objectContaining({ id: 'unsettled' }));
  });
});

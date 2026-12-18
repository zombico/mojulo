import { describe, it, expect } from 'vitest';
import { sheetErrors, readSheet, pickPoints, SHEET, SHEET_KINDS } from './sheet.js';
import { blockErrors, controlErrors, blockStep, blockOpen, CONTROLS } from './block.js';
import { doctorBrief, cameraNotes, filmWords } from './doctor.js';
import { filmOfOrder, orderErrors, orderBriefErrors } from '../film/order.js';
import { filmErrors, sceneStamp, sceneScreenplay } from '../film/film.js';
import { filmReadout } from '../film/readout.js';
import { filmBookHtml } from '../film/book.js';
import { CAMERA_STYLES } from '../actor/camera-styles.js';
import { LONG_TAKE } from '../actor/notes.js';

const ADA = ['Grew up on the ferries.', { says: 'Wants the deed back.', kind: 'want', basis: 'stated' }, { says: 'Never says please.', kind: 'speech' }, 'Keeps a brass key on a cord.', { says: 'Afraid of deep water.', kind: 'fear', basis: 'inferred' }, 'Counts the stairs.'];
// a cutscene ordered with what the client knows of its characters, a block on one event and none on the next
const ORDER = {
  title: 'The meeting', from: 'sk_game', for: 'the prologue',
  cast: { ada: { persona: 'sk_ada', sheet: ADA }, jon: { hero: 'sk_jon', style: 'thespian', role: { status: 'low' } } },
  events: [
    { id: 'arrival', notes: 'Ada finds Jon waiting. He has bad news.', block: { in: 'Ada thinks the deed is safe.', out: 'She knows Jon sold it.' } },
    { id: 'reckoning', notes: 'She makes him say who bought it.' },
    { id: 'parting', who: ['ada'], notes: 'Ada leaves.', script: 'ADA: Goodbye.' },
  ],
};
const played = (F) => Object.fromEntries(F.scenes.map((S) => [S.id, { error: 'not played here' }]));
const unwritten = (O) => { const F = filmOfOrder(O); return filmReadout(F, played(F), {}).advice.filter((a) => a.id === 'unwritten'); };

describe('a character sheet', () => {
  it('is loose points: words, or words with a kind and whose they are; a malformed one is taught', () => {
    expect(sheetErrors(ADA)).toEqual([]);
    expect(readSheet(ADA)[1]).toEqual({ says: 'Wants the deed back.', kind: 'want', basis: 'stated' });
    expect(readSheet(['  A point.  '])).toEqual([{ says: 'A point.' }]);
    expect(sheetErrors([])[0]).toMatch(/1 to \d+ points/);
    expect(sheetErrors([{ says: 'x', kind: 'mood' }])[0]).toContain(SHEET_KINDS.join(' | '));
    expect(sheetErrors([{ says: 'x', basis: 'guessed' }])[0]).toMatch(/stated \| asked \| inferred/);
    expect(sheetErrors([{ says: 'x', weight: 2 }])[0]).toMatch(/not weight/);
    expect(() => readSheet('a brave girl')).toThrow(/sheet/);
  });

  it('shows a block a few of its points: the want and the way of speaking first, the rest on the dice, the same each time', () => {
    const a = pickPoints(ADA, { seed: 1, key: 'arrival|ada' });
    expect(a).toHaveLength(SHEET.shown);
    expect(a.map((P) => P.kind)).toEqual(expect.arrayContaining(['want', 'speech']));
    expect(a.every((P) => ADA[P.n - 1] === P.says || ADA[P.n - 1].says === P.says)).toBe(true);
    expect(pickPoints(ADA, { seed: 1, key: 'arrival|ada' })).toEqual(a);
    // another block draws its own third point; some key among a few differs from the first
    const thirds = ['reckoning', 'parting', 'c', 'd', 'e'].map((k) => pickPoints(ADA, { seed: 1, key: `${k}|ada` }).find((P) => !['want', 'speech'].includes(P.kind)).n);
    expect(new Set([...thirds, a.find((P) => !['want', 'speech'].includes(P.kind)).n]).size).toBeGreaterThan(1);
    // a short sheet shows what it has
    expect(pickPoints(['One thing.'], { key: 'x' })).toEqual([{ n: 1, says: 'One thing.' }]);
  });

  it('always shows the points a block names, and a secret nowhere else', () => {
    const KRAIT = [{ says: 'An English accent.', kind: 'speech' }, { says: 'The inserts unlock the walker bay.', kind: 'secret' }, { says: 'Wants the card.', kind: 'want' }, 'Aviator sunglasses.', { says: 'The key wipes itself.', kind: 'secret' }, 'A cocky grin.', 'Sleeps badly.', 'Collects knives.'];
    // on the dice alone no secret is ever thrown, whatever the block
    for (const key of ['a', 'b', 'c', 'd', 'e', 'f']) expect(pickPoints(KRAIT, { seed: 3, key }).some((P) => P.kind === 'secret')).toBe(false);
    // named, they are shown and marked, and the dice add their colour beside them
    const shown = pickPoints(KRAIT, { seed: 3, key: 'a', show: [2, 5] });
    expect(shown.filter((P) => P.named).map((P) => P.n)).toEqual([2, 5]);
    expect(shown.filter((P) => !P.named)).toHaveLength(SHEET.shown);
    expect(shown.filter((P) => !P.named).map((P) => P.kind)).toEqual(expect.arrayContaining(['want', 'speech']));
    // a named point is never thrown a second time; a place past the sheet's end shows nothing
    expect(new Set(pickPoints(KRAIT, { key: 'a', show: [3, 3, 99] }).map((P) => P.n)).size).toBe(1 + SHEET.shown);
  });
});

describe('a block and the control over it', () => {
  it('is an in, a turn and an out, each words; the person agrees to a whole one', () => {
    expect(blockErrors({ in: 'a', turn: 'b', out: 'c', agreed: true })).toEqual([]);
    expect(blockErrors({})).toEqual([]);
    expect(blockOpen({ in: 'a' })).toEqual(['turn', 'out']);
    expect(blockErrors({ in: 'a', agreed: true })[0]).toMatch(/turn and out are not said/);
    expect(blockErrors({ beat: 'x' })[0]).toMatch(/not beat/);
    expect(blockErrors({ agreed: false })[0]).toMatch(/leave it out/);
    // the points it names: places on each part's sheet, read against the sheets where they are known
    expect(blockErrors({ shows: { ada: [2, 5] } }, 'block', { ada: 6, jon: 0 })).toEqual([]);
    expect(blockErrors({ shows: { ada: [0] } })[0]).toMatch(/place on the sheet from 1/);
    expect(blockErrors({ shows: { ada: [9] } }, 'block', { ada: 6 })[0]).toMatch(/ada's sheet has 6 points \(not 9\)/);
    expect(blockErrors({ shows: { jon: [1] } }, 'block', { ada: 6, jon: 0 })[0]).toMatch(/jon has no sheet yet/);
    expect(blockErrors({ shows: { eve: [1] } }, 'block', { ada: 6 })[0]).toMatch(/'eve' is not in this scene/);
    expect(controlErrors('mine')[0]).toContain(CONTROLS.join(' | '));
  });

  it('says what an unwritten scene waits on: the words, the person\'s yes, or the person', () => {
    expect(blockStep(undefined, null)).toBe('write');
    expect(blockStep('notes', { in: 'a' })).toBe('write');
    expect(blockStep('beats', { in: 'a', turn: 'b', out: 'c' })).toBe('settle');
    expect(blockStep('beats', { in: 'a', turn: 'b', out: 'c', agreed: true })).toBe('write');
    expect(blockStep('words', { in: 'a', turn: 'b', out: 'c', agreed: true })).toBe('theirs');
  });
});

describe('an order carries them', () => {
  it('a sheet on a character, a block on an event and the control are read, kept in the film, and refused by name when malformed', () => {
    expect(orderErrors({ ...ORDER, control: 'beats' })).toEqual([]);
    const F = filmOfOrder({ ...ORDER, control: 'beats' });
    expect(filmErrors(F)).toEqual([]);
    expect(orderBriefErrors(F.order, F)).toEqual([]);
    expect(F.cast.ada.sheet).toEqual(ADA);
    expect(F.order.control).toBe('beats');
    expect(F.order.events[0].block).toEqual(ORDER.events[0].block);
    expect(F.order.events[1].block).toBeUndefined();
    // the readout's order says them back, and the film's book shows the person what the writing stands on
    const R = filmReadout(F, played(F), {});
    expect(R.order).toMatchObject({ control: 'beats', events: [{ id: 'arrival', block: ORDER.events[0].block }, { id: 'reckoning' }, { id: 'parting' }] });
    const html = filmBookHtml({ film: F, readout: R });
    expect(html).toContain('Wants the deed back.');
    expect(html).toContain('<b>in</b> Ada thinks the deed is safe.');
    expect(html).toMatch(/the person keeps each scene/);
    expect(orderErrors({ ...ORDER, control: 'all' }).join()).toMatch(/control: notes \| beats \| words/);
    expect(orderErrors({ ...ORDER, cast: { ...ORDER.cast, ada: { sheet: [] } } }).join()).toMatch(/cast\.ada\.sheet/);
    expect(orderErrors({ ...ORDER, events: [{ id: 'a', notes: 'n', block: { then: 'x' } }] }).join()).toMatch(/events\[0\]\.block/);
    expect(filmErrors({ ...F, cast: { ...F.cast, ada: { sheet: [3] } } }).join()).toMatch(/cast\.ada\.sheet\[0\]/);
    expect(filmErrors({ ...F, order: { ...F.order, control: 'all' } }).join()).toMatch(/order\.control/);
  });

  it('a sheet is the writer\'s alone: it reaches no screenplay, so a board\'s stamp never moves with it', () => {
    const F = filmOfOrder(ORDER), bare = { ...F, cast: { ...F.cast, ada: { persona: 'sk_ada' } } };
    expect(sceneScreenplay(F, 'parting').cast.ada).toEqual({ persona: 'sk_ada' });
    for (const S of F.scenes) expect(sceneStamp(F, S.id)).toBe(sceneStamp(bare, S.id));
  });

  it('an order with none of them reads as it always did', () => {
    const { cast, events, ...rest } = ORDER;
    const plain = { ...rest, cast: { ada: 'sk_ada', jon: 'sk_jon' }, events: events.map(({ block: _, ...E }) => E) };
    const F = filmOfOrder(plain);
    expect(Object.keys(F.order)).toEqual(['from', 'for', 'deliver', 'events']);
    expect(F.order.events.every((E) => !('block' in E))).toBe(true);
  });
});

describe('the scenario doctor', () => {
  it('briefs the first unwritten event, one block at a time; a later one says only what its block waits on', () => {
    const A = unwritten(ORDER);
    expect(A.map((a) => [a.scene, !!a.doctor])).toEqual([['arrival', true], ['reckoning', false]]);
    expect(A[0].says).toMatch(/Ada finds Jon waiting/);
    expect(A[1]).toMatchObject({ step: 'write', says: expect.stringMatching(/briefed once arrival is written/) });
    expect(A[1].try).toMatch(/its block can be said now.*\/order\/events\/1\/block.*its lines wait for its brief/);
    // under the person's control a later scene is never offered for writing
    expect(unwritten({ ...ORDER, control: 'beats' })[1]).toMatchObject({ step: 'settle', try: expect.stringMatching(/on their yes, and not before/) });
    expect(unwritten({ ...ORDER, control: 'words' })[1].try).toMatch(/the lines are the person's/);
    for (const c of ['beats', 'words']) expect(unwritten({ ...ORDER, control: c })[1].try).not.toMatch(/script/);
    // once the first is written, the next read briefs the next
    const F = filmOfOrder(ORDER), W = { ...F, scenes: F.scenes.map((S) => (S.id === 'arrival' ? { ...S, script: 'ADA: You sold it.\nJON (ashamed): I did.' } : S)) };
    expect(filmReadout(W, played(W), {}).advice.filter((a) => a.doctor).map((a) => a.scene)).toEqual(['reckoning']);
  });

  it('holds what the scene needs: its block and what is open, each part\'s few points, the joins either side, where to write', () => {
    const D = unwritten(ORDER)[0].doctor;
    expect(D).toMatchObject({ scene: 'arrival', control: 'notes', step: 'write', block: { in: 'Ada thinks the deed is safe.', out: 'She knows Jon sold it.' }, open: ['turn'] });
    expect(D.says).toMatch(/First say its turn/);
    expect(D.before).toBeUndefined();
    expect(D.after).toEqual({ id: 'reckoning', notes: 'She makes him say who bought it.' });
    const ada = D.parts.find((P) => P.who === 'ada'), jon = D.parts.find((P) => P.who === 'jon');
    expect(ada.shows).toHaveLength(SHEET.shown);
    expect(ada.holds).toBe(ADA.length - SHEET.shown);
    expect(ada.shows.find((P) => P.kind === 'want')).toMatchObject({ says: 'Wants the deed back.', basis: 'stated', n: 2 });
    // a part with no sheet is said, with where its points go; how it plays is carried
    expect(jon).toMatchObject({ who: 'jon', style: 'thespian', status: 'low' });
    expect(jon.sheet).toMatch(/\/cast\/jon\/sheet/);
    expect(D.try).toMatch(/\/order\/events\/0\/block.*\/scenes\/0\/script/);
    expect(D.grammar).toMatch(/scene-film/);
    expect(D.method).toBe("get_catalyst({ id: 'draft-doctor', stage: 'lines' })");
    // the second scene's brief joins to the first one's out
    const F = filmOfOrder(ORDER);
    expect(doctorBrief(F, 'reckoning').before).toEqual({ id: 'arrival', notes: ORDER.events[0].notes, out: 'She knows Jon sold it.' });
    expect(() => doctorBrief(F, 'nowhere')).toThrow(/not an event/);
    // a written neighbour gives the lines the join is made to: the last it says before, the first it says after
    const W = { ...F, scenes: F.scenes.map((S) => (S.id === 'arrival' ? { ...S, script: 'ADA: One.\n\nJON: Two.\nADA: Three.\nJon turns to Ada.\nJON: Four.' } : S)) };
    const R = doctorBrief(W, 'reckoning');
    expect(R.before.ends).toEqual(['ADA: Three.', 'Jon turns to Ada.', 'JON: Four.']);
    expect(R.after).toEqual({ id: 'parting', notes: 'Ada leaves.', begins: ['ADA: Goodbye.'] });
  });

  it('shows the points the block names, marked, so what the turn is made of is never held back', () => {
    const O = { ...ORDER, events: [{ ...ORDER.events[0], block: { ...ORDER.events[0].block, shows: { ada: [5] } } }, ...ORDER.events.slice(1)] };
    const ada = unwritten(O)[0].doctor.parts.find((P) => P.who === 'ada');
    expect(ada.shows.find((P) => P.named)).toMatchObject({ n: 5, says: 'Afraid of deep water.' });
    expect(ada.shows).toHaveLength(1 + SHEET.shown);
    expect(unwritten(O)[0].doctor.says).toMatch(/name it in the block's shows and read again/);
    // a place past the sheet's end, or a part with no sheet, is refused with the order, by name
    expect(orderErrors({ ...ORDER, events: [{ ...ORDER.events[0], block: { shows: { ada: [99] } } }] }).join()).toMatch(/ada's sheet has \d+ points \(not 99\)/);
    expect(orderErrors({ ...ORDER, events: [{ ...ORDER.events[0], block: { shows: { jon: [1] } } }] }).join()).toMatch(/jon has no sheet yet/);
    const F = filmOfOrder(O);
    expect(filmErrors({ ...F, cast: { ...F.cast, ada: { ...F.cast.ada, sheet: ADA.slice(0, 2) } } }).join()).toMatch(/order\.events\[0\]\.block\.shows\.ada/);
  });

  it('reads back everything written: the scripts in the cut\'s order and each sheet, numbered as a block names its points', () => {
    const F = filmOfOrder(ORDER), W = filmWords(F);
    expect(W.scripts).toEqual([{ scene: 'arrival', written: false }, { scene: 'reckoning', written: false }, { scene: 'parting', written: true, script: 'ADA: Goodbye.' }]);
    expect(Object.keys(W.sheets)).toEqual(['ada']);
    expect(W.sheets.ada[1]).toEqual({ n: 2, says: 'Wants the deed back.', kind: 'want', basis: 'stated' });
    expect(W.sheets.ada).toHaveLength(ADA.length);
  });

  it('gives the person the control they asked for: the beats settled first, or the lines left to them', () => {
    const beats = unwritten({ ...ORDER, control: 'beats' })[0];
    expect(beats.doctor.step).toBe('settle');
    expect(beats.try).toMatch(/^settle its block with the person first/);
    expect(beats.doctor.try).toMatch(/^on the person's yes, and not before: .*agreed: true/);
    expect(beats.doctor.try).not.toMatch(/script/);
    expect(beats.doctor.method).toMatch(/stage: 'collapse'/);
    // lines written past the person are said, never refused: under beats a written scene whose block they never agreed
    const F = filmOfOrder({ ...ORDER, control: 'beats' }), W = { ...F, scenes: F.scenes.map((S) => (S.id === 'arrival' ? { ...S, script: 'ADA: You sold it.' } : S)) };
    const past = filmReadout(W, played(W), {}).advice.filter((a) => a.id === 'unsettled');
    expect(past.map((a) => a.scene)).toEqual(['arrival', 'parting']);
    expect(past[0].try).toMatch(/\/order\/events\/0\/block.*agreed: true.*Lines they wrote themselves stand/);
    expect(filmReadout(filmOfOrder(ORDER), played(filmOfOrder(ORDER)), {}).advice.some((a) => a.id === 'unsettled')).toBe(false);
    const agreed = { ...ORDER, control: 'beats', events: [{ ...ORDER.events[0], block: { in: 'a', turn: 'b', out: 'c', agreed: true } }, ...ORDER.events.slice(1)] };
    expect(unwritten(agreed)[0].doctor).toMatchObject({ step: 'write', open: [] });
    const words = unwritten({ ...ORDER, control: 'words' })[0];
    expect(words.doctor.step).toBe('theirs');
    expect(words.doctor.says).toMatch(/write nothing in their place/);
    expect(words.try).toMatch(/^the lines are the person's/);
  });

  it('says how the scene will be shot before it is written, in the film\'s camera style or the scene\'s own', () => {
    const F = filmOfOrder(ORDER);
    expect(doctorBrief(F, 'arrival').camera.style).toBe('classical');
    expect(doctorBrief({ ...F, camera: 'handheld' }, 'arrival').camera.style).toBe('verite');
    expect(doctorBrief({ ...F, camera: 'handheld', scenes: F.scenes.map((S) => (S.id === 'arrival' ? { ...S, camera: 'oner' } : S)) }, 'arrival').camera.style).toBe('oner');
    // a rule per choice of the style's card, and the notes it does not answer by design
    const classical = cameraNotes('classical'), oner = cameraNotes('oner'), verite = cameraNotes('verite');
    expect(classical.writes.join(' ')).toMatch(/close-up/);
    expect(classical.writes.some((w) => w.includes(`${LONG_TAKE} s`))).toBe(true);
    expect(oner.writes.some((w) => w.includes(`${LONG_TAKE} s`))).toBe(false);
    expect(verite.writes[0]).toMatch(/no establishing wide/);
    // where a face takes a shot the words that are faces are listed; a style that saves no shot for one lists none
    expect(classical.faces).toEqual(expect.arrayContaining(['worried', 'smug']));
    expect(verite.faces).toBeUndefined();
    expect(classical.writes.join(' ')).toMatch(/is a note: kept, never played/);
    // every style of the shelf has its words (one case a procedure: each distinct choice a card makes is said)
    for (const k of ['establish', 'dialogue', 'turn', 'cross']) for (const v of new Set(CAMERA_STYLES.map((C) => C[k]))) {
      const C = CAMERA_STYLES.find((x) => x[k] === v);
      expect(cameraNotes(C.id).writes.every((w) => typeof w === 'string' && w), `${k}=${v}`).toBe(true);
    }
  });

  it('places the scene on the order\'s dramaturgy where it has one, and throws its points on the plan\'s seed', () => {
    const O = { ...ORDER, dramaturgy: { arc: 'suspense', seed: 3 }, events: [{ ...ORDER.events[0], moment: { type: 'anticipation', opens: 'the-deed' } }, { ...ORDER.events[1], moment: { type: 'reveal', resolves: 'the-deed' } }, ORDER.events[2]] };
    expect(orderErrors(O)).toEqual([]);
    const F = filmOfOrder(O);
    // (an event the dramaturgy directs is laid a scene of its own, so nothing is unwritten; the brief is still its)
    const D = doctorBrief(F, 'arrival');
    expect(D.drama).toMatchObject({ type: 'anticipation', opens: ['the-deed'], pending: ['the-deed'] });
    expect(D.drama.seconds).toBeGreaterThan(0);
    expect(doctorBrief(F, 'reckoning').drama).toMatchObject({ type: 'reveal', resolves: ['the-deed'] });
    expect(doctorBrief(filmOfOrder(ORDER), 'arrival').drama).toBeUndefined();
    expect(D.parts[0].shows).toEqual(pickPoints(ADA, { seed: 3, key: 'arrival|ada' }));
  });
});

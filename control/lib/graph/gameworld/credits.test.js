// THE CREDITS: who made the game, read from the recipe. Quick is the creator and the studio; detailed reads each
// contribution where it was recorded (the intake, the review), the studio's work in one line; a page no one recorded a
// contribution on is the studio's; a world without `credits` rolls as it always did.
import { describe, it, expect } from 'vitest';
import { readCredits, creditsOf, creditedFront, castOf, CREDIT_ROLES, ROLL_MAX } from './credits.js';
import { DEPARTMENTS } from './chapters.js';
import { INTAKE_KINDS } from './intake.js';
import { readGameworld, runSteps, MEADOWMARK } from './index.js';
import { validateGameManifest } from '../game/game-manifest.js';
import { gameworldBibleHtml } from './bible-html.js';

const world = (extra = {}) => ({ id: 'w', levels: { one: { walk: { nodes: { path: { trail: {} } } } } }, ...extra });
const deptName = (id) => DEPARTMENTS.find((D) => D.id === id).name;
const roles = (K) => K.roll.map((r) => r.role);
const lineOf = (K, role) => K.roll.find((r) => r.role === role) ?? null;

describe('the credits record', () => {
  it('teaches a malformed one, and the world reader holds it to that', () => {
    expect(readCredits({ by: 'Fulgren', depth: 'detailed', studio: '3.2.0', agent: 'with Claude', extra: [{ role: 'Voice', names: ['Ana'] }], thanks: 'to the playtesters' })).toBeTruthy();
    expect(() => readCredits('Fulgren')).toThrow(/gameworld: credits is \{ by\?/);
    expect(() => readCredits({ name: 'x' })).toThrow(/credits\.name is not part of the credits/);
    expect(() => readCredits({ by: '' })).toThrow(/credits\.by is the creator's credited name/);
    expect(() => readCredits({ depth: 'long' })).toThrow(/quick \| detailed/);
    expect(() => readCredits({ studio: 'latest' })).toThrow(/x\.y\.z/);
    expect(() => readCredits({ extra: [{ role: 'Voice' }] })).toThrow(/credits\.extra is \[\{ role/);
    expect(() => readGameworld(world({ credits: { depth: 'long' } }))).toThrow(/gameworld: credits\.depth/);
    expect(() => readGameworld(world({ credits: { by: 'Fulgren' } }))).not.toThrow();
  });

  it('names a supervision line for every department, so a new department joins the roll', () => {
    expect(Object.keys(CREDIT_ROLES).sort()).toEqual(DEPARTMENTS.map((D) => D.id).sort());
    for (const K of Object.values(INTAKE_KINDS)) expect(typeof K.credit).toBe('string');
  });
});

describe('a roll derived', () => {
  it('adds nothing to a world without credits: no roll, its front as given', () => {
    const front = { press: true, credits: { roll: [{ role: 'The hero', names: ['Ash'] }] } };
    expect(creditsOf(world())).toBeNull();
    expect(creditedFront(world(), front)).toBe(front);
    expect(creditedFront(world(), undefined)).toBeUndefined();
    // (with credits and no front, a front of the credits alone: its title's menu and its end card roll them)
    expect(Object.keys(creditedFront(world({ credits: { by: 'Fulgren' } }), undefined))).toEqual(['credits']);
  });

  it('quick: a game by its creator, made with the studio as it was stamped', () => {
    const K = creditsOf(world({ credits: { by: 'Fulgren', studio: '3.2.0' } }));
    expect(K).toEqual({ depth: 'quick', roll: [
      { role: 'A game by', names: ['Fulgren'], from: ['ask'] },
      { role: 'Made with', names: ['mojulo studio 3.2.0'], from: ['studio'] },
    ] });
    expect(lineOf(creditsOf(world({ credits: { by: 'Fulgren', agent: 'with Claude' } })), 'Made with').names).toEqual(['mojulo studio with Claude']);
    // (the creator not named yet: their line waits, and the readout says so)
    const unnamed = creditsOf(world({ credits: {} }));
    expect(roles(unnamed)).toEqual(['Made with']);
    expect(unnamed.open).toEqual(['by']);
  });

  it('detailed: what was brought and placed, what was supervised, the rest the studio\'s in one line', () => {
    const W = world({
      rail: { from: 'any', locked: true },
      intake: { items: [
        { id: 'sheet', kind: 'character', says: 'a knight in red', placed: '/characters/hero/looks', by: 'Mara' },
        { id: 'pitch', kind: 'design', says: 'a knight climbs a tower', placed: '/intent' },
        { id: 'board', kind: 'art', says: 'a mood board', aside: 'no page takes it yet' },
      ] },
      review: { 'level:one': { status: 'approved', print: '00000000' }, world: { status: 'proposed' }, 'characters:direction': { status: 'revise', note: 'warmer' } },
      characters: { hero: { name: 'Ash' } },
      feel: { preset: 'snappy' },
      credits: { by: 'Fulgren', depth: 'detailed', studio: '3.2.0' },
    });
    const K = creditsOf(W);
    expect(lineOf(K, 'Creative director')).toEqual({ role: 'Creative director', names: ['Fulgren'], from: ['rail', 'review:characters:direction'] });
    expect(lineOf(K, 'Game design')).toEqual({ role: 'Game design', names: ['Fulgren', 'mojulo studio'], from: ['rail', 'brought:pitch'] });
    // brought: credited to its maker; what was set aside is not in the game
    expect(lineOf(K, INTAKE_KINDS.character.credit)).toEqual({ role: 'Character concept', names: ['Mara'], from: ['brought:sheet'] });
    expect(lineOf(K, INTAKE_KINDS.art.credit)).toBeNull();
    // supervised: an approval (stale or not) and a note; a part only proposed is no verdict
    expect(lineOf(K, CREDIT_ROLES.worlds)).toEqual({ role: CREDIT_ROLES.worlds, names: ['Fulgren'], from: ['review:level:one'] });
    expect(lineOf(K, CREDIT_ROLES.characters).from).toEqual(['review:characters:direction']);
    // the feel has no review of its own and nothing brought sits in it: the studio's alone
    expect(lineOf(K, CREDIT_ROLES.play)).toBeNull();
    const studio = lineOf(K, 'mojulo studio 3.2.0');
    expect(studio.names).toEqual(expect.arrayContaining([deptName('worlds'), deptName('characters'), deptName('play'), deptName('production')]));
    expect(studio.names).not.toContain(deptName('music'));
    expect(K.roll.filter((r) => r.from.includes('studio'))).toHaveLength(1);
  });

  it('credits the ask where nothing was directed: a composed world is its creator\'s concept', () => {
    const K = creditsOf(world({ mode: 'autonomous', brief: { prompt: 'a ruined tower' }, credits: { by: 'Fulgren', depth: 'detailed' } }));
    expect(roles(K)).toEqual(['Original concept', 'mojulo studio']);
    expect(lineOf(K, 'Original concept').from).toEqual(['brief']);
  });

  it('is the same roll from the same recipe, whatever order its verdicts were written in', () => {
    const review = { 'level:one': { status: 'approved', print: '00000000' }, 'characters:direction': { status: 'approved', print: '00000000' } };
    const flipped = Object.fromEntries(Object.entries(review).reverse());
    const a = creditsOf(world({ review, credits: { by: 'Fulgren', depth: 'detailed' } }));
    expect(creditsOf(world({ review: flipped, credits: { by: 'Fulgren', depth: 'detailed' } }))).toEqual(a);
    expect(creditsOf(world({ review, credits: { by: 'Fulgren', depth: 'detailed' } }))).toEqual(a);
  });
});

describe('the front the game carries', () => {
  it('rolls the derived lines, the hand-written ones, then the cast; a roll the world writes stays as written', () => {
    const W = world({ characters: { hero: { name: 'Ash' }, cast: { smith: { name: 'Bran' }, nobody: {} } }, credits: { by: 'Fulgren', extra: [{ role: 'Playtesting', names: ['Ana'] }], thanks: 'to everyone' } });
    expect(castOf(W)).toEqual([{ role: 'Starring', names: ['Ash', 'Bran'] }]);
    // (a hero the game calls by a name of its own is credited by it)
    expect(castOf(world({ characters: { hero: { called: 'Warrior' } } }))).toEqual([{ role: 'Starring', names: ['Warrior'] }]);
    const F = creditedFront(W, { press: true });
    expect(F.press).toBe(true);
    expect(F.credits.roll).toEqual([
      { role: 'A game by', names: ['Fulgren'] },
      { role: 'Made with', names: ['mojulo studio'] },
      { role: 'Playtesting', names: ['Ana'] },
      { role: 'Starring', names: ['Ash', 'Bran'] },
    ]);
    expect(F.credits.thanks).toBe('to everyone');
    // a heroes game's own cast lines roll as its cast
    const heroes = creditedFront(W, { credits: { roll: [{ role: 'The hero', names: ['Kit'] }] } });
    expect(heroes.credits.roll.at(-1)).toEqual({ role: 'The hero', names: ['Kit'] });
    const own = { credits: { roll: [{ role: 'Everything', names: ['Me'] }] } };
    expect(creditedFront(world({ front: own, credits: { by: 'Fulgren' } }), own)).toBe(own);
    // never more lines than a roll carries
    const many = Array.from({ length: ROLL_MAX }, (_, i) => ({ role: `Line ${i}`, names: ['Ana'] }));
    expect(creditedFront(world({ credits: { by: 'Fulgren', extra: many } }), {}).credits.roll).toHaveLength(ROLL_MAX);
  });
});

describe('into the game', () => {
  it('rolls on the game a run makes: a front of its own where the world has none, nothing where it has no credits', () => {
    const gameOf = (W) => runSteps(W, { ref: 'gw' }).find((s) => s.key === 'game').order;
    const bare = gameOf(MEADOWMARK);
    expect(bare.front).toBeUndefined();
    const G = gameOf({ ...MEADOWMARK, credits: { by: 'Fulgren', studio: '3.2.0' } });
    expect(G.front.credits.roll.slice(0, 2)).toEqual([{ role: 'A game by', names: ['Fulgren'] }, { role: 'Made with', names: ['mojulo studio 3.2.0'] }]);
    expect(validateGameManifest({ kind: 'game', ...G }).errors).toEqual([]);
    // (everything but the front is the game it always was)
    const { front: _f, ...rest } = G;
    expect(rest).toEqual(bare);
  });
});

describe('in the book', () => {
  it('shows every line with what it is read from, at either depth; a world without credits shows nothing', () => {
    const W = world({ review: { 'level:one': { status: 'approved', print: '00000000' } }, credits: { by: 'Fulgren' } });
    const html = gameworldBibleHtml(W);
    expect(html).toContain('id="credits"');
    expect(html).toContain('The game rolls the quick credits');
    expect(html).toContain(CREDIT_ROLES.worlds);
    expect(html).toContain('a verdict on level:one');
    expect(gameworldBibleHtml(world())).not.toContain('id="credits"');
  });
});

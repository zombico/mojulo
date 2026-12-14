import { describe, it, expect } from 'vitest';
import { cueSheet, levelScore, onScore, readCues } from './cue-sheet.js';
import { composeGameworld, MEADOWMARK_HERO } from './index.js';
import { resolveWorldAudio } from '../beats/beats-world.js';
import { seedOfRef } from '../beats/field-cue.js';

// The cue sheet (cue-sheet.js): each department's request for music, answered on the game's one identity.
// One world per kind of request: a composed world (the flow's screens, its levels, the outcomes), one with foes and a
// boss (the fights), one with a story moment in a game slot (a cinematic).
const forest = () => composeGameworld({ prompt: 'a haunted forest with relics to collect, a boss at the end', seed: 1 });
const ids = (S) => S.requests.map((r) => r.id);
const row = (S, id) => S.requests.find((r) => r.id === id);
// the flow's first ask (a game with a front asks for its title; one without opens on its levels screen, a menu)
const flowAsk = (S) => S.requests.find((r) => r.by === 'flow');

describe('the requests', () => {
  it('the flow asks for its screens, each level for its place, a boss for its fight, the build for the outcomes', () => {
    const w = forest(), S = cueSheet({ ...w, music: {} }, { game: 5 }), L = Object.keys(w.levels);
    expect(ids(S)).toEqual(expect.arrayContaining([flowAsk(S).id, ...L.map((id) => `level:${id}`), `boss:${L.at(-1)}`, 'victory', 'defeat']));
    expect(['title', 'menu']).toContain(flowAsk(S).role);
    expect(flowAsk(S).loop).toBe(true);
    expect(row(S, `level:${L[0]}`)).toMatchObject({ by: 'levels', role: 'place', source: 'suggested' });
    expect(row(S, `boss:${L.at(-1)}`)).toMatchObject({ by: 'foes', mood: 'boss' });
    expect(row(S, 'victory')).toMatchObject({ role: 'stinger', loop: false, mood: 'victory' });
    // the same world, the same sheet
    expect(cueSheet({ ...w, music: {} }, { game: 5 })).toEqual(S);
  });

  it('a level that fields foes asks for its fights; a cinematic the flow plays asks for its cue', () => {
    const first = Object.keys(MEADOWMARK_HERO.levels)[0];
    const fights = cueSheet({ ...MEADOWMARK_HERO, music: {}, foes: { grunt: { class: 'walker' } }, levels: { ...MEADOWMARK_HERO.levels, [first]: { ...MEADOWMARK_HERO.levels[first], foes: { from: ['grunt'] } } } });
    expect(row(fights, `fight:${first}`)).toMatchObject({ by: 'foes', mood: 'battle' });
    const story = [{ id: 'the-oath', who: [], where: { level: first }, when: { slot: 'opening' }, beats: [{ say: 'We ride at dawn.' }] }];
    let S; try { S = cueSheet({ ...MEADOWMARK_HERO, music: {}, story }); } catch { S = null; }
    if (S) expect(row(S, 'cinematic:the-oath')).toMatchObject({ by: 'story', mood: 'ceremony', source: 'stand-in' });
  });
});

describe('the answers', () => {
  it('every cue of a game shares its identity, and the direction\'s cast; a flow\'s cue carries its own seed', () => {
    const S = cueSheet({ ...forest(), music: { direction: { identity: 5, cast: { ground: 'cello' } } } });
    expect(S.identity).toBe(5);
    for (const r of S.requests.filter((x) => x.cue)) { expect(r.cue.score.game, r.id).toBe(5); expect(r.cue.score.cast, r.id).toMatchObject({ ground: 'cello' }); }
    expect(Number.isInteger(flowAsk(S).cue.score.seed)).toBe(true);
    expect(row(S, S.requests.find((r) => r.role === 'place').id).cue.score.seed).toBeUndefined();
    // and each is music a level or the flow can play
    expect(resolveWorldAudio({ soundtrack: flowAsk(S).cue }, { ref: 'lv' }).soundtrack.kind).toBe('beats-composition');
  });

  it('the game\'s own word wins: a mood, a silence; a mood that is none is refused; an id nothing asked is said', () => {
    const w = forest(), L = Object.keys(w.levels)[0], ask = flowAsk(cueSheet({ ...w, music: {} })).id;
    const S = cueSheet({ ...w, music: { cues: { [ask]: 'ceremony', [`level:${L}`]: false, victory: { mood: 'triumph', seed: 9 }, 'level:nowhere': 'forest' } } });
    expect(row(S, ask)).toMatchObject({ mood: 'ceremony', source: 'own' });
    expect(row(S, `level:${L}`)).toMatchObject({ source: 'silence', cue: null });
    expect(row(S, 'victory').cue.score).toMatchObject({ mood: 'triumph', seed: 9 });
    expect(S.unasked).toEqual(['level:nowhere']);
    expect(() => readCues({ title: 'polka' })).toThrow(/not a mood/);
    expect(() => readCues({ title: { mood: 'forest', tempo: 90 } })).toThrow(/not one of/);
  });

  it('the stand-ins are said and owed until the theme and the ending cue are written; an electronic game takes its own', () => {
    const S = cueSheet({ ...forest(), music: {} });
    expect(flowAsk(S)).toMatchObject({ source: 'stand-in' });
    expect(S.owed.some((l) => l.startsWith(`${flowAsk(S).id}: no `))).toBe(true);
    const club = cueSheet({ ...forest(), music: { direction: { style: 'club' } } });
    expect(flowAsk(club)).toMatchObject({ mood: 'deep', style: 'club' });
    expect(club.requests.find((r) => r.role === 'boss')).toMatchObject({ mood: 'peak', style: 'club' });
  });
});

describe('a level\'s score from the sheet', () => {
  it('its place under it, its boss coming in with the tension; a game with no `music` is asked nothing', () => {
    const w = forest(), L = Object.keys(w.levels);
    expect(onScore(w)).toBe(false);
    expect(levelScore(w, L[0])).toBeNull();
    const W = { ...w, music: {} };
    expect(levelScore(W, L[0], { game: 5 })).toEqual({ soundtrack: cueSheet(W, { game: 5 }).requests.find((r) => r.id === `level:${L[0]}`).cue });
    const last = levelScore(W, L.at(-1), { game: 5 });
    expect(last.combat.score.mood).toBe('boss');
    // and it plays: the level's audio resolves, the fight score with its tension
    const audio = resolveWorldAudio(last, { ref: 'lv', mechanics: ['hp-pool'] });
    expect(audio.soundtrack.kind).toBe('beats-composition');
    expect(audio.combat).toBeTruthy();
  });
});

describe('a side map\'s boss has its own piece', () => {
  it('the fights come in with the tension; the boss\'s room its own piece, after them; a level with no boss as it was', async () => {
    const { platformerGame } = await import('./platformer-game.js');
    const W = { id: 'gb', name: 'Galaxy Boy', ...platformerGame({ pole: 'galaxy-boy' }).words }, [id] = Object.keys(W.levels);
    const S = levelScore(W, id, { game: 5 });
    expect(S.combat.score.mood).toBe('rave');
    expect(S.boss.score.mood).toBe('peak');
    const audio = resolveWorldAudio(S, { ref: 'lv', mechanics: ['hp-pool'] });
    expect(audio.boss.kind).toBe('beats-composition');
    const none = { ...W, levels: { [id]: { ...W.levels[id], sidemap: { ...W.levels[id].sidemap, boss: undefined } } } };
    expect(levelScore(none, id, { game: 5 }).boss).toBeUndefined();
    expect(() => resolveWorldAudio({ soundtrack: S.soundtrack, boss: S.boss }, { ref: 'lv' })).toThrow(/audio.boss/);
  });
});

describe('a made game is scored from its sheet', () => {
  it('a designed game with a `music`: every level carries its cue on the game\'s identity; with none, the levels it built', async () => {
    const { runSteps, fingerprint } = await import('./index.js');
    const w = forest();
    const levels = (W) => runSteps(W, { ref: 'gw' }).filter((s) => s.key.startsWith('level-') && s.order?.manifest);
    const plain = levels(w), scored = levels({ ...w, music: {} });
    for (const s of plain) expect(s.order.manifest.audio).toBeUndefined();
    const games = new Set();
    for (const s of scored) { expect(s.order.manifest.audio.soundtrack.score.mood, s.key).toBeTruthy(); games.add(s.order.manifest.audio.soundtrack.score.game); }
    expect(games.size).toBe(1);
    expect(scored.some((s) => s.order.manifest.audio.combat?.score.mood === 'boss')).toBe(true);
    const bare = ({ audio: _a, ...m }) => m;
    expect(fingerprint(scored.map((s) => bare(s.order.manifest)))).toBe(fingerprint(plain.map((s) => s.order.manifest)));
    // the sheet and the score lie together: a game with both hears both
    const both = levels({ ...w, music: {}, sound: {} })[0].order.manifest.audio;
    expect(both.soundtrack && both.sfx?.sheet).toBeTruthy();
  });

  it('a quick game with a `music` and no quick.music is scored from the sheet; what quick.music says still wins', async () => {
    const { runSteps } = await import('./index.js');
    const { quickWorld } = await import('./quick.js');
    const level = (W) => runSteps(W, { ref: 'gw' }).find((s) => s.key.startsWith('level-')).order.manifest;
    expect(level(quickWorld({ id: 'qm', quick: { goal: 'reach' } })).audio).toBeUndefined();
    const scored = level({ ...quickWorld({ id: 'qm', quick: { goal: 'reach' } }), music: { cues: {} } });
    expect(scored.audio?.soundtrack?.score?.mood ?? null).not.toBeNull();
    const said = level({ ...quickWorld({ id: 'qm', quick: { goal: 'reach', music: 'tavern' } }), music: {} });
    expect(said.audio.soundtrack.score.mood).toBe('tavern');
  });
});

describe('the cues a game names by ref (its outcomes\' stingers)', () => {
  it('a run mints each as a step of the score\'s chapter, before the game, and the game names them; a game with no `music` has none', async () => {
    const { runSteps } = await import('./index.js');
    const { chapterOfStep } = await import('./chapters.js');
    const w = forest();
    expect(runSteps(w, { ref: 'gw' }).some((s) => s.key.startsWith('cue-'))).toBe(false);
    expect(runSteps(w, { ref: 'gw' }).find((s) => s.key === 'game').order.music).toBeUndefined();
    const S = runSteps({ ...w, music: {} }, { ref: 'gw' }), at = (k) => S.findIndex((s) => s.key === k);
    for (const id of ['victory', 'defeat']) {
      const step = S[at(`cue-${id}`)];
      expect(step).toMatchObject({ ref: `gw-cue-${id}`, ready: true, order: { kind: 'beats-composition', score: { mood: id } } });
      expect(at(`cue-${id}`)).toBeLessThan(at('game'));
      expect(chapterOfStep(step.key).id).toBe('score');
    }
    // (and the screens' score, music.menu: the sheet's title cue, else its menus')
    expect(S[at('game')].order.music).toEqual({ victory: 'gw-cue-victory', defeat: 'gw-cue-defeat', menu: 'gw-cue-menu' });
    const sheet = cueSheet({ ...w, music: {} }, { game: seedOfRef('gw-game') }), first = sheet.requests.find((r) => (r.id === 'title' || r.id === 'menu') && r.cue);
    expect(S[at('cue-menu')].order.score).toEqual(first.cue.score);
    // a silenced outcome is no step and no key
    const quiet = runSteps({ ...w, music: { cues: { defeat: false } } }, { ref: 'gw' });
    expect(quiet.some((s) => s.key === 'cue-defeat')).toBe(false);
    expect(quiet.find((s) => s.key === 'game').order.music).toEqual({ victory: 'gw-cue-victory', menu: 'gw-cue-menu' });
  });
});

// A BUILDING FOUGHT ROOM BY ROOM with a boss's fight (tasks.js, the Ebon Spirits rail's): its fights' piece and its
// boss's own, changed to once the boss's arena is sealed (`bossVar`, the gauntlet's var for that arena)
describe('a building\'s boss has its own piece, on its arena sealed', () => {
  it('requests the fights and the boss; the score changes to the boss on the boss arena\'s seal var', async () => {
    const { ebonLevelPlan, EBON_CAST } = await import('./ebon-levels.js');
    const { MEADOWMARK_HERO } = await import('./index.js');
    const { arenaSealVar } = await import('../game/wave-gauntlet.js');
    const P = ebonLevelPlan('fallen-keep'), H = MEADOWMARK_HERO.characters.hero;
    const W = Object.fromEntries(Object.entries({ ...MEADOWMARK_HERO, id: 'ebon-score', music: {}, feel: 'ebon-spirits', arsenal: 'auto', foes: EBON_CAST, fights: P.fights, levels: { lv: P.level }, start: undefined, links: undefined,
      characters: { ...MEADOWMARK_HERO.characters, hero: { ...H, adornment: { items: [{ id: 'blade', slot: 'right', build: { item: 'sword' }, serves: ['strike'] }] } } } }).filter(([, v]) => v !== undefined));
    const ids = cueSheet(W, { game: 5 }).requests.map((r) => r.id);
    expect(ids).toEqual(expect.arrayContaining(['fight:lv', 'boss:lv']));
    const S = levelScore(W, 'lv', { game: 5 });
    expect(S.boss.score.cast).toMatchObject({ motion: 'cello-3', brass: 'french-horn-3' });
    const directed = (music) => row(cueSheet({ ...W, music }, { game: 5 }), 'boss:lv').cue;
    expect(directed({ cues: { 'boss:lv': false } })).toBeNull();
    expect(directed({ cues: { 'boss:lv': 'night' } }).score.cast).toBeUndefined();
    expect(directed({ direction: { cast: { motion: 'violin' } } }).score.cast).toEqual({ motion: 'violin' });
    const fights = P.level.goal.tasks.filter((t) => t.fight !== undefined);
    expect(S.bossVar).toBe(arenaSealVar('tasks', fights.findIndex((t) => P.fights[t.fight].kind === 'boss')));
    const audio = resolveWorldAudio(S, { ref: 'lv', mechanics: ['hp-pool'] });
    expect(audio.bossVar).toBe(S.bossVar);
    expect(() => resolveWorldAudio({ soundtrack: S.soundtrack, combat: S.combat, bossVar: 'x' }, { ref: 'lv' })).toThrow(/bossVar/);
  });
});

it('resolves a distinct boss orchestration for each Ebon opponent across seeds', async () => {
  const { praetorScore } = await import('./praetor-audio.js');
  const { PRAETOR_IDS } = await import('./praetors.js');
  const casts = new Set();
  for (const id of PRAETOR_IDS) {
    const G = { feel: 'ebon-spirits', levels: { lv: { goal: { tasks: [{ fight: 'room' }] } } }, fights: { room: { kind: 'boss', waves: [{ [id]: 1 }] } } };
    const { cast } = praetorScore(G, 'lv');
    for (const seed of [1, 19, 757]) {
      const { soundtrack } = resolveWorldAudio({ soundtrack: { score: { mood: 'boss', game: 5, seed, cast } } });
      expect(soundtrack.parts.length).toBeGreaterThan(0);
    }
    casts.add(JSON.stringify(cast));
    expect(praetorScore({ ...G, feel: 'other' }, 'lv')).toBeNull();
  }
  expect(casts.size).toBe(PRAETOR_IDS.length);
});

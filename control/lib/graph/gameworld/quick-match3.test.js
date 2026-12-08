// The match3 goal of the quick path: Philosopher's Stone, a match-3 board on a lit slab (match3/match3-stage.js), is one
// level, the slab as a stage carrying the board and a hosted level's contract, and the game that plays it in the shell.
import { describe, it, expect } from 'vitest';
import { quickWorld, readQuick, match3Arenas, QUICK_GOALS } from './quick.js';
import { runSteps } from './runner.js';
import { validateLevelContract } from '../game/level-contract.js';
import { match3Data } from '../match3/match3-stage.js';
import { quickGoalCardById } from './gameworld-cards.js';

describe('the match3 goal', () => {
  it('reads the mode, the level, the set and the room; refuses what is not its own, teaching', () => {
    expect(QUICK_GOALS.match3).toMatch(/Philosopher's Stone/);
    expect(() => readQuick({ goal: 'match3' })).not.toThrow();
    expect(() => readQuick({ goal: 'match3', mode: 'trial', reach: 4, set: 'jeweller', kit: 'gothic-stone' })).not.toThrow();
    expect(() => readQuick({ goal: 'match3', mode: 'arcade' })).toThrow(/mode/);
    expect(() => readQuick({ goal: 'match3', set: 'plastic' })).toThrow(/alchemy/);
    expect(() => readQuick({ goal: 'match3', hero: {} })).toThrow(/a match-3 board takes goal, mode, level/);
    expect(() => readQuick({ goal: 'match3', camera: 'fixed' })).toThrow(/its own camera/);
  });

  it('is one level, the slab carrying the board and a hosted level\'s contract, then the game in the shell', () => {
    const W = quickWorld({ id: 'athanor', seed: 5, quick: { goal: 'match3', level: 2 } });
    const st = runSteps(W, { ref: 'gw_at' });
    expect(st.map((s) => s.key)).toEqual(['level-arena-board', 'game']);
    const L = st[0].order.manifest;
    expect(L).toMatchObject({ kind: 'stage', match3: { mode: 'saga', level: 2, saga: { seed: 1 } }, game: { levelRef: 'match3' } });
    // a saga's levels are the saga map's own (the pixel cabinet's level 2 is this one); the world's seed deals a trial
    expect(L.match3.seed).toBeUndefined();
    expect(runSteps(quickWorld({ id: 'athanor', seed: 5, quick: { goal: 'match3', mode: 'trial' } }), { ref: 'gw_at' })[0].order.manifest.match3).toMatchObject({ mode: 'trial', reach: 3, seed: 5 });
    expect(validateLevelContract(L.game, { slices: [] }).ok).toBe(true);
    expect(st[1].order).toMatchObject({ title: 'athanor', shell: 'play', levels: [{ ref: st[0].ref }] });
    // the board's data reads the level's key as the page will
    expect(match3Data(L.match3).W).toBeGreaterThan(0);
    expect(runSteps(W, { ref: 'gw_at' })).toEqual(st);
    expect(match3Arenas({ goal: 'match3' }, { title: 'x' })[0].id).toBe('board');
  });

  it('has its own card: the modes and the sets', () => {
    const c = quickGoalCardById('gameworld-quick-match3');
    expect(c.body).toContain(QUICK_GOALS.match3);
    expect(c.body).toMatch(/set: alchemy/);
  });
});

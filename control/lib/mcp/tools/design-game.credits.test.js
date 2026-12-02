// Isolate to in-memory SQLite before any import that pulls db/index.js.
process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { describe, it, expect, beforeEach } from 'vitest';
import { closeDb } from '@/lib/db/index';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { CreditDefaults } from '@/lib/db/repositories/app-settings.js';
import { getServerVersion } from '@/lib/server-version';
import { designGameHandler } from './design-game.js';

// THE CREDITS AT THE DOOR (gameworld/credits.js): the operator's name asked once ever, kept as a default and stamped on
// each game at its first store; the studio's version stamped by the run that builds the game; a world never credited
// stays as it was.
beforeEach(() => { closeDb(); });
const stored = (ref) => SketchRepository.getByRef(ref)?.manifest;
const quick = (id) => ({ quick: { goal: 'collect', pickup: 'coin', world: { id, name: 'Coin Run', style: { kit: 'trail-valley' } } }, ref: id });

describe('design_game credits', () => {
  it('asks once for a name, before the share; given and remembered, the game rolls it with the version that built it', async () => {
    const out = await designGameHandler(quick('q'));
    expect(stored('q').credits).toBeUndefined();
    expect(stored('q-game').front).toBeUndefined();
    const order = out.next.map((n) => n.step);
    expect(order.indexOf('credit')).toBe(order.indexOf('share') - 1);
    expect(out.next.find((n) => n.step === 'credit')).toMatchObject({ card: 'gameworld-producer' });

    const named = await designGameHandler({ ref: 'q', credits: { by: 'Fulgren', remember: true }, run: true });
    expect(stored('q').credits).toEqual({ by: 'Fulgren', studio: getServerVersion() });
    expect(CreditDefaults.get()).toEqual({ by: 'Fulgren' });
    expect(named.next.some((n) => n.step === 'credit')).toBe(false);
    expect(named.credits.roll.map((r) => r.role)).toEqual(['A game by', 'Made with']);
    expect(stored('q-game').front.credits.roll.slice(0, 2)).toEqual([
      { role: 'A game by', names: ['Fulgren'] },
      { role: 'Made with', names: [`mojulo studio ${getServerVersion()}`] },
    ]);
  });

  it('stamps the remembered name on a game at its first store, and a game\'s own settings over it', async () => {
    CreditDefaults.set({ by: 'Fulgren', agent: 'with Claude' });
    await designGameHandler(quick('a'));
    expect(stored('a').credits).toMatchObject({ by: 'Fulgren', agent: 'with Claude' });
    await designGameHandler({ ref: 'a', credits: { depth: 'detailed', agent: null } });
    expect(stored('a').credits.by).toBe('Fulgren');
    expect(stored('a').credits.depth).toBe('detailed');
    expect(stored('a').credits.agent).toBeUndefined();
    // (a label alone credits no one: with no name kept, a new game is stored as it always was)
    CreditDefaults.set({ by: null });
    await designGameHandler(quick('b'));
    expect(stored('b').credits).toBeUndefined();
  });

  it('refuses what a call cannot set, before anything is written', async () => {
    await expect(designGameHandler({ ref: 'x', credits: { studio: '9.9.9' } })).rejects.toThrow(/stamped by a run/);
    await expect(designGameHandler({ ref: 'x', credits: { name: 'Fulgren' } })).rejects.toThrow(/credits\.name is not a credits setting/);
    await expect(designGameHandler({ ref: 'x', credits: { remember: true } })).rejects.toThrow(/remember keeps a `by` or an `agent`/);
    await expect(designGameHandler({ ref: 'x', credits: { depth: 'long' } })).rejects.toThrow(/quick \| detailed/);
    expect(stored('x')).toBeUndefined();
  });
});

describe('create_game credits', () => {
  it('stamps an arena game with the kept name and the studio that made it; never a light-shell game', async () => {
    const { createGameHandler } = await import('./create-game.js');
    const { scaffoldGameFromKit } = await import('@/lib/graph/game/kits.js');
    const kit = scaffoldGameFromKit('dungeon-crawler', { title: 'Crypt', levels: [{ ref: 'cg-crypt-1', exit: [20, 0, 0] }] });
    for (const ref of Object.keys(kit.levelChannels)) SketchRepository.create({ ref, title: ref, manifest: { kind: 'controllable', entities: [{ id: 'hero', rule: { type: 'walk' }, transform: { pos: [0, 0, 2] } }], game: kit.levelChannels[ref] } });
    const game = (ref) => ({ title: 'Crypt', store: kit.store, levels: kit.gameLevels, allow_unaudited: true, ref });
    await createGameHandler(game('cg-plain'));
    expect(stored('cg-plain').credits).toBeUndefined();
    CreditDefaults.set({ by: 'Fulgren' });
    await createGameHandler(game('cg-arena'));
    expect(stored('cg-arena').credits).toEqual({ by: 'Fulgren', studio: getServerVersion() });
  });
});

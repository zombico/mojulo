// Isolate to in-memory SQLite before any import that pulls db/index.js (the hero is stored, then read by its ref).
process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

// A SABER DRAWN ONLY TO CUT on a STORED hero (world-scene.js `heldM`): a game's adopted hero or co-star is a figure by
// `heroRef`, not an inline spec; what its hand holds is marked all the same, so the page shows the saber only through a
// cut (the Galaxy Boy game's Astro Girl, a co-star by ref, had hers out at rest).
import { describe, it, expect } from 'vitest';
import { createCharacterHandler } from '@/lib/mcp/tools/create-character.js';
import { herobotSpec } from '../gameworld/herobots.js';
import { feelRule } from '../gameworld/feel/lower.js';
import { playerWorld } from '../playscape/player.js';
import { resolveWorldScene } from './world-scene.js';

describe('a stored hero\'s saber, drawn only to cut', () => {
  it('a hero by heroRef holding a saber, on a rule that sheathes it, has its held corners marked', async () => {
    await createCharacterHandler({ as: 'hero', spec: herobotSpec('astro-girl'), ref: 'ag-held' });
    const rule = feelRule({ pole: 'galaxy-boy', variant: 'saber' });
    expect(rule.sheathe).toBe(true);
    const W = playerWorld({ heroRef: 'ag-held', id: 'hero', rule });
    W.figures = Object.fromEntries(Object.entries(W.figures).map(([k, f]) => [k, { ...f, light: 'cel' }]));
    const { payload } = await resolveWorldScene({ ref: 'held', kind: 'controllable', manifest: W });
    const parts = Object.values(payload.figures).flatMap((f) => f.parts ?? []);
    expect(parts.some((p) => p && p.heldM)).toBe(true);
  }, 240_000);
});

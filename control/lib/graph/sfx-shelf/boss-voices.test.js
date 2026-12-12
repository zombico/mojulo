import { it, expect, vi } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { forgetLibrary } from '../sound-library/library.js';
import { sfxSound } from './resolve.js';
import { bossAudio } from '../scene/channels/boss-audio.js';

it('separates the synthesized warnings and attacks and prefers a single installed take', () => {
  const dir = mkdtempSync(join(tmpdir(), 'boss-sounds-'));
  vi.stubEnv('MOJULO_SOUNDS_DIR', dir);
  try {
    const moves = ['charge', 'lunge', 'scythe'].map((pattern) => ({ pattern }));
    const { director } = bossAudio({ entities: [{ rule: { boss: { moves } } }] });
    for (const { tell, strike } of Object.values(director.moves)) {
      expect(tell.some((g) => g.type === 'sweep')).toBe(true);
      expect(strike).not.toEqual(tell);
    }
    const fallback = sfxSound('boss-lunge').gestures;
    const id = '0123456789abcdef';
    const card = { shelf: 'boss-lunge', variants: [{ id, seconds: 0.3 }] };
    writeFileSync(join(dir, 'library.json'), JSON.stringify({ cards: { generic: card, custom: { ...card, flavor: 'ebon' } } }));
    forgetLibrary();
    expect(sfxSound('boss-lunge').gestures).toEqual(fallback);
    // Only the resolver checks presence here. No sample decoding in this test.
    mkdirSync(join(dir, 'masters'));
    writeFileSync(join(dir, 'masters', id + '.wav'), '');
    forgetLibrary();
    for (const [flavor, library] of [[null, 'generic'], ['ebon', 'custom']]) {
      expect(sfxSound('boss-lunge', { flavor }).gestures).toEqual([{ type: 'sample', library, dur: 0.3, fallback }]);
    }
  } finally {
    vi.unstubAllEnvs();
    forgetLibrary();
    rmSync(dir, { recursive: true, force: true });
  }
});

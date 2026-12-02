// A GAME'S CREDITS as its manifest carries them: an arena game's credit on its generated about page, a light-shell
// game's roll read off its front for the export; the studio named the one way everywhere.
import { describe, it, expect } from 'vitest';
import { studioName, arenaCredits, creditsLine, gameCredits, STUDIO } from './game-credits.js';
import { scaffoldGameFromKit } from './kits.js';
import { validateGameManifest } from './game-manifest.js';
import { resolveGame } from './game-resolve.js';

const GEOM = { title: 'Credit Crypt', levels: [{ ref: 'crypt-1', exit: [20, 0, 0] }] };
function arena(extra = {}) {
  const out = scaffoldGameFromKit('dungeon-crawler', GEOM);
  const store = {};
  for (const ref of Object.keys(out.levelChannels)) store[ref] = { manifest: { kind: 'controllable', entities: [{ id: 'hero', rule: { type: 'walk' }, transform: { pos: [0, 0, 2] } }], game: out.levelChannels[ref] } };
  const manifest = { kind: 'game', title: GEOM.title, store: out.store, levels: out.gameLevels, menu: { entries: [{ id: 'play', title: 'Play', kind: 'levels' }] }, ...extra };
  return { manifest, about: () => resolveGame(manifest, (r) => store[r] || null, (r) => `/api/sketches/${r}/world`).menu.find((en) => en.kind === 'about') };
}

describe('a game\'s credits', () => {
  it('names the studio one way: its version as stamped, the operator\'s label beside it', () => {
    expect(studioName()).toBe(STUDIO);
    expect(studioName({ studio: '3.2.0', agent: ' with Claude ' })).toBe('mojulo studio 3.2.0 with Claude');
    expect(arenaCredits({ studio: '3.2.0' })).toBeNull();
    expect(arenaCredits({ by: ' Fulgren ', studio: 'latest', agent: '' })).toEqual({ by: 'Fulgren' });
    expect(creditsLine(arenaCredits({ by: 'Fulgren', studio: '3.2.0' }))).toBe('Made by Fulgren with mojulo studio 3.2.0');
  });

  it('an arena game carries its credit on its about page; a game without one reads as it always did', () => {
    const plain = arena();
    expect(plain.about().body.some((p) => p.startsWith('Made by'))).toBe(false);
    const credited = arena({ credits: { by: 'Fulgren', studio: '3.2.0' } });
    expect(validateGameManifest(credited.manifest).ok).toBe(true);
    expect(credited.about().body.at(-1)).toBe('Made by Fulgren with mojulo studio 3.2.0');
    expect(credited.about().body.slice(0, -1)).toEqual(plain.about().body);
    // (a light-shell game rolls its front's credits; a malformed credit is said)
    expect(validateGameManifest({ ...credited.manifest, shell: 'play', menu: undefined }).errors.join(' ')).toMatch(/credits is an arena game's credit/);
    expect(validateGameManifest(arena({ credits: { by: '' } }).manifest).errors.join(' ')).toMatch(/credits is \{ by/);
  });

  it('reads the roll a light-shell game carries, for an export to write beside it', () => {
    expect(gameCredits({ title: 'T' })).toBeNull();
    expect(gameCredits({ title: 'T', front: { credits: {} } })).toBeNull();
    const roll = [{ role: 'A game by', names: ['Fulgren'] }];
    expect(gameCredits({ title: 'T', front: { credits: { roll, thanks: 'to all', attribution: true } } })).toEqual({ title: 'T', roll, thanks: 'to all' });
  });
});

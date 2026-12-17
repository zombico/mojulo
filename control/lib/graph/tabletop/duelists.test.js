import { it, expect } from 'vitest';
import { holoManifest, holoArenaData } from './holo-arena.js';
import { holoChannelScript } from '../scene/channels/holo.js';

it('stores only seat refs and emits the character renderer only with resolved bodies', () => {
  const characters = ['runner', 'keeper'];
  const { holo } = holoManifest({ game: 'checkers', characters });
  expect(holo.characters).toEqual(characters);
  const bare = holoArenaData(holo);
  const cast = holoArenaData(holo, { bodies: { runner: { parts: [] } } });
  expect(cast.G).toEqual(bare.G);
  expect(cast.L).toEqual(bare.L);
  expect(holoChannelScript(bare).includes('function athleteRig')).toBe(false);
  expect(holoChannelScript(cast)).toContain('function poseDuelists');
  expect(() => new Function(holoChannelScript(cast))).not.toThrow();
  expect(() => holoManifest({ game: 'chess', characters: ['ok', 'bad/ref'] })).toThrow(/characters/);
});

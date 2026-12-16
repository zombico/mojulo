import { expect, it } from 'vitest';
import { patternTile } from './patterns.js';
import { plankPalette } from './plank-field.js';

it('recognises only the exact wide-plank recipe and its canonical image', () => {
  const key = 'finish:wide-plank:#ff0080:#010203';
  const tile = patternTile(key);
  expect(plankPalette(key, tile)).toEqual([[1, 0, 128 / 255], [1 / 255, 2 / 255, 3 / 255]]);
  // Straight planks can have the same pixel bytes but cover a different span of floor.
  expect(plankPalette(key.replace('wide', 'straight'), tile)).toBeNull();
  expect(plankPalette(key, tile + 'changed')).toBeNull();
  expect(plankPalette(key + ':#ffffff', tile)).toBeNull();
  expect(plankPalette(key, null)).toBeNull();
});

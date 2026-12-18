import { it, expect } from 'vitest';
import { portraitUV } from './anime-portrait.js';
it('anchors to the nose below the eyes even with a projecting brow', () => {
  const eyes = [
    { x: 1, y: 2 },
    { x: -1, y: 2 },
  ];
  expect(portraitUV([0, 3, 4, 0, 1, 2, 1, 1, 1], eyes)).toEqual([0, 1, 0, 0, 0.5, 0]);
});
it('tracks eye roll and scale', () => {
  expect(
    portraitUV(
      [2, -2, 3, 4, 0, 1],
      [
        { x: 0, y: 0 },
        { x: 4, y: 4 },
      ],
    ),
  ).toEqual([0, 0, 0.5, 0]);
});
it('rejects ambiguous frames', () =>
  expect(() =>
    portraitUV(
      [],
      [
        { x: 0, y: 1 },
        { x: 0, y: 1 },
      ],
    ),
  ).toThrow());

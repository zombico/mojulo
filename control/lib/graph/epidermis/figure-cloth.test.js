import { expect, it } from 'vitest';
import { dressedPagePaint, figureCloth } from './figure-cloth.js';

it('shares metric cloth coordinates and skips solid layers on colour-only outputs', () => {
  const slots = Array.from({ length: 8 }, (_, k) => 's' + k);
  const stations = [0, 1, 2].map(i => ({
    id: 'row' + i,
    points: Object.fromEntries(slots.map((s, k) => [s, [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4), i]])),
  }));
  const parts = {}, provenance = [], faces = [], groups = ['Bottom', 'Top'];
  for (const group of groups) {
    const part = group + '_piece';
    parts[part] = { group, stations, slots, garment: true };
    faces.push([[0, 0], [0, 1], [1, 0]].map(([i, k]) =>
      provenance.push({ part, station: stations[i].id, slot: slots[k] }) - 1));
  }
  const mesh = { faces, groups, provenance }, recipe = { parts };
  // (tweed: a pattern with no lines, the one to show on a fitted top for now)
  const language = { top: { pattern: 'tweed' } };
  expect(figureCloth(mesh, recipe, {}, false)).toBeNull();
  const full = figureCloth(mesh, recipe, language, true);
  const page = figureCloth(mesh, recipe, language, false);
  expect(page.faceOf(0)).toBeNull();
  expect(page.islands.map(i => i.part)).toEqual(['Top_piece']);
  expect(page.faceOf(1)).toEqual({ island: 0, uv: full.faceOf(1).uv });
});

it('keeps skin light correction separate from the cloth palette and rig classifier', () => {
  const mesh = { faces: [[0, 1, 2], [4, 2, 3], [5, 6, 7]] };
  const skin = { key: 'heroSkin', url: 'atlas', painted: fi => fi === 0,
    light: () => '#ffffff', uvAt: () => [0, 0],
    clothUV: fi => fi === 1 ? [[.2, .5], [.8, .6], [.3, .4]] : null };
  const page = dressedPagePaint(mesh, skin);
  expect(page.painted(1)).toBe(true);
  expect(page.uvAt({ vi: 2 })).toEqual([.8, .6]);
  expect(page.light('#306080')).toBe('#306080');
  expect(skin.painted(1)).toBe(false);
  expect(page.painted(0)).toBe(true);
  expect(page.light('#306080')).toBe('#ffffff');
  expect(page.uvAt({ vi: 2 })).toEqual([0, 0]);
  expect(page.painted(2)).toBe(false);
});

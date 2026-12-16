import { it, expect } from 'vitest';
import { layoutSideMap } from './layout.js';
import { openingSideMap } from './opening.js';
import { sideMapPlay } from './play.js';
import { readSideMap } from './zones.js';
import { readFeel } from '../feel/lower.js';
import { reachOf } from '../feel/reach.js';

const reach = reachOf(readFeel({ pole: 'galaxy-boy', takes: true }));
const play = m => sideMapPlay(layoutSideMap(m, { reach, stature: 1.67 }), { stature: 1.67 });

it('keeps art optional and all gameplay surfaces unchanged', () => {
  const map = openingSideMap(), original = play(map);
  const decorated = original.camera.zones.filter(z => z.panorama);
  expect(decorated.map(z => z.panorama.theme)).toEqual(['relay', 'sunrise']);
  for (const { panorama } of decorated) {
    expect(panorama.image).toBeUndefined();
    expect(panorama.floors.length).toBeGreaterThan(0);
    for (const [a,b,z0,z1] of panorama.floors) {
      expect(original.colliders).toContainEqual({ min: [-1.5,a,z0], max: [1.5,b,z1] });
    }
  }
  for (const zone of map.zones) delete zone.panorama;
  for (const zone of decorated) delete zone.panorama;
  expect(play(map)).toEqual(original);
});

it('accepts relative artwork on outdoor runs only', () => {
  const read = (image, open = true, theme = 'relay') => readSideMap({ zones: [
    { run: 'across', screens: 2, open, panorama: { theme, image } },
  ] });
  expect(read('sky/radio.webp').zones[0].panorama.image).toBe('sky/radio.webp');
  for (const image of ['../a.png', 'https://example.org/a.jpg', 'sky/a.svg', null]) {
    expect(() => read(image)).toThrow(/panorama/);
  }
  expect(() => read('a.png', false)).toThrow(/panorama/);
  expect(() => read('a.png', true, 'bad')).toThrow(/panorama/);
});

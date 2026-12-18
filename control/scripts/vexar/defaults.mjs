import { speciesPlan } from '../../lib/graph/fauna/species.js';
import { heroRecord, expandLayeredManifest } from '../../lib/mcp/tools/layered.js';
export function examples() {
  const house = {
    kind: 'floorplan',
    windows: true,
    furnish: true,
    rooms: [
      { x: 0, y: 0, w: 18, h: 14, glyph: 'L' },
      { x: 18, y: 0, w: 5, h: 14, glyph: 'H' },
      { x: 23, y: 0, w: 12, h: 14, glyph: 'B' },
    ],
    doors: [
      { x: 18, y: 10, edge: 'W' },
      { x: 23, y: 4, edge: 'E' },
      { x: 20, y: 14, edge: 'S', entry: true },
    ],
  };
  const inputs = {
    apartment: { kind: 'interior', house, room: 'lounge', style: 'japandi' },
    shop: { kind: 'store', card: 'bookstore' },
    vehicle: { kind: 'vehicle-instance', type: 'airliner', decoration: { scheme: 'teal' } },
    wolf: { kind: 'layered', plan: speciesPlan('wolf') },
    town: {
      kind: 'geocube',
      cube: 'valley-morning',
      show: 'geotown',
      seed: 4,
      geotown: { evoke: 'metro', grid: [1, 1], hills: { height: 6 }, margin: 12 },
    },
    anime: {
      kind: 'layered',
      hero: heroRecord({
        cast: 'female',
        head: 'anime',
        animeStyle: 'modern-anime',
        look: 'heroine',
        outfit: ['tee', 'trousers', 'boots'],
        gesture: 'relaxed',
      }),
    },
    figure: {
      kind: 'layered',
      hero: heroRecord({
        cast: 'male',
        head: 'landmark',
        outfit: ['tee', 'trousers', 'boots'],
        gesture: 'relaxed',
      }),
    },
  };
  return Object.fromEntries(Object.entries(inputs).map(([name, m]) => [name, expandLayeredManifest(m)]));
}

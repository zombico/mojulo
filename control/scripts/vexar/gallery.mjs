import { readFileSync, writeFileSync } from 'node:fs';
const root = process.argv[2];
const rows = [
  [
    'apartment',
    'Apartment',
    'Japandi lounge',
    'Follow the light across the sofa, lamp and far wall. The ceiling receives light but stays out of the shadow map.',
  ],
  [
    'shop',
    'Bookstore',
    'Fitted interior',
    'Compare the shelf tops and the gaps between the books. The existing ambient occlusion bake stays in place.',
  ],
  [
    'vehicle',
    'Airliner',
    'Vehicle studio',
    'Look beneath the wing and along the fuselage. The shadow grounds the model on the same studio grid.',
  ],
  [
    'town',
    'GeoTown',
    'Street level',
    'The town inherits its direction from the existing valley-morning sky. Look at the trees and the pavement.',
  ],
  [
    'anime',
    'Anime',
    'Modern anime heroine',
    'Watch the face, neck and shirt. This is the ordinary character preview with no Afterglow or Cels treatment.',
  ],
  [
    'figure',
    'Landmark',
    'Human figure',
    'Compare the shoulders and jaw. The additional light also reveals some facets in the underlying mesh.',
  ],
  [
    'wolf',
    'Wolf',
    'Layered mesh',
    'The cast shadow and the contact under the paws are easier to see here than in the portraits.',
  ],
  [
    'sand',
    'Sand wolf',
    'Surface samples',
    'The same wolf was sampled from unshaded faces. Compare the feet, underside and tail against the neutral floor.',
  ],
  [
    'mixed',
    'Oak arcade',
    'Sand + Rendrant + mesh',
    'The wolf, plank floor, glazed vessels and architecture share a single light field. Look for the warm bounce under the body.',
  ],
];
const data = rows.map(([id, title, sub, note], i) => ({
  id,
  title,
  sub,
  note,
  field: i >= 7,
  images: ['before', 'after'].map(
    (side) => 'data:image/png;base64,' + readFileSync(root + '/' + id + '-' + side + '.png').toString('base64'),
  ),
}));
writeFileSync(
  process.argv[3],
  readFileSync('scripts/vexar/gallery.html', 'utf8').replace('/*plates*/', () => JSON.stringify(data)),
);

/**
 * THE STORYBOOK CUBE — a small geocube (era/geocube.js) for a story slide's STAGE: the ground a painted plate's people
 * stand on, built and lit in 3D, so a character stands IN its picture (its feet in the grass, the path running past it)
 * where a cut-out stood on painted ground. Its look is the plates' near ground (matte-paint/story-plate.js): a soft
 * green meadow under a quiet sky, a worn earth way, a sand shore; and the castle's rooms the far citadel stands for,
 * its great hall and its dungeon, in the kingdom's stone with one royal blue.
 *
 *   STORY_CUBE      the cube document ({ from: 'bright-meadow', … }), read by readGeocube
 *   STORY_STAGES    { <stage>: { domain, inside, road?, dim?, colour? } }: what a plate's `stage` may name, the cube's
 *                   domain it is shot in, whether it is a room, whether the character stands on the way (the road) or off
 *                   it, how much darker than the hour it is laid, and its own colours over the cube's (a dungeon under
 *                   the castle)
 *
 * Pure data.
 */
const f = Object.freeze;

export const STORY_CUBE = f({
  from: 'bright-meadow', id: 'storybook', title: 'Storybook',
  reads: 'The near ground of a painted storybook: a soft meadow and its worn way, a sand shore, and the castle\'s great hall and dungeon',
  // (the plates' greens, their sand and earth; the kingdom's pale stone, one royal blue for what matters)
  colour: f({ grass: '#5d8a3c', foliage: '#35562e', sand: '#d8c49a', floor: '#8a6a4a', stone: '#d8cdb8', trim: '#f3ead8', accent: '#2e4a8a' }),
  outside: f({
    terrains: f({
      shore: f({ reads: 'A sand shore, the grass thin over it', colour: f({ grass: '#c9b98a', foliage: '#8a8a5a' }) }),
    }),
  }),
  inside: f({
    interiors: f({
      hall: f({ reads: 'The castle\'s great hall: a nave of pale stone under its vault, lancets at its end, torches down its sides', bones: 'gothic-nave', size: f([12, 20, 11]) }),
      dungeon: f({ reads: 'The castle\'s dungeon: a low cold chamber cut under it, lamps in its walls', bones: 'catacomb', size: f([10, 12, 5]) }),
    }),
  }),
  domains: f({
    meadow: f({ reads: 'The meadow by the way' }),
    road: f({ reads: 'On the way itself' }),
    shore: f({ reads: 'The shore', terrain: 'shore' }),
    hall: f({ reads: 'In the castle\'s great hall', interior: 'hall' }),
    dungeon: f({ reads: 'Down in the castle\'s dungeon', interior: 'dungeon' }),
  }),
});

export const STORY_STAGES = f({
  meadow: f({ domain: 'meadow', inside: false }),
  road: f({ domain: 'road', inside: false, road: true }),
  shore: f({ domain: 'shore', inside: false }),
  hall: f({ domain: 'hall', inside: true }),
  // (the dungeon in cold dark stone, its far wall slate: the crystal the one bright thing in it)
  dungeon: f({ domain: 'dungeon', inside: true, dim: 0.6, colour: f({ stone: '#6a6660', trim: '#8a847a', floor: '#4a443e', accent: '#3a3e4a' }) }),
});

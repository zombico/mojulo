/**
 * THE MACHI PLAN — a town laid from Asian principles, not the geotown's North American plot (front yard, house, side
 * yards, back yard). A geotown spec that names `plan: 'machi'` is laid here (geotown/scene.js hands it on); without the
 * key the geotown is as it was. The principles, each a layer or a law (laws.js):
 *
 *   1 the building holds its lot: open ground lies inside it (a pocket court, a garden behind the house's back wing) or
 *     to its sun, never as a yard between it and the lane and never a lawn behind it
 *   2 frontage is dear and depth cheap: on a trading street a lot is a few metres wide and many deep (the eel's bed)
 *   3 the lane is a shared surface: no kerb and no walk, a stone gutter at each edge, the houses built to it
 *   4 the edge is a wall: the building's own face to the lane, an earthen wall or a bamboo fence at its back
 *   5 the sun orients a free-standing house: its garden on its south side, whichever way its lane runs
 *   6 the sacred is woven in: a shrine where a lane ends, through its torii and up its approach in its grove
 *   7 the town meets its fields abruptly: paddies, terraced on the land, from the last lot's back wall
 *   8 the roofscape is the identity: heavy tile, a pent roof between the storeys run on from house to house
 *
 * A REGION is a row (its section, its lots' rails, its paints, its trees, its fleet); a BLOCK a row, a piece of the
 * layout (how its lane joins and its lots are laid); a LOT a row (its plan: the surfaces it holds and what stands on
 * them). Only what is built is listed.
 *
 *   MACHI_KEYS, BLOCKS, PIECE_LETTERS, LOTS, SURFACES, REGIONS
 */

/** The settings of a machi plan (the geotown spec's keys when it names `plan`). */
export const MACHI_KEYS = Object.freeze(['plan', 'region', 'layout', 'cell', 'modern', 'hills', 'roji', 'wires', 'margin']);

/**
 * The PIECES a machi is composed of, each a cell of its layout (a letter a piece, as a geotown's neighbourhood speaks its
 * segments). A piece that carries a lane (`lane`) joins every lane-carrying neighbour: the lane's shape in a cell is its
 * joins' (a straight, a bend, a tee, a crossing; one join runs straight through, none runs west to east), and a lane
 * that leaves the layout runs on through the fields to the frame's edge, a PORT. A shrine joins one neighbour only, the
 * lane ending at its torii. Rows of lots line every lane's sides (`lots`: the row's type, and the type at a row's end where
 * the street ends), turning its corners; what the rows leave is paddy.
 */
export const BLOCKS = Object.freeze({
  shukuba: Object.freeze({
    letter: 'T', lane: 'lane',
    read: 'a stretch of the post town: townhouses built to the lane both sides, each a deep lot (its house, a pocket court, a back wing, a garden and a storehouse), narrow lanes between them back to the paddies, a free-standing house where the street ends',
    lots: Object.freeze({ street: 'machiya', ends: 'ie' }),
  }),
  houses: Object.freeze({
    letter: 'H', lane: 'street',
    read: 'a lane of free-standing houses (an asphalt lane, its edge lines and its concrete gutters), each in its walls with its garden to its south and its car inside its gate',
    lots: Object.freeze({ street: 'ie', ends: 'ie' }),
  }),
  modern: Object.freeze({
    letter: 'M', lane: 'street',
    read: 'a contemporary street: an asphalt lane between its white edge lines and its concrete gutters, built up with small shop buildings of two to four storeys, an apartment block with its open gallery and its stair, a mansion block, a coin car park, and a convenience store with its car park where the street ends',
    lots: Object.freeze({ mix: Object.freeze({ tenpo: 5, apato: 2, mansion: 0.8, parking: 1.4 }), ends: 'konbini' }),
  }),
  shrine: Object.freeze({
    letter: 'S', lane: 'end',
    read: 'a shrine filling its cell: its torii where the lane meets it, its flagged approach, its stone lanterns, its hall at the far side, its grove round its edges',
  }),
  road: Object.freeze({
    letter: 'R', lane: 'road',
    read: 'the road on between the town\'s pieces through the paddies, no lots along it',
  }),
  fields: Object.freeze({
    letter: 'F', lane: null,
    read: 'paddies, terraced on the land, no lane through them',
  }),
});
/** A layout's letters, each its piece. */
export const PIECE_LETTERS = Object.freeze(Object.fromEntries(Object.entries(BLOCKS).map(([id, b]) => [b.letter, id])));

/** What a lot holds, a row a type: its frontage and depth rails (m), its plan's parts and what stands on them. */
export const LOTS = Object.freeze({
  machiya: Object.freeze({
    read: 'a townhouse on a deep narrow lot: its main house built to the lane (its ground storey a shop or a lattice-fronted room under a pent roof, a low upper storey under the tile), a pocket court behind it with its corridor, the back wing, then a garden and a whitewashed storehouse to the back wall',
    frontage: Object.freeze([4.5, 7.5]), house: Object.freeze([8, 11]), court: Object.freeze([2, 3.5]), wing: Object.freeze([4.5, 7]),
    kura: Object.freeze({ least: 7, share: 0.6, w: [3.6, 4.6], d: [4.6, 5.6] }),
    storeys: Object.freeze({ ground: 3.0, upper: [2.0, 2.4] }), shop: 0.55, open: 0.22,
  }),
  ie: Object.freeze({
    read: 'a free-standing house of two storeys under a hip-and-gable tile roof, standing in its lot with a strip round it, its garden on its south side and a veranda onto it, a block wall and its gate to the lane, a stall for a small car inside the gate on a gravel forecourt',
    frontage: Object.freeze([9, 15]), body: Object.freeze({ w: [7, 9], d: [6.4, 9.4] }), gap: 1, storeys: 2, storeyH: 2.8, open: 0.3,
  }),
  // the CONTEMPORARY lots: what a townhouse's lot is rebuilt as (a townhouse piece's `modern` share), and what a modern
  // street is built of. `wall`: it holds the street's wall; `forecourt`: its open ground may lie before it
  tenpo: Object.freeze({
    read: 'a small shop building of two to four storeys built to the lane: its shopfront glazed behind its roller shutter under a sign band, a blade sign on some, tiled or panelled storeys over it with aluminium windows, a balcony and its air conditioner, a flat roof behind its parapet, a paved yard behind',
    frontage: Object.freeze([4.5, 10]), body: Object.freeze([9, 14]), storeys: Object.freeze([2, 4]), open: 0.15, wall: true,
  }),
  parking: Object.freeze({
    read: 'a coin car park: asphalt, white stall lines and wheel stops, its pay machine and its sign, a vending machine at its corner, some of its stalls taken',
    frontage: Object.freeze([5, 18]), open: 0, forecourt: true,
  }),
  apato: Object.freeze({
    read: 'a two-storey apartment block set back behind its parking: its units\' doors along an open gallery reached by an outside stair, siding under a low slate roof',
    frontage: Object.freeze([10, 16]), setback: Object.freeze([3, 5]), body: Object.freeze([8, 10]), side: 0.8, storeys: 2, open: 0.1, forecourt: true,
  }),
  mansion: Object.freeze({
    read: 'a mansion block of four to six storeys: tiled, its balconies along its front behind frosted panels, its entrance under a canopy, its residents\' parking behind',
    frontage: Object.freeze([14, 24]), setback: Object.freeze([2, 3]), body: Object.freeze([10, 13]), side: 1, storeys: Object.freeze([4, 6]), open: 0, wall: true, forecourt: true,
  }),
  konbini: Object.freeze({
    read: 'a convenience store where the street ends: a white box with its glass front under a coloured fascia band, its car park before it, its vending machines and its pole sign',
    frontage: Object.freeze([14, 20]), park: Object.freeze([8, 10]), body: Object.freeze([10, 12]), side: 1, open: 0, forecourt: true,
  }),
});

/** Every square metre of a machi is one of these. `soft`: it grows (there is no lawn among them). */
export const SURFACES = Object.freeze({
  lane: { read: 'the shared lane: stone and earth, no kerb and no walk, the houses built to its gutters', soft: false },
  gutter: { read: 'a stone-lined gutter along the lane\'s edge (the sokkō), water running in it', soft: false },
  road: { read: 'the road on through the fields beyond the town', soft: false },
  roji: { read: 'a narrow lane between two lots from the street back to the paddies, flagged', soft: false },
  house: { read: 'a house\'s ground: its main house, its back wing, its corridor', soft: false },
  court: { read: 'a pocket court (tsuboniwa): gravel, a stone and a small tree, light into the house', soft: true },
  garden: { read: 'a garden behind the house or to its south: gravel, moss, clipped pine and maple, a stepping path', soft: true },
  kura: { read: 'a storehouse\'s ground', soft: false },
  stall: { read: 'a car\'s stall inside a house\'s gate', soft: false },
  street: { read: 'a contemporary street: asphalt between white edge lines, its gutters concrete under grates', soft: false },
  service: { read: 'a shop building\'s paved yard behind it', soft: false },
  carpark: { read: 'a car park: asphalt, its stalls lined', soft: false },
  gap: { read: 'the strip round a free-standing house, gravel', soft: false },
  precinct: { read: 'a shrine\'s precinct: raked gravel under its grove', soft: true },
  sando: { read: 'the shrine\'s approach, flagged, from its torii to its hall', soft: false },
  paddy: { read: 'a rice paddy, flooded and planted, level within its bunds', soft: true },
  bund: { read: 'a paddy\'s bund (aze): a raised earth path between the paddies, and a bank too narrow for a paddy', soft: true },
  grove: { read: 'a bamboo grove at the fields\' edge, where the paddies give way to the hills', soft: true },
});
export const SURFACE_IDS = Object.freeze(Object.keys(SURFACES));

/** A region: how its machi is measured and dressed. */
export const REGIONS = Object.freeze({
  japan: Object.freeze({
    read: 'a Japanese post town (a Tsumago, a Narai): dark timber under grey tile, a whitewashed storehouse behind, lattice fronts and noren, a stone gutter each side of the lane, paddies to the hills',
    lane: Object.freeze({ width: [5, 6.5], gutter: 0.45, drop: 0.22 }), cell: Object.freeze({ least: 64, most: 160, default: 80 }),
    row: Object.freeze({ depth: [20, 28] }), roji: Object.freeze({ width: 1.8, every: [32, 60] }),
    paddy: Object.freeze({ w: [22, 34], d: [14, 22], bund: 0.6, rise: 0.28, fields: 34 }),
    shrine: Object.freeze({ sando: 3, hall: [9, 7.5] }),
    // (the share of its townhouses' upper storeys in plaster, the rest dark timber under a lattice)
    plaster: 0.3,
    // (the share of its townhouse pieces' lots rebuilt as contemporary ones: a shop building, or a coin car park; 0 a
    // preserved district)
    modern: 0.25, rebuilt: Object.freeze({ tenpo: 4, parking: 1 }),
    pitch: Object.freeze({ main: 25, pent: 18, kura: 27, ie: 27 }),
    paint: Object.freeze({
      timber: ['#4a3528', '#3f2e24', '#55402f', '#5b3a2a'], bengara: '#6e3024', plaster: ['#ece7dc', '#e7dfcf', '#d9ccb4'], kura: '#f1eee6', skirt: '#3c3e41',
      tile: '#5c6067', ridge: '#45484d', lattice: ['#3b2b21', '#6e3024', '#4a3528'], recess: '#1f1b18', noren: ['#2c3e66', '#b88a3a', '#5a3a2a', '#3e5a4a', '#7a2c2c'],
      lantern: ['#c43a2c', '#ece4d2'], bamboo: '#b9a36c', wall: '#b7a487', stone: '#9a968d', copper: '#6f9a8b', torii: '#cf4a2c', black: '#2a2624',
      siding: ['#d9d3c7', '#c8bfae', '#8d7f6c', '#e6e2da'], cladding: ['#d8d1c3', '#9a9d9f', '#b9a58c', '#e8e4dc', '#7d6f62'], concrete: '#a6a39c', flatroof: '#8c8a85',
      alu: '#c3c6c8', shutter: '#b5b8ba', sign: ['#1f5fa8', '#c8372d', '#2f8a4c', '#e2a524', '#f2efe6', '#3a3d42'], rail: '#d8dcde', frosted: '#cfd8dc', asphalt: '#55585c', line: '#f2f0e8',
      vending: ['#c8372d', '#1f5fa8', '#f2efe6', '#2f8a4c'], mirror: '#e2742a', glassLit: '#9fb6c2', band: ['#2f8a4c', '#e2742a', '#1f5fa8', '#c8372d'], glass: '#33404c', pole: '#a7a59f', wire: '#1e2022', block: '#bdb8ad', water: '#6f8f86', rice: '#7aa257', earth: '#8a7358',
    }),
    trees: Object.freeze({ garden: ['maple', 'pine', 'cherry'], shrine: ['silverfir', 'fir', 'spruce'], sando: ['cherry'], grove: ['moso'] }),
    cars: Object.freeze({ 'kei-car': 5, minivan: 1 }),
    wires: true,
  }),
});

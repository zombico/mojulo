/**
 * THE GEOTOWN'S CARDS — what a neighbourhood is made of before anything is drawn: its SURFACES (every square metre of
 * the map is one of them, and each says what may grow on it), its SEGMENTS (a block segment: one block, its rows back to
 * back, each row a kind of frontage) and its PATTERNS (a block pattern: the streets' sections by rank, the rows' plots and
 * buildings, the laws' numbers, the finishes of its ground, the neighbourhoods its segments compose). A pattern is data:
 * a new neighbourhood is a card, not code. Its buildings speak its styles (era/arch-style.js): how they look in general
 * (their language: mass, cap, lights, door, socle), the finishes their material words.
 *
 *   SURFACES        { <surface>: { read, grows: [growth…], soft } }: `grows` what the scene may put on it (grass, a
 *                   street tree, a tree, a shrub), none on a hard surface; `soft` whether it counts as green ground
 *   SEGMENTS        { <type>: { read, axis, rows, site?, wide?, span? } }: a block segment's kind: `houses` two rows of
 *                   houses, `main-street` a row of shops on the main street and houses behind, `apartments` a walk-up and
 *                   houses; a SITE given to one program (sites.js): `park`, `school`, `sports`. A `wide` one spans the
 *                   cells its letter fills side by side in a layout (no street between them), and `span` cells alone
 *                   (a school or a sports field is two segments' ground).
 *                   `axis` the way its rows run when no main street turns it ('y': they face the streets east and west)
 *   PATTERNS        { <id>: the pattern }; PATTERN_IDS; DEFAULT_PATTERN. A pattern's STREETSCAPES (its `streetscapes`, the
 *                   first the default) are how close its neighbourhood is to the city, read from the sidewalk: each a
 *                   change to its street section, plots, houses and setback, and its street trees, parking and gates
 *   STREETSCAPE_SETTINGS   what a recipe may change over a streetscape: setback, gates, parking, trees
 *   GATE_SHARES, PARKING_SIDES   the words for gates (none, some, most, all) and the sides a street parks
 *   sectionOf(P, rank, bike?)   a street's right-of-way by its rank ('street', 'main' or 'major') and whether it has bike
 *                   lanes: { R, kerb, edge, verge, walk, half, row, lanes, lane, park, bike } (`bike` their width, 0 none)
 *   rowOf(P)        the residential street's
 *
 * Metres throughout; a street's carriageway its lanes, its parking and its bike lanes; `verge` and `walk` are each side's.
 */

export const SURFACES = Object.freeze({
  road: { read: 'the carriageway, kerb to kerb', grows: [], soft: false },
  verge: { read: 'the boulevard between the kerb and the walk: grass, and the street\'s trees at their stride', grows: ['grass', 'street-tree'], soft: true },
  walk: { read: 'the sidewalk, and the corners round each crossing', grows: [], soft: false },
  front: { read: 'a front yard: lawn from the walk to the house, a hedge or a shrub at its line', grows: ['grass', 'shrub'], soft: true },
  path: { read: 'the path from the walk to a door, and its steps', grows: [], soft: false },
  house: { read: 'the house\'s footprint: what it may build on', grows: [], soft: false },
  side: { read: 'a side yard: the passage beside a house, to the back', grows: [], soft: false },
  back: { read: 'a back yard: lawn, and a tree or two', grows: ['grass', 'tree', 'shrub'], soft: true },
  park: { read: 'a park: lawn and trees on the land as it lies, eased to the walks round it', grows: ['grass', 'tree'], soft: true },
  'park-path': { read: 'a path across a park', grows: [], soft: false },
  furnish: { read: 'the furnishing strip of a main street\'s walk, by its kerb: paving, its trees in pits under grates', grows: ['street-tree'], soft: false },
  service: { read: 'a service yard or a lot behind a shop or a walk-up: paving, bins, parking', grows: [], soft: false },
  drive: { read: 'a driveway: from the street down a mansion\'s side to its garage, or a parking pad in a front yard', grows: [], soft: false },
  parking: { read: 'a parking lane along the kerb, out of the carriageway: its stalls clear of every drive, cars in most', grows: [], soft: false },
  grounds: { read: 'a school\'s or a sports field\'s lawn: round its fields, before its building, trees along it', grows: ['grass', 'tree', 'shrub'], soft: true },
  field: { read: 'a playing field\'s turf, mown and marked: nothing grows on it but grass', grows: ['grass'], soft: true },
  court: { read: 'a hard court or a schoolyard: asphalt or acrylic, painted', grows: [], soft: false },
  track: { read: 'a running track round a field', grows: [], soft: false },
  infield: { read: 'a ball diamond\'s dirt', grows: [], soft: false },
  play: { read: 'a playground on its chips', grows: [], soft: false },
  lane: { read: 'a public lane or a narrow alley behind the lots: asphalt, garages and back doors opening onto it', grows: [], soft: false },
  piazza: { read: 'a paved square: setts or flags from wall to wall, its trees in pits, its cafe tables out, a fountain', grows: ['street-tree'], soft: false },
});
export const SURFACE_IDS = Object.freeze(Object.keys(SURFACES));

export const SEGMENTS = Object.freeze({
  houses: Object.freeze({ read: 'one block of houses, two rows back to back, their back yards meeting', axis: 'y', rows: Object.freeze(['houses', 'houses']) }),
  'main-street': Object.freeze({ read: 'shops built to the main street\'s walk, a narrow alley behind them, houses backing onto it from the street behind', axis: 'x', rows: Object.freeze(['shops', 'houses']), main: true, lane: 'alley' }),
  apartments: Object.freeze({ read: 'a walk-up on its lawn, its lot behind, and a row of houses back to back with it', axis: 'y', rows: Object.freeze(['apartments', 'houses']) }),
  park: Object.freeze({ read: 'a park: the land as it lies, paths across it, a playground and a pavilion', axis: 'y', rows: Object.freeze([]), site: 'park', wide: true, span: 1 }),
  school: Object.freeze({ read: 'a school: its building on its own lot facing its street, a schoolyard behind it, a staff lot beside it, its field and track behind', axis: 'y', rows: Object.freeze([]), site: 'school', wide: true, span: 2 }),
  lowrise: Object.freeze({ read: 'four-storey low-rise apartments, two rows back to back, each on its lawn, balconies over its front, its lot behind', axis: 'y', rows: Object.freeze(['lowrise', 'lowrise']) }),
  square: Object.freeze({ read: 'a square: a paved piazza, its church at its far side facing it, cafe tables and a fountain on it', axis: 'y', rows: Object.freeze([]), site: 'square', wide: true, span: 1 }),
  edge: Object.freeze({ read: 'a neighbourhood\'s edge: two-storey shops and offices facing its major street, a lane behind them, houses behind the lane facing their quiet street', axis: 'x', rows: Object.freeze(['avenue', 'houses']), major: true, lane: true }),
  sports: Object.freeze({ read: 'a local sports field: a ball diamond, a pitch under its lights, tennis courts, a field house and its lot', axis: 'y', rows: Object.freeze([]), site: 'sports', wide: true, span: 2 }),
  garden: Object.freeze({ read: 'garden apartments: brick blocks of flats set back on their lawns along both streets, their gardens meeting behind', axis: 'y', rows: Object.freeze(['garden', 'garden']) }),
});
export const SEGMENT_IDS = Object.freeze(Object.keys(SEGMENTS));
// a neighbourhood's layout words: a letter a segment
export const SEGMENT_LETTERS = Object.freeze({ H: 'houses', M: 'main-street', A: 'apartments', P: 'park', S: 'school', F: 'sports', E: 'edge', L: 'lowrise', Q: 'square', G: 'garden' });

const BAY_AND_GABLE = {
    read: 'a Victorian and Edwardian streetcar suburb (a Toronto Annex): long blocks of brick semis and detached houses, two and a half storeys with their gables to the street, each behind a front yard and a boulevard of maples, a deep back yard behind',
    // the houses' architectural style (era/arch-style.js): their language and material words, unless the recipe names one
    style: 'bay-and-gable',
    // the right-of-way: the carriageway its LANES (`lanes` of `lane` m, a parking lane `park` m each side, a bike lane
    // each side where the line has one, pattern.bikes), and each side's kerb, boulevard and walk. A local street fits
    // four cars across tightly: two lanes and a parked side each way. A MAIN street four lanes and parking each side, its
    // walk paved to the kerb, its trees in pits by it
    street: { lanes: 2, lane: 2.5, park: 2, kerb: 0.15, edge: 'verge', verge: 3, walk: 1.8 },
    main: { lanes: 4, lane: 3.2, park: 2.4, kerb: 0.15, edge: 'furnish', verge: 1.6, walk: 3.4 },
    // a MAJOR street, an arterial round the neighbourhood's edge: four lanes and parking each side, a narrower walk, a
    // strip by the kerb with a tree in a pit here and there (`trees`: its stride, the share planted)
    major: { lanes: 4, lane: 3.2, park: 2.4, kerb: 0.15, edge: 'furnish', verge: 1.2, walk: 2.6, trees: { stride: 14, share: 0.5 } },
    // BIKE lanes: their width (m) and the share of each rank's lines that get one each side, by the line's dice (a
    // layout's `bike` lines always)
    bikes: { w: 1.6, street: 0.3, main: 0.6, major: 0.5 },
    // a public lane behind an edge's avenue lots, between them and the houses' back yards; the share of those houses
    // with a garage off it, and the garage
    lane: { w: 5, garages: 0.45, garage: { w: 3.4, d: 6 } },
    // the narrow alley behind a main street's shops (their bins by their back doors, no parking yard)
    alley: { w: 3.4 },
    // a houses segment's ACCESS by its dice: a rear LANE (its houses' garages off it, the lane's), MUTUAL drives (a
    // shared drive straddling two buildings' side yards, `drive` m of each, from the walk past them to their garages at
    // the back, the share of the gaps between buildings that take one), COMPACT (each house its own drive from the walk
    // to its one-car garage beside it, `single`, its door `set` back of the house's front: each lot wider by the garage),
    // ALLEY (a rear lane, every house its one-car garage off it behind an `apron` it parks on), or none; `parked` the
    // share of drives and aprons with a car on them
    access: { lane: 0.3, mutual: 0.4, compact: 0, alley: 0, drives: 0.6, drive: 1.3, garage: { w: 3.2, d: 5.8 }, garages: 0.85,
      single: { w: 3.3, d: 6.2, set: 0.9 }, apron: 5.5, parked: 0.6 },
    // what its ground is finished in (era/arch-style.js MATERIAL_WORDS), laid as each word's tiles
    finishes: { road: 'asphalt', walk: 'pavement', furnish: 'brick-paving', path: 'brick-paving', side: 'gravel', service: 'asphalt', 'park-path': 'gravel', step: 'pavement', kerb: 'sawn-stone', drive: 'brick-paving', lane: 'asphalt', 'fence-board': 'boards', 'fence-brick': 'hand-brick', 'fence-stone': 'rubble' },
    // a block's length along its houses' street (one per row of blocks), and each row of plots' depth (one per town: the
    // streets run straight); a block is two rows deep, back to back
    block: { long: [150, 210], depth: [34, 40] },
    // a plot's frontage by its house's form; a corner plot is wider by `corner`, its flank a side yard to the cross street
    plot: { semi: [6.2, 7.6], detached: [8.5, 11], mansion: [17, 23], corner: 1.6 },
    mix: { semi: 0.75, detached: 0.25 },
    // a SPLIT semi: the share of semi pairs split into two flats each (two doors at the porch, a porch over a porch, a
    // steel stair at the back to the upper flat)
    duplex: { share: 0.55, read: 'a semi split into two flats: two doors side by side, a porch over the porch, a steel stair up the back to the upper flat' },
    // the front yard's depth, held along a block face (the street holds it)
    setback: [4.5, 6.5],
    // the house: its depth (a semi pair shares one), its storeys, the side yard a detached house keeps each side and a
    // semi keeps on its outer side (none at its party wall)
    house: { depth: [11, 14.5], storeys: [2, 3], side: [0.6, 1.2] },
    // the least back yard every plot keeps (m)
    back: 7.5,
    // a front path's width, from the walk to the door
    path: 1.2,
    // the share of a plot the house's envelope covers
    coverage: [0.2, 0.5],
    // the steepest street (rise over run): steeper is advice; a local street's, and `grades` a main and a major street's,
    // gentler (they carry the traffic, the buses, the deliveries)
    grade: 0.08,
    grades: { main: 0.06, major: 0.05 },
    // a pad over the walk at its front: at least `least`, at most `most`, in risers of `riser`; neighbours step at most `step`
    pad: { least: 0.3, most: 2.7, riser: 0.15, step: 1.2 },
    // the least share of the map that is soft (green) ground
    green: 0.35,
    // what grows: street trees at their stride (m), trees per back yard, the share of front yards with a shrub at the
    // line, park trees per hectare; the species each draws from (vegetation/species.js)
    // (a residential street a mix, not a forest: maples the most, flowering cherries and slender birches among them; its
    // back yards the same, smaller first; a list's repeats its weights)
    grow: { stride: 9, back: [0, 2], front: 0.4, park: 60, street: ['maple', 'maple', 'cherry', 'birch'], trees: ['cherry', 'cherry', 'maple', 'birch'], shade: 'beech', parkTrees: ['maple', 'beech'] },
    // AN EVOCATION's houses, each designed on its own (no two neighbours of a type; a semi pair one building, mirrored
    // about its party wall): each TYPE a change to the pattern's style (era/arch-style.js { from, … }: its language's
    // elements, its material words, its palette), its storeys, and its FRONT (fronts.js: a bay, `canted` or `square`,
    // rising `bay` storeys or `upper` over a porch; a porch at the `door` or across the `full` front); `weight` its share
    types: {
      gable: { read: 'the street\'s own: red brick under a steep slate gable, a canted bay up both storeys, a porch at the door', weight: 3, front: { bay: 'canted', bayStoreys: 2, porch: 'door' } },
      annex: { read: 'the Annex house: a rough sandstone ground storey with round-arched lights, red brick above under a hip, a porch across its front, an oriel over it', weight: 2, storeys: [2, 3],
        style: { language: { elements: { wall: { storeys: [{ group: 'str:shell', value: 0.45, bond: 'rubble' }, { group: 'str:stone', value: 0.46, bond: 'brick' }] }, roof: { form: 'hip', pitch: 44 }, lights: { form: 'arch' } } }, materials: { shell: 'ashlar' }, palette: { shell: '#9c6a52' } },
        front: { bay: 'square', bayStoreys: 'upper', porch: 'full' } },
      edwardian: { read: 'an Edwardian: buff brick under a low hip, a square bay, a porch across its front', weight: 2,
        style: { language: { elements: { roof: { form: 'hip', pitch: 34 }, lights: { w: 1.1, h: 1.7 } } }, palette: { stone: '#c9a57a' } }, front: { bay: 'square', bayStoreys: 1, porch: 'full' } },
      shingle: { read: 'brick below, painted shingle in the upper storey and its gable, a canted bay, a porch at the door', weight: 2,
        style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.48, bond: 'brick' }, { group: 'str:timber', value: 0.62, bond: 'boards' }] } } }, materials: { timber: 'boards' }, palette: { timber: '#5f7480' } },
        front: { bay: 'canted', bayStoreys: 1, porch: 'door' } },
      painted: { read: 'painted brick, cream with dark trim, under a steep gable, a square bay up both storeys', weight: 1,
        style: { palette: { stone: '#e2d6c2', paint: '#3b4a44' } }, front: { bay: 'square', bayStoreys: 2, porch: 'door' } },
    },
    // an evocation's back yards, each its own: a feature a zone (yards.js YARDS), `near` the back door, the yard's `mid`,
    // its `back` fence, each feature's weight its share, never its row neighbour's in that zone; `balcony` the share of
    // houses with one off an upper floor; and the fences between them (yards.js FENCES: board, lattice, slat, chainlink,
    // picket, iron, brick, stone, hedge), each its own paint
    yards: { near: { patio: 2, deck: 2, lawn: 1 }, mid: { lawn: 2, garden: 1, play: 2, trampoline: 2 }, back: { shed: 2, beds: 1, tree: 2, lawn: 1 }, balcony: 0.4 },
    fences: { board: 4, lattice: 2, slat: 1, chainlink: 2, picket: 1, iron: 1, brick: 1, stone: 1, hedge: 1 },
    // THE ROWS a segment is made of, besides its houses (whose numbers are the pattern's own, above): each its frontage,
    // its plots' depth, its building's depth, its setback, side yards, storeys, its style and its front (fronts.js), what
    // its rear is (`service`: hard), its pad over its walk
    rows: {
      shops: { read: 'shops in a row, party wall to party wall, built to the walk, a flat or two over each, an alley behind', use: 'shop', frontage: [6, 8.5], corner: 1.2, depth: [18, 22], building: [14, 17], setback: [0, 0], side: [0, 0], storeys: [2, 3], style: 'main-street', rear: 'service', front: { shop: true }, pad: { least: 0.15, most: 0.6 }, palettes: ['#a55a42', '#8c4a3a', '#c9a57a', '#d8cbb3', '#6f4a3c', '#e6e1d6', '#5c6a72', '#3a3c3e', '#9aa58c'] },
      // a LOW-RISE: four storeys of flats on its lawn, balconies stacked over its front, its lot behind; each its own brick
      lowrise: { read: 'a four-storey low-rise of flats: brick, balconies stacked over its front, a canopy at its door, its lawn before it and its lot behind', use: 'dwelling', frontage: [26, 36], corner: 2, depth: [34, 40], building: [13, 16], setback: [6, 9], side: [3, 5], storeys: [4, 4], rear: 'service', front: { canopy: true, balconies: true }, pad: { least: 0.45, most: 1.8 },
        style: { from: 'walk-up', read: 'a post-war brick low-rise: four storeys of paired lights, a flat roof behind a plain parapet', language: { compose: { mass: { w: 28, d: 15 } } } }, palettes: ['#a3563f', '#c9a57a', '#8c5a44', '#b9875e', '#9c7a62'] },
      // AN EDGE's avenue: two-storey buildings facing the major street, each a TYPE (its frontage, its setback past the
      // walk, its front, a change to the row's style or a style of its own, its use; `paved` a forecourt of parking)
      avenue: { read: 'two-storey shops and offices facing a major street, each its own, a lane behind them', use: 'shop', frontage: [6, 18], corner: 1.2, depth: [22, 26], building: [12, 15], setback: [0, 0], side: [0, 0.8], storeys: [2, 2], style: 'main-street', rear: 'service', front: { shop: true }, pad: { least: 0.15, most: 0.6 },
        types: {
          shop: { read: 'a shop with a flat over it: its shopfront under its sign and awning, two lights above', weight: 3, frontage: [6, 9], front: { shop: true } },
          office: { read: 'a small office: buff brick, a glazed door under a canopy, rows of lights', weight: 2, frontage: [8, 12], front: { canopy: true }, style: { palette: { stone: '#c9a57a' } } },
          forecourt: { read: 'a shop set back behind its forecourt of parking, a wider lot', weight: 1, frontage: [13, 18], setback: 7, paved: true, front: { shop: true }, style: { palette: { stone: '#d8cbb3' } } },
          converted: { read: 'a bay-and-gable house turned to business, on its lawn behind the walk', weight: 1, frontage: [7, 9], setback: 4.5, from: 'bay-and-gable', use: 'dwelling', front: { bay: 'canted', bayStoreys: 2, porch: 'door' } },
        } },
      // (a school's building on its site's own lot: sites.js lays the lot, these are its building's)
      school: { read: 'a three-storey brick school, tall lights in long rows, a canopy over its doors', use: 'dwelling', frontage: [36, 95], corner: 0, depth: [30, 48], building: [13, 18], setback: [5, 9], side: [4, 12], storeys: [3, 3], rear: 'court', front: { canopy: true }, pad: { least: 0.3, most: 1.8 },
        style: { from: 'walk-up', read: 'a collegiate brick school: three storeys of tall lights between stone bands, a deep cornice', language: { elements: { lights: { w: 1.4, h: 2, bay: 3.2 } }, compose: { mass: { w: 44, d: 16 } } }, palette: { stone: '#9a4f3a' } } },
      apartments: { read: 'a brick walk-up, four storeys, its entrance under a canopy, a lawn before it and a lot behind', use: 'dwelling', frontage: [24, 34], corner: 2, depth: [36, 42], building: [12, 15], setback: [5, 7], side: [3, 5], storeys: [4, 4], style: 'walk-up', rear: 'service', front: { canopy: true }, pad: { least: 0.45, most: 1.8 } },
      // a GARDEN APARTMENT, post-war: a long brick walk-up of two or three storeys set back on its lawn, its garden behind
      garden: { read: 'a post-war garden apartment: a long brick walk-up of two or three storeys set back on its lawn, its garden behind', use: 'dwelling', frontage: [40, 56], corner: 3, depth: [44, 52], building: [11, 13], setback: [4.5, 6.5], side: [6, 9], storeys: [2, 3], rear: 'back', front: { canopy: true }, pad: { least: 0.3, most: 1.2 },
        style: { from: 'walk-up', read: 'a post-war walk-up: brick in two or three storeys, paired lights, a flat roof behind a plain parapet', language: { compose: { mass: { w: 36, d: 12 } } } }, palettes: ['#a3563f', '#c9a57a', '#8c5a44', '#b9875e'] },
    },
    // AN EVOCATION's counts: houses a row, shops a row, walk-ups a row; a segment's rows recut when what it is composed
    // with stretches them past `stretch`
    evoke: { houses: [3, 4], shops: [8, 11], apartments: [1, 1], lowrise: [2, 3], avenue: [5, 7], mansions: [0, 2], stretch: [0.85, 1.2] },
    // THE MIDTOWN MANSION: a much larger property than its street's, two at most in a block segment (`evoke.mansions`),
    // among its houses: its frontage (`plot.mansion`), its house deeper behind a wider lawn (`setback`, over the face's),
    // three storeys of its own types, a driveway down one side yard to a garage in its back garden, a pool there
    mansion: {
      read: 'a midtown mansion: a big revival house well back on a wide lawn, its drive down one side to a garage in a deep garden',
      setback: [2.5, 4.5], depth: [11, 13.5], side: { drive: [3.8, 4.6], other: [1.6, 2.6] }, drive: 3, garage: { w: 6, d: 6.5, gap: 2 },
      pad: { least: 0.3, most: 0.9 },
      types: {
        tudor: { read: 'a Tudor revival: a stone ground storey, half-timbered stucco above, steep clay-tiled gables, leaded lights', weight: 2, storeys: [3, 3],
          style: { language: { elements: { wall: { storeys: [{ group: 'str:shell', value: 0.5, bond: 'coursed' }, { group: 'str:plaster', value: 0.86, bond: 'none' }] }, roof: { form: 'gable', pitch: 56, eave: 0.5, group: 'str:tile', value: 0.4 }, frame: { member: 0.2, value: 0.2 }, lights: { w: 1.2, h: 1.7, glazing: 'lattice' } }, compose: { mass: { w: 14, d: 16 } } }, materials: { shell: 'ashlar', plaster: 'stucco', roof: 'clay-tile' }, palette: { shell: '#8f8270', plaster: '#ece4d2', timber: '#3b2b22' } },
          front: { bay: 'canted', bayStoreys: 2, porch: 'door' } },
        georgian: { read: 'a Georgian revival: red brick in three even storeys under a low hip, sash lights, a pilastered door under its fanlight, quoins', weight: 2, storeys: [3, 3],
          style: { language: { elements: { roof: { form: 'hip', pitch: 30 }, lights: { w: 1.1, h: 1.9, glazing: 'sash' }, door: { surround: 'pilasters', fanlight: 'arch', leaf: 'panels' }, cornice: { kind: 'cornice', h: 0.4, proud: 0.25, group: 'str:paint', value: 0.9 }, quoins: { kind: 'quoins', w: 0.35, course: 0.3, group: 'str:plaster', value: 0.88 } }, compose: { mass: { w: 15, d: 14 } } }, palette: { stone: '#9c5440' } },
          front: { porch: 'door' } },
        richardsonian: { read: 'an Annex Romanesque: a rough sandstone ground storey, round-arched lights, brick above under a steep hip, a porch across its front', weight: 1, storeys: [3, 3],
          style: { language: { elements: { wall: { storeys: [{ group: 'str:shell', value: 0.45, bond: 'rubble' }, { group: 'str:stone', value: 0.46, bond: 'brick' }] }, roof: { form: 'hip', pitch: 46 }, lights: { form: 'arch', w: 1.1 } }, compose: { mass: { w: 14, d: 16 } } }, materials: { shell: 'ashlar' }, palette: { shell: '#9c6a52' } },
          front: { bay: 'square', bayStoreys: 'upper', porch: 'full' } },
      },
      yards: { near: { patio: 2, deck: 1 }, mid: { pool: 3, lawn: 1 }, back: { tree: 2, beds: 1, shed: 1 }, balcony: 0.6 },
    },
    // A SHOP's FRONT, each its own (scene.js shopfrontOf): its sign (a band across, a board over the door, a blade off the
    // wall, lettering on the glass, none) and its awning (sloped canvas, a flat metal canopy, a rounded one, none) by
    // weight, never its neighbour's both; its frame's paint, its sign's, its awning's and its lettering's colours; its
    // kick plate's height (m). Its facade's brick its row's `palettes` (some of them paint)
    shopfronts: {
      signs: { band: 3, board: 2, blade: 2, window: 2, none: 1 },
      awnings: { slope: 3, flat: 2, round: 1, none: 3 },
      frames: ['#1f2a24', '#2a2d33', '#efe9dc', '#6e2a24', '#24405e', '#3e5e3a', '#8a6a3a'],
      signColours: ['#1f2a33', '#3a2a1f', '#e8e0cc', '#24382a', '#5a1f1f', '#2a2f45', '#c8a23a', '#d8452f', '#2f7f8a', '#f2efe6'],
      awningColours: ['#2f5d50', '#7a2e2e', '#2e4a7a', '#b8892e', '#4a4f55', '#6a3a5a', '#c8432f', '#e8e2d2', '#355a2a', '#20262c'],
      letterColours: ['#f2efe6', '#e2c25a', '#1f2a33', '#c8432f'],
      kick: [0.25, 0.75],
    },
    // THE SITES (sites.js), each PROPORTIONED to the block it is given (its share of the site, the metres a clamp): its
    // `site` rails (metres along its front street and into the block, the town to scale's; an evocation's tuned to its
    // cells), a school's lot (its share of the site's length and depth), its staff lot, its setback and building (shares
    // of its lot), the lawn round its field, its track (a lane band, the least field that holds one); a sports field's
    // front strip, lot, field house, courts (from a site this long, each court's ground, the most); a park's path, its
    // playground and pavilion
    sites: {
      school: { read: 'a public school: a brick building on its street, a schoolyard of courts behind it, a staff lot beside it, a field and a track behind', site: { long: [120, 150], deep: [80, 100] }, lot: { long: 0.48, deep: 0.42 }, parking: 0.18, setback: 0.2, building: { deep: 0.42, side: 0.12 }, margin: 4, track: { band: 5, least: [70, 38] } },
      sports: { read: 'a local sports field: a ball diamond, a pitch under its lights and its bleachers, tennis courts, a field house and its lot', site: { long: [120, 150], deep: [80, 100] }, front: 0.14, parking: 0.2, house: { w: 12, d: 8 }, margin: 3, courts: { from: 110, w: 36, d: 18, most: 3 } },
      park: { read: 'a neighbourhood park: two paths across it, a playground on its chips, a pavilion and its picnic tables, benches along the paths', path: 2.4, playground: { w: 16, d: 12 }, pavilion: { w: 9, d: 6 }, bench: 16 },
    },
    // THE STREET'S FURNITURE (the fractal city's kit at the micro scale): a main street's bins and bike rings, the metres
    // between them; a bus shelter on each block face of a major street
    furniture: { bins: 32, rings: 18, shelter: true },
    // THE HOUSEPLANTS, read by the seventh generation (form/bush-form.js habits through the form's plants, in the painted
    // boxes' place): each `kinds` a bush of the library (a leaf form's habit, or the clipped hedge's, its heights m); what
    // grows in a yard's `beds` and its `planters`, by weight; the `hedge`'s kind and its stride (m); the FOUNDATION
    // plantings by a house's front, the `share` of front yards with them, their kinds, and the share that are a flowering
    // shrub in bloom; and the small plants a garden is filled with (`edging`)
    houseplants: {
      kinds: { box: { form: 'spray', height: [0.9, 1.5] }, hedge: { form: 'hedge', height: [1.1, 1.5] }, boxball: { form: 'spray', height: [0.35, 0.6] }, hosta: { form: 'whorl', height: [0.3, 0.6] }, fern: { form: 'whorl', height: [0.45, 0.8] }, heather: { form: 'tuft', height: [0.35, 0.7] }, forsythia: { form: 'weep', height: [1, 1.6] }, juniper: { form: 'plate', height: [0.4, 0.7] } },
      beds: { hosta: 2, fern: 1, heather: 1, boxball: 1 }, planters: { box: 1, heather: 1, boxball: 1 },
      // (its hedge a clipped hedge's segments, laid along its line; `stride` the bushes' where its kind is a bush's)
      hedge: 'hedge', stride: 0.75,
      // (the SMALL PLANTS: a foundation bed's row along a house's front, one every `edge` m, and `companions` beside each
      // bed's plant; each from `edging` by weight, `bloom` a little flowering shrub of `bloomH` m)
      edging: { boxball: 2, heather: 1, hosta: 1, bloom: 2 }, edge: 0.7, companions: [1, 2], bloomH: [0.35, 0.6],
      foundation: { share: 0.55, kinds: { forsythia: 1, juniper: 1, box: 1 }, bloom: 0.4 },
    },
    // THE STREETSCAPES: how close the neighbourhood is to the city, read from its sidewalk (the first the default). Each
    // changes the pattern a level deep: its street section, its plots, mix, block, house and setback (how far a house
    // stands from its walk), its back yard's least, its evocation's counts; and says its street TREES (`stride` m between
    // them, `share` of those planted: each still needs room to stand tall enough for its crown to start twice a person's height up), its PARKING (`sides` of a
    // street parked, a lane `lane` m wide; the `share` of stalls with a car; `pads` the share of deep, near-level front
    // yards with a parking pad; `least` stalls a household, the law's), its GATES (`share` of fronts behind one, its
    // `kinds` by weight: iron, wall, picket), and its TRAFFIC (`lights` the metres between streetlights, 0 none;
    // `signals` a signal every that many crossings along a main or major street, 0 none; `stops` the share of local
    // crossings with all-way stops)
    streetscapes: {
      leafy: { read: 'a streetcar suburb: a wide boulevard of maples between the kerb and the walk, deep front lawns, cars parked on one side, a gate here and there',
        trees: { stride: 9, share: 1 }, parking: { sides: 'one', lane: 2.2, share: 0.55, pads: 0.25, least: 0.5 }, gates: { share: 0.2, kinds: { picket: 2, wall: 1, iron: 1 } },
        traffic: { lights: 36, signals: 2, stops: 0.5 } },
      snug: { read: 'closer to the city: a narrow strip of grass by the kerb and a tree here and there, narrow lots of semis a few steps from the walk, cars parked both sides, most fronts behind a low railing and its gate',
        street: { verge: 1.2, walk: 1.6 }, plot: { semi: [5.6, 6.4], detached: [6.6, 8.2], corner: 1 }, mix: { semi: 0.7, detached: 0.3 }, block: { depth: [27, 32] }, setback: [2, 3.2], house: { depth: [10, 12.5], side: [0.45, 0.9] }, back: 6,
        evoke: { houses: [4, 5], mansions: [0, 0] },
        trees: { stride: 13, share: 0.45 }, parking: { sides: 'both', lane: 2.1, share: 0.75, pads: 0, least: 0.6 }, gates: { share: 0.65, kinds: { iron: 3, wall: 2, picket: 1 } },
        traffic: { lights: 30, signals: 2, stops: 0.75 } },
      urban: { read: 'the city: the walk paved from the kerb to the houses\' steps and no trees on it, row-tight lots of three storeys with stoops a metre or two from the walk, cars parked both sides, every front behind its railing',
        street: { verge: 0, walk: 2.6 }, plot: { semi: [5.6, 6], detached: [6, 7], corner: 0.8 }, mix: { semi: 0.85, detached: 0.15 }, block: { depth: [24, 28] }, setback: [0.8, 1.8], house: { depth: [10, 12], storeys: [3, 3], side: [0.3, 0.6] }, back: 5,
        evoke: { houses: [5, 6], mansions: [0, 0] },
        trees: { stride: 9, share: 0 }, parking: { sides: 'both', lane: 2.1, share: 0.85, pads: 0, least: 0.5 }, gates: { share: 1, kinds: { iron: 3, wall: 1 } },
        traffic: { lights: 26, signals: 1, stops: 1 } },
    },
    // THE NEIGHBOURHOODS its segments compose: `layout` rows of letters north to south (H houses, M main-street, A
    // apartments, P park: SEGMENT_LETTERS), `main` the streets that are main (ew-0 the southmost east-west, ns-0 the
    // westmost north-south)
    neighbourhoods: {
      annex: { read: 'an Annex: houses on their long streets, a parkette, a walk-up among the houses, the main street\'s shops along the south', layout: ['HHP', 'HAH', 'MMM'], main: ['ew-0'] },
      'main-street': { read: 'a main street of shops both sides, houses behind them', layout: ['MM', 'MM'], main: ['ew-1'] },
      'quiet-streets': { read: 'houses only, a park among them', layout: ['HH', 'HP'], main: [] },
      edges: { read: 'quiet streets of houses between two major streets, two-storey shops and offices facing each across their lanes, a park among the houses', layout: ['EEE', 'HPH', 'EEE'], main: [], major: ['ew-0', 'ew-3'] },
      'school-and-field': { read: 'a school on the main street, its field behind it, houses and a park between it and a sports field to the north', layout: ['FFH', 'HPH', 'SSM'], main: ['ew-0'] },
    },
};

const BG = BAY_AND_GABLE;
// THE OLD TOWN: a European old town's core, its own where it differs from the suburb and the suburb's where it does not
// (its fences, its sites, its furniture, its houseplants)
const OLD_TOWN = {
  ...BG,
  read: 'a European old town: narrow setts lanes between terraces of rendered town houses three to five storeys high, built to the walk party wall to party wall, shops on the ground floor of its main street, gardens and courts in the blocks behind',
  style: 'old-town',
  // one lane each way at most, no parking lane, no boulevard: the walk from the kerb to the house fronts
  street: { lanes: 1, lane: 3.4, park: 0, kerb: 0.12, edge: 'verge', verge: 0, walk: 1.6 },
  main: { lanes: 1, lane: 3.6, park: 0, kerb: 0.1, edge: 'furnish', verge: 1.1, walk: 3.4 },
  major: { lanes: 2, lane: 3.2, park: 0, kerb: 0.12, edge: 'furnish', verge: 1, walk: 2.6, trees: { stride: 18, share: 0.4 } },
  bikes: { w: 1.4, street: 0, main: 0, major: 0 },
  lane: { ...BG.lane, garages: 0 },
  alley: { w: 3 },
  access: { ...BG.access, lane: 0, mutual: 0, drives: 0, garages: 0 },
  finishes: { ...BG.finishes, road: 'setts', walk: 'flags', furnish: 'flags', path: 'flags', side: 'flags', service: 'setts', step: 'flags', drive: 'setts', lane: 'setts', piazza: 'flags' },
  // ITS GROUND where its fronts have gone rough (a geotown's `fronts: 'rough'`): the setts tarred over, the flags
  // replaced in poured concrete; unsaid, the finishes above
  grounds: { rough: { road: 'asphalt', walk: 'pavement', furnish: 'pavement', path: 'pavement', side: 'asphalt', service: 'asphalt', step: 'pavement', drive: 'asphalt', lane: 'asphalt' } },
  block: { long: [90, 130], depth: [26, 32] },
  plot: { semi: [6, 8], detached: [7, 9.5], mansion: [12, 14], corner: 0 },
  mix: { semi: 1, detached: 0 },
  duplex: { share: 0, read: BG.duplex.read },
  setback: [0, 0],
  house: { depth: [11, 14], storeys: [3, 5], side: [0, 0] },
  back: 5,
  path: 1,
  coverage: [0.3, 0.7],
  grade: 0.1,
  grades: { main: 0.08, major: 0.06 },
  pad: { least: 0.15, most: 1.2, riser: 0.15, step: 0.9 },
  green: 0.1,
  grow: { stride: 16, back: [0, 1], front: 0, park: 40, street: ['beech'], trees: ['cherry', 'oak'], shade: 'beech', parkTrees: ['oak', 'beech'] },
  // each house its own render over the town's stone: its colour, its shutters' paint, its height, wrought balconies on some
  types: {
    ochre: { read: 'ochre render over an ashlar ground storey, green shutters', weight: 3, storeys: [3, 4], style: { palette: { plaster: '#d8b27a', paint: '#3e5a48' } }, front: {} },
    cream: { read: 'cream render, grey-blue shutters, wrought balconies across its upper storeys', weight: 3, storeys: [4, 5], style: { palette: { plaster: '#ece2cb', paint: '#5a6e7a' } }, front: { balconies: true } },
    terracotta: { read: 'terracotta render, dark green shutters', weight: 2, storeys: [3, 4], style: { palette: { plaster: '#c47e57', paint: '#2f4a3a' } }, front: {} },
    rose: { read: 'faded rose render, cream board shutters on ledges', weight: 2, storeys: [3, 4], style: { language: { elements: { shutters: { form: 'ledged' } } }, palette: { plaster: '#d6a294', paint: '#efe7d6' } }, front: {} },
    stone: { read: 'a stone house: ashlar in every storey, casements behind panelled shutters, balconies', weight: 1, storeys: [4, 5],
      style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.58, bond: 'ashlar' }, { group: 'str:stone', value: 0.62, bond: 'ashlar' }] }, shutters: { form: 'panelled' } } } }, front: { balconies: true } },
    slate: { read: 'grey-blue render under a slate hip, white shutters', weight: 1, storeys: [4, 4], style: { language: { elements: { roof: { group: 'str:slate', value: 0.34 } } }, palette: { plaster: '#a9b6bd', paint: '#f1eee6' } }, front: {} },
  },
  yards: { near: { patio: 3, lawn: 1 }, mid: { garden: 2, lawn: 1 }, back: { tree: 1, beds: 2, shed: 1 }, balcony: 0.6 },
  fences: { brick: 3, stone: 3, iron: 1 },
  rows: {
    ...BG.rows,
    // (the square's church, on its own lot across the square's far side, its front to the square: sites.js)
    church: { read: 'the parish church: coursed stone under a steep slate roof, tall stained lights, its door to the square', use: 'hall', frontage: [18, 34], corner: 0, depth: [22, 40], building: [14, 26], setback: [2, 6], side: [1.5, 5], storeys: [2, 2], style: 'gothic-parish', rear: 'court', front: {}, pad: { least: 0.3, most: 1.2 } },
    shops: { ...BG.rows.shops, read: 'shops on the ground floor of town houses, party wall to party wall, built to the walk, flats over them, a narrow lane behind', frontage: [6, 9], depth: [16, 20], building: [12, 15], storeys: [3, 4], style: 'old-town',
      palettes: ['#d8b27a', '#ece2cb', '#c47e57', '#d6a294', '#b9a48a', '#a9b6bd'],
      // ITS FRONTS BROKEN UP (a geotown's `fronts: 'broken'`): each shop's house its own over the shop, as the town's
      // houses are: its render and its shutters' paint, its height (two to four storeys, so the eaves step), its
      // shutters' form or none, its roof (the tiled hip, a steep slate one, a flat parapet), balconies on some. A wall's
      // and a shutter's `value` is its lightness: the town leans a face's hue and keeps its light, so a deep render
      // says a low value
      broken: [
        { read: 'ochre render, deep green shutters, three storeys', storeys: [3, 3], style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.6, bond: 'ashlar' }, { group: 'str:plaster', value: 0.8 }] }, shutters: { value: 0.24 } } }, palette: { plaster: '#d8a85a', paint: '#2f5a40' } } },
        { read: 'cream render, grey-blue shutters, four storeys with wrought balconies', storeys: [4, 4], style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.6, bond: 'ashlar' }, { group: 'str:plaster', value: 0.95 }] }, shutters: { value: 0.14 } } }, palette: { plaster: '#f1e6c8', paint: '#3f6a8a' } }, front: { balconies: { w: 1.7, d: 0.6, stride: 2.6, edge: 0.4, rail: 0.95 } } },
        { read: 'a low terracotta house of two storeys, dark green shutters', storeys: [2, 2], style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.6, bond: 'ashlar' }, { group: 'str:plaster', value: 0.52 }] }, shutters: { value: 0.2 } } }, palette: { plaster: '#c4623a', paint: '#274a36' } } },
        { read: 'faded rose render, cream board shutters, three storeys', storeys: [3, 3], style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.6, bond: 'ashlar' }, { group: 'str:plaster', value: 0.68 }] }, shutters: { value: 0.9, form: 'ledged' } } }, palette: { plaster: '#d98a84', paint: '#efe7d6' } } },
        { read: 'a stone house of four storeys: ashlar throughout, panelled shutters, balconies', storeys: [4, 4], style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.58, bond: 'ashlar' }, { group: 'str:stone', value: 0.62, bond: 'ashlar' }] }, shutters: { value: 0.3, form: 'panelled' } } }, palette: { paint: '#5a3a2a' } }, front: { balconies: { w: 1.7, d: 0.6, stride: 2.6, edge: 0.4, rail: 0.95 } } },
        { read: 'grey-blue render under a steep slate roof, white shutters, three storeys', storeys: [3, 3], style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.6, bond: 'ashlar' }, { group: 'str:plaster', value: 0.6 }] }, shutters: { value: 0.94 }, roof: { form: 'hip', pitch: 52, eave: 0.3, group: 'str:slate', value: 0.34 } } }, palette: { plaster: '#8aa2b4', paint: '#f1eee6' } } },
        { read: 'a low butter-yellow house of two storeys, blue shutters', storeys: [2, 2], style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.6, bond: 'ashlar' }, { group: 'str:plaster', value: 0.9 }] }, shutters: { value: 0.1 } } }, palette: { plaster: '#f0cf62', paint: '#2a5a9a' } } },
        { read: 'sage render with bare casements under a flat parapet, four storeys', storeys: [4, 4], style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.6, bond: 'ashlar' }, { group: 'str:plaster', value: 0.66 }] }, shutters: null, roof: { kind: 'cap', form: 'flat', eave: 0.25, group: 'str:plaster', value: 0.82 } } }, palette: { plaster: '#8fae7e', paint: '#e8e2d0' } } },
        { read: 'white render, oxblood shutters, three storeys with balconies', storeys: [3, 3], style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.6, bond: 'ashlar' }, { group: 'str:plaster', value: 0.98 }] }, shutters: { value: 0.22 } } }, palette: { plaster: '#f4f0e6', paint: '#8a2222' } }, front: { balconies: { w: 1.7, d: 0.6, stride: 2.6, edge: 0.4, rail: 0.95 } } },
      ],
      // THE SAME GONE ROUGH (`fronts: 'rough'`): a working quarter, not a postcard: brick tenements and walk-ups (the
      // main street's brick, sash lights and flat roofs) between renders gone grey and grimy, shutters missing, concrete
      rough: [
        { read: 'a red-brick tenement of four storeys, sash lights, a flat roof behind its cornice', storeys: [4, 4], from: 'main-street', style: { palette: { stone: '#8c4a3a' } } },
        { read: 'a sooty brown-brick walk-up of three storeys', storeys: [3, 3], from: 'main-street', style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.34, bond: 'brick' }, { group: 'str:stone', value: 0.36, bond: 'brick' }] } } }, palette: { stone: '#5e463c' } } },
        { read: 'grey render gone grimy, three storeys, most shutters gone', storeys: [3, 3], style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.5, bond: 'ashlar' }, { group: 'str:plaster', value: 0.5 }] }, shutters: { share: 0.3, value: 0.3 } } }, palette: { plaster: '#8f8a80', paint: '#4a5a52' } } },
        { read: 'a low yellow-brick shop of two storeys under a flat roof', storeys: [2, 2], from: 'main-street', style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.6, bond: 'brick' }, { group: 'str:stone', value: 0.62, bond: 'brick' }] } } }, palette: { stone: '#b0905a' } } },
        { read: 'flaking ochre render, bare casements, four storeys', storeys: [4, 4], style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.5, bond: 'ashlar' }, { group: 'str:plaster', value: 0.6 }] }, shutters: null } }, palette: { plaster: '#b89258' } } },
        { read: 'a dark brick block of four storeys, its lintels painted', storeys: [4, 4], from: 'main-street', style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.28, bond: 'brick' }, { group: 'str:stone', value: 0.3, bond: 'brick' }] } } }, palette: { stone: '#4a3a38' } } },
        { read: 'a concrete front of three storeys under a flat parapet, no shutters', storeys: [3, 3], style: { language: { elements: { wall: { storeys: [{ group: 'str:plaster', value: 0.46 }, { group: 'str:plaster', value: 0.56 }] }, shutters: null, roof: { kind: 'cap', form: 'flat', eave: 0.2, group: 'str:plaster', value: 0.5 } } }, palette: { plaster: '#9a9c9a' } } },
        { read: 'dull blue-green render, three storeys, a few dark shutters', storeys: [3, 3], style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.46, bond: 'ashlar' }, { group: 'str:plaster', value: 0.5 }] }, shutters: { share: 0.5, value: 0.16 } } }, palette: { plaster: '#5f8a86', paint: '#2a3a3a' } } },
        { read: 'a low red-brick shop of two storeys', storeys: [2, 2], from: 'main-street', style: { palette: { stone: '#a0563e' } } },
        { read: 'soot-stained terracotta render, three storeys, board shutters', storeys: [3, 3], style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.44, bond: 'ashlar' }, { group: 'str:plaster', value: 0.44 }] }, shutters: { form: 'ledged', share: 0.6, value: 0.3 } } }, palette: { plaster: '#a8553a', paint: '#5a4a3a' } } },
      ],
      // HOW A BROKEN ROW BREAKS (either word): an alley beside some buildings, some set back behind a paved forecourt
      breaks: { alley: { share: 0.55, w: [1.4, 2.6] }, setback: { share: 0.3, by: [0.8, 2] } } },  },
  evoke: { ...BG.evoke, houses: [5, 7], shops: [7, 10], mansions: [0, 0] },
  // its furniture: lanterns on cast-iron posts lighting every street (no wooden poles, no wires), no paint on its setts
  furniture: { ...BG.furniture, lamps: 'lantern', paint: 'none' },
  shopfronts: { ...BG.shopfronts, signs: { board: 3, blade: 3, window: 2, band: 1, none: 1 }, awnings: { slope: 4, none: 2, flat: 1, round: 1 } },
  // its sites: the suburb's, and THE SQUARE: its size (its rails), its church's lot (its share of the square's length
  // and depth), its setback and building (shares of its lot), its fountain, its cafe tables (in from the edge, apart)
  sites: { ...BG.sites, square: { read: 'the town square: a paved piazza, the church across its far side, a fountain in its middle, cafe tables along its flanks', site: { long: [60, 90], deep: [42, 66] }, lot: { long: 0.42, deep: 0.45 }, setback: 0.14, building: { deep: 0.7, side: 0.08 }, fountain: { r: 3 }, tables: { edge: 5, stride: 6 } } },
  streetscapes: {
    'old-centre': { read: 'the old centre: setts from wall to wall, flagged walks, no parking on the street, a lantern on its standard at every few houses, no signals',
      trees: { stride: 18, share: 0.25 }, parking: { sides: 'none', lane: 2, share: 0, pads: 0, least: 0 }, gates: { share: 0, kinds: { iron: 1 } },
      traffic: { lights: 20, signals: 0, stops: 0 } },
  },
  neighbourhoods: {
    'old-centre': { read: 'terraced lanes of town houses round a main street of shops', layout: ['HHH', 'MMM', 'HHH'], main: ['ew-1'] },
    'market-street': { read: 'a market street of shops both sides, terraces behind', layout: ['MM', 'HH'], main: ['ew-1'] },
    square: { read: 'the old town round its square: the church and its piazza in the middle, terraces round it, shops on the main street', layout: ['HMH', 'HQH', 'HHH'], main: ['ew-2'] },
  },
};

// THE GOTHIC TOWN: the old town gone north and dark (Bruges, Rothenburg, Prague's old town), its streets, its setts, its
// lanterns and its square the old town's; its houses timbered and dark under steep slate (arch-style.js gothic-town), each
// a type over it, so a night street reads as stone and soot with the lanterns' pools between
const OLD = OLD_TOWN;
const GOTHIC_TOWN = {
  ...OLD,
  read: 'a northern gothic old town: narrow setts lanes between tall timbered and stone town houses built to the walk under steep slate, shops on the ground floor of its main street, lanterns on posts, its square under the parish church',
  style: 'gothic-town',
  // its MAIN STREET a market street (a Marktgasse): wide between its fronts, flags to the kerb, a stall's width of
  // furnishing each side, 19 m wall to wall: room for a fight's ring and the way round it (gameroom/laws.js fits)
  main: { lanes: 1, lane: 4.4, park: 0, kerb: 0.1, edge: 'furnish', verge: 2, walk: 5.2 },
  // its SQUARE open from wall to church: no fountain in its middle (a fight's ring stands there), its tables kept
  sites: { ...OLD.sites, square: { ...OLD.sites.square, read: 'the town square: open setts from the main street to the church across its far side, cafe tables along its flanks', fountain: null,
    // (deep enough that the open setts before the church hold a boss's ring and the way round it, gameroom/laws.js fits)
    lot: { long: 0.42, deep: 0.4 },
    // (its own lanterns round the piazza and at the church door, so the warden's fight is lit at night: sites.js)
    lanterns: { stride: 12, edge: 1.5 } } },
  grow: { ...OLD.grow, back: [0, 0], street: ['beech'], trees: ['oak', 'birch'], parkTrees: ['oak', 'beech'], shade: 'beech' },
  // TIGHT: its houses deep, their backs paved COURTS behind high walls (scene.js `courts`), no lawn, no garden, no tree;
  // its walls stone and brick
  house: { ...OLD.house, depth: [13, 16] },
  block: { ...OLD.block, depth: [18, 20] },
  coverage: [0.5, 0.85],
  back: 3,
  courts: true,
  fences: { stone: 3, brick: 1 },
  // no car on its streets, its drives or its lots (scene.js `carless`), and no modern furniture on its walks: its
  // lanterns alone (design.js `furniture.modern`)
  carless: true,
  furniture: { ...OLD.furniture, modern: false },
  types: {
    timbered: { read: 'near-black timbers over smoke-grey render, a dark rubble ground storey', weight: 3, storeys: [3, 4], style: {}, front: {} },
    soot: { read: 'soot-grey render, oxblood board shutters', weight: 2, storeys: [3, 4], style: { language: { elements: { frame: null, shutters: { share: 0.8, form: 'boards' } } }, palette: { plaster: '#6f6c67', paint: '#5a1e22' } }, front: {} },
    ochre: { read: 'old ochre render gone brown with the smoke, black timbers', weight: 2, storeys: [4, 5], style: { palette: { plaster: '#8a7452', timber: '#1d1612' } }, front: { balconies: true } },
    oxblood: { read: 'an oxblood render between its timbers, the gothic town\'s red', weight: 1, storeys: [3, 4], style: { palette: { plaster: '#6a2e2a' } }, front: {} },
    stone: { read: 'a dark stone house: coursed rubble in every storey, pointed lights, no timbers', weight: 2, storeys: [4, 5],
      style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.4, bond: 'coursed' }, { group: 'str:stone', value: 0.44, bond: 'coursed' }] }, frame: null } } }, front: {} },
  },
  rows: {
    ...OLD.rows,
    shops: { ...OLD.rows.shops, read: 'shops on the ground floor of tall timbered town houses, built to the walk, flats over them', style: 'gothic-town',
      palettes: ['#8d8a82', '#6f6c67', '#8a7452', '#6a2e2a', '#7d7f80', '#5e5a55'] },
  },
  neighbourhoods: {
    ...OLD.neighbourhoods,
    // (a level walked down its main street into its square: a street of shops, then the square and its church; the
    // terraces behind them. The gothic town's first level, gameworld/action-first-level.js)
    'street-and-square': { read: 'a main street lined with shops both sides that opens into the square, the church across it, its houses behind them round paved courts', layout: ['MQ', 'MM'], main: ['ew-1'] },
  },
};


// (a stucco building of the row's: the row's own style's mass and lights, its walls smooth stucco (its stone surface,
// the one a row's `palettes` recolour), no brick bond and no cornice)
const STUCCO = (from, stone, extra = {}) => ({ from, language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.86, bond: 'none' }, { group: 'str:stone', value: 0.86, bond: 'none' }] }, cornice: null, bands: null, ...extra } }, materials: { stone: 'painted-stucco', punched: 'stucco', banded: 'stucco' }, palette: { stone } });

const WEST_COAST = {
  ...BG,
  read: 'a postwar West Coast tract (a Los Angeles flatland): long blocks of one-storey stucco ranches and Spanish revival bungalows, each detached on a wide lot behind a lawn, its own concrete drive to the garage beside it, palms along a parkway strip, a strip of shops behind their parking on the boulevard',
  style: 'ranch',
  // wide streets: two lanes and a parked side each way, a grass parkway between the kerb and a narrow walk
  street: { lanes: 2, lane: 3.4, park: 2.4, kerb: 0.15, edge: 'verge', verge: 2.4, walk: 1.5 },
  main: { lanes: 4, lane: 3.4, park: 2.6, kerb: 0.15, edge: 'furnish', verge: 1.4, walk: 2.6 },
  major: { lanes: 6, lane: 3.4, park: 2.6, kerb: 0.15, edge: 'furnish', verge: 1.2, walk: 2.2, trees: { stride: 16, share: 0.6 } },
  bikes: { w: 1.6, street: 0, main: 0.3, major: 0.3 },
  lane: { ...BG.lane, garages: 0 },
  // every house its own drive from the street to its garage beside it, most with a car on it
  access: { ...BG.access, lane: 0, mutual: 0, compact: 1, alley: 0, drives: 1, parked: 0.75, single: { w: 3.6, d: 6.4, set: 0.6 } },
  finishes: { ...BG.finishes, walk: 'pavement', furnish: 'pavement', path: 'pavement', side: 'pavement', step: 'pavement', kerb: 'concrete', drive: 'pavement', 'fence-brick': 'cmu', 'fence-stone': 'stucco' },
  block: { long: [180, 240], depth: [36, 42] },
  plot: { semi: [7, 8], detached: [15, 18], mansion: [22, 28], corner: 2 },
  mix: { semi: 0, detached: 1 },
  duplex: { share: 0, read: BG.duplex.read },
  setback: [6, 7.5],
  house: { depth: [10.5, 12.5], storeys: [1, 1], side: [1.5, 2.4] },
  back: 8,
  // (a one-storey ranch on its wide lot covers little of it)
  coverage: [0.17, 0.4],
  green: 0.3,
  // palms down the parkways, a pepper tree or an oak out back, a date palm or two in the parks
  grow: { stride: 14, back: [0, 1], front: 0.3, park: 30, street: ['washingtonia'], trees: ['acacia', 'date', 'oak'], shade: 'oak', parkTrees: ['oak', 'washingtonia', 'date'] },
  types: {
    ranch: { read: 'the tract\'s own: a long stucco ranch under a dark hip, broad low lights in pairs, a stoop at its door', weight: 3, front: { porch: 'door' } },
    sage: { read: 'a ranch painted sage, white trim, its door under a flat hood', weight: 2, style: { palette: { plaster: '#b4c49a', paint: '#f6f3ec' } }, front: { porch: 'door' } },
    spanish: { read: 'a Spanish revival bungalow: white stucco under red tile, round-arched lights, a plank door', weight: 2, style: { from: 'spanish-revival' }, front: {} },
    salmon: { read: 'a Spanish revival bungalow in salmon stucco under red tile', weight: 1, style: { from: 'spanish-revival', palette: { plaster: '#e2b39a' } }, front: {} },
    'two-storey': { read: 'a later two-storey stucco house under a red tile hip', weight: 1, storeys: [2, 2], style: { language: { elements: { roof: { group: 'str:tile', value: 0.42, pitch: 30 } } }, materials: { roof: 'clay-tile' }, palette: { plaster: '#d9c7a8' } }, front: { porch: 'door' } },
  },
  yards: { near: { patio: 3, deck: 1 }, mid: { pool: 3, lawn: 2, play: 1 }, back: { tree: 2, shed: 1, lawn: 1 }, balcony: 0 },
  // a boutique's front: metal letters across or on the glass, a flat or a rounded canopy or none, in black, cream and
  // dark green; its frame black, bronze or cream; its letters gold, cream or black
  shopfronts: {
    ...BG.shopfronts,
    signs: { band: 3, window: 2, none: 2, blade: 1 },
    awnings: { flat: 3, round: 2, none: 3, slope: 1 },
    frames: ['#141414', '#1c1c1c', '#5a4a36', '#efe8da', '#2a2d33'],
    signColours: ['#141414', '#efe8da', '#b8955a', '#1f2a24', '#f6f3ec'],
    awningColours: ['#141414', '#efe8da', '#1f3a2c', '#2a2d33', '#f6f3ec'],
    letterColours: ['#c9a96e', '#f6f3ec', '#141414', '#b8955a'],
  },
  fences: { slat: 3, board: 3, brick: 2, iron: 1, hedge: 1 },
  rows: {
    ...BG.rows,
    // (its MAIN STREET a Rodeo: two-storey boutiques built to a wide walk under its palms, each its own cream, white or
    // limestone; the strip malls are the boulevard's, its avenue)
    shops: { ...BG.rows.shops, read: 'a luxury shopping street: two-storey boutiques party wall to party wall, cream and white stucco over limestone, tall display glass, crisp canopies', storeys: [2, 2], style: 'boutique', palettes: ['#efe8da', '#f6f3ec', '#e4d9c4', '#ddd3c0', '#f1e9dc', '#e8e4dc'] },
    avenue: { ...BG.rows.avenue, read: 'a boulevard\'s strip: one- and two-storey stucco shops, most set back behind their own parking', storeys: [1, 2], style: 'strip-mall',
      types: {
        forecourt: { ...BG.rows.avenue.types.forecourt, read: 'a strip mall: shops in a row behind their parking lot', weight: 4, style: { palette: { stone: '#efe6d4' } } },
        shop: { ...BG.rows.avenue.types.shop, read: 'a shop built to the walk under its sign', weight: 2 },
        office: { ...BG.rows.avenue.types.office, read: 'a small stucco office, its glazed door under a canopy', weight: 1, style: { palette: { stone: '#d9c7a8' } } },
      } },
    // the dingbat: two storeys of stucco flats over their carports, its name in script on its front
    apartments: { ...BG.rows.apartments, read: 'a two-storey stucco apartment block over its carports, its stair open to the street', storeys: [2, 2], style: STUCCO('walk-up', '#f1ece2'), palettes: ['#f1ece2', '#e8dcc4', '#cfe0e3', '#e9c9b5'] },
    lowrise: { ...BG.rows.lowrise, read: 'a three-storey stucco apartment block on its lawn, balconies along its front', storeys: [3, 3], style: { ...STUCCO('walk-up', '#ece2cf'), read: 'a stucco apartment block: three storeys of paired lights, a flat roof' }, palettes: ['#ece2cf', '#f1ece2', '#d9c7a8', '#cfd8d2'] },
    school: { ...BG.rows.school, read: 'a two-storey stucco school, long lights, covered walks to its doors', storeys: [2, 2], style: STUCCO('walk-up', '#e9dfcb', { lights: { w: 1.4, h: 1.6, bay: 3.2 } }) },
  },
  evoke: { ...BG.evoke, houses: [3, 3], mansions: [0, 0] },
  houseplants: { ...BG.houseplants, beds: { fern: 1, heather: 1 }, foundation: { share: 0.45, kinds: { juniper: 2, box: 1 }, bloom: 0.2 } },
  streetscapes: {
    leafy: { read: 'a postwar tract: palms along a grass parkway, a lawn and a drive before every house, cars on the drives and some at the kerb, no gates',
      trees: { stride: 14, share: 0.75 }, parking: { sides: 'both', lane: 2.4, share: 0.35, pads: 0, least: 1 }, gates: { share: 0, kinds: { wall: 1 } },
      traffic: { lights: 40, signals: 2, stops: 0.6 } },
    snug: { read: 'nearer the boulevard: narrower lots, the parkway paved round its palms, cars both sides, low stucco walls before some yards',
      street: { verge: 1.2, walk: 2 }, plot: { detached: [12, 14], corner: 1.5 }, setback: [4.5, 5.5], evoke: { houses: [4, 4], mansions: [0, 0] },
      trees: { stride: 16, share: 0.5 }, parking: { sides: 'both', lane: 2.4, share: 0.6, pads: 0, least: 1 }, gates: { share: 0.3, kinds: { wall: 3, iron: 1 } },
      traffic: { lights: 34, signals: 2, stops: 0.75 } },
    urban: { read: 'by the boulevard\'s shops: the parkway paved, two-storey stucco houses close to the walk behind low walls, cars both sides',
      street: { verge: 0, walk: 2.6 }, plot: { detached: [10, 12], corner: 1 }, setback: [2.5, 3.5], house: { storeys: [1, 2] }, evoke: { houses: [5, 5], mansions: [0, 0] },
      trees: { stride: 18, share: 0.4 }, parking: { sides: 'both', lane: 2.4, share: 0.8, pads: 0, least: 1 }, gates: { share: 0.6, kinds: { wall: 3, iron: 2 } },
      traffic: { lights: 28, signals: 1, stops: 1 } },
  },
  neighbourhoods: {
    tract: { read: 'a tract: ranch houses on their long streets, a park among them, a strip of shops and parking along the boulevard to the south', layout: ['HHP', 'HHH', 'EEE'], main: [], major: ['ew-0'] },
    rodeo: { read: 'a Rodeo: boutiques both sides of its main street under its palms, the tract behind them', layout: ['MM', 'MM'], main: ['ew-1'] },
    'quiet-streets': BG.neighbourhoods['quiet-streets'],
    edges: BG.neighbourhoods.edges,
    'school-and-field': BG.neighbourhoods['school-and-field'],
  },
  // AS MASSING (geocity/register.js: the metro's outskirts outside the blocks it evokes): one-storey stucco houses under
  // low hips, set apart; stucco shops and flats; palms down its streets
  metro: {
    house: { form: 'hip', pitch: 0.14, most: 1, pair: 14, gap: 5, far: 4.6 },
    walls: ['#ecd3a8', '#f1ece2', '#e3c79c', '#e2b39a', '#b9c3a6', '#efdcb8'],
    roofs: ['#4a4a4c', '#8a4a36', '#9a9289', '#5e5a55', '#7e4433'],
    shops: ['#efe8da', '#f6f3ec', '#e4d9c4', '#e8dcc4', '#ddd3c0'],
    flats: ['#f1ece2', '#e8dcc4', '#cfe0e3', '#e9c9b5'],
    trees: { dense: ['washingtonia'], low: ['washingtonia', 'washingtonia', 'acacia'], sidewalk: ['date'] },
    finishes: { 'geocity:house': 'stucco', 'geocity:shops': 'stucco', 'geocity:avenue': 'stucco', 'geocity:lowrise': 'stucco', 'geocity:walkup': 'stucco', 'geocity:school': 'stucco', 'geocity:low': 'stucco' },
  },
};

const TROPICAL = {
  ...WEST_COAST,
  read: 'a tropical coast neighbourhood (a Miami or a Caribbean town): pastel concrete-block houses of one and two storeys raised a step off the ground under white-tiled hips, louvred shutters, low block walls and iron gates before their yards, coconut palms down the streets',
  style: 'tropical-block',
  street: { lanes: 2, lane: 3.2, park: 2.2, kerb: 0.15, edge: 'verge', verge: 1.8, walk: 1.5 },
  plot: { semi: [7, 8], detached: [12, 15], mansion: [20, 26], corner: 1.6 },
  setback: [4, 6],
  house: { depth: [10.2, 12], storeys: [1, 2], side: [1.2, 2] },
  access: { ...WEST_COAST.access, compact: 0.7, drives: 0.8, parked: 0.6 },
  finishes: { ...WEST_COAST.finishes, path: 'flags', step: 'flags', 'fence-brick': 'stucco', 'fence-stone': 'stucco' },
  green: 0.32,
  coverage: [0.18, 0.45],
  grow: { stride: 12, back: [1, 2], front: 0.5, park: 45, street: ['coconut'], trees: ['coconut', 'schefflera', 'date'], shade: 'schefflera', parkTrees: ['coconut', 'schefflera', 'acacia'] },
  types: {
    pink: { read: 'a flamingo-pink block house, white shutters, a white tile hip', weight: 2, style: { palette: { plaster: '#e9b7a8', paint: '#f4f1ea' } }, front: { porch: 'door' } },
    mint: { read: 'a mint-green block house, teal shutters', weight: 2, style: { palette: { plaster: '#b7dcc4', paint: '#2f7f7a' } }, front: { porch: 'door' } },
    aqua: { read: 'an aqua block house, white shutters, a porch across its front', weight: 2, style: { palette: { plaster: '#a9d6d8', paint: '#f4f1ea' } }, front: { porch: 'full' } },
    butter: { read: 'a butter-yellow house of two storeys, green shutters', weight: 2, storeys: [2, 2], style: { palette: { plaster: '#f0d98a', paint: '#3f7a4f' } }, front: { porch: 'door' } },
    white: { read: 'a white house of two storeys, blue shutters, a porch across its front', weight: 1, storeys: [2, 2], style: { palette: { plaster: '#f1ede4', paint: '#2f5d8a' } }, front: { porch: 'full' } },
    coral: { read: 'a coral block house under a red tile hip', weight: 1, style: { language: { elements: { roof: { value: 0.42 } } }, palette: { plaster: '#ec9f86', paint: '#f4f1ea' } }, front: {} },
  },
  yards: { near: { patio: 3, deck: 1 }, mid: { lawn: 2, garden: 2, pool: 1 }, back: { tree: 3, beds: 1, shed: 1 }, balcony: 0.2 },
  fences: { brick: 3, iron: 2, hedge: 2, chainlink: 1, slat: 1 },
  rows: {
    ...WEST_COAST.rows,
    shops: { ...WEST_COAST.rows.shops, read: 'a row of pastel boutiques (a Worth Avenue): two storeys of stucco over limestone, tall display glass, crisp canopies', palettes: ['#f3e3b0', '#c4e2e3', '#f1cfc2', '#cfe6d6', '#f6f1e6'] },
    apartments: { ...WEST_COAST.rows.apartments, read: 'a three-storey pastel apartment block, balconies on its front', storeys: [3, 3], palettes: ['#a9d6d8', '#f1ede4', '#e9b7a8', '#f0d98a'] },
  },
  houseplants: { ...BG.houseplants, beds: { fern: 2, hosta: 1 }, foundation: { share: 0.6, kinds: { box: 1, fern: 1 }, bloom: 0.3 } },
  streetscapes: {
    leafy: { read: 'a tropical street: coconut palms along a grass verge, low block walls and iron gates before most yards, cars on the drives and along one side',
      trees: { stride: 12, share: 0.8 }, parking: { sides: 'one', lane: 2.2, share: 0.5, pads: 0.2, least: 1 }, gates: { share: 0.6, kinds: { wall: 3, iron: 2 } },
      traffic: { lights: 36, signals: 2, stops: 0.6 } },
    snug: { read: 'nearer the town: narrow lots, two-storey houses close to the walk behind their walls, cars both sides',
      street: { verge: 0.8, walk: 2 }, plot: { detached: [9, 11], corner: 1.2 }, setback: [2, 3], house: { storeys: [2, 2] }, evoke: { houses: [4, 4], mansions: [0, 0] },
      trees: { stride: 16, share: 0.5 }, parking: { sides: 'both', lane: 2.2, share: 0.7, pads: 0, least: 1 }, gates: { share: 0.85, kinds: { wall: 3, iron: 2 } },
      traffic: { lights: 30, signals: 2, stops: 0.75 } },
    urban: { read: 'the town: the walk paved to the house fronts, two-storey houses at the walk behind their railings, cars both sides',
      street: { verge: 0, walk: 2.4 }, plot: { detached: [8, 10], corner: 1 }, setback: [1, 2], house: { storeys: [2, 2] }, evoke: { houses: [5, 5], mansions: [0, 0] },
      trees: { stride: 18, share: 0.3 }, parking: { sides: 'both', lane: 2.2, share: 0.8, pads: 0, least: 1 }, gates: { share: 1, kinds: { iron: 3, wall: 2 } },
      traffic: { lights: 26, signals: 1, stops: 1 } },
  },
  neighbourhoods: {
    coast: { read: 'a coast neighbourhood: pastel houses on their streets, a park among them, shops along the main street', layout: ['HHP', 'HHH', 'MMM'], main: ['ew-0'] },
    avenue: { read: 'a pastel shopping avenue: boutiques both sides of its main street under its palms', layout: ['MM', 'MM'], main: ['ew-1'] },
    'quiet-streets': BG.neighbourhoods['quiet-streets'],
    edges: BG.neighbourhoods.edges,
    'school-and-field': BG.neighbourhoods['school-and-field'],
  },
  metro: {
    house: { form: 'hip', pitch: 0.16, most: 2, pair: 12, gap: 4, far: 6 },
    walls: ['#e9b7a8', '#b7dcc4', '#a9d6d8', '#f0d98a', '#f1ede4', '#ec9f86'],
    roofs: ['#e3ddd2', '#8f5a44', '#d6d0c4', '#c9c2b6'],
    shops: ['#f0d98a', '#a9d6d8', '#e9b7a8', '#b7dcc4', '#f1ede4'],
    flats: ['#a9d6d8', '#f1ede4', '#e9b7a8', '#f0d98a'],
    trees: { dense: ['coconut', 'washingtonia'], low: ['coconut', 'coconut', 'schefflera'], sidewalk: ['date', 'coconut'] },
    finishes: WEST_COAST.metro.finishes,
  },
};


// (a San Francisco Victorian painted its three colours: its siding the timber surface's, its trim the stone's, a Queen
// Anne's upper storey the shell's; `from` the starter it is a type of)
const PAINTED = (from, timber, stone, shell = null) => ({ from, palette: { timber, stone, ...(shell ? { shell } : {}) } });

const SAN_FRANCISCO = {
  ...BG,
  read: 'a San Francisco Victorian neighbourhood (a Haight, a Noe Valley): narrow wooden houses touching side to side up its steep streets, Italianates and Stick houses under flat false fronts and cornices, Queen Annes under gables, bays up their fronts, stoops up to their doors, each painted its own three colours',
  style: 'italianate',
  // narrow streets: a lane each way and a parked side each, a narrow strip of pits by the kerb, a walk to the stoops
  street: { lanes: 2, lane: 3, park: 2.3, kerb: 0.15, edge: 'verge', verge: 0.8, walk: 2.4 },
  main: { lanes: 2, lane: 3.4, park: 2.4, kerb: 0.15, edge: 'furnish', verge: 1, walk: 3 },
  major: { lanes: 4, lane: 3.2, park: 2.4, kerb: 0.15, edge: 'furnish', verge: 1, walk: 2.6, trees: { stride: 14, share: 0.4 } },
  bikes: { w: 1.5, street: 0.2, main: 0.3, major: 0.4 },
  lane: { ...BG.lane, garages: 0 },
  // (no drives: a Victorian lot is its house wall to wall, its car at the kerb)
  access: { ...BG.access, lane: 0, mutual: 0, compact: 0, alley: 0, drives: 0, garages: 0 },
  finishes: { ...BG.finishes, walk: 'pavement', furnish: 'pavement', path: 'pavement', step: 'pavement', kerb: 'concrete', side: 'pavement' },
  block: { long: [130, 170], depth: [30, 36] },
  // (the 25-foot lot, its houses touching: a pair two of them mirrored, a detached one its own, no side yard either way)
  plot: { semi: [7.4, 7.8], detached: [7.6, 8.4], mansion: [15, 18], corner: 0.6 },
  mix: { semi: 0.5, detached: 0.5 },
  duplex: { share: 0.3, read: 'a Victorian split into flats: two doors side by side at the top of its stoop' },
  setback: [0.6, 1.6],
  house: { depth: [12.5, 15], storeys: [2, 3], side: [0, 0.15] },
  back: 6,
  coverage: [0.3, 0.7],
  // (its streets laid straight over the hills: steeper than a streetcar suburb's, its main street and its arterials gentler)
  grade: 0.18,
  grades: { main: 0.12, major: 0.1 },
  // (a stoop: the front door well over the walk, up its steps)
  pad: { least: 0.9, most: 2.7, riser: 0.18, step: 1.4 },
  green: 0.15,
  grow: { stride: 11, back: [0, 1], front: 0, park: 40, street: ['maple', 'cherry'], trees: ['cherry', 'acacia', 'birch'], shade: 'oak', parkTrees: ['pine', 'oak', 'birch'] },
  types: {
    'italianate-ochre': { read: 'an Italianate in ochre, cream trim, a canted bay up both storeys', weight: 2, style: PAINTED('italianate', '#d8b46a', '#f4efe4'), front: { bay: 'canted', bayStoreys: 2 } },
    'italianate-blue': { read: 'an Italianate in powder blue, white trim, a canted bay up both storeys', weight: 2, style: PAINTED('italianate', '#8fb0c8', '#f6f3ec'), front: { bay: 'canted', bayStoreys: 2 } },
    'stick-sage': { read: 'a Stick house in sage, cream trim, square bays up both storeys', weight: 2, style: PAINTED('stick', '#9fb08a', '#f2ecde'), front: { bay: 'square', bayStoreys: 2 } },
    'stick-slate': { read: 'a Stick house in slate blue, white trim, square bays', weight: 1, style: PAINTED('stick', '#6f879a', '#f6f3ec'), front: { bay: 'square', bayStoreys: 2 } },
    'queen-anne-rose': { read: 'a Queen Anne in dusty rose, butter in its upper storey, a square bay and a porch at its door', weight: 2, style: PAINTED('queen-anne', '#c99090', '#f4efe4', '#ecd59a'), front: { bay: 'square', bayStoreys: 1, porch: 'door' } },
    'queen-anne-teal': { read: 'a Queen Anne in teal, ochre in its upper storey, a square bay', weight: 1, style: PAINTED('queen-anne', '#5d9696', '#f2ead8', '#d6a95e'), front: { bay: 'square', bayStoreys: 1, porch: 'door' } },
    edwardian: { read: 'Edwardian flats: three storeys in cream, square bays stacked up its front', weight: 2, storeys: [3, 3], style: PAINTED('stick', '#e8dfc8', '#f6f3ec'), front: { bay: 'square', bayStoreys: 'upper' } },
  },
  yards: { near: { patio: 2, deck: 2 }, mid: { garden: 2, lawn: 1, play: 1 }, back: { tree: 2, beds: 1, shed: 1 }, balcony: 0.3 },
  fences: { board: 4, lattice: 2, iron: 1 },
  rows: {
    ...BG.rows,
    // (its corner stores and its shops: an Italianate with a shopfront, flats over it, the row's trim its palettes)
    shops: { ...BG.rows.shops, read: 'corner stores and shops built to the walk, two and three storeys of painted Italianates, flats over them', storeys: [2, 3], style: 'italianate', palettes: ['#f4efe4', '#f6f3ec', '#efe6d2', '#e8dfc8'] },
    apartments: { ...BG.rows.apartments, read: 'an Edwardian apartment house: three storeys of painted siding, square bays stacked up its front', storeys: [3, 3], style: 'stick' },
  },
  evoke: { ...BG.evoke, houses: [5, 6], mansions: [0, 0] },
  streetscapes: {
    leafy: { read: 'a Noe Valley street: young trees in pits by the kerb, stoops up to painted Victorians, cars both sides',
      trees: { stride: 11, share: 0.6 }, parking: { sides: 'both', lane: 2.3, share: 0.8, pads: 0, least: 0.5 }, gates: { share: 0.3, kinds: { iron: 3, picket: 1 } },
      traffic: { lights: 30, signals: 2, stops: 1 } },
    snug: { read: 'a Mission street: a tree here and there, the Victorians at the walk, cars nose to tail',
      street: { verge: 0.6, walk: 2.6 }, plot: { semi: [7, 7.6], detached: [7.4, 8], corner: 0.5 }, setback: [0.4, 1], evoke: { houses: [6, 6], mansions: [0, 0] },
      trees: { stride: 14, share: 0.35 }, parking: { sides: 'both', lane: 2.2, share: 0.9, pads: 0, least: 0.5 }, gates: { share: 0.6, kinds: { iron: 3, picket: 1 } },
      traffic: { lights: 28, signals: 2, stops: 1 } },
    urban: { read: 'a Lower Haight street: no trees, three-storey Victorians and flats at the walk, iron gates at the stoops',
      street: { verge: 0, walk: 3 }, setback: [0.3, 0.6], house: { storeys: [3, 3] }, evoke: { houses: [6, 7], mansions: [0, 0] },
      trees: { stride: 12, share: 0.15 }, parking: { sides: 'both', lane: 2.2, share: 0.9, pads: 0, least: 0.5 }, gates: { share: 0.9, kinds: { iron: 4 } },
      traffic: { lights: 26, signals: 1, stops: 1 } },
  },
  neighbourhoods: {
    'hill-streets': { read: 'Victorian streets up a hill, a park on its crest', layout: ['HHH', 'HPH', 'HHH'], main: [] },
    'corner-stores': { read: 'Victorian streets round a shopping street, its corner stores and flats', layout: ['HHH', 'MMM', 'HHH'], main: ['ew-1'] },
    'quiet-streets': BG.neighbourhoods['quiet-streets'],
    'school-and-field': BG.neighbourhoods['school-and-field'],
  },
  // AS MASSING (geocity/register.js): narrow flat-fronted houses touching up its streets, painted; its trees few
  metro: {
    house: { form: 'flat', pitch: 0, most: 3, pair: 7.6, gap: 0, far: 9 },
    walls: ['#d8b46a', '#8fb0c8', '#9fb08a', '#c99090', '#e8dfc8', '#6f879a', '#f4efe4'],
    roofs: ['#5a5550', '#6a625a', '#8a8680', '#4f4b47'],
    shops: ['#f4efe4', '#e8dfc8', '#d8b46a', '#8fb0c8'],
    flats: ['#e8dfc8', '#f4efe4', '#c9c2b2'],
    trees: { dense: ['maple', 'pine'], low: ['maple', 'cherry'] },
    finishes: { 'geocity:house': 'clapboard', 'geocity:shops': 'clapboard', 'geocity:walkup': 'clapboard', 'geocity:low': 'clapboard' },
  },
};


// (a Sunset row house in its pastel, white trim, its garage under its oriel)
const SUNSET_HOUSE = (plaster, read, weight = 1) => ({ read, weight, style: { palette: { plaster, stone: '#f6f3ec' } }, front: { bay: 'square', bayStoreys: 'upper', garage: true } });

const SUNSET = {
  ...SAN_FRANCISCO,
  read: 'a San Francisco Avenues neighbourhood (a Sunset, a Richmond): long straight rows of two-storey stucco houses touching side to side, each over its garage, a picture window over the street, pastel after pastel, few trees, the fog off the ocean',
  style: 'sunset-row',
  street: { lanes: 2, lane: 3.2, park: 2.4, kerb: 0.15, edge: 'verge', verge: 1.2, walk: 2.2 },
  block: { long: [180, 240], depth: [30, 36] },
  plot: { semi: [7.4, 7.8], detached: [7.6, 8.2], mansion: [15, 18], corner: 0.6 },
  mix: { semi: 0.5, detached: 0.5 },
  duplex: { share: 0, read: BG.duplex.read },
  // (a front yard deep enough for a car on its apron before the garage, a strip of lawn beside it)
  setback: [5.5, 6.5],
  house: { depth: [11, 13], storeys: [2, 2], side: [0, 0.1] },
  back: 7,
  coverage: [0.25, 0.6],
  // (the Avenues run down to the ocean on a gentle fall)
  grade: 0.1,
  grades: { main: 0.08, major: 0.06 },
  pad: { least: 0.3, most: 1.2, riser: 0.18, step: 0.9 },
  green: 0.15,
  grow: { stride: 14, back: [0, 1], front: 0.1, park: 30, street: ['pine'], trees: ['pine', 'acacia'], shade: 'pine', parkTrees: ['pine', 'oak'] },
  types: {
    mint: SUNSET_HOUSE('#bfdcc6', 'a mint-green row house over its garage, white trim', 2),
    peach: SUNSET_HOUSE('#efc6a8', 'a peach row house over its garage, white trim', 2),
    sky: SUNSET_HOUSE('#b8d2e4', 'a sky-blue row house over its garage, white trim', 2),
    lemon: SUNSET_HOUSE('#f0e2a0', 'a lemon row house over its garage, white trim', 1),
    white: SUNSET_HOUSE('#f2efe6', 'a white row house over its garage, its trim cream', 2),
    salmon: SUNSET_HOUSE('#e8b0a0', 'a salmon row house over its garage, white trim', 1),
    sand: SUNSET_HOUSE('#e2d2b2', 'a sand row house over its garage, white trim', 1),
  },
  yards: { near: { patio: 3 }, mid: { lawn: 2, garden: 1 }, back: { tree: 1, shed: 1, beds: 1 }, balcony: 0 },
  fences: { board: 4, lattice: 1 },
  rows: {
    ...SAN_FRANCISCO.rows,
    shops: { ...WEST_COAST.rows.shops, read: 'a shopping street of the Avenues: two-storey stucco shops, flats over them', style: 'strip-mall', palettes: ['#f2efe6', '#e2d2b2', '#bfdcc6', '#b8d2e4', '#efc6a8'] },
    apartments: { ...BG.rows.apartments, read: 'a stucco apartment house of three storeys, bays up its front', storeys: [3, 3], style: 'sunset-row' },
  },
  evoke: { ...BG.evoke, houses: [6, 7], mansions: [0, 0] },
  streetscapes: {
    leafy: { read: 'an Outer Sunset street: a strip of lawn by the kerb, a car on each apron before its garage, a stunted pine here and there',
      trees: { stride: 18, share: 0.25 }, parking: { sides: 'both', lane: 2.4, share: 0.5, pads: 0.9, least: 1 }, gates: { share: 0, kinds: { iron: 1 } },
      traffic: { lights: 34, signals: 2, stops: 1 } },
    snug: { read: 'an Inner Sunset street: no lawn, the aprons paved to the kerb, cars both sides',
      street: { verge: 0.4, walk: 2.4 }, setback: [5.2, 5.8], evoke: { houses: [7, 7], mansions: [0, 0] },
      trees: { stride: 20, share: 0.15 }, parking: { sides: 'both', lane: 2.3, share: 0.8, pads: 0.95, least: 1 }, gates: { share: 0.1, kinds: { iron: 1 } },
      traffic: { lights: 30, signals: 2, stops: 1 } },
    urban: { read: 'by its shopping street: three-storey stucco flats over their garages, no trees',
      street: { verge: 0, walk: 2.8 }, setback: [5.2, 5.6], house: { storeys: [2, 3] }, evoke: { houses: [7, 7], mansions: [0, 0] },
      trees: { stride: 20, share: 0 }, parking: { sides: 'both', lane: 2.3, share: 0.9, pads: 0.95, least: 1 }, gates: { share: 0.2, kinds: { iron: 1 } },
      traffic: { lights: 28, signals: 1, stops: 1 } },
  },
  neighbourhoods: {
    avenues: { read: 'the Avenues: long rows of stucco houses over their garages, a shopping street to the south', layout: ['HHH', 'HHH', 'MMM'], main: ['ew-0'] },
    'quiet-streets': BG.neighbourhoods['quiet-streets'],
    'school-and-field': BG.neighbourhoods['school-and-field'],
  },
  metro: {
    house: { form: 'flat', pitch: 0, most: 2, pair: 7.6, gap: 0, far: 7 },
    walls: ['#bfdcc6', '#efc6a8', '#b8d2e4', '#f0e2a0', '#f2efe6', '#e8b0a0', '#e2d2b2'],
    roofs: ['#9a958c', '#8a8680', '#b0aba2', '#7a766f'],
    shops: ['#f2efe6', '#e2d2b2', '#bfdcc6', '#b8d2e4'],
    flats: ['#f2efe6', '#e2d2b2', '#efc6a8'],
    trees: { dense: ['pine'], low: ['pine', 'acacia'] },
    finishes: { 'geocity:house': 'painted-stucco', 'geocity:shops': 'painted-stucco', 'geocity:avenue': 'painted-stucco', 'geocity:lowrise': 'painted-stucco', 'geocity:walkup': 'painted-stucco', 'geocity:low': 'painted-stucco' },
  },
};

// THE NORTHEAST SUBURB: a Northeastern US suburb of the twenties to the sixties, its own where it differs from the
// streetcar suburb (its houses detached on wide lots behind deep lawns, a drive and a garage each, no kerb parking; its
// colonials and Capes; its garden apartments) and the streetcar suburb's where it does not (its sites, its furniture,
// its avenue)
const NORTHEAST = {
  ...BG,
  read: 'a Northeastern US suburb: colonials and Cape Cods on wide lots behind deep lawns, a drive to each garage, a verge of maples and oaks, foundation shrubs under the windows, garden apartments on their lawns near the avenue',
  style: 'colonial',
  // a local street two lanes and no parking lane (cars in the drives), a grass verge and a walk each side
  street: { lanes: 2, lane: 3.3, park: 0, kerb: 0.15, edge: 'verge', verge: 2.2, walk: 1.5 },
  // (its lots deep enough for a lawn, the house and a back yard, and no deeper: a neighbourhood between a metro's
  // arterials, at its game scale, holds two blocks of them back to back; geocity/laws.js geotownLeast)
  block: { long: [190, 260], depth: [33, 50] },
  plot: { semi: [8, 9], detached: [16, 22], mansion: [26, 32], corner: 2.5 },
  mix: { semi: 0, detached: 1 },
  duplex: { share: 0, read: BG.duplex.read },
  setback: [4.5, 6.5],
  house: { depth: [10, 12], storeys: [2, 2], side: [2.4, 3.6] },
  back: 10,
  path: 1.1,
  coverage: [0.08, 0.3],
  green: 0.45,
  // (each house its own drive from the street to its one-car garage beside it, a car on most)
  access: { ...BG.access, lane: 0, mutual: 0, compact: 1, alley: 0, drives: 1, single: { w: 3.5, d: 6.6, set: 1.8 }, parked: 0.7 },
  grow: { stride: 11, back: [1, 2], front: 0.3, park: 55, street: ['maple', 'maple', 'oak', 'cherry'], trees: ['maple', 'birch', 'cherry', 'oak'], shade: 'oak', parkTrees: ['oak', 'maple'] },
  // (its houses, each its own: a type a change to the colonial style, its storeys and its front)
  types: {
    colonial: { read: 'a centre-hall colonial: white clapboard, black shutters, a portico over its door', weight: 3, front: { porch: 'door' } },
    cape: { read: 'a Cape Cod: one and a half storeys of grey shingle under a steep side gable, its door central between two lights each side', weight: 3, storeys: [1, 1],
      style: { language: { elements: { roof: { form: 'gable', pitch: 52 }, lights: { w: 0.85, h: 1.4 } }, compose: { mass: { w: 10, d: 8 } } }, palette: { timber: '#9aa0a2' } }, front: {} },
    brick: { read: 'a brick colonial: red brick in two storeys, white sash lights between dark shutters, a pilastered door', weight: 2,
      style: { language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.5, bond: 'brick' }, { group: 'str:stone', value: 0.52, bond: 'brick' }] } } }, palette: { stone: '#9c5440' } }, front: { porch: 'door' } },
    painted: { read: 'a colonial in a painted clapboard: pale yellow, sage or blue-grey, white trim', weight: 2, style: { palette: { timber: '#e3d49a' } }, front: { porch: 'door' } },
    sage: { read: 'a colonial in sage clapboard, white trim, a full porch', weight: 1, style: { palette: { timber: '#a9b59a' } }, front: { porch: 'full' } },
  },
  // (its back yards: a deck or a patio by the back door, a lawn with a swing set, a shed at the back; stockade and
  // picket fences, a hedge here and there)
  yards: { near: { deck: 3, patio: 2 }, mid: { lawn: 3, play: 2, trampoline: 1 }, back: { shed: 2, tree: 2, lawn: 1, beds: 1 }, balcony: 0 },
  fences: { board: 3, picket: 2, chainlink: 2, hedge: 2, lattice: 1 },
  rows: {
    ...BG.rows,
    // (its low-rises and walk-ups a short lawn from the walk)
    lowrise: { ...BG.rows.lowrise, setback: [3.5, 5] },
    apartments: { ...BG.rows.apartments, setback: [3.5, 5] },
    // a GARDEN APARTMENT: two or three storeys of brick flats set back on their lawn, entries under white porticos, a
    // garden behind (the colonial revival of the forties: brick, a low hip, sash lights); its residents park on the avenue
    garden: { read: 'a garden apartment: two or three storeys of brick flats set back on their lawn, entries under white porticos, its garden behind', use: 'dwelling', frontage: [40, 56], corner: 3, depth: [44, 52], building: [11, 13], setback: [4.5, 6.5], side: [6, 9], storeys: [2, 3], rear: 'back', front: { canopy: true }, pad: { least: 0.3, most: 1.2 },
      style: { from: 'colonial', read: 'a colonial-revival garden apartment: red brick in two or three storeys, white sash lights, a low hip', language: { elements: { wall: { storeys: [{ group: 'str:stone', value: 0.5, bond: 'brick' }, { group: 'str:stone', value: 0.52, bond: 'brick' }] }, roof: { form: 'hip', pitch: 24 }, shutters: null }, compose: { mass: { w: 36, d: 12 } } }, palette: { stone: '#9c5440' } },
      palettes: ['#9c5440', '#a3563f', '#8c5a44', '#b5654a', '#c9a57a'] },
  },
  evoke: { ...BG.evoke, houses: [3, 4], mansions: [0, 0], garden: [1, 2] },
  houseplants: { ...BG.houseplants, foundation: { share: 0.85, kinds: { box: 2, juniper: 2, forsythia: 1 }, bloom: 0.35 } },
  streetscapes: {
    suburb: { read: 'a Northeastern suburb: deep lawns, a drive to every garage, no cars on the street, a verge of maples and oaks, now and then a picket fence',
      trees: { stride: 11, share: 0.85 }, parking: { sides: 'none', lane: 2.2, share: 0, pads: 0, least: 0 }, gates: { share: 0.05, kinds: { picket: 1 } },
      traffic: { lights: 48, signals: 3, stops: 0.6 } },
    'inner-ring': { read: 'an inner-ring suburb: narrower lots closer to the walk, a car parked on one side, the trees closer',
      plot: { semi: [8, 9], detached: [12, 16], corner: 2 }, setback: [5, 7], back: 9,
      trees: { stride: 9, share: 0.9 }, parking: { sides: 'one', lane: 2.2, share: 0.45, pads: 0, least: 0.3 }, gates: { share: 0.1, kinds: { picket: 2, wall: 1 } },
      traffic: { lights: 40, signals: 2, stops: 0.7 } },
  },
  neighbourhoods: {
    suburb: { read: 'streets of colonials and Capes, a park among them, garden apartments by the avenue to the south', layout: ['HHH', 'HPH', 'GGG'], main: [], major: ['ew-0'] },
    'garden-court': { read: 'garden apartments facing each other across their streets round a park, houses beyond', layout: ['HHH', 'GPG', 'GGG'], main: [], major: ['ew-0'] },
    'school-and-field': { read: 'a school on the avenue, its field behind it, colonials round a park', layout: ['HHH', 'HPH', 'SSG'], main: [], major: ['ew-0'] },
  },
};

export const PATTERNS = Object.freeze({ 'bay-and-gable': BAY_AND_GABLE, 'old-town': OLD_TOWN, 'gothic-town': GOTHIC_TOWN, northeast: NORTHEAST, 'west-coast': WEST_COAST, tropical: TROPICAL, 'san-francisco': SAN_FRANCISCO, sunset: SUNSET });
export const PATTERN_IDS = Object.freeze(Object.keys(PATTERNS));
export const STREETSCAPE_SETTINGS = Object.freeze(['setback', 'gates', 'parking', 'trees', 'lights', 'signals', 'stops']);
export const GATE_SHARES = Object.freeze({ none: 0, some: 0.35, most: 0.7, all: 1 });
export const PARKING_SIDES = Object.freeze(['none', 'one', 'both']);
// a gate's kinds (scene.js draws them): an iron railing, a low brick wall and its piers, a picket
export const GATE_KINDS = Object.freeze(['iron', 'wall', 'picket']);
export const DEFAULT_PATTERN = 'bay-and-gable';

/** A street's right-of-way by its rank: its carriageway's half (`R`), the kerb, what stands by the kerb (`edge`: a
 *  verge, or a main street's furnishing strip) and how wide, each side's walk, the half and the whole. */
export function sectionOf(P, rank = 'street', bike = false) {
  const S = rank === 'main' ? P.main : rank === 'major' ? P.major : P.street, bw = bike ? P.bikes?.w ?? 1.6 : 0;
  const road = S.lanes * S.lane + 2 * S.park + 2 * bw, R = road / 2, half = R + S.verge + S.walk;
  return { rank, R, kerb: S.kerb, edge: S.edge ?? 'verge', verge: S.verge, walk: S.walk, half, row: 2 * half, lanes: S.lanes, lane: S.lane, park: S.park, bike: bw };
}
/** The residential street's right-of-way. */
export const rowOf = (P) => sectionOf(P, 'street');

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
 *   MACHI_KEYS, BLOCKS, PIECE_LETTERS, LOTS, SACRED, SURFACES, REGIONS
 */

/** The settings of a machi plan (the geotown spec's keys when it names `plan`). */
export const MACHI_KEYS = Object.freeze(['plan', 'region', 'layout', 'cell', 'modern', 'hills', 'roji', 'wires', 'margin', 'urban']);

/**
 * The PIECES a machi is composed of, each a cell of its layout (a letter a piece, as a geotown's neighbourhood speaks its
 * segments). A piece that carries a lane (`lane`) joins every lane-carrying neighbour: the lane's shape in a cell is its
 * joins' (a straight, a bend, a tee, a crossing; one join runs straight through, none runs west to east), and a lane
 * that leaves the layout runs on through the fields to the frame's edge, a PORT. A sacred piece joins one neighbour
 * only, the lane ending at its gate. Rows of lots line every lane's sides, turning its corners; what the rows leave is
 * paddy. What fills a piece is its REGION's (REGIONS[region].pieces: the lot types of its rows, its sacred place): a piece
 * is a role, a region its vocabulary.
 */
export const BLOCKS = Object.freeze({
  shukuba: Object.freeze({
    letter: 'T', lane: 'lane',
    read: 'the old street: the region\'s townhouses built to the lane both sides on deep narrow lots, narrow lanes between them back to the paddies, its modern share rebuilt among them',
  }),
  houses: Object.freeze({
    letter: 'H', lane: 'street',
    read: 'a lane of houses (an asphalt lane), each in its lot by the region\'s way of standing a house',
  }),
  modern: Object.freeze({
    letter: 'M', lane: 'street',
    read: 'a contemporary street: an asphalt lane between its white edge lines and its concrete gutters, built up with the region\'s contemporary mix, a convenience store where the street ends',
  }),
  shrine: Object.freeze({
    letter: 'S', lane: 'end',
    read: 'the region\'s sacred place filling its cell, its gate where the lane meets it',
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
  // TAIWAN's: the arcade shophouse of the old street, the narrow tiled house of the new one, the house behind its gate
  qilou: Object.freeze({
    read: 'an arcade shophouse of the old street (a Dihua Street, a Daxi): two or three tall storeys over a covered walk (the tingzaijiao) between its piers, its front of red brick or washed stucco with white cornices, pilasters and tall windows, an ornamented parapet stepping up to a pediment, its shop open under the arcade behind its sign',
    frontage: Object.freeze([4, 7]), body: Object.freeze([12, 16]), arcade: Object.freeze([2.6, 3.4]), storeys: Object.freeze([2, 3]), open: 0.15, wall: true,
  }),
  toutiancuo: Object.freeze({
    read: 'a narrow tiled house of three to five storeys (a toutiancuo) over the arcade its piers carry: its shop or its scooters behind a roller shutter, its windows caged in iron grilles, air conditioners hung on its front, a great signboard across it and a blade sign down it, a sheet-metal room on its roof under a blue or a green roof, a steel water tank on its stand',
    frontage: Object.freeze([3.8, 7.5]), body: Object.freeze([12, 16]), arcade: Object.freeze([2.8, 3.6]), storeys: Object.freeze([3, 5]), open: 0.12, wall: true,
  }),
  bieshu: Object.freeze({
    read: 'a narrow house of three or four storeys behind its paved yard and its steel gate (a townhouse villa): its garage door, its balconies behind grilles, a sheet-metal room on its roof on some, its garden behind',
    frontage: Object.freeze([5, 8]), yard: Object.freeze([4.5, 6]), body: Object.freeze([10, 14]), storeys: Object.freeze([3, 4]), open: 0.12, forecourt: true,
  }),
  // KOREA's: the urban hanok of the old alley, the brick villa block over its parking, the walled house, the shop building
  hanok: Object.freeze({
    read: 'an urban hanok (a Bukchon house): its wings round its courtyard (the madang), their outer walls the alley\'s wall (a granite base, white plaster between timber posts, small high windows), its timber gate in its front wing, latticed doors onto its court, its curved roofs of dark tile on every wing, a terraced garden behind',
    frontage: Object.freeze([9, 16]), front: 3.4, side: 3.2, court: Object.freeze([5, 8]), back: Object.freeze([4.6, 5.6]), open: 0.18, wall: true,
  }),
  villa: Object.freeze({
    read: 'a brick villa block (a dasedae) of four or five storeys: its ground storey open on its columns for its residents\' cars, its stair hall behind them, its brick storeys over with aluminium windows and glassed balconies, its flat roof painted green behind its parapet, a water tank, a red cross on a few',
    frontage: Object.freeze([10, 18]), body: Object.freeze([11, 14]), storeys: Object.freeze([4, 5]), open: 0.1, wall: true,
  }),
  dandok: Object.freeze({
    read: 'a walled house of two brick storeys (a dandok): its concrete yard behind its brick wall and its steel gate, its car in the yard, a skirt of dark tile round its green flat roof, its garden behind',
    frontage: Object.freeze([9, 16]), yard: Object.freeze([4, 6]), body: Object.freeze([8, 10]), side: 1, storeys: 2, open: 0.12, forecourt: true,
  }),
  sangga: Object.freeze({
    read: 'a commercial building of three to six storeys (a sangga) built to the lane: its glazed ground storey, a signboard across every storey over it and lettering in its windows, tiled, a water tank and a cross on some roofs',
    frontage: Object.freeze([8, 16]), body: Object.freeze([10, 15]), storeys: Object.freeze([3, 6]), open: 0.12, wall: true,
  }),
  // CHINA's: the courtyard house of the hutong, the self-built tiled house of the new street, the walled rural house
  siheyuan: Object.freeze({
    read: 'a courtyard house of the hutong (a siheyuan): four wings of grey brick round its court, its main hall on the court\'s north side facing south, a blank brick wall to the lane, its red gate under its own little roof at a corner between its stone drums, red columns and latticed windows onto its court, grey tile on every wing',
    frontage: Object.freeze([10, 20]), front: 4.2, side: 3.4, hall: Object.freeze([5.2, 6.2]), court: Object.freeze([5, 8]), open: 0.2, wall: true,
  }),
  zijian: Object.freeze({
    read: 'a self-built house of three to five storeys (a zijianfang): white ceramic tile and blue-tinted glass, its shop behind a roller shutter under its red signboard, its paved apron on the lane crowded with e-bikes, steel-railed balconies, its stair\'s box on its flat roof',
    frontage: Object.freeze([5, 9]), apron: Object.freeze([1.4, 2.2]), body: Object.freeze([10, 14]), storeys: Object.freeze([3, 5]), open: 0.12, wall: true, forecourt: true,
  }),
  nongfang: Object.freeze({
    read: 'a walled house of two or three storeys (a rural nongfang): its yard behind a tiled wall and a grand gate under its own curved roof, white tile and blue glass, a railed balcony across its front, its e-bikes and its car in its yard',
    frontage: Object.freeze([9, 15]), yard: Object.freeze([5, 8]), body: Object.freeze([8, 11]), side: 1, storeys: Object.freeze([2, 3]), open: 0.12, forecourt: true,
  }),
  // THAILAND's and VIETNAM's (the developing towns): old timber and tiled row houses, the narrow concrete shophouse and
  // tube house built up a storey at a time, the house on its stilts, the garden house, the vacant lot gone to scrub
  ruanthaew: Object.freeze({
    read: 'a timber row shophouse of the old Thai street (a ruan thaew): two storeys of weathered teak, its shop open behind folding plank doors onto its apron, its upper storey\'s shuttered windows, a corrugated roof over it',
    frontage: Object.freeze([3.6, 5.2]), apron: Object.freeze([1.0, 1.8]), body: Object.freeze([9, 13]), storeys: 2, open: 0.12, wall: true, forecourt: true,
  }),
  nhaco: Object.freeze({
    read: 'an old tube house of the Vietnamese old street (a Hoi An, a Hanoi old quarter house): one or two storeys of ochre-washed walls, its wooden shutter doors open on its shop, a balcony, silk lanterns, a roof of curved terracotta tile',
    frontage: Object.freeze([3.4, 5.5]), apron: Object.freeze([0.8, 1.5]), body: Object.freeze([10, 16]), storeys: Object.freeze([1, 2]), open: 0.12, wall: true, forecourt: true,
  }),
  tukthaew: Object.freeze({
    read: 'a concrete shophouse of three or four storeys (a tuk thaew): its shop behind a folding steel gate under a tarp awning and its signs, air conditioners on its front, a bare concrete storey and its rebar standing out of its roof on the unfinished',
    frontage: Object.freeze([4, 5.5]), apron: Object.freeze([1.0, 1.8]), body: Object.freeze([11, 15]), storeys: Object.freeze([3, 4]), open: 0.12, wall: true, forecourt: true,
  }),
  nhaong: Object.freeze({
    read: 'a narrow tube house of four to six storeys (a nha ong): a pastel front of balconies with their plants and green shutters, its ground storey a shop or its motorbikes, its side walls blank and unpainted, a little roofed pavilion on its roof or its rebar on the unfinished',
    frontage: Object.freeze([3.2, 5]), apron: Object.freeze([0.8, 1.6]), body: Object.freeze([12, 18]), storeys: Object.freeze([4, 6]), open: 0.12, wall: true, forecourt: true,
  }),
  ruanyok: Object.freeze({
    read: 'a house raised on its stilts (a Thai ruan yok sung): its timber room over posts, the shade under it for its motorbike and its hammock, a steep corrugated roof, its earth yard and its fruit trees behind a low fence',
    frontage: Object.freeze([10, 16]), yard: Object.freeze([3, 6]), body: Object.freeze([7, 9]), side: 1.2, lift: 2.4, open: 0.3, forecourt: true,
  }),
  nhavuon: Object.freeze({
    read: 'a garden house (a Vietnamese nha vuon): one storey under curved terracotta tile, its porch of columns onto its paved yard, its gate between its piers, its garden behind',
    frontage: Object.freeze([10, 16]), yard: Object.freeze([5, 8]), body: Object.freeze([7, 9]), side: 1.2, open: 0.3, forecourt: true,
  }),
  vacant: Object.freeze({
    read: 'a vacant lot gone to scrub: weeds, a shack of corrugated sheet on some, a motorbike, its plot waiting',
    frontage: Object.freeze([5, 14]), open: 0.5, forecourt: true,
  }),
  // MALAYSIA's: the Straits shophouse over its five-foot way, the concrete shoplot, the terrace link house
  straits: Object.freeze({
    read: 'a Straits shophouse (a Penang, a Melaka house): two storeys over its five-foot way between its piers, a pastel front of pilasters and louvred timber shutters, its half-doors on its shop, its clay-tile roof along the street',
    frontage: Object.freeze([4, 8]), body: Object.freeze([14, 20]), arcade: Object.freeze([1.6, 2.4]), storeys: Object.freeze([2, 2]), open: 0.15, wall: true,
  }),
  shoplot: Object.freeze({
    read: 'a concrete shoplot of two to four storeys over its covered walk: rendered and painted, a great signboard across its first storey, its windows and its air conditioners, a flat roof',
    frontage: Object.freeze([4.5, 8]), body: Object.freeze([15, 20]), arcade: Object.freeze([2.0, 2.6]), storeys: Object.freeze([2, 4]), open: 0.12, wall: true,
  }),
  teres: Object.freeze({
    read: 'a terrace link house of two storeys (a rumah teres): its car under its porch behind its steel gate, its tiled hip roof, its grilles, one of a row',
    frontage: Object.freeze([5.5, 11]), yard: Object.freeze([5, 6.5]), body: Object.freeze([12, 16]), storeys: Object.freeze([2, 2]), open: 0.12, forecourt: true,
  }),
  // the PHILIPPINES': the stone-and-timber heritage house, the hollow-block row house, the bungalow behind its gate
  bahaynabato: Object.freeze({
    read: 'a stone-and-timber house (a bahay na bato, a Vigan house): its stone lower storey, its timber upper storey overhanging the lane on its brackets, sliding windows of capiz shell over little ventanillas, a hipped roof',
    frontage: Object.freeze([5.5, 12]), body: Object.freeze([10, 14]), storeys: 2, open: 0.15, wall: true,
  }),
  pinoy: Object.freeze({
    read: 'a hollow-block row house of two or three storeys: painted bright, its windows behind grilles, a balcony, a corrugated roof in red or green or blue, a sari-sari store\'s grilled window on some, a tarpaulin banner on some, its rebar standing out of the unfinished',
    frontage: Object.freeze([4, 7]), apron: Object.freeze([1.0, 2.0]), body: Object.freeze([10, 14]), storeys: Object.freeze([2, 3]), open: 0.12, wall: true, forecourt: true,
  }),
  bungalow: Object.freeze({
    read: 'a concrete bungalow behind its wall and its gate: painted, its hipped corrugated roof in red or green or blue, its carport, its grilles',
    frontage: Object.freeze([8, 16]), yard: Object.freeze([4, 6]), body: Object.freeze([8, 10]), side: 1, storeys: Object.freeze([1, 2]), open: 0.12, forecourt: true,
  }),
  // INDONESIA's: the kampung house in its gang, the ruko on the main street, the walled house of the perumahan
  kampung: Object.freeze({
    read: 'a kampung house in its gang (a rumah kampung): one or two storeys of painted plaster, its teras under a lean-to before its door behind a low wall lined with potted plants, its windows behind grilles, a roof of terracotta genteng',
    frontage: Object.freeze([4.5, 7.5]), apron: Object.freeze([1.6, 2.6]), body: Object.freeze([8, 12]), storeys: Object.freeze([1, 2]), open: 0.15, wall: true, forecourt: true, roji: true,
  }),
  ruko: Object.freeze({
    read: 'a ruko (a rumah toko) of three or four storeys: its shop behind a folding steel gate, its paved apron before it for the motorbikes and a car, a signboard across its first storey, its upper windows behind grilles, a flat roof behind its parapet and a water tank on it',
    frontage: Object.freeze([4.5, 6.5]), apron: Object.freeze([2.6, 4.2]), body: Object.freeze([12, 16]), storeys: Object.freeze([3, 4]), open: 0.12, wall: true, forecourt: true,
  }),
  rumah: Object.freeze({
    read: 'a walled house of a perumahan (a rumah tinggal): one or two storeys painted, its teras on two columns, its carport behind a tall steel fence and its sliding gate, its hip roof of terracotta genteng',
    frontage: Object.freeze([8, 14]), yard: Object.freeze([4, 6]), body: Object.freeze([8, 11]), side: 1, storeys: Object.freeze([1, 2]), open: 0.12, forecourt: true,
  }),
  // INDIA's: the haveli of the old bazaar, the concrete shop-house built up a storey at a time, the kothi behind its wall
  haveli: Object.freeze({
    read: 'a haveli of the old bazaar (a Jaipur, an Old Delhi, a Jodhpur house): two or three storeys of lime plaster washed pink, ochre or indigo, its shop open on its raised plinth (the otla) under a stone sunshade (the chhajja) on its brackets, a jharokha balcony out over the lane under its little curved roof, arched windows, a parapet round its flat roof, a domed chhatri on some',
    frontage: Object.freeze([4.5, 8]), apron: Object.freeze([1.0, 1.8]), body: Object.freeze([10, 15]), storeys: Object.freeze([2, 3]), open: 0.12, wall: true, forecourt: true, roji: true,
  }),
  dukaan: Object.freeze({
    read: 'a concrete shop-house of three or four storeys built up a storey at a time: its shop behind a rolling shutter under its signboard and its sunshade, painted bright, its balconies behind grilles, air conditioners, a black water tank on its roof, its rebar standing out of its roof on the unfinished',
    frontage: Object.freeze([4, 6.5]), apron: Object.freeze([1.4, 2.6]), body: Object.freeze([10, 14]), storeys: Object.freeze([3, 4]), open: 0.12, wall: true, forecourt: true,
  }),
  kothi: Object.freeze({
    read: 'a kothi behind its boundary wall: one or two storeys painted cream or peach, its porch on columns before its door, a balcony on its upper storey, its flat roof behind its parapet and its water tank, its wall of piers and its iron gate',
    frontage: Object.freeze([10, 18]), yard: Object.freeze([4, 6]), body: Object.freeze([9, 12]), side: 1.2, storeys: Object.freeze([1, 2]), open: 0.12, forecourt: true,
  }),
  // MOROCCO's: the riad of the medina behind its blank wall, the souk's shop, the immeuble of the newer quarters, the walled dar
  riad: Object.freeze({
    read: 'a riad of the medina (a Fes, a Marrakech house): two or three storeys of lime plaster washed ochre, rose or white, blank to its lane but for its one carved door in a horseshoe arch under a little pent of green tile and a few small windows high behind iron, its life turned inward on its court open to the sky, its roof a terrace behind its parapet, derbs a shoulder wide between them',
    frontage: Object.freeze([6, 11]), body: Object.freeze([12, 16]), storeys: Object.freeze([2, 3]), open: 0.12, wall: true, roji: true,
  }),
  hanout: Object.freeze({
    read: 'a souk shop (a hanout) on its lane: a cell or two a few metres wide in a plastered front, its timber shutters folded back on its goods (rugs, lamps, pots hung by its door), its sill raised, a reed lattice shading the lane, one or two storeys plain over it',
    frontage: Object.freeze([3, 6.5]), apron: Object.freeze([0.8, 1.4]), body: Object.freeze([8, 12]), storeys: Object.freeze([1, 2]), open: 0.12, wall: true, forecourt: true,
  }),
  immeuble: Object.freeze({
    read: 'a block of flats (an immeuble) of the ville nouvelle and the newer quarters: four or five storeys of concrete rendered white, cream or ochre, its shops behind rolling shutters under their signs, its balconies, its windows behind shutters, satellite dishes on its roof, its rebar standing out of its roof on the unfinished',
    frontage: Object.freeze([6, 10]), apron: Object.freeze([1.2, 2.2]), body: Object.freeze([11, 15]), storeys: Object.freeze([4, 5]), open: 0.12, wall: true, forecourt: true,
  }),
  dar: Object.freeze({
    read: 'a walled house (a dar, a villa) of the newer quarters: one or two storeys rendered sand or white behind its wall washed its colour, its gate of painted iron under a little pent of green tile, bougainvillea spilling over its wall, its terrace roof behind its parapet',
    frontage: Object.freeze([10, 16]), yard: Object.freeze([4, 6]), body: Object.freeze([9, 12]), side: 1.2, storeys: Object.freeze([1, 2]), open: 0.12, forecourt: true,
  }),  // EGYPT's: the old Cairene house with its mashrabiyas, the block of the informal city
  bayt: Object.freeze({
    read: 'an old Cairene house (a bayt of al-Darb al-Ahmar, of al-Gamaliya): its ground storey of ablaq, courses of pale and red stone, its door in a pointed arch; two or three storeys of plaster washed sand or ochre over it, a mashrabiya of turned timber out over the lane on each, small windows behind their shutters; a terrace roof behind its parapet, a wind catcher on some',
    frontage: Object.freeze([6, 11]), body: Object.freeze([11, 15]), storeys: Object.freeze([3, 4]), open: 0.12, wall: true, roji: true,
  }),
  imara: Object.freeze({
    read: 'a block of the informal city (an imara of the ashwa\'iyyat): five to nine storeys of a concrete frame, its columns and slabs grey, red brick laid between them and left bare (rendered sand on some), small dark windows, balconies on some storeys, shops behind rolling shutters at its foot, satellite dishes crowding its roof, a dovecote on some, its columns standing on past its roof with their rebar out of them, waiting for the next storey',
    frontage: Object.freeze([6, 10]), apron: Object.freeze([0.8, 1.6]), body: Object.freeze([11, 15]), storeys: Object.freeze([5, 9]), open: 0.12, wall: true, forecourt: true,
  }),
});

/** A region's sacred places, a row a kind: what its sacred piece holds. */
export const SACRED = Object.freeze({
  jinja: Object.freeze({
    read: 'a Shinto shrine: its torii where the lane meets it, its flagged approach, its stone lanterns, its copper-roofed hall at the far side, its grove of tall conifers round its edges',
    sando: 3, hall: Object.freeze([9, 7.5]),
  }),
  miao: Object.freeze({
    read: 'a folk temple (a Mazu, a Tudigong): its paved plaza before it where the market sets up, its hall of red columns under orange tile, its ridge sweeping up into swallowtails and crowded with painted figures, a skirt of eaves round it, a bronze incense burner and a pair of stone lions before its doors, red lanterns along its eaves, banyans at the plaza\'s edges',
    plaza: 0.5, hall: Object.freeze([17, 12]),
  }),
  sachal: Object.freeze({
    read: 'a Buddhist temple: its one-pillar gate (the iljumun) where the lane meets it, a stone path through its gravel court to a three-tier stone pagoda before its hall, its hall on a granite platform, its columns and its brackets painted in dancheong, a curved hip-and-gable roof of dark tile, pines round its edges',
    sando: 3.2, hall: Object.freeze([14, 10]),
  }),
  si: Object.freeze({
    read: 'a Chinese temple: its gate hall of red walls and an arched doorway where the lane meets it, a stone path across its court past a bronze incense burner and its cypresses, its main hall on a white stone platform, red columns and walls, a glazed hip-and-gable roof with beasts at its ridge\'s ends',
    sando: 3.2, hall: Object.freeze([16, 11]), gatehall: Object.freeze([12, 6.5]),
  }),
  wat: Object.freeze({
    read: 'a Thai wat: its white compound wall and its gate, a path to its ordination hall (its gable to the path, white walls, its roofs tiered and telescoped in red and green tile, gold finials hooked up off their gables, gilded barge boards), a golden chedi beside it, a bodhi tree',
    sando: 3.2, hall: Object.freeze([11, 20]),
  }),
  chua: Object.freeze({
    read: 'a Vietnamese pagoda (a chua): its three-door gate under its tiered roofs, a path across its court past a tiered tower, its hall of ochre walls and red columns under curved tile, its eaves\' corners hooked up like dragons\' tails',
    sando: 3.2, hall: Object.freeze([15, 10]), gatehall: Object.freeze([13, 5.5]),
  }),
  masjid: Object.freeze({
    read: 'a mosque (a masjid): its paved forecourt, its prayer hall of white walls and pointed arches behind its portico, its great dome green over its drum, its minaret at its corner with its balcony and its little dome, a crescent on each',
    plaza: 0.42, hall: Object.freeze([22, 18]),
  }),
  iglesia: Object.freeze({
    read: 'a Spanish-colonial church on the town\'s plaza (an iglesia): its front of weathered stone stepping up to a curved pediment, its arched door, its bell tower of tiers beside it, its long nave behind on its buttresses under a corrugated roof, a monument and acacias on the plaza',
    plaza: 0.45, hall: Object.freeze([14, 30]),
  }),
  tajug: Object.freeze({
    read: 'a Javanese mosque (a masjid agung, a Demak): its prayer hall square under a roof of three tiers stacked into a pyramid (a tajug tumpang tiga), its clerestories between them, a mustaka at its crown; its serambi before it, a pillared veranda under its own hipped roof, its bedug drum hung in it; its pool on its forecourt, its brick tower beside it',
    plaza: 0.4, hall: Object.freeze([16, 16]), serambi: 7,
  }),
  mandir: Object.freeze({
    read: 'a Hindu temple (a mandir) in the Nagara style: its gateway on its paved court, its plinth, its pillared hall (the mandapa) under a stepped pyramid of a roof, its curving tower (the shikhara) over its sanctum, crowned by its ribbed stone disc (the amalaka), its golden finial and its saffron flag; a stepped tank (a kund) on its court, a peepal tree at its edge',
    plaza: 0.38, hall: Object.freeze([12, 20]),
  }),
  jamaa: Object.freeze({
    read: 'a mosque of the Maghreb (a jamaa): its court (the sahn) behind its gate, arcaded on its sides, its fountain at its middle; its prayer hall of white walls and horseshoe arches under parallel ridges of green tile; its square minaret at its corner, its faces carved in panels of lattice over a band of tile, a crenellated top, its lantern under its little dome and its three golden balls',
    plaza: 0.24, hall: Object.freeze([22, 16]), sahn: 14,
  }),
  mamluk: Object.freeze({
    read: 'a Mamluk mosque of Cairo (a jami\'): its front of ablaq, courses of pale and red stone, its tall portal recessed under its pointed hood, its windows paired in pointed arches, cresting along its top; its founder\'s tomb at its corner under a carved stone dome on its drum; its minaret of tiers at its other corner (square, octagonal, round, a balcony between each, its pavilion of columns under its bulb); a sabil on its forecourt',
    plaza: 0.36, hall: Object.freeze([22, 18]),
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
  grove: { read: 'a grove at the fields\' edge (bamboo, pines, a poplar windbreak), where the paddies give way to the hills', soft: true },
  apron: { read: 'a shop\'s paved apron before it on the lane, its e-bikes parked on it', soft: false },
  forecourt: { read: 'a house\'s yard before it inside its gate: paving, packed earth', soft: false },
  scrub: { read: 'a vacant lot gone to scrub: weeds and rubble, a shack on some', soft: true },
  arcade: { read: 'the covered walk under a building\'s front between its piers (a tingzaijiao), tiled, open to the lane', soft: false },
  plaza: { read: 'a temple\'s paved plaza before its doors', soft: false },
});
export const SURFACE_IDS = Object.freeze(Object.keys(SURFACES));

/** The colours every region's shared builders read (a region's own over them). */
export const BASE_PAINT = Object.freeze({
  timber: ['#6b4a32'], recess: '#1f1b18', tile: '#55585c', ridge: '#45484c', lantern: ['#d42f2a'], stone: '#9a968d', black: '#2a2624', copper: '#6f9a8b', torii: '#a0302a', bamboo: '#b9a36c', wall: '#b7a487', plaster: ['#ece7dc'], kura: '#f1eee6', skirt: '#3c3e41', lattice: ['#6b4a32'], noren: ['#2c3e66'], siding: ['#d9d3c7'], bengara: '#6e3024',
  tiles: ['#efeee9'], grille: ['#a9adb0'], sheet: ['#9aa0a4'], tank: '#d7d9db', arcade: '#b9b2a6', gold: '#d8a63c', bronze: '#5a4a32', figures: ['#d8a63c'],
  cladding: ['#e3ddd0', '#c9ccd1', '#d8cfc0', '#e8e4dc', '#b8b0a2'], concrete: '#a6a39c', flatroof: '#8c8a85', alu: '#c3c6c8', shutter: '#b5b8ba', sign: ['#d42f2a', '#1f5fa8', '#f2c230', '#2f8a4c', '#f2efe6'],
  rail: '#d8dcde', frosted: '#cfd8dc', asphalt: '#55585c', line: '#f2f0e8', vending: ['#d42f2a', '#1f5fa8', '#f2efe6'], mirror: '#e2742a', glassLit: '#9fb6c2', band: ['#2f8a4c', '#e2742a', '#1f5fa8', '#d42f2a'],
  glass: '#33404c', pole: '#9a9893', wire: '#1e2022', block: '#bdb8ad', water: '#6f8f86', rice: '#7aa257', earth: '#8a7358',
});

/** A region: how its machi is measured and dressed. */
export const REGIONS = Object.freeze({
  japan: Object.freeze({
    read: 'a Japanese post town (a Tsumago, a Narai): dark timber under grey tile, a whitewashed storehouse behind, lattice fronts and noren, a stone gutter each side of the lane, paddies to the hills',
    lane: Object.freeze({ width: [5, 6.5], gutter: 0.45, drop: 0.22 }), cell: Object.freeze({ least: 64, most: 160, default: 80 }),
    row: Object.freeze({ depth: [20, 28] }), roji: Object.freeze({ width: 1.8, every: [32, 60] }),
    paddy: Object.freeze({ w: [22, 34], d: [14, 22], bund: 0.6, rise: 0.28, fields: 34 }),
    // (what fills each piece: its rows' lot types (`street`, a contemporary `mix`), the type where a street ends, what a
    // townhouse lot is rebuilt as on the `modern` share; its sacred place)
    pieces: Object.freeze({
      shukuba: Object.freeze({ street: 'machiya', ends: 'ie', rebuilt: Object.freeze({ tenpo: 4, parking: 1 }) }),
      houses: Object.freeze({ street: 'ie', ends: 'ie' }),
      modern: Object.freeze({ mix: Object.freeze({ tenpo: 5, apato: 2, mansion: 0.8, parking: 1.4 }), ends: 'konbini' }),
      shrine: Object.freeze({ sacred: 'jinja' }),
    }),
    // (the share of its townhouses' upper storeys in plaster, the rest dark timber under a lattice)
    plaster: 0.3,
    // (the share of its townhouse pieces' lots rebuilt as contemporary ones: a shop building, or a coin car park; 0 a
    // preserved district)
    modern: 0.25,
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
  taiwan: Object.freeze({
    read: 'a Taiwanese town (a Lukang, a Daxi, a Hsinchu street): arcade shophouses down its old street, narrow tiled houses of four and five storeys over their arcades on its new ones, iron grilles and signboards and scooters everywhere, a folk temple on its plaza, paddies and betel groves round it',
    lane: Object.freeze({ width: [5.5, 7], gutter: 0.4, drop: 0.15 }), cell: Object.freeze({ least: 64, most: 160, default: 80 }),
    row: Object.freeze({ depth: [18, 26] }), roji: Object.freeze({ width: 2.4, every: [40, 70] }),
    paddy: Object.freeze({ w: [24, 36], d: [16, 24], bund: 0.6, rise: 0.25, fields: 34 }),
    pieces: Object.freeze({
      shukuba: Object.freeze({ street: 'qilou', ends: 'toutiancuo', rebuilt: Object.freeze({ toutiancuo: 4, parking: 0.4 }) }),
      houses: Object.freeze({ street: 'bieshu', ends: 'bieshu' }),
      modern: Object.freeze({ mix: Object.freeze({ toutiancuo: 7, mansion: 1, parking: 1 }), ends: 'konbini' }),
      shrine: Object.freeze({ sacred: 'miao' }),
    }),
    plaster: 0, modern: 0.45,
    pitch: Object.freeze({ main: 22, temple: 30 }),
    // (its old street's lane paved in red-grey brick; its contemporary streets the shared asphalt)
    surfaces: Object.freeze({ lane: Object.freeze({ cut: 'setts', stone: [146, 112, 98], mortar: [112, 98, 88], rows: 10, cols: 5, vary: 20 }) }),
    paint: Object.freeze({
      brick: ['#a4553e', '#9a4b37', '#b2654a'], stucco: ['#e9dfcc', '#d8c3a0', '#cfe0d2', '#e6cfc6'], cornice: '#f1ece2',
      tiles: ['#e9e4da', '#d9cfc0', '#e8d3cd', '#cfd9cf', '#c9ccd1', '#e3dccb'], grille: ['#2f5a46', '#a9adb0', '#3a3d42', '#6b4a3a'], sheet: ['#3f78b5', '#3f8a5a', '#c8c9c4', '#4a90b8'], tank: '#d7d9db',
      arcade: '#b9b2a6', temple: '#b5312a', templeTile: '#c8783c', gold: '#d8a63c', bronze: '#5a4a32', figures: ['#2f8a4c', '#e2a524', '#1f5fa8', '#d42f2a', '#f2efe6'],
      timber: ['#5b3a2a'], recess: '#1f1b18', tile: '#8d5a44', ridge: '#6b3f30', lantern: ['#d42f2a'], stone: '#9a968d', black: '#2a2624', copper: '#6f9a8b', torii: '#b5312a', bamboo: '#b9a36c', wall: '#b7a487', plaster: ['#ece7dc'], kura: '#f1eee6', skirt: '#3c3e41', lattice: ['#3b2b21'], noren: ['#2c3e66'], siding: ['#d9d3c7'], bengara: '#6e3024',
      cladding: ['#e3ddd0', '#c9ccd1', '#d8cfc0', '#e8e4dc', '#b8b0a2'], concrete: '#a6a39c', flatroof: '#8c8a85', alu: '#c3c6c8', shutter: '#b5b8ba', sign: ['#d42f2a', '#f2c230', '#1f5fa8', '#2f8a4c', '#f2efe6', '#e2742a'],
      rail: '#d8dcde', frosted: '#cfd8dc', asphalt: '#55585c', line: '#f2f0e8', vending: ['#d42f2a', '#1f5fa8', '#f2efe6'], mirror: '#e2742a', glassLit: '#9fb6c2', band: ['#2f8a4c', '#e2742a', '#1f5fa8', '#d42f2a'],
      glass: '#33404c', pole: '#9a9893', wire: '#1e2022', block: '#bdb8ad', water: '#6f8f86', rice: '#7fae5a', earth: '#8a7358',
    }),
    trees: Object.freeze({ garden: ['schefflera'], shrine: ['banyan'], sando: ['banyan'], grove: ['moso'] }),
    cars: Object.freeze({ hatchback: 3, sedan: 2, minivan: 2, supermini: 1 }),
    // (the share of an arcade's places a scooter stands in)
    scooters: 0.7,
    wires: true,
  }),
  korea: Object.freeze({
    read: 'a Korean town (a Bukchon, a Jeonju hanok village, a hillside dong): urban hanok along its granite alleys under curved dark tile, brick villa blocks over their open parking rebuilt among them and lining its new streets, shop buildings signed on every storey, walled brick houses, a Buddhist temple at its edge, its land climbing',
    lane: Object.freeze({ width: [4.5, 6], gutter: 0.35, drop: 0.12 }), cell: Object.freeze({ least: 64, most: 160, default: 80 }),
    row: Object.freeze({ depth: [18, 24] }), roji: Object.freeze({ width: 2.0, every: [36, 60] }),
    paddy: Object.freeze({ w: [22, 34], d: [14, 22], bund: 0.6, rise: 0.3, fields: 34 }),
    pieces: Object.freeze({
      shukuba: Object.freeze({ street: 'hanok', ends: 'villa', rebuilt: Object.freeze({ villa: 4, parking: 0.5 }) }),
      houses: Object.freeze({ street: 'dandok', ends: 'dandok' }),
      modern: Object.freeze({ mix: Object.freeze({ sangga: 4, villa: 4, mansion: 0.8, parking: 0.8 }), ends: 'konbini' }),
      shrine: Object.freeze({ sacred: 'sachal' }),
    }),
    plaster: 0, modern: 0.4,
    // (a hill town: its land climbs more than a post town's by default)
    hills: Object.freeze({ height: 8 }),
    pitch: Object.freeze({ main: 30, temple: 32 }),
    surfaces: Object.freeze({ lane: Object.freeze({ cut: 'setts', stone: [164, 162, 156], mortar: [120, 118, 112], rows: 8, cols: 4, vary: 14 }) }),
    paint: Object.freeze({
      granite: '#9b978e', hanji: '#efe9d8', post: '#8a6a4a', hanokTile: '#4d5056', hanokRidge: '#3a3d42', gate: '#6b4a32',
      dancheong: Object.freeze({ green: '#2e7d6b', red: '#a63a2a', blue: '#2f5f8a', yellow: '#d8b04a' }),
      brick: ['#8a4a3a', '#9c5a44', '#7a4636', '#a8705a'], greenroof: '#4f9a64', cross: '#d42f2a', gateSteel: ['#2f5a46', '#2f4f7a', '#5a5d61'],
      plaster: ['#ece8de'], timber: ['#8a6a4a'], recess: '#1f1b18', tile: '#4d5056', ridge: '#3a3d42', lantern: ['#d42f2a'], stone: '#9a968d', black: '#2a2624', copper: '#6f9a8b', torii: '#a63a2a', bamboo: '#b9a36c', wall: '#b7a487', kura: '#f1eee6', skirt: '#3c3e41', lattice: ['#6b4a32'], noren: ['#2c3e66'], siding: ['#d9d3c7'], bengara: '#6e3024',
      tiles: ['#e3ddd0', '#d9cfc0', '#c9ccd1'], grille: ['#3a3d42'], sheet: ['#3f78b5'], tank: '#d7d9db', arcade: '#b9b2a6',
      cladding: ['#e3ddd0', '#c9ccd1', '#d8cfc0', '#e8e4dc', '#b8b0a2'], concrete: '#a6a39c', flatroof: '#8c8a85', alu: '#c3c6c8', shutter: '#b5b8ba', sign: ['#d42f2a', '#1f5fa8', '#f2c230', '#2f8a4c', '#f2efe6', '#e2742a', '#7a3fa0'],
      rail: '#d8dcde', frosted: '#cfd8dc', asphalt: '#55585c', line: '#f2f0e8', vending: ['#d42f2a', '#1f5fa8', '#f2efe6'], mirror: '#e2742a', glassLit: '#9fb6c2', band: ['#2f8a4c', '#e2742a', '#1f5fa8', '#7a3fa0'],
      glass: '#33404c', pole: '#9a9893', wire: '#1e2022', block: '#bdb8ad', water: '#6f8f86', rice: '#7aa257', earth: '#8a7358',
    }),
    trees: Object.freeze({ garden: ['pine', 'maple', 'cherry'], shrine: ['pine'], sando: ['maple'], grove: ['pine'] }),
    cars: Object.freeze({ sedan: 3, hatchback: 2, crossover: 2, suv: 2, minivan: 1 }),
    wires: true,
  }),
  china: Object.freeze({
    read: 'a Chinese town (a north-China county town, an old Beijing hutong quarter): courtyard houses of grey brick along its hutong lanes behind their red gates, self-built houses of white tile and blue glass rebuilt among them and lining its new streets, their aprons crowded with e-bikes, walled rural houses on its house lanes, a temple of red walls and glazed tile, poplar windbreaks along its fields',
    lane: Object.freeze({ width: [4.5, 6.5], gutter: 0.35, drop: 0.1 }), cell: Object.freeze({ least: 64, most: 160, default: 80 }),
    row: Object.freeze({ depth: [18, 26] }), roji: Object.freeze({ width: 1.8, every: [40, 70] }),
    paddy: Object.freeze({ w: [26, 40], d: [16, 26], bund: 0.6, rise: 0.25, fields: 34 }),
    pieces: Object.freeze({
      shukuba: Object.freeze({ street: 'siheyuan', ends: 'zijian', rebuilt: Object.freeze({ zijian: 4, parking: 0.3 }) }),
      houses: Object.freeze({ street: 'nongfang', ends: 'nongfang' }),
      modern: Object.freeze({ mix: Object.freeze({ zijian: 7, mansion: 1.2, parking: 0.6 }), ends: 'konbini' }),
      shrine: Object.freeze({ sacred: 'si' }),
    }),
    plaster: 0, modern: 0.5,
    pitch: Object.freeze({ main: 28, temple: 30 }),
    surfaces: Object.freeze({ lane: Object.freeze({ cut: 'setts', stone: [128, 128, 126], mortar: [96, 96, 94], rows: 10, cols: 5, vary: 12 }) }),
    paint: Object.freeze({
      greybrick: ['#6f7377', '#7c7f82', '#868a8d'], hutongRed: '#a0302a', hutongTile: '#55585c', hutongRidge: '#45484c', column: '#9e2f28', window: ['#2f6a4a', '#a0302a'],
      whitetile: ['#efeee9', '#e6e4dd', '#e2d6c0', '#e8d6cf'], blueglass: '#3f7fa6', templeWall: '#9e2f28', glazed: ['#4f7a5a', '#c99a3a'], marble: '#e3e1da',
      timber: ['#6b4a32'], recess: '#1f1b18', tile: '#55585c', ridge: '#45484c', lantern: ['#d42f2a'], stone: '#9a968d', black: '#2a2624', copper: '#6f9a8b', torii: '#a0302a', bamboo: '#b9a36c', wall: '#b7a487', plaster: ['#ece7dc'], kura: '#f1eee6', skirt: '#3c3e41', lattice: ['#6b4a32'], noren: ['#2c3e66'], siding: ['#d9d3c7'], bengara: '#6e3024',
      tiles: ['#efeee9'], grille: ['#a9adb0'], sheet: ['#3f78b5'], tank: '#d7d9db', arcade: '#b9b2a6', gold: '#d8a63c', bronze: '#5a4a32', figures: ['#d8a63c'],
      cladding: ['#efeee9', '#e2d6c0', '#d8d5ce', '#e8e4dc', '#c9c4b8'], concrete: '#a6a39c', flatroof: '#8c8a85', alu: '#c3c6c8', shutter: '#b5b8ba', sign: ['#c8272a', '#c8272a', '#f2c230', '#1f5fa8', '#2f8a4c', '#f2efe6'],
      rail: '#d8dcde', frosted: '#cfd8dc', asphalt: '#55585c', line: '#f2f0e8', vending: ['#c8272a', '#1f5fa8', '#f2efe6'], mirror: '#e2742a', glassLit: '#9fb6c2', band: ['#c8272a', '#2f8a4c', '#1f5fa8', '#e2742a'],
      glass: '#33404c', pole: '#9a9893', wire: '#1e2022', block: '#bdb8ad', water: '#6f8f86', rice: '#86a95e', earth: '#8a7358',
    }),
    trees: Object.freeze({ garden: ['willow', 'poplar'], shrine: ['fir'], sando: ['fir'], grove: ['poplar'] }),
    cars: Object.freeze({ sedan: 3, hatchback: 2, crossover: 2, suv: 2, minivan: 1 }),
    // (its e-bikes: the share of a shop's apron's places one stands in)
    scooters: 0.6,
    wires: true,
  }),
  thailand: Object.freeze({
    read: 'a Thai town (a provincial market town, a soi off its highway): old teak row shophouses, concrete shophouses rebuilt among them and lining its sois behind their folding gates and tarp awnings, some a storey short with their rebar standing out of their roofs, vacant lots gone to scrub, stalls and motorbikes on every apron, wires tangled from pole to pole, houses on stilts in their yards, a wat of tiered red and green roofs and a golden chedi, paddies and coconut palms round it',
    lane: Object.freeze({ width: [4.5, 6.5], gutter: 0.45, drop: 0.32 }), cell: Object.freeze({ least: 64, most: 160, default: 80 }),
    row: Object.freeze({ depth: [18, 26] }), roji: Object.freeze({ width: 2.2, every: [34, 56] }),
    paddy: Object.freeze({ w: [26, 40], d: [18, 28], bund: 0.6, rise: 0.25, fields: 34 }),
    pieces: Object.freeze({
      shukuba: Object.freeze({ street: 'ruanthaew', ends: 'tukthaew', rebuilt: Object.freeze({ tukthaew: 5, vacant: 0.7 }) }),
      houses: Object.freeze({ street: 'ruanyok', ends: 'ruanyok' }),
      modern: Object.freeze({ mix: Object.freeze({ tukthaew: 7, vacant: 1, parking: 0.3, mansion: 0.3 }), ends: 'konbini' }),
      shrine: Object.freeze({ sacred: 'wat' }),
    }),
    plaster: 0, modern: 0.5,
    pitch: Object.freeze({ main: 26, temple: 38, stilt: 34 }),
    // (a developing town's lanes: patched asphalt and open concrete drains; no lines painted, no curve mirrors; its
    // wires in tangled bundles sagging from pole to pole; stalls on its aprons, a share of its shophouses unfinished)
    surfaces: Object.freeze({
      lane: Object.freeze({ cut: 'asphalt', stone: [92, 90, 86], mortar: [72, 70, 66], vary: 22, grit: 0.6, spall: 0.4, pit: 0.35 }),
      street: Object.freeze({ cut: 'asphalt', stone: [86, 86, 84], mortar: [70, 70, 68], vary: 20, grit: 0.55, spall: 0.35, pit: 0.3 }),
    }),
    lines: false, mirrors: false, wireBundle: 9, wireSag: 0.85, stalls: 0.3, unfinished: 0.25, tuktuks: 0.12,
    paint: Object.freeze({
      ...BASE_PAINT,
      teak: ['#6a4a32', '#5a3e2a', '#7a5a3e'], shop: ['#e2ddd0', '#d8d2c2', '#e8e2d2', '#cfd8d6', '#e8d8c6'], gateSteel: ['#7c8288', '#8a9096', '#6a7074'], tarp: ['#2f6aa8', '#c8372d', '#2f8a4c', '#e2a524', '#d8d6cf'],
      sheet: ['#8a5a3e', '#9aa0a4', '#7a6a5a', '#a8aeb2'], umbrella: ['#c8372d', '#2f6aa8', '#e2a524', '#2f8a4c', '#f2efe6'], stool: ['#c8372d', '#2f6aa8', '#e2a524'],
      watWhite: '#f2efe8', watRed: '#c8502e', watGreen: '#2f7a4a', sign: ['#d42f2a', '#1f5fa8', '#f2c230', '#2f8a4c', '#f2efe6', '#e2742a'],
    }),
    trees: Object.freeze({ garden: ['coconut', 'schefflera'], shrine: ['banyan'], sando: ['schefflera'], grove: ['vulgaris'] }),
    cars: Object.freeze({ hatchback: 3, supermini: 3, sedan: 2, minivan: 1 }),
    scooters: 0.8,
    wires: true,
  }),
  vietnam: Object.freeze({
    read: 'a Vietnamese town (a Hoi An, a provincial town off its highway): ochre old tube houses under curved tile with their lanterns on its old street, narrow tube houses of four to six storeys rising among them and lining its new streets, blank-sided, some unfinished, motorbikes and stalls on every apron, wires in tangles, garden houses in their yards, a pagoda with its tiered tower, paddies and coconut palms round it',
    lane: Object.freeze({ width: [4, 6], gutter: 0.4, drop: 0.28 }), cell: Object.freeze({ least: 64, most: 160, default: 80 }),
    row: Object.freeze({ depth: [18, 28] }), roji: Object.freeze({ width: 1.8, every: [30, 50] }),
    paddy: Object.freeze({ w: [24, 38], d: [16, 26], bund: 0.6, rise: 0.25, fields: 34 }),
    pieces: Object.freeze({
      shukuba: Object.freeze({ street: 'nhaco', ends: 'nhaong', rebuilt: Object.freeze({ nhaong: 5, vacant: 0.5 }) }),
      houses: Object.freeze({ street: 'nhavuon', ends: 'nhavuon' }),
      modern: Object.freeze({ mix: Object.freeze({ nhaong: 9, vacant: 1, mansion: 0.3 }), ends: 'nhaong' }),
      shrine: Object.freeze({ sacred: 'chua' }),
    }),
    plaster: 0, modern: 0.5,
    pitch: Object.freeze({ main: 28, temple: 32 }),
    surfaces: Object.freeze({
      lane: Object.freeze({ cut: 'asphalt', stone: [96, 94, 90], mortar: [74, 72, 68], vary: 22, grit: 0.6, spall: 0.4, pit: 0.35 }),
      street: Object.freeze({ cut: 'asphalt', stone: [88, 88, 86], mortar: [70, 70, 68], vary: 20, grit: 0.55, spall: 0.35, pit: 0.3 }),
    }),
    lines: false, mirrors: false, wireBundle: 10, wireSag: 0.95, stalls: 0.3, unfinished: 0.25,
    paint: Object.freeze({
      ...BASE_PAINT,
      ochre: ['#e3b54a', '#e8c460', '#d9a94a', '#e6bf6a'], pastel: ['#e8d6a8', '#cfe0d2', '#e6c9c4', '#d6e2ea', '#f0e6cf', '#e2a5a0', '#c9d9a8'], shutterGreen: '#3f7a52', terracotta: '#9a5a42', terracottaRidge: '#7a4434',
      lantern: ['#d42f2a', '#e2a524', '#2f8a4c', '#7a3fa0', '#e2742a'], umbrella: ['#c8372d', '#2f6aa8', '#e2a524', '#2f8a4c'], stool: ['#c8372d', '#2f6aa8', '#e2a524'], tarp: ['#2f6aa8', '#c8372d', '#e2a524'],
      chuaWall: '#e0b84a', chuaRed: '#a8322a', sign: ['#d42f2a', '#f2c230', '#1f5fa8', '#2f8a4c', '#f2efe6'], plant: '#4f7a3a',
    }),
    trees: Object.freeze({ garden: ['coconut', 'schefflera'], shrine: ['banyan'], sando: ['schefflera'], grove: ['vulgaris'] }),
    cars: Object.freeze({ hatchback: 2, supermini: 2, sedan: 1 }),
    scooters: 0.85,
    wires: true,
  }),
  malaysia: Object.freeze({
    read: 'a Malaysian town (an Ipoh, a Melaka, a Penang street, a taman beside it): pastel Straits shophouses over their five-foot ways on its old street, concrete shoplots under their great signboards on its new ones, terrace link houses in rows, deep monsoon drains along every lane, a mosque with its green dome and minaret, coconut groves round it',
    lane: Object.freeze({ width: [5.5, 7], gutter: 0.55, drop: 0.6 }), cell: Object.freeze({ least: 64, most: 160, default: 80 }),
    row: Object.freeze({ depth: [20, 28] }), roji: Object.freeze({ width: 3.0, every: [46, 70] }),
    paddy: Object.freeze({ w: [26, 40], d: [18, 28], bund: 0.6, rise: 0.25, fields: 34 }),
    pieces: Object.freeze({
      shukuba: Object.freeze({ street: 'straits', ends: 'shoplot', rebuilt: Object.freeze({ shoplot: 4, parking: 0.4 }) }),
      houses: Object.freeze({ street: 'teres', ends: 'teres' }),
      modern: Object.freeze({ mix: Object.freeze({ shoplot: 7, parking: 1, mansion: 0.6 }), ends: 'konbini' }),
      shrine: Object.freeze({ sacred: 'masjid' }),
    }),
    plaster: 0, modern: 0.45,
    pitch: Object.freeze({ main: 24 }),
    // (a monsoon town's lanes: asphalt over its deep open drains; its streets lined; a few stalls, motorbikes)
    surfaces: Object.freeze({ lane: Object.freeze({ cut: 'asphalt', stone: [84, 84, 82], mortar: [68, 68, 66], vary: 12, grit: 0.3, spall: 0.1, pit: 0.12 }) }),
    mirrors: false, wireBundle: 6, wireSag: 0.6, stalls: 0.12,
    paint: Object.freeze({
      ...BASE_PAINT,
      straits: ['#e8c9c0', '#cfe0d2', '#e8d9a8', '#cfdbe6', '#f0e6cf', '#e6b8a0', '#d6e8c9'], pilaster: '#f2ede2', louvre: ['#2f6a4a', '#2f5a7a', '#8a3a2a'], clay: '#a85a3e', clayRidge: '#8a4a34',
      shoplot: ['#ece8dc', '#e8dcc0', '#f0e2c8', '#d8e4e0', '#e8d4c8', '#dfe6ec'], teres: ['#efe9dc', '#e2d8c4', '#dfe6dc', '#e8d8cc'], mosque: '#f2efe8', dome: ['#2f7a5a', '#d8a63c', '#2f6a8a'],
      sign: ['#c8372d', '#1f5fa8', '#f2c230', '#2f8a4c', '#f2efe6', '#e2742a'], umbrella: ['#c8372d', '#2f6aa8', '#e2a524'], stool: ['#c8372d', '#2f6aa8'], tarp: ['#2f6aa8', '#c8372d'],
    }),
    trees: Object.freeze({ garden: ['coconut', 'schefflera'], shrine: ['schefflera'], sando: ['coconut'], grove: ['coconut'] }),
    cars: Object.freeze({ sedan: 3, hatchback: 3, supermini: 2, minivan: 1 }),
    scooters: 0.4,
    wires: true,
  }),
  philippines: Object.freeze({
    read: 'a Philippine town (a Vigan, a provincial poblacion): stone-and-timber heritage houses with capiz windows on its old street, bright hollow-block row houses with their grilles and corrugated roofs rising among them and lining its new streets, sari-sari stores, tarpaulins, wires in tangles, tricycles and jeepneys, bungalows behind their gates, a Spanish-colonial church on its plaza, coconut palms and paddies round it',
    lane: Object.freeze({ width: [4.5, 6.5], gutter: 0.45, drop: 0.3 }), cell: Object.freeze({ least: 64, most: 160, default: 80 }),
    row: Object.freeze({ depth: [18, 26] }), roji: Object.freeze({ width: 2.0, every: [34, 56] }),
    paddy: Object.freeze({ w: [24, 38], d: [16, 26], bund: 0.6, rise: 0.25, fields: 34 }),
    pieces: Object.freeze({
      shukuba: Object.freeze({ street: 'bahaynabato', ends: 'pinoy', rebuilt: Object.freeze({ pinoy: 5, vacant: 0.4 }) }),
      houses: Object.freeze({ street: 'bungalow', ends: 'bungalow' }),
      modern: Object.freeze({ mix: Object.freeze({ pinoy: 8, vacant: 0.6, mansion: 0.3 }), ends: 'konbini' }),
      shrine: Object.freeze({ sacred: 'iglesia' }),
    }),
    plaster: 0, modern: 0.5,
    pitch: Object.freeze({ main: 24, church: 30 }),
    surfaces: Object.freeze({
      lane: Object.freeze({ cut: 'asphalt', stone: [94, 92, 88], mortar: [74, 72, 68], vary: 22, grit: 0.6, spall: 0.4, pit: 0.35 }),
      street: Object.freeze({ cut: 'asphalt', stone: [88, 88, 86], mortar: [70, 70, 68], vary: 20, grit: 0.55, spall: 0.35, pit: 0.3 }),
    }),
    lines: false, mirrors: false, wireBundle: 11, wireSag: 1.0, stalls: 0.22, unfinished: 0.25, tricycles: 0.3, jeepneys: 0.35,
    paint: Object.freeze({
      ...BASE_PAINT,
      adobe: ['#b9a27e', '#a8916e', '#c4ad88'], hardwood: ['#5a3e2a', '#6a4a32'], capiz: '#efe8d4', pinoy: ['#f2d36a', '#8fc7a8', '#e8a7a0', '#9cc3e6', '#f0e6cf', '#c9e08a', '#f2b07a', '#e6e2da'],
      roofGI: ['#b5372d', '#2f7a4a', '#2f6aa8', '#9aa0a4', '#8a5a3e'], tarp: ['#2f6aa8', '#c8372d', '#e2a524', '#2f8a4c', '#f2efe6'], grille: ['#2a2c2e', '#f2efe6', '#2f5a46'],
      church: '#b9a27e', churchDark: '#8f7a5a', clay: '#9a5040', clayRidge: '#7a3e30', pilaster: '#efe8d4', sign: ['#d42f2a', '#1f5fa8', '#f2c230', '#2f8a4c', '#f2efe6', '#e2742a'], umbrella: ['#c8372d', '#2f6aa8', '#e2a524', '#2f8a4c'], stool: ['#c8372d', '#2f6aa8', '#e2a524'],
      jeepney: ['#d8d6cf', '#c8372d', '#2f6aa8', '#e2a524', '#2f8a4c'],
    }),
    trees: Object.freeze({ garden: ['coconut', 'schefflera'], shrine: ['acacia'], sando: ['acacia'], grove: ['coconut'] }),
    cars: Object.freeze({ hatchback: 2, sedan: 2, minivan: 2, supermini: 1 }),
    scooters: 0.45,
    wires: true,
  }),
  indonesia: Object.freeze({
    read: 'a Javanese town (a Yogyakarta kampung, a Solo, a Jakarta\'s old quarter): painted kampung houses under terracotta genteng along its gang lanes, their teras and their potted plants, alleys a shoulder wide between them; ruko of three and four storeys behind their folding gates on its main streets, minimarts at its corners, walled houses of a perumahan, motorbikes on every apron, warung carts, angkot along its streets, a mosque under its three-tiered roof with its serambi and its bedug, bamboo, coconut palms and paddies round it',
    lane: Object.freeze({ width: [4.0, 5.5], gutter: 0.4, drop: 0.35 }), cell: Object.freeze({ least: 64, most: 160, default: 80 }),
    row: Object.freeze({ depth: [16, 24] }), roji: Object.freeze({ width: 1.6, every: [24, 40] }),
    paddy: Object.freeze({ w: [22, 36], d: [16, 26], bund: 0.6, rise: 0.3, fields: 34 }),
    pieces: Object.freeze({
      shukuba: Object.freeze({ street: 'kampung', ends: 'ruko', rebuilt: Object.freeze({ ruko: 4, kampung: 1, parking: 0.3 }) }),
      houses: Object.freeze({ street: 'rumah', ends: 'rumah' }),
      modern: Object.freeze({ mix: Object.freeze({ ruko: 6, kampung: 3, parking: 0.5, mansion: 0.2 }), ends: 'konbini' }),
      shrine: Object.freeze({ sacred: 'tajug' }),
    }),
    plaster: 0, modern: 0.45,
    pitch: Object.freeze({ main: 30 }),
    // (its gangs cast in concrete, patched; its streets asphalt; wires in bundles; warung carts on its aprons; angkot)
    surfaces: Object.freeze({
      lane: Object.freeze({ cut: 'asphalt', stone: [118, 116, 110], mortar: [92, 90, 86], vary: 18, grit: 0.5, spall: 0.3, pit: 0.25 }),
      street: Object.freeze({ cut: 'asphalt', stone: [86, 86, 84], mortar: [68, 68, 66], vary: 18, grit: 0.5, spall: 0.3, pit: 0.25 }),
    }),
    lines: false, mirrors: false, wireBundle: 9, wireSag: 0.9, stalls: 0.25, angkots: 0.3,
    paint: Object.freeze({
      ...BASE_PAINT,
      kampung: ['#f2e6c8', '#cfe3d0', '#f0c9a8', '#d9e6ef', '#e8d27a', '#f2efe6', '#c9dca0', '#e6b8b8', '#b8d8d0'], genteng: ['#a8502e', '#9a4a2c', '#b4603a', '#8f4a30'], gentengRidge: '#6e3422',
      ruko: ['#ece8dc', '#e8dcc0', '#dfe6ec', '#f0e2c8', '#d8d4cc', '#e8d4c8'], rumah: ['#f2efe6', '#efe4cc', '#e2e8dc', '#f0dccc', '#e6e0f0'], pagar: ['#2a2c2e', '#5a4a32', '#e8e4da'],
      tandon: ['#e2742a', '#2f6aa8', '#d8d6cf'], pot: ['#a8502e', '#2f8a4c', '#e8e4da'], leaf: '#4f8a3c', grille: ['#2a2c2e', '#f2efe6', '#5a4a32'], shutter: '#a9adb0',
      mosque: '#f4f1ea', sirap: '#4e4038', sirapRidge: '#3a2e26', soko: '#5a3e2a', bata: '#a85a3e', bataDark: '#8a4630', clay: '#a8502e', clayRidge: '#6e3422',
      sign: ['#c8372d', '#1f5fa8', '#f2c230', '#2f8a4c', '#f2efe6', '#e2742a'], umbrella: ['#c8372d', '#2f6aa8', '#e2a524', '#2f8a4c'], stool: ['#c8372d', '#2f6aa8'], tarp: ['#2f6aa8', '#c8372d', '#e2a524'],
      angkot: ['#2f6aa8', '#5ab4e0', '#2f8a4c', '#c8372d', '#e2a524', '#e2742a'],
    }),
    trees: Object.freeze({ garden: ['coconut', 'schefflera'], shrine: ['banyan'], sando: ['coconut'], grove: ['vulgaris'] }),
    cars: Object.freeze({ minivan: 4, hatchback: 2, supermini: 1, sedan: 1 }),
    scooters: 0.75,
    wires: true,
  }),
  india: Object.freeze({
    read: 'a north Indian town (the old bazaar of a Jaipur, a Varanasi, an Old Delhi): havelis washed pink, ochre and indigo along its narrow lanes, their shops open on their plinths under stone sunshades, jharokhas out over the lane, galis a shoulder wide between them; concrete shop-houses built up a storey at a time on its main streets behind their rolling shutters and their signboards, black water tanks on every roof, kothis behind their walls, autos, motorbikes and handcarts on every apron, cows in its lanes, wires tangled overhead, a Nagara temple on its court',
    lane: Object.freeze({ width: [3.6, 5.2], gutter: 0.45, drop: 0.3 }), cell: Object.freeze({ least: 64, most: 160, default: 80 }),
    row: Object.freeze({ depth: [16, 24] }), roji: Object.freeze({ width: 1.4, every: [22, 38] }),
    paddy: Object.freeze({ w: [24, 38], d: [16, 26], bund: 0.6, rise: 0.25, fields: 34 }),
    pieces: Object.freeze({
      shukuba: Object.freeze({ street: 'haveli', ends: 'dukaan', rebuilt: Object.freeze({ dukaan: 4, haveli: 1, parking: 0.2 }) }),
      houses: Object.freeze({ street: 'kothi', ends: 'kothi' }),
      modern: Object.freeze({ mix: Object.freeze({ dukaan: 6, haveli: 1, parking: 0.4, mansion: 0.3 }), ends: 'dukaan' }),
      shrine: Object.freeze({ sacred: 'mandir' }),
    }),
    plaster: 0, modern: 0.5,
    pitch: Object.freeze({ main: 24 }),
    // (its lanes of patched concrete and stone, open drains along them; wires in bundles; handcarts on its aprons, a
    // share of its shop-houses unfinished; autos waiting, cows standing in its lanes)
    surfaces: Object.freeze({
      lane: Object.freeze({ cut: 'asphalt', stone: [124, 118, 108], mortar: [96, 90, 82], vary: 22, grit: 0.6, spall: 0.4, pit: 0.35 }),
      street: Object.freeze({ cut: 'asphalt', stone: [84, 84, 82], mortar: [66, 66, 64], vary: 20, grit: 0.55, spall: 0.35, pit: 0.3 }),
    }),
    lines: false, mirrors: false, wireBundle: 10, wireSag: 0.95, stalls: 0.3, unfinished: 0.3, tuktuks: 0.3, beasts: Object.freeze({ key: 'ox', share: 0.16 }),
    paint: Object.freeze({
      ...BASE_PAINT,
      haveli: ['#e2a08c', '#d68a6a', '#e6be6c', '#7f9fca', '#a4bedc', '#efd6a4', '#e6b088'], haveliTrim: '#f2ece0', sandstone: '#c9965e', jharokha: ['#6a4a32', '#2f5a6a', '#7a3a2a'],
      dukaan: ['#a2d07a', '#e889b4', '#62c6be', '#f0c84e', '#f2efe6', '#e6dccc', '#c8a4de', '#f09a5a'], kothi: ['#f2e6cc', '#f0d2ba', '#e8e8dc', '#f2dcc0', '#e2ecdc'], boundary: ['#e8dcc4', '#d8c8a8', '#f0e8dc'],
      tank: '#26282a', grille: ['#2a2c2e', '#3a5a8a', '#5a3a2a', '#2f6a4a'], shutter: '#9aa0a4', gate: ['#2a2c2e', '#3a4a6a', '#5a3a2a'],
      mandir: ['#f2ece0', '#ead2a4', '#d9a46c'], mandirStone: '#c9965e', saffron: '#f08a24', kund: '#b8a888',
      sign: ['#d42f2a', '#1f5fa8', '#f2c230', '#2f8a4c', '#f2efe6', '#e2742a', '#8a2a8a'], umbrella: ['#c8372d', '#2f6aa8', '#e2a524', '#f08a24'], stool: ['#c8372d', '#2f6aa8'], tarp: ['#2f6aa8', '#c8372d', '#e2a524', '#d8d6cf'],
      auto: ['#2f8a4c', '#2a7a44', '#e2c22a', '#26282a'],
    }),
    trees: Object.freeze({ garden: ['acacia', 'coconut'], shrine: ['banyan'], sando: ['acacia'], grove: ['acacia'] }),
    cars: Object.freeze({ hatchback: 4, supermini: 3, sedan: 1, suv: 1 }),
    scooters: 0.8,
    wires: true,
  }),
  morocco: Object.freeze({
    read: 'a Moroccan medina (a Fes, a Marrakech, a Tetouan): riads blank to their lanes behind walls washed ochre, rose and white, each its one carved door in a horseshoe arch under a pent of green tile, derbs a shoulder wide between them; souk shops on its main lanes, their shutters folded back on rugs, lamps and pots under reed shades; blocks of flats of four and five storeys in its newer quarters, satellite dishes crowding every roof, walled houses behind bougainvillea; donkeys in its lanes, petit taxis at its gates, a mosque with its square minaret and its green-tiled roofs; date palms, dry fields and groves round it',
    lane: Object.freeze({ width: [3.4, 4.8], gutter: 0.35, drop: 0.25 }), cell: Object.freeze({ least: 64, most: 160, default: 80 }),
    row: Object.freeze({ depth: [16, 24] }), roji: Object.freeze({ width: 1.4, every: [20, 34] }),
    paddy: Object.freeze({ w: [26, 40], d: [18, 28], bund: 0.6, rise: 0.2, fields: 34 }),
    pieces: Object.freeze({
      shukuba: Object.freeze({ street: 'riad', ends: 'hanout', rebuilt: Object.freeze({ hanout: 3, riad: 1, immeuble: 1, parking: 0.1 }) }),
      houses: Object.freeze({ street: 'dar', ends: 'dar' }),
      modern: Object.freeze({ mix: Object.freeze({ immeuble: 6, hanout: 2, parking: 0.3, mansion: 0.2 }), ends: 'hanout' }),
      shrine: Object.freeze({ sacred: 'jamaa' }),
    }),
    plaster: 0, modern: 0.4,
    pitch: Object.freeze({ main: 26 }),
    // (its lanes of packed earth and worn setts, its streets asphalt; no wires strung overhead; reed shades over its souk;
    // a share of its newer blocks unfinished; donkeys standing in its lanes, petit taxis waiting at their gutters; its
    // fields dry, wheat and stubble, not paddy)
    surfaces: Object.freeze({
      lane: Object.freeze({ cut: 'setts', stone: [176, 150, 118], mortar: [136, 112, 86], rows: 8, cols: 6, vary: 20, grit: 0.5, spall: 0.25, pit: 0.2 }),
      street: Object.freeze({ cut: 'asphalt', stone: [92, 90, 86], mortar: [72, 70, 66], vary: 18, grit: 0.5, spall: 0.3, pit: 0.25 }),
    }),
    lines: false, mirrors: false, stalls: 0.15, unfinished: 0.2, shades: 0.6, taxis: 0.28, beasts: Object.freeze({ key: 'donkey', share: 0.12 }),
    paint: Object.freeze({
      ...BASE_PAINT,
      riad: ['#d9a878', '#e0b48c', '#c98e6a', '#e8c9a4', '#f2ead8', '#d6a08a', '#e6c08c'], riadTrim: '#efe4cc', door: ['#5a3e2a', '#2f5a6a', '#2f6a4a', '#7a3a2a', '#c9a24a'], iron: '#2a2624',
      greenTile: '#2f7a5a', zellij: '#2f6a8a', minaretPanel: '#d8c4a0', jamaa: ['#f2ece0', '#ead8bc'],
      goods: ['#b8372d', '#d8a63c', '#2f5a8a', '#8a2a4a', '#c9783a', '#e8dcc0', '#3a7a5a'],
      immeuble: ['#f2efe6', '#efe2c4', '#e8d4b0', '#f0dcc8', '#e4ddd0'], persienne: ['#c9783a', '#2f6a8a', '#7a8a5a', '#d8d4cc'], shutter: '#9aa0a4',
      dar: ['#f2e6cc', '#efdcc0', '#e8d8c0', '#f2efe6'], gate: ['#2f6a4a', '#2f5a8a', '#2a2624', '#7a3a2a'], bougainvillea: ['#c43a7a', '#d84a8a', '#a82a6a'],
      sign: ['#c8372d', '#1f5fa8', '#f2c230', '#2f8a4c', '#f2efe6'], umbrella: ['#c8372d', '#2f6aa8', '#e2a524'], stool: ['#c8372d', '#2f6aa8'], tarp: ['#d8d6cf', '#c8372d', '#2f6aa8'],
      taxi: ['#c8372d', '#c8372d', '#2f6aa8', '#e2c22a'],
      water: '#a08a64', rice: '#c2ac70', earth: '#9a7a58',
    }),
    trees: Object.freeze({ garden: ['date', 'acacia'], shrine: ['date'], sando: ['washingtonia'], grove: ['date'] }),
    cars: Object.freeze({ supermini: 4, hatchback: 3, sedan: 2, suv: 1 }),
    scooters: 0.35,
    wires: false,
  }),  egypt: Object.freeze({
    read: 'an Egyptian town (the old city of a Cairo, its Darb al-Ahmar, its Gamaliya, and the informal city round it): old houses on its lanes, their ground storeys of ablaq, pale and red stone in courses, mashrabiyas of turned timber out over the lane, souk shops at its ends; blocks of five to nine storeys of bare red brick in a concrete frame across its newer streets, their columns standing on past their roofs, satellite dishes and dovecotes on every roof; tuk-tuks on its aprons, microbuses on its streets, donkey carts in its lanes, a Mamluk mosque with its striped front, its carved dome and its minaret of tiers; date palms and green fields along its canals',
    lane: Object.freeze({ width: [3.2, 4.6], gutter: 0.3, drop: 0.25 }), cell: Object.freeze({ least: 64, most: 160, default: 80 }),
    row: Object.freeze({ depth: [16, 24] }), roji: Object.freeze({ width: 1.4, every: [20, 34] }),
    paddy: Object.freeze({ w: [24, 38], d: [16, 26], bund: 0.6, rise: 0.25, fields: 34 }),
    pieces: Object.freeze({
      shukuba: Object.freeze({ street: 'bayt', ends: 'hanout', rebuilt: Object.freeze({ imara: 4, bayt: 1, hanout: 1, parking: 0.1 }) }),
      houses: Object.freeze({ street: 'imara', ends: 'dar' }),
      modern: Object.freeze({ mix: Object.freeze({ imara: 7, hanout: 1, parking: 0.2, mansion: 0.2 }), ends: 'hanout' }),
      shrine: Object.freeze({ sacred: 'mamluk' }),
    }),
    plaster: 0, modern: 0.5,
    pitch: Object.freeze({ main: 24 }),
    // (its lanes of packed dust, its streets patched asphalt; wires in loose bundles; half its blocks unfinished, their
    // columns waiting for the next storey; tuk-tuks waiting on its aprons, microbuses at its streets' gutters,
    // donkeys standing in its lanes; its fields the Nile's green, not dry)
    surfaces: Object.freeze({
      lane: Object.freeze({ cut: 'asphalt', stone: [150, 134, 110], mortar: [120, 106, 86], vary: 22, grit: 0.65, spall: 0.3, pit: 0.3 }),
      street: Object.freeze({ cut: 'asphalt', stone: [88, 86, 82], mortar: [70, 68, 64], vary: 20, grit: 0.55, spall: 0.35, pit: 0.3 }),
    }),
    lines: false, mirrors: false, wireBundle: 4, wireSag: 0.9, stalls: 0.2, unfinished: 0.5, shades: 0.3, tuktuks: 0.25, microbuses: 0.35, beasts: Object.freeze({ key: 'donkey', share: 0.1 }),
    paint: Object.freeze({
      ...BASE_PAINT,
      bayt: ['#d8c4a0', '#c9a87a', '#e0d0b0', '#bfa888', '#d6b890', '#cdbfa4', '#c8b49a'], stone: '#d8c8a6', ablaq: '#a8503a', mashrabiya: ['#4a3426', '#5a3e2a', '#3a2a20', '#2f4a4a'],
      door: ['#5a3e2a', '#3a2a20', '#4a3426', '#6a4a2a'], iron: '#2a2624', riad: ['#d8c4a0', '#e0d0b0', '#c9a87a', '#e6dcc4'], riadTrim: '#d8c8a6', greenTile: '#8a6a4a',
      goods: ['#b8372d', '#d8a63c', '#2f5a8a', '#c9783a', '#e8dcc0', '#3a7a5a', '#8a2a4a'],
      imara: ['#a8553a', '#b4603e', '#9a4a34', '#b86a48', '#a45a40'], imaraRender: ['#d8c8a8', '#e0d4bc', '#cdb89a', '#e6d6b4'], frame: '#9a948a', persienne: ['#6a7a5a', '#8a6a4a', '#2f5a6a', '#b8b0a0'], shutter: '#9aa0a4',
      dar: ['#e6d6b4', '#efe2c4', '#d8c8a8', '#f2ead8'], gate: ['#2a2624', '#2f5a6a', '#6a4a2a'], bougainvillea: ['#c43a7a', '#d84a8a', '#a82a6a'],
      mamluk: ['#e2d4b6', '#dccaa6'], mamlukStone: '#d6c29c',
      sign: ['#c8372d', '#1f5fa8', '#f2c230', '#2f8a4c', '#f2efe6', '#e2742a'], umbrella: ['#c8372d', '#2f6aa8', '#e2a524'], stool: ['#c8372d', '#2f6aa8'], tarp: ['#d8d6cf', '#c8372d', '#2f6aa8', '#2f8a4c'],
      auto: ['#b8372d', '#c8372d', '#a82a2a', '#26282a', '#2f6aa8'], microbus: ['#f2f2ee', '#eceae4', '#f2f2ee', '#d8d6cf'],
    }),
    trees: Object.freeze({ garden: ['date', 'acacia'], shrine: ['date'], sando: ['washingtonia'], grove: ['date'] }),
    cars: Object.freeze({ sedan: 4, supermini: 3, hatchback: 2, suv: 1 }),
    scooters: 0.4,
    wires: true,
  }),
});

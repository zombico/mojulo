/**
 * THE GEOCITY'S CARDS — what a metro is before anything is drawn, and the reader that holds a recipe to it. A metro is
 * data: a new one is a card, not code. Its major streets come first and carve it: the SPINE (the arterials through the
 * core's seat: a Yonge, a Queen) and the ARTERIALS round it, tight at the core and looser outward; the cells they enclose
 * are its NEIGHBOURHOODS, each in a RING by its distance from the seat (the core's towers, the frame's lower tall, the
 * outskirts at four storeys and lower, a geotown's fabric). Its land falls toward its water and rises in its hills, and
 * its streets keep that grade. Its green is budgeted from the top: a share of the land, a city park reserved whole, a
 * quota for every other neighbourhood by its area and its ring.
 *
 *   METROS          { <id>: the card }; METRO_IDS; DEFAULT_METRO
 *     extent        [W, D] metres, the whole map, water and all (x east, y north)
 *     water         { sides: ['s', …], depth }: a band of water along each side named (a shore, a harbour; all four an
 *                   island), `depth` metres out from the land
 *     core          [u, v]: the core's SEAT, shares of the land west to east and south to north (the spine crosses there)
 *     fall          { drop, toward }: the land falls `drop` metres across it toward a side (the shore); 0 level
 *     shore         (opt-in) metres: within them of a side its water lies along, the land eased down to the water's
 *                   edge (a hill city's waterfront at the water, its hills inland); none, the land as it falls
 *     hills         false | { height, span?, from }: the hills over the fall, metres lowest to highest, read from a
 *                   painted landscape (`span` the metres its painting spans, the map's longer side by default)
 *     arterials     { core: [lo, hi], outer: [lo, hi], reach }: metres between arterials at the seat and at `reach`
 *                   metres from it and past, each step rolled inside the rail at its distance
 *     rings         { core, frame }: metres from the seat to a neighbourhood's middle each ring reaches; past the frame
 *                   the outskirts
 *     heights       the HEIGHT FIELD (heights.js), in storeys:
 *                     <ring>: { rail: [lo, hi], median: [outer, inner] }   what each ring may build, and its median
 *                                   storeys at its outer reach and at its inner (the core's inner the seat), between
 *                                   them by distance, geometrically (the core's towers stand past its median: its tail)
 *                     corridor: { spine, arterial, depth }   the arterials' FRONTAGE: the band `depth` metres deep along
 *                                   each arterial side of a neighbourhood may rise to this many storeys where its ring's
 *                                   rail stops short (a main street's mid-rise past the core)
 *                     nodes: { every, reach }   secondary NODES: every `every`-th spine crossing out past the core's
 *                                   reach is one, the neighbourhoods round it built a ring inward and its median rising
 *                                   toward it within `reach` metres (a Yonge and Eglinton)
 *     green         { share, parks, most, weights: { core, frame, outskirts }, park: { share: { <ring> }, least, aspect } }:
 *                   the least share of the land that is green, the city parks reserved whole (frame neighbourhoods
 *                   first), the most any neighbourhood's quota asks of its ground, how the rest is shared out by ring (by
 *                   area times weight), and each neighbourhood's own PARK: the share of its quota it takes by ring, the
 *                   least park (m²; less is left to its segments: parkettes, plazas, verges, yards), its longest side
 *                   over its shortest
 *     streets       { collector, civic, school }: a neighbourhood wider than `collector` metres gets a collector across it
 *                   that way; one of `civic` blocks or more gets its civic block (the core's square, the outskirts'
 *                   school), a school's block at least `school` m²
 *     segments      { core: { tower, podium }, frame: { midrise, slab, lowrise, apartments, main-street, estate }, outskirts: { houses,
 *                   apartments, lowrise, garden } }:
 *                   the weights a block off its arterials and collectors is given to each segment by (blocks.js)
 *     roads         each arterial's cross-section (roads.js): { lane, parking, bike, lanes, median: { share, w },
 *                   oneway: { pairs, lanes }, streetcar: { spine, share, gauge, row } }: four lanes a major street,
 *                   a spacer on some, one-way pairs of three lanes by the core, streetcar rails on the spines and some
 *     lively        { <ring>: { construction, parking, vacant } }: the share of a ring's blocks (off its civic one) a
 *                   building going up, a surface parking lot, a vacant lot takes in place of its segment (blocks.js)
 *     civic         { worship: { <ring>: share }, cemetery: { <ring>: share }, faiths: { church, mosque, temple },
 *                   block: [least, most] } or false: THE PLACES a city keeps (blocks.js): the share of a ring's
 *                   neighbourhoods that give one calm block to a place of worship (its faith by the weights, its
 *                   building the city library's church, mosque or temple, segments.js `worship`) and to a cemetery (its
 *                   largest block, `cemetery`), on their own dice; a block's area held inside `block` (m²); in the core
 *                   and the frame a place of worship takes a LOT in a built block, a slice `lot` m wide (least, most) at
 *                   its end on a street corner, built to its walk among its neighbours; `variants` ({ <faith>: [the
 *                   library's variants] }) what each faith is built in here (a pagoda, a stupa, the nusantara mosque)
 *     crowd         'quiet' | 'busy' | 'packed': its played pavements' people in sixes (crowd.js): one, two or three sixes
 *                   of different people rolled, up to four, eight or twelve sixes walking; a busy one in the core and the
 *                   frame, a quiet one in the outskirts unless named
 *     lamps         '#rrggbb': its street lamps' light at night (geocity/scene.js NIGHT_CITY), its pools on the ground
 *     alleys        { core, frame, outskirts, w, least } or false: the share of each ring's built blocks cut down the
 *                   middle by a service alley street to street (blocks.js), its width and each half's least depth (m)
 *     industry      { share, segments: { works, warehouse, storage, tanks }, block: [least, most] } or false: the share
 *                   of the outskirts' neighbourhoods built as industry (design.js; its edge's and its shore's first),
 *                   their blocks' segments by weight (segments.js), a substation in each, the length of a block's side
 *     highways      { count, lanes, height, along? } or false: its expressways (highways.js), elevated on piers: by
 *                   default four, a lakeshore expressway along its shore, a crosstown over its far arterial, two cross
 *                   highways over its outermost arterials the other way; `along` names their lines ('shore' its shore)
 *     waterfront    true (the default) or false: its shores reclaimed (waterfront.js): a strip out into the water
 *                   along each, a boulevard on its main one, quays, piers, dining, parks, a beach, a marina and steps
 *                   down to the water along a promenade
 *     grade         the steepest arterial (rise over run): steeper is advice
 *     grades        { collector?, local? }: the steepest of a neighbourhood's streets (by default the gentler of a tenth
 *                   and an eighth or the arterials')
 *     grammar       its city grammar (city/plan/grammars.js: an Earth flavour or a world grammar): its streets' sections,
 *                   its towers, its skins
 *     outskirts     the geotown pattern its outskirts are made of (geotown/pattern.js PATTERNS)
 *     estate        { form?, depth?, run?, tower?, sun?, setback?, storeys?, rim? }: its apartment estates' (segments.js
 *                   `estate`, a frame or outskirts segment): over geocity/estate.js ESTATE; `rim` ({ storeys, depth },
 *                   none by default) a strip of shops along the sides an estate fronts its arterials on
 *     village       { plot?, gap?, lane?, every?, edge?, storeys?, old?, square?, hall? }: its urban villages'
 *                   (segments.js `village`, a frame or outskirts segment): over geocity/village.js VILLAGE
 *     frontage      (opt-in) { frame?, outskirts? }: weights over the ring's segments that its blocks on an arterial
 *                   (and in the outskirts on a collector) are given by, in place of the frame's midrise and main street
 *                   and the outskirts' edge and main street
 *     supertall     (opt-in) { from, tiers, step, spire }: a tower of `from` storeys or more tapers in `tiers` tiers, each
 *                   `step` of its side in from the one under it, and wears a spire `spire` of its height
 *     skybridge     (opt-in) { share, gap, levels, storeys, width }: the share of its two-tower blocks whose towers stand
 *                   side by side, `gap` metres apart, bridged at `levels` heights `storeys` deep and `width` metres wide
 *     landmarks     (opt-in) ['<id>', …]: the landmark library's (city/plan/landmarks.js LANDMARK_IDS) it stands, each on a
 *                   core square, the one nearest the seat that seats it largest, at its real size where the square holds
 *                   it, scaled down where not (the readout's `landmarks` says by how much)
 *     machi         false (the default) or { region, share: { core?, frame?, outskirts? } 0–1, pieces?: { <ring>: { M, T,
 *                   H } } }: a share of each ring's neighbourhoods laid by the machi in the region's vocabulary
 *                   (geotown/machi/plan.js REGIONS), urban (no paddies), fitted to each, on their own dice
 *                   (geocity/towns.js machiTowns)
 *
 *   the recipe beside its metro's settings: how it is TOLD, and at what scale
 *     evoke         'metro' (the default: every block to scale), 'skyline' (the whole metro, its tall buildings and its
 *                   water only), 'neighbourhood' (one at a building's detail, `at` its id), 'corridor' (an arterial's
 *                   frontage at detail, `along` its id), 'segment' (one block at detail, `at` its id): EVOKES
 *     round         1 (unsaid) or 2: how many rings of neighbourhoods round a neighbourhood evocation are played, built
 *                   at a block's scale (the eight round it, or the twenty-four): a larger city to drive
 *     at, along     what an evocation centres on (by default the core's neighbourhood or tower block nearest the seat,
 *                   the spine that runs from the shore inland)
 *     play          'real' (lengths to scale: a metro you could drive for an hour) or 'game' (what a walker covers
 *                   compressed: the map, the arterials' spacing, the rings, the blocks, the streets; never a storey, a
 *                   lane or a door): PLAY. An evocation is 'game' unless it says, the metro 'real'
 *
 *   and how its streets climb
 *     profile       true | { walkable?, curve? }: its streets laid as a hill town lays them (geotown/profile.js): the
 *                   arterials' crossings level, each block between them graded on one ramp, the land's edges kept;
 *                   then inside each neighbourhood its collectors and locals the same, its edges kept on its arterials';
 *                   a geotown composed in profiled too unless its recipe says; a stretch past `walkable` said (`walkable`)
 *     slope         { streets: { 'ns-2': 0.06, … } }: arterials that CLIMB at their grade (rise over run, less than 0
 *                   falls) toward their north or east end, on profiles (one axis; its profile on whether asked or not)
 *
 *   and what it composes
 *     geotowns      { '<neighbourhood id>' | '<block id>': true | { …a geotown's recipe } }: the geotown composed in, at
 *                   any grain and anywhere (the edge or the core), on the metro's land (geocity/towns.js): a
 *                   NEIGHBOURHOOD ('D3') fitted by its ring (true: the outskirts' pattern to scale, as many blocks as it
 *                   holds, a segment where none fits; its streetscape leafy in the outskirts, snug in the frame, urban
 *                   in the core) or the town its recipe asks (`{ neighbourhood: 'annex' }`, a layout, an evocation); a
 *                   BLOCK ('D3.2.1') laid by one of the geotown's block segments (true: the block's own if it is one,
 *                   else its ring's; or `{ segment: 'main-street' }`), cropped to its block and centred in the metro's
 *
 *     dock          true: a working port on the main shore before the evocation (waterfront.js `port`: its yard, its
 *                   containers, its warehouse and its trucks' bays), a ramp up from it to the shore's highway, and ramps
 *                   from every land highway down to its streets at each arterial it crosses (highways.js rampsOf): the
 *                   highways driven, gameworld/jobsified.js's dock
 *     start         'far': its played start at one end of the widest stretch between two of its shops (gameworld/levels.js
 *                   geocityEnds), a contact met `far` across it; unsaid, the corner of the block it is evoked on
 *     junctions     'road': at every crossing of two arterials the road wins: an east-west street's walks, its median,
 *                   its streetcar row and its bike lane cut at the crossing street's kerbs, the carriageway between laid
 *                   as road, its traffic level through it (scene.js, flow.js). Unsaid, its walks run over its crossings
 *     ramps         'diamond': its land highways' ramps laid as an interchange (highways.js diamondsOf): at each arterial
 *                   a highway crosses, an off ramp landing before it and an on ramp leaving after it each side, each foot
 *                   on a slip road paved to the crossing street's kerb; one that will not fit (too long, across another
 *                   street or deck, over another ramp, low over a side street) left out and said. Unsaid, a `dock`'s
 *                   ramps as they were (one each side, its foot on the walk)
 *     suburbs       'geotown': its played outskirts blocks' houses in its outskirts pattern's own words (suburbs.js): each a
 *                   house type of the pattern's (its language, dress, storeys, porch and bay), no two neighbours alike, one
 *                   house to a lot; each type at each width and facing spoken once and stood as a repeat. Unsaid, the
 *                   metro's own gabled pairs
 *     grass         false: its soft ground (parks, medians, lawns) grows no grass, the land's material alone under it
 *                   (worlds/world-scene.js: the land read asked for none; scene/channels/form-grass.js); a mowing job's
 *                   long grass is its own and stays (scene/channels/job-stops.js). Unsaid, it grows it
 *     dump          true: one of its car parks near the eye, the farthest from its works yard, built as a dump (a tipping
 *                   hall open to its street): where a driving job's garbage truck unloads, gameworld/jobsified.js
 *     shops         true | { cards?: [a seeded store card's id…], near?: metres }: its rows of shops walked into, each
 *                   bay a store from a card behind its own door, its inside drawn near the camera only
 *                   (retail/store-slot.js); a geotown composed into it takes it too
 *     under         true | { at?: '<block id>' }: an evocation's (its blocks at a building's detail) core podiums walked
 *                   into from their streets, each a lobby at its plaza and a concourse under it down a stair
 *                   (geocity/podium.js), and the passages under the streets between their concourses (geocity/tunnels.js);
 *                   `at` one tower or podium block's alone, no passage
 *
 *     subway        true | { along?, stations?, plan?, line?, depth?, gap?, tunnels?, elevation? }: an evocation's subway line
 *                   under one of its arterials (the spine by default), its stations in a row under the street, joined by
 *                   running tunnels, each station's way out a stair up to the sidewalk (geocity/subway.js,
 *                   network/subway.js); `elevation` 'deep' | 'elevated', or one a station: an elevated station over the
 *                   street on its piers, the line an el between two, diving to the subway where it meets a deep one
 *   readGeocity(spec) → { metro: { id, …card }, grammar, pattern, hills, evoke, at, along, play, geotowns, under?, subway? }
 *
 * Metres throughout. Anything off the card is refused by name; nothing here rolls a die.
 */
import { readShopWalk } from './shop-walk.js';
import { readStreetDetail } from '../city/street-detail.js';
import { readStreetSigns } from '../city/street-signs.js';
import { WALKIN_USES } from './walkins.js';
import { readExhibits } from '../era/exhibits.js';
import { readEnter } from '../retail/store-enter.js';
import { resolveGrammar } from '../city/plan/grammars.js';
import { grammarAtPlay } from '../city/plan/grammar.js';
import { PATTERNS, PATTERN_IDS } from '../geotown/pattern.js';
import { CROWD_WORDS, PEOPLE_WORDS } from './crowd.js';
import { REGIONS as MACHI_REGIONS } from '../geotown/machi/plan.js';
import { ESTATE, ESTATE_FORMS } from './estate.js';
import { VILLAGE } from './village.js';
import { SACRED, LANDMARK_IDS } from '../city/plan/landmarks.js';

export const SIDES = Object.freeze(['n', 'e', 's', 'w']);
export const RINGS = Object.freeze({
  core: 'the downtown: towers over their podiums, the height field\'s top',
  frame: 'round the core: the lower tall, mid-rise of six to fifteen storeys, slabs and their plazas',
  outskirts: 'four storeys and lower: low-rises, walk-ups, main streets and houses, a geotown\'s fabric',
});
export const RING_IDS = Object.freeze(Object.keys(RINGS));
// (the hills a metro stands on when its card names none: a long swell, the geotown's painting)
const SWELL = Object.freeze({ heartbeat: 'gentle-pulse', splatch: 'verdure-trio', seed: 'g2' });

/** The Asian metros' cards (METROS below): one shared grain, each locale's settings over it. */
function asianMetros() {
  const base = {
    extent: [4400, 3600],
    fall: { drop: 25, toward: 's' },
    hills: { height: 20, from: SWELL },
    arterials: { core: [220, 300], outer: [420, 540], reach: 1900 },
    rings: { core: 620, frame: 1500 },
    heights: {
      core: { rail: [8, 70], median: [14, 34] },
      frame: { rail: [4, 16], median: [6, 10] },
      outskirts: { rail: [2, 6], median: [3, 4] },
      corridor: { spine: 8, arterial: 6, depth: 30 },
      nodes: { every: 2, reach: 280 },
    },
    green: { share: 0.08, parks: 1, most: 0.25, weights: { core: 0.4, frame: 1, outskirts: 1.2 }, park: { share: { core: 0.35, frame: 0.45, outskirts: 0.5 }, least: 3000, aspect: 2 } },
    streets: { collector: 520, civic: 6, school: 7000 },
    roads: { lane: 3.1, parking: 2.0, bike: 1.2, lanes: 4, median: { share: 0.35, w: 3 }, oneway: { pairs: 1, lanes: 3 }, streetcar: { spine: false, share: 0, gauge: 1.435, row: 7 } },
    segments: { core: { tower: 3, podium: 2 }, frame: { midrise: 2, slab: 1, estate: 2, 'main-street': 1, lowrise: 1 }, outskirts: { estate: 2, lowrise: 1, apartments: 1 } },
    lively: { core: { construction: 0.08, parking: 0.03, vacant: 0.01 }, frame: { construction: 0.07, parking: 0.03, vacant: 0.02 }, outskirts: { construction: 0.04, parking: 0.02, vacant: 0.03 } },
    civic: { worship: { core: 0.5, frame: 0.5, outskirts: 0.45 }, cemetery: { core: 0, frame: 0, outskirts: 0.05 } },
    industry: { share: 0.15, segments: { works: 3, warehouse: 3, storage: 2, tanks: 1 }, block: [110, 170] },
    grade: 0.08,
    outskirts: 'old-town',
  };
  // (its faiths named all three: a card's weights replace the default's, never merge with them)
  const card = (over) => Object.freeze({ ...base, ...over, heights: { ...base.heights, ...(over.heights ?? {}) } });
  return {
    // (a Tokyo: its core by its bay, mid-rise mansions and danchi in its frame, a sea of lanes past it; temples' pagodas)
    japan: card({
      read: 'a Japanese metro (a Tokyo): its core of towers by its bay, a frame of mid-rise mansions and the old danchi estates, a sea of narrow lanes of houses, shops and little apartment blocks past it, a temple in every few',
      water: { sides: ['s'], depth: 360 }, core: [0.55, 0.14],
      heights: { core: { rail: [8, 60], median: [12, 28] }, frame: { rail: [4, 14], median: [5, 9] }, outskirts: { rail: [2, 5], median: [2.5, 3] } },
      segments: { core: { tower: 3, podium: 2 }, frame: { midrise: 3, slab: 1, estate: 1, 'main-street': 1, lowrise: 1 }, outskirts: { estate: 1, lowrise: 2, apartments: 1 } },
      estate: { form: { slab: 3, tower: 1 }, storeys: [5, 14], sun: 0.9 },
      machi: { region: 'japan', share: { frame: 0.35, outskirts: 0.75 } },
      civic: { worship: { core: 0.5, frame: 0.6, outskirts: 0.5 }, cemetery: { core: 0, frame: 0.05, outskirts: 0.1 }, faiths: { church: 0, mosque: 0, temple: 1 }, variants: { temple: ['pagoda'] } },
      // (Tokyo's own skin, its perimeter blocks in pale tile, not brick)
      grammar: { from: 'tokyo', skin: { brick: [['#cfc8b8', '#ebe7dd'], ['#bdb7a9', '#e0dcd2'], ['#d9d3c6', '#f1eee7'], ['#aea99e', '#d6d2c8'], ['#c7bfad', '#e5e0d3']] } },
    }),
    // (a Taipei: a basin among hills, its frame of tiled walk-ups over arcades, its lanes' townhouses; temples, a church)
    taiwan: card({
      read: 'a Taiwanese metro (a Taipei): its core in a basin among green hills, a frame of tiled walk-ups over their arcades and a few tower estates, lanes of four-storey townhouses past it, temples on their corners',
      water: { sides: ['n'], depth: 320 }, core: [0.5, 0.78], fall: { drop: 20, toward: 'n' }, hills: { height: 50, from: SWELL },
      heights: { core: { rail: [8, 55], median: [12, 26] }, frame: { rail: [4, 14], median: [5, 8] }, outskirts: { rail: [3, 6], median: [4, 4.5] } },
      segments: { core: { tower: 3, podium: 2 }, frame: { midrise: 2, lowrise: 3, 'main-street': 2, estate: 1 }, outskirts: { lowrise: 2, estate: 1, apartments: 1 } },
      estate: { form: { tower: 3, slab: 1 }, storeys: [12, 24], sun: 0.7 },
      machi: { region: 'taiwan', share: { frame: 0.45, outskirts: 0.7 } },
      civic: { faiths: { church: 0.15, mosque: 0, temple: 0.85 }, variants: { temple: ['pagoda'], church: ['chapel'] } },
      grammar: 'taipei',
    }),
    // (a Seoul: hills round it, its frame and outskirts the danji, rows of numbered slabs; temples and churches)
    korea: card({
      read: 'a Korean metro (a Seoul): its core among granite hills, its frame and outskirts the apartment danji (rows of numbered fifteen- to twenty-five-storey slabs facing south), villa lanes between them, its temples and its many churches',
      water: { sides: ['w'], depth: 340 }, core: [0.45, 0.5], fall: { drop: 30, toward: 'w' }, hills: { height: 60, from: SWELL },
      heights: { core: { rail: [8, 60], median: [14, 30] }, frame: { rail: [4, 20], median: [6, 12] }, outskirts: { rail: [3, 6], median: [3.5, 4.5] } },
      segments: { core: { tower: 3, podium: 2 }, frame: { estate: 4, midrise: 1, 'main-street': 1 }, outskirts: { estate: 4, lowrise: 1 } },
      estate: { form: { slab: 3, tower: 1 }, storeys: [15, 25], sun: 0.9, run: [50, 90] },
      machi: { region: 'korea', share: { frame: 0.25, outskirts: 0.4 } },
      civic: { faiths: { church: 0.55, mosque: 0, temple: 0.45 }, variants: { temple: ['pagoda'], church: ['chapel', 'basilica'] } },
      grammar: 'seoul',
    }),
    // (a Shanghai: a delta by its river's mouth, a glass core, the xiaoqu's point towers in their compounds all round)
    china: card({
      read: 'a Chinese metro (a Shanghai): its glass core by its river\'s mouth, its frame and outskirts the xiaoqu (gated compounds of eighteen- to thirty-storey towers in rows facing south), old lanes between them, pagodas over its temples',
      extent: [5000, 4000], water: { sides: ['e'], depth: 400 }, core: [0.84, 0.5], fall: { drop: 12, toward: 'e' }, hills: { height: 8, from: SWELL },
      heights: { core: { rail: [12, 100], median: [20, 45] }, frame: { rail: [5, 24], median: [8, 14] }, outskirts: { rail: [3, 6], median: [3.5, 5] } },
      segments: { core: { tower: 4, podium: 1 }, frame: { estate: 5, midrise: 1, 'main-street': 1 }, outskirts: { estate: 4, lowrise: 1 } },
      estate: { form: { tower: 3, slab: 1 }, storeys: [18, 33], sun: 1.0 },
      machi: { region: 'china', share: { frame: 0.2, outskirts: 0.35 } },
      civic: { worship: { core: 0.4, frame: 0.35, outskirts: 0.35 }, faiths: { church: 0, mosque: 0, temple: 1 }, variants: { temple: ['pagoda'] } },
      grammar: 'shanghai',
    }),
    // (a Bangkok: flat delta land by its gulf, condominium towers over its sois of shophouses; its wats' stupas)
    thailand: card({
      read: 'a Thai metro (a Bangkok): flat delta land by its gulf, its core and its condominium towers over a frame of shophouse rows, its sois (lanes of shophouses and houses) everywhere past it, a wat and its stupa in every few',
      water: { sides: ['s'], depth: 360 }, core: [0.5, 0.25], fall: { drop: 8, toward: 's' }, hills: { height: 6, from: SWELL },
      heights: { core: { rail: [8, 70], median: [12, 30] }, frame: { rail: [3, 12], median: [4, 7] }, outskirts: { rail: [2, 4], median: [2.5, 3] } },
      segments: { core: { tower: 3, podium: 2 }, frame: { 'main-street': 2, lowrise: 2, estate: 1, midrise: 1 }, outskirts: { lowrise: 2, estate: 1, apartments: 1 } },
      estate: { form: { tower: 3, slab: 1 }, storeys: [20, 35], sun: 0.7 },
      lively: { core: { construction: 0.08, parking: 0.04, vacant: 0.03 }, frame: { construction: 0.06, parking: 0.04, vacant: 0.05 }, outskirts: { construction: 0.04, parking: 0.02, vacant: 0.06 } },
      machi: { region: 'thailand', share: { frame: 0.4, outskirts: 0.7 } },
      civic: { worship: { core: 0.5, frame: 0.6, outskirts: 0.55 }, faiths: { church: 0, mosque: 0, temple: 1 }, variants: { temple: ['stupa'] } },
      grammar: 'bangkok',
    }),
    // (a Hanoi: low and dense, its tube houses in every lane, a few tower estates rising past them; its pagodas)
    vietnam: card({
      read: 'a Vietnamese metro (a Hanoi): low and dense on its river\'s plain, tube houses four and five storeys high crowding every lane, a modest core and new tower estates rising past them, pagodas and a church among them',
      water: { sides: ['e'], depth: 320 }, core: [0.78, 0.5], fall: { drop: 8, toward: 'e' }, hills: { height: 6, from: SWELL },
      heights: { core: { rail: [6, 40], median: [8, 18] }, frame: { rail: [4, 10], median: [4.5, 6] }, outskirts: { rail: [3, 5], median: [3.5, 4.5] } },
      segments: { core: { tower: 2, podium: 3 }, frame: { lowrise: 3, 'main-street': 2, estate: 1, midrise: 1 }, outskirts: { lowrise: 2, estate: 1 } },
      estate: { form: { tower: 2, slab: 1 }, storeys: [15, 30], sun: 0.7 },
      lively: { core: { construction: 0.08, parking: 0.03, vacant: 0.03 }, frame: { construction: 0.07, parking: 0.03, vacant: 0.05 }, outskirts: { construction: 0.05, parking: 0.02, vacant: 0.06 } },
      machi: { region: 'vietnam', share: { frame: 0.55, outskirts: 0.8 } },
      civic: { faiths: { church: 0.2, mosque: 0, temple: 0.8 }, variants: { temple: ['pagoda'], church: ['basilica'] } },
      grammar: 'hanoi',
    }),
    // (a Kuala Lumpur: green hills, a glass core, condominium towers and flats over its shoplots and terraces; mosques)
    malaysia: card({
      read: 'a Malaysian metro (a Kuala Lumpur): its glass core in a valley of green hills, condominium towers and blocks of flats over rows of shoplots and terraced houses, its mosques, temples and churches',
      water: { sides: ['w'], depth: 320 }, core: [0.4, 0.5], fall: { drop: 30, toward: 'w' }, hills: { height: 45, from: SWELL },
      heights: { core: { rail: [8, 80], median: [14, 34] }, frame: { rail: [3, 14], median: [4, 8] }, outskirts: { rail: [2, 4], median: [2, 3] } },
      segments: { core: { tower: 3, podium: 2 }, frame: { 'main-street': 2, estate: 2, midrise: 1, lowrise: 1 }, outskirts: { estate: 2, lowrise: 1, apartments: 1 } },
      estate: { form: { tower: 3, slab: 1 }, storeys: [15, 35], sun: 0.8 },
      green: { share: 0.12, parks: 1, most: 0.3, weights: { core: 0.4, frame: 1, outskirts: 1.3 }, park: { share: { core: 0.35, frame: 0.5, outskirts: 0.55 }, least: 3000, aspect: 2 } },
      machi: { region: 'malaysia', share: { frame: 0.35, outskirts: 0.55 } },
      civic: { faiths: { church: 0.15, mosque: 0.6, temple: 0.25 }, variants: { mosque: ['nusantara'], temple: ['pagoda'] } },
      landmarks: ['petronas-towers'],
      grammar: 'kuala-lumpur',
    }),
    // (a Manila: its core on its bay, condominium towers over barangays of lanes; its churches)
    philippines: card({
      read: 'a Philippine metro (a Manila): its core of condominium and office towers on its bay, a frame of shophouse rows and towers, barangays of narrow lanes past it (painted concrete houses, sari-sari stores), a church in every barangay',
      water: { sides: ['w'], depth: 360 }, core: [0.14, 0.5], fall: { drop: 15, toward: 'w' }, hills: { height: 15, from: SWELL },
      heights: { core: { rail: [8, 70], median: [14, 32] }, frame: { rail: [3, 12], median: [4, 7] }, outskirts: { rail: [2, 4], median: [2, 3] } },
      segments: { core: { tower: 3, podium: 2 }, frame: { 'main-street': 2, lowrise: 2, estate: 1, midrise: 1 }, outskirts: { lowrise: 2, estate: 1, apartments: 1 } },
      estate: { form: { tower: 3, slab: 1 }, storeys: [18, 40], sun: 0.7 },
      lively: { core: { construction: 0.09, parking: 0.04, vacant: 0.02 }, frame: { construction: 0.06, parking: 0.03, vacant: 0.05 }, outskirts: { construction: 0.04, parking: 0.02, vacant: 0.06 } },
      machi: { region: 'philippines', share: { frame: 0.45, outskirts: 0.75 } },
      civic: { worship: { core: 0.6, frame: 0.6, outskirts: 0.6 }, faiths: { church: 0.85, mosque: 0.05, temple: 0.1 }, variants: { church: ['basilica'], temple: ['pagoda'], mosque: ['nusantara'] } },
      landmarks: ['rizal-monument'],
      grammar: 'manila',
    }),
    // (a Jakarta: flat ground on the Java Sea, its towers along its golden triangle (a Sudirman, a Thamrin) south of the old
    // quarter at its bay; kampung kota pressed between the towers and filling the miles past them, one- to three-storey
    // houses along gangs a shoulder wide round their prayer house; ruko along its streets; apartment towers in compounds)
    indonesia: card({
      read: 'an Indonesian metro (a Jakarta): its towers of offices and apartments along its golden triangle on flat ground by the Java Sea, kampung of one- to three-storey houses pressed between them and filling the miles past them along gangs a shoulder wide, ruko along its streets, apartment towers in their compounds, a mosque in every kampung',
      water: { sides: ['n'], depth: 380 }, core: [0.5, 0.45], fall: { drop: 8, toward: 'n' }, hills: { height: 8, from: SWELL },
      heights: { core: { rail: [8, 75], median: [16, 38] }, frame: { rail: [2, 45], median: [3, 6] }, outskirts: { rail: [1, 4], median: [2, 3] } },
      segments: { core: { tower: 4, podium: 2 }, frame: { village: 3, 'main-street': 2, estate: 1, lowrise: 1 }, outskirts: { village: 4, lowrise: 1, estate: 1 } },
      frontage: { frame: { 'main-street': 1, village: 1, estate: 1 }, outskirts: { 'main-street': 1, village: 2 } },
      estate: { form: { tower: 4, slab: 1 }, storeys: [24, 40], sun: 0.5 },
      village: { plot: [6, 9], gap: [0.9, 1.6], lane: [2.2, 3.5], every: 4, storeys: [1, 3], old: 0, square: 0.05, hall: [9, 13] },
      lively: { core: { construction: 0.08, parking: 0.04, vacant: 0.02 }, frame: { construction: 0.05, parking: 0.03, vacant: 0.03 }, outskirts: { construction: 0.03, parking: 0.02, vacant: 0.05 } },
      machi: { region: 'indonesia', share: { frame: 0.3, outskirts: 0.5 } },
      civic: { worship: { core: 0.6, frame: 0.7, outskirts: 0.7 }, faiths: { mosque: 0.85, church: 0.1, temple: 0.05 }, variants: { mosque: ['nusantara'], church: ['basilica'], temple: ['pagoda'] } },
      landmarks: ['monas'],
      grammar: 'jakarta',
    }),
    // (a Mumbai: its peninsula between the Arabian Sea and its harbour, its towers at its southern end (a Nariman Point, a
    // Cuffe Parade) by the old Fort's stone; chawls of four or five storeys round their galleries in its frame, the
    // informal settlement pressed among them (a Dharavi: one- to four-storey houses on plots a room wide, lanes a
    // shoulder wide, workshops and a temple at every turn); rehousing and luxury towers in compounds; its temples, its
    // mosques, its churches)
    india: card({
      read: 'an Indian metro (a Mumbai): its towers at the end of its peninsula between the sea and its harbour, chawls of four and five storeys round their galleries in its frame, the informal settlement pressed among them, one- to four-storey houses on plots a room wide along lanes a shoulder wide, towers in compounds past them, its temples, mosques and churches',
      water: { sides: ['w', 's'], depth: 380 }, core: [0.32, 0.22], fall: { drop: 10, toward: 'w' }, hills: { height: 18, from: SWELL },
      heights: { core: { rail: [8, 80], median: [16, 36] }, frame: { rail: [2, 45], median: [4, 6] }, outskirts: { rail: [1, 30], median: [2, 4] } },
      segments: { core: { tower: 4, podium: 2 }, frame: { midrise: 2, slab: 1, village: 2, 'main-street': 2, estate: 1 }, outskirts: { village: 3, estate: 2, lowrise: 1 } },
      frontage: { frame: { 'main-street': 2, midrise: 1, village: 1 }, outskirts: { 'main-street': 1, village: 2 } },
      estate: { form: { tower: 4, slab: 1 }, storeys: [20, 45], sun: 0.5 },
      village: { plot: [5, 7], gap: [0.6, 1.2], lane: [2, 3], every: 4, storeys: [1, 4], old: 0, square: 0.04, hall: [9, 12] },
      lively: { core: { construction: 0.1, parking: 0.03, vacant: 0.01 }, frame: { construction: 0.07, parking: 0.02, vacant: 0.02 }, outskirts: { construction: 0.05, parking: 0.02, vacant: 0.04 } },
      machi: { region: 'india', share: { frame: 0.3, outskirts: 0.5 } },
      civic: { worship: { core: 0.55, frame: 0.65, outskirts: 0.65 }, faiths: { temple: 0.65, mosque: 0.25, church: 0.1 }, variants: { temple: ['nagara'], mosque: ['persian'], church: ['basilica'] } },
      landmarks: ['gateway-of-india'],
      grammar: 'mumbai',
    }),
    // (a Casablanca: the Atlantic its north, its port and the white city of its Art Deco and its Mauresque round it, the
    // little old medina by the port, the newer quarters of five-storey blocks past them, the douars at its edge; its
    // mosques Maghrebi, the Hassan II over the ocean)
    morocco: card({
      read: 'a Moroccan metro (a Casablanca): the Atlantic its north, its port and its centre of white Art Deco and Mauresque blocks round it with iron balconies and green-tiled trims, a few glass towers, the old medina\'s riads and souks along derbs a shoulder wide, blocks of five storeys in its newer quarters crowded with satellite dishes, walled villas past them, its mosques with their square minarets',
      water: { sides: ['n'], depth: 420 }, core: [0.45, 0.76], fall: { drop: 12, toward: 'n' }, hills: { height: 14, from: SWELL },
      heights: { core: { rail: [6, 50], median: [7, 12] }, frame: { rail: [3, 18], median: [4, 6] }, outskirts: { rail: [1, 12], median: [2, 4] } },
      segments: { core: { podium: 3, tower: 1 }, frame: { midrise: 3, 'main-street': 2, village: 1, estate: 1 }, outskirts: { estate: 2, lowrise: 2, village: 2 } },
      frontage: { frame: { 'main-street': 2, midrise: 1 }, outskirts: { 'main-street': 1, village: 1 } },
      estate: { form: { slab: 3, tower: 1 }, storeys: [5, 14], sun: 0.5 },
      village: { plot: [6, 10], gap: [0.5, 0.8], lane: [2, 3.5], every: 4, storeys: [2, 3], old: 0, square: 0.03, hall: [12, 16] },
      lively: { core: { construction: 0.06, parking: 0.03, vacant: 0.01 }, frame: { construction: 0.06, parking: 0.03, vacant: 0.02 }, outskirts: { construction: 0.06, parking: 0.02, vacant: 0.05 } },
      machi: { region: 'morocco', share: { frame: 0.3, outskirts: 0.4 } },
      civic: { worship: { core: 0.4, frame: 0.5, outskirts: 0.5 }, faiths: { mosque: 0.92, church: 0.08, temple: 0 }, variants: { mosque: ['maghrebi'], church: ['basilica'] } },
      landmarks: ['hassan-ii-mosque'],
      grammar: 'casablanca',
    }),
    // (a Cairo: the Nile its west, its towers along the corniche, the khedival downtown of Paris-built blocks behind them,
    // the old city's houses, souks and Mamluk mosques in its frame, the informal city of red brick blocks across its
    // outskirts; the Cairo Tower over the river. The pyramids at Giza are off its edge, and a card's landmarks stand in its
    // core, so it names none of them)
    egypt: card({
      read: 'an Egyptian metro (a Cairo): the Nile its west, towers along its corniche and the khedival downtown of stone blocks with their balconies behind them; the old city\'s houses with their mashrabiyas, its souks and its Mamluk mosques, a thousand minarets; the informal city of five- to nine-storey blocks of bare red brick across its outskirts, satellite dishes on every roof; the Cairo Tower over the river',
      water: { sides: ['w'], depth: 360 }, core: [0.3, 0.5], fall: { drop: 8, toward: 'w' }, hills: { height: 10, from: SWELL },
      heights: { core: { rail: [6, 45], median: [8, 12] }, frame: { rail: [3, 16], median: [5, 7] }, outskirts: { rail: [2, 12], median: [5, 7] } },
      segments: { core: { podium: 3, tower: 1 }, frame: { midrise: 3, 'main-street': 2, village: 1 }, outskirts: { apartments: 2, village: 2, estate: 1 } },
      frontage: { frame: { 'main-street': 2, midrise: 1 }, outskirts: { 'main-street': 1, village: 1 } },
      estate: { form: { slab: 3, tower: 1 }, storeys: [8, 14], sun: 0.4 },
      village: { plot: [6, 10], gap: [0.5, 0.7], lane: [2, 3.5], every: 4, storeys: [3, 5], old: 0, square: 0.03, hall: [14, 18] },
      lively: { core: { construction: 0.06, parking: 0.03, vacant: 0.01 }, frame: { construction: 0.06, parking: 0.03, vacant: 0.02 }, outskirts: { construction: 0.06, parking: 0.02, vacant: 0.04 } },
      machi: { region: 'egypt', share: { frame: 0.3, outskirts: 0.5 } },
      civic: { worship: { core: 0.4, frame: 0.5, outskirts: 0.5 }, faiths: { mosque: 0.9, church: 0.1, temple: 0 }, variants: { mosque: ['mamluk', 'mamluk', 'ottoman'], church: ['basilica'] } },
      landmarks: ['cairo-tower'],
      grammar: 'cairo',
    }),
    // (a Shenzhen: a tier-one Chinese city, forty years from fishing villages to supertalls. Its CBD by its bay, its towers
    // tapering to spires, twin towers bridged at height (a Tencent's); xiaoqu of thirty- to fifty-storey point towers over
    // a rim of shops; the villages it swallowed kept as urban villages of handshake houses round their ancestral halls;
    // wide boulevards planted down their middles (a Shennan); its hills kept green)
    shenzhen: card({
      read: 'a tier-one Chinese metro (a Shenzhen): its supertall core by its bay, towers tapering to spires and twins bridged at height; its frame and outskirts the xiaoqu, thirty- to fifty-storey point towers in rows over a rim of shops, and the urban villages they swallowed, six- to ten-storey houses a hand\'s reach apart round their ancestral halls; boulevards planted down their middles; green hills kept as parks',
      extent: [5600, 4200], water: { sides: ['s'], depth: 420 }, core: [0.5, 0.24], fall: { drop: 30, toward: 's' }, hills: { height: 45, from: SWELL },
      arterials: { core: [240, 320], outer: [420, 560], reach: 2200 },
      rings: { core: 800, frame: 1900 },
      heights: { core: { rail: [20, 115], median: [24, 46] }, frame: { rail: [8, 55], median: [20, 34] }, outskirts: { rail: [3, 12], median: [5, 8] } },
      green: { share: 0.14, parks: 2, most: 0.3, weights: { core: 0.6, frame: 1, outskirts: 1.2 }, park: { share: { core: 0.4, frame: 0.5, outskirts: 0.5 }, least: 3000, aspect: 2 } },
      roads: { lane: 3.25, parking: 2.0, bike: 1.5, lanes: 6, median: { share: 0.8, w: 8 }, oneway: { pairs: 0, lanes: 3 }, streetcar: { spine: false, share: 0, gauge: 1.435, row: 7 } },
      segments: { core: { tower: 5, podium: 1 }, frame: { estate: 4, village: 2 }, outskirts: { estate: 3, village: 3, lowrise: 1 } },
      frontage: { frame: { estate: 3, village: 1 }, outskirts: { estate: 2, village: 1 } },
      estate: { form: { tower: 5, slab: 1 }, storeys: [30, 50], tower: [22, 28], sun: 0.55, rim: { storeys: [2, 3], depth: 14 } },
      village: { storeys: [6, 10], old: 0.1 },
      supertall: { from: 60, tiers: 4, step: 0.09, spire: 0.08 },
      skybridge: { share: 0.6, gap: [18, 30], levels: [1, 3], storeys: [2, 4], width: 14 },
      civic: { worship: { core: 0.1, frame: 0.2, outskirts: 0.25 }, cemetery: { core: 0, frame: 0, outskirts: 0 }, faiths: { church: 0, mosque: 0, temple: 1 }, variants: { temple: ['pagoda'] } },
      grammar: 'shenzhen',
    }),
  };
}

export const METROS = Object.freeze({
  lakeshore: Object.freeze({
    read: 'a lakeshore metro (a Toronto): its core by the lake, the land falling to the shore down its spine, a grid of arterials loosening northward into streetcar suburbs',
    extent: [4400, 3400],
    water: { sides: ['s'], depth: 380 },
    core: [0.5, 0.12],
    fall: { drop: 45, toward: 's' },
    hills: { height: 14, from: SWELL },
    arterials: { core: [260, 360], outer: [780, 980], reach: 2000 },
    rings: { core: 650, frame: 1500 },
    heights: {
      core: { rail: [8, 80], median: [14, 40] },
      frame: { rail: [5, 15], median: [6, 12] },
      outskirts: { rail: [1, 4], median: [2, 3] },
      corridor: { spine: 8, arterial: 6, depth: 36 },
      nodes: { every: 2, reach: 320 },
    },
    green: { share: 0.12, parks: 1, most: 0.3, weights: { core: 0.4, frame: 1, outskirts: 1.3 }, park: { share: { core: 0.35, frame: 0.5, outskirts: 0.6 }, least: 4000, aspect: 2 } },
    streets: { collector: 600, civic: 6, school: 9000 },
    roads: { lane: 3.3, parking: 2.4, bike: 1.6, lanes: 4, median: { share: 0.25, w: 4 }, oneway: { pairs: 1, lanes: 3 }, streetcar: { spine: true, share: 0.35, gauge: 1.495, row: 7.5 } },
    segments: { core: { tower: 3, podium: 2 }, frame: { midrise: 3, slab: 2 }, outskirts: { houses: 7, apartments: 1, lowrise: 1 } },
    lively: { core: { construction: 0.07, parking: 0.04, vacant: 0.01 }, frame: { construction: 0.06, parking: 0.05, vacant: 0.03 }, outskirts: { construction: 0.02, parking: 0.01, vacant: 0.02 } },
    industry: { share: 0.2, segments: { works: 3, warehouse: 3, storage: 1.5, tanks: 1.5 }, block: [120, 190] },
    grade: 0.06,
    grammar: 'north-american',
    outskirts: 'bay-and-gable',
  }),
  'harbour-island': Object.freeze({
    read: 'an island city: its core on a harbour at the west shore, the land rising inland to hills, water all round',
    extent: [3600, 3000],
    water: { sides: ['n', 'e', 's', 'w'], depth: 260 },
    core: [0.16, 0.5],
    fall: { drop: 30, toward: 'w' },
    hills: { height: 40, from: SWELL },
    arterials: { core: [240, 320], outer: [620, 820], reach: 1500 },
    rings: { core: 520, frame: 1200 },
    heights: {
      core: { rail: [6, 40], median: [8, 20] },
      frame: { rail: [4, 10], median: [4, 8] },
      outskirts: { rail: [1, 3], median: [1.5, 2.5] },
      corridor: { spine: 6, arterial: 4, depth: 30 },
      nodes: { every: 3, reach: 260 },
    },
    green: { share: 0.16, parks: 1, most: 0.35, weights: { core: 0.4, frame: 1, outskirts: 1.4 }, park: { share: { core: 0.35, frame: 0.5, outskirts: 0.6 }, least: 3000, aspect: 2 } },
    streets: { collector: 560, civic: 6, school: 8000 },
    roads: { lane: 3.2, parking: 2.3, bike: 1.5, lanes: 4, median: { share: 0.4, w: 5 }, oneway: { pairs: 1, lanes: 3 }, streetcar: { spine: true, share: 0, gauge: 1.435, row: 7 } },
    segments: { core: { tower: 2, podium: 3 }, frame: { midrise: 4, slab: 1 }, outskirts: { houses: 8, apartments: 2, lowrise: 0 } },
    lively: { core: { construction: 0.05, parking: 0.04, vacant: 0.02 }, frame: { construction: 0.04, parking: 0.03, vacant: 0.03 }, outskirts: { construction: 0.02, parking: 0.01, vacant: 0.03 } },
    industry: { share: 0.15, segments: { works: 3, warehouse: 3, storage: 1.5, tanks: 1.5 }, block: [120, 190] },
    grade: 0.08,
    grammar: 'mediterranean',
    outskirts: 'bay-and-gable',
  }),
  // (a West Coast hill city: geotown/pattern.js san-francisco its outskirts, sunset another; its streetcar lines its cable
  // cars, the metro's own streetcar on its steepest streets)
  bayside: Object.freeze({
    read: 'a hilly peninsula metro (a San Francisco): its core on the bay at the north-east corner, water on three sides, steep hills its grid is laid straight over, cable cars up its streets, Victorian neighbourhoods painted their colours',
    extent: [4000, 3600],
    water: { sides: ['n', 'e', 'w'], depth: 320 },
    // (its waterfront at the water, its hills rising inland from it)
    shore: 380,
    core: [0.78, 0.82],
    fall: { drop: 20, toward: 'e' },
    hills: { height: 70, from: SWELL },
    arterials: { core: [220, 300], outer: [640, 860], reach: 1700 },
    rings: { core: 560, frame: 1300 },
    heights: {
      core: { rail: [6, 60], median: [10, 30] },
      frame: { rail: [3, 8], median: [3, 5] },
      outskirts: { rail: [2, 3], median: [2, 3] },
      corridor: { spine: 6, arterial: 4, depth: 32 },
      nodes: { every: 2, reach: 280 },
    },
    green: { share: 0.14, parks: 2, most: 0.35, weights: { core: 0.3, frame: 1, outskirts: 1.3 }, park: { share: { core: 0.35, frame: 0.5, outskirts: 0.6 }, least: 3500, aspect: 2 } },
    streets: { collector: 520, civic: 6, school: 8000 },
    roads: { lane: 3.2, parking: 2.3, bike: 1.5, lanes: 4, median: { share: 0.15, w: 3 }, oneway: { pairs: 1, lanes: 3 }, streetcar: { spine: true, share: 0.3, gauge: 1.067, row: 7 } },
    segments: { core: { tower: 3, podium: 2 }, frame: { midrise: 3, slab: 1 }, outskirts: { houses: 8, apartments: 1, lowrise: 0 } },
    lively: { core: { construction: 0.05, parking: 0.04, vacant: 0.01 }, frame: { construction: 0.04, parking: 0.04, vacant: 0.02 }, outskirts: { construction: 0.02, parking: 0.01, vacant: 0.02 } },
    industry: { share: 0.1, segments: { works: 2, warehouse: 3, storage: 1.5, tanks: 1 }, block: [120, 180] },
    grade: 0.12,
    grammar: 'north-american',
    outskirts: 'san-francisco',
  }),
  // A NORTHEAST METRO (a Boston, a Providence): its core on a harbour to the east, an inner city of brick walk-ups,
  // four-storey low-rises and main streets among its midrises; its outskirts the Northeast suburb (geotown/pattern.js
  // northeast): colonials and Capes, garden apartments, walk-ups
  northeast: Object.freeze({
    read: 'a Northeastern US metro (a Boston): its core on a harbour to the east, an inner city of brick walk-ups and main streets, its suburbs of colonials and garden apartments inland',
    extent: [4200, 3600],
    water: { sides: ['e'], depth: 360 },
    core: [0.86, 0.5],
    fall: { drop: 35, toward: 'e' },
    hills: { height: 22, from: SWELL },
    arterials: { core: [240, 340], outer: [760, 960], reach: 1900 },
    rings: { core: 560, frame: 1450 },
    heights: {
      core: { rail: [6, 60], median: [10, 30] },
      frame: { rail: [3, 10], median: [4, 6] },
      outskirts: { rail: [1, 3], median: [2, 2.5] },
      corridor: { spine: 6, arterial: 4, depth: 34 },
      nodes: { every: 2, reach: 300 },
    },
    green: { share: 0.14, parks: 1, most: 0.3, weights: { core: 0.4, frame: 1, outskirts: 1.3 }, park: { share: { core: 0.35, frame: 0.5, outskirts: 0.6 }, least: 4000, aspect: 2 } },
    streets: { collector: 560, civic: 6, school: 9000 },
    roads: { lane: 3.3, parking: 2.4, bike: 1.6, lanes: 4, median: { share: 0.2, w: 4 }, oneway: { pairs: 1, lanes: 3 }, streetcar: { spine: true, share: 0.2, gauge: 1.435, row: 7.5 } },
    // (its inner city mostly LOW-RISE: walk-ups, low-rises and main streets among fewer midrises; its outskirts houses,
    // garden apartments and walk-ups)
    segments: { core: { tower: 2, podium: 3 }, frame: { midrise: 2, slab: 1, lowrise: 3, apartments: 2, 'main-street': 1 }, outskirts: { houses: 6, garden: 2, apartments: 1, lowrise: 1 } },
    lively: { core: { construction: 0.06, parking: 0.05, vacant: 0.01 }, frame: { construction: 0.04, parking: 0.06, vacant: 0.04 }, outskirts: { construction: 0.02, parking: 0.02, vacant: 0.02 } },
    industry: { share: 0.18, segments: { works: 3, warehouse: 3, storage: 1.5, tanks: 1.5 }, block: [120, 190] },
    grade: 0.07,
    grammar: 'north-american',
    outskirts: 'northeast',
  }),
  // THE ASIAN METROS, a card for each of the machi's locales (geotown/machi/plan.js REGIONS, their ids its own): an Asian
  // city's grain over the same procedure. Arterials close (a superblock a few hundred metres across, not a kilometre);
  // their neighbourhoods given in a share to the region's machi, urban (towns.js machiTowns: lanes walled by townhouses
  // and their contemporary rebuilds, back lots, a shrine or a temple); apartment estates in rows facing south
  // (segments.js `estate`), each locale's own height and form; its places of worship its faiths', in the library's
  // variants its own; its towers and walls its city flavour's (city/city-flavors.js); little lawn, few parks. And a
  // tier-one Chinese city (`shenzhen`): urban villages (segments.js `village`) in place of the machi, its estates' rims
  // of shops, its supertalls' tiers and spires, its towers' skybridges
  ...asianMetros(),
});
export const METRO_IDS = Object.freeze(Object.keys(METROS));
export const EVOKES = Object.freeze({
  metro: 'every block to scale, the whole metro as massing',
  skyline: 'the whole metro seen from afar: its tall buildings, its water and its land, nothing low drawn',
  neighbourhood: 'one neighbourhood at a building\'s detail, the eight round it as massing, the rest its skyline',
  corridor: 'an arterial\'s frontage at a building\'s detail from end to end, the neighbourhoods along it as massing, the rest its skyline',
  segment: 'one block at a building\'s detail, its neighbourhood and the ones round it as massing, the rest its skyline',
});
export const EVOKE_IDS = Object.freeze(Object.keys(EVOKES));
/** PLAY SCALES: what `game` multiplies (city/plan's game scale's numbers): the lengths a walker covers, the depth of a
 *  frontage and of a block's rows, a park's least area by both; never a storey, a lane or a door. */
export const PLAY = Object.freeze({ real: null, game: Object.freeze({ pitch: 0.6, depth: 0.8 }) });
export const DEFAULT_METRO = 'lakeshore';
// what a recipe may say beside its metro: each a card's setting laid over the card's
const KEYS = Object.freeze(['metro', 'extent', 'water', 'core', 'fall', 'hills', 'shore', 'heights', 'green', 'streets', 'segments', 'lively', 'civic', 'alleys', 'lamps', 'crowd', 'people', 'mix', 'industry', 'highways', 'waterfront', 'roads', 'grammar', 'outskirts', 'machi', 'estate', 'village', 'frontage', 'supertall', 'skybridge', 'landmarks', 'evoke', 'at', 'along', 'round', 'play', 'geotowns', 'under', 'subway', 'profile', 'slope', 'grades', 'shops', 'dump', 'dock', 'museum', 'office', 'cityhall', 'enter', 'beat', 'start', 'grass', 'junctions', 'ramps', 'suburbs', 'streetDetail', 'streetSigns', 'streetArt', 'shopWalk']);
// (how the recipe is told, and what it composes, not a setting of its metro)
const TOLD = Object.freeze(['evoke', 'at', 'along', 'round', 'play', 'geotowns', 'under', 'subway', 'profile', 'slope', 'shops', 'dump', 'dock', 'museum', 'office', 'cityhall', 'enter', 'beat', 'start', 'junctions', 'ramps', 'suburbs', 'streetDetail', 'streetSigns', 'streetArt', 'shopWalk']);
// a subway line under an evocation's street (geocity/subway.js): its settings
const SUBWAY_KEYS = Object.freeze(['along', 'stations', 'plan', 'line', 'depth', 'gap', 'tunnels', 'elevation']);
const CITY_ELEVATIONS = Object.freeze(['deep', 'elevated']);

// (the settings a card may leave out: a metro from a card without them may still say them)
const OPTIONAL = Object.freeze(['machi', 'estate', 'village', 'frontage', 'supertall', 'skybridge', 'landmarks']);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const no = (msg) => { throw new Error(`geocity: ${msg}`); };
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
// objects merge all the way down, anything else (a list, a number) replaces
const merge = (a, b) => (isObj(a) && isObj(b) ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, k in b ? merge(a[k], b[k]) : a[k]])) : b);
const pair = (r, lo, hi) => Array.isArray(r) && r.length === 2 && r.every((v) => num(v, lo, hi));
const rail = (r, lo, hi) => pair(r, lo, hi) && r[0] <= r[1];

/** The metro a recipe names, and its changes over it: each setting replaced, or merged (an object all the way down). */
function readMetro(v) {
  if (v === undefined) return { id: DEFAULT_METRO, ...METROS[DEFAULT_METRO] };
  if (typeof v === 'string') { if (!METROS[v]) no(`metro '${v}' is not a metro (${METRO_IDS.join(', ')})`); return { id: v, ...METROS[v] }; }
  if (!isObj(v) || typeof v.from !== 'string' || !METROS[v.from]) no(`metro is a metro's id (${METRO_IDS.join(', ')}) or { from: <id>, …changes }`);
  const base = METROS[v.from], out = { id: `${v.from}+`, ...base };
  for (const [k, x] of Object.entries(v)) {
    if (k === 'from') continue;
    if (!(k in base) && !OPTIONAL.includes(k)) no(`metro.${k} is not a setting of a metro (${Object.keys(base).join(', ')})`);
    out[k] = merge(base[k], x);
  }
  return out;
}

/** The recipe's `geocity`, checked → the metro as the design reads it. */
export function readGeocity(spec = {}) {
  if (!isObj(spec)) no(`geocity is { ${KEYS.map((k) => `${k}?`).join(', ')} }`);
  for (const k of Object.keys(spec)) if (!KEYS.includes(k)) no(`'${k}' is not a setting of a geocity (${KEYS.join(', ')})`);
  if (spec.streetArt !== undefined && typeof spec.streetArt !== 'boolean') throw new Error('geocity.streetArt must be boolean');
  const M = readMetro(spec.metro), streetDetail = readStreetDetail(spec.streetDetail), streetSigns = readStreetSigns(spec.streetSigns), shopWalk = readShopWalk(spec.shopWalk);
  // a recipe's own settings over its metro's (an object merged all the way down)
  for (const k of KEYS.slice(1)) if (spec[k] !== undefined && !TOLD.includes(k)) M[k] = merge(M[k], spec[k]);
  const evoke = spec.evoke ?? 'metro';
  if (!EVOKES[evoke]) no(`evoke is ${EVOKE_IDS.join(', ')}`);
  const play = spec.play ?? (evoke === 'metro' ? 'real' : 'game');
  if (!(play in PLAY)) no(`play is ${Object.keys(PLAY).join(' or ')}`);
  if (spec.at !== undefined && !['neighbourhood', 'segment'].includes(evoke)) no('at is what a neighbourhood or a segment evocation centres on');
  if (spec.along !== undefined && evoke !== 'corridor') no('along is the arterial a corridor evocation runs along');
  if (spec.round !== undefined && (evoke !== 'neighbourhood' || !(spec.round === 1 || spec.round === 2))) no('round is 1 or 2: how many rings of neighbourhoods round a neighbourhood evocation are played, built at a block\'s scale (1, the eight round it, unless said)');
  if (spec.junctions !== undefined && spec.junctions !== 'road') no('junctions is \'road\': at every crossing of two arterials the road wins, each walk, median and lane band cut at the crossing street\'s kerbs and the box paved (unsaid, an east-west street\'s walks run over its crossings)');
  if (spec.suburbs !== undefined && spec.suburbs !== 'geotown') no('suburbs is \'geotown\': its played outskirts\' houses each a house type of its outskirts pattern\'s, as a geotown builds them (suburbs.js)');
  if (spec.ramps !== undefined && spec.ramps !== 'diamond') no('ramps is \'diamond\': each land highway\'s crossing an off ramp before it and an on ramp after it each side, each foot on a slip road to the crossing street (highways.js diamondsOf)');
  if (spec.at !== undefined && typeof spec.at !== 'string') no('at is a neighbourhood\'s id (\'D3\'), a ring\'s (core, frame, outskirts: its neighbourhood nearest the seat) or a block\'s (\'D3.2.1\')');
  if (['core', 'frame', 'outskirts'].includes(spec.at) && evoke !== 'neighbourhood') no('at as a ring (core, frame, outskirts) is a neighbourhood evocation\'s');
  if (spec.along !== undefined && typeof spec.along !== 'string') no('along is an arterial\'s id (\'ns-3\')');
  // the geotowns it composes: a neighbourhood by its id, laid by the geotown (true: fitted by its ring, or its recipe)
  const geotowns = spec.geotowns ?? {};
  if (!isObj(geotowns) || !Object.entries(geotowns).every(([k, v]) => /^[A-Z]+[0-9]+(\.[0-9]+\.[0-9]+)?$/.test(k) && (v === true || isObj(v)))) no('geotowns is { \'<neighbourhood id>\' | \'<block id>\': true | { …a geotown\'s recipe } }: a neighbourhood (\'D3\') or one block (\'D3.2.1\') laid by the geotown');

  if (!pair(M.extent, 600, 12000)) no('extent is [W, D], metres east and north, each 600 to 12000');
  const [W, D] = M.extent;
  if (M.shore !== undefined && !num(M.shore, 0, 2000)) no('shore is metres, 0–2000: how far from its water the land eases down to it');
  if (!isObj(M.water) || !Array.isArray(M.water.sides) || !M.water.sides.every((s) => SIDES.includes(s)) || new Set(M.water.sides).size !== M.water.sides.length) no(`water.sides is the sides with water, of ${SIDES.join(', ')}`);
  if (!num(M.water.depth, 0, Math.min(W, D) / 4)) no(`water.depth is the metres of water out from the land, 0 to a quarter of the shorter side (${Math.min(W, D) / 4})`);
  if (!(Array.isArray(M.core) && M.core.length === 2 && M.core.every((v) => num(v, 0, 1)))) no('core is [u, v], the seat\'s shares of the land west to east and south to north, each 0 to 1');
  if (!isObj(M.fall) || !num(M.fall.drop, 0, 200) || !SIDES.includes(M.fall.toward)) no(`fall is { drop: metres 0–200, toward: ${SIDES.join(' | ')} }`);
  let hills = null;
  if (M.hills !== false && M.hills !== undefined) {
    const h = M.hills;
    if (!isObj(h)) no('hills is false (no hills over the fall) or { height, span?, from }');
    for (const k of Object.keys(h)) if (!['height', 'span', 'from'].includes(k)) no(`hills.${k} is not a setting (height, span, from)`);
    if (!num(h.height, 0, 150)) no('hills.height is metres from the hills\' lowest to their highest, 0 to 150');
    if (h.span !== undefined && !num(h.span, 200, 40000)) no('hills.span is the metres the painting spans, 200 to 40000');
    if (!isObj(h.from)) no('hills.from is a painted landscape recipe ({ heartbeat, splatch, seed, … })');
    if (h.height > 0) hills = { height: h.height, span: h.span ?? Math.max(W, D), from: h.from };
  }
  const A = M.arterials;
  if (!isObj(A) || !rail(A.core, 80, 3000) || !rail(A.outer, 80, 3000) || !num(A.reach, 0, 12000)) no('arterials is { core: [lo, hi], outer: [lo, hi] metres between them, reach: metres from the seat }');
  if (!isObj(M.rings) || !num(M.rings.core, 0, 12000) || !num(M.rings.frame, M.rings.core, 12000)) no('rings is { core, frame }: metres from the seat each reaches, the frame past the core');
  const Hs = M.heights;
  if (!isObj(Hs)) no('heights is { core, frame, outskirts, corridor, nodes }');
  for (const k of Object.keys(Hs)) if (![...RING_IDS, 'corridor', 'nodes'].includes(k)) no(`heights.${k} is not a setting (${[...RING_IDS, 'corridor', 'nodes'].join(', ')})`);
  for (const r of RING_IDS) {
    const h = Hs[r];
    if (!isObj(h) || !rail(h.rail, 1, 200) || !pair(h.median, 1, 200) || h.median[0] > h.median[1]) no(`heights.${r} is { rail: [lo, hi] storeys, median: [outer, inner] storeys, outer ≤ inner }`);
    if (h.median.some((v) => v < h.rail[0] || v > h.rail[1])) no(`heights.${r}.median stands inside its rail (${h.rail.join('–')})`);
  }
  if (Hs.outskirts.rail[1] > Hs.frame.rail[1] || Hs.frame.rail[1] > Hs.core.rail[1]) no('heights: each ring\'s rail tops out no higher than the ring inside it');
  if (!isObj(Hs.corridor) || !num(Hs.corridor.spine, 1, 200) || !num(Hs.corridor.arterial, 1, 200) || !num(Hs.corridor.depth, 0, 200)) no('heights.corridor is { spine, arterial: storeys, depth: metres }');
  if (!isObj(Hs.nodes) || !(Number.isInteger(Hs.nodes.every) && Hs.nodes.every >= 0 && Hs.nodes.every <= 12) || !num(Hs.nodes.reach, 0, 3000)) no('heights.nodes is { every: 0–12 (0 none), reach: metres }');
  const Gr = M.green;
  if (!isObj(Gr) || !num(Gr.share, 0, 0.6) || !(Number.isInteger(Gr.parks) && Gr.parks >= 0 && Gr.parks <= 6) || !num(Gr.most, 0, 1) || !isObj(Gr.weights) || !RING_IDS.every((r) => num(Gr.weights[r], 0, 10))) no('green is { share: 0–0.6, parks: 0–6, most: 0–1, weights: { core, frame, outskirts }, park }');
  const Pk = Gr.park;
  if (!isObj(Pk) || !isObj(Pk.share) || !RING_IDS.every((r) => num(Pk.share[r], 0, 1)) || !num(Pk.least, 0, 1e6) || !num(Pk.aspect, 1, 6)) no('green.park is { share: { core, frame, outskirts } 0–1, least: m², aspect: 1–6 }');
  const St = M.streets;
  if (!isObj(St) || !num(St.collector, 100, 12000) || !(Number.isInteger(St.civic) && St.civic >= 1) || !num(St.school, 0, 1e6)) no('streets is { collector: metres, civic: blocks (a whole number), school: m² }');
  // (the inner city, the frame: its midrises and slabs, and its LOW-RISE fabric: four-storey walk-ups, a walk-up among
  // houses, a main street of shops; the outskirts: its houses, its walk-ups and its garden apartments)
  const SEG = { core: ['tower', 'podium'], frame: ['midrise', 'slab', 'lowrise', 'apartments', 'main-street', 'estate', 'village'], outskirts: ['houses', 'apartments', 'lowrise', 'garden', 'estate', 'village'] };
  if (!isObj(M.segments)) no('segments is { core, frame, outskirts }, each its segments\' weights');
  for (const [ring, ids] of Object.entries(SEG)) {
    const w = M.segments[ring];
    if (!isObj(w) || Object.keys(w).some((k) => !ids.includes(k)) || !Object.values(w).every((v) => num(v, 0, 100)) || !Object.values(w).some((v) => v > 0)) no(`segments.${ring} is weights over ${ids.join(', ')}, one of them above 0`);
  }
  // (its frontage, where it names one: the frame's and the outskirts' arterial blocks, by weights over the ring's own)
  if (M.frontage !== undefined) {
    const FS = { frame: SEG.frame, outskirts: [...SEG.outskirts, 'edge', 'main-street'] };
    if (!isObj(M.frontage) || Object.entries(M.frontage).some(([ring, w]) => !FS[ring] || !isObj(w) || Object.keys(w).some((k) => !FS[ring].includes(k)) || !Object.values(w).every((v) => num(v, 0, 100)) || !Object.values(w).some((v) => v > 0)))
      no(`frontage is { frame?: weights over ${FS.frame.join(', ')}, outskirts?: weights over ${FS.outskirts.join(', ')} }`);
  }
  if (!isObj(M.lively) || !RING_IDS.every((r) => isObj(M.lively[r]) && ['construction', 'parking', 'vacant'].every((k) => num(M.lively[r][k] ?? 0, 0, 0.5)) && Object.keys(M.lively[r]).every((k) => ['construction', 'parking', 'vacant'].includes(k)))) no('lively is { core, frame, outskirts }, each { construction, parking, vacant } shares 0–0.5');
  // (its places, blocks.js: `false` none; else the share of each ring's neighbourhoods with a place of worship and with a
  // cemetery, the faiths by weight, the blocks' area they take)
  const CIV = { worship: { core: 0.6, frame: 0.5, outskirts: 0.4 }, cemetery: { core: 0, frame: 0.1, outskirts: 0.2 }, faiths: { church: 0.75, mosque: 0.15, temple: 0.1 }, block: [1200, 26000], lot: [24, 36] };
  M.civic = M.civic === false ? { ...CIV, worship: { core: 0, frame: 0, outskirts: 0 }, cemetery: { core: 0, frame: 0, outskirts: 0 } } : merge(CIV, M.civic ?? {});
  const Cv = M.civic, FAITHS = ['church', 'mosque', 'temple'];
  if (!isObj(Cv) || Object.keys(Cv).some((k) => ![...Object.keys(CIV), 'variants'].includes(k)) || !['worship', 'cemetery'].every((k) => isObj(Cv[k]) && RING_IDS.every((r) => num(Cv[k][r] ?? 0, 0, 1)) && Object.keys(Cv[k]).every((r) => RING_IDS.includes(r)))
    || !isObj(Cv.faiths) || Object.keys(Cv.faiths).some((k) => !FAITHS.includes(k)) || !Object.values(Cv.faiths).every((v) => num(v, 0, 100)) || !Object.values(Cv.faiths).some((v) => v > 0)
    || !(Array.isArray(Cv.block) && Cv.block.length === 2 && num(Cv.block[0], 200, 1e5) && num(Cv.block[1], Cv.block[0], 1e6))
    || !(Array.isArray(Cv.lot) && Cv.lot.length === 2 && num(Cv.lot[0], 12, 80) && num(Cv.lot[1], Cv.lot[0], 120)))
    no(`civic is false or { worship: { core, frame, outskirts } 0–1, cemetery: the same, faiths: weights over ${FAITHS.join(', ')}, block: [least, most] m², lot: [least, most] m, variants?: { <faith>: [the library's variants it is built in] } }`);
  // (the library's variants its faiths are built in here: a pagoda's city, a stupa's, the nusantara mosque's)
  if (Cv.variants !== undefined && (!isObj(Cv.variants) || Object.entries(Cv.variants).some(([f, vs]) => !FAITHS.includes(f) || !Array.isArray(vs) || !vs.length || vs.some((v) => !SACRED[f].variants.includes(v)))))
    no(`civic.variants is { <faith>: [variants] }: ${FAITHS.map((f) => `${f} ${SACRED[f].variants.join('/')}`).join(', ')}`);
  // (its played pavements' crowd, crowd.js: quiet, busy or packed, in sixes)
  if (M.crowd !== undefined && !CROWD_WORDS.includes(M.crowd)) no(`crowd is ${CROWD_WORDS.join(', ')}: how many sixes of people walk its played pavements`);
  if (M.people !== undefined && !PEOPLE_WORDS.includes(M.people)) no(`people is ${PEOPLE_WORDS.join(', ')}: who walks its played pavements`);
  if (M.mix !== undefined && typeof M.mix !== 'string') no('mix is a locale (gameworld/street-cast.js STREET_MIX): whose faces its people are drawn from');
  // (its street lamps' light at night, geocity/scene.js NIGHT_CITY: a colour, sodium's amber to an LED's white)
  if (M.lamps !== undefined && !(typeof M.lamps === 'string' && /^#[0-9a-f]{6}$/i.test(M.lamps))) no('lamps is a colour, "#rrggbb": its street lamps\' light at night');
  // (its alleys, blocks.js: `false` none; else the share of each ring's built blocks cut by one, its width and the least
  // depth each half keeps, m)
  const ALD = { core: 0.55, frame: 0.6, outskirts: 0, w: 6, least: 16 };
  M.alleys = M.alleys === false ? { ...ALD, core: 0, frame: 0, outskirts: 0 } : merge(ALD, M.alleys ?? {});
  const Al = M.alleys;
  if (!isObj(Al) || Object.keys(Al).some((k) => !Object.keys(ALD).includes(k)) || !RING_IDS.every((r) => num(Al[r], 0, 1)) || !num(Al.w, 3, 12) || !num(Al.least, 8, 60))
    no('alleys is false or { core, frame, outskirts: 0–1 (the share of built blocks cut by one), w: 3–12 m, least: 8–60 m (each half\'s depth) }');
  // (its industry, industry.js: `false` none; else the share of its outskirts' neighbourhoods given to it, its blocks'
  // segments by weight, the length of a side its blocks are laid at)
  const IND = { share: 0.2, segments: { works: 3, warehouse: 3, storage: 1.5, tanks: 1.5 }, block: [120, 190] };
  M.industry = M.industry === false ? { ...IND, share: 0 } : merge(IND, M.industry ?? {});
  const In = M.industry, INDS = ['works', 'warehouse', 'storage', 'tanks'];
  if (!isObj(In) || !num(In.share, 0, 0.6) || !isObj(In.segments) || Object.keys(In.segments).some((k) => !INDS.includes(k)) || !Object.values(In.segments).every((v) => num(v, 0, 100)) || !Object.values(In.segments).some((v) => v > 0)
    || !(Array.isArray(In.block) && In.block.length === 2 && num(In.block[0], 60, 400) && num(In.block[1], In.block[0], 400))) no(`industry is false or { share: 0–0.6 of the outskirts' neighbourhoods, segments: weights over ${INDS.join(', ')}, block: [least, most] metres a side, 60–400 }`);
  // (its highways, highways.js: `false` none; else how many, their lanes each way, the deck's height over the ground,
  // and the lines they run along by name, 'shore' its shore's)
  const HWD = { count: 4, lanes: 3, height: 10 };
  M.highways = M.highways === false ? { ...HWD, count: 0 } : merge(HWD, M.highways ?? {});
  const Hw = M.highways;
  if (!isObj(Hw) || !(Number.isInteger(Hw.count) && Hw.count >= 0 && Hw.count <= 6) || !(Number.isInteger(Hw.lanes) && Hw.lanes >= 1 && Hw.lanes <= 5) || !num(Hw.height, 7, 20)
    || (Hw.along !== undefined && !(Array.isArray(Hw.along) && Hw.along.length && Hw.along.every((a) => typeof a === 'string'))) || Object.keys(Hw).some((k) => !['count', 'lanes', 'height', 'along'].includes(k)))
    no('highways is false or { count: 0–6, lanes: 1–5 each way, height: 7–20 m, along?: [\'shore\' | an arterial\'s id, …] }');
  if (Hw.along) Hw.count = Math.max(Hw.count, Hw.along.length);
  // (its waterfront, waterfront.js: its shores reclaimed unless `false`)
  if (M.waterfront === undefined) M.waterfront = true;
  if (typeof M.waterfront !== 'boolean') no('waterfront is true or false: its shores reclaimed (a boulevard, quays, piers, parks, a beach, a marina along a promenade) or left at the land\'s edge');
  const Rd = M.roads;
  if (!isObj(Rd) || !num(Rd.lane, 2.5, 4.5) || !num(Rd.parking, 0, 4) || !num(Rd.bike, 0, 3) || !(Number.isInteger(Rd.lanes) && Rd.lanes >= 2 && Rd.lanes <= 8 && Rd.lanes % 2 === 0)) no('roads is { lane: 2.5–4.5 m, parking: m, bike: m, lanes: an even 2–8, median, oneway, streetcar }');
  if (!isObj(Rd.median) || !num(Rd.median.share, 0, 1) || !num(Rd.median.w, 1, 20)) no('roads.median is { share: 0–1, w: metres }');
  if (!isObj(Rd.oneway) || !(Number.isInteger(Rd.oneway.pairs) && Rd.oneway.pairs >= 0 && Rd.oneway.pairs <= 4) || !(Number.isInteger(Rd.oneway.lanes) && Rd.oneway.lanes >= 1 && Rd.oneway.lanes <= 5)) no('roads.oneway is { pairs: 0–4, lanes: 1–5 }');
  if (!isObj(Rd.streetcar) || typeof Rd.streetcar.spine !== 'boolean' || !num(Rd.streetcar.share, 0, 1) || !num(Rd.streetcar.gauge, 0.6, 2) || !num(Rd.streetcar.row, 4, 20) || (Rd.streetcar.most !== undefined && !(Number.isInteger(Rd.streetcar.most) && Rd.streetcar.most >= 0 && Rd.streetcar.most <= 12))) no('roads.streetcar is { spine: boolean, share: 0–1, gauge: metres, row: metres, most?: 0–12 lines }');
  if (!num(M.grade, 0.01, 0.3)) no('grade is the steepest arterial, rise over run, 0.01 to 0.3');
  if (M.grades !== undefined && (!isObj(M.grades) || Object.keys(M.grades).some((k) => !['collector', 'local'].includes(k)) || Object.values(M.grades).some((g) => !num(g, 0.01, 0.4)))) no('grades is { collector?, local? }: the steepest of each neighbourhood street, rise over run, 0.01 to 0.4');  // what is under it (geocity/podium.js): a podium walked into, its concourse below the street; an evocation's, at a
  // building's detail
  // (its shops walked into, retail/store-slot.js: each shop of a row of shops a store from a card, entered by its door)
  const shops = readEnter(spec.shops, no);
  // (its museum, geocity/museum.js: a block near the walk's start built as one, entered by its door into a building of
  // its own; its galleries' pieces the interior's, era/exhibits.js)
  const museum = spec.museum === undefined || spec.museum === false ? null : spec.museum === true ? {} : spec.museum;
  if (museum !== null) {
    if (!isObj(museum)) no('museum is true or { name?, exhibits?, scale? }: a museum on a block near the walk\'s start, walked into');
    for (const k of Object.keys(museum)) if (!['name', 'exhibits', 'scale'].includes(k)) no(`museum.${k} is not a setting (name, exhibits, scale)`);
    if (museum.name !== undefined && !(typeof museum.name === 'string' && museum.name.trim())) no('museum.name is its name');
    if (museum.scale !== undefined && !num(museum.scale, 1, 2)) no('museum.scale is 1 to 2: its rooms laid that much larger for a third-person camera');
    if (museum.exhibits !== undefined) { try { readExhibits(museum.exhibits); } catch (e) { no(`museum.${e.message}`); } }
  }
  // (an OFFICE tower walked into, scene.js: the lobby of the office front nearest the walk's start a door into a building
  // of its own, the office program's, era/programs.js; a desk job's: gameworld/temp-agency.js)
  const office = spec.office === undefined || spec.office === false ? null : spec.office === true ? {} : spec.office;
  if (office !== null) {
    if (!isObj(office)) no('office is true or { name? }: an office tower near the walk\'s start, its lobby walked into');
    for (const k of Object.keys(office)) if (!['name'].includes(k)) no(`office.${k} is not a setting (name)`);
    if (office.name !== undefined && !(typeof office.name === 'string' && office.name.trim())) no('office.name is its name');
  }
  // (its CITY HALL walked into, scene.js: the museum's civic front on the next block that can take one, its door into a
  // building of its own where a clerk makes work orders: gameworld/municipal.js)
  const cityhall = spec.cityhall === undefined || spec.cityhall === false ? null : spec.cityhall === true ? {} : spec.cityhall;
  if (cityhall !== null) {
    if (!isObj(cityhall)) no('cityhall is true or { name? }: a city hall on a block near the walk\'s start, walked into');
    for (const k of Object.keys(cityhall)) if (!['name'].includes(k)) no(`cityhall.${k} is not a setting (name)`);
    if (cityhall.name !== undefined && !(typeof cityhall.name === 'string' && cityhall.name.trim())) no('cityhall.name is its name');
  }
  // (a DUMP, scene.js dumpOf: one of its car parks near the eye built as a tipping hall, a driving job's: jobsified.js)
  if (spec.dump !== undefined && spec.dump !== true) no('dump is true: one of the district\'s car parks built as a dump, where a garbage truck unloads');
  // (a DOCK, waterfront.js `port`: the main shore's segment before the evocation a working port, its trucks', its ramp up
  // to the shore's highway; and every land highway given RAMPS down to its streets, highways.js rampsOf)
  if (spec.dock !== undefined && spec.dock !== true) no('dock is true: a working port on the main shore, a ramp up to its highway, and ramps from the highways down to the streets');
  // (its WALK-INS, geocity/walkins.js: civic buildings beside the museum's, each walked into on a page of its own)
  const enter = spec.enter === undefined ? null : spec.enter;
  if (enter !== null && (!Array.isArray(enter) || enter.some((u) => !WALKIN_USES.includes(u)) || new Set(enter).size !== enter.length)) no(`enter is a list of the civic buildings walked into, each once: ${WALKIN_USES.join(', ')}`);
  const under = spec.under === undefined ? null : spec.under === true ? {} : spec.under;
  if (under !== null && (!isObj(under) || Object.keys(under).some((k) => k !== 'at') || (under.at !== undefined && (typeof under.at !== 'string' || !/^[A-Z]+[0-9]+\.[0-9]+\.[0-9]+$/.test(under.at))))) no('under is true or { at?: \'<block id>\' }: the podiums walked into from their streets, their concourses under them and the passages between, or the one `at` names alone');
  if (under !== null && !['neighbourhood', 'segment', 'corridor'].includes(evoke)) no('under is an evocation\'s (a neighbourhood, a corridor or a segment): what is walked into is drawn at a building\'s detail');

  if (!PATTERNS[M.outskirts]) no(`outskirts is a geotown pattern (${PATTERN_IDS.join(', ')})`);
  // (its apartment estates, estate.js: the card's defaults under the metro's changes)
  // (kept only where said, so a metro without estates reads as it did)
  if (M.estate !== undefined) M.estate = { ...ESTATE, ...M.estate };
  const Es = M.estate ?? ESTATE;
  const okRim = (r) => r === undefined || (isObj(r) && Object.keys(r).every((k) => ['storeys', 'depth'].includes(k)) && rail(r.storeys, 1, 8) && num(r.depth, 6, 30));
  if (Object.keys(Es).some((k) => !(k in ESTATE) && k !== 'rim') || !okRim(Es.rim) || !isObj(Es.form) || Object.keys(Es.form).some((k) => !ESTATE_FORMS.includes(k)) || !Object.values(Es.form).every((v) => num(v, 0, 100)) || !Object.values(Es.form).some((v) => v > 0)
    || !rail(Es.depth, 8, 30) || !rail(Es.run, 20, 160) || !rail(Es.tower, 12, 50) || !num(Es.sun, 0.3, 2) || !num(Es.setback, 0, 30) || !rail(Es.storeys, 3, 80))
    no(`estate is { form: weights over ${ESTATE_FORMS.join(', ')}, depth: [lo, hi] 8–30 m, run: [lo, hi] 20–160 m, tower: [lo, hi] 12–50 m, sun: 0.3–2 (a row's gap over its height), setback: 0–30 m, storeys: [lo, hi] 3–80, rim?: { storeys: [lo, hi] 1–8, depth: 6–30 m } }`);
  // (its urban villages, village.js; its supertalls and its skybridges: each kept only where said, as the estate)
  if (M.village !== undefined) M.village = { ...VILLAGE, ...M.village };
  const Vg = M.village ?? VILLAGE;
  if (Object.keys(Vg).some((k) => !(k in VILLAGE)) || !rail(Vg.plot, 5, 30) || !rail(Vg.gap, 0.5, 8) || !rail(Vg.lane, 2, 12) || !Number.isInteger(Vg.every) || !num(Vg.every, 1, 12)
    || !num(Vg.edge, 0, 12) || !rail(Vg.storeys, 1, 20) || !num(Vg.old, 0, 1) || !num(Vg.square, 0, 0.4) || !rail(Vg.hall, 6, 40))
    no('village is { plot: [lo, hi] 5–30 m, gap: [lo, hi] 0.5–8 m, lane: [lo, hi] 2–12 m, every: 1–12 plots, edge: 0–12 m, storeys: [lo, hi] 1–20, old: 0–1, square: 0–0.4, hall: [lo, hi] 6–40 m }');
  const ST = M.supertall;
  if (ST !== undefined && (!isObj(ST) || Object.keys(ST).some((k) => !['from', 'tiers', 'step', 'spire'].includes(k)) || !num(ST.from, 10, 200) || !Number.isInteger(ST.tiers) || !num(ST.tiers, 1, 6) || !num(ST.step, 0, 0.3) || !num(ST.spire, 0, 0.3)))
    no('supertall is { from: 10–200 storeys, tiers: 1–6, step: 0–0.3 (a tier\'s inset over its side), spire: 0–0.3 (over its height) }');
  const SBg = M.skybridge;
  if (SBg !== undefined && (!isObj(SBg) || Object.keys(SBg).some((k) => !['share', 'gap', 'levels', 'storeys', 'width'].includes(k)) || !num(SBg.share, 0, 1) || !rail(SBg.gap, 8, 80) || !rail(SBg.levels, 1, 4) || !rail(SBg.storeys, 1, 6) || !num(SBg.width, 4, 30)))
    no('skybridge is { share: 0–1, gap: [lo, hi] 8–80 m, levels: [lo, hi] 1–4, storeys: [lo, hi] 1–6, width: 4–30 m }');
  // (its landmarks, the library's: a few, each once)
  const LMs = M.landmarks;
  if (LMs !== undefined && (!Array.isArray(LMs) || LMs.length > 4 || new Set(LMs).size !== LMs.length || LMs.some((x) => !LANDMARK_IDS.includes(x))))
    no(`landmarks is a list of up to 4 of the library's, each once (${LANDMARK_IDS.join(', ')})`);
  // (its machi neighbourhoods, towns.js machiTowns: a region's vocabulary, a share of each ring's)
  if (M.machi !== undefined && M.machi !== false) {
    const Mc = M.machi, PIECES = ['M', 'T', 'H'];
    if (!isObj(Mc) || Object.keys(Mc).some((k) => !['region', 'share', 'pieces'].includes(k)) || !MACHI_REGIONS[Mc.region] || !isObj(Mc.share) || Object.keys(Mc.share).some((k) => !RING_IDS.includes(k)) || !Object.values(Mc.share).every((v) => num(v, 0, 1))
      || (Mc.pieces !== undefined && (!isObj(Mc.pieces) || Object.entries(Mc.pieces).some(([k, w]) => !RING_IDS.includes(k) || !isObj(w) || Object.keys(w).some((x) => !PIECES.includes(x)) || !Object.values(w).every((v) => num(v, 0, 100)) || !Object.values(w).some((v) => v > 0)))))
      no(`machi is false or { region: ${Object.keys(MACHI_REGIONS).join(', ')}, share: { core?, frame?, outskirts? } 0–1, pieces?: { <ring>: weights over M (contemporary), T (the old street), H (houses) } }`);
  }
  let grammar = resolveGrammar(M.grammar, 'geocity.grammar'), pattern = { id: M.outskirts, ...PATTERNS[M.outskirts] };
  // at game scale what a walker covers is compressed (checked to scale above, so a card holds either way)
  const k = PLAY[play];
  if (k) {
    const p = (v) => Math.round(v * k.pitch * 100) / 100, q = (v) => Math.round(v * k.depth * 100) / 100;
    M.extent = M.extent.map(p);
    M.water = { ...M.water, depth: p(M.water.depth) };
    M.arterials = { core: M.arterials.core.map(p), outer: M.arterials.outer.map(p), reach: p(M.arterials.reach) };
    M.rings = { core: p(M.rings.core), frame: p(M.rings.frame) };
    M.heights = { ...M.heights, corridor: { ...M.heights.corridor, depth: q(M.heights.corridor.depth) }, nodes: { ...M.heights.nodes, reach: p(M.heights.nodes.reach) } };
    M.green = { ...M.green, park: { ...M.green.park, least: Math.round(M.green.park.least * k.pitch * k.depth) } };
    M.streets = { ...M.streets, collector: p(M.streets.collector), school: Math.round(M.streets.school * k.pitch * k.depth) };
    if (hills) hills = { ...hills, span: p(hills.span) };
    grammar = grammarAtPlay(grammar, 'game');
    pattern = { ...pattern, block: { long: pattern.block.long.map(p), depth: pattern.block.depth.map(q) } };
  }
  // a subway line under one of its arterials (geocity/subway.js): an evocation's, as what is under it is
  const subway = spec.subway === undefined ? null : spec.subway === true ? {} : spec.subway;
  if (subway !== null) {
    if (!isObj(subway)) no(`subway is true or { ${SUBWAY_KEYS.join(', ')} } (every one optional)`);
    for (const k of Object.keys(subway)) if (!SUBWAY_KEYS.includes(k)) no(`subway.${k} is not a setting (${SUBWAY_KEYS.join(', ')})`);
    if (subway.along !== undefined && (typeof subway.along !== 'string' || !/^(spine|(ns|ew)(-spine|-[0-9]+))$/.test(subway.along))) no("subway.along names an arterial ('ns-2', 'ew-0'), or 'spine', 'ns-spine', 'ew-spine'");
    if (subway.stations !== undefined && !(Number.isInteger(subway.stations) && subway.stations >= 1 && subway.stations <= 4)) no('subway.stations is 1 to 4');
    const els = subway.elevation === undefined ? [] : Array.isArray(subway.elevation) ? subway.elevation : [subway.elevation];
    if (els.some((e) => !CITY_ELEVATIONS.includes(e)) || (Array.isArray(subway.elevation) && subway.elevation.length !== (subway.stations ?? 2))) no(`subway.elevation is ${CITY_ELEVATIONS.map((e) => `'${e}'`).join(' | ')}, or one a station (${subway.stations ?? 2}): a station in a cut is a stage's, not a city's`);
    if (subway.tunnels !== undefined && !['real', 'teleport'].includes(subway.tunnels)) no("subway.tunnels is 'real' (walked from one platform to the next) or 'teleport' (a stub out of each station, a warp to the next's platform, its arrival shown)");
    if (!['neighbourhood', 'segment', 'corridor'].includes(evoke)) no('subway is an evocation\'s (a neighbourhood, a corridor or a segment): it is walked, drawn at a building\'s detail');
  }
  // HOW ITS STREETS CLIMB: `profile` (its streets on profiles) and `slope` (the arterials that climb at their own grade)
  let profile = null, slope = null;
  if (spec.profile !== undefined && spec.profile !== false) {
    const p = spec.profile === true ? {} : spec.profile;
    if (!isObj(p)) no('profile is true (its streets on profiles: crossings level, each block graded between them) or { walkable?, curve? }');
    for (const k of Object.keys(p)) if (!['walkable', 'curve'].includes(k)) no(`profile.${k} is not a setting (walkable, curve)`);
    if (p.walkable !== undefined && !num(p.walkable, 0.05, 0.4)) no('profile.walkable is the steepest grade a street is walked at (rise over run), 0.05 to 0.4: past it, too steep to walk');
    if (p.curve !== undefined && !num(p.curve, 0, 60)) no('profile.curve is the metres a ramp eases in and out over at each crossing, 0 to 60');
    profile = { ...p };
  }
  if (spec.slope !== undefined) {
    const S = spec.slope;
    if (!isObj(S) || Object.keys(S).some((k) => k !== 'streets') || !isObj(S.streets) || !Object.keys(S.streets).length) no('slope is { streets: { \'ns-2\': 0.06, … } }: the arterials that climb and their grades (a metro\'s land itself falls by its `fall`)');
    for (const [id, g] of Object.entries(S.streets)) {
      if (!/^(ns|ew)-\d+$/.test(id)) no(`slope.streets '${id}' is an arterial's id ('ns-3', 'ew-1')`);
      if (!num(g, -0.4, 0.4)) no(`slope.streets.${id} is its grade, rise over run, −0.4 to 0.4`);
    }
    if (new Set(Object.keys(S.streets).map((id) => id.slice(0, 2))).size > 1) no('slope.streets name arterials along one axis (all ns-… or all ew-…): two that cross would set their crossing twice');
    slope = { streets: { ...S.streets } };
    if (!profile) profile = {};
  }
  // (BEAT PATROLS, `beat`: that many of the law's cars cruising its streets before anyone is wanted, flow.js; a carjack
  // within their sight is seen, gameworld/law.js)
  if (spec.beat !== undefined && !(Number.isInteger(spec.beat) && spec.beat >= 0 && spec.beat <= 6)) no('beat is 0 to 6: the patrol cars cruising its streets');
  // (its START, gameworld/levels.js geocityEnds: 'far', the hero set down at one end of the widest stretch between two of
  // its shops; unsaid, at the corner of the block it is evoked on)
  if (spec.start !== undefined && spec.start !== 'far') no("start is 'far': the hero set down at one end of the district's widest stretch between two shops");
  // (its GRASS, read by the page's land, worlds/world-scene.js: false, none grown; unsaid, grown)
  if (spec.grass !== undefined && spec.grass !== false) no('grass is false: its soft ground grows no grass (unsaid, it does)');
  return { metro: M, grammar, pattern, hills, evoke, play, geotowns, ...(under ? { under } : {}), ...(shops ? { shops } : {}), ...(spec.dump === true ? { dump: true } : {}), ...(spec.beat > 0 ? { beat: spec.beat } : {}), ...(spec.dock === true ? { dock: true } : {}), ...(museum ? { museum } : {}), ...(office ? { office } : {}), ...(cityhall ? { cityhall } : {}), ...(enter?.length ? { enter: [...enter] } : {}), ...(subway ? { subway } : {}), ...(spec.at !== undefined ? { at: spec.at } : {}), ...(spec.round > 1 ? { round: spec.round } : {}), ...(spec.junctions ? { junctions: spec.junctions } : {}), ...(spec.ramps ? { ramps: spec.ramps } : {}), ...(spec.suburbs ? { suburbs: spec.suburbs } : {}), ...(spec.along !== undefined ? { along: spec.along } : {}), ...(profile ? { profile } : {}), ...(slope ? { slope } : {}), ...(streetDetail ? { streetDetail } : {}), ...(streetSigns ? { streetSigns } : {}), ...(spec.streetArt ? { streetArt: true } : {}), ...(shopWalk ? { shopWalk } : {}) };
}

/**
 * THE GEOCITY'S BLOCK SEGMENTS — what each block of a metro is given to, by the ring it builds as, and how its ground is
 * shared out. A block segment is the unit inside a block, as the geotown's is; a new one is a card, not code.
 *
 *   the core and the frame are the geocity's own cards (CARDS): each its surfaces as shares of its block (every square
 *   metre once), its storeys read off the height field, and what stands on it:
 *     tower     podium and tower: a podium over most of the block, one tower or two on its corners rising past the
 *               block's median (the core's tail), a plaza at its foot, a service laneway and a parking ramp
 *     podium    a full block built to the walk at the block's median, offices over shops, a laneway behind
 *     square    the core's square: paved, planted round its edge, a kiosk or a pavilion, the streets round it lit
 *     midrise   the frame's perimeter block: mid-rise round a planted court, a laneway behind, a little parking
 *     slab      the frame's slab on its lawn (the tower in the park, the lower tall): a slab, lawn, its parking lot
 *     estate    an Asian metro's apartment estate (frame or outskirts): rows of slabs or point towers facing south, a
 *               row's sunlight apart from the next, parking and a play court between (estate.js), its own storeys
 *     village   a Chinese metro's urban village (frame or outskirts): its villagers' six- to ten-storey houses a
 *               hand's reach apart, lanes across them every few plots, a square and its ancestral hall at its middle
 *               (village.js), its own storeys
 *   an industrial neighbourhood of the outskirts (design.js `industry`) its own cards: a `works`, a `warehouse`,
 *   `storage`, a tank farm (`tanks`), and its `substation`, each drawn by industry.js
 *   and in any ring, a share of its blocks (the card's `lively`, LIVELY): a `construction` site (its building part risen,
 *   `progress` of its storeys), a surface `parking` lot, a `vacant` lot; and a share of its neighbourhoods (the metro's
 *   `civic`, CIVIC_SEGMENTS) a place of `worship` and a `cemetery`
 *   the outskirts are the geotown's own segments (geotown/pattern.js SEGMENTS: houses, main-street, edge, lowrise,
 *   apartments, school), their ground shared as the geotown lays it: read once from the geotown's own design of each
 *   (the town to scale for houses, an evoked segment for the rest), its streets left out, so an outskirts block keeps a
 *   geotown's measures (its `evokes` law, at the metro's grain)
 *
 *   SURFACES             the geocity's own block surfaces ({ read, soft }); a geotown surface keeps its own
 *   CARDS                the core's and frame's segments
 *   OUTSKIRTS_SEGMENTS   the geotown segments an outskirts block may be
 *   segmentShares(kind, P) → { <surface>: share } summing to 1 (P: the outskirts' geotown pattern)
 *   isSoft(surface)      whether a surface counts as green ground
 *
 * Pure; the geotown references are memoized per pattern and kind.
 */
import { SURFACES as TOWN_SURFACES } from '../geotown/pattern.js';
import { designGeotown } from '../geotown/design.js';

export const SURFACES = Object.freeze({
  podium: { read: 'a podium\'s footprint: shops and lobbies at the walk, its roof a terrace', soft: false },
  building: { read: 'a building\'s footprint, built to its lot\'s lines', soft: false },
  plaza: { read: 'a paved plaza at a building\'s foot or a square: granite, benches, a water feature', soft: false },
  planting: { read: 'the planted beds and lawns of a plaza or a square, its trees in them', soft: true },
  court: { read: 'a planted court inside a perimeter block: lawn, trees, a play corner', soft: true },
  lawn: { read: 'the lawn a slab stands on, trees across it', soft: true },
  laneway: { read: 'a service laneway behind a block: loading, bins, garage doors', soft: false },
  ramp: { read: 'a parking ramp down to the garage under a podium', soft: false },
  lot: { read: 'a surface parking lot', soft: false },
  site: { read: 'a construction site\'s ground: packed gravel and mud, its hoarding round it', soft: false },
  scrub: { read: 'a vacant lot\'s ground: scrub and weeds over old gravel, behind a temporary fence', soft: true },
  yard: { read: 'a works\' yard: concrete hardstanding, a truck court before its doors, oil-stained', soft: false },
  bund: { read: 'a tank farm\'s ground: gravel inside the low concrete walls that would hold a spill', soft: false },
  switchyard: { read: 'a substation\'s gravel inside its fence, its apparatus on it', soft: false },
  graves: { read: 'a cemetery\'s ground: lawn in rows of graves, gravel walks between them', soft: true },
});
export const isSoft = (s) => (SURFACES[s] ?? TOWN_SURFACES[s])?.soft === true || s === 'park' || s === 'margin';

export const CARDS = Object.freeze({
  tower: Object.freeze({ read: 'podium and tower: a podium over most of the block, a tower or two on its corners, a plaza at its foot, a laneway and a ramp', ring: 'core',
    surfaces: { podium: 0.62, plaza: 0.17, planting: 0.07, laneway: 0.1, ramp: 0.04 }, podium: [3, 6], towers: { second: 0.45, tail: 0.5, side: [26, 40] } }),
  podium: Object.freeze({ read: 'a full block built to the walk at its median, offices over shops, a laneway behind', ring: 'core',
    surfaces: { building: 0.8, laneway: 0.1, plaza: 0.06, planting: 0.04 } }),
  square: Object.freeze({ read: 'the core\'s square: paved, planted round its edge, a kiosk at its middle', ring: 'core',
    surfaces: { plaza: 0.62, planting: 0.34, building: 0.04 }, storeys: [1, 1] }),
  midrise: Object.freeze({ read: 'a perimeter block of mid-rise round a planted court, a laneway behind', ring: 'frame',
    surfaces: { building: 0.52, court: 0.3, laneway: 0.12, lot: 0.06 } }),
  slab: Object.freeze({ read: 'a slab on its lawn, the lower tall: lawn across the block, its parking lot beside it', ring: 'frame',
    surfaces: { building: 0.2, lawn: 0.5, lot: 0.22, plaza: 0.08 } }),
  // the Asian metros' (frame and outskirts): an apartment estate, its rows of slabs or towers facing south (estate.js),
  // its storeys its own rail (the metro's `estate`), not the ring's
  estate: Object.freeze({ read: 'an apartment estate: rows of residential slabs or point towers facing south, each row its sunlight apart from the next, parking along their north faces, a play court between, set back inside its fence', ring: 'frame',
    surfaces: { building: 0.22, lawn: 0.34, lot: 0.22, plaza: 0.12, planting: 0.1 } }),
  // (a Chinese metro's: an urban village, its handshake houses packed to their lanes (village.js), its storeys its own
  // rail (the metro's `village`))
  village: Object.freeze({ read: 'an urban village: its villagers\' six- to ten-storey houses, each a hand\'s reach from the next, shops at the foot of those on its lanes, lanes across them every few plots, a square and its ancestral hall at its middle', ring: 'frame',
    surfaces: { building: 0.64, plaza: 0.32, planting: 0.04 } }),
  // THE CITY CHANGING (any ring, a share of its blocks: the card's `lively`): a building going up, a lot of parked cars,
  // a lot waiting
  construction: Object.freeze({ read: 'a building going up: its core and its floors part risen, scaffolding on its faces, a tower crane, hoarding and fencing round it, barriers on the walk', ring: 'any',
    surfaces: { building: 0.5, site: 0.42, laneway: 0.08 }, progress: [0.2, 0.75] }),
  parking: Object.freeze({ read: 'a surface parking lot: its stalls in rows, cars in most, a strip of planting at its street', ring: 'any',
    surfaces: { lot: 0.9, planting: 0.1 }, storeys: [0, 0] }),
  vacant: Object.freeze({ read: 'a vacant lot: scrub over old gravel behind a temporary fence', ring: 'any',
    surfaces: { scrub: 1 }, storeys: [0, 0] }),
  // THE PLACES A CITY KEEPS (any ring, a share of its neighbourhoods: the metro's `civic`, blocks.js): a place of worship
  // on its forecourt and its lawn, a cemetery in its rows
  worship: Object.freeze({ read: 'a place of worship: a church, a mosque or a temple (the city library\'s, its faith\'s) on a paved forecourt, a lawn and trees round it, a railing at its streets', ring: 'any',
    surfaces: { building: 0.3, plaza: 0.25, planting: 0.45 }, storeys: [1, 1] }),
  cemetery: Object.freeze({ read: 'a cemetery: headstones in rows on its lawn, gravel walks between them, a chapel at its gate, trees along its walks, a wall or a railing round it', ring: 'any',
    surfaces: { graves: 0.82, plaza: 0.08, building: 0.02, planting: 0.08 }, storeys: [1, 1] }),
  // INDUSTRY (an industrial neighbourhood of the outskirts, design.js; drawn by industry.js): a works, a warehouse,
  // storage, a tank farm, and its substation (one in each, the block its line comes in to)
  works: Object.freeze({ read: 'a works: its hall of corrugated steel under a low gable, a lantern along its ridge, its office at its front in block, roller doors on its yard, trucks, a chimney on some, containers out back', ring: 'industry',
    surfaces: { building: 0.5, yard: 0.44, planting: 0.06 }, storeys: [1, 1] }),
  warehouse: Object.freeze({ read: 'a warehouse: a long clad box, its docks down one side under a canopy, trucks backed in, a truck court and its people\'s lot', ring: 'industry',
    surfaces: { building: 0.55, yard: 0.4, planting: 0.05 }, storeys: [1, 1] }),
  storage: Object.freeze({ read: 'storage: shipping containers stacked in rows two to four high, a bank of silos and its headhouse on some, a gatehouse', ring: 'industry',
    surfaces: { yard: 0.9, building: 0.05, planting: 0.05 }, storeys: [1, 1] }),
  tanks: Object.freeze({ read: 'a tank farm: storage tanks in bunded rows, a pipe rack down its middle, gas spheres at its end or a gasholder in its frame', ring: 'industry',
    surfaces: { bund: 0.8, yard: 0.15, planting: 0.05 }, storeys: [1, 1] }),
  substation: Object.freeze({ read: 'a substation: outdoor transformers in a row, a gantry over each bay, breakers between, its control house in block, fenced; a line on pylons in from the country', ring: 'industry',
    surfaces: { switchyard: 0.88, building: 0.06, planting: 0.06 }, storeys: [1, 1] }),
});
export const INDUSTRY_SEGMENTS = Object.freeze(['works', 'warehouse', 'storage', 'tanks', 'substation']);
export const LIVELY = Object.freeze(['construction', 'parking', 'vacant']);
export const CIVIC_SEGMENTS = Object.freeze(['worship', 'cemetery']);
export const CARD_IDS = Object.freeze(Object.keys(CARDS));
export const OUTSKIRTS_SEGMENTS = Object.freeze(['houses', 'main-street', 'edge', 'lowrise', 'apartments', 'school', 'garden']);
// a geotown segment's streets (its block's ground is the rest)
const STREET_SURFACES = new Set(['road', 'verge', 'walk', 'furnish', 'parking']);

const MEMO = new Map();
/** A segment's ground as shares of its block. */
export function segmentShares(kind, P) {
  if (CARDS[kind]) return CARDS[kind].surfaces;
  if (kind === 'park') return { park: 1 };
  if (!OUTSKIRTS_SEGMENTS.includes(kind)) throw new Error(`geocity: '${kind}' is not a block segment (${[...CARD_IDS, ...OUTSKIRTS_SEGMENTS, 'park'].join(', ')})`);
  const key = `${P.id}|${kind}`;
  let out = MEMO.get(key);
  if (!out) {
    // houses from the town to scale, the rest from an evoked segment of its kind: the geotown's own ledger, its streets out
    const pattern = P.id.endsWith('+') ? undefined : P.id;
    const d = designGeotown(kind === 'houses' ? { evoke: 'metro', grid: [2, 2], hills: false, ...(pattern ? { pattern } : {}) } : { segment: kind, hills: false, ...(pattern ? { pattern } : {}) }, { seed: 1 });
    const rows = Object.entries(d.ledger.town).filter(([k, v]) => v > 0 && !STREET_SURFACES.has(k)), sum = rows.reduce((s, [, v]) => s + v, 0);
    out = Object.freeze(Object.fromEntries(rows.map(([k, v]) => [k, Math.round((v / sum) * 1e4) / 1e4])));
    MEMO.set(key, out);
  }
  return out;
}

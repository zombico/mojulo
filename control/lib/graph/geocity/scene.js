/**
 * THE GEOCITY, BUILT — the geocube kind's `show: 'geocity'`: a metro's map (design.js) stood on the cube's own land at its
 * hour, as massing: every block's buildings by its segment, every street keeping the land's grade, under a face budget.
 * The whole metro at once (a skyline seen from its water, a street walked from its seat); a neighbourhood at a building's
 * detail is an evocation's (later).
 *
 *   water      a plane along each shore, under the land's lowest, out to the horizon
 *   streets    the arterials (a road between two walks, a kerb over it, an east-west one over a crossing, or the road winning
 *              at every crossing where `junctions: 'road'`), each
 *              neighbourhood's ground under its blocks on the streets' ground (its collectors and locals), a walk round
 *              every block, all draped on the land in cells along them
 *   blocks     each a PAD in TERRACES along its long side, each terrace level over the walk at its highest corner, a
 *              retaining face where it stands over its walk or the terrace below it; a park's pad its lawn, the city
 *              park the land as it lies
 *   buildings  by segment, on their terrace: a tower block's podium and its towers, a podium block, a square's lawn and
 *              kiosk, a mid-rise ring round its court, a slab on its lawn; in the outskirts semi pairs under gables to
 *              the street in two rows back to back, an edge's or a main street's shops along its street, low-rises, a
 *              walk-up, a school and its field. Glass in the core, stone and brick outward (its grammar's skins)
 *   backs      (an evocation's neighbourhoods, backs.js) behind each outskirts row its back lands from the geotown's
 *              primitives: a yard behind each house and the fences between, a shop row's service yard, a low-rise's lot;
 *              a block's park its paths, playground, pavilion, benches and trees; a vacant lot's young trees; a school
 *              field's pitch. A house is three storeys at most
 *   night      past dusk each tall wall's floors lit in runs (the grammar's share), panes no light shades: the room's own
 *   evoked     an evocation (metro.js EVOKES, design.js `evoked`): its blocks at a building's detail, each core and frame
 *              mass a lot the facade pipeline wears (city/plan/facades.js skinLot: curtainwall, punched stone, brick,
 *              a tower's shape; its windows lit at night on the facades' own grids, night.js), brought back from its
 *              units to metres; the neighbourhoods round them as massing; the rest of the metro its skyline (each
 *              neighbourhood one coarse drape, its tall buildings, its low fabric a flat mass along each long side).
 *              Seen first from over what it evokes and from its own street, where its walk starts
 *
 *   GEOCITY_KEYS              the settings of the geocube kind's geocity
 *   GEOCITY_FACES             the face budget a geocity is held to (a law, advice)
 *   assembleGeocityScene(m, ctx) → the payload: faces, cameras, sky and haze, the walk and a route round the block
 *                                  nearest the seat (the dummy's), its colliders, and `geocity`: the metro, its counts,
 *                                  its ledger, its laws, its neighbourhoods and its region graph (a Quest Open World's)
 *
 *   under      (`under`) the evoked podiums walked into from their plazas, each a lobby and a concourse under it
 *              (geocity/podium.js), and the passages under the streets between their concourses (lib/graph/network, its
 *              `passage` section: straight across a street, or a dog-leg where two concourses do not face each other):
 *              the facades cut at each door, the ground cut round each inside and along each passage under its blocks,
 *              their lights, a `building` anchor a podium (its ways through and out) and a `tunnel` anchor a passage,
 *              cameras into the nearest lobby, along its concourse, down the first passage and over the food court, the
 *              network's laws; dressed (geocity/dress.js): shopfronts along the concourses, a sign over each way out in
 *              its route's colour (a stripe down each passage's floor in it), a food court in the hub
 *   held       every mass a walker can reach in a box (`colliders`, { min, max, of: '<block>:<group>' }): each mass of a
 *              neighbourhood built at block scale, each evoked lot, each composed geotown's houses in the metro's frame
 *              (a block town's cut to its block); the skyline's backdrop and a far town none. The walk-clear law: the
 *              dummy's route and the walk's spawn in no box
 *
 * Metres, the design's frame (x east, y north, z up). Pure; seeded dice only.
 */
import { WALKINS, pickWalkins } from './walkins.js';
import { suburbsOf } from './suburbs.js';
import { MUSEUM, pickMuseum } from './museum.js';
import { readCone } from '../scene/channels/view-cone.js';
import { designGeocity } from './design.js';
import { readGeocube, geocubeReadout } from '../era/geocube.js';
import { readPaint, cubeLookSpec, lookLight, hourSky, CITY_HAZE } from '../city/plan/look.js';
import { shadeHex, hexToRgb, rgbToHex } from '../polygonizer/vexar.js';
import { streamOf, strHash } from '../city/plan/dice.js';
import { CITY_METERS_PER_UNIT } from '../city/fractal-city.js';
import { skinLot } from '../city/plan/facades.js';
import { CON_ARCHETYPES, CON_ODM, assembleMachine } from '../construction-shelf/index.js';
import { lowerAssemblerFaces } from '../worlds/workbench-assembler.js';
import { nightFaces } from '../city/plan/night.js';
import { ORGANIC_SHAPES } from '../city/plan/organic.js';
import { assembleBoxCityScene } from '../scene/scene-css3d.js';
import { kitTemplates, polishedKitTemplates } from './kit.js';
import { labelGeoSigns, selectGeoPolish, splitGeoRepeat } from './street-detail.js';
import { geoThresholdLight } from './threshold-light.js';
import { planStreetwalls, streetwallRepeats } from './streetwalls.js';
import { collectShops, shopWalkRepeats } from './shop-walk.js';
import { frontageTemplates, polishedFrontTemplate, frontsOf, wallsOf, shopBays, shopRise, entriesOf, FRONTAGE, FACINGS } from './frontage.js';
import { SLOT, slotOf, storeSlot, tenantOf } from '../retail/store-slot.js';
import { parkCar, carRepeats, carModel } from '../geotown/cars.js';
import { civilianFleet, fleetOf, pickOf, YARDS } from './fleets.js';
import { flowOf, flowLaws, FLOW_LOD } from './flow.js';
import { industryTemplates, industrialPlan, INDUSTRY_FAR, PYLON, INDUSTRY_FINISHES, finishOf } from './industry.js';
import { INDUSTRY_SEGMENTS, CIVIC_SEGMENTS } from './segments.js';
import { sixesOf, crowdOf, CROWDS, SIX, SIX_WALK } from './crowd.js';
import { streetArt } from './street-art.js';
import { SLAB, underDeck, aboveDeck } from './highway-structure.js';
import { highwayDetail } from './highway-detail.js';
import { highwayGuides } from './highway-guides.js';
import { HIGHWAY, deckAt, RAMP, returnsAt } from './highways.js';
import { WATERFRONT, WATERFRONT_PAINT, frameOf, waterfrontTemplates, shoreAt } from './waterfront.js';
import { rooftopTemplates, rooftopPlan, lotRoofPlan, beaconsOf, BEACON, ROOFTOP } from './rooftop.js';
import { assembleGeotownScene, coloursOf as townColoursOf } from '../geotown/scene.js';
import { readCrowns } from '../form/flora-read.js';
import { PATTERNS } from '../geotown/pattern.js';
import { outskirtsLook, OUTSKIRTS_LOOK } from './register.js';
import { SPECIES } from '../vegetation/species.js';
import { rowYards, shopYards, residentsLot, blockPark, schoolPitch, volunteers } from './backs.js';
import { drawnGround, settleStamps, settleTrees, settleVehicles, SETTLE } from './settle.js';
import { materialContext, wordTile, MATERIAL_WORD_IDS } from '../era/arch-style.js';
import { dressTownFace } from '../era/town-dress.js';
import { plantPool, plantRepeats } from '../vegetation/pool.js';
import { litFactor } from '../polygonizer/vexar.js';
import { podiumFit, podiumInside, portsHold, cutFace, groundLess, wallLess, PODIUM } from './podium.js';
import { networkEdges, pathOf } from '../network/edges.js';
import { passageOf } from '../network/passage.js';
import { networkLaws } from '../network/laws.js';
import { readSection } from '../network/sections.js';
import { dressUnder, ROUTES } from './dress.js';
import { subwayUnder, subwayPlan, withGeocitySubwayLevel } from './subway.js';
import { registerLevelKind } from '../structure/level.js';
import { streetcarFaces, STREETCAR, STREETCAR_MODEL, streetcarPool } from './streetcar.js';
import { sunLitFaces, skyAt } from '../form/sun-light.js';
import { TOWN_GLOSS, glazed } from '../form/town-gloss.js';
import { sacredMass, landmarkMass, SACRED } from '../city/plan/landmarks.js';
import { estateOf, ESTATE } from './estate.js';
import { villageOf, VILLAGE } from './village.js';
import { cubeLight } from '../era/cube-light.js';
import { makeSunShadow } from '../era/sun.js';
import { readHour } from '../era/geocube-hours.js';
import { unlift } from '../matte-paint/detail.js';

// A DUMP's figures (m) and colours: its hall's width and depth at most, inset from the lot's edges with an apron before it,
// its walls' thickness, its clear height and its roof's depth; corrugated walls, a dark roof, a concrete apron
export const DUMP = Object.freeze({ lot: 40, width: 46, depth: 30, inset: 4, apronDepth: 14, wall: 0.4, height: 7.5, roofDepth: 0.6, walls: '#8d9398', roof: '#55595e', apron: '#a7a59f' });
export const GEOCITY_KEYS = Object.freeze(['kind', 'cube', 'show', 'title', 'seed', 'hour', 'clouds', 'geocity', 'walk', 'shadows', 'occlusion', 'light', 'cone', 'air', 'sea', 'level', 'game',
  // (what plays in it: the world reads these, worlds/world-scene.js; a city with nobody in it reads none)
  'entities', 'camera', 'pilot', 'play', 'destruction', 'matter', 'scars', 'wind',
  // (its traffic: on unless `flow: false`, flow.js)
  'flow', 'crowns']);
// destructible physics (`destruction: 'physical'`, rupa/): the buildings within RING metres of where the walk starts, the
// nearest RING_MAX of them, are handed over as blocks (rupa/shell-blocks.js: walls and a roof); the rest stay massing
export const RING = 100, RING_MAX = 24;
// (a mass with no finish of its own: a glass tower and a skyline slab stand on concrete frames)
const RING_WORD = Object.freeze({ 'geocity:tower': 'concrete', 'geocity:low': 'concrete' });
export const GEOCITY_FACES = 200000;
// the section its passages under the streets are built to (network/sections.js)
const SECTION = readSection('passage');
// the cells streets and grounds are draped on the land in (m), a kerb's height, a sidewalk round a block, a terrace's
// most step to the next
const CELL = 40, KERB = 0.15, WALK = 2.4, STEP = 1.2;
// a neighbourhood's walks: an outskirts one's wide enough for its sidewalk trees' boxes (TREE.walk), the city's else
const walkOf = (r) => (r.builds === 'outskirts' ? TREE.walk : WALK);
// an outskirts house: its depth, its front yard; a storey; a shop's depth (a house's frontage, the gap between houses and
// the most storeys it stands are its register's, register.js: a house is a house, whatever its corridor lifts the
// block's others to)
// (SETBACK a house's front yard, m; FRONTS the yards the outskirts' flats keep before their walks: a low-rise's and a
// walk-up's, a short lawn and the building on its street, its lot behind)
const HOUSE_D = 12, SETBACK = 3.5, STOREY = 3, SHOP_D = 14;
const FRONTS = Object.freeze({ lowrise: 4, apartments: 4 });
// the skyline's ground cells (m); what it draws of a neighbourhood (its tall buildings); what a block at detail wears
// facades on (the core's and the frame's: an outskirts block keeps its massing until it is a geotown's)
// the street's kit: drawn within NEAR metres of the camera (the page's near repeats), a lamp every LAMP metres along a
// (read by the seventh generation, ctx.form) the metro's soft ground the form's land draws and grows its grass on: its
// parks, its medians' lawns, the green round its towns, its lawned pads (the paved, the lots, the sites and the scrub stay
// paint, as a geotown's paving does)
// (and its vacant lots' scrub, its school fields, its courts' and squares' planting: grass too, never a flat paint beside
// the form's lawns)
export const FORM_GROUND = Object.freeze(['geocity:park', 'geocity:median', 'geocity:margin', 'geocity:pad', 'geocity:scrub', 'geocity:field', 'geocity:court', 'geocity:planting']);
/** The PLANTS a form read grows (form/flora-read.js): the metro's street trees, each its species at its height, and its
 *  composed towns' (their trees, bushes and shrubs moved into the metro's frame; a block town's those on its block, its
 *  bushes' kinds merged into one list), with the ground every trunk and claim takes from the grass. */
/** Each arterial's MOUTHS: where a neighbourhood's own street runs out to it, the street's carriageway across the
 *  arterial's walk on that side, and each alley's (blocks.js) that runs out to one. → Map<line id, [{ side: ±1 (the side
 *  of the line the street comes from), lo, hi, alley? }]>. */
export function mouthsOf(d) {
  const out = new Map();
  for (const r of d.regions) {
    if (r.park) continue;
    const W0 = walkOf(r);
    for (const st of r.streets ?? []) for (const [a, b] of st.runs ?? []) {
      for (const [end, s] of [[a, st.axis === 'ns' ? 's' : 'w'], [b, st.axis === 'ns' ? 'n' : 'e']]) {
        const sd = r.sides[s];
        if (sd?.kind !== 'arterial') continue;
        const edge = st.axis === 'ns' ? (s === 's' ? r.rect[1] : r.rect[3]) : (s === 'w' ? r.rect[0] : r.rect[2]);
        if (Math.abs(end - edge) > 0.5) continue;
        const half = st.w / 2 - W0;
        if (!out.has(sd.street)) out.set(sd.street, []);
        out.get(sd.street).push({ side: s === 's' || s === 'w' ? 1 : -1, lo: r5(st.at - half), hi: r5(st.at + half) });
      }
    }
    // (and its alleys where one runs out to an arterial, blocks.js: the alley's width)
    for (const al of r.alleys ?? []) al.ends.forEach((k, e) => {
      const s = al.axis === 'ew' ? (e ? 'e' : 'w') : (e ? 'n' : 's'), sd = r.sides[s];
      if (k !== 'arterial' || sd?.kind !== 'arterial') return;
      if (!out.has(sd.street)) out.set(sd.street, []);
      out.get(sd.street).push({ side: s === 's' || s === 'w' ? 1 : -1, lo: r5(al.at - al.w / 2), hi: r5(al.at + al.w / 2), alley: true });
    });
  }
  return out;
}

function metroPlants(trees, towns, own = []) {
  const T = [], B = [], Sh = [], clear = [], kinds = [], kindKey = new Map();
  for (const sp of [...trees.keys()].sort()) for (const t of trees.get(sp)) T.push({ x: t.x, y: t.y, z: r5(t.z0 - 0.15), h: t.height, kind: -1, cluster: T.length, species: sp, ...(t.toward !== undefined ? { toward: t.toward } : {}), ...(t.young ? { young: true } : {}) });
  // (the street trees' trunks claim their ground; a town's claims come with it)
  const street = T.map((t) => [t.x, t.y, 0.6]);
  for (const { p, at, keep } of towns) {
    const ok = (q) => !keep || keep(q.x, q.y), mv = (q) => ({ ...q, x: r5(q.x + at[0]), y: r5(q.y + at[1]) });
    for (const t of (p.trees ?? []).filter(ok)) T.push({ ...mv(t), cluster: T.length });
    // (a bush's kind its town's: the merged list's index for it)
    const remap = (p.bushKinds ?? []).map((k) => { const key = JSON.stringify(k); if (!kindKey.has(key)) { kindKey.set(key, kinds.length); kinds.push(k); } return kindKey.get(key); });
    for (const b of (p.bushes ?? []).filter(ok)) B.push({ ...mv(b), kind: remap[b.kind] ?? b.kind });
    for (const q of (p.shrubs ?? []).filter(ok)) Sh.push(mv(q));
    for (const c of (p.clear ?? []).filter(([x, y]) => !keep || keep(x, y))) clear.push([r5(c[0] + at[0]), r5(c[1] + at[1]), c[2]]);
  }
  if (!T.length && !B.length && !Sh.length) return null;
  return { form: 'blob', kinds: null, bushKinds: kinds.length ? kinds : null, trees: T, bushes: B, shrubs: Sh, clear: [...street, ...clear, ...own] };
}
// (the town-seams law: a composed town's ground and the metro's round it, read this far either side of its outline,
// within this: a kerb's height and the drapes' cells)
export const TOWN_SEAM = Object.freeze({ probe: 0.6, tol: 0.3 });
const STREET_LEVEL = /^geotown:(road|walk|verge|furnish|lane|margin)$/;
// kerb (the metro's stride, fractal-city.js METRO_LAMP_STEP), a streetcar's poles every POLE
const NEAR = 320, LAMP = 31, POLE = 35;
// the frontage's eyes: the cameras within this many metres of the ground (a person's, not a bird's)
const FRONT_EYE = 25;
// (a detailed lot's ground floor stood this proud of its facade's plane, before its piers)
// a city hall's banners (its civic front the museum's: museum.js MUSEUM), the city's own colours
const CITYHALL_BANNERS = Object.freeze(['#1f3f6e', '#c9a227']);
const FRONT_PROUD = 0.35;
// the frontage's paints: a building's window frames and balcony rails, its shops' frames, signs and awnings, its doors
const FRONT_PAINT = Object.freeze({
  frame: ['#efe9dd', '#e4ddcf', '#f4f1ea', '#d2c8b4', '#8a8f94', '#4a5547'],
  shop: ['#1f3a2c', '#262626', '#5b1f24', '#6b4a2e', '#1e2f4a', '#ece6d8', '#3d5a4a'],
  sign: ['#b8322a', '#f2c14e', '#2c5f8a', '#1d1d1d', '#ece6d8', '#3c7a4f', '#8a3d6b', '#d9792b'],
  awning: ['#9c2b27', '#245b3a', '#1f3f6a', '#d9cfb8', '#2b2b2b', '#c46a2b', '#6a2c4f'],
  door: ['#5a3a22', '#1f1f1f', '#7d2a24', '#22384f', '#2f4a33', '#6e6a62'],
  rail: ['#2b2b2b', '#e8e4dc', '#3a3f45'],
});
// the furniture's strides (m): a hydrant, a bench and its bike rings, a residential street's hydro poles
const HYDRANT = 90, BENCH = 70, HYDRO = 38;
// A CITY AT NIGHT: its moonlight's ambient and its key dimmed by these shares (its lit things, windows, shops, lamps, its
// own); its lamps' light (the metro's `lamps` its own colour), the pool each lays on the ground (its half width, an
// alley lamp's, how strong at its middle), its head's glow, an alley lamp's stride along it (m)
const NIGHT_CITY = Object.freeze({ ambient: 0.5, moon: 0.6, lamps: '#ffd08a', pool: Object.freeze({ r: 7, alley: 4.5, alpha: 0.42 }), glow: '0 0 26px 8px rgba(255,214,150,0.9)', alleyLamp: 14 });
// a DOWNTOWN street's dress (downtownStreet): its centre line's stride (a 3 m dash in it), a parking bay's length and how
// far in from the kerb a car stands, the share of bays taken, how far clear of a crossing it parks, its trees' stride
const DOWNTOWN = Object.freeze({ dash: 9, bay: 6.4, park: 1.15, parked: 0.72, clear: 11, tree: 13,
  // (its life, on its own dice: a manhole's stride down its middle (m), the share of bays with a stain, of its ends with a
  // utility cabinet, a mailbox, a vendor's cart)
  life: Object.freeze({ manhole: 34, stain: 0.3, cabinet: 0.6, mailbox: 0.45, cart: 0.25 }),
  // (its WORK ZONES: the share of streets with one, of arterial runs; the bays it keeps clear either side of its vehicle
  // (m); the cones of its taper, how far ahead it starts (m), a cone's stride along the lane's edge and how far past (m);
  // the share of crews in the city's works vehicles, the rest delivering)
  works: Object.freeze({ share: 0.3, arterial: 0.18, reach: 12, taper: 6, lead: 20, cone: 2.4, past: 9, utility: 0.75 }) });
// an ALLEY's dress (alleyDress): its dumpsters' first and stride (m, a stride's jitter its own), the share with bags by
// them, its stains' stride, its wires' stride and their height over it (m), the share of alleys with a car stood in them
const ALLEY = Object.freeze({ dumpster: Object.freeze([5, 12]), bags: 0.6, stain: 6, wire: 9, wireZ: Object.freeze([6.5, 8.5]), car: 0.45 });
// the ground and the masses in their material words (era/arch-style.js MATERIAL_WORDS), laid as tiles (texel × light):
// a floor's on a face that lies flat, a wall's on an upright one; each word's seed its own
const FINISHES = Object.freeze({
  'geocity:road': ['asphalt', 'floor'], 'geocity:walk': ['pavement', 'floor'], 'geocity:paving': ['flags', 'floor'], 'geocity:streetcar-row': ['setts', 'floor'],
  'geocity:platform': ['pavement', 'floor'], 'geocity:site': ['gravel', 'floor'], 'geocity:gravel': ['gravel', 'floor'], 'geocity:worship': ['sawn-stone', 'wall'], 'geocity:monument': ['sawn-stone', 'wall'], 'geocity:lot': ['asphalt', 'floor'], 'geocity:retain': ['sawn-stone', 'wall'], 'geocity:house': ['wire-brick', 'wall'], 'geocity:shops': ['wire-brick', 'wall'],
  'geocity:avenue': ['wire-brick', 'wall'], 'geocity:midrise': ['wire-brick', 'wall'], 'geocity:lowrise': ['wire-brick', 'wall'], 'geocity:walkup': ['wire-brick', 'wall'],
  'geocity:school': ['wire-brick', 'wall'], 'geocity:podium': ['sawn-stone', 'wall'], 'geocity:slab': ['precast', 'wall'],
  // (the sheds and halls of its yards and its industry: corrugated steel, cladding, block, standing-seam roofs; their
  // grounds concrete and gravel)
  'geocity:shed': ['corrugated', 'wall'], 'geocity:shed:roof': ['standing-seam', 'floor'], 'geocity:station': ['wire-brick', 'wall'],
  'geocity:works': ['corrugated', 'wall'], 'geocity:works:roof': ['standing-seam', 'floor'], 'geocity:warehouse': ['cladding', 'wall'],
  'geocity:warehouse:roof': ['membrane', 'floor'], 'geocity:control': ['cmu', 'wall'], 'geocity:yard': ['hardstanding', 'floor'],
  'geocity:bund': ['gravel', 'floor'], 'geocity:switchyard': ['ballast', 'floor'], 'geocity:bund-wall': ['concrete', 'wall'],
  // (its back lands, backs.js: a park's gravel paths, a service yard's asphalt, a patio's flags, a deck's boards)
  'geocity:back-park-path': ['gravel', 'floor'], 'geocity:back-lane': ['asphalt', 'floor'], 'geocity:back-paving': ['flags', 'floor'], 'geocity:back-deck': ['decking', 'floor'],
  // (its highways' decks: asphalt over concrete, highways.js)
  'geocity:highway': ['asphalt', 'floor'], 'geocity:highway-side': ['concrete', 'wall'],
  // (its waterfront, waterfront.js: granite quays, concrete walls, timber decks, a promenade, rocks, sand)
  'geocity:quay': ['granite', 'floor'], 'geocity:quay-wall': ['concrete', 'wall'], 'geocity:deck': ['decking', 'floor'],
  'geocity:promenade': ['pavement', 'floor'], 'geocity:riprap': ['armour-stone', 'floor'], 'geocity:sand': ['sand', 'floor'],
  // (a marina's and a pier's quay wall steel sheet piling)
  'geocity:quay-wall-steel': ['sheet-pile', 'wall'],
  // (each industrial family's variants, industry.js INDUSTRY_FINISHES: its wall's word and its roof's)
  ...Object.fromEntries(Object.entries(INDUSTRY_FINISHES).flatMap(([fam, vs]) => Object.entries(vs).flatMap(([v, [w, r]]) => [[`geocity:${fam}-${v}`, [w, 'wall']], [`geocity:${fam}-${v}:roof`, [r, 'floor']]]))),
});
// an industrial block's ground: a works' concrete, a tank farm's and a switchyard's gravel
const IND_GROUND = Object.freeze({ works: ['geocity:yard', '#a29f97'], warehouse: ['geocity:yard', '#a29f97'], storage: ['geocity:yard', '#a29f97'], tanks: ['geocity:bund', '#938e82'], substation: ['geocity:switchyard', '#8f8a7f'] });
// a glass tower's sheen: the specular channel's strength and power (scene/channels/specular.js)
const GLASS_SPEC = Object.freeze([0.55, 48]);
// street trees: a pit's stride along a close-built arterial, a verge's along an outskirts street (their species the
// register's, register.js: the streetcar suburb's residential street a mix, maples the most, flowering cherries and
// slender birches among them), the height they are grown to (m), the detail their template keeps and its faces' budget
// (`young`: with realistic crowns, the share of its street and park trees recently planted, drawn in the plain crown at
// `height` m, airy as a sapling's; a vacant lot's self-sown trees all young)
// (`kerb`: how far behind the kerb, on the walk, an outskirts street's tree stands, m; `corner`: how far past a crossing
// street's walks it keeps, for the corner's sight lines, m; `sidewalk`: a SIDEWALK TREE's, one on a walk or in a pit:
// a small street tree, flowering cherries, birches and maples at `height` m, never a park's or a yard's giant; `walk`:
// an outskirts street's walk, wider than the city's (WALK) to hold its trees' boxes and a clear way past them)
// (the street trees' species, and a sidewalk tree's, its outskirts' register's: register.js OUTSKIRTS_LOOK.trees)
const TREE = Object.freeze({ pit: 12, verge: 11, kerb: 0.9, corner: 5, walk: 3.2, sidewalk: Object.freeze({ species: ['cherry', 'cherry', 'birch', 'maple'], height: Object.freeze([6, 10]) }), height: [12, 17], level: 'L1', budget: 400000, raise: 0.42,
  young: Object.freeze({ share: 0.35, height: Object.freeze([5, 8]) }) });
// a garden-apartment block's bars (m): their least length along a side, the gap between them, their depth, their setback
// behind their lawn, the block's ends kept clear, their storeys (two or three)
// a complex's front (a low-rise's, a walk-up's, a garden block's): its paths' width and their lift over the lawn, the
// fence's sections and how far inside the block's edge it stands, its ends kept clear, a gate's width, the least run
const COMPLEX_FENCE = Object.freeze({ path: 1.5, lift: 0.04, run: 2.5, in: 0.3, end: 1.5, gate: 1.6, least: 0.8 });
const GARDEN_APT = Object.freeze({ long: 40, gap: 9, depth: 12, setback: 4.5, end: 6, storeys: Object.freeze([2, 3]) });
const FAR_CELL = 160, TALL = Object.freeze(['tower', 'podium', 'midrise', 'slab', 'estate', 'village']), DETAILED = Object.freeze(['tower', 'podium', 'midrise', 'slab', 'estate', 'village']);
// THE PLACES A CITY KEEPS (segments.js `worship`, `cemetery`; a whole neighbourhood's park): a faith's building at a
// neighbourhood's size (its footprint, m: `long` from its front, `wide` across; its massing's walls and roof seen from
// afar; `steps` the forecourt an inner city's lot keeps at its walk, m), a cemetery's measures (its sections between cross walks, its rows and a grave's stride along one, m; the share
// of plots empty, crosses, ledgers; its chapel's footprint, across and along), a city park's (its promenades' width,
// its round's half, its obelisk's height, m)
const WORSHIP = Object.freeze({ steps: 4, church: Object.freeze({ long: 34, wide: 17, walls: '#cdbfa6', roof: '#5d5f63' }), mosque: Object.freeze({ long: 26, wide: 26, walls: '#e8e0cf', roof: '#9fb3b0' }), temple: Object.freeze({ long: 20, wide: 20, walls: '#b8443a', roof: '#3d4a44' }) });
// (an urban machi seen from afar, towns.js machiTowns: its lots' buildings as a city's concrete, a type's height over a
// house's where it stands taller)
const URBAN_FAR = Object.freeze({ walls: Object.freeze(['#c9c4b8', '#b5b1a8', '#d6d1c4', '#a9a59c', '#c2b8a4', '#bcc0c0']), roof: '#6a6d70',
  tall: Object.freeze({ mansion: 2.6, apato: 1.1, villa: 1.5, sangga: 1.4, zijian: 1.5, toutiancuo: 1.5, tukthaew: 1.4, nhaong: 1.7, shoplot: 1.2, qilou: 1.4 }) });
// (an urban village's ancestral hall, village.js: its walls of grey brick, its roof's tiles, its eave and ridge over its
// ground (m))
const HALL = Object.freeze({ walls: '#8e8a82', roof: '#454a4c', eave: 5.5, ridge: 8.5 });
const CEMETERY = Object.freeze({ section: 28, row: 2.7, grave: 1.4, gap: 0.12, cross: 0.12, ledger: 0.14, chapel: Object.freeze([8, 12]) });
const CITY_PARK = Object.freeze({ promenade: 6, round: 11, obelisk: 16 });
// (a place's front: the side it faces its arterial on, else its street, else its south; each side's walk-ward way)
const SIDE_OF = Object.freeze({ s: [0, -1], n: [0, 1], w: [-1, 0], e: [1, 0] });
const frontSide = (b) => ['s', 'n', 'w', 'e'].find((k) => b.sides?.[k]?.kind === 'arterial') ?? ['s', 'n', 'w', 'e'].find((k) => b.sides?.[k]?.kind === 'street') ?? 's';

const r5 = (v) => Math.round(v * 1e5) / 1e5 + 0;
const P3 = (p) => p.map(r5);
/** A rectangle [x0, y0, x1, y1] less another: the strips of it round the other (none where it covers it). */
function rectLess(q, c) {
  const [x0, y0, x1, y1] = q, a0 = Math.max(x0, c[0]), b0 = Math.max(y0, c[1]), a1 = Math.min(x1, c[2]), b1 = Math.min(y1, c[3]);
  if (a1 <= a0 || b1 <= b0) return [q];
  return [[x0, y0, a0, y1], [a1, y0, x1, y1], [a0, y0, a1, b0], [a0, b1, a1, y1]].filter((r) => r[2] - r[0] > 1e-3 && r[3] - r[1] > 1e-3);
}
const newell = (c) => { const n = [0, 0, 0]; for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); } const l = Math.hypot(...n) || 1; return n.map((v) => v / l); };
const mix = (a, b, t) => rgbToHex(hexToRgb(a).map((v, i) => v + (hexToRgb(b)[i] - v) * t));
// THE WALLS VARIED (a building's own, by its place's hash: no dice of the city's moved): its paint's lightness within
// `light`, nudged toward a warm render or a cool stone by up to `tint`; the massing groups it reads on; the share of a
// facade-detail lot's stone or brick worn as the other where its grammar builds the other at all
const WALL_VARY = Object.freeze({ light: Object.freeze([0.84, 1.12]), warm: '#c99f78', cool: '#8f9fab', tint: 0.16, swap: 0.3,
  groups: Object.freeze(new Set(['geocity:tower', 'geocity:podium', 'geocity:midrise', 'geocity:slab', 'geocity:lowrise', 'geocity:walkup', 'geocity:shops', 'geocity:avenue', 'geocity:low'])) });
const varyWall = (hex, key) => {
  const h = strHash(key), u = (h % 1009) / 1008, v = (Math.floor(h / 1009) % 997) / 996, V = WALL_VARY;
  return mix(rgbToHex(hexToRgb(hex).map((c) => c * (V.light[0] + (V.light[1] - V.light[0]) * u))), v < 0.5 ? V.warm : V.cool, Math.abs(v - 0.5) * 2 * V.tint);
};
const no = (msg) => { throw new Error(`geocube: ${msg}`); };
/** Cut [a, b] into pieces no longer than `step`, at least one. */
const cuts = (a, b, step) => { const n = Math.max(1, Math.ceil((b - a) / step - 1e-9)); return Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n); };

// the outskirts' palettes: brick and its trim, a shop's front, a roof
// a parked car's paint as an instance's tint (linear rgb over its pale body): geotown/yards.js CAR_PAINTS
const linC = (h) => [1, 3, 5].map((k) => { const c = parseInt(h.slice(k, k + 2), 16) / 255; return Math.round((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 1e4) / 1e4; });
const CAR_TINTS = Object.freeze(['#8a2a2a', '#2a3f6a', '#d8d6d0', '#3a3d42', '#6a6f75', '#2f5a3a', '#c9b48a'].map(linC));
// (the streetcar suburb's: register.js OUTSKIRTS_LOOK; a metro's outskirts read by its own register, OUT, the frame's
// mid-rises and a yard's station by these)
const HOUSE_BRICK = OUTSKIRTS_LOOK.walls, ROOFS = OUTSKIRTS_LOOK.roofs;

// A SITE's machines off the construction shelf (construction-shelf/), lowered under the city's light once a process for
// each light: the tower crane at a height (its mast's sections), an excavator digging, a tipper waiting. Their recipes
// are the shelf's words; a crane taller than its mast stands freestanding is beyond the shelf (a climbing crane), and the
// site keeps its massing crane
// (a crane is seen from across its district: it is drawn within CRANE_NEAR of the camera, the kit within NEAR)
const SITE = Object.freeze({ crane: 'towerCrane', craneMinClear: 6, digger: ['crawlerExcavator', 'dig'], truck: ['tipperTruck', 'rest'] });
const CRANE_NEAR = 1500;
const TOWER = (() => {
  const M = CON_ARCHETYPES[SITE.crane].sections, per = CON_ODM[M.sku].dims.length;
  return { ...M, per, base: CON_ODM['base-tc'].dims.top, head: CON_ODM['slew-tc'].dims.jib[2] };
})();
const SITE_FACES = new Map();
function siteFaces(L, key, build) {
  const k = `${JSON.stringify(L)}|${key}`;
  if (!SITE_FACES.has(k)) SITE_FACES.set(k, lowerAssemblerFaces(build().manifest, { light: L }));
  return SITE_FACES.get(k);
}
/** The tower crane of `n` mast sections, its trolley half out and its hook a third down (its jib along +y). */
const craneAt = (L, n) => siteFaces(L, `crane:${n}`, () => {
  const h0 = assembleMachine(SITE.crane, { laws: false }).readout.height;
  return assembleMachine(SITE.crane, { height: h0 + (n - TOWER.n) * TOWER.per, pose: { trolley: 20, hoist: Math.max(1.2, (TOWER.base + n * TOWER.per) / 3) }, laws: false });
});

function coloursOf(cube) {
  const C = cube.colour;
  return {
    road: mix('#4d5055', C.floor, 0.15), walk: mix('#c8c2b4', C.stone, 0.3), kerb: mix('#b3ad9f', C.stone, 0.3), retain: mix('#9a9284', C.stone, 0.5),
    lawn: C.grass, park: mix(C.grass, C.foliage, 0.12), plaza: mix('#bdb6a8', C.stone, 0.3), lot: mix('#6a6c70', C.floor, 0.1), field: mix(C.grass, '#3f8a34', 0.4),
    water: mix('#3e6a84', C.sky ?? '#6f97b8', 0.25), court: mix(C.grass, C.foliage, 0.25), bike: '#3f8a5a', site: mix('#8a7a62', C.floor, 0.2), scrub: mix('#8a8a5a', C.grass, 0.35), row: mix('#8a8780', C.stone, 0.2), platform: mix('#bdb6a8', C.stone, 0.2),
  };
}

/** The groups the form render's bake leaves as painted (a lit window, a detail lot's skin), and how far off a wall its
 *  sun test starts (m): as a town's (geotown/scene.js). Its glass is baked and gives back the sky (form/town-gloss.js):
 *  each glazed group's gloss, a window's, a glass tower's curtain wall's, a composed town's windows, a parked car's paint and trim. */
const FORM_KEEP = new Set(['geocity:night-window', 'geocity:facade', 'geocity:sacred']), FORM_LIFT = 0.3;
const GLAZED = Object.freeze({ 'geocity:glass': TOWN_GLOSS.window, 'geocity:curtain': TOWN_GLOSS.curtain, 'geotown:glass': TOWN_GLOSS.window,
  // (the frontage's: a window's pane, one and a block's, frontage.js `panes`; a shop's, a lobby's glazing)
  'geocity:front-win-pane': TOWN_GLOSS.window, 'geocity:front-win-panex11': TOWN_GLOSS.window, 'geocity:front-win-panex42': TOWN_GLOSS.window,
  'geocity:front-shop-glass': TOWN_GLOSS.shop, 'geocity:front-shopopen-glass': TOWN_GLOSS.shop, 'geocity:front-lobby-glass': TOWN_GLOSS.shop,
  // (a parked car's paint under its clear coat, its trim; the traffic's, channels/car-paint.js)
  'geocity:vehicle-paint': TOWN_GLOSS.paint, 'geocity:vehicle-trim': TOWN_GLOSS.trim });
/** A back land's roles whose ground no grass grows through (geotown/scene.js's CLAIMED, and a lane's paving). */
const BACK_CLAIMED = new Set(['paving', 'deck', 'shed', 'roof', 'garage', 'gravel', 'soil', 'sand', 'water', 'coping', 'timber', 'chips', 'mulch', 'compost', 'steel', 'dirt', 'court', 'track', 'drive', 'car', 'lane', 'park-path', 'step', 'bin', 'line']);
/** A level face wider than this (m) is ground, and shades nothing; the sun test's grid for a city (m). */
const FORM_SPAN = 30, FORM_CELL = 3;
/** THE SHADOWS' FIT (a form render's, scene/channels/cast-shadows.js `fit`): the live light's maps fitted to the district
 *  itself, its frame and SHADOW_FIT.margin round it, and not to everything static on the page (the metro's evocations and
 *  its water reach twice the frame out on every side, a box 3 km across whose texels and bias swallowed every tree, post
 *  and car and smeared the buildings' shadows away). Its depth BIAS (metres) under a parked car's height, so a car, a bench
 *  and a hydrant cast (the map's own default, three of its texels, was 1.7 m on a district); and WHOLE, every static solid
 *  in it however far from the eye (the street's kit is drawn by tiles near it), so they cast everywhere */
export const SHADOW_FIT = Object.freeze({ margin: 40, bias: 0.6 });
const shadowFit = (d) => ({ at: [r5(d.frame.W / 2), r5(d.frame.D / 2), r5((d.land.range[0] + d.land.range[1]) / 2)], half: r5(Math.max(d.frame.W, d.frame.D) / 2 + SHADOW_FIT.margin) });
export function assembleGeocityScene(m, ctx = {}) {
  for (const k of Object.keys(m)) if (!GEOCITY_KEYS.includes(k)) no(`'${k}' is not a setting of the geocube kind's geocity (cube, seed, hour, clouds, geocity, cone, air, crowns)`);
  // (`crowns`: how the form render reads its broadleaves, its street trees' and its towns', form/flora-read.js readCrowns;
  // each stands where it was planted, `apart: false`)
  const CR = m.crowns !== undefined ? readCrowns(m.crowns) : null;
  // (`cone`: gameplay's view cone, its far structures past it: scene/channels/view-cone.js, far-structures.js)
  if (m.cone !== undefined) readCone(m.cone);
  if (m.seed !== undefined && !Number.isInteger(m.seed)) no('seed is an integer');
  if (m.flow !== undefined && typeof m.flow !== 'boolean') no('flow is true or false: the traffic on its arterials (on unless false)');
  if (m.cube === undefined || m.cube === null) no('cube is a preset id or a document');
  const cube = readGeocube(m.cube), seed = m.seed ?? 1, d = designGeocity(m.geocity ?? {}, { seed }), G = d.grammar, S = d.land.S;
  // (its outskirts' REGISTER, register.js: how its outskirts pattern's neighbourhoods read as massing, their houses'
  // form, their walls, roofs and shopfronts, their street trees and the words they are finished in; a card that says
  // none reads as the streetcar suburb always has)
  const OUT = outskirtsLook(PATTERNS[d.metro.outskirts] ?? PATTERNS['bay-and-gable']);
  const FINISHED = Object.keys(OUT.finishes).length ? { ...FINISHES, ...Object.fromEntries(Object.entries(OUT.finishes).map(([g, w]) => [g, [w, 'wall']])) } : FINISHES;
  // ── the light: the cube's at its hour, under its clouds (city/plan/look.js: as it lights a city) ──
  const paint = readPaint({ geocube: m.cube, amount: 1, ...(m.hour !== undefined ? { hour: m.hour } : {}), ...(m.clouds !== undefined ? { clouds: m.clouds } : {}) });
  // (a city at NIGHT, NIGHT_CITY: its moonlight and its sky's dimmed, so what is lit, its windows, its shops, its lamps'
  // pools, stands out of the dark; by day its light as the cube's hour gives it)
  const spec = cubeLookSpec(paint), lit = lookLight(spec, paint), night = lit.night;
  const LIGHT = night ? { ...lit.light, ambient: lit.light.ambient * NIGHT_CITY.ambient, diffuse: lit.light.diffuse * NIGHT_CITY.moon } : lit.light, sun = LIGHT.toLight, air = spec.air ?? spec.ref.air;
  // (the finishes in the cube's material context, each a tile; geotown/scene.js finishesOf)
  const MX = materialContext(cube), FIN = {};
  // (one tile a word, seeded by the word: every group that wears a brick wears the same brick, drawn and shipped once)
  Object.entries(FINISHED).forEach(([group, [word, as]]) => { const T = wordTile(word, MX, 211 + 17 * MATERIAL_WORD_IDS.indexOf(word)); if (T) FIN[group] = { spec: T.spec, metres: T.metres, ...(as === 'floor' ? { floor: true } : {}) }; });
  const col = coloursOf(cube), faces = [], counts = { towers: 0, buildings: 0, houses: 0, panes: 0, detailed: 0 };
  // the analytic hull (worlds/controllable/core.js resolveBlocking, an engine's static boxes, the route audit): a box
  // round every mass a walker can reach, `of` its block and its group; `holder` the block being built at block scale
  // (none while the skyline's backdrop or a far town is drawn: nothing walks there)
  const colliders = [];
  let holder = null;
  const hold = (x0, y0, x1, y1, z0, z1, of) => { if (holder !== null) colliders.push({ min: P3([x0, y0, z0]), max: P3([x1, y1, z1]), of }); };
  // a camera's height clear of a highway's deck: one that would stand in its slab or just under it (its underside
  // filling the frame) is lifted over its top; one with clear air under the deck, or none over it, stands where it was
  const overDeck = (p, z) => {
    for (const h of d.highways ?? []) {
      const ax = h.axis === 'x', u = ax ? p[0] : p[1], off = (ax ? p[1] : p[0]) - h.at;
      if (Math.abs(off) > h.w / 2 + 2 || u < h.lo || u > h.hi) continue;
      const top = deckAt(h, u);
      if (z < top + 1 && z > top - HIGHWAY.depth - 1.5) return top + 5;
    }
    return z;
  };
  // THE FORM RENDER'S BUILDINGS (ctx.formBuildings, a page read in gen-7 by day: form/sun-light.js): a face carries its
  // paint as it shows lit, never darkened by its turn to the sun, and is baked below with its colour and its light
  // apart, the sun's shadow tested. Absent, and at night: the paint, its light in its colour, as it always was
  const formB = !!ctx.formBuildings && !night;
  // (its light, the cube's solved day, and a frontage piece baked under it)
  const formDay = () => { const CL = cubeLight(cube, m.hour !== undefined ? { hour: readHour(m.hour) } : {}); return { CL, light: { sun: CL.sun.linear, ambient: CL.ambient.linear, dir: CL.sun.dir }, ground: CL.linearBases.stone ?? CL.linearBases.floor ?? null }; };
  const formFront = () => { const { light, ground } = formDay(); return (tpl) => sunLitFaces(tpl, light, ground ? { ground } : {}).faces; };
  const put = (corners, group, hex, want = null) => {
    let c = corners, n = newell(c);
    if (want && n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { c = c.slice().reverse(); n = n.map((x) => -x); }
    if (!want && n[2] < 0) { c = c.slice().reverse(); n = n.map((x) => -x); }
    const fill = formB ? hex : shadeHex(hex, n, LIGHT), F0 = { corners: c.map(P3), normal: P3(n), outNormal: P3(n), group, fill, cornerFills: c.map(() => fill) }, E = FIN[group];
    // (a wall's finish on its face turned down too, a deck's underside, a cap beam's: its tile laid flat, never bare)
    faces.push(E && (E.floor ? Math.abs(n[2]) > 0.7 : Math.abs(n[2]) < 0.3) ? dressTownFace(F0, group, FIN) : E && !E.floor && !E.roof && n[2] < -0.7 ? dressTownFace(F0, group, { [group]: { ...E, floor: true } }) : F0);
  };
  // the street's kit stamped where it stands: each template's transforms, drawn near the camera only
  const KIT = kitTemplates(LIGHT, { gauge: d.metro.roads.streetcar.gauge }), stamps = new Map();
  const art = d.spec.streetArt ? streetArt(seed) : null;
  const signRoads = d.spec.streetSigns ? new Map() : null;
  // THE FRONTAGE (frontage.js): each building's walls as the street sees them, recorded as it is laid (its boxes, its
  // storeys, its use, the walls inside it), dressed once the cameras say which are near a person's eye
  const fronts = [], frontOf = (b, q, z0, storeys, floorH, use, { skip = [], only = null, ground = false, house = null, open = null, signs = null, sinks = null } = {}) => { if (storeys >= 1) fronts.push({ b, q, z0, storeys: Math.round(storeys), floorH, use, skip, only, ground, house, ...(open ? { open, signs, ...(sinks ? { sinks } : {}) } : {}) }); };
  // (`slope`, [dz/dx, dz/dy]: a flat piece laid on the road's own slope, never level across it: its paint, its rails)
  const stamp = (key, pos, rotZ, scale = null, slope = null) => {
    const t = { pos: P3(pos), ...(rotZ ? { rotZ: r5(rotZ) } : {}), ...(scale ? { scale } : {}), ...(slope && (slope[0] || slope[1]) ? { slope: slope.map(r5) } : {}) };
    if (!stamps.has(key)) stamps.set(key, []);
    stamps.get(key).push(t);
    return t;
  };
  const templateOf = (key) => { const [k, f] = key.split(':'); return f ? KIT[k][f] : KIT[k]; };
  // a site's machines (SITE above): the crane drawn within its district's reach of the camera, the machines inside its
  // hoarding near the camera only, like the kit
  const siteStamps = new Map(), siteNears = new Map();
  const siteNear = (key, pos, rotZ) => { if (!siteNears.has(key)) siteNears.set(key, []); siteNears.get(key).push({ pos: P3(pos), rotZ: r5(rotZ) }); };
  // THE METRO'S VEHICLES (fleets.js): each of a role's fleet, its body the registry's realistic one (a car shelf card, a
  // loft, a construction shelf machine), parked where its role keeps it (a lot, a yard, a kerb, a site); a vehicle's
  // model and paint its own dice's; drawn as repeats near the camera (cars.js; a machine the shelf's assembly)
  const vehicles = [], machines = new Map();
  // ITS INDUSTRY (industry.js): its pieces stamped by key, the halls a pylon keeps clear of
  const indStamps = new Map(), halls = [];
  // ITS WATERFRONT'S KIT (waterfront.js): parasols, patios, loungers, bollards, railings, piles, planters, boats
  const wfStamps = new Map();
  // ITS CELL TOWERS (rooftop.js: a monopole's foot) and its tall buildings' tops, for their aviation lights
  const towersAt = [];
  counts.industry = {};
  // (a tipper the site's own waiting truck, SITE.truck: one template between them)
  const machineAt = (arch, pos, rotZ) => { counts.machines = (counts.machines ?? 0) + 1; if (arch === SITE.truck[0]) { siteNear('truck', pos, rotZ); return; } (machines.get(arch) ?? machines.set(arch, []).get(arch)).push({ pos: P3(pos), ...(rotZ ? { rotZ: r5(rotZ) } : {}) }); };
  const civilians = civilianFleet(seed);
  const localFleet = (x, y) => {
    const region = d.regions.find(({ rect: [x0, y0, x1, y1] }) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
    return civilians(region?.industrial ? 'industrial' : region?.ring);
  };
  // (its nose along `nose`, [dx, dy]; `back`: [x, y] its tail, its middle half its length out along its nose: a rig
  // backed to a dock)
  const vehicleAt = (role, x, y, z, nose, key, back = false) => {
    const v = pickOf(role === 'civilian' ? localFleet(x, y) : fleetOf(role), streamOf(seed, 'fleet', key)), heading = Math.atan2(-nose[0], nose[1]);
    if (back && !v.model.startsWith('site:')) { const h = carModel(v.model).L / 2, n = Math.hypot(nose[0], nose[1]) || 1; x += (nose[0] / n) * h; y += (nose[1] / n) * h; }
    if (v.model.startsWith('site:')) machineAt(v.model.slice(5), [x, y, z], heading);
    else { parkCar(vehicles, { x, y, z, heading, paint: v.paint, model: v.model, ...(v.extra ? { extra: v.extra } : {}) }); counts.vehicles = (counts.vehicles ?? 0) + 1; }
  };
  // the street trees, by species, grown after the cameras (their detail is what the cameras see)
  const trees = new Map();
  // (`toward`: the way to its street's middle, a street tree's: a realistic one grows that way, over the street and off
  // the buildings behind it, form/flora-read.js REALISTIC.lean)
  // (`young`: with realistic crowns, a recently planted tree, TREE.young: its share by the tree's own dice, or always)
  const plant = (where, x, y, z, key, h = null, toward = null, young = null) => {
    const R = streamOf(seed, 'trees', key), list = where === 'sidewalk' ? OUT.trees.sidewalk : OUT.trees[where], sp = list[Math.floor(R() * list.length)];
    if (!trees.has(sp)) trees.set(sp, []);
    const Hr = where === 'sidewalk' ? TREE.sidewalk.height : TREE.height, height = Hr[0] + (Hr[1] - Hr[0]) * R();
    const yg = CR?.crowns === 'realistic' && (young ?? R() < TREE.young.share), hy = yg ? Math.min(h ?? Infinity, TREE.young.height[0] + (TREE.young.height[1] - TREE.young.height[0]) * R()) : null;
    trees.get(sp).push({ x: r5(x), y: r5(y), z0: r5(z), height: r5(hy ?? h ?? height), ...(toward !== null ? { toward: r5(toward) } : {}), ...(yg ? { young: true } : {}) });
  };
  // a pane no light shades (a lit room at night)
  const pane = (corners, n, hex) => { faces.push({ corners: corners.map(P3), normal: P3(n), outNormal: P3(n), group: 'geocity:night-window', fill: hex, cornerFills: corners.map(() => hex) }); counts.panes++; };
  // a rect draped on the land at `lift` over it, in cells
  const drape = (r, group, hex, lift = 0, cell = CELL) => {
    const xs = cuts(r[0], r[2], cell), ys = cuts(r[1], r[3], cell);
    for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < xs.length; i++) put([[xs[i], ys[j]], [xs[i + 1], ys[j]], [xs[i + 1], ys[j + 1]], [xs[i], ys[j + 1]]].map(([x, y]) => [x, y, S(x, y) + lift]), group, hex);
  };
  // (each composed town's outline and its faces, for the town-seams law: its ground meets the metro's round it)
  const seamsOf = [];
  // (each building as it is laid: its footprint, foot, eave and top, its group, for the physical ring)
  const shells = [], shell = (x0, y0, x1, y1, z0, ze, z1, group, flat = false) => shells.push({ id: `geocity-b${shells.length}`, min: [x0, y0, z0], max: [x1, y1, z1], eave: ze, group, ...(flat ? { flat: true } : {}) });
  // ── the SHOPS WALKED INTO (the metro's `shops`, metro.js): each bay of a row of shops a store from a card built to its
  // slot (retail/store-slot.js), behind the door its front lays (frontage.js `shopBays`, its open shop's): the row's wall
  // cut at each door, its box left open round each inside and through each door, each inside stamped where it stands
  // and drawn near the camera only ──
  // (a metro played, levels.js geocityEnds and the world kind: its pads hold a body, below)
  const PLAY = ctx.play === true, padHolds = [], walked = [];
  const ENTER = d.spec.shops ?? null, cityStores = new Map(), entered = [], steep = { n: 0 }, tight = { n: 0, last: null };
  // (a shop's stoop: its riser and tread, how far it stands either side of its door, the most its door stands over its
  // walk (three risers), and the most its floor is sunk under its pad to keep it so)
  const STOOP = { riser: 0.18, tread: 0.28, side: 0.25, most: 0.54, sunk: 2 }, sunk = [];
  // (a row's FORECOURT: where its pad stands more than a stoop over its walk anywhere along it, the walk is raised to
  // its shops' floor along the whole front, so every door is entered on the level: how far it stands out from the
  // wall (two people abreast), the lane beside it an end's steps and their landing stand on, the run of an end's ramp
  // to a metre of rise, the most it rises before the row is left to its stoops; its rail's height, its posts' stride,
  // and the drop an edge is railed from)
  const FORE = { depth: 2, lane: 1.4, landing: 1.4, run: 5, most: 3, rail: 1.05, post: 1.5, guard: 0.3 }, fores = [];
  // (a composed town's repeats are drawn within the metro's ring, but a shop's inside within its own)
  const storeRing = (rp) => (typeof rp.group === 'string' && rp.group.startsWith('geotown:store-') && rp.near ? rp.near : NEAR);
  const openShops = (b, s, q, z0, z1) => {
    const wl = wallsOf(q)[s], n = FACINGS[s], t = [-n[1], n[0]], T = SLOT.wall, k = s === 's' || s === 'n' ? 0 : 1, deep = k === 0 ? q[3] - q[1] : q[2] - q[0];
    const D = { ...FRONTAGE.shop.door, ...FRONTAGE.shop.open }, zs = shopRise(STOREY), wallFace = faces[faces.length - 4 + ['s', 'e', 'n', 'w'].indexOf(s)], C = holder !== null ? colliders.pop() : null;
    let wall = [wallFace], held = C ? [[C.min[0], C.min[1], C.max[0], C.max[1]]] : [], deepest = 0;
    // ITS FORECOURT: level with its floor along the whole front; at each end that stands over the walk a ramp down to
    // it (no nearer a door than a step), or steps down beside it; a face down to the walk along its outer edge; a body
    // is held at its foot
    const bays = shopBays(wl.L, 'shops', FRONTAGE.shop.enter).bays, at = (u, v) => [wl.a[0] + t[0] * u + n[0] * v, wl.a[1] + t[1] * u + n[1] * v];
    const zwAt = (u, v = 0.4) => S(...at(u, v)) + KERB, high = Math.max(...cuts(0, wl.L, 4).map((u) => z0 - zwAt(u)));
    let fore = null;
    if (bays.length && high > STOOP.most && high <= FORE.most) {
      const doors = bays.map(({ u, w }) => { const su = w / FRONTAGE.shop.w; return [u + D.u * su - (D.w * su) / 2, u + D.u * su + (D.w * su) / 2]; });
      const h0 = Math.max(0, z0 - zwAt(0)), h1 = Math.max(0, z0 - zwAt(wl.L)), room0 = Math.min(...doors.map((dd) => dd[0])) - 0.4, room1 = wl.L - Math.max(...doors.map((dd) => dd[1])) - 0.4;
      // an end's way down to the walk: a RAMP at its run where it has the room before a door, its forecourt's own end;
      // else STEPS beside the forecourt, on a lane outside it, the forecourt closed at that end
      const treads = (h) => { const nr = Math.ceil(h / STOOP.riser - 1e-6); return Array.from({ length: nr - 1 }, (_, i) => (h * (i + 1)) / nr); };
      const ramp0 = h0 > 0.02 && room0 >= h0 * FORE.run ? h0 * FORE.run : 0, ramp1 = h1 > 0.02 && room1 >= h1 * FORE.run ? h1 * FORE.run : 0;
      // a strip's top in pieces along it, [from, to, the drop under the floor at each]: laid from `v0` to `v1` off the wall
      const lay = (segs, v0, v1) => segs.forEach(([ua, ub, da, db], k2) => {
        if (ub - ua < 0.01) return;
        const za = z0 - da, zc = z0 - db, zb = (uu) => zwAt(uu, v1) - 0.05, low = (uu) => Math.min(zwAt(uu, v0 + 0.2), zwAt(uu, v1)) - 0.05;
        put([[...at(ua, v0), za], [...at(ub, v0), zc], [...at(ub, v1), zc], [...at(ua, v1), za]], 'geocity:stoop', col.walk);
        put([[...at(ua, v1), Math.min(zb(ua), za)], [...at(ub, v1), Math.min(zb(ub), zc)], [...at(ub, v1), zc], [...at(ua, v1), za]], 'geocity:stoop', col.retain, n);
        // (a face across it where the next piece, or the walk past its end, lies lower: a riser, a closed end)
        const zn = segs[k2 + 1] ? z0 - segs[k2 + 1][2] : low(ub), zp = k2 > 0 ? z0 - segs[k2 - 1][3] : low(ua);
        if (zc - zn > 0.02) put([[...at(ub, v0), zn], [...at(ub, v1), zn], [...at(ub, v1), zc], [...at(ub, v0), zc]], 'geocity:stoop', col.retain, t);
        if (za - zp > 0.02) put([[...at(ua, v1), zp], [...at(ua, v0), zp], [...at(ua, v0), za], [...at(ua, v1), za]], 'geocity:stoop', col.retain, [-t[0], -t[1], 0]);
      });
      const segs = [...(ramp0 ? [[0, ramp0, h0, 0]] : []), [ramp0, wl.L - ramp1, 0, 0], ...(ramp1 ? [[wl.L - ramp1, wl.L, 0, h1]] : [])];
      lay(segs, 0, FORE.depth);
      // (an end's steps: a landing level with the forecourt, stepped onto from its side, then its treads down to the walk)
      const T0 = h0 > 0.02 && !ramp0 ? treads(h0) : null, T1 = h1 > 0.02 && !ramp1 ? treads(h1) : null, V2 = FORE.depth + FORE.lane;
      const side0 = T0 ? [...T0.slice().reverse().map((dr, i) => [i * STOOP.tread, (i + 1) * STOOP.tread, dr, dr]), [T0.length * STOOP.tread, T0.length * STOOP.tread + FORE.landing, 0, 0]] : null;
      const from1 = T1 ? wl.L - T1.length * STOOP.tread - FORE.landing : wl.L, side1 = T1 ? [[from1, from1 + FORE.landing, 0, 0], ...T1.map((dr, i) => [from1 + FORE.landing + i * STOOP.tread, from1 + FORE.landing + (i + 1) * STOOP.tread, dr, dr])] : null;
      if (side0) lay(side0, FORE.depth, V2);
      if (side1) lay(side1, FORE.depth, V2);
      const topOf = (list) => (uu) => { const g = list.find((x) => uu <= x[1] + 1e-9) ?? list[list.length - 1]; return z0 - (g[2] + ((g[3] - g[2]) * Math.min(1, Math.max(0, (uu - g[0]) / (g[1] - g[0] || 1))))); }, zTop = topOf(segs);
      // ITS RAILS: a post every stride, a top rail and a mid rail between them, wherever its edge stands a step or
      // more over what lies beside it: its outer edge (open at each landing), its closed ends, its steps' outer edge
      // and their landing's end; the level stretch's hold a body (`holder`)
      const bar = (p, q, za, zc, lo, hi, want) => put([[...p, za + lo], [...q, zc + lo], [...q, zc + hi], [...p, za + hi]], 'geocity:handrail', col.rail ?? '#3a3f45', want);
      const railU = (ua, ub, v, top, beside) => {
        if (ub - ua < 0.3) return;
        const us = cuts(ua, ub, FORE.post);
        for (let i = 0; i + 1 < us.length; i++) {
          const a2 = us[i], b2 = us[i + 1];
          if (Math.max(top(a2) - beside(a2), top(b2) - beside(b2)) < FORE.guard) continue;
          for (const [lo, hi] of [[FORE.rail - 0.06, FORE.rail], [FORE.rail * 0.5 - 0.03, FORE.rail * 0.5 + 0.03]]) bar(at(a2, v), at(b2, v), top(a2), top(b2), lo, hi, n);
          for (const uu of [a2, b2]) { bar(at(uu - 0.03, v), at(uu + 0.03, v), top(uu), top(uu), 0, FORE.rail, n); bar(at(uu, v - 0.03), at(uu, v + 0.03), top(uu), top(uu), 0, FORE.rail, t); }
          if (holder !== null && Math.abs(top(a2) - top(b2)) < 0.01) { const p0 = at(a2, v - 0.05), p1 = at(b2, v + 0.05); colliders.push({ min: P3([Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), top(a2)]), max: P3([Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), top(a2) + FORE.rail]), of: `${b.id}:rail` }); }
        }
      };
      const railV = (uu, v0, v1, z, want) => {
        for (const [lo, hi] of [[FORE.rail - 0.06, FORE.rail], [FORE.rail * 0.5 - 0.03, FORE.rail * 0.5 + 0.03]]) bar(at(uu, v0), at(uu, v1), z, z, lo, hi, want);
        for (const v of [v0, v1]) bar(at(uu, v - 0.03), at(uu, v + 0.03), z, z, 0, FORE.rail, want);
        if (holder !== null) { const p0 = at(uu - 0.05, v0), p1 = at(uu + 0.05, v1); colliders.push({ min: P3([Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), z]), max: P3([Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), z + FORE.rail]), of: `${b.id}:rail` }); }
      };
      const walkAt = (v) => (uu) => zwAt(uu, v + 0.2), gap0 = side0 ? side0[side0.length - 1] : null, gap1 = side1 ? side1[0] : null;
      // (the forecourt's outer edge: beside it the walk, or its steps' treads; open where a landing meets it)
      const beside = (uu) => (side0 && uu <= gap0[1] ? topOf(side0)(uu) : side1 && uu >= gap1[0] ? topOf(side1)(uu) : zwAt(uu, FORE.depth + 0.2));
      for (const [ua, ub] of [[0, gap0 ? gap0[0] : 0], [gap0 ? gap0[1] : 0, gap1 ? gap1[0] : wl.L], [gap1 ? gap1[1] : wl.L, wl.L]]) railU(ua, ub, FORE.depth, zTop, beside);
      if (side0) { railV(0, 0, FORE.depth, z0, [-t[0], -t[1], 0]); railU(0, gap0[1], V2, topOf(side0), walkAt(V2)); railV(gap0[1], FORE.depth, V2, z0, t); }
      if (side1) { railV(wl.L, 0, FORE.depth, z0, t); railU(gap1[0], wl.L, V2, topOf(side1), walkAt(V2)); railV(gap1[0], FORE.depth, V2, z0, [-t[0], -t[1], 0]); }
      const lv = segs.find((x) => x[2] === 0 && x[3] === 0);
      if (holder !== null && lv && lv[1] - lv[0] > 0.2) { const p0 = at(lv[0], 0), p1 = at(lv[1], FORE.depth); colliders.push({ min: P3([Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.min(zwAt(lv[0], FORE.depth), zwAt(lv[1], FORE.depth)) - 1]), max: P3([Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), z0]), of: `${b.id}:forecourt` }); }
      fore = { a: wl.a, t, n, L: wl.L, zTop, block: b.id };
      fores.push(fore);
    }
    // (each bay's tenant by its street's tenancy, never the bay's before it; its sign in its store's own colour; how far
    // its floor is sunk under its row's pad)
    const opened = [], signs = {}, sinks = {};
    let prev = null;
    bays.forEach(({ u, w }, i) => {
      const su = w / FRONTAGE.shop.w, ud = u + D.u * su, dw = D.w * su;
      const slot = slotOf({ w: w - 2 * T, d: deep - 2 * T, h: STOREY - 0.2, door: { x: ud - (u - w / 2 + T), w: dw } });
      // (a bay too narrow or too shallow to hold a store stays shut, and is counted)
      if (!slot) { tight.n++; tight.last = `${r5(w)} x ${r5(deep)} m`; return; }
      // (its FLOOR: its row's pad, or SUNK under it where the pad stands more than a stoop over its walk, so its door is
      // never more than `STOOP.most` up; a pad past `STOOP.sunk` over its walk keeps its shop shut. Its STOOP: treads
      // down from its door onto the walk, each a riser, and a riser's face under its threshold)
      const foot = [wl.a[0] + t[0] * ud, wl.a[1] + t[1] * ud], zw = fore ? z0 : S(foot[0] + n[0] * 0.4, foot[1] + n[1] * 0.4) + KERB, sink = Math.max(0, z0 - zw - STOOP.most);
      if (sink > STOOP.sunk) { steep.n++; return; }
      const zf = z0 - sink, rise = zf - zw, nr = Math.max(1, Math.ceil(rise / STOOP.riser - 1e-6));
      const c = (al, v) => [foot[0] + t[0] * al + n[0] * v, foot[1] + t[1] * al + n[1] * v];
      for (let r = 1; r < nr; r++) {
        const zt = zf - (r * rise) / nr, v0 = (r - 1) * STOOP.tread, v1 = r * STOOP.tread, hw = dw / 2 + STOOP.side, zb = Math.min(S(...c(-hw, v1)), S(...c(hw, v1))) + KERB - 0.05;
        const [A, B, Cc, Dd] = [c(-hw, v0), c(hw, v0), c(hw, v1), c(-hw, v1)];
        put([[...A, zt], [...B, zt], [...Cc, zt], [...Dd, zt]], 'geocity:stoop', col.walk);
        put([[...Dd, zb], [...Cc, zb], [...Cc, zt], [...Dd, zt]], 'geocity:stoop', col.retain, n);
        put([[...A, zb], [...Dd, zb], [...Dd, zt], [...A, zt]], 'geocity:stoop', col.retain, [-t[0], -t[1], 0]);
        put([[...Cc, zb], [...B, zb], [...B, zt], [...Cc, zt]], 'geocity:stoop', col.retain, [t[0], t[1], 0]);
        if (holder !== null) colliders.push({ min: P3([Math.min(A[0], Cc[0]), Math.min(A[1], Cc[1]), zb]), max: P3([Math.max(A[0], Cc[0]), Math.max(A[1], Cc[1]), zt]), of: `${b.id}:stoop` });
      }
      if (rise > 0.02) { const zb = Math.min(S(...c(-dw / 2, 0)), S(...c(dw / 2, 0))) + KERB - 0.05; put([[...c(-dw / 2, 0), zb], [...c(dw / 2, 0), zb], [...c(dw / 2, 0), zf], [...c(-dw / 2, 0), zf]], 'geocity:stoop', col.retain, n); }
      // (its threshold: a slab from its wall's face in to its floor, where its floor is not its pad's)
      if (sink > 0) put([[...c(-dw / 2, 0), zf + 0.01], [...c(dw / 2, 0), zf + 0.01], [...c(dw / 2, -0.5), zf + 0.01], [...c(-dw / 2, -0.5), zf + 0.01]], 'geocity:stoop', col.walk);
      const id = `${b.id}:${s}:${Math.round(wl.a[0])},${Math.round(wl.a[1])}:${i}`, card = tenantOf(b.kind === 'edge' ? 'avenue' : 'main-street', streamOf(seed, 'tenant', id), { cards: ENTER.cards, prev }), key = `${card}:${slot.key}`;
      prev = card;
      if (!cityStores.has(key)) {
        // Store finish is independent of the sidewalk; a brick wall can still
        // use the city's existing atlas without losing the room's corner colours.
        const S0 = storeSlot(card, slot), brick = S0.finish.wall === 'brick' && FIN['geocity:shops'];
        cityStores.set(key, { S: S0, transforms: [], template: S0.faces.map(({ part, ...f }) => part === 'wall' && brick ? dressTownFace(f, 'geocity:shops', FIN) : f) });
      }
      const { S: St, transforms } = cityStores.get(key), In = St.inside, o = [wl.a[0] + t[0] * ud - n[0] * 0.15, wl.a[1] + t[1] * ud - n[1] * 0.15, zf];
      const pt = (x, y) => [o[0] + t[0] * x - n[0] * y, o[1] + t[1] * x - n[1] * y];
      const box2 = (a0, b0, a1, b1) => { const p = pt(a0, b0), r = pt(a1, b1); return [Math.min(p[0], r[0]), Math.min(p[1], r[1]), Math.max(p[0], r[0]), Math.max(p[1], r[1])]; };
      const I = box2(In.x0, In.y0, In.x1, In.y1), way = box2(-dw / 2, -4, dw / 2, 0.01);
      wall = wall.flatMap((f) => cutFace(f, { axis: k === 0 ? 'x' : 'y', plane: wl.a[1 - k], u0: o[k] - dw / 2, u1: o[k] + dw / 2, z0: zf + 0.02, z1: zf + D.h * zs, N: n }));
      // (sunk: the pad, the land under it and any terrace's face are cut round its inside, and the face that holds
      // its pad over its walk at its door, once the metro is laid: `sunk`)
      // (every inside, sunk or not: a row that stands across two terraces has the higher one's pad through its floor)
      sunk.push({ I, door: box2(-dw / 2, -0.45, dw / 2, 0.3), sill: box2(-dw / 2, -0.2, dw / 2, 0.02), top: zf + In.h });
      if (sink > 0) { sinks[i] = r5(sink); deepest = Math.max(deepest, sink); }
      if (C) {
        held = held.flatMap((r) => rectLess(r, I)).flatMap((r) => rectLess(r, way));
        for (const bx of St.boxes) { const r = box2(bx.min[0], bx.min[1], bx.max[0], bx.max[1]); colliders.push({ min: P3([r[0], r[1], zf + bx.min[2]]), max: P3([r[2], r[3], zf + bx.max[2]]), of: `${b.id}:store:${bx.of}` }); }
        if (z1 > zf + In.h) colliders.push({ min: P3([I[0], I[1], zf + In.h]), max: P3([I[2], I[3], z1]), of: C.of });
      }
      transforms.push({ pos: P3(o), rotZ: r5(Math.atan2(t[1], t[0])) });
      // (its floor as the metro's ground, under its inside's own: what a game's hero stands on, from its sill to its back)
      for (const r of [I, box2(-dw / 2, -0.3, dw / 2, 0)]) put([[r[0], r[1], zf + 0.012], [r[2], r[1], zf + 0.012], [r[2], r[3], zf + 0.012], [r[0], r[3], zf + 0.012]], 'geocity:floor', col.walk);
      opened.push(i);
      if (St.sign) signs[i] = St.sign;
      entered.push({ id, block: b.id, key, S: St, rise: r5(Math.max(0, rise)), sink: r5(sink), door: o, N: n, in: pt(0, 1), out: pt(0, -1), ...(St.till ? { till: P3([...pt(St.till[0], St.till[1]), zf + St.till[2]]), keeper: P3([...pt(St.keeper[0], St.keeper[1]), zf + St.keeper[2]]) } : {}), inside: { min: P3([I[0], I[1], zf]), max: P3([I[2], I[3], zf + In.h]) } });
    });
    faces.splice(faces.indexOf(wallFace), 1, ...wall);
    // (its box round each inside, down to its deepest floor)
    if (C) for (const r of held) colliders.push({ ...C, min: P3([r[0], r[1], C.min[2] - deepest]), max: P3([r[2], r[3], C.max[2]]) });
    return { open: opened, signs, ...(Object.keys(sinks).length ? { sinks } : {}) };
  };
  // a mass's PLINTH: where the land under its footprint falls more than PLINTH below its floor (a slope, a terrace's
  // step, the fall to the shore), its walls carried on down to the land in their own cladding, so no mass stands on air;
  // on level ground, nothing
  const PLINTH = 0.3;
  // (`under`: the ground the mass stands over where it is not the land's, a block's terraces: its lowest under the footprint)
  let under = null;
  const plinth = (x0, y0, x1, y1, z0, wall, group) => {
    const a = Math.min(x0, x1), b = Math.min(y0, y1), c = Math.max(x0, x1), e = Math.max(y0, y1), xm = (a + c) / 2, ym = (b + e) / 2;
    // (each wall its own: the ground along it, at its ends and its middle and a hand out past it (a slot between two
    // masses, a yard or a lane a step down behind it); only a wall whose ground falls away is carried down, so a door
    // that stands level with its plaza keeps its threshold)
    const low = (ps) => Math.min(...ps.map(([x, y]) => S(x, y)), ...(under ? ps.map(([x, y]) => under(x, y)) : []));
    const sides = [
      [[a, b], [c, b], [[a, b], [xm, b], [c, b], [xm, b - 0.6]], [0, -1, 0]],
      [[c, b], [c, e], [[c, b], [c, ym], [c, e], [c + 0.6, ym]], [1, 0, 0]],
      [[c, e], [a, e], [[c, e], [xm, e], [a, e], [xm, e + 0.6]], [0, 1, 0]],
      [[a, e], [a, b], [[a, e], [a, ym], [a, b], [a - 0.6, ym]], [-1, 0, 0]],
    ];
    for (const [p, q, ps, n] of sides) {
      const foot = low(ps);
      if (z0 - foot <= PLINTH) continue;
      const f = foot - 0.1;
      put([[p[0], p[1], f], [q[0], q[1], f], [q[0], q[1], z0], [p[0], p[1], z0]], group, wall, n);
    }
  };

  const box = (x0, y0, x1, y1, z0, z1, wall, roof, group) => {
    if (WALL_VARY.groups.has(group)) wall = varyWall(wall, `${group}:${Math.round(x0)}:${Math.round(y0)}`);
    plinth(x0, y0, x1, y1, z0, wall, group);
    shell(Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), z0, z1 - Math.min(0.3, (z1 - z0) / 4), z1, group, true);
    hold(x0, y0, x1, y1, z0, z1, `${holder}:${group.slice(8)}`);
    put([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], `${group}:roof`, roof);
    put([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], group, wall, [0, -1, 0]);
    put([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], group, wall, [1, 0, 0]);
    put([[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], group, wall, [0, 1, 0]);
    put([[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], group, wall, [-1, 0, 0]);
    counts.buildings++;
  };
  // a mass under a gable, its ridge along `axis` ('x' or 'y')
  const gable = (x0, y0, x1, y1, z0, ze, zr, axis, wall, roof, group) => {
    plinth(x0, y0, x1, y1, z0, wall, group);
    shell(Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), z0, ze, zr, group);
    hold(x0, y0, x1, y1, z0, zr, `${holder}:${group.slice(8)}`);
    if (axis === 'y') {
      const xm = (x0 + x1) / 2;
      put([[x0, y0, z0], [x0, y1, z0], [x0, y1, ze], [x0, y0, ze]], group, wall, [-1, 0, 0]); put([[x1, y0, z0], [x1, y1, z0], [x1, y1, ze], [x1, y0, ze]], group, wall, [1, 0, 0]);
      put([[x0, y0, z0], [x1, y0, z0], [x1, y0, ze], [x0, y0, ze]], group, wall, [0, -1, 0]); put([[x0, y0, ze], [x1, y0, ze], [xm, y0, zr]], group, wall, [0, -1, 0]);
      put([[x0, y1, z0], [x1, y1, z0], [x1, y1, ze], [x0, y1, ze]], group, wall, [0, 1, 0]); put([[x0, y1, ze], [x1, y1, ze], [xm, y1, zr]], group, wall, [0, 1, 0]);
      put([[x0, y0, ze], [x0, y1, ze], [xm, y1, zr], [xm, y0, zr]], `${group}:roof`, roof); put([[x1, y0, ze], [x1, y1, ze], [xm, y1, zr], [xm, y0, zr]], `${group}:roof`, roof);
    } else {
      const ym = (y0 + y1) / 2;
      put([[x0, y0, z0], [x1, y0, z0], [x1, y0, ze], [x0, y0, ze]], group, wall, [0, -1, 0]); put([[x0, y1, z0], [x1, y1, z0], [x1, y1, ze], [x0, y1, ze]], group, wall, [0, 1, 0]);
      put([[x0, y0, z0], [x0, y1, z0], [x0, y1, ze], [x0, y0, ze]], group, wall, [-1, 0, 0]); put([[x0, y0, ze], [x0, y1, ze], [x0, ym, zr]], group, wall, [-1, 0, 0]);
      put([[x1, y0, z0], [x1, y1, z0], [x1, y1, ze], [x1, y0, ze]], group, wall, [1, 0, 0]); put([[x1, y0, ze], [x1, y1, ze], [x1, ym, zr]], group, wall, [1, 0, 0]);
      put([[x0, y0, ze], [x1, y0, ze], [x1, ym, zr], [x0, ym, zr]], `${group}:roof`, roof); put([[x0, y1, ze], [x1, y1, ze], [x1, ym, zr], [x0, ym, zr]], `${group}:roof`, roof);
    }
    counts.buildings++;
  };
  // a mass under a low HIP (the outskirts' register's, register.js): its walls to the eave all round, its roof four
  // slopes to a ridge along its longer side, a hip at each end
  const hip = (x0, y0, x1, y1, z0, ze, zr, wall, roof, group) => {
    plinth(x0, y0, x1, y1, z0, wall, group);
    shell(Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), z0, ze, zr, group);
    hold(x0, y0, x1, y1, z0, zr, `${holder}:${group.slice(8)}`);
    put([[x0, y0, z0], [x1, y0, z0], [x1, y0, ze], [x0, y0, ze]], group, wall, [0, -1, 0]); put([[x1, y0, z0], [x1, y1, z0], [x1, y1, ze], [x1, y0, ze]], group, wall, [1, 0, 0]);
    put([[x1, y1, z0], [x0, y1, z0], [x0, y1, ze], [x1, y1, ze]], group, wall, [0, 1, 0]); put([[x0, y1, z0], [x0, y0, z0], [x0, y0, ze], [x0, y1, ze]], group, wall, [-1, 0, 0]);
    const R = `${group}:roof`, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
    if (Math.abs(x1 - x0) >= Math.abs(y1 - y0)) {
      const r = Math.abs(y1 - y0) / 2, a = Math.min(x0, x1) + r, b = Math.max(x0, x1) - r;
      put([[x0, y0, ze], [x1, y0, ze], [b, ym, zr], [a, ym, zr]], R, roof); put([[x1, y1, ze], [x0, y1, ze], [a, ym, zr], [b, ym, zr]], R, roof);
      put([[x0, y1, ze], [x0, y0, ze], [a, ym, zr]], R, roof); put([[x1, y0, ze], [x1, y1, ze], [b, ym, zr]], R, roof);
    } else {
      const r = Math.abs(x1 - x0) / 2, a = Math.min(y0, y1) + r, b = Math.max(y0, y1) - r;
      put([[x0, y0, ze], [x0, y1, ze], [xm, b, zr], [xm, a, zr]], R, roof); put([[x1, y1, ze], [x1, y0, ze], [xm, a, zr], [xm, b, zr]], R, roof);
      put([[x0, y0, ze], [x1, y0, ze], [xm, a, zr]], R, roof); put([[x1, y1, ze], [x0, y1, ze], [xm, b, zr]], R, roof);
    }
    counts.buildings++;
  };
  // at night a tall box's walls lit in runs along its floors: each floor's run its own length and place (the block's dice)
  const lights = (x0, y0, x1, y1, z0, z1, floorH, R) => {
    if (!night || z1 - z0 < 3 * floorH) return;
    const share = G.night.windows, P = G.night.palette;
    const walls = [[[x0, y0], [x1, y0], [0, -1, 0]], [[x1, y0], [x1, y1], [1, 0, 0]], [[x1, y1], [x0, y1], [0, 1, 0]], [[x0, y1], [x0, y0], [-1, 0, 0]]];
    for (const [a, b, n] of walls) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let z = z0 + floorH; z + floorH <= z1 + 1e-6; z += floorH) {
        if (R() > share) continue;
        const t0 = R() * 0.7, t1 = Math.min(1, t0 + 0.15 + R() * 0.45), at = (t) => [a[0] + (b[0] - a[0]) * t + n[0] * 0.05, a[1] + (b[1] - a[1]) * t + n[1] * 0.05];
        if (L * (t1 - t0) < 2) continue;
        const p = at(t0), q = at(t1), lo = z + floorH * 0.28, hi = z + floorH * 0.82;
        pane([[p[0], p[1], lo], [q[0], q[1], lo], [q[0], q[1], hi], [p[0], p[1], hi]], n, P[Math.floor(R() * P.length)]);
      }
    }
  };

  // ── the water: a plane along each shore, under the land's lowest ──
  // (each band carried out past the map to the horizon, so a shore looks out over open water and an island stands in it)
  const zWater = d.land.range[0] - 1.2, X = Math.max(d.frame.W, d.frame.D) * 2, [wx0, wy0, wx1, wy1] = d.land.rect;
  const sea = { s: [-X, -X, d.frame.W + X, wy0], n: [-X, wy1, d.frame.W + X, d.frame.D + X], w: [-X, wy0, wx0, wy1], e: [wx1, wy0, d.frame.W + X, wy1] };
  for (const w of d.water) { const q = sea[w.side]; put([[q[0], q[1], zWater], [q[2], q[1], zWater], [q[2], q[3], zWater], [q[0], q[3], zWater]], 'geocity:water', col.water); }

  // ── the arterials, each by its own cross-section (roads.js): a road between two walks; its spacer a planted median
  // (or the streetcars' right-of-way) over a kerb; a bike lane painted; a north-south one between the east-west ones'
  // rights-of-way, an east-west one over the crossings (or cut at them, `junctions: 'road'`) ──
  const sec = d.section, NS = d.lines.filter((l) => l.axis === 'ns'), EW = d.lines.filter((l) => l.axis === 'ew'), [lx0, ly0, lx1, ly1] = d.land.rect;
  const runsOf = (spans, lo, hi) => { const out = []; let at = lo; for (const [a, b] of spans.slice().sort((p, q) => p[0] - q[0])) { if (a > at) out.push([at, a]); at = Math.max(at, b); } if (hi > at) out.push([at, hi]); return out; };
  const runsNS = runsOf(EW.map((l) => [l.at - l.half, l.at + l.half]), ly0, ly1), runsEW = runsOf(NS.map((l) => [l.at - l.half, l.at + l.half]), lx0, lx1);
  const across = (l, a, b, p, q) => (l.axis === 'ns' ? [l.at + a, p, l.at + b, q] : [p, l.at + a, q, l.at + b]);
  // each arterial's MOUTHS: where a neighbourhood's own street meets it, its walk opened the street's carriageway wide and
  // the street's road carried across to the arterial's (never a street run into a walk), and nothing stood in it
  const MOUTHS = mouthsOf(d);
  const minus = ([p, q], cuts) => { let out = [[p, q]]; for (const [a, b] of cuts) out = out.flatMap(([u, v]) => (b <= u || a >= v ? [[u, v]] : [...(a > u ? [[u, a]] : []), ...(b < v ? [[b, v]] : [])])); return out.filter(([u, v]) => v - u > 0.05); };
  // (`junctions: 'road'`: at a crossing the road wins: an east-west street's walks and its bands cut at the crossing
  // street's kerbs, the carriageway between them laid as road, its corners still walk)
  const JUNCT = d.spec.junctions === 'road', kerbsNS = NS.map((l) => [l.at - l.road / 2, l.at + l.road / 2]);
  // (`ramps: 'diamond'`, highways.js diamondsOf: each ramp's SLIP ROAD cut out of the walks it runs over and laid as road)
  // Continue asphalt beneath the first ramp panel. A raised walk ending
  // exactly at the foot otherwise protrudes through the incline on hills.
  const SLIPS = (d.slips ?? []).map(slip => {
    const r = d.ramps.find(x => x.id === slip.id), q = [...slip.rect];
    const dir = Math.sign(r.u0 - r.u1);
    q[(r.axis === 'x' ? 0 : 1) + (dir > 0 ? 2 : 0)] += dir * 12;
    return q;
  });
  const unslip = (q) => { let out = [q]; for (const h of SLIPS) out = out.flatMap((r) => (h[0] >= r[2] || h[2] <= r[0] || h[1] >= r[3] || h[3] <= r[1] ? [r] : [[r[0], r[1], h[0], r[3]], [h[2], r[1], r[2], r[3]], [Math.max(r[0], h[0]), r[1], Math.min(r[2], h[2]), h[1]], [Math.max(r[0], h[0]), h[3], Math.min(r[2], h[2]), r[3]]].filter((c) => c[2] - c[0] > 0.05 && c[3] - c[1] > 0.05))); return out; };
  const laid = SLIPS.length ? (q, ...rest) => { for (const c of unslip(q)) drape(c, ...rest); } : drape;
  for (const l of d.lines) {
    const R2 = l.road / 2, M = MOUTHS.get(l.id) ?? [], X = JUNCT && l.axis === 'ew' ? kerbsNS : [];
    for (const [p, q] of l.axis === 'ns' ? runsNS : [[lx0, lx1]]) {
      drape(across(l, -R2, R2, p, q), 'geocity:road', col.road);
      for (const side of [-1, 1]) {
        const cuts = M.filter((m) => m.side === side).map((m) => [m.lo, m.hi]), [o0, o1] = side > 0 ? [R2, l.half] : [-l.half, -R2];
        for (const [u, v] of minus([p, q], [...cuts, ...X])) laid(across(l, o0, o1, u, v), 'geocity:walk', col.walk, KERB);
        for (const [u, v] of [...cuts, ...X]) if (v > p && u < q) drape(across(l, o0, o1, Math.max(u, p), Math.min(v, q)), 'geocity:road', col.road);
      }
      for (const b of l.bands) for (const [u, v] of X.length ? minus([p, q], X) : [[p, q]]) {
        if (b.kind === 'median') laid(across(l, b.from, b.to, u, v), 'geocity:median', col.lawn, KERB);
        else if (b.kind === 'streetcar-row') drape(across(l, b.from, b.to, u, v), 'geocity:streetcar-row', col.row, 0.06);
        else if (b.kind === 'bike') drape(across(l, b.from, b.to, u, v), 'geocity:bike', col.bike, 0.03);
      }
    }
  }
  for (const q of SLIPS) drape(q, 'geocity:road', col.road);

  // ── each neighbourhood: its ground (its streets), a walk round each block, each block's terraced pad and buildings ──
  const glass = G.skin.glass, stone = G.skin.stone, brick = G.skin.brick, roofs = G.skin.roof, office = G.floorH.office, resid = G.floorH.residential;
  const famOf = (fams, id) => fams[strHash(id) % fams.length];
  let firstBlock = null;
  // (what the composed geotowns hand back: their trees, their readouts, and the textures of all)
  const townRepeats = [], towns = {};
  // (read by the seventh generation, ctx.form: the metro's soft ground is the form's land and its trees the form's own,
  // FORM_GROUND and `plants`; its composed towns built so too, their plants carried into the metro's)
  const form = !!ctx.form, townPlants = [];
  let textures = null;
  // an evocation's tiers: its blocks at a building's detail, the neighbourhoods round them as massing, the rest its
  // skyline (each neighbourhood's ground one coarse drape, its tall buildings on it, nothing low)
  const E = d.evoked, detail = new Set(E?.blocks ?? []), massed = E ? new Set(E.regions) : null, lots = [], sacred = [];
  // its MUSEUM (museum.js): an evoked block across a street from where its walk starts built as one, its door a level's
  // door into a building of its own (none where the recipe asks for none: no block changes)
  const museumBlock = d.spec.museum && E ? pickMuseum(d.regions.flatMap((r) => r.blocks), E.blocks) : null, museums = [];
  if (museumBlock) { museumBlock.kind = 'museum'; delete museumBlock.becomes; delete museumBlock.towers; }
  // its CITY HALL (`cityhall`): the same civic front on the next block that can take one, its banners the city's own, its
  // door a level's door into a building of its own (a clerk's desk where work orders are made, gameworld/municipal.js)
  const hallBlock = d.spec.cityhall && E ? pickMuseum(d.regions.flatMap((r) => r.blocks), E.blocks) : null, cityhalls = [];
  if (hallBlock) { hallBlock.kind = 'cityhall'; delete hallBlock.becomes; delete hallBlock.towers; }
  // its WALK-INS (walkins.js): the next blocks after the museum's and city hall's, each built as its civic building, walked into the same way
  const walkins = [];
  for (const { use, block } of d.spec.enter?.length && E ? pickWalkins(d.regions.flatMap((r) => r.blocks), E.blocks, d.spec.enter, [museumBlock, hallBlock].filter(Boolean), E.round > 1 ? d.regions.filter((r) => massed.has(r.id)).flatMap((r) => r.blocks.map((b) => b.id)) : null) : []) { block.kind = 'walkin'; block.walkin = use; delete block.becomes; delete block.towers; }
  // (a facade-detail lot's skin, its walls varied: worn in the other of stone and brick on some, where its grammar builds
  // the other at all; its wall's paint its own, WALL_VARY)
  const builds = (m) => (G.skin.mix?.[m] ?? [1]).some((w) => w > 0) && (G.skin[m] ?? []).length;
  const lotSkin = (l) => {
    const other = l.skin === 'stone' ? 'brick' : l.skin === 'brick' ? 'stone' : null;
    const m = !l.tower && other && builds(other) && strHash(`${l.id}:material`) % 100 < WALL_VARY.swap * 100 ? other : l.skin;
    const out = skinLot(m === l.skin ? l : { ...l, skin: m }, G, seed);
    out.skin.frame = varyWall(out.skin.frame, l.id);
    return out;
  };
  // THE BACK LANDS (backs.js): an evoked neighbourhood's outskirts blocks behind their rows (yards and their fences, a
  // shop row's service yard, a low-rise's lot), its little parks, its school's field and its vacant lots, laid from the
  // geotown's primitives in a side's frame and painted by the town's colours; their trees grown as the street's, their
  // cars the fleet's; read by the seventh generation, the ground under every hard thing claimed from the grass
  const BACKS_ON = !!E && E.evoke !== 'skyline', townCol = BACKS_ON ? townColoursOf(cube) : null, townP = BACKS_ON ? PATTERNS[d.metro.outskirts] ?? PATTERNS['bay-and-gable'] : null, backClaims = [];
  // (`suburbs: 'geotown'`: a played outskirts block's houses each a house type of its outskirts pattern's, suburbs.js;
  // each type at each width and facing one template, stood wherever a house takes it)
  const SUBURB = BACKS_ON && d.spec.suburbs === 'geotown' ? suburbsOf({ pattern: townP, cube, seed, colours: townCol, shade: (hex, n) => (formB ? hex : shadeHex(hex, n, LIGHT)) }) : null, subStamps = new Map();
  const counts2 = { yards: 0, fences: 0, parks: 0 };
  const SIDE_AXES = { w: [[0, 1], [1, 0]], e: [[0, 1], [-1, 0]], s: [[1, 0], [0, 1]], n: [[1, 0], [0, -1]] };
  // (a side's frame: its origin, its u and v in the world; a block's own frame where `s` is null, u along x and v along y)
  const backFrame = (o, s) => { const [ex, ey] = s ? SIDE_AXES[s] : [[1, 0], [0, 1]]; return { xy: (u, v) => [o[0] + ex[0] * u + ey[0] * v, o[1] + ex[1] * u + ey[1] * v], ex, ey }; };
  const layBack = (Fr, fs) => {
    for (const f of fs) {
      const cs = f.corners.map(([u, v, z]) => [...Fr.xy(u, v), z]), o = f.out, want = [Fr.ex[0] * o[0] + Fr.ey[0] * o[1], Fr.ex[1] * o[0] + Fr.ey[1] * o[1], o[2]];
      put(cs, `geocity:back-${f.role}`, f.hex ?? townCol[f.role] ?? townCol.metal, want);
      // (read by the seventh generation: no blade up through a patio, a shed, a path; circles along a thing's top)
      if (form && BACK_CLAIMED.has(f.role) && o[2] >= 0.5) {
        const xs = cs.map((c) => c[0]), ys = cs.map((c) => c[1]), bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys), w = bx1 - bx0, h = by1 - by0, m = Math.min(w, h);
        if (w * h >= 0.25) { const n = Math.max(1, Math.ceil(Math.max(w, h) / Math.max(0.5, m))), r = r5(m * 0.6 + 0.15); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; backClaims.push(w >= h ? [r5(bx0 + w * t), r5((by0 + by1) / 2), r] : [r5((bx0 + bx1) / 2), r5(by0 + h * t), r]); } }
      }
    }
  };
  const growBack = (Fr, ts, key, where = 'low', young = null) => ts.forEach((t, k) => { const [x, y] = Fr.xy(t.u, t.v); plant(where, x, y, t.z, `back:${key}:${k}`, t.h, null, young); });
  const parkBack = (Fr, cs, key) => cs.forEach((c, k) => { const [x, y] = Fr.xy(c.u, c.v); vehicleAt('civilian', x, y, c.z, c.along === 'u' ? Fr.ex : Fr.ey, `back:${key}:${k}`); });
  // (each block's terraces, read again by what is walked into: geocity/podium.js)
  const zOf = new Map();
  let portDump = false;
  // THE DUMP (`dump: true`, metro.js): of the car parks drawn near the eye, the one farthest from its works yard (from its
  // middle, where it keeps none), at least DUMP.lot on each side; null where it asks none or has none (a job unloads at
  // its depot then). Told to a level that asks, `ctx.dumpAt`
  const dumpId = (() => {
    if (d.spec.dump !== true) return null;
    const mid = (b) => [(b.rect[0] + b.rect[2]) / 2, (b.rect[1] + b.rect[3]) / 2], all = d.regions.flatMap((r) => (r.geotown || r.park || (massed && !massed.has(r.id)) ? [] : r.blocks ?? []));
    const works = d.regions.flatMap((r) => r.blocks ?? []).find((b) => d.yards?.[b.id] === 'works'), from = works ? mid(works) : [(d.land.rect[0] + d.land.rect[2]) / 2, (d.land.rect[1] + d.land.rect[3]) / 2];
    const ok = all.filter((b) => b.kind === 'parking' && (d.yards?.[b.id] ?? 'lot') === 'lot' && b.rect[2] - b.rect[0] >= DUMP.lot && b.rect[3] - b.rect[1] >= DUMP.lot);
    const far = (b) => Math.hypot(mid(b)[0] - from[0], mid(b)[1] - from[1]);
    return ok.reduce((m, b) => (!m || far(b) > far(m) + 1e-9 || (Math.abs(far(b) - far(m)) <= 1e-9 && b.id < m.id) ? b : m), null)?.id ?? null;
  })();
  for (const r of d.regions) {
    // (a metro card's machi, towns.js machiTowns: in full only where the evocation centres on it, else as massing)
    if (r.geotown) { town(r, r.geotown.auto ? E?.at !== r.id : massed && !massed.has(r.id)); continue; }
    if (massed && !massed.has(r.id)) { backdrop(r); continue; }
    if (r.park) { drape(r.rect, 'geocity:park', col.park); cityPark(r); continue; }
    drape(r.rect, 'geocity:road', col.road);
    const WALK = walkOf(r);
    // (its alleys, blocks.js: their ground the neighbourhood's road between the halves of the blocks they cut; their dress)
    alleyDress(r);
    for (const b of r.blocks) {
      const [x0, y0, x1, y1] = b.rect, Rb = streamOf(seed, 'scene', b.id), longY = y1 - y0 >= x1 - x0;
      // the walk round it (into the street, at a kerb over it), where the street is the neighbourhood's
      const wk = (s) => b.kind === 'park' || b.sides?.[s]?.kind === 'street';
      if (wk('s')) drape([x0 - (wk('w') ? WALK : 0), y0 - WALK, x1 + (wk('e') ? WALK : 0), y0], 'geocity:walk', col.walk, KERB);
      if (wk('n')) drape([x0 - (wk('w') ? WALK : 0), y1, x1 + (wk('e') ? WALK : 0), y1 + WALK], 'geocity:walk', col.walk, KERB);
      if (wk('w')) drape([x0 - WALK, y0, x0, y1], 'geocity:walk', col.walk, KERB);
      if (wk('e')) drape([x1, y0, x1 + WALK, y1], 'geocity:walk', col.walk, KERB);
      // the pad in terraces along its long side, each level over the walk at its highest corner
      const span = longY ? [y0, y1] : [x0, x1];
      const piece = (a, c) => (longY ? [x0, a, x1, c] : [a, y0, c, y1]);
      let ts = [span];
      const fall = (q) => Math.max(...[[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]].map(([x, yy]) => S(x, yy))) - Math.min(...[[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]].map(([x, yy]) => S(x, yy)));
      const n = Math.max(1, Math.min(8, Math.ceil(fall(b.rect) / STEP)));
      ts = cuts(span[0], span[1], (span[1] - span[0]) / n).slice(0, -1).map((a, k, arr) => [a, k + 1 < arr.length ? arr[k + 1] : span[1]]);
      const terraces = ts.map(([a, c]) => { const q = piece(a, c); return { q, z: Math.max(...[[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]].map(([x, yy]) => S(x, yy))) + KERB }; });
      const zAt = (x, yy) => { const t = terraces.find((tt) => (longY ? yy <= tt.q[3] + 1e-6 : x <= tt.q[2] + 1e-6)) ?? terraces[terraces.length - 1]; return t.z; };
      const padHex = b.kind === 'park' ? col.park : ['tower', 'podium', 'square', 'midrise', 'village'].includes(b.kind) || (b.kind === 'worship' && b.urban) ? col.plaza : b.kind === 'construction' ? col.site : b.kind === 'parking' ? col.lot : b.kind === 'vacant' ? col.scrub : col.lawn;
      const padGroup = IND_GROUND[b.kind]?.[0] ?? (padHex === col.plaza ? 'geocity:paving' : { construction: 'geocity:site', parking: 'geocity:lot', vacant: 'geocity:scrub' }[b.kind] ?? 'geocity:pad');
      // (a block given to the geotown: its block built by the town, the green round it; no pad of the metro's)
      if (b.geotown) { blockTown(b, false); continue; }
      terraces.forEach((t, k) => {
        const [a0, b0, a1, b1] = t.q;
        put([[a0, b0, t.z], [a1, b0, t.z], [a1, b1, t.z], [a0, b1, t.z]], padGroup, IND_GROUND[b.kind]?.[1] ?? padHex);
        // (played, `ctx.play`: the pad holds a body at its foot. A terrace that stands over its walk is a wall to a walker and
        // a car below it, stood on from its level side: its box from under the lowest ground round it to its top)
        if (PLAY) padHolds.push({ q: [a0, b0, a1, b1], top: t.z, bot: Math.min(...[[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([x, yy]) => S(x, yy))) - 1, of: `${b.id}:pad` });
        // its retaining faces: down to the walk on its street sides, down to the terrace below between them
        const edges = [[[a0, b0], [a1, b0], [0, -1, 0], 's'], [[a1, b0], [a1, b1], [1, 0, 0], 'e'], [[a1, b1], [a0, b1], [0, 1, 0], 'n'], [[a0, b1], [a0, b0], [-1, 0, 0], 'w']];
        for (const [p, q, nn, s] of edges) {
          const inner = longY ? (s === 's' && k > 0) || (s === 'n' && k + 1 < terraces.length) : (s === 'w' && k > 0) || (s === 'e' && k + 1 < terraces.length);
          const below = inner ? terraces[k + ((s === 's' || s === 'w') ? -1 : 1)].z : null;
          if (inner && below >= t.z - 1e-6) continue;
          const zb = (pt) => (inner ? below : S(pt[0], pt[1]) + KERB);
          if (t.z - Math.max(zb(p), zb(q)) < 0.02 && t.z - Math.min(zb(p), zb(q)) < 0.02) continue;
          put([[p[0], p[1], zb(p)], [q[0], q[1], zb(q)], [q[0], q[1], t.z], [p[0], p[1], t.z]], 'geocity:retain', col.retain, nn);
        }
      });
      // (played: a block people walk round, its walk's ring: THE PEOPLE below)
      // (a block split for a place's lot, blocks.js `party`: one ring round the whole of it, from its built rest)
      if (PLAY && detail.has(b.id) && !b.urban) { const sib = r.blocks.find((o) => o.urban && o.id.startsWith(`${b.id}.`)); walked.push({ id: b.id, rect: sib ? [Math.min(x0, sib.rect[0]), Math.min(y0, sib.rect[1]), Math.max(x1, sib.rect[2]), Math.max(y1, sib.rect[3])] : [x0, y0, x1, y1] }); }
      // (a block's park laid as the geotown lays one, backs.js: its paths, its playground, its pavilion, its benches, its trees)
      if (b.kind === 'park' && BACKS_ON) {
        const Fr = backFrame([x0, y0], null), K = blockPark(x1 - x0, y1 - y0, { zAt: (u, v) => zAt(...Fr.xy(u, v)), P: townP, R: streamOf(seed, 'backs', b.id) });
        layBack(Fr, K.faces); growBack(Fr, K.trees, b.id, 'dense'); counts2.parks++;
        // (a level that asks, `ctx.parks`, is told its parks: where a groundskeeper's lawn is, round its trees and its
        // things, its gates; nothing drawn for the telling)
        if (Array.isArray(ctx.parks)) ctx.parks.push({ id: b.id, rect: [r5(x0), r5(y0), r5(x1), r5(y1)], z: r5(zAt((x0 + x1) / 2, (y0 + y1) / 2)), trees: K.trees.map((t) => [r5(x0 + t.u), r5(y0 + t.v), r5(t.z)]), things: K.things.map((q) => [r5(x0 + q[0]), r5(y0 + q[1]), r5(x0 + q[2]), r5(y0 + q[3])]), gates: ['s', 'n', 'w', 'e'].filter((k) => ['street', 'arterial'].includes(b.sides?.[k]?.kind)) });
        // (its edge at its streets railed, a gate where its paths come in at each side's middle)
        bordered(b, { x0, y0, x1, y1 }, zAt, { gates: { s: [(x0 + x1) / 2], n: [(x0 + x1) / 2], w: [(y0 + y1) / 2], e: [(y0 + y1) / 2] } });
      }
      if (b.kind === 'park') continue;
      if (!firstBlock || Math.hypot((x0 + x1) / 2 - d.seat[0], (y0 + y1) / 2 - d.seat[1]) < Math.hypot((firstBlock.rect[0] + firstBlock.rect[2]) / 2 - d.seat[0], (firstBlock.rect[1] + firstBlock.rect[3]) / 2 - d.seat[1])) firstBlock = b;
      holder = b.id; zOf.set(b.id, zAt);
      if (detail.has(b.id) && DETAILED.includes(b.kind)) detailed(b, { x0, y0, x1, y1, zAt, Rb });
      else building(b, { x0, y0, x1, y1, longY, zAt, Rb, steps: terraces.slice(1).filter((t, k) => Math.abs(t.z - terraces[k].z) > 1e-6).map((t) => (longY ? t.q[1] : t.q[0])) });
      holder = null;
    }
  }

  /** THE STREET, NEAR (kit.js): along every arterial its paint (lane lines dashed between lanes one way, a double
   *  yellow between a two-way street's directions where no spacer parts them, solid white at its parking and bike
   *  lanes), its streetcars' rails and overhead (a pole at each kerb, a span across, a contact wire over each track),
   *  its lamps at both kerbs (the metro's stride, staggered); at each crossing its crosswalks, a signal on each corner
   *  (the metro's: every crossing signalled), a street-name sign, and on a streetcar line a stop each way past it (a
   *  platform down a right-of-way). All stamped as repeats drawn only near the camera: from far the blocks suffice. */
  function street() {
    const lift = 0.05, at = (l, off, s) => (l.axis === 'ns' ? [l.at + off, s] : [s, l.at + off]), rotAlong = (l) => (l.axis === 'ns' ? Math.PI / 2 : 0);
    // (paint lies on the road: each piece on the plane through its own start, the road's fall along it and across it)
    const fall = (x, yy, ax, len) => { const along = (S(x + (ax ? 0 : len), yy + (ax ? len : 0)) - S(x, yy)) / len, mx = x + (ax ? 0 : len / 2), my = yy + (ax ? len / 2 : 0), over = ax ? (S(mx + 0.5, my) - S(mx - 0.5, my)) : (S(mx, my + 0.5) - S(mx, my - 0.5)); return ax ? [over, along] : [along, over]; };
    const LEN = { dash: 3, line: 10, yellow: 10, rail: 10, bar: 3 };
    const flat = (key, l, off, s) => { const [x, yy] = at(l, off, s); stamp(key, [x, yy, S(x, yy) + lift], rotAlong(l), null, fall(x, yy, l.axis === 'ns', LEN[key] ?? 10)); };
    for (const l of d.lines) {
      const runs = l.axis === 'ns' ? runsNS : runsEW, bands = l.bands.slice().sort((a, b) => a.from - b.from);
      // the lines between bands
      const marks = [];
      for (let i = 0; i + 1 < bands.length; i++) {
        const a = bands[i], b = bands[i + 1], off = a.to;
        if (a.kind === 'travel' && b.kind === 'travel') marks.push([a.dir === b.dir ? 'dash' : 'yellow', off]);
        else if ((a.kind === 'travel') !== (b.kind === 'travel') && ![a.kind, b.kind].some((k) => k === 'median' || k === 'streetcar-row')) marks.push(['line', off]);
      }
      for (const [p, q] of runs) for (const [key, off] of marks) {
        const step = key === 'dash' ? 9 : 10;
        for (let s0 = p + 1; s0 + step <= q - 1 + 1e-6; s0 += step) flat(key, l, off, s0);
      }
      // the streetcars: rails end to end (over the crossings too), and the overhead between kerb poles
      if (l.tracks.length) {
        const lo = l.axis === 'ns' ? ly0 : lx0, hi = l.axis === 'ns' ? ly1 : lx1;
        for (const t of l.tracks) for (let s0 = lo; s0 + 10 <= hi; s0 += 10) flat('rail', l, t.at, s0);
        for (const [p, q] of runs) for (let s0 = p + 6; s0 + POLE <= q; s0 += POLE) {
          for (const side of [-1, 1]) { const [x, yy] = at(l, side * (l.road / 2 + 0.3), s0); stamp(`pole:${facing(l, -side)}`, [x, yy, S(x, yy) + KERB], 0); }
          const [x0w, y0w] = at(l, -(l.road / 2 + 0.3), s0);
          stamp('wire', [x0w, y0w, S(x0w, y0w) + 6.45], l.axis === 'ns' ? 0 : Math.PI / 2, [l.road + 0.6, 1, 1]);
          for (const t of l.tracks) { const [x, yy] = at(l, t.at, s0); stamp('wire', [x, yy, S(x, yy) + 5.6], rotAlong(l), [POLE, 1, 1]); }
        }
      }
      // its lamps at both kerbs, staggered, clear of the crossings
      for (const [p, q] of runs) for (const side of [-1, 1]) for (let s0 = p + 8 + (side > 0 ? LAMP / 2 : 0); s0 <= q - 8; s0 += LAMP) {
        const [x, yy] = at(l, side * (l.road / 2 + 0.5), s0);
        stamp(`lamp:${facing(l, -side)}`, [x, yy, S(x, yy) + KERB], 0);
      }
      // its furniture: a bin by each crossing at each kerb, a hydrant along one, and where the city is close-built
      // (the core, the frame) benches, bike rings and, at a corner, newspaper boxes
      const kerb = (side, o, s0, key, rot = 0) => { const [x, yy] = at(l, side * (l.road / 2 + o), s0); stamp(key, [x, yy, S(x, yy) + KERB], rot); };
      const dense = (s0) => { const [x, yy] = at(l, 0, s0); return d.heights.storeysAt(x, yy).ring !== 'outskirts'; };
      for (const [p, q] of runs) {
        if (q - p < 30) continue;
        for (const side of [-1, 1]) { kerb(side, 1.4, p + 12, 'bin'); kerb(side, 1.4, q - 12, 'bin'); }
        for (let s0 = p + 25; s0 <= q - 20; s0 += HYDRANT) kerb(1, 0.9, s0, 'hydrant');
        for (let s0 = p + 40; s0 <= q - 30; s0 += BENCH) if (dense(s0)) for (const side of [-1, 1]) {
          kerb(side, l.half - l.road / 2 - 1.1, s0, `bench:${facing(l, -side)}`);
          for (let k = 0; k < 3; k++) kerb(side, 1.6, s0 + 9 + k * 1.3, 'ring', l.axis === 'ns' ? Math.PI / 2 : 0);
        }
        if (dense(p + 6)) kerb(-1, l.half - l.road / 2 - 0.7, p + 6, `papers:${facing(l, 1)}`);
        // its street trees in their pits, where the city is close-built, clear of its lamps
        for (const side of [-1, 1]) for (let s0 = p + 14 + (side > 0 ? TREE.pit / 2 : 0); s0 <= q - 10; s0 += TREE.pit) {
          const lampAt = (s0 - (p + 8 + (side > 0 ? LAMP / 2 : 0))) % LAMP;
          if (!dense(s0) || lampAt < 2 || lampAt > LAMP - 2) continue;
          kerb(side, 1.3, s0, 'pit');
          const [x, yy] = at(l, side * (l.road / 2 + 1.3), s0), [cx, cy] = at(l, 0, s0);
          plant('sidewalk', x, yy, S(x, yy) + KERB, `${l.id}:${side}:${Math.round(s0)}`, null, Math.atan2(cy - yy, cx - x));
        }
        // (a WORK ZONE in its parking lane on some runs, its own dice: never under a highway's deck, by a streetcar's track)
        const pk = l.bands.filter((bd) => bd.kind === 'parking');
        if (pk.length && q - p > 70 && dense((p + q) / 2) && !l.tracks.length && !(d.highways ?? []).some((h) => h.along === l.id)) {
          const RW = streamOf(seed, 'arterial-works', `${l.id}:${Math.round(p)}`);
          if (RW() < DOWNTOWN.works.arterial) {
            const bd = pk[RW() < 0.5 ? 0 : pk.length - 1], side = Math.sign((bd.from + bd.to) / 2) || 1, s0 = p + 25 + RW() * (q - p - 50);
            workZone({ s: s0, sd: side, dir: l.axis === 'ns' ? side : -side, kerb: Math.max(Math.abs(bd.from), Math.abs(bd.to)), lane: Math.min(Math.abs(bd.from), Math.abs(bd.to)), pt: (sd, ss, o) => at(l, sd * o, ss), rot: l.axis === 'ns' ? 0 : Math.PI / 2, key: `works:${l.id}:${Math.round(p)}`, R: RW });
          }
        }
      }
    }
    // the crossings
    for (const a of NS) for (const b of EW) {
      const x = a.at, yy = b.at, z = S(x, yy);
      // crosswalks across each arm, just outside the crossing; stop bars behind them
      for (const sy of [-1, 1]) for (let o = -a.road / 2 + 0.6; o <= a.road / 2 - 0.6; o += 1.2) { const bx = x + o, by = yy + sy * (b.half + 0.6) + (sy < 0 ? -3 : 0); stamp('bar', [bx, by, S(bx, by) + lift], Math.PI / 2, null, fall(bx, by, true, LEN.bar)); }
      for (const sx of [-1, 1]) for (let o = -b.road / 2 + 0.6; o <= b.road / 2 - 0.6; o += 1.2) { const bx = x + sx * (a.half + 0.6) + (sx < 0 ? -3 : 0), by = yy + o; stamp('bar', [bx, by, S(bx, by) + lift], 0, null, fall(bx, by, false, LEN.bar)); }
      // a signal on each corner, the diagonal pairs reaching over the two roads; a street-name sign on one
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const px = x + sx * (a.road / 2 + 0.9), py = yy + sy * (b.road / 2 + 0.9), face = sx * sy > 0 ? (sx > 0 ? 'w' : 'e') : (sy > 0 ? 's' : 'n');
        stamp(`signal:${face}`, [px, py, S(px, py) + KERB], 0);
      }
      const gx = x + a.road / 2 + 1.6, gy = yy + b.road / 2 + 1.6;
      const sign = stamp('sign', [gx, gy, S(gx, gy) + KERB], 0);
      if (signRoads) signRoads.set(sign, [x, yy]);
      // a streetcar line's stops, each way past the crossing (its right-of-way's on a platform beside its track)
      for (const l of [a, b]) {
        if (!l.tracks.length) continue;
        const o = l === a ? b : a, row = l.bands.some((x2) => x2.kind === 'streetcar-row');
        for (const t of l.tracks) {
          const s0 = (l === a ? yy : x) + t.dir * (o.half + 4), side = Math.sign(t.at) || 1;
          if (row) {
            const pa = side * (Math.abs(t.at) - 0.9) , pb = side * (Math.abs(t.at) - 3.1), q0 = Math.min(s0, s0 + t.dir * 30), q1 = Math.max(s0, s0 + t.dir * 30);
            drape(across(l, Math.min(pa, pb), Math.max(pa, pb), q0, q1), 'geocity:platform', col.platform, 0.3);
            const [px, py] = at(l, (pa + pb) / 2, s0 + t.dir * 4);
            stamp(`stop:${facing(l, side)}`, [px, py, S(px, py) + 0.3], 0);
          } else {
            const [px, py] = at(l, side * (l.road / 2 + 0.8), s0);
            stamp(`stop:${facing(l, -side)}`, [px, py, S(px, py) + KERB], 0);
            const [bx2, by2] = at(l, side * (l.road / 2 + 2.6), s0 + t.dir * 6);
            stamp(`bench:${facing(l, -side)}`, [bx2, by2, S(bx2, by2) + KERB], 0);
          }
        }
      }
    }
  }
  /** Each built neighbourhood's own streets, near: in the outskirts a wooden hydro pole every HYDRO metres along one
   *  side (its crossarm, three wires on to the next, a lamp hung off it over the road), a hydrant along the other; in
   *  the core and the frame the metro's kerb lamps at both kerbs and a bin at each end; round a square benches facing
   *  its planting, bins at its corners, bollards along its edges. The skyline's neighbourhoods none. */
  function streetsNear() {
    for (const r of d.regions) {
      if (r.park || (massed && !massed.has(r.id))) continue;
      const low = r.builds === 'outskirts', WALK = walkOf(r);
      for (const st of r.streets) {
        const ns = st.axis === 'ns', kerbOff = st.w / 2 - WALK + 0.4, pt = (side, s0, o = kerbOff) => (ns ? [st.at + side * o, s0] : [s0, st.at + side * o]);
        const side = streamOf(seed, 'scene', `hydro:${st.id}`)() < 0.5 ? -1 : 1;
        const face = (sd) => (ns ? (sd > 0 ? 'w' : 'e') : (sd > 0 ? 's' : 'n'));
        for (const [a, b] of st.runs) {
          if (b - a < 20) continue;
          if (low) {
            let prev = null, pole = 0;
            for (let s0 = a + 6; s0 <= b - 6; s0 += HYDRO) {
              const [x, yy] = pt(side, s0), z = S(x, yy) + KERB;
              stamp(`hydro:${face(side)}`, [x, yy, z], 0);
              // (a transformer's can hung on every fourth pole)
              if (pole++ % 4 === 2) stamp(`can:${face(side)}`, [x, yy, z], 0);
              if (prev) for (const o of [-0.9, 0, 0.9]) {
                const p0 = ns ? [prev[0] + o, prev[1]] : [prev[0], prev[1] + o];
                stamp('wire', [p0[0], p0[1], (prev[2] + z) / 2 + 10.05], ns ? Math.PI / 2 : 0, [HYDRO, 1, 1]);
              }
              prev = [x, yy, z];
            }
            for (let s0 = a + 30; s0 <= b - 10; s0 += HYDRANT) { const [x, yy] = pt(-side, s0); stamp('hydrant', [x, yy, S(x, yy) + KERB], 0); }
            // its trees on the verge each side (a streetcar suburb's boulevard), clear of its poles
            for (const sd of [-1, 1]) for (let s0 = a + 9 + (sd > 0 ? TREE.verge / 2 : 0); s0 <= b - 9; s0 += TREE.verge) {
              if (sd === side && Math.abs(((s0 - a - 6) % HYDRO + HYDRO) % HYDRO) < 2.5) continue;
              // (a tree stands on the walk, TREE.kerb behind the kerb: the street's ground is its carriageway and its walks,
              // no verge between them, so a tree before the kerb would stand where a car parks and drives)
              const [x, yy] = pt(sd, s0, st.w / 2 - WALK + TREE.kerb), [cx, cy] = pt(sd, s0, 0);
              // (and clear of every crossing: none in a street that crosses its own, nor in the corner's sight lines, TREE.corner
              // past that street's walks)
              if (r.streets.some((o) => o !== st && o.axis !== st.axis && Math.abs((o.axis === 'ns' ? x : yy) - o.at) < o.w / 2 + TREE.corner)) continue;
              // (a sidewalk tree: small, in its box of soil in the walk)
              plant('sidewalk', x, yy, S(x, yy) + KERB, `${st.id}:${sd}:${Math.round(s0)}`, null, Math.atan2(cy - yy, cx - x));
              stamp('soil', [x, yy, S(x, yy) + KERB], ns ? Math.PI / 2 : 0);
            }
          } else {
            for (const sd of [-1, 1]) for (let s0 = a + 8 + (sd > 0 ? LAMP / 2 : 0); s0 <= b - 8; s0 += LAMP) { const [x, yy] = pt(sd, s0); stamp(`lamp:${face(sd)}`, [x, yy, S(x, yy) + KERB], 0); }
            for (const s0 of [a + 6, b - 6]) { const [x, yy] = pt(1, s0, kerbOff + 0.8); stamp('bin', [x, yy, S(x, yy) + KERB], 0); }
            downtownStreet(r, st, a, b, { WALK, pt, face, ns });
          }
        }
      }
      for (const b of r.blocks.filter((x) => x.kind === 'square')) {
        const [x0, y0, x1, y1] = b.rect, e = Math.min(x1 - x0, y1 - y0) * 0.18, z = S((x0 + x1) / 2, (y0 + y1) / 2) + KERB;
        // (a landmark's square keeps its benches off its landmark's walls)
        const lm = b.landmark ? landmarkMass(b.landmark, { x0, y0, x1, y1 }) : null, clear = (px, py) => !lm || px < lm.x0 - 1.5 || px > lm.x1 + 1.5 || py < lm.y0 - 1.5 || py > lm.y1 + 1.5;
        for (const [k, f] of [[[x0 + e - 1.2, null], 'e'], [[x1 - e + 1.2, null], 'w'], [[null, y0 + e - 1.2], 'n'], [[null, y1 - e + 1.2], 's']]) for (let t = 0.2; t < 0.81; t += 0.2) {
          const px = k[0] ?? x0 + e + (x1 - x0 - 2 * e) * t, py = k[1] ?? y0 + e + (y1 - y0 - 2 * e) * t;
          if (clear(px, py)) stamp(`bench:${f}`, [px, py, z], 0);
        }
        for (const [cx, cy] of [[x0 + 2, y0 + 2], [x1 - 2, y0 + 2], [x1 - 2, y1 - 2], [x0 + 2, y1 - 2]]) stamp('bin', [cx, cy, z], 0);
        for (let x = x0 + 2; x <= x1 - 2; x += 4) for (const yy of [y0 + 0.5, y1 - 0.5]) stamp('bollard', [x, yy, z], 0);
      }
    }
  }
  /** A WORK ZONE in a street's kerb lane (DOWNTOWN.works): a crew's vehicle (the city's works pickup or van, a delivery's
   *  box truck on some) standing in it at `s`, a barrier behind it, cones tapered from the kerb out to the lane's edge
   *  coming up to it (`dir` the way its traffic runs) and along that edge past it. `pt(side, s, offset)` the street's
   *  frame; `kerb` its kerb's offset, `lane` its lane's edge. */
  function workZone({ s, sd, dir, kerb, lane, pt, rot, key, R }) {
    const WK = DOWNTOWN.works, on = (x, y) => S(x, y) + 0.03;
    const [vx, vy] = pt(sd, s, (kerb + lane) / 2 + 0.3);
    vehicleAt(R() < WK.utility ? 'utility' : 'delivery', vx, vy, S(vx, vy), rot ? [dir, 0] : [0, dir], `${key}:crew`);
    const [bx, by] = pt(sd, s - dir * 5.5, (kerb + lane) / 2); stamp('barrier', [bx, by, on(bx, by)], rot);
    // (the taper: from the kerb out to the lane's edge over its length, coming up to it)
    for (let k = 0; k <= WK.taper; k++) { const f = k / WK.taper, [x, y] = pt(sd, s - dir * (WK.lead - f * (WK.lead - 7)), kerb - 0.4 - f * (kerb - 0.4 - lane)); stamp('cone', [x, y, on(x, y)], 0); }
    for (let t = -7 + WK.cone; t <= WK.past; t += WK.cone) { const [x, y] = pt(sd, s + dir * t, lane); stamp('cone', [x, y, on(x, y)], 0); }
    counts.works = (counts.works ?? 0) + 1;
  }
  /** AN ALLEY'S DRESS (blocks.js `alleys`, near the camera): dumpsters along its walls, bags by some, oil stains down it
   *  and a manhole cover, wires slung across it overhead, a car or a van stood in some (ALLEY). */
  function alleyDress(r) {
    if (!BACKS_ON) return;
    for (const al of r.alleys ?? []) {
      const ew = al.axis === 'ew', P = (s, o) => (ew ? [s, al.at + o] : [al.at + o, s]), R = streamOf(seed, 'alley', al.id), h = al.w / 2, AD = ALLEY, len = al.hi - al.lo;
      const face = (sd) => (ew ? (sd > 0 ? 's' : 'n') : (sd > 0 ? 'w' : 'e'));
      // (a car or a van stood in some, against one wall)
      const car = R() < AD.car && len > 24 ? { sd: R() < 0.5 ? -1 : 1, s: al.lo + 10 + R() * (len - 20) } : null;
      if (car) { const [x, y] = P(car.s, car.sd * (h - 1.25)); vehicleAt(R() < 0.5 ? 'delivery' : 'civilian', x, y, S(x, y), ew ? [1, 0] : [0, 1], `${al.id}:car`); }
      for (let s = al.lo + AD.dumpster[0] + R() * 6; s <= al.hi - 5; s += AD.dumpster[1] + R() * 8) {
        const sd = R() < 0.5 ? -1 : 1;
        if (car && car.sd === sd && Math.abs(s - car.s) < 6) continue;
        const [x, y] = P(s, sd * (h - 0.72)); stamp(`dumpster:${face(sd)}`, [x, y, S(x, y)], 0);
        if (R() < AD.bags) { const [bx, by] = P(s + 1.7, sd * (h - 0.55)); stamp('bags', [bx, by, S(bx, by)], 0); }
      }
      for (let s = al.lo + 4; s <= al.hi - 4; s += AD.stain) if (R() < 0.5) { const [x, y] = P(s + R() * 3, (R() - 0.5) * h); stamp('stain', [x, y, S(x, y) + 0.012], 0); }
      { const [x, y] = P((al.lo + al.hi) / 2, 0); stamp('manhole', [x, y, S(x, y) + 0.02], 0); }
      for (let s = al.lo + 6; s <= al.hi - 4; s += AD.wire) { const [x, y] = P(s, -h); stamp('wire', [x, y, S(x, y) + AD.wireZ[0] + R() * (AD.wireZ[1] - AD.wireZ[0])], ew ? Math.PI / 2 : 0, [al.w, 1, 1]); }
      // (its lamps on its walls, each side by turns: a pool of light under each at night)
      for (let s = al.lo + 5, k = 0; s <= al.hi - 4; s += NIGHT_CITY.alleyLamp, k++) { const sd = k % 2 ? 1 : -1, [x, y] = P(s, sd * (h - 0.05)); stamp(`walllamp:${face(sd)}`, [x, y, S(x, y)], 0); }
      counts.alleys = (counts.alleys ?? 0) + 1;
    }
  }
  /** Whether a point stands on a carriageway: an arterial's road, or a neighbourhood's own street's. */
  function roadAt(x, y) {
    if (d.lines.some((l) => Math.abs((l.axis === 'ns' ? x : y) - l.at) < l.road / 2 + 0.4)) return true;
    return d.regions.some((r) => x >= r.rect[0] && x <= r.rect[2] && y >= r.rect[1] && y <= r.rect[3] && (r.streets ?? []).some((st) => Math.abs((st.axis === 'ns' ? x : y) - st.at) < st.w / 2 - walkOf(r) + 0.4));
  }
  /** A DOWNTOWN STREET (the core's and the frame's own streets, near: DOWNTOWN): its centre line dashed; a zebra at
   *  each crossing of another of its neighbourhood's streets and where it meets an arterial; cars parked along both
   *  kerbs, a meter every second bay, clear of its crossings and its hydrants; its trees in their pits along both walks,
   *  between its lamps; a hydrant and a rack of newspaper boxes by its corners; and its life on its own dice: manhole
   *  covers, oil stains where cars stand, a utility cabinet, a mailbox, a vendor's cart. */
  function downtownStreet(r, st, a, b, { WALK, pt, face, ns }) {
    const half = st.w / 2 - WALK, D = DOWNTOWN, R = streamOf(seed, 'downtown', `${st.id}:${Math.round(a)}`), lift = 0.03;
    const crosses = r.streets.filter((o) => o !== st && o.axis !== st.axis).map((o) => [o.at - o.w / 2, o.at + o.w / 2]).filter(([p, q]) => q > a && p < b);
    const near = (s0, m) => s0 < a + m || s0 > b - m || crosses.some(([p, q]) => s0 > p - m && s0 < q + m);
    const rot = ns ? Math.PI / 2 : 0;
    // its centre line
    for (let s0 = a + 4; s0 + 3 <= b - 4; s0 += D.dash) if (!near(s0, 1) && !near(s0 + 3, 1)) { const [x, y] = pt(1, s0, 0); stamp('dash', [x, y, S(x, y) + lift], rot); }
    // its zebras: before and after each crossing, and at each end where it meets an arterial
    const zebra = (s0) => { for (let o = -half + 0.6; o <= half - 0.6 + 1e-6; o += 1.2) { const [x, y] = pt(1, s0, o); stamp('bar', [x, y, S(x, y) + lift], rot); } };
    for (const [p, q] of crosses) { if (p - 3.6 > a + 1) zebra(p - 3.6); if (q + 3.6 < b - 1) zebra(q + 0.6); }
    zebra(a + 0.6); zebra(b - 3.6);
    // A WORK ZONE on some (its own dice): a crew's vehicle in its parking lane, cones tapered round it, a barrier behind
    const RW = streamOf(seed, 'downtown-works', `${st.id}:${Math.round(a)}`), WK = DOWNTOWN.works;
    let zone = null;
    if (b - a > 2 * D.clear + 30 && RW() < WK.share) { const sd = RW() < 0.5 ? -1 : 1, s = a + D.clear + 12 + RW() * (b - a - 2 * D.clear - 24); if (!near(s, 14)) zone = { sd, s }; }
    // its cars along both kerbs, a meter every second bay
    for (const sd of [-1, 1]) {
      const o = half - D.park, nose = ns ? [0, sd] : [-sd, 0];
      let k = 0;
      for (let s0 = a + D.clear; s0 <= b - D.clear; s0 += D.bay) {
        if (near(s0, D.clear)) continue;
        if (k++ % 2 === 0) { const [mx, my] = pt(sd, s0, half + 0.35); stamp('meter', [mx, my, S(mx, my) + KERB], 0); }
        // (the bay's roll drawn whatever it holds, so the street's other cars stand where they did)
        const roll = R();
        if (zone && zone.sd === sd && Math.abs(s0 - zone.s) < WK.reach) continue;
        if (roll > D.parked) continue;
        const [x, y] = pt(sd, s0, o);
        vehicleAt('civilian', x, y, S(x, y), nose, `curb:${st.id}:${sd}:${Math.round(s0)}`);
      }
    }
    if (zone) workZone({ s: zone.s, sd: zone.sd, dir: ns ? zone.sd : -zone.sd, kerb: half, lane: half - 2 * D.park - 1.2, pt, rot: ns ? 0 : Math.PI / 2, key: `works:${st.id}:${Math.round(a)}`, R: RW });
    // its trees in their pits along both walks, between its lamps
    for (const sd of [-1, 1]) for (let s0 = a + 14 + (sd > 0 ? D.tree / 2 : 0); s0 <= b - 10; s0 += D.tree) {
      if (near(s0, TREE.corner + 4)) continue;
      const lampAt = (s0 - (a + 8 + (sd > 0 ? LAMP / 2 : 0))) % LAMP;
      if (Math.min(Math.abs(lampAt), LAMP - Math.abs(lampAt)) < 3) continue;
      const [x, y] = pt(sd, s0, half + TREE.kerb), [cx, cy] = pt(sd, s0, 0);
      plant('sidewalk', x, y, S(x, y) + KERB, `downtown:${st.id}:${sd}:${Math.round(s0)}`, null, Math.atan2(cy - y, cx - x));
      stamp('soil', [x, y, S(x, y) + KERB], rot);
    }
    // ITS LIFE (its own dice, so nothing else on it moves): manhole covers down its middle, oil stains where cars stand,
    // a utility cabinet and a mailbox by its corners, a vendor's cart on some
    const RL = streamOf(seed, 'downtown-life', `${st.id}:${Math.round(a)}`), L0 = DOWNTOWN.life;
    for (let s0 = a + 12 + RL() * L0.manhole; s0 <= b - 8; s0 += L0.manhole * (0.7 + 0.6 * RL())) { if (near(s0, 2)) continue; const [x, y] = pt(1, s0, (RL() - 0.5) * half * 0.8); stamp('manhole', [x, y, S(x, y) + lift], 0); }
    for (const sd of [-1, 1]) for (let s0 = a + D.clear; s0 <= b - D.clear; s0 += D.bay) if (!near(s0, D.clear) && RL() < L0.stain) { const [x, y] = pt(sd, s0 + (RL() - 0.5) * 2, half - D.park); stamp('stain', [x, y, S(x, y) + 0.012], 0); }
    { const [cx, cy] = pt(1, a + 5, half + 1.6); if (RL() < L0.cabinet) stamp('cabinet', [cx, cy, S(cx, cy) + KERB], 0); }
    { const [mx, my] = pt(-1, b - 6.5, half + 0.6); if (RL() < L0.mailbox) stamp('mailbox', [mx, my, S(mx, my) + KERB], 0); }
    { const [vx, vy] = pt(RL() < 0.5 ? 1 : -1, a + 13, half + 1.2); if (RL() < L0.cart) stamp('cart', [vx, vy, S(vx, vy) + KERB], ns ? Math.PI / 2 : 0); }
    // a hydrant and a rack of newspaper boxes by its corners
    for (const [s0, sd] of [[a + 9, 1], [b - 9, -1]]) {
      const [hx, hy] = pt(sd, s0, half + 0.5); stamp('hydrant', [hx, hy, S(hx, hy) + KERB], 0);
      const [px, py] = pt(-sd, s0 + (s0 < (a + b) / 2 ? 3 : -3), half + 0.6); stamp(`papers:${face(-sd)}`, [px, py, S(px, py) + KERB], 0);
    }
  }
  /** The way a kerb piece on `side` of a line reaches (toward its road: −side). */
  function facing(l, toward) { return l.axis === 'ns' ? (toward > 0 ? 'e' : 'w') : (toward > 0 ? 'n' : 's'); }

  /** A geotown's neighbourhood (towns.js): the green round its frame on the land, and the town itself, built by the
   *  geotown (geotown/scene.js, on the metro's land, at the metro's hour) and stood in its frame's place; its trees
   *  drawn near the camera only, like the metro's. As the skyline sees it: its houses as boxes on its pads. */
  function town(r, far) {
    const T = r.geotown, [ox, oy] = T.origin, W = T.frame.W, D = T.frame.D, [x0, y0, x1, y1] = r.rect, urban = !!T.spec.urban;
    // (round an urban machi its strip paved, a city's: no lawn)
    for (const q of [[x0, y0, x1, oy], [x0, oy + D, x1, y1], [x0, oy, ox, oy + D], [ox + W, oy, x1, oy + D]]) if (q[2] - q[0] > 0.05 && q[3] - q[1] > 0.05) drape(q, urban ? 'geocity:walk' : 'geocity:margin', urban ? col.walk : col.lawn, 0, far ? FAR_CELL : CELL);
    if (far) {
      drape([ox, oy, ox + W, oy + D], 'geocity:ground', urban ? mix(col.walk, col.road, 0.45) : mix(col.lawn, col.road, 0.35), 0, FAR_CELL);
      const pads = new Map(T.design.plots.map((pl) => [pl.id, pl.pad])), plotType = new Map(T.design.plots.map((pl) => [pl.id, pl.type]));
      for (const sf of T.design.surfaces.filter((x) => x.cls === 'house' && x.plot)) {
        const q = sf.rect, z = (pads.get(sf.plot) ?? T.field((q[0] + q[2]) / 2, (q[1] + q[3]) / 2));
        // (an urban machi's as a city's concrete: its apartment blocks taller, its walls and flat roofs grey)
        if (urban) { const ty = plotType.get(sf.plot), k = URBAN_FAR.tall[ty] ?? 1; box(ox + q[0], oy + q[1], ox + q[2], oy + q[3], z, z + OUT.house.far * k, URBAN_FAR.walls[strHash(sf.plot) % URBAN_FAR.walls.length], URBAN_FAR.roof, 'geocity:low'); continue; }
        box(ox + q[0], oy + q[1], ox + q[2], oy + q[3], z, z + OUT.house.far, OUT.walls[strHash(sf.plot) % OUT.walls.length], OUT.roofs[0], 'geocity:low');
      }
      return;
    }
    const P = assembleGeotownScene({ kind: 'geocube', cube: m.cube, show: 'geotown', seed: T.seed, ...(m.crowns !== undefined ? { crowns: m.crowns } : {}), ...(m.hour !== undefined ? { hour: m.hour } : {}), ...(m.clouds !== undefined ? { clouds: m.clouds } : {}), geotown: ENTER && T.spec.shops === undefined ? { ...T.spec, shops: ENTER } : T.spec, walk: false }, { field: T.field, ...(T.streets ? { streets: T.streets } : {}), ...(form ? { form: true, ...(formB ? { formBuildings: true } : {}) } : {}) });
    const mv = (p) => [r5(p[0] + ox), r5(p[1] + oy), p[2]], at0 = faces.length;
    for (const f of P.faces) faces.push({ ...f, corners: f.corners.map(mv) });
    seamsOf.push({ id: r.id, rect: [ox, oy, ox + W, oy + D], from: at0, to: faces.length });
    if (P.plants) townPlants.push({ p: P.plants, at: [ox, oy] });
    // (its houses' boxes, in the metro's frame)
    for (const c of P.colliders ?? []) colliders.push({ ...c, min: P3(mv(c.min)), max: P3(mv(c.max)), of: `${r.id}:${c.of}` });
    for (const rp of P.repeats ?? []) townRepeats.push({ ...rp, group: `geocity:town-${rp.group ?? 'repeat'}`, transforms: rp.transforms.map((t) => ({ ...t, pos: mv(t.pos) })), near: storeRing(rp) });
    if (P.textures) textures = { ...(textures || {}), ...P.textures };
    towns[r.id] = { grid: T.design.spec.grid ?? null, streetscape: T.design.pattern?.streetscape, ...(T.design.spec.plan ? { plan: T.design.spec.plan, layout: T.design.spec.layout, ports: T.design.ports.length } : {}), frame: T.frame, origin: T.origin, counts: P.geotown.counts, laws: P.geotown.laws.filter((l) => !l.ok).map((l) => `${l.law}: ${l.value}`) };
  }

  /** A block given to the geotown (towns.js blockTownsOf): its segment built by the geotown (on the metro's land, at its
   *  hour), only what stands on its block (its streets the metro's), shifted into the metro's block; the green round it.
   *  As the skyline sees it: its houses as boxes. */
  function blockTown(b, far) {
    const T = b.geotown, [dx, dy] = T.shift, g = T.rect, q = [g[0] + dx, g[1] + dy, g[2] + dx, g[3] + dy], [x0, y0, x1, y1] = b.rect;
    for (const s2 of [[x0, y0, x1, Math.max(y0, q[1])], [x0, Math.min(y1, q[3]), x1, y1], [x0, Math.max(y0, q[1]), Math.max(x0, q[0]), Math.min(y1, q[3])], [Math.min(x1, q[2]), Math.max(y0, q[1]), x1, Math.min(y1, q[3])]]) if (s2[2] - s2[0] > 0.05 && s2[3] - s2[1] > 0.05) drape(s2, 'geocity:margin', col.lawn, KERB, far ? FAR_CELL : CELL);
    const inside = (x, y) => x >= g[0] - 0.3 && x <= g[2] + 0.3 && y >= g[1] - 0.3 && y <= g[3] + 0.3;
    if (far) {
      const pads = new Map(T.design.plots.map((pl) => [pl.id, pl.pad])), plotType = new Map(T.design.plots.map((pl) => [pl.id, pl.type]));
      for (const sf of T.design.surfaces.filter((x) => x.cls === 'house' && x.plot && x.block === T.block)) {
        const r0 = sf.rect, z = pads.get(sf.plot) ?? T.field((r0[0] + r0[2]) / 2, (r0[1] + r0[3]) / 2);
        box(r0[0] + dx, r0[1] + dy, r0[2] + dx, r0[3] + dy, z, z + OUT.house.far, OUT.walls[strHash(sf.plot) % OUT.walls.length], OUT.roofs[0], 'geocity:low');
      }
      return;
    }
    const P = assembleGeotownScene({ kind: 'geocube', cube: m.cube, show: 'geotown', seed: T.seed, ...(m.crowns !== undefined ? { crowns: m.crowns } : {}), ...(m.hour !== undefined ? { hour: m.hour } : {}), ...(m.clouds !== undefined ? { clouds: m.clouds } : {}), geotown: ENTER && T.spec.shops === undefined ? { ...T.spec, shops: ENTER } : T.spec, walk: false }, { field: T.field, ...(T.streets ? { streets: T.streets } : {}), ...(form ? { form: true, ...(formB ? { formBuildings: true } : {}) } : {}) });
    const mv = (p) => [r5(p[0] + dx), r5(p[1] + dy), p[2]], at0 = faces.length;
    for (const f of P.faces) {
      const c = f.corners, cx = c.reduce((a, p) => a + p[0], 0) / c.length, cy = c.reduce((a, p) => a + p[1], 0) / c.length;
      if (inside(cx, cy)) faces.push({ ...f, corners: c.map(mv) });
    }
    seamsOf.push({ id: b.id, rect: q, from: at0, to: faces.length });
    if (P.plants) townPlants.push({ p: P.plants, at: [dx, dy], keep: (x, y) => inside(x, y) });
    // (the boxes of what stands on its block, in the metro's frame, cut to the block: a front's steps the crop leaves
    // out never stand on the metro's walk)
    for (const c of P.colliders ?? []) {
      if (!inside((c.min[0] + c.max[0]) / 2, (c.min[1] + c.max[1]) / 2)) continue;
      const lo = mv(c.min), hi = mv(c.max), mn = [Math.max(lo[0], x0), Math.max(lo[1], y0), lo[2]], mx = [Math.min(hi[0], x1), Math.min(hi[1], y1), hi[2]];
      if (mx[0] > mn[0] && mx[1] > mn[1]) colliders.push({ ...c, min: P3(mn), max: P3(mx), of: `${b.id}:${c.of}` });
    }
    for (const rp of P.repeats ?? []) {
      const ts = rp.transforms.filter((t) => inside(t.pos[0], t.pos[1]));
      if (ts.length) townRepeats.push({ ...rp, group: `geocity:town-${rp.group ?? 'repeat'}`, transforms: ts.map((t) => ({ ...t, pos: mv(t.pos) })), near: storeRing(rp) });
    }
    if (P.textures) textures = { ...(textures || {}), ...P.textures };
    towns[b.id] = { segment: T.spec.segment ?? null, streetscape: T.design.pattern.streetscape, rect: q.map(r5), laws: P.geotown.laws.filter((l) => !l.ok).map((l) => `${l.law}: ${l.value}`) };
  }

  /** A neighbourhood as the skyline sees it: its ground one coarse drape, its tall buildings standing on it. */
  function backdrop(r) {
    if (r.park) { drape(r.rect, 'geocity:park', col.park, 0, FAR_CELL); return; }
    drape(r.rect, 'geocity:ground', r.builds === 'outskirts' ? mix(col.lawn, col.road, 0.35) : mix(col.plaza, col.road, 0.5), 0, FAR_CELL);
    for (const b of r.blocks) {
      if (b.kind === 'park') continue;
      const [x0, y0, x1, y1] = b.rect, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, z = S(cx, cy) + KERB, longY = y1 - y0 >= x1 - x0;
      if (b.geotown) { blockTown(b, true); continue; }
      if (TALL.includes(b.kind) || b.kind === 'construction' || INDUSTRY_SEGMENTS.includes(b.kind) || CIVIC_SEGMENTS.includes(b.kind) || b.landmark) { building(b, { x0, y0, x1, y1, longY, zAt: () => z, Rb: streamOf(seed, 'scene', b.id), far: true }); continue; }
      if (b.kind === 'parking' || b.kind === 'vacant') continue;
      // the low fabric as the skyline sees it: a flat mass along each long side, at the block's storeys
      const dp = Math.min(HOUSE_D + SETBACK, (longY ? x1 - x0 : y1 - y0) / 2 - 3), zt = z + Math.max(1, b.storeys.median) * STOREY + 1.5, hex = mix(OUT.walls[strHash(b.id) % OUT.walls.length], col.road, 0.25);
      if (dp < 6) continue;
      for (const q of longY ? [[x0 + SETBACK, y0 + 2, x0 + dp, y1 - 2], [x1 - dp, y0 + 2, x1 - SETBACK, y1 - 2]] : [[x0 + 2, y0 + SETBACK, x1 - 2, y0 + dp], [x0 + 2, y1 - dp, x1 - 2, y1 - SETBACK]]) box(q[0], q[1], q[2], q[3], z, zt, hex, ROOFS[0], 'geocity:low');
    }
  }

  /** An ESTATE's layout (estate.js) on its block, and its ground laid: the parking strips along its rows' north faces,
   *  its play courts between them. → its layout */
  function estateGround(b, zc) {
    // (its rim's sides, where its metro gives it one: its arterials' and collectors', else its south street's)
    const S0 = b.sides ?? {}, main = ['s', 'e', 'n', 'w'].filter((k) => S0[k]?.kind === 'arterial' || S0[k]?.rank === 'collector');
    const fronts = main.length ? main : S0.s?.kind === 'street' ? ['s'] : [];
    const E = estateOf(b.rect, b.storeys.median, d.metro.estate ?? ESTATE, streamOf(seed, 'estate', b.id), resid, fronts);
    for (const q of E.lots) put([[q[0], q[1], zc + 0.02], [q[2], q[1], zc + 0.02], [q[2], q[3], zc + 0.02], [q[0], q[3], zc + 0.02]], 'geocity:lot', col.lot);
    for (const q of E.courts) put([[q[0], q[1], zc + 0.03], [q[2], q[1], zc + 0.03], [q[2], q[3], zc + 0.03], [q[0], q[3], zc + 0.03]], 'geocity:court', col.court);
    counts.estates = (counts.estates ?? 0) + 1;
    return E;
  }

  /** An URBAN VILLAGE's layout (village.js) on its block, its square paved and its ancestral hall stood on its north side
   *  facing south over it. → its layout */
  function villageGround(b, zAt) {
    const V = villageOf(b.rect, d.metro.village ?? VILLAGE, streamOf(seed, 'village', b.id));
    if (V.square) { const q = V.square, z = zAt((q[0] + q[2]) / 2, (q[1] + q[3]) / 2) + 0.03; put([[q[0], q[1], z], [q[2], q[1], z], [q[2], q[3], z], [q[0], q[3], z]], 'geocity:paving', col.plaza); }
    if (V.hall) { const q = V.hall, z = zAt((q[0] + q[2]) / 2, (q[1] + q[3]) / 2); gable(q[0], q[1], q[2], q[3], z, z + HALL.eave, z + HALL.ridge, 'x', HALL.walls, HALL.roof, 'geocity:worship'); }
    counts.villages = (counts.villages ?? 0) + 1;
    return V;
  }

  /** A tower's SUPERTALL tiers (the metro's `supertall`): past its `from` storeys, its shaft in tiers each stepped in from
   *  the one under it, the lower ones the taller, and its spire. → { tiers: [[x0, y0, x1, y1, z0, z1]], spire } or null */
  function talled([a0, b0, a1, b1], z0, z1, storeys) {
    const ST = d.metro.supertall;
    if (!ST || storeys < ST.from) return null;
    const n = ST.tiers, side = Math.min(a1 - a0, b1 - b0), H = z1 - z0, f = (i) => 1 - ((n - i) / n) ** 1.6;
    const tiers = Array.from({ length: n }, (_, i) => { const e = (i * ST.step * side) / 2; return [a0 + e, b0 + e, a1 - e, b1 - e, z0 + H * f(i), z0 + H * f(i + 1)]; });
    const cx = (a0 + a1) / 2, cy = (b0 + b1) / 2, sp = Math.max(0.8, side * 0.03);
    return { tiers, spire: ST.spire > 0 ? [cx - sp, cy - sp, cx + sp, cy + sp, z1, z1 + H * ST.spire] : null };
  }
  /** A two-tower block's SKYBRIDGES (blocks.js, the metro's `skybridge`), drawn between its towers at their storeys. */
  function bridged(b, zAt, floorH, wall, frame) {
    if (!b.bridges) return;
    const zf = Math.min(...b.towers.map((t) => zAt((t.rect[0] + t.rect[2]) / 2, (t.rect[1] + t.rect[3]) / 2)));
    for (const br of b.bridges) { const [a0, b0, a1, b1] = br.rect, z0 = zf + br.at * floorH; box(a0, b0, a1, b1, z0, z0 + br.storeys * floorH, wall, frame, 'geocity:tower'); counts.bridges = (counts.bridges ?? 0) + 1; }
  }

  /** A block at a building's detail: its masses as lots the facade pipeline wears (city/plan/facades.js), on their
   *  terraces; drawn together after, in the pipeline's units, and brought back to metres. */
  function detailed(b, { x0, y0, x1, y1, zAt, Rb }) {
    const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, med = b.storeys.median, zc = zAt(cx, cy);
    const inset = (share) => { const e = ((w + h) - Math.sqrt((w + h) ** 2 - 4 * w * h * (1 - share))) / 4; return [x0 + e, y0 + e, x1 - e, y1 - e]; };
    // the face it fronts: an arterial's side first, else its south
    const fs = ['s', 'n', 'w', 'e'].find((k) => b.sides[k]?.kind === 'arterial') ?? 's', front = { n: '+y', s: '-y', e: '+x', w: '-x' }[fs];
    // (a lot's ground floor the frontage's, its storefronts, lobby or entries; its storeys over it the facade's; a tower's
    // shaft its lobby among shops where it meets the walk)
    // (a lot at a building's detail stands on a stone plinth where the land falls away under it, as its massing does)
    const lot = (id, [a0, b0, a1, b1], z0, floors, floorH, skin, use, { skip = [], ...extra } = {}) => { plinth(a0, b0, a1, b1, z0, G.skin.stone[0][1], 'geocity:podium'); lots.push({ id, x0: a0, y0: b0, x1: a1, y1: b1, z0, h: floors * floorH, floors, floorH, skin, use, front, shopfront: use !== 'residential', ...extra }); frontOf(b, [a0, b0, a1, b1], z0, floors, floorH, use === 'office' ? 'office' : use === 'mixed' ? 'mixed' : 'residential', { ground: true, skip }); };
    if (b.kind === 'tower') {
      lot(`${b.id}:podium`, inset(0.62), zc, b.podium, office, 'stone', 'mixed');
      b.towers.forEach((t, k) => {
        const sh = Rb(), [s1, s2, s3] = G.tower.shapes, z0 = zAt((t.rect[0] + t.rect[2]) / 2, (t.rect[1] + t.rect[3]) / 2);
        // (a supertall steps back as it rises and wears its spire, the metro's `supertall`)
        const tall = talled(t.rect, z0, z0 + t.storeys * office, t.storeys), shape = tall ? 'setback' : sh < s1 ? 'setback' : sh < s2 ? 'box' : sh < s3 ? 'podium' : 'cylinder';
        lot(`${b.id}:t${k}`, t.rect, z0, t.storeys, office, Rb() < G.skin.towerGlass ? 'glass' : 'stone', 'office', { tower: true, shape, shopfront: false });
        if (tall?.spire) { const [p0, q0, p1, q1, zs0, zs1] = tall.spire; box(p0, q0, p1, q1, zs0, zs1, '#c9ccce', '#c9ccce', 'geocity:tower'); }
        counts.towers++;
      });
      const [gw, gf] = famOf(glass, b.id);
      bridged(b, zAt, office, gw, gf);
    } else if (b.kind === 'podium') lot(`${b.id}:podium`, inset(0.8), zc, Math.max(1, Math.round(med)), office, Rb() < 0.5 ? 'stone' : 'glass', 'office');
    else if (b.kind === 'midrise') {
      const dp = Math.min(14, w / 3, h / 3);
      put([[x0 + dp, y0 + dp, zc + 0.02], [x1 - dp, y0 + dp, zc + 0.02], [x1 - dp, y1 - dp, zc + 0.02], [x0 + dp, y1 - dp, zc + 0.02]], 'geocity:court', col.court);
      const inner = [['n'], ['s'], ['e', 's', 'n'], ['w', 's', 'n']];
      [[x0, y0, x1, y0 + dp], [x0, y1 - dp, x1, y1], [x0, y0 + dp, x0 + dp, y1 - dp], [x1 - dp, y0 + dp, x1, y1 - dp]].forEach((q, k) => lot(`${b.id}:m${k}`, q, zc, Math.max(1, Math.round(med)), resid, 'brick', 'residential', { skip: inner[k] }));
    } else if (b.kind === 'estate') {
      // (an estate's rows, estate.js: each building a lot facing south, its ground between them)
      const E = estateGround(b, zc);
      E.masses.forEach((m, k) => lot(`${b.id}:e${k}`, m.rect, zAt((m.rect[0] + m.rect[2]) / 2, (m.rect[1] + m.rect[3]) / 2), m.storeys, resid, 'stone', 'residential', { front: '-y', shopfront: false }));
      // (its rim of shops along its streets, where its metro gives it one)
      E.rims.forEach((m, k) => lot(`${b.id}:r${k}`, m.rect, zAt((m.rect[0] + m.rect[2]) / 2, (m.rect[1] + m.rect[3]) / 2), m.storeys, office, 'stone', 'mixed'));
    } else if (b.kind === 'village') {
      // (an urban village's houses, village.js: each a lot in its tile, those on its edge with shops at their foot)
      const V = villageGround(b, zAt), e = (d.metro.village ?? VILLAGE).edge + 0.5;
      V.houses.forEach((hs, k) => { const q = hs.rect, edge = q[0] <= x0 + e || q[1] <= y0 + e || q[2] >= x1 - e || q[3] >= y1 - e; lot(`${b.id}:h${k}`, q, zAt((q[0] + q[2]) / 2, (q[1] + q[3]) / 2), hs.storeys, resid, 'brick', edge ? 'mixed' : 'residential'); });
    } else if (b.kind === 'slab') {
      const long = Math.max(w, h) * 0.72, dp = Math.min(15, Math.min(w, h) * 0.35), longY = h >= w;
      lot(`${b.id}:slab`, longY ? [cx - dp / 2, cy - long / 2, cx + dp / 2, cy + long / 2] : [cx - long / 2, cy - dp / 2, cx + long / 2, cy + dp / 2], zc, Math.max(1, Math.round(med)), resid, 'stone', 'residential');
    }
    counts.detailed++;
  }

  /** A block's buildings, by its segment, on its terraces. */
  function building(b, { x0, y0, x1, y1, longY, zAt, Rb, far = false, steps = [] }) {
    const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, med = b.storeys.median;
    const inset = (share) => { const e = ((w + h) - Math.sqrt((w + h) ** 2 - 4 * w * h * (1 - share))) / 4; return [x0 + e, y0 + e, x1 - e, y1 - e]; };
    const zc = zAt(cx, cy);
    if (b.kind === 'tower') {
      const [g, frame] = famOf(glass, b.id), pod = inset(0.62), zp = zc + b.podium * office, [, ston] = famOf(stone, b.id);
      box(pod[0], pod[1], pod[2], pod[3], zc, zp, ston, roofs[strHash(b.id) % roofs.length], 'geocity:podium');
      lights(pod[0], pod[1], pod[2], pod[3], zc, zp, office, Rb);
      frontOf(b, pod, zc, b.podium, office, 'mixed');
      for (const t of b.towers) {
        const [a0, b0, a1, b1] = t.rect, z0 = zAt((a0 + a1) / 2, (b0 + b1) / 2), z1 = z0 + t.storeys * office;
        const glassy = Rb() < G.skin.towerGlass, tall = talled(t.rect, z0, z1, t.storeys);
        // (a supertall in its tiers, its spire over them, the metro's `supertall`)
        if (tall) {
          for (const [p0, q0, p1, q1, zt0, zt1] of tall.tiers) { box(p0, q0, p1, q1, zt0, zt1, glassy ? g : frame, frame, 'geocity:tower'); if (glassy) for (const f of faces.slice(-4)) f.spec = GLASS_SPEC; }
          if (tall.spire) { const [p0, q0, p1, q1, zs0, zs1] = tall.spire; box(p0, q0, p1, q1, zs0, zs1, '#c9ccce', '#c9ccce', 'geocity:tower'); }
          frontOf(b, t.rect, z0, t.storeys, office, 'office', { ground: true });
          lights(a0, b0, a1, b1, z0, tall.tiers[0][5], office, Rb);
          counts.towers++;
          continue;
        }
        box(a0, b0, a1, b1, z0, z1, glassy ? g : frame, frame, 'geocity:tower');
        // (its shaft's ground floor where it meets the walk: a lobby among shops; its shaft over it the tower's skin)
        frontOf(b, t.rect, z0, t.storeys, office, 'office', { ground: true });
        // (a glass tower's walls take the sun's sheen)
        if (glassy) for (const f of faces.slice(-4)) f.spec = GLASS_SPEC;
        lights(a0, b0, a1, b1, z0, z1, office, Rb);
        counts.towers++;
      }
      bridged(b, zAt, office, g, frame);
    } else if (b.kind === 'podium') {
      const q = inset(0.8), [, ston] = famOf(stone, b.id), z1 = zc + med * office;
      box(q[0], q[1], q[2], q[3], zc, z1, ston, roofs[strHash(b.id) % roofs.length], 'geocity:podium');
      lights(q[0], q[1], q[2], q[3], zc, z1, office, Rb);
      frontOf(b, q, zc, med, office, 'office');
    } else if (b.kind === 'square' && b.landmark) {
      // (a square the metro gives a landmark, its `landmarks`: the library's own on its paving in place of its kiosk and
      // planting, at its real size where the square holds it, its faces lifted onto its ground; its walls a walker's)
      const m = landmarkMass(b.landmark, { x0, y0, x1, y1 }), U = CITY_METERS_PER_UNIT;
      sacred.push({ z: zc, box: { x: m.x0 / U, y: m.y0 / U, w: (m.x1 - m.x0) / U, d: (m.y1 - m.y0) / U, z0: 0, z1: m.h / U, kind: 'anchor', metro: true, shape: b.landmark, class: 'landmark', structure: b.landmark, landmark: b.landmark, site: b.id } });
      colliders.push({ min: P3([m.x0, m.y0, zc]), max: P3([m.x1, m.y1, zc + m.h]), of: b.id });
      counts.landmarks = (counts.landmarks ?? 0) + 1;
    } else if (b.kind === 'square') {
      const e = Math.min(w, h) * 0.18;
      put([[x0 + e, y0 + e, zc + 0.02], [x1 - e, y0 + e, zc + 0.02], [x1 - e, y1 - e, zc + 0.02], [x0 + e, y1 - e, zc + 0.02]], 'geocity:planting', col.court);
      box(cx - 4, cy - 4, cx + 4, cy + 4, zc, zc + 4, col.plaza, roofs[0], 'geocity:kiosk');
    } else if (b.kind === 'midrise') {
      const dp = Math.min(14, w / 3, h / 3), [, br] = famOf(brick, b.id), roof = roofs[strHash(b.id) % roofs.length], z1 = zc + med * resid;
      put([[x0 + dp, y0 + dp, zc + 0.02], [x1 - dp, y0 + dp, zc + 0.02], [x1 - dp, y1 - dp, zc + 0.02], [x0 + dp, y1 - dp, zc + 0.02]], 'geocity:court', col.court);
      // (its four wings round its court: each wing's walls on the court and at its joins inside it)
      const inner = [['n'], ['s'], ['e', 's', 'n'], ['w', 's', 'n']];
      [[x0, y0, x1, y0 + dp], [x0, y1 - dp, x1, y1], [x0, y0 + dp, x0 + dp, y1 - dp], [x1 - dp, y0 + dp, x1, y1 - dp]].forEach((q, k) => {
        box(q[0], q[1], q[2], q[3], zc, z1, br, roof, 'geocity:midrise');
        lights(q[0], q[1], q[2], q[3], zc, z1, resid, Rb);
        frontOf(b, q, zc, med, resid, 'residential', { skip: inner[k] });
      });
    } else if (b.kind === 'slab') {
      const long = Math.max(w, h) * 0.72, dp = Math.min(15, Math.min(w, h) * 0.35), [, ston] = famOf(stone, b.id), z1 = zc + med * resid;
      const q = longY ? [cx - dp / 2, cy - long / 2, cx + dp / 2, cy + long / 2] : [cx - long / 2, cy - dp / 2, cx + long / 2, cy + dp / 2];
      const lot = longY ? [x0 + 3, y0 + 3, x0 + Math.min(w * 0.3, 26), y1 - 3] : [x0 + 3, y0 + 3, x1 - 3, y0 + Math.min(h * 0.3, 26)];
      put([[lot[0], lot[1], zAt(cx, cy) + 0.02], [lot[2], lot[1], zAt(cx, cy) + 0.02], [lot[2], lot[3], zAt(cx, cy) + 0.02], [lot[0], lot[3], zAt(cx, cy) + 0.02]], 'geocity:lot', col.lot);
      box(q[0], q[1], q[2], q[3], zc, z1, ston, roofs[strHash(b.id) % roofs.length], 'geocity:slab');
      lights(q[0], q[1], q[2], q[3], zc, z1, resid, Rb);
      frontOf(b, q, zc, med, resid, 'residential');
    } else if (b.kind === 'estate') {
      const E = estateGround(b, zc), [, ston] = famOf(stone, b.id), roof = roofs[strHash(b.id) % roofs.length];
      for (const m of E.masses) {
        const [a0, b0, a1, b1] = m.rect, z0 = zAt((a0 + a1) / 2, (b0 + b1) / 2), z1 = z0 + m.storeys * resid;
        box(a0, b0, a1, b1, z0, z1, ston, roof, 'geocity:slab');
        lights(a0, b0, a1, b1, z0, z1, resid, Rb);
      }
      // (its rim of shops along its streets, where its metro gives it one)
      for (const m of E.rims) { const [a0, b0, a1, b1] = m.rect, z0 = zAt((a0 + a1) / 2, (b0 + b1) / 2); box(a0, b0, a1, b1, z0, z0 + m.storeys * office, ston, roof, 'geocity:shops'); }
    } else if (b.kind === 'village') {
      // (an urban village's houses, village.js: each its own tile's shade, its walls a hand's reach from the next)
      const V = villageGround(b, zAt);
      for (const hs of V.houses) {
        const [a0, b0, a1, b1] = hs.rect, z0 = zAt((a0 + a1) / 2, (b0 + b1) / 2), z1 = z0 + hs.storeys * resid, id = `${b.id}:${Math.round(a0)}:${Math.round(b0)}`;
        box(a0, b0, a1, b1, z0, z1, famOf(brick, id)[1], roofs[strHash(id) % roofs.length], 'geocity:walkup');
        lights(a0, b0, a1, b1, z0, z1, resid, Rb);
      }
    } else if (b.kind === 'construction') { going(b, { x0, y0, x1, y1, longY, zAt, Rb, far }); }
    else if (b.kind === 'parking') parked(b, { x0, y0, x1, y1, longY, zAt, Rb });
    // (a vacant block by its neighbourhood's sites its contractor's yard, fleets.js: their machines staged on it)
    else if (b.kind === 'vacant' && d.yards?.[b.id]) { fenced(b, { x0, y0, x1, y1 }, zAt, 'fence'); yardOf(b, d.yards[b.id], { x0, y0, x1, y1, longY, zAt }); }
    // (a level that asks, `ctx.lots`, is told its empty lots and its building sites near the eye: where a job may send
    // a load, gameworld/jobsified.js; nothing drawn by it)
    else if (b.kind === 'vacant') {
      if (Array.isArray(ctx.lots) && !far) ctx.lots.push({ id: b.id, kind: 'vacant', rect: [r5(x0), r5(y0), r5(x1), r5(y1)], z: r5(zAt(cx, cy)), open: openSideOf(b) });
      fenced(b, { x0, y0, x1, y1 }, zAt, 'fence');
      // (its young trees, seeded where they fell, backs.js)
      if (BACKS_ON && !far) { const Fr = backFrame([x0, y0], null); growBack(Fr, volunteers([0, 0, x1 - x0, y1 - y0], { zAt: (u, v) => zAt(...Fr.xy(u, v)), R: streamOf(seed, 'backs', b.id) }).trees, b.id, 'low', true); }
    }
    else if (b.kind === 'worship') worship(b, { x0, y0, x1, y1, zAt, far });
    else if (b.kind === 'museum') museum(b, { x0, y0, x1, y1, zAt, far });
    else if (b.kind === 'cityhall') cityhall(b, { x0, y0, x1, y1, zAt, far });
    else if (b.kind === 'walkin') walkinFront(b, { x0, y0, x1, y1, zAt, far });
    else if (b.kind === 'cemetery') cemetery(b, { x0, y0, x1, y1, zAt, far });
    else if (INDUSTRY_SEGMENTS.includes(b.kind)) industrial(b, { zAt, Rb, far });
    else outskirts(b, { x0, y0, x1, y1, longY, zAt, Rb, steps });
  }

  /** The side of a block its street runs along (a street's before an arterial's), or null. */
  function openSideOf(b) { for (const want of ['street', 'arterial']) for (const k of ['s', 'n', 'w', 'e']) if (b.sides?.[k]?.kind === want) return k; return null; }
  /** A DUMP on an empty lot (a driving job's, gameworld/jobsified.js DUMP): a concrete apron over the lot and, at its
   *  back, a tipping hall of corrugated walls under a flat roof, open across its front to the lot's street, a truck's
   *  height and more clear under it; its walls and roof held as any building's. */
  function dumpOf(b, { x0, y0, x1, y1, zAt }) {
    const D = DUMP, z = zAt((x0 + x1) / 2, (y0 + y1) / 2), side = openSideOf(b) ?? 's';
    put([[x0, y0, z + 0.03], [x1, y0, z + 0.03], [x1, y1, z + 0.03], [x0, y1, z + 0.03]], 'geocity:lot', D.apron);
    // (the hall's box in the lot's frame: across its width, from its back toward the street, its depth)
    const along = side === 's' || side === 'n', w = (along ? x1 - x0 : y1 - y0) - 2 * D.inset, d = Math.min(D.depth, (along ? y1 - y0 : x1 - x0) - 2 * D.inset - D.apronDepth);
    if (w < 12 || d < 10) return;
    const hw = Math.min(w, D.width) / 2, c = along ? (x0 + x1) / 2 : (y0 + y1) / 2, back = { s: y1 - D.inset, n: y0 + D.inset, w: x1 - D.inset, e: x0 + D.inset }[side], front = side === 's' || side === 'w' ? back - d : back + d;
    const R = (a0, a1, t0, t1) => (along ? [Math.min(a0, a1), Math.min(t0, t1), Math.max(a0, a1), Math.max(t0, t1)] : [Math.min(t0, t1), Math.min(a0, a1), Math.max(t0, t1), Math.max(a0, a1)]);
    const zt = z + D.height, T = D.wall;
    for (const q of [R(c - hw, c + hw, back, back + (front > back ? T : -T)), R(c - hw, c - hw + T, back, front), R(c + hw - T, c + hw, back, front)]) box(q[0], q[1], q[2], q[3], z, zt, D.walls, D.roof, 'geocity:dump');
    const r = R(c - hw, c + hw, back, front);
    box(r[0], r[1], r[2], r[3], zt, zt + D.roofDepth, D.walls, D.roof, 'geocity:dump');
    counts.dumps = (counts.dumps ?? 0) + 1;
    // (told to a level that asks: the hall's mouth, the apron before it, where a truck backs in; its box)
    if (Array.isArray(ctx.dumpAt)) ctx.dumpAt.push({ id: b.id, at: P3([along ? c : (back + front) / 2, along ? (back + front) / 2 : c, z]), half: [r5((along ? 2 * hw : d) / 2), r5((along ? d : 2 * hw) / 2)] });
  }

  /** A building going up (segments.js `construction`): its columns and floor slabs risen to its `progress` of the
   *  storeys it becomes, its concrete core a little above them, a tower crane over it (seen from afar); near the camera
   *  scaffolding up its two long faces, hoarding along its streets and temporary fencing round the rest, barriers and
   *  cones on a walk beside it. */
  function going(b, { x0, y0, x1, y1, longY, zAt, Rb, far }) {
    const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, zc = zAt(cx, cy), fh = b.ring === 'core' ? office : resid;
    const target = Math.max(3, Math.round(b.storeys.median)), n = Math.max(2, Math.round(target * b.progress)), top = zc + n * fh;
    const e = Math.min(w, h) * 0.18, q = [x0 + e, y0 + e, x1 - e, y1 - e], conc = '#9a9a96', yellow = '#e3b13a';
    if (!far && Array.isArray(ctx.lots)) ctx.lots.push({ id: b.id, kind: 'construction', rect: [x0,y0,x1,y1].map(r5), z: r5(zc),
      frame: { id: b.id, at: P3([cx,cy,top]), width: r5(q[2]-q[0]), depth: r5(q[3]-q[1]), floor: fh } });
    if (far) box(q[0], q[1], q[2], q[3], zc, top, conc, conc, 'geocity:frame');
    else {
      for (let k = 1; k <= n; k++) box(q[0], q[1], q[2], q[3], zc + k * fh - 0.3, zc + k * fh, conc, conc, 'geocity:frame');
      for (const px of [q[0], (q[0] + q[2]) / 2, q[2] - 0.6]) for (const py of [q[1], (q[1] + q[3]) / 2, q[3] - 0.6]) box(px, py, px + 0.6, py + 0.6, zc, top, conc, conc, 'geocity:frame');
    }
    const cw = (q[2] - q[0]) * 0.22, cd = (q[3] - q[1]) * 0.22;
    box(cx - cw / 2, cy - cd / 2, cx + cw / 2, cy + cd / 2, zc, top + 2 * fh, '#8c8c88', '#8c8c88', 'geocity:frame');
    // near: the construction shelf's tower crane at a corner of the site, its jib over the building, its mast as many
    // sections as clear the building's core; one taller than its mast stands freestanding keeps the massing crane
    const sections = Math.ceil((top + 2 * fh + SITE.craneMinClear - zc - TOWER.base - TOWER.head) / TOWER.per), shelf = !far && sections <= TOWER.max;
    if (shelf) {
      const k = Math.max(TOWER.min, sections), at = [x0 + 4.6, y0 + 4.6, zc];
      siteStamps.set(`crane:${k}`, [...(siteStamps.get(`crane:${k}`) ?? []), { pos: P3(at), ...(longY ? {} : { rotZ: r5(-Math.PI / 2) }) }]);
      counts.cranes = (counts.cranes ?? 0) + 1;
    }
    // the crane: its mast at a corner of the site, its jib across the building, its counter-jib and weight, its cab
    const mx = x0 + 3, my = y0 + 3, mt = top + 3 * fh + 14, jib = Math.max(w, h) * 0.85;
    if (!shelf) {
      box(mx, my, mx + 2, my + 2, zc, mt, yellow, yellow, 'geocity:crane');
      if (longY) { box(mx - 0.4, my, mx + 2.4, my + jib, mt, mt + 1.6, yellow, yellow, 'geocity:crane'); box(mx - 0.2, my - 14, mx + 2.2, my, mt, mt + 1.4, yellow, yellow, 'geocity:crane'); box(mx - 0.8, my - 13, mx + 2.8, my - 9, mt - 2.2, mt, conc, conc, 'geocity:crane'); }
      else { box(mx, my - 0.4, mx + jib, my + 2.4, mt, mt + 1.6, yellow, yellow, 'geocity:crane'); box(mx - 14, my - 0.2, mx, my + 2.2, mt, mt + 1.4, yellow, yellow, 'geocity:crane'); box(mx - 13, my - 0.8, mx - 9, my + 2.8, mt - 2.2, mt, conc, conc, 'geocity:crane'); }
      box(mx + 2, my, mx + 4.2, my + 2, mt - 3, mt, '#d8d4c8', '#d8d4c8', 'geocity:crane');
    }
    if (far) return;
    // inside the hoarding, near the camera: an excavator digging on the band beside the building, facing it, and a
    // tipper waiting on the band along its front, nose along it (each where the band is wide enough to hold it)
    const bx = x1 - (x1 - q[2]) / 2, by = y0 + (q[1] - y0) / 2;
    // (a level that asks, `ctx.lots`, is told where they stand: a job's excavator to operate and the tipper it loads,
    // gameworld/jobsified.js; one it operates, `ctx.operated` (its block's id), is the level's and not drawn here)
    const staged = Array.isArray(ctx.lots) ? ctx.lots.find((Q) => Q.id === b.id) : null;
    if (x1 - q[2] >= 7) { if (!ctx.operated?.includes(b.id)) siteNear('digger', [bx, cy, zc], Math.PI / 2); if (staged) staged.digger = { at: [r5(bx), r5(cy), r5(zc)], rotZ: r5(Math.PI / 2) }; }
    if (q[1] - y0 >= 6) { siteNear('truck', [cx, by, zc], -Math.PI / 2); if (staged) staged.truck = { at: [r5(cx), r5(by), r5(zc)], rotZ: r5(-Math.PI / 2) }; }
    // (and its mixer on the band along its back: the construction shelf's)
    if (y1 - q[3] >= 6) machineAt('mixerTruck', [cx, y1 - (y1 - q[3]) / 2, zc], Math.PI / 2);
    // near: scaffolding up its two long faces, a bay every 2 m along and every lift up
    const faces2 = longY ? [['w', q[0], 'y', q[1], q[3]], ['e', q[2], 'y', q[1], q[3]]] : [['s', q[1], 'x', q[0], q[2]], ['n', q[3], 'x', q[0], q[2]]];
    for (const [f, at2, along, a, c] of faces2) for (let t = a + 1; t <= c - 1; t += 2) for (let z = zc; z + 2 <= top + 1e-6; z += 2) stamp(`scaffold:${f}`, along === 'y' ? [at2, t, z] : [t, at2, z], 0);
    fenced(b, { x0, y0, x1, y1 }, zAt, 'hoarding');
    // barriers and cones on the walk along a street side (the one it fronts first)
    const s = ['s', 'n', 'w', 'e'].find((k) => b.sides[k]?.kind === 'street' || b.sides[k]?.kind === 'arterial') ?? 's', o = WALK / 2;
    for (let k = 0; k < 5; k++) {
      const p = s === 's' ? [x0 + 6 + k * 2, y0 - o] : s === 'n' ? [x0 + 6 + k * 2, y1 + o] : s === 'w' ? [x0 - o, y0 + 6 + k * 2] : [x1 + o, y0 + 6 + k * 2];
      stamp('barrier', [p[0], p[1], S(p[0], p[1]) + KERB], s === 'w' || s === 'e' ? Math.PI / 2 : 0);
    }
    for (let k = 0; k < 4; k++) { const p = s === 's' ? [x0 + 17 + k * 1.6, y0 - o] : s === 'n' ? [x0 + 17 + k * 1.6, y1 + o] : s === 'w' ? [x0 - o, y0 + 17 + k * 1.6] : [x1 + o, y0 + 17 + k * 1.6]; stamp('cone', [p[0], p[1], S(p[0], p[1]) + KERB], 0); }
  }
  /** A block's edge fenced near the camera: hoarding along its streets (a site's), temporary panels along the rest. */
  // (each panel on the terrace it stands on: `z` the block's zAt, or one height)
  function fenced(b, { x0, y0, x1, y1 }, z, street) {
    const zf = typeof z === 'function' ? z : () => z;
    for (const [k, a, c, fixed, ax] of [['s', x0, x1, y0 + 0.4, 'x'], ['n', x0, x1, y1 - 0.4, 'x'], ['w', y0, y1, x0 + 0.4, 'y'], ['e', y0, y1, x1 - 0.4, 'y']]) {
      const kind = street === 'hoarding' && (b.sides[k]?.kind === 'street' || b.sides[k]?.kind === 'arterial') ? 'hoarding' : 'fence', len = kind === 'hoarding' ? 2.4 : 3.5;
      let index = 0;
      for (let t = a + len / 2; t <= c - len / 2 + 1e-6; t += len) {
        const pos = ax === 'x' ? [t, fixed, zf(t, fixed)] : [fixed, t, zf(fixed, t)];
        stamp(kind, pos, ax === 'x' ? 0 : Math.PI / 2);
        if (kind === 'hoarding') art?.panel(b, k, pos, index++);
      }
    }
  }
  /** A RUN OF RAILING along a block's street sides (the kit's `railing`, its `gate` where `gates` name a place along a
   *  side: { s: [t, …], … }), stood `inset` m inside its edge, or BOLLARDS every `every` m (`posts`). */
  function bordered(b, { x0, y0, x1, y1 }, zAt, { gates = {}, inset = 0.5, posts = false, every = 2.4, sides = null } = {}) {
    for (const [k, a, c, fixed, ax] of [['s', x0, x1, y0 + inset, 'x'], ['n', x0, x1, y1 - inset, 'x'], ['w', y0, y1, x0 + inset, 'y'], ['e', y0, y1, x1 - inset, 'y']]) {
      const on = b.sides?.[k]?.kind, street = on === 'street' || on === 'arterial';
      if (sides ? !sides.includes(k) : !street) continue;
      const at = (t) => (ax === 'x' ? [t, fixed, zAt(t, fixed)] : [fixed, t, zAt(fixed, t)]), rot = ax === 'x' ? 0 : Math.PI / 2, gs = gates[k] ?? [];
      if (posts) { for (let t = a + every / 2; t <= c - every / 2 + 1e-6; t += every) if (!gs.some((g) => Math.abs(g - t) < 2)) stamp('bollard', at(t), 0); continue; }
      for (const g of gs) stamp('gate', at(g), rot);
      for (let t = a + 1.25; t <= c - 1.25 + 1e-6; t += 2.5) if (!gs.some((g) => Math.abs(g - t) < 2.1)) stamp('railing', at(t), rot);
    }
  }

  /** THE MUSEUM (museum.js): on a paved forecourt at its front street, a flight of steps up to a portico of columns
   *  under a pediment, its stone hall behind, banners either side of its door; the door its anchor, a level's door into
   *  the museum's own building (gameworld/levels.js geocityEnds). Drawn whole near the walk; a far one its hall alone. */
  function museum(b, geo) { portico(b, geo, MUSEUM, (door) => museums.push({ id: `museum-${b.id}`, block: b.id, ...door, ...(typeof d.spec.museum?.name === 'string' ? { name: d.spec.museum.name } : {}) })); }
  // (its CITY HALL: the museum's front, its banners the city's own)
  function cityhall(b, geo) { portico(b, geo, { ...MUSEUM, colours: { ...MUSEUM.colours, banners: CITYHALL_BANNERS } }, (door) => cityhalls.push({ id: `cityhall-${b.id}`, block: b.id, ...door, ...(typeof d.spec.cityhall?.name === 'string' ? { name: d.spec.cityhall.name } : {}) })); }
  // (a portico's front at its measures `Mu` (museum.js MUSEUM's keys), its door said to `done`: the museum's, a library's)
  function portico(b, { x0, y0, x1, y1, zAt, far }, Mu, done) {
    const Cc = Mu.colours, fs = frontSide(b), [fx, fy] = SIDE_OF[fs], along = fs === 's' || fs === 'n';
    const deep = along ? y1 - y0 : x1 - x0, wide = along ? x1 - x0 : y1 - y0, m0 = along ? (x0 + x1) / 2 : (y0 + y1) / 2;
    const St = Mu.steps, Po = Mu.portico, run = St.n * St.run, fw = Math.min(Mu.hall.wide, wide - 8), fl = Math.min(Mu.hall.deep, deep - Mu.court - run - Po.deep - 4);
    // (a point `t` along its front and `u` in from its front street, in the city's x and y)
    const front = fs === 's' ? y0 : fs === 'n' ? y1 : fs === 'w' ? x0 : x1, inward = -1 * (fs === 's' || fs === 'w' ? -1 : 1);
    const at = (t, u) => (along ? [m0 + t, front + inward * u] : [front + inward * u, m0 + t]);
    const rect = (t0, t1, u0, u1) => { const p = at(t0, u0), q = at(t1, u1); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; };
    const uSteps = Mu.court, uPortico = uSteps + run, uHall = uPortico + Po.deep, uBack = uHall + fl;
    const H = rect(-fw / 2, fw / 2, uHall, uBack), zc = Math.max(zAt(H[0], H[1]), zAt(H[2], H[1]), zAt(H[2], H[3]), zAt(H[0], H[3]), zAt(...at(0, uSteps)));
    // its hall, the stone mass behind the portico
    box(H[0], H[1], H[2], H[3], zc, zc + Mu.hall.high, Cc.stone, Cc.roof, 'geocity:museum');
    counts.museums = (counts.museums ?? 0) + 1;
    if (far) return;
    // (a slab with no plinth under it: a tread, the portico's floor, its entablature over the columns)
    const slab = (R, z0, z1, hex, group, hold0 = false) => {
      const [a0, b0, a1, b1] = R;
      put([[a0, b0, z1], [a1, b0, z1], [a1, b1, z1], [a0, b1, z1]], group, hex);
      put([[a0, b0, z0], [a1, b0, z0], [a1, b0, z1], [a0, b0, z1]], group, hex, [0, -1, 0]); put([[a1, b0, z0], [a1, b1, z0], [a1, b1, z1], [a1, b0, z1]], group, hex, [1, 0, 0]);
      put([[a1, b1, z0], [a0, b1, z0], [a0, b1, z1], [a1, b1, z1]], group, hex, [0, 1, 0]); put([[a0, b1, z0], [a0, b0, z0], [a0, b0, z1], [a0, b1, z1]], group, hex, [-1, 0, 0]);
      if (hold0) hold(a0, b0, a1, b1, z0, z1, `${b.id}:museum`);
    };
    // (its cornice: a pale band round the hall's top, standing a little proud of its walls)
    const Hc = Mu.hall, zt = zc + Hc.high;
    slab([H[0] - Hc.over, H[1] - Hc.over, H[2] + Hc.over, H[3] + Hc.over], zt - Hc.cornice, zt, Cc.column, 'geocity:museum');
    // its forecourt, paved from its street to its steps
    const C = rect(-fw / 2 - 2, fw / 2 + 2, 0.8, uSteps);
    put([[C[0], C[1], zAt(C[0], C[1]) + 0.03], [C[2], C[1], zAt(C[2], C[1]) + 0.03], [C[2], C[3], zAt(C[2], C[3]) + 0.03], [C[0], C[3], zAt(C[0], C[3]) + 0.03]], 'geocity:paving', col.plaza);
    // its steps, the width of the portico, each a tread up; the portico's floor at their top
    const pw = fw - 2;
    for (let k = 0; k < St.n; k++) slab(rect(-pw / 2, pw / 2, uSteps + k * St.run, uHall), zc, zc + (k + 1) * St.rise, Cc.steps, 'geocity:stoop');
    const zf = zc + St.n * St.rise;
    // its columns along the portico's front, its entablature over them and the pediment over that
    const n = Po.columns, cw = Po.column, uc = uPortico + 0.6;
    for (let k = 0; k < n; k++) { const t = -pw / 2 + cw / 2 + 0.6 + (k * (pw - cw - 1.2)) / (n - 1); box(...rect(t - cw / 2, t + cw / 2, uc, uc + cw), zf, zf + Po.high, Cc.column, Cc.column, 'geocity:museum'); }
    const ze = zf + Po.high, zr = ze + Po.entablature;
    slab(rect(-pw / 2, pw / 2, uPortico, uHall + 0.3), ze, zr, Cc.column, 'geocity:museum');
    const [pl, pr] = [at(-pw / 2, uPortico), at(pw / 2, uPortico)], apex = at(0, uPortico), [ql, qr] = [at(-pw / 2, uHall + 0.3), at(pw / 2, uHall + 0.3)], apexB = at(0, uHall + 0.3), zp = zr + Po.pediment;
    put([[pl[0], pl[1], zr], [pr[0], pr[1], zr], [apex[0], apex[1], zp]], 'geocity:museum', Cc.column, [fx, fy, 0]);
    put([[pl[0], pl[1], zr], [apex[0], apex[1], zp], [apexB[0], apexB[1], zp], [ql[0], ql[1], zr]], 'geocity:museum:roof', Cc.roof);
    put([[pr[0], pr[1], zr], [qr[0], qr[1], zr], [apexB[0], apexB[1], zp], [apex[0], apex[1], zp]], 'geocity:museum:roof', Cc.roof);
    // its door in the hall's front, a little proud of it; a banner either side
    const fu = uHall - 0.06, D = Mu.door, Bn = Mu.banner;
    const panel = (t0, t1, z0, z1, hex, group) => { const p = at(t0, fu), q = at(t1, fu); put([[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]], group, hex, [fx, fy, 0]); };
    panel(-D.wide / 2, D.wide / 2, zf, zf + D.high, Cc.door, 'geocity:door');
    // (the banners in the bays either side of the door's: an even row of columns leaves the door a bay of its own)
    const bay = (pw - cw - 1.2) / (n - 1);
    // (a house's porch hangs none: walkins.js `house`)
    if (Cc.banners.length) [-1, 1].forEach((o, k) => panel(o * bay - Bn.wide / 2, o * bay + Bn.wide / 2, zf + Bn.lift, zf + Bn.lift + Bn.high, Cc.banners[k % Cc.banners.length], 'geocity:banner'));
    // (its door: where the level's door stands, the way out of it its front street's)
    const door = at(0, uHall);
    done({ at: P3([door[0], door[1], zf]), N: P3([fx, fy, 0]), floor: r5(zf) });
  }

  /** A WALK-IN (walkins.js): a civic building on its block, its door a level's door into its inside: a portico at its own
   *  measures (a library's), or a MARQUEE, a dark box with a lit sign band along its front over glass, its doors in the
   *  middle (an arcade's). Its door is its anchor (`walkin`, its use), as the museum's is. */
  function walkinFront(b, geo) {
    const W = WALKINS[b.walkin], done = (door) => walkins.push({ id: `walkin-${b.walkin}-${b.id}`, use: b.walkin, block: b.id, ...door, name: W.name });
    if (W.front === 'portico') return portico(b, geo, { ...MUSEUM, portico: { ...MUSEUM.portico, columns: 4, high: 7 }, hall: { ...MUSEUM.hall, ...W.hall }, colours: W.colours, banner: { ...MUSEUM.banner, wide: 1.8, high: 5 } }, done);
    const { x0, y0, x1, y1, zAt, far } = geo, Cc = W.colours, fs = frontSide(b), [fx, fy] = SIDE_OF[fs], along = fs === 's' || fs === 'n';
    const deep = along ? y1 - y0 : x1 - x0, wide = along ? x1 - x0 : y1 - y0, m0 = along ? (x0 + x1) / 2 : (y0 + y1) / 2;
    const fw = Math.min(W.hall.wide, wide - 8), fl = Math.min(W.hall.deep, deep - 10), court = 5;
    // A GATE (a zoo's): no hall on the street, its grounds behind railings, trees over them; two posts and a lit sign
    // over the way in, a ticket booth beside it
    if (W.front === 'gate') {
      const front0 = fs === 's' ? y0 : fs === 'n' ? y1 : fs === 'w' ? x0 : x1, inw = -1 * (fs === 's' || fs === 'w' ? -1 : 1);
      const atG = (t, u) => (along ? [m0 + t, front0 + inw * u] : [front0 + inw * u, m0 + t]);
      const rectG = (t0, t1, u0, u1) => { const p = atG(t0, u0), q = atG(t1, u1); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; };
      const zc = zAt(...atG(0, court)), gw = 4.4, half = (wide - 4) / 2;
      counts.walkins = (counts.walkins ?? 0) + 1;
      // (its grounds: lawn the block over, trees behind the railing)
      const L = rectG(-half, half, court, deep - 2);
      put([[L[0], L[1], zc + 0.02], [L[2], L[1], zc + 0.02], [L[2], L[3], zc + 0.02], [L[0], L[3], zc + 0.02]], 'geocity:park', col.park);
      if (far) return;
      const C = rectG(-gw, gw, 0.8, court);
      put([[C[0], C[1], zAt(C[0], C[1]) + 0.03], [C[2], C[1], zAt(C[2], C[1]) + 0.03], [C[2], C[3], zAt(C[2], C[3]) + 0.03], [C[0], C[3], zAt(C[0], C[3]) + 0.03]], 'geocity:paving', col.plaza);
      // (railings either side of the gate along the front, each a run of posts and a top rail)
      for (const [t0, t1] of [[-half, -gw / 2 - 0.6], [gw / 2 + 0.6, half]]) {
        box(...rectG(t0, t1, court - 0.05, court + 0.05), zc + 1.6, zc + 1.7, Cc.rail, Cc.rail, 'geocity:walkin');
        for (let t = t0; t <= t1 + 1e-6; t += 2.4) box(...rectG(t - 0.05, t + 0.05, court - 0.05, court + 0.05), zc, zc + 1.7, Cc.rail, Cc.rail, 'geocity:walkin');
      }
      // (the gate's posts, its lintel and the lit sign on it; the booth by the left post)
      for (const o of [-1, 1]) box(...rectG(o * (gw / 2 + 0.3) - 0.3, o * (gw / 2 + 0.3) + 0.3, court - 0.3, court + 0.3), zc, zc + 5.2, Cc.post, Cc.post, 'geocity:walkin');
      box(...rectG(-gw / 2 - 0.6, gw / 2 + 0.6, court - 0.25, court + 0.25), zc + 4.4, zc + 5.2, Cc.post, Cc.post, 'geocity:walkin');
      const pS = atG(-gw / 2 - 0.4, court - 0.3), qS = atG(gw / 2 + 0.4, court - 0.3);
      put([[pS[0], pS[1], zc + 4.5], [qS[0], qS[1], zc + 4.5], [qS[0], qS[1], zc + 5.1], [pS[0], pS[1], zc + 5.1]], 'geocity:sign', Cc.band, [fx, fy, 0]);
      box(...rectG(-gw / 2 - 3.6, -gw / 2 - 1, court - 1.4, court + 0.6), zc, zc + 2.6, Cc.booth, Cc.post, 'geocity:walkin');
      for (let k = 0; k < 4; k++) plant('dense', ...atG(-half + 3 + (k * (2 * half - 6)) / 3, court + 6), zAt(...atG(0, court + 6)), `zoo:${b.id}:${k}`, 10);
      const door = atG(0, court);
      return done({ at: P3([door[0], door[1], zc]), N: P3([fx, fy, 0]), floor: r5(zc) });
    }
    const front = fs === 's' ? y0 : fs === 'n' ? y1 : fs === 'w' ? x0 : x1, inward = -1 * (fs === 's' || fs === 'w' ? -1 : 1);
    const at = (t, u) => (along ? [m0 + t, front + inward * u] : [front + inward * u, m0 + t]);
    const rect = (t0, t1, u0, u1) => { const p = at(t0, u0), q = at(t1, u1); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; };
    const H = rect(-fw / 2, fw / 2, court, court + fl), zc = Math.max(zAt(H[0], H[1]), zAt(H[2], H[1]), zAt(H[2], H[3]), zAt(H[0], H[3]), zAt(...at(0, court)));
    box(H[0], H[1], H[2], H[3], zc, zc + W.hall.high, Cc.wall, Cc.wall, 'geocity:walkin');
    counts.walkins = (counts.walkins ?? 0) + 1;
    if (far) return;
    const C = rect(-fw / 2, fw / 2, 0.8, court);
    put([[C[0], C[1], zAt(C[0], C[1]) + 0.03], [C[2], C[1], zAt(C[2], C[1]) + 0.03], [C[2], C[3], zAt(C[2], C[3]) + 0.03], [C[0], C[3], zAt(C[0], C[3]) + 0.03]], 'geocity:paving', col.plaza);
    // (its front: glass the width of it under the sign, the doors in its middle, the lit band and its trim standing out over them)
    const fu = court - 0.06;
    const panel = (t0, t1, z0, z1, hex, group, u = fu) => { const p = at(t0, u), q = at(t1, u); put([[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]], group, hex, [fx, fy, 0]); };
    panel(-fw / 2 + 1, fw / 2 - 1, zc + 0.3, zc + 3.6, Cc.glass, 'geocity:walkin:glass');
    panel(-1.8, 1.8, zc, zc + 3, Cc.door, 'geocity:door', fu - 0.02);
    for (const [z0, z1, hex] of [[zc + 4.2, zc + 4.4, Cc.trim], [zc + 4.4, zc + 6.2, Cc.band], [zc + 6.2, zc + 6.4, Cc.trim]]) panel(-fw / 2, fw / 2, z0, z1, hex, 'geocity:sign', fu - 0.5);
    const door = at(0, court);
    done({ at: P3([door[0], door[1], zc]), N: P3([fx, fy, 0]), floor: r5(zc) });
  }


  /** A PLACE OF WORSHIP (segments.js `worship`, its `faith`): on a paved forecourt at its front street, the city
   *  library's church, mosque or temple (city/plan/landmarks.js sacredMass, landmarks/refacade-sacred.js) at a
   *  neighbourhood's size wherever the district is drawn, its massing on the skyline beyond; a lawn round it, trees along its sides, a railing
   *  at its streets with a gate onto its forecourt. */
  function worship(b, { x0, y0, x1, y1, zAt, far }) {
    const fs = frontSide(b), [fx, fy] = SIDE_OF[fs], along = fs === 's' || fs === 'n', W = x1 - x0, H = y1 - y0;
    const F = WORSHIP[b.faith] ?? WORSHIP.church, deep = along ? H : W, wide = along ? W : H, U0 = b.urban, LOT = U0 && b.id.endsWith('.p');
    // (on its own block a forecourt and a lawn; a lot in the inner city built near its walk, a few steps up from it)
    const court = LOT ? WORSHIP.steps : Math.min(U0 ? 10 : 16, deep * (U0 ? 0.2 : 0.3)), back = deep - court - 3;
    // (its footprint: the faith's, held inside what the forecourt leaves, its long side away from its front)
    const fl = Math.min(F.long, back - 2), fw = Math.min(F.wide, wide - (U0 ? 3 : 8)), mid = along ? (x0 + x1) / 2 : (y0 + y1) / 2;
    const d0 = court + 1.5 + (LOT ? 0 : (back - fl) / 2), d1 = d0 + fl;
    const R = fs === 's' ? [mid - fw / 2, y0 + d0, mid + fw / 2, y0 + d1] : fs === 'n' ? [mid - fw / 2, y1 - d1, mid + fw / 2, y1 - d0] : fs === 'w' ? [x0 + d0, mid - fw / 2, x0 + d1, mid + fw / 2] : [x1 - d1, mid - fw / 2, x1 - d0, mid + fw / 2];
    const zc = Math.max(zAt(R[0], R[1]), zAt(R[2], R[1]), zAt(R[2], R[3]), zAt(R[0], R[3]));
    // its forecourt, paved from its street to its door
    const C0 = fs === 's' ? [mid - fw / 2 - 3, y0 + 0.8, mid + fw / 2 + 3, y0 + d0 + 0.5] : fs === 'n' ? [mid - fw / 2 - 3, y1 - d0 - 0.5, mid + fw / 2 + 3, y1 - 0.8] : fs === 'w' ? [x0 + 0.8, mid - fw / 2 - 3, x0 + d0 + 0.5, mid + fw / 2 + 3] : [x1 - d0 - 0.5, mid - fw / 2 - 3, x1 - 0.8, mid + fw / 2 + 3];
    const C = [Math.max(C0[0], x0 + 0.3), Math.max(C0[1], y0 + 0.3), Math.min(C0[2], x1 - 0.3), Math.min(C0[3], y1 - 0.3)];
    if (!far) put([[C[0], C[1], zAt(C[0], C[1]) + 0.03], [C[2], C[1], zAt(C[2], C[1]) + 0.03], [C[2], C[3], zAt(C[2], C[3]) + 0.03], [C[0], C[3], zAt(C[0], C[3]) + 0.03]], 'geocity:paving', col.plaza);
    // (and a path on from it to its door, half its depth in: the building the library draws sits inside its footprint)
    const Pq = fs === 's' ? [mid - 2, C[3], mid + 2, (R[1] + R[3]) / 2] : fs === 'n' ? [mid - 2, (R[1] + R[3]) / 2, mid + 2, C[1]] : fs === 'w' ? [C[2], mid - 2, (R[0] + R[2]) / 2, mid + 2] : [(R[0] + R[2]) / 2, mid - 2, C[0], mid + 2];
    if (!far) put([[Pq[0], Pq[1], zAt(Pq[0], Pq[1]) + 0.03], [Pq[2], Pq[1], zAt(Pq[2], Pq[1]) + 0.03], [Pq[2], Pq[3], zAt(Pq[2], Pq[3]) + 0.03], [Pq[0], Pq[3], zAt(Pq[0], Pq[3]) + 0.03]], 'geocity:paving', col.plaza);
    if (far || !E) {
      // (its massing: the faith's own read at a distance, and on a metro drawn whole)
      const stone = F.walls, roof = F.roof;
      if (b.faith === 'mosque') {
        box(R[0], R[1], R[2], R[3], zc, zc + 9, stone, stone, 'geocity:worship');
        const cx = (R[0] + R[2]) / 2, cy = (R[1] + R[3]) / 2, r = Math.min(R[2] - R[0], R[3] - R[1]) * 0.3;
        box(cx - r, cy - r, cx + r, cy + r, zc + 9, zc + 9 + r * 1.2, roof, roof, 'geocity:worship');
        const mx = R[0] + 1.2, my = fs === 's' ? R[1] + 1.2 : R[3] - 1.2;
        box(mx - 1.2, my - 1.2, mx + 1.2, my + 1.2, zc, zc + 30, stone, roof, 'geocity:worship');
      } else if (b.faith === 'temple') {
        let a = 0.5, z = zc;
        for (let k = 0; k < 3; k++) { const e = (k * Math.min(R[2] - R[0], R[3] - R[1])) / 7; box(R[0] + e, R[1] + e, R[2] - e, R[3] - e, z, z + 5, stone, roof, 'geocity:worship'); z += 5; a *= 0.8; }
      } else {
        gable(R[0], R[1], R[2], R[3], zc, zc + 9, zc + 15, along ? 'y' : 'x', stone, roof, 'geocity:worship');
        const t = 3, tx = along ? mid : fs === 'w' ? R[0] + t : R[2] - t, ty = along ? (fs === 's' ? R[1] + t : R[3] - t) : mid;
        box(tx - t, ty - t, tx + t, ty + t, zc, zc + 24, stone, roof, 'geocity:worship');
        // (its spire)
        const zs = zc + 24, zt = zs + 14;
        for (const [p, q, n] of [[[tx - t, ty - t], [tx + t, ty - t], [0, -1, 0.4]], [[tx + t, ty - t], [tx + t, ty + t], [1, 0, 0.4]], [[tx + t, ty + t], [tx - t, ty + t], [0, 1, 0.4]], [[tx - t, ty + t], [tx - t, ty - t], [-1, 0, 0.4]]]) put([[p[0], p[1], zs], [q[0], q[1], zs], [tx, ty, zt]], 'geocity:worship:roof', roof, n);
      }
    } else {
      // (near: the library's own, at the faith's footprint; its faces lifted onto its ground)
      const S0 = SACRED[b.faith], ex = 0.15 / 0.7, w = R[2] - R[0], h = R[3] - R[1];
      // (its variant the metro's where it names them, civic.variants; else the library's off its id)
      const Vs = d.metro.civic?.variants?.[b.faith], m = sacredMass(b.faith, { x0: R[0] - w * ex, y0: R[1] - h * ex, x1: R[2] + w * ex, y1: R[3] + h * ex }, Vs ? Vs[strHash(b.id) % Vs.length] : undefined, b.id);
      sacred.push({ z: zc, box: { x: m.x0 / CITY_METERS_PER_UNIT, y: m.y0 / CITY_METERS_PER_UNIT, w: (m.x1 - m.x0) / CITY_METERS_PER_UNIT, d: (m.y1 - m.y0) / CITY_METERS_PER_UNIT, z0: 0, z1: m.h / CITY_METERS_PER_UNIT, kind: 'building', metro: true, shape: b.faith, class: S0.class, structure: b.faith, [S0.key]: m.variant, site: b.id } });
      plinth(R[0], R[1], R[2], R[3], zc, F.walls, 'geocity:podium');
      colliders.push({ min: P3([R[0], R[1], zc]), max: P3([R[2], R[3], zc + Math.min(m.h, 14)]), of: b.id });
    }
    if (far) return;
    if (U0) {
      // (a lot among its neighbours, or a downtown block taken whole: bollards along its front, no railing; a lot a tree
      // or two in its yard behind, a whole block its trees round its plaza as a churchyard's)
      for (let t = -fw / 2; t <= fw / 2 + 1e-6; t += 2.4) { const x = along ? mid + t : fs === 'w' ? x0 + 0.6 : x1 - 0.6, y = along ? (fs === 's' ? y0 + 0.6 : y1 - 0.6) : mid + t; stamp('bollard', [x, y, zAt(x, y)], 0); }
      let k = 0;
      if (LOT) for (const o of [-1, 1]) { const dd = d1 + (deep - d1) / 2, x = along ? mid + o * (fw / 3) : fs === 'w' ? x0 + dd : x1 - dd, y = along ? (fs === 's' ? y0 + dd : y1 - dd) : mid + o * (fw / 3); if (deep - d1 > 7) plant('dense', x, y, zAt(x, y), `worship:${b.id}:${k++}`, 9); }
      if (LOT) { counts.worship = (counts.worship ?? 0) + 1; return; }
    }
    // its trees along its sides and its back, clear of its forecourt and its walls
    let k = 0;
    for (const [px, py] of [...(along ? [[x0 + 3, null], [x1 - 3, null]] : [[null, y0 + 3], [null, y1 - 3]])]) {
      for (let t = (along ? y0 : x0) + 4; t <= (along ? y1 : x1) - 4; t += 9) {
        const x = px ?? t, y = py ?? t;
        if (x > C[0] - 2 && x < C[2] + 2 && y > C[1] - 2 && y < C[3] + 2) continue;
        if (x > R[0] - 3 && x < R[2] + 3 && y > R[1] - 3 && y < R[3] + 3) continue;
        plant('dense', x, y, zAt(x, y), `worship:${b.id}:${k++}`, 11);
      }
    }
    if (!U0) bordered(b, { x0, y0, x1, y1 }, zAt, { gates: { [fs]: [mid] } });
    counts.worship = (counts.worship ?? 0) + 1;
  }

  /** A CEMETERY (segments.js `cemetery`): a main walk down its length from its gate, cross walks every section, its
   *  graves in rows between them (a headstone the most, a cross, a ledger, gaps where none lies yet), each facing the
   *  gate's way; trees down its main walk, a chapel by its gate, a railing round it. */
  function cemetery(b, { x0, y0, x1, y1, zAt, far }) {
    const fs = frontSide(b), along = fs === 's' || fs === 'n', mid = along ? (x0 + x1) / 2 : (y0 + y1) / 2;
    const [a0, a1] = along ? [y0, y1] : [x0, x1], [c0, c1] = along ? [x0, x1] : [y0, y1], toward = fs === 's' || fs === 'w' ? 1 : -1;
    const P = (a, c) => (along ? [c, a] : [a, c]), z = (a, c) => zAt(...P(a, c)) + 0.03;
    const quadAC = (aa, ab, ca, cb, group, hex) => { const q = [P(aa, ca), P(ab, ca), P(ab, cb), P(aa, cb)]; put(q.map(([x, y]) => [x, y, zAt(x, y) + 0.03]), group, hex); };
    // its walks: the main one down its length, cross walks each section
    const MAIN = 3, CROSS = 2, SEC = CEMETERY.section;
    quadAC(a0 + 1, a1 - 1, mid - MAIN / 2, mid + MAIN / 2, 'geocity:gravel', col.site);
    const crossAt = [];
    for (let a = a0 + SEC; a < a1 - SEC / 2; a += SEC) { quadAC(a - CROSS / 2, a + CROSS / 2, c0 + 2, c1 - 2, 'geocity:gravel', col.site); crossAt.push(a); }
    // its chapel by its gate, beside the main walk
    const gateA = toward > 0 ? a0 : a1, ch = CEMETERY.chapel, chA = gateA + toward * (4 + ch[1] / 2), chC = mid + MAIN / 2 + 3 + ch[0] / 2;
    const [cx0, cy0] = P(chA - ch[1] / 2, chC - ch[0] / 2), [cx1, cy1] = P(chA + ch[1] / 2, chC + ch[0] / 2), zch = Math.max(zAt(cx0, cy0), zAt(cx1, cy1));
    gable(Math.min(cx0, cx1), Math.min(cy0, cy1), Math.max(cx0, cx1), Math.max(cy0, cy1), zch, zch + 5, zch + 8.5, along ? 'y' : 'x', WORSHIP.church.walls, WORSHIP.church.roof, 'geocity:worship');
    counts.cemeteries = (counts.cemeteries ?? 0) + 1;
    if (far) return;
    // its graves: rows across its length between its walks, a grave each GRAVE m along a row, facing its gate
    const R = streamOf(seed, 'cemetery', b.id), face = along ? (toward > 0 ? 's' : 'n') : (toward > 0 ? 'w' : 'e');
    const clear = (a) => Math.abs(a - gateA) > 14 && crossAt.every((x) => Math.abs(a - x) > CROSS / 2 + 1);
    for (let a = a0 + 4; a <= a1 - 3; a += CEMETERY.row) {
      if (!clear(a)) continue;
      for (const [s0, s1] of [[c0 + 2.5, mid - MAIN / 2 - 1.2], [mid + MAIN / 2 + 1.2, c1 - 2.5]]) for (let c = s0 + 0.6; c <= s1 - 0.6; c += CEMETERY.grave) {
        if (Math.abs(a - chA) < ch[1] / 2 + 3 && Math.abs(c - chC) < ch[0] / 2 + 3) continue;
        const u = R();
        if (u < CEMETERY.gap) continue;
        const kind = u < CEMETERY.gap + CEMETERY.cross ? 'cross' : u < CEMETERY.gap + CEMETERY.cross + CEMETERY.ledger ? 'ledger' : 'headstone', [x, y] = P(a, c);
        stamp(`${kind}:${face}`, [x, y, zAt(x, y)], 0);
      }
    }
    // trees down its main walk
    let k = 0;
    for (let a = a0 + 8; a <= a1 - 6; a += 11) for (const sd of [-1, 1]) { const [x, y] = P(a, mid + sd * (MAIN / 2 + 1)); plant('dense', x, y, zAt(x, y), `cemetery:${b.id}:${k++}`, 10); }
    bordered(b, { x0, y0, x1, y1 }, zAt, { gates: { [fs]: [mid] }, sides: ['s', 'n', 'w', 'e'] });
  }

  /** A CITY PARK (a whole neighbourhood, design.js): its lawn, two promenades crossing at its middle and one round its
   *  edge, a monument on a paved round where they cross (an obelisk on its steps), each quarter a park as a block's is
   *  laid (backs.js: its paths, its playground, its pavilion, its benches, its trees), a railing at its streets with
   *  gaps where its promenades come in. */
  function cityPark(r) {
    const [x0, y0, x1, y1] = r.rect, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, PW = CITY_PARK.promenade, zL = (x, y) => S(x, y) + 0.05;
    const strip = (q, group, hex) => drape(q, group, hex, 0.05, 8);
    strip([x0 + 2, cy - PW / 2, x1 - 2, cy + PW / 2], 'geocity:promenade', col.plaza);
    strip([cx - PW / 2, y0 + 2, cx + PW / 2, y1 - 2], 'geocity:promenade', col.plaza);
    const RD = CITY_PARK.round;
    strip([cx - RD, cy - RD, cx + RD, cy + RD], 'geocity:promenade', col.plaza);
    // the monument: an obelisk on three steps at the crossing
    const zm = Math.max(S(cx - 3, cy - 3), S(cx + 3, cy + 3), S(cx - 3, cy + 3), S(cx + 3, cy - 3)) + 0.05, ston = G.skin.stone[0][1];
    const holder0 = holder; holder = r.id;
    for (let k = 0; k < 3; k++) { const e = 3.2 - k * 0.7; box(cx - e, cy - e, cx + e, cy + e, zm + k * 0.35, zm + (k + 1) * 0.35, ston, ston, 'geocity:monument'); }
    box(cx - 0.9, cy - 0.9, cx + 0.9, cy + 0.9, zm + 1.05, zm + 3.2, ston, ston, 'geocity:monument');
    const zs = zm + 3.2, H = CITY_PARK.obelisk;
    for (const [a, z0, z1] of [[0.7, zs, zs + H * 0.92]]) {
      put([[cx - a, cy - a, z0], [cx + a, cy - a, z0], [cx + a * 0.62, cy - a * 0.62, z1], [cx - a * 0.62, cy - a * 0.62, z1]], 'geocity:monument', ston, [0, -1, 0]);
      put([[cx + a, cy - a, z0], [cx + a, cy + a, z0], [cx + a * 0.62, cy + a * 0.62, z1], [cx + a * 0.62, cy - a * 0.62, z1]], 'geocity:monument', ston, [1, 0, 0]);
      put([[cx + a, cy + a, z0], [cx - a, cy + a, z0], [cx - a * 0.62, cy + a * 0.62, z1], [cx + a * 0.62, cy + a * 0.62, z1]], 'geocity:monument', ston, [0, 1, 0]);
      put([[cx - a, cy + a, z0], [cx - a, cy - a, z0], [cx - a * 0.62, cy - a * 0.62, z1], [cx - a * 0.62, cy + a * 0.62, z1]], 'geocity:monument', ston, [-1, 0, 0]);
      const t = a * 0.62, zt = zs + H;
      for (const [p, q, n] of [[[cx - t, cy - t], [cx + t, cy - t], [0, -1, 0.6]], [[cx + t, cy - t], [cx + t, cy + t], [1, 0, 0.6]], [[cx + t, cy + t], [cx - t, cy + t], [0, 1, 0.6]], [[cx - t, cy + t], [cx - t, cy - t], [-1, 0, 0.6]]]) put([[p[0], p[1], z1], [q[0], q[1], z1], [cx, cy, zt]], 'geocity:monument', ston, n);
    }
    colliders.push({ min: P3([cx - 0.9, cy - 0.9, zs]), max: P3([cx + 0.9, cy + 0.9, zs + H]), of: `${r.id}:monument` }); counts.buildings++;
    holder = holder0;
    // its benches round the round, facing in
    for (const [dx, dy, f] of [[0, -1, 'n'], [0, 1, 's'], [-1, 0, 'e'], [1, 0, 'w']]) for (const o of [-5, 5]) { const x = cx + dx * (RD - 1) + (dy ? o : 0), y = cy + dy * (RD - 1) + (dx ? o : 0); stamp(`bench:${f}`, [x, y, zL(x, y)], 0); }
    // each quarter a park as a block's (its paths, its playground, its pavilion, its benches, its trees)
    if (BACKS_ON) for (const [qx0, qy0, qx1, qy1] of [[x0 + 4, y0 + 4, cx - PW / 2 - 2, cy - PW / 2 - 2], [cx + PW / 2 + 2, y0 + 4, x1 - 4, cy - PW / 2 - 2], [x0 + 4, cy + PW / 2 + 2, cx - PW / 2 - 2, y1 - 4], [cx + PW / 2 + 2, cy + PW / 2 + 2, x1 - 4, y1 - 4]]) {
      if (qx1 - qx0 < 24 || qy1 - qy0 < 24) continue;
      const id = `${r.id}.q${Math.round(qx0)}`, Fr = backFrame([qx0, qy0], null), K = blockPark(qx1 - qx0, qy1 - qy0, { zAt: (u, v) => S(...Fr.xy(u, v)), P: townP, R: streamOf(seed, 'backs', id) });
      layBack(Fr, K.faces); growBack(Fr, K.trees, id, 'dense'); counts2.parks++;
    }
    bordered({ sides: r.sides }, { x0, y0, x1, y1 }, (x, y) => S(x, y), { gates: { s: [cx], n: [cx], w: [cy], e: [cy] }, sides: ['s', 'n', 'w', 'e'].filter((k) => r.sides[k]?.kind === 'arterial') });
    counts.cityParks = (counts.cityParks ?? 0) + 1;
  }

  /** A surface parking lot (segments.js `parking`): rows of stalls across its short side, an aisle between each two,
   *  their lines and cars in most, near the camera. */
  function parked(b, { x0, y0, x1, y1, longY, zAt, Rb }) {
    // (a parking block given to a role, design.js `yards`: its yard; else a car park)
    const yard = d.yards?.[b.id] ?? 'lot';
    if (yard !== 'lot') { yardOf(b, yard, { x0, y0, x1, y1, longY, zAt }); return; }
    if (b.id === dumpId) { dumpOf(b, { x0, y0, x1, y1, zAt }); return; }
    // (bollards along its streets, gaps for its way in at each side's middle)
    bordered(b, { x0, y0, x1, y1 }, zAt, { posts: true, inset: 0.6, gates: { s: [(x0 + x1) / 2], n: [(x0 + x1) / 2], w: [(y0 + y1) / 2], e: [(y0 + y1) / 2] } });
    // (a cell tower in a corner of some, rooftop.js)
    if (streamOf(seed, 'celltower', b.id)() < 0.2) towersAt.push([x0 + 3, y0 + 3, zAt(x0 + 3, y0 + 3)]);
    const z = zAt((x0 + x1) / 2, (y0 + y1) / 2), [s0, s1] = longY ? [x0, x1] : [y0, y1], [a0, a1] = longY ? [y0, y1] : [x0, x1];
    for (let m = s0 + 2; m + 10 <= s1 - 2; m += 16.5) for (const row of [m, m + 11.5]) for (let t = a0 + 3; t + 2.6 <= a1 - 3; t += 2.6) {
      // its line (across its row, 5 m) and, in most stalls, a car, its nose to the aisle (the registry's: fleets.js)
      stamp('stall', longY ? [row, t, z + 0.03] : [t, row, z + 0.03], longY ? 0 : Math.PI / 2);
      if (Rb() < 0.72) {
        const c = longY ? [row + 2.5, t + 1.3] : [t + 1.3, row + 2.5], out = row === m ? 1 : -1;
        Rb();   // (its paint's die, as it was: the fleet's own dice paint it now)
        vehicleAt('civilian', c[0], c[1], z, longY ? [out, 0] : [0, out], `${b.id}:${r5(c[0])}:${r5(c[1])}`);
      }
    }
  }

  /** A YARD (fleets.js YARDS): a parking block a role keeps its vehicles in; its building at its far end (a station with
   *  its bays, a shed), its vehicles in pairs of rows across it, each nose to the aisle between, a stall each. */
  function yardOf(b, yard, { x0, y0, x1, y1, longY, zAt }) {
    const Y = YARDS[yard], z = zAt((x0 + x1) / 2, (y0 + y1) / 2), Ry = streamOf(seed, 'yard', b.id);
    const [s0, s1] = longY ? [x0, x1] : [y0, y1], [a0, a1] = longY ? [y0, y1] : [x0, x1], P = (a, sv) => (longY ? [sv, a] : [a, sv]);
    // its building: a station of brick, its bay doors to the yard; a shed of sheeting
    const station = Y.building === 'station', bd = station ? 16 : 12, bh = station ? 8 : 6.5, b0 = a1 - 2 - bd;
    if (a1 - a0 > bd + 30) {
      const p = P(b0, s0 + 3), q = P(a1 - 2, s1 - 3);
      const sf = station ? null : finishOf('shed', Ry);
      box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), z, z + bh, station ? '#8a3b2c' : sf.wall, station ? ROOFS[0] : sf.roof, station ? 'geocity:station' : sf.group);
      // (its doors to the yard: a station's tall bays, a shed's roller doors)
      const n = Math.max(1, Math.floor((s1 - s0 - 8) / 6)), dw = station ? 4 : 3.6, dh = station ? 4.4 : 4;
      for (let k = 0; k < n; k++) {
        const c = s0 + 4 + ((k + 0.5) * (s1 - s0 - 8)) / n, A = P(b0 - 0.03, c - dw / 2), B = P(b0 - 0.03, c + dw / 2);
        put([[A[0], A[1], z], [B[0], B[1], z], [B[0], B[1], z + dh], [A[0], A[1], z + dh]], 'geocity:door', '#2d3033', longY ? [0, -1, 0] : [-1, 0, 0]);
      }
    }
    // its stalls: a vehicle's length deep, its width and a walk between wide, in pairs of rows about an aisle
    const roles = Object.entries(Y.roles), deep = yard === 'depot' ? 14 : yard === 'contractor' ? 11.5 : 10.5, wide = yard === 'depot' ? 4.2 : yard === 'contractor' ? 4.6 : 3.8, aisle = yard === 'depot' ? 14 : 9;
    const roleOf = () => { const t = Ry() * roles.reduce((s2, [, w]) => s2 + w, 0); let u = 0; for (const [r, w] of roles) { u += w; if (t <= u) return r; } return roles[roles.length - 1][0]; };
    const end = (a1 - a0 > bd + 30 ? b0 - 3 : a1 - 3);
    // (a level that asks, `ctx.yards`, is told each yard: its block, what it is, its ground and the vehicles it keeps by
    // role, where they stand: a driving job's depot, gameworld/jobsified.js. Nothing drawn by it)
    const rec = Array.isArray(ctx.yards) ? { id: b.id, yard, rect: [r5(x0), r5(y0), r5(x1), r5(y1)], z: r5(z), vehicles: [] } : null;
    for (let a = a0 + 3; a + 2 * deep + aisle <= end; a += 2 * deep + aisle) for (const [r0, out] of [[a, 1], [a + deep + aisle, -1]]) {
      for (let sv = s0 + 3; sv + wide <= s1 - 3; sv += wide) {
        if (Ry() >= 0.82) continue;
        const c = P(r0 + deep / 2, sv + wide / 2), role = roleOf();
        vehicleAt(role, c[0], c[1], z, longY ? [0, out] : [out, 0], `${b.id}:${r5(c[0])}:${r5(c[1])}`);
        if (rec) rec.vehicles.push({ role, at: [r5(c[0]), r5(c[1])] });
      }
    }
    if (rec) ctx.yards.push(rec);
    counts.yards = { ...(counts.yards ?? {}), [yard]: (counts.yards?.[yard] ?? 0) + 1 };
  }

  /** THE WATERFRONT (waterfront.js): each reclaimed strip on its ground (the land's at its back, falling to its
   *  promenade a little over the water), its boulevard along its main shore (its walks, its lanes, its arterials run on
   *  to it), its segments each their own way of meeting the water (a quay's wall and its bollards, piers on piles, a
   *  restaurant row's patios, a park's lawn and rocks, a beach's sand into the water under parasols, a marina's pontoons
   *  and boats, timber steps down to the water), a promenade along its edge (its lamps, its benches facing the water,
   *  a railing where it drops), walls down to the water where its edge steps; the kit and its boats near the camera. */
  function waterfront() {
    const Ws = d.waterfront ?? [];
    if (!Ws.length) return;
    const zw = zWater, PROM = WATERFRONT.promenade, wfs = (key, pos, extra = {}) => (wfStamps.get(key) ?? wfStamps.set(key, []).get(key)).push({ pos: P3(pos), ...extra });
    for (const W of Ws) {
      const fr = frameOf(W), P = fr.P, ax = fr.along === 'x', out = [fr.out[0], fr.out[1], 0], back = [-fr.out[0], -fr.out[1], 0];
      const alongV = ax ? [1, 0, 0] : [0, 1, 0], rotA = ax ? 0 : Math.PI / 2, rotT = ax ? Math.PI / 2 : 0, axA = ax ? 'x' : 'y', axT = ax ? 'y' : 'x';
      const zl = (a) => S(...P(a, 0)), zq = (a) => Math.min(zw + 2.2, Math.max(zw + WATERFRONT.quay - 0.4, zl(a) - 0.2));
      const BV = W.boulevard, tc0 = BV ? BV.t1 : 0;
      // (a quad in the strip's frame: a0…a1 along, t0…t1 out, its height at each corner)
      const quad = (a0, a1, t0, t1, z, group, hex, want = null) => { const c = [[a0, t0], [a1, t0], [a1, t1], [a0, t1]].map(([a, t]) => [...P(a, t), z(a, t)]); put(c, group, hex, want); };
      // (a strip of it whose edges follow a line out from the land's edge: t0(a) to t1(a), a natural shore's)
      const quadT = (a0, a1, t0, t1, z, group, hex) => put([[a0, t0(a0)], [a1, t0(a1)], [a1, t1(a1)], [a0, t1(a0)]].map(([a, t]) => [...P(a, t), z(a, t)]), group, hex);
      const wall = (a0, a1, t, ztop, zbot, group, hex, facing = out) => put([[...P(a0, t), zbot], [...P(a1, t), zbot], [...P(a1, t), ztop(a1)], [...P(a0, t), ztop(a0)]], group, hex, facing);
      const cut = (a0, a1, step) => { const n = Math.max(1, Math.ceil((a1 - a0) / step)); return Array.from({ length: n }, (_, i) => [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n]); };
      const col2 = { quay: '#bdb7aa', deck: '#9b7d5a', prom: '#c8c2b4', sand: '#d9c9a0', pontoon: '#b9b3a6', wall: '#a8a49b', rip: '#8f8a80' };
      // its back: a walk along the land's edge, the boulevard (its walks at a kerb over its road), the arterials on to it
      if (BV) {
        const road0 = BV.t0 + 6, road1 = BV.t1 - 6;
        for (const [p, q] of cut(W.a0, W.a1, CELL)) {
          quad(p, q, 0, BV.t0, (a) => zl(a) + KERB, 'geocity:walk', col.walk);
          quad(p, q, BV.t0, road0, (a) => zl(a) + KERB, 'geocity:walk', col.walk);
          quad(p, q, road0, road1, (a) => zl(a), 'geocity:road', col.road);
          quad(p, q, road1, BV.t1, (a) => zl(a) + KERB, 'geocity:walk', col.walk);
          wall(p, q, road0, (a) => zl(a) + KERB, 0, 'geocity:retain', col.retain);
        }
        const mid = (road0 + road1) / 2;
        for (let a = W.a0 + 2; a + 10 <= W.a1; a += 10) { const [x, y] = P(a, mid); wfsKit('yellow', [x, y, zl(a) + 0.05], rotA); for (const o of [-4, 4]) { const [x2, y2] = P(a, mid + o); wfsKit('dash', [x2, y2, zl(a) + 0.05], rotA); } }
        // (each arterial that reaches the shore run on across the land's edge to the boulevard)
        for (const l of d.lines) {
          if ((l.axis === 'ns') !== ax || l.at < W.a0 || l.at > W.a1) continue;
          quad(l.at - l.road / 2, l.at + l.road / 2, -0.5, road0, (a) => zl(a) + KERB + 0.01, 'geocity:road', col.road);
        }
      } else for (const [p, q] of cut(W.a0, W.a1, CELL)) quad(p, q, 0, 6, (a) => zl(a) + KERB, 'geocity:walk', col.walk);
      const t0c = BV ? BV.t1 : 6;
      W.segments.forEach((g, k) => {
        // (a walker's box round each of its masses, but on the skyline, never walked)
        holder = E?.evoke === 'skyline' ? null : `wf-${W.side}-${k}`;
        const D = g.depth, te = D - PROM, mid = (g.a0 + g.a1) / 2, len = g.a1 - g.a0, R = streamOf(seed, 'waterfront', `${W.side}:${k}`);
        // (its shore: a straight one at its depth, or its natural line, waterfront.js shoreAt; its promenade behind it)
        const Sh = (a) => shoreAt(g, a), teA = (a) => Sh(a) - PROM, natural = !!g.shore;
        const zAt = (a, t) => { const tE = natural ? teA(a) : te; return t <= t0c ? zl(a) + KERB : t >= tE ? zq(a) : zl(a) + KERB + ((zq(a) - zl(a) - KERB) * (t - t0c)) / (tE - t0c); };
        const at = (a, t, dz = 0) => [...P(a, t), zAt(a, t) + dz];
        // (its masses' plinths down to its ground where it falls toward the quay under them: a hill city's shore falls
        // tens of metres across its strip; the frame's inverse, a point to its `a` along the shore and `t` out from it)
        { const o = P(0, 0), ua = P(1, 0), ut = P(0, 1), da = [ua[0] - o[0], ua[1] - o[1]], dt = [ut[0] - o[0], ut[1] - o[1]], la = da[0] * da[0] + da[1] * da[1] || 1, lt = dt[0] * dt[0] + dt[1] * dt[1] || 1;
          under = (x, y) => { const v = [x - o[0], y - o[1]]; return zAt((v[0] * da[0] + v[1] * da[1]) / la, (v[0] * dt[0] + v[1] * dt[1]) / lt) - 0.2; }; }
        const soft = g.kind === 'park' || g.kind === 'steps' || g.kind === 'beach';
        // its ground: paved (a quay's granite) or a lawn, falling to its promenade; its promenade along its edge
        // (a natural shore's ground in narrow strips along its line; the rest in cells)
        const tb = natural ? Math.min(...cut(g.a0, g.a1, 8).flat().map(Sh)) - 40 : te - 30;
        if (natural) for (const [p, q] of cut(g.a0, g.a1, 8)) {
          if (g.kind === 'park') {
            quadT(p, q, () => t0c, teA, zAt, 'geocity:park', col.park);
            quadT(p, q, teA, Sh, (a) => zq(a), 'geocity:deck', col2.deck);
          } else quadT(p, q, () => t0c, () => tb - 8, zAt, 'geocity:park', col.park);
        }
        if (!natural) for (const [p, q] of cut(g.a0, g.a1, CELL)) {
          quad(p, q, t0c, g.kind === 'beach' ? te - 38 : te, zAt, soft ? 'geocity:park' : 'geocity:quay', soft ? col.park : col2.quay);
          if (g.kind === 'marina') quad(p, q, t0c + 26, t0c + 54, (a, t) => zAt(a, t) + 0.02, 'geocity:lot', col.lot);
          if (g.kind !== 'beach') quad(p, q, te, D, (a) => zq(a), g.kind === 'park' || g.kind === 'steps' ? 'geocity:deck' : 'geocity:promenade', g.kind === 'park' || g.kind === 'steps' ? col2.deck : col2.prom);
        }
        // its edge down to the water, by its kind
        const zqA = (a) => zq(a);
        if (g.kind === 'park') for (const [p, q] of cut(g.a0, g.a1, natural ? 8 : CELL)) quadT(p, q, Sh, (a) => Sh(a) + 7, (a, t) => (t <= Sh(a) + 0.01 ? zq(a) : zw - 1.2), 'geocity:riprap', col2.rip);
        else if (g.kind === 'beach' && natural) {
          // (its crescent of sand from the boardwalk down to the water's line and on under it; the boardwalk behind it)
          const zb = (a) => zAt(a, tb), zsand = (a, t) => zb(a) + ((zw + 0.25 - zb(a)) * (t - tb)) / Math.max(1, Sh(a) - tb);
          for (const [p, q] of cut(g.a0, g.a1, 8)) {
            quadT(p, q, () => tb, Sh, (a, t) => (t <= tb + 0.01 ? zb(a) : zw + 0.25), 'geocity:sand', col2.sand);
            quadT(p, q, Sh, (a) => Sh(a) + 14, (a, t) => (t <= Sh(a) + 0.01 ? zw + 0.25 : zw - 1.25), 'geocity:sand', col2.sand);
            quadT(p, q, () => tb - 8, () => tb, (a) => zb(a) + 0.45, 'geocity:deck', col2.deck);
            wall(p, q, tb, (a) => zb(a) + 0.45, zb(p) - 0.1, 'geocity:deck', mix(col2.deck, '#000000', 0.3));
          }
          for (let a = g.a0 + 8; a <= g.a1 - 8; a += 9) for (let t = tb + 6; t <= Sh(a) - 8; t += 10) {
            const z = zsand(a, t);
            wfs('parasol', [...P(a, t), z], { tint: linC(WATERFRONT_PAINT.beach[Math.floor(R() * 2)]) });
            if (R() < 0.7) wfs(`lounger`, [...P(a + 1.2, t + 0.6), z], { rotZ: r5(rotT), tint: linC(WATERFRONT_PAINT.lounger[Math.floor(R() * WATERFRONT_PAINT.lounger.length)]) });
          }
        } else if (g.kind === 'beach') {
          // (its sand from the boardwalk down to the water and on under it; a boardwalk behind it)
          for (const [p, q] of cut(g.a0, g.a1, CELL)) {
            quad(p, q, te - 30, D + 14, (a, t) => (t <= te - 30 ? zAt(a, te - 30) : t <= D ? zAt(a, te - 30) + ((zw + 0.25 - zAt(a, te - 30)) * (t - (te - 30))) / (D - (te - 30)) : zw + 0.25 - ((t - D) / 14) * 1.5), 'geocity:sand', col2.sand);
            quad(p, q, te - 38, te - 30, (a, t) => zAt(a, t) + 0.45, 'geocity:deck', col2.deck);
            wall(p, q, te - 30, (a) => zAt(a, te - 30) + 0.45, zAt(p, te - 30) - 0.1, 'geocity:deck', mix(col2.deck, '#000000', 0.3));
          }
          for (let a = g.a0 + 8; a <= g.a1 - 8; a += 9) for (let t = te - 24; t <= D - 8; t += 10) {
            const z = zAt(a, te - 30) + ((zw + 0.25 - zAt(a, te - 30)) * (t - (te - 30))) / (D - (te - 30));
            wfs('parasol', [...P(a, t), z], { tint: linC(WATERFRONT_PAINT.beach[Math.floor(R() * 2)]) });
            if (R() < 0.7) wfs(`lounger`, [...P(a + 1.2, t + 0.6), z], { rotZ: r5(rotT), tint: linC(WATERFRONT_PAINT.lounger[Math.floor(R() * WATERFRONT_PAINT.lounger.length)]) });
          }
        } else if (g.kind === 'steps') {
          // (timber steps down to the water: four of them, each a deck and its riser)
          const n = 4, z0 = (a) => zq(a), dz = (a) => (zq(a) - (zw + 0.3)) / n;
          for (let i = 0; i < n; i++) for (const [p, q] of cut(g.a0, g.a1, CELL)) {
            const zt = (a) => z0(a) - (i + 1) * dz(a);
            quad(p, q, D + i * 2, D + (i + 1) * 2, (a) => zt(a), 'geocity:deck', col2.deck);
            wall(p, q, D + i * 2, (a) => zt(a) + dz(a), zt(p), 'geocity:deck', mix(col2.deck, '#000000', 0.25));
          }
          for (const [p, q] of cut(g.a0, g.a1, CELL)) wall(p, q, D + 2 * n, (a) => zw + 0.3, zw - 1.5, 'geocity:quay-wall', col2.wall);
        } else for (const [p, q] of cut(g.a0, g.a1, CELL)) {
          const steel = g.kind === 'marina' || g.kind === 'pier';
          wall(p, q, D, zqA, zw - 1.5, steel ? 'geocity:quay-wall-steel' : 'geocity:quay-wall', steel ? '#3e403e' : col2.wall);
          quad(p, q, D - 0.5, D, (a) => zq(a) + 0.12, 'geocity:quay-wall', mix(col2.wall, '#ffffff', 0.25));
        }
        // its promenade's lamps and benches facing the water; a railing where it drops (bollards on a quay instead)
        if (g.kind !== 'beach' && g.kind !== 'port') {
          for (let a = g.a0 + 12; a <= g.a1 - 6; a += 30) wfsKit(`lamp:${W.side}`, at(a, (natural ? teA(a) : te) + 1), 0);
          for (let a = g.a0 + 20; a <= g.a1 - 10; a += 25) wfsKit(`bench:${W.side}`, at(a, (natural ? Sh(a) : D) - 3), 0);
          if (g.kind === 'dining' || (g.kind === 'park' && !natural)) for (let a = g.a0; a + 3 <= g.a1; a += 3) wfs(`rail:${axA}`, at(a, D - 0.3));
          if (g.kind === 'quay' || g.kind === 'pier' || g.kind === 'marina') for (let a = g.a0 + 6; a <= g.a1 - 4; a += 15) wfs('bollard', at(a, D - 0.8));
        }
        // its content, by its kind
        // A PORT (`dock`, design.js): its yard of asphalt, a warehouse at its back with a row of truck bays before it,
        // container stacks in blocks with lanes between them, a ship-to-shore crane at its quay; told to a level that
        // asks (`ctx.dockAt`: its yard, its bays), whose trucks are drawn from there (gameworld/jobsified.js)
        if (g.kind === 'port') {
          const y0t = t0c + 8, y1t = te - 6;
          for (const [p, q] of cut(g.a0 + 4, g.a1 - 4, CELL)) quad(p, q, y0t, y1t, (a, t) => zAt(a, t) + 0.03, 'geocity:lot', col.lot);
          const wa0 = g.a0 + 14, wa1 = Math.min(g.a1 - 30, wa0 + Math.max(40, Math.min(80, len * 0.35))), sf = finishOf('shed', R);
          { const p = P(wa0, t0c + 14), q = P(wa1, t0c + 38), z = zAt((wa0 + wa1) / 2, t0c + 26); box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), z, z + 10, sf.wall, sf.roof, sf.group); }
          // (its bays, a truck's length apart along the warehouse's front, each nose along the shore)
          const bays = [];
          for (let a = wa0 + 6; a + 12 <= wa1 + 40 && bays.length < 6; a += 14) { const t = t0c + 50, [x, y] = P(a, t); bays.push({ at: P3([x, y, zAt(a, t)]), heading: r5(ax ? 0 : Math.PI / 2) }); wfsKit('dash', [x, y, zAt(a, t) + 0.05], rotA); }
          // (a district's DUMP where it has no car park for one, `dump`: a tipping hall at the port's far end, its waste
          // transfer at the docks; the containers short of it)
          const dumpHere = d.spec.dump === true && !dumpId && !portDump;
          if (dumpHere) {
            portDump = true;
            const [a0d, a1d, t0d, t1d] = [g.a1 - 74, g.a1 - 8, t0c + 56, Math.min(te - 8, t0c + 120)], p = P(a0d, t0d), q = P(a1d, t1d), zd = zAt((a0d + a1d) / 2, (t0d + t1d) / 2);
            const sides = { s: { kind: 'yard' }, n: { kind: 'yard' }, w: { kind: 'yard' }, e: { kind: 'yard' } };
            sides[ax ? (W.side === 's' ? 'n' : 's') : W.side === 'w' ? 'e' : 'w'] = { kind: 'street' };
            dumpOf({ id: `port-${W.side}-${k}`, sides }, { x0: Math.min(p[0], q[0]), y0: Math.min(p[1], q[1]), x1: Math.max(p[0], q[0]), y1: Math.max(p[1], q[1]), zAt: () => zd });
          }
          // (its containers: blocks of rows, each stack its own height, its own colour)
          const BOX = ['#b23a2e', '#2b5e8e', '#d0a23a', '#3e7a4a', '#8a8a86', '#c45a1d'];
          for (let a = wa1 + 50; a + 13 <= g.a1 - (dumpHere ? 84 : 12); a += 15) for (let t = t0c + 70; t + 2.5 <= y1t - 14; t += 3.2) {
            if (Math.floor((t - t0c - 70) / 3.2) % 5 === 4) continue;
            const hgt = 1 + Math.floor(R() * 4), p = P(a, t), q = P(a + 12.2, t + 2.44), z = zAt(a + 6, t + 1.2);
            box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), z, z + 2.6 * hgt, BOX[Math.floor(R() * BOX.length)], '#5a5c5e', 'geocity:container');
          }
          // (a ship-to-shore crane at its quay: two legs either side of the rail track, its boom out over the water)
          { const ca = mid, legs = [[ca - 9, D - 22], [ca + 9, D - 22], [ca - 9, D - 4], [ca + 9, D - 4]], yellow = '#e3b13a';
            for (const [a, t] of legs) { const p = P(a - 0.7, t - 0.7), q = P(a + 0.7, t + 0.7), z = zq(a); box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), z, z + 30, yellow, yellow, 'geocity:crane'); }
            const p = P(ca - 10, D - 40), q = P(ca + 10, D + 45), z = zq(ca) + 30; box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), z, z + 2.5, yellow, yellow, 'geocity:crane'); }
          // (and its QUAY's edge, past the crane: where a line is cast off it, facing the water; a level that asks is told it)
          const qa = Math.min(g.a1 - 8, mid + 34), q0 = P(qa, D - 2.5), q1 = P(qa + 1, D - 2.5), q2 = P(qa, D - 1.5);
          if (Array.isArray(ctx.dockAt)) { const p = P(g.a0, t0c), q = P(g.a1, te); ctx.dockAt.push({ id: `${W.side}-${k}`, at: P3([...P(mid, t0c + 52), zAt(mid, t0c + 52)]), rect: [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])].map(r5), bays,
            quay: { at: P3([q0[0], q0[1], zq(qa)]), along: [r5(q1[0] - q0[0]), r5(q1[1] - q0[1])], out: [r5(q2[0] - q0[0]), r5(q2[1] - q0[1])] } }); }
          counts.ports = (counts.ports ?? 0) + 1;
        }
        const trees = (t0, t1, every) => { for (let a = g.a0 + 8; a <= g.a1 - 8; a += every) for (let t = t0; t <= t1; t += every) { if (natural && t > teA(a) - 6) continue; const j = (R() - 0.5) * every * 0.5; plant('dense', ...P(a + j, t + j * 0.5), zAt(a, t), `wf:${W.side}:${k}:${Math.round(a)}:${Math.round(t)}`); } };
        const pav = (a0, a1, t0, t1, h, wallHex, roofHex) => { const p = P(a0, t0), q = P(a1, t1), z = zAt((a0 + a1) / 2, (t0 + t1) / 2); box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), z, z + h, wallHex, roofHex, 'geocity:pavilion'); };
        // (along its boulevard a row of the waterfront's own buildings: condominiums and offices, shops facing the water)
        if (BV && (g.kind === 'quay' || g.kind === 'pier' || g.kind === 'dining')) {
          const pseudo = { id: `wf-${W.side}-${k}`, ring: 'frame', sides: Object.fromEntries(['s', 'n', 'e', 'w'].map((f) => [f, { kind: 'arterial' }])) };
          for (let a = g.a0 + 6; a + 24 <= g.a1 - 6;) {
            const wd = Math.min(g.a1 - 6 - a, 26 + R() * 30), storeys = Math.round((g.kind === 'dining' ? 3 : 5) + R() * (g.kind === 'dining' ? 4 : 10));
            const p = P(a, t0c + 6), q = P(a + wd, t0c + 34), z = zAt(a + wd / 2, t0c + 20), qq = [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])];
            const brickish = R() < 0.5, wallHex = brickish ? HOUSE_BRICK[Math.floor(R() * HOUSE_BRICK.length)] : ['#b8c2c9', '#cfc8ba', '#9fb3bd'][Math.floor(R() * 3)];
            box(qq[0], qq[1], qq[2], qq[3], z, z + storeys * resid, wallHex, ROOFS[Math.floor(R() * ROOFS.length)], brickish ? 'geocity:midrise' : 'geocity:podium');
            lights(qq[0], qq[1], qq[2], qq[3], z, z + storeys * resid, resid, R);
            frontOf(pseudo, qq, z, storeys, resid, 'residential');
            a += wd + 10 + R() * 8;
          }
        }
        // (its plazas furnished: a kiosk now and then, planters)
        if (g.kind === 'quay' || g.kind === 'pier' || g.kind === 'dining') for (let a = g.a0 + 30; a <= g.a1 - 20; a += 60) {
          const [x, y] = P(a, te - 14), z = zAt(a, te - 14);
          box(x - 2.2, y - 2.2, x + 2.2, y + 2.2, z, z + 3.2, ['#2f5d8a', '#c4362c', '#3d7a4a'][Math.floor(R() * 3)], '#e9e5dc', 'geocity:kiosk');
          for (const da of [-6, 6]) wfs('planter', at(a + da, te - 14));
        }
        // (a quay's rink: a long sheet of ice in the plaza, skated in winter, a reflecting pool in summer)
        if (g.kind === 'quay' && len > 120) quad(mid - 40, mid + 40, t0c + 80, t0c + 104, (a, t) => zAt(a, t) + 0.05, 'geocity:pool', '#a9cbd8');
        if (g.kind === 'quay' || g.kind === 'pier') {
          for (let a = g.a0 + 10; a <= g.a1 - 10; a += 14) for (const t of [t0c + 48, t0c + 72, te - 6]) plant('dense', ...P(a, t), zAt(a, t), `wf:${W.side}:${k}:${Math.round(a)}:${Math.round(t)}`);
          if (g.kind === 'quay') {
            pav(mid - 16, mid + 16, t0c + 52, t0c + 68, 7, '#9fb3bd', '#e4e1da');
            wfs(`boat-ferry:${axA}`, [...P(mid, D + 5.5), zw], {});
          }
        }
        if (g.kind === 'pier') for (const pr of g.piers) {
          // a finger pier out over the water on its piles, a shed or a restaurant on it, boats along it
          const pa0 = pr.a - pr.w / 2, pa1 = pr.a + pr.w / 2, t1 = D + pr.len, zp = zq(pr.a);
          quad(pa0, pa1, D, t1, () => zp, 'geocity:deck', col2.deck);
          for (const [aa, n] of [[pa0, ax ? [-1, 0, 0] : [0, -1, 0]], [pa1, ax ? [1, 0, 0] : [0, 1, 0]]]) put([[...P(aa, D), zp - 0.7], [...P(aa, t1), zp - 0.7], [...P(aa, t1), zp], [...P(aa, D), zp]], 'geocity:deck', mix(col2.deck, '#000000', 0.3), n);
          put([[...P(pa0, t1), zp - 0.7], [...P(pa1, t1), zp - 0.7], [...P(pa1, t1), zp], [...P(pa0, t1), zp]], 'geocity:deck', mix(col2.deck, '#000000', 0.3), out);
          for (let t = D + 3; t <= t1; t += 6) for (const aa of [pa0 + 0.3, pa1 - 0.3]) wfs('pile', [...P(aa, t), zw - 2], { scale: [1, 1, r5(zp - 0.7 - (zw - 2))] });
          for (let t = D; t + 3 <= t1; t += 3) for (const aa of [pa0 + 0.2, pa1 - 0.2]) wfs(`rail:${axT}`, [...P(aa, t), zp]);
          const shed = R() < 0.55;
          if (shed) { const p = P(pa0 + 2, D + 8), q = P(pa1 - 2, D + 8 + pr.len * 0.55), sf = finishOf('shed', R); box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), zp, zp + 7, sf.wall, sf.roof, sf.group); }
          else {
            const p = P(pa0 + 3, t1 - 26), q = P(pa1 - 3, t1 - 6); box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), zp, zp + 5, '#9fb3bd', '#8a6a48', 'geocity:pavilion');
            for (let t = D + 10; t <= t1 - 32; t += 5) for (const aa of [pr.a - pr.w / 4, pr.a + pr.w / 4]) { wfs('patio', [...P(aa, t), zp]); wfs('parasol', [...P(aa, t), zp], { tint: linC(WATERFRONT_PAINT.patio[Math.floor(R() * WATERFRONT_PAINT.patio.length)]) }); }
          }
          for (let t = D + pr.len * 0.25; t <= t1 - 10; t += 14) for (const sgn of [-1, 1]) if (R() < 0.6) wfs(`boat-${R() < 0.5 ? 'sail' : 'motor'}:${axT}`, [...P(pr.a + sgn * (pr.w / 2 + 2.2), t), zw], { tint: linC(WATERFRONT_PAINT.hull[Math.floor(R() * WATERFRONT_PAINT.hull.length)]) });
        }
        if (g.kind === 'dining') {
          // restaurant pavilions along its promenade, their patios out front of them, planters, a kiosk
          const n = Math.max(1, Math.floor(len / 46));
          for (let i = 0; i < n; i++) {
            const c = g.a0 + ((i + 0.5) * len) / n;
            pav(c - 11, c + 11, te - 34, te - 20, 4.5 + R() * 2, ['#9fb3bd', '#c9b48a', '#8a6a48'][Math.floor(R() * 3)], '#5d6266');
            for (let a = c - 10; a <= c + 10; a += 4) for (let t = te - 16; t <= te - 4; t += 4) { wfs('patio', at(a, t)); wfs('parasol', at(a, t), { tint: linC(WATERFRONT_PAINT.patio[(i + Math.floor(R() * 2)) % WATERFRONT_PAINT.patio.length]) }); }
            for (const a of [c - 12, c + 12]) wfs('planter', at(a, te - 10));
          }
          trees(t0c + 10, te - 40, 16);
        }
        if (g.kind === 'park') { trees(t0c + 8, te - 6, 15); for (let a = g.a0 + 6; a <= g.a1 - 6; a += 6) quad(a, Math.min(a + 6, g.a1 - 6), (t0c + te) / 2 - 2, (t0c + te) / 2 + 2, (aa, t) => zAt(aa, t) + 0.03, 'geocity:promenade', col2.prom); }
        if (g.kind === 'steps') { trees(t0c + 8, te - 20, 18); for (let a = g.a0 + 6; a <= g.a1 - 6; a += 7) if (R() < 0.7) wfs('lounger', at(a, te - 6 - R() * 10), { rotZ: r5(rotT + Math.PI), tint: linC(WATERFRONT_PAINT.lounger[Math.floor(R() * WATERFRONT_PAINT.lounger.length)]) }); }
        if (g.kind === 'beach') trees(t0c + 6, natural ? tb - 12 : te - 42, 14);
        if (g.kind === 'marina') {
          // its clubhouse and its lot, its pontoons combed out into the water at the water's level, boats in their slips
          pav(mid - 14, mid + 14, t0c + 8, t0c + 22, 6, '#8a6a48', '#4a4f55');
          for (let a = g.a0 + 6; a + 3 <= g.a1 - 6; a += 3) for (const t of [t0c + 34, t0c + 46]) if (R() < 0.65) vehicleAt('civilian', ...P(a + 1.5, t), zAt(a, t), ax ? (t < t0c + 40 ? [0, out[1] * -1] : [0, out[1]]) : (t < t0c + 40 ? [-out[0], 0] : [out[0], 0]), `wf:${W.side}:${k}:${Math.round(a)}:${Math.round(t)}`);
          const zp = zw + 0.35, mains = len > 160 ? [mid - len / 4, mid + len / 4] : [mid];
          for (const m of mains) {
            const T1 = D + WATERFRONT.marina;
            quad(m - 1.5, m + 1.5, D + 4, T1, () => zp, 'geocity:pontoon', col2.pontoon);
            quad(m - 1.2, m + 1.2, D - 0.3, D + 4, (a, t) => zq(m) + ((zp - zq(m)) * (t - D + 0.3)) / 4.3, 'geocity:deck', col2.deck);
            for (let t = D + 10; t <= T1 - 4; t += 9) for (const sgn of [-1, 1]) {
              quad(sgn > 0 ? m + 1.5 : m - 12.5, sgn > 0 ? m + 12.5 : m - 1.5, t - 0.6, t + 0.6, () => zp, 'geocity:pontoon', col2.pontoon);
              if (R() < 0.8) wfs(`boat-${R() < 0.55 ? 'sail' : 'motor'}:${axA}`, [...P(m + sgn * 7.5, t + 4.5), zw], { tint: linC(WATERFRONT_PAINT.hull[Math.floor(R() * WATERFRONT_PAINT.hull.length)]) });
            }
          }
        }
        // (where its edge steps from its neighbour's, a wall down to the water across the step)
        const prev = W.segments[k - 1], dPrev = prev ? prev.depth : 0;
        if (Math.abs(dPrev - D) > 0.5) { const tA = Math.min(dPrev, D), tB = Math.max(dPrev, D), facing = dPrev < D ? alongV.map((v) => -v) : alongV; put([[...P(g.a0, tA), zw - 1.5], [...P(g.a0, tB), zw - 1.5], [...P(g.a0, tB), zq(g.a0)], [...P(g.a0, tA), zq(g.a0)]], 'geocity:quay-wall', col2.wall, facing); }
        if (k === W.segments.length - 1) put([[...P(g.a1, 0), zw - 1.5], [...P(g.a1, D), zw - 1.5], [...P(g.a1, D), zq(g.a1)], [...P(g.a1, 0), zl(g.a1)]], 'geocity:quay-wall', col2.wall, alongV);
        holder = null;
        counts.waterfront = { ...(counts.waterfront ?? {}), [g.kind]: (counts.waterfront?.[g.kind] ?? 0) + 1 };
      });
      under = null;
      put([[...P(W.a0, 0), zw - 1.5], [...P(W.a0, W.segments[0].depth), zw - 1.5], [...P(W.a0, W.segments[0].depth), zq(W.a0)], [...P(W.a0, 0), zl(W.a0)]], 'geocity:quay-wall', col2.wall, alongV.map((v) => -v));
    }
    function wfsKit(key, pos, rotZ) { stamp(key, pos, rotZ); }
  }

  /** THE HIGHWAYS (highways.js): each deck laid along its run in its stations' steps (its asphalt, its concrete fascia and
   *  underside, a barrier at each edge and down its median), on its piers (a pair of columns in its arterial's kerb
   *  lanes under a cap beam, one under its middle over the water); its lanes' lines and the lamps down its median near
   *  the camera; under it, nothing taller than its underside left standing (the street's lamps, its poles and their
   *  wires, its trees). */
  function highways() {
    const hws = d.highways ?? [];
    if (!hws.length) return;
    const conc = '#b7b3aa', barrier = '#cfcbc2', under = [], rampsOn = d.ramps ?? [];
    for (const h of hws) {
      const ax = h.axis === 'x', P = (u, off) => (ax ? [u, h.at + off] : [h.at + off, u]), half = h.w / 2, g = h.stations, D = HIGHWAY.depth;
      const across = ax ? [0, 1, 0] : [1, 0, 0], neg = across.map((v) => -v);
      // (a strip of it, from u0 to u1, between two offsets, its top `dz` over the deck: its top and its two sides)
      const strip = (u0, u1, o0, o1, dz, group, hex) => {
        const z0 = deckAt(h, u0), z1 = deckAt(h, u1), [a, b, c, e] = [P(u0, o0), P(u1, o0), P(u1, o1), P(u0, o1)];
        put([[a[0], a[1], z0 + dz], [b[0], b[1], z1 + dz], [c[0], c[1], z1 + dz], [e[0], e[1], z0 + dz]], group, hex);
        put([[a[0], a[1], z0], [b[0], b[1], z1], [b[0], b[1], z1 + dz], [a[0], a[1], z0 + dz]], group, hex, neg);
        put([[e[0], e[1], z0], [c[0], c[1], z1], [c[0], c[1], z1 + dz], [e[0], e[1], z0 + dz]], group, hex, across);
      };
      // Keep the far railing at a T junction. Open the near side and median
      // across exactly the joining deck, even between grade stations.
      const turns = returnsAt(d, h);
      const mouths = hws.filter(j => j.joins?.includes(h.id)).map(j => ({
        side: Math.sign((j.hi + j.lo) / 2 - h.at), lo: j.at - j.w / 2, hi: j.at + j.w / 2,
      }));
      const clear = [...mouths];
      for (const dir of turns) {
        const u = dir > 0 ? h.hi : h.lo;
        clear.push({ side: 0, lo: Math.min(u, u - dir * 26), hi: Math.max(u, u - dir * 26) });
        const a = P(u, -half), b = P(u, half), z = deckAt(h, u);
        put([[...a, z], [...b, z], [...b, z + 1], [...a, z + 1]], 'geocity:barrier', barrier);
      }
      const merges = rampsOn.filter(r => r.highway === h.id).map(r => {
        const tip = r.u0 + Math.sign(r.u0 - r.u1) * RAMP.open;
        return { tip, side: r.side, lo: Math.min(tip, r.u0), hi: Math.max(tip, r.u0), outer: Math.abs(r.at - h.at) + r.w / 2 };
      });
      const slab = E?.evoke === 'skyline' ? D : SLAB;
      const cuts = [...clear, ...merges].sort((a, b) => a.lo - b.lo);
      for (let i = 0; i + 2 < g.length; i += 2) {
        const u0 = g[i], u1 = g[i + 2], z0 = g[i + 1], z1 = g[i + 3], [a, b, c, e] = [P(u0, -half), P(u1, -half), P(u1, half), P(u0, half)];
        put([[a[0], a[1], z0], [b[0], b[1], z1], [c[0], c[1], z1], [e[0], e[1], z0]], 'geocity:highway', col.road);
        put([[a[0], a[1], z0 - slab], [b[0], b[1], z1 - slab], [b[0], b[1], z1], [a[0], a[1], z0]], 'geocity:highway-side', conc, neg);
        put([[e[0], e[1], z0 - slab], [c[0], c[1], z1 - slab], [c[0], c[1], z1], [e[0], e[1], z0]], 'geocity:highway-side', conc, across);
        put([[a[0], a[1], z0 - slab], [b[0], b[1], z1 - slab], [c[0], c[1], z1 - slab], [e[0], e[1], z0 - slab]], 'geocity:highway-side', mix(conc, '#182234', 0.4), [0, 0, -1]);
        // (its barriers; an edge's left open where a ramp meets the deck, `dock`'s ramps)
        for (const [o0, o1] of [[-half, -half + 0.45], [half - 0.45, half], [-HIGHWAY.median / 2 + 0.2, HIGHWAY.median / 2 - 0.2]]) {
          const sg = o0 < -half + 1 ? -1 : o1 > half - 1 ? 1 : 0;
          let start = u0;
          for (const cut of cuts) {
            if (cut.hi <= start || cut.lo >= u1 || (sg ? sg !== cut.side : cut.outer)) continue;
            if (cut.lo > start) strip(start, cut.lo, o0, o1, 0.85, 'geocity:barrier', barrier);
            start = Math.max(start, cut.hi);
          }
          if (start < u1) strip(start, u1, o0, o1, 0.85, 'geocity:barrier', barrier);
        }
        for (const { tip, side, lo, hi, outer } of merges) {
          const a = Math.max(lo, u0), b = Math.min(hi, u1);
          if (b <= a) continue;
          // The apron flares out of the shoulder and follows the deck grade.
          const point = (u, offset, dz = 0) => [...P(u, side * offset), deckAt(h, u) + dz];
          const edge = u => half + (outer - half) * Math.abs(u - tip) / RAMP.open;
          const panel = (corners, group, color) => put((ax ? side : -side) > 0 ? corners : corners.reverse(), group, color);
          panel([point(a, half - 0.4), point(b, half - 0.4), point(b, edge(b)), point(a, edge(a))], 'geocity:ramp', col.road);
          panel([point(a, edge(a) - 0.4, 0.85), point(b, edge(b) - 0.4, 0.85), point(b, edge(b), 0.85), point(a, edge(a), 0.85)], 'geocity:barrier', barrier);
          put([point(a, edge(a), -0.9), point(b, edge(b), -0.9), point(b, edge(b), 0.85), point(a, edge(a), 0.85)], 'geocity:barrier', barrier, side > 0 ? across : neg);
        }
      }
      // its piers: columns up to its underside, a cap beam across under it
      for (const pr of h.piers) {
        const zt = deckAt(h, pr.u) - D, cw = h.water ? 2.4 : 1.6;
        for (const o of pr.cols) {
          const [x, y] = P(pr.u, o), zb = h.water ? zWater - 3 : S(x, y);
          if (!h.water && zt - zb > 4.6) art?.pier([x, y, zb], h.axis, o);
          put([[x - cw / 2, y - cw / 2, zb], [x + cw / 2, y - cw / 2, zb], [x + cw / 2, y - cw / 2, zt], [x - cw / 2, y - cw / 2, zt]], 'geocity:highway-side', conc, [0, -1, 0]);
          put([[x + cw / 2, y - cw / 2, zb], [x + cw / 2, y + cw / 2, zb], [x + cw / 2, y + cw / 2, zt], [x + cw / 2, y - cw / 2, zt]], 'geocity:highway-side', conc, [1, 0, 0]);
          put([[x + cw / 2, y + cw / 2, zb], [x - cw / 2, y + cw / 2, zb], [x - cw / 2, y + cw / 2, zt], [x + cw / 2, y + cw / 2, zt]], 'geocity:highway-side', conc, [0, 1, 0]);
          put([[x - cw / 2, y + cw / 2, zb], [x - cw / 2, y - cw / 2, zb], [x - cw / 2, y - cw / 2, zt], [x - cw / 2, y + cw / 2, zt]], 'geocity:highway-side', conc, [-1, 0, 0]);
          // (a walker's collider where the metro is walked: none on the skyline, an evocation's in what it masses)
          if (E?.evoke !== 'skyline' && (!massed || d.regions.some((r) => massed.has(r.id) && x >= r.rect[0] && x <= r.rect[2] && y >= r.rect[1] && y <= r.rect[3]))) colliders.push({ min: P3([x - cw / 2, y - cw / 2, zb]), max: P3([x + cw / 2, y + cw / 2, zt]), of: `${h.id}:pier` });
        }
        // Keep the cap connected to the slab beyond the girder draw distance.
        const top = zt + D - slab;
        const [p0, p1] = [P(pr.u - 1, -half + 1), P(pr.u + 1, half - 1)], q = [Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1])];
        put([[q[0], q[1], zt - 1.3], [q[2], q[1], zt - 1.3], [q[2], q[1], top], [q[0], q[1], top]], 'geocity:highway-side', conc, [0, -1, 0]);
        put([[q[2], q[1], zt - 1.3], [q[2], q[3], zt - 1.3], [q[2], q[3], top], [q[2], q[1], top]], 'geocity:highway-side', conc, [1, 0, 0]);
        put([[q[2], q[3], zt - 1.3], [q[0], q[3], zt - 1.3], [q[0], q[3], top], [q[2], q[3], top]], 'geocity:highway-side', conc, [0, 1, 0]);
        put([[q[0], q[3], zt - 1.3], [q[0], q[1], zt - 1.3], [q[0], q[1], top], [q[0], q[3], top]], 'geocity:highway-side', conc, [-1, 0, 0]);
        put([[q[0], q[1], zt - 1.3], [q[2], q[1], zt - 1.3], [q[2], q[3], zt - 1.3], [q[0], q[3], zt - 1.3]], 'geocity:highway-side', mix(conc, '#000000', 0.25), [0, 0, -1]);
      }
      // its lanes' lines (a dash between each two each way, a solid line at each shoulder) and its median's lamps
      if (E?.evoke !== 'skyline') {
        const lane = HIGHWAY.lane, inner = HIGHWAY.median / 2 + HIGHWAY.shoulder, rot = ax ? 0 : Math.PI / 2;
        for (let u = h.lo + 2; u + 10 <= h.hi; u += 12) for (const sg of [-1, 1]) {
          if (clear.some(c => u + 10 > c.lo && u < c.hi)) continue;
          const zz = deckAt(h, u) + 0.04;
          const slope = len => {
            const grade = (deckAt(h, u + len) - deckAt(h, u)) / len;
            return ax ? [grade, 0] : [0, grade];
          };
          for (let k = 1; k < h.lanes; k++) { const [x, y] = P(u, sg * (inner + k * lane)); stamp('dash', [x, y, zz], rot, null, slope(3)); }
          for (const o of [inner - 0.15, inner + h.lanes * lane + 0.15]) {
            if (o > inner && merges.some(m => m.side === sg && u + 10 > m.lo && u < m.hi)) continue;
            const [x, y] = P(u, sg * o); stamp('line', [x, y, zz], rot, null, slope(10));
          }
        }
        for (let u = h.lo + 20; u <= h.hi - 10; u += 48) { if (clear.some(c => u >= c.lo && u <= c.hi)) continue; const [x, y] = P(u, 0); for (const f of ax ? ['n', 's'] : ['e', 'w']) stamp(`lamp:${f}`, [x, y, deckAt(h, u) + 0.85], 0); }
      }
      // ITS RAMPS (`dock`, highways.js rampsOf): each a strip beside the deck from its top down to the street (the
      // port's down into the port), a fascia under its edges, a barrier along its outer one, columns where it stands
      // high; the ground's own height at its foot, read here; driven by the runtime's ray down, as any surface is
      for (const r of rampsOn.filter((x) => x.highway === h.id)) {
        const Pr = (u, o) => (ax ? [u, r.at + o] : [r.at + o, u]), [fx, fy] = Pr(r.u1, 0), z0 = deckAt(h, r.u0), z1 = S(fx, fy) + (r.slip ? 0 : KERB), hw2 = r.w / 2, n = Math.max(2, Math.ceil(Math.abs(r.u1 - r.u0) / 8));
        const zr = (u) => z0 + ((z1 - z0) * (u - r.u0)) / (r.u1 - r.u0), outer = r.side > 0 ? hw2 : -hw2;
        for (let k = 0; k < n; k++) {
          const ua = r.u0 + ((r.u1 - r.u0) * k) / n, ub = r.u0 + ((r.u1 - r.u0) * (k + 1)) / n, [a, b, c, e] = [Pr(ua, -hw2), Pr(ub, -hw2), Pr(ub, hw2), Pr(ua, hw2)];
          put([[a[0], a[1], zr(ua)], [b[0], b[1], zr(ub)], [c[0], c[1], zr(ub)], [e[0], e[1], zr(ua)]], 'geocity:ramp', col.road);
          put([[...a, zr(ua)-.9], [...b, zr(ub)-.9], [...c, zr(ub)-.9], [...e, zr(ua)-.9]], 'geocity:highway-side', '#787e80', [0,0,-1]);
          for (const [p, q, nn] of [[a, b, neg], [e, c, across]]) put([[p[0], p[1], zr(ua) - 0.9], [q[0], q[1], zr(ub) - 0.9], [q[0], q[1], zr(ub)], [p[0], p[1], zr(ua)]], 'geocity:highway-side', conc, nn);
          // A solid parapet on each exposed edge. Its inner end is behind
          // the split marker, leaving the apron open all the way to the nose.
          for (const side of r.slip ? [-1, 1] : [Math.sign(outer)]) {
            const edge = side * hw2, inner = side * (hw2 - 0.4);
            const point = (u, o, z) => [...Pr(u, o), zr(u) + z];
            put([point(ua, inner, .85), point(ub, inner, .85), point(ub, edge, .85), point(ua, edge, .85)], 'geocity:barrier', barrier);
            for (const u of [ua, ub]) if ((u === ua && k === 0) || (u === ub && k === n - 1)) {
              const end = Math.sign(r.u1-r.u0) * (u === ua ? -1 : 1);
              put([point(u, inner, 0), point(u, edge, 0), point(u, edge, .85), point(u, inner, .85)], 'geocity:barrier', barrier, ax ? [end,0,0] : [0,end,0]);
            }
            for (const o of [inner, edge]) {
              const normal = (o === edge ? side : -side) > 0 ? across : neg;
              put([point(ua, o, 0), point(ub, o, 0), point(ub, o, .85), point(ua, o, .85)], 'geocity:barrier', barrier, normal);
            }
          }
        }
        for (let u = r.u0 + Math.sign(r.u1 - r.u0) * 12; Math.sign(r.u1 - r.u0) * (r.u1 - u) > 0; u += Math.sign(r.u1 - r.u0) * 24) {
          const [x, y] = Pr(u, 0), zb = S(x, y), zt = zr(u) - 0.9;
          if (zt - zb < 2.2) continue;
          // (a diamond's column never in a carriageway it stands over: a crossing street's)
          if (r.slip && d.lines.some((l) => Math.abs((l.axis === 'ns' ? x : y) - l.at) < l.road / 2 + 0.8)) continue;
          for (const side of [-1,1]) {
            const xx = x + side*.6;
            put([[xx,y-.6,zb],[xx,y+.6,zb],[xx,y+.6,zt],[xx,y-.6,zt]], 'geocity:highway-side', conc, [side,0,0]);
          }
          put([[x - 0.6, y - 0.6, zb], [x + 0.6, y - 0.6, zb], [x + 0.6, y - 0.6, zt], [x - 0.6, y - 0.6, zt]], 'geocity:highway-side', conc, [0, -1, 0]);
          put([[x + 0.6, y + 0.6, zb], [x - 0.6, y + 0.6, zb], [x - 0.6, y + 0.6, zt], [x + 0.6, y + 0.6, zt]], 'geocity:highway-side', conc, [0, 1, 0]);
        }
        if (Array.isArray(ctx.rampsAt)) ctx.rampsAt.push({ id: r.id, highway: h.id, top: P3([...Pr(r.u0, 0), z0]), foot: P3([fx, fy, z1]), w: r.w, ...(r.port ? { port: true } : {}) });
        counts.ramps = (counts.ramps ?? 0) + 1;
      }
      // (its corridor, highways.js: its deck and its clearance, clear of what stands taller than its underside)
      if (!h.water) under.push(h.corridor);
      counts.highways = (counts.highways ?? 0) + 1;
    }
    // (under a deck: the street's lamps, its wooden poles and their wires, its trees taken out)
    const inUnder = (x, y) => under.some((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3]);
    const TALLER = ['lamp', 'hydro', 'wire', 'can'];
    for (const [k, list] of stamps) if (TALLER.includes(k.split(':')[0])) stamps.set(k, list.filter((t) => { const zd = hws.find((h) => !h.water && (h.axis === 'x' ? Math.abs(t.pos[1] - h.at) < h.w / 2 + HIGHWAY.side : Math.abs(t.pos[0] - h.at) < h.w / 2 + HIGHWAY.side)); return !(zd && inUnder(t.pos[0], t.pos[1]) && t.pos[2] < deckAt(zd, zd.axis === 'x' ? t.pos[0] : t.pos[1]) - 1); }));
    for (const [k, list] of trees) trees.set(k, list.filter((t) => !inUnder(t.x, t.y)));
  }

  /** THE GRID (industry.js PYLON): each industrial neighbourhood's substation fed by a high-voltage line on lattice
   *  pylons from the country beyond the land's edge, straight out from its switchyard across the neighbourhood, a pylon
   *  every span or so (stood clear of its halls and off its streets), six conductors sagging between each two, in from
   *  the switchyard's gantry. The skyline's draws its pylons, not its wires. */
  function grid() {
    const [Lx0, Ly0, Lx1, Ly1] = d.land.rect, sag = 0.035;
    const onStreet = (x, y) => d.lines.some((l) => Math.abs((l.axis === 'ns' ? x : y) - l.at) < l.half + 4) || d.regions.some((r) => (r.streets ?? []).some((st) => x >= r.rect[0] && x <= r.rect[2] && y >= r.rect[1] && y <= r.rect[3] && Math.abs((st.axis === 'ns' ? x : y) - st.at) < st.w / 2 + 4));
    const inHall = (x, y) => halls.some((q) => x > q[0] - 8 && x < q[2] + 8 && y > q[1] - 8 && y < q[3] + 8);
    for (const r of d.regions) {
      const sub = r.industrial && r.blocks.find((b) => b.kind === 'substation'), side = sub && ['e', 'w', 'n', 's'].find((k) => r.beyond.includes(k));
      if (!side) continue;
      const far = massed && !massed.has(r.id), [bx0, by0, bx1, by1] = sub.rect, c = [(bx0 + bx1) / 2, (by0 + by1) / 2];
      const along = side === 'e' || side === 'w' ? 'x' : 'y', sg = side === 'e' || side === 'n' ? 1 : -1, perp = along === 'x' ? [0, 1] : [1, 0];
      const from = along === 'x' ? (sg > 0 ? bx1 : bx0) : (sg > 0 ? by1 : by0), to = along === 'x' ? (sg > 0 ? Lx1 : Lx0) : (sg > 0 ? Ly1 : Ly0), run = Math.abs(to - from);
      const at = (u) => (along === 'x' ? [u, c[1]] : [c[0], u]);
      // (its pylons: evenly at about a span, each moved on along the line where it would stand in a hall or a street)
      const n = Math.max(1, Math.round(run / PYLON.span)), towers = [];
      for (let k = 1; k <= n; k++) {
        let u = from + sg * Math.min(run - 4, (k * run) / n - (k === n ? 6 : 0)), tries = 0;
        while (tries++ < 12 && (inHall(...at(u)) || onStreet(...at(u)))) u += sg * 5;
        if (sg * (to - u) < 2) continue;
        const [x, y] = at(u);
        towers.push([x, y, S(x, y)]);
        (indStamps.get(`pylon:${along}`) ?? indStamps.set(`pylon:${along}`, []).get(`pylon:${along}`)).push({ pos: P3([x, y, S(x, y)]) });
      }
      counts.industry.pylons = (counts.industry.pylons ?? 0) + towers.length;
      if (far || !towers.length) continue;
      // (its conductors: from the gantry over the switchyard, then pylon to pylon, each sagging a little in its span)
      const zs = sub ? zOf.get(sub.id)?.(c[0], c[1]) ?? S(c[0], c[1]) : S(c[0], c[1]);
      const anchors = [{ p: [c[0], c[1], zs], arms: PYLON.arms.map(([reach], k) => [reach * 0.45 + k * 0.5, 9.4]) }, ...towers.map((p) => ({ p, arms: PYLON.arms.map(([reach, z]) => [reach, z - PYLON.drop]) }))];
      for (let k = 0; k + 1 < anchors.length; k++) {
        const A = anchors[k], B = anchors[k + 1], span = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]);
        for (let a = 0; a < 3; a++) for (const s2 of [-1, 1]) {
          const pa = [A.p[0] + perp[0] * s2 * A.arms[a][0], A.p[1] + perp[1] * s2 * A.arms[a][0], A.p[2] + A.arms[a][1]];
          const pb = [B.p[0] + perp[0] * s2 * B.arms[a][0], B.p[1] + perp[1] * s2 * B.arms[a][0], B.p[2] + B.arms[a][1]];
          const pt = (t) => [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, pa[2] + (pb[2] - pa[2]) * t - 4 * sag * span * t * (1 - t)];
          for (let i = 0; i < 6; i++) { const p = pt(i / 6), q = pt((i + 1) / 6), w = 0.05; put([[p[0] - perp[0] * w, p[1] - perp[1] * w, p[2]], [q[0] - perp[0] * w, q[1] - perp[1] * w, q[2]], [q[0] + perp[0] * w, q[1] + perp[1] * w, q[2]], [p[0] + perp[0] * w, p[1] + perp[1] * w, p[2]]], 'geocity:wire', '#2a2c2e'); put([[p[0], p[1], p[2] - w], [q[0], q[1], q[2] - w], [q[0], q[1], q[2] + w], [p[0], p[1], p[2] + w]], 'geocity:wire', '#2a2c2e', [perp[0], perp[1], 0]); }
        }
      }
      counts.industry.lines = (counts.industry.lines ?? 0) + 1;
    }
  }

  /** An INDUSTRIAL block (segments.js: a works, a warehouse, storage, a tank farm, a substation): its plan's ops drawn
   *  (industry.js industrialPlan): its halls and sheds in their cladding, their doors, its tanks, silos, containers,
   *  transformers and gantries stamped (the tall ones seen across their district, the rest near the camera), its trucks
   *  and its people's cars, its fence; far off (the skyline's), its halls and its tall pieces only. */
  function industrial(b, { zAt, Rb, far = false }) {
    const zg = (x, y) => zAt(x, y);
    for (const o of industrialPlan(b, Rb, { far })) {
      if (o.op === 'box' || o.op === 'gable') {
        const [a0, b0, a1, b1] = o.q, z0 = zg((a0 + a1) / 2, (b0 + b1) / 2) + o.z;
        if (o.op === 'box') box(a0, b0, a1, b1, z0, z0 + o.h, o.wall, o.roof, o.group);
        else gable(a0, b0, a1, b1, z0, z0 + o.ze, z0 + o.zr, o.axis, o.wall, o.roof, o.group);
        if (o.group !== 'geocity:works:lantern' && o.group !== 'geocity:canopy') halls.push(o.q);
      } else if (o.op === 'door') {
        const ns = o.side === 'w' || o.side === 'e', sg = o.side === 'e' || o.side === 'n' ? 1 : -1, p = o.at + sg * 0.04, A = ns ? [p, o.a - o.w / 2] : [o.a - o.w / 2, p], B = ns ? [p, o.a + o.w / 2] : [o.a + o.w / 2, p], z0 = zg(A[0], A[1]);
        put([[A[0], A[1], z0], [B[0], B[1], z0], [B[0], B[1], z0 + o.h], [A[0], A[1], z0 + o.h]], 'geocity:door', '#3b4045', ns ? [sg, 0, 0] : [0, sg, 0]);
      } else if (o.op === 'ribbon' || o.op === 'punched') {
        // (its windows: glazing proud of its wall, lit at night by the dice)
        const [a0, b0, a1, b1] = o.q, z0 = zg((a0 + a1) / 2, (b0 + b1) / 2), rows = o.op === 'ribbon' ? [o.z] : Array.from({ length: o.storeys }, (_, k) => k * o.floorH + 0.95);
        for (const f of o.sides) {
          const ns = f === 'w' || f === 'e', at = f === 'w' ? a0 - 0.05 : f === 'e' ? a1 + 0.05 : f === 's' ? b0 - 0.05 : b1 + 0.05, lo = ns ? b0 : a0, hi = ns ? b1 : a1, n = [f === 'e' ? 1 : f === 'w' ? -1 : 0, f === 'n' ? 1 : f === 's' ? -1 : 0, 0];
          const cnt = Math.floor((hi - lo - 1.5) / o.pitch);
          if (cnt < 1) continue;
          const start = lo + (hi - lo - cnt * o.pitch) / 2 + o.pitch / 2;
          for (const zr of rows) for (let i = 0; i < cnt; i++) {
            const c = start + i * o.pitch, p = ns ? [at, c - o.w / 2] : [c - o.w / 2, at], q = ns ? [at, c + o.w / 2] : [c + o.w / 2, at], zA = z0 + zr, zB = zA + o.h;
            const corners = [[p[0], p[1], zA], [q[0], q[1], zA], [q[0], q[1], zB], [p[0], p[1], zB]];
            put(corners, 'geocity:glass', '#46525c', n); faces[faces.length - 1].spec = GLASS_SPEC;
            // (past dusk some of them lit: a pane over the glass, the room's own light)
            if (night && Rb() < G.night.windows * 0.6) pane(corners.map(([x, y, z]) => [x + n[0] * 0.02, y + n[1] * 0.02, z]), n, G.night.palette[Math.floor(Rb() * G.night.palette.length)]);
          }
        }
        counts.industry.windows = (counts.industry.windows ?? 0) + 1;
      } else if (o.op === 'stamp' && o.key === 'celltower') {
        const [x, y] = o.at, z = zg(x, y);
        towersAt.push([x, y, z]);
      } else if (o.op === 'stamp') {
        const [x, y] = o.at, name = o.key.split(':')[0];
        if (far && !INDUSTRY_FAR.includes(name)) continue;
        (indStamps.get(o.key) ?? indStamps.set(o.key, []).get(o.key)).push({ pos: P3([x, y, zg(x, y) + (o.z ?? 0)]), ...(o.scale ? { scale: o.scale } : {}), ...(o.tint ? { tint: linC(o.tint) } : {}) });
        counts.industry[name] = (counts.industry[name] ?? 0) + 1;
      } else if (o.op === 'vehicle' && !far) vehicleAt(o.role, o.at[0], o.at[1], zg(o.at[0], o.at[1]), o.nose, `${b.id}:${r5(o.at[0])}:${r5(o.at[1])}`, !!o.back);
      else if (o.op === 'bund' && !far) {
        const [a0, b0, a1, b1] = o.q, z0 = zg((a0 + a1) / 2, (b0 + b1) / 2);
        for (const q of [[a0, b0, a1, b0 + 0.3], [a0, b1 - 0.3, a1, b1], [a0, b0, a0 + 0.3, b1], [a1 - 0.3, b0, a1, b1]]) box(q[0], q[1], q[2], q[3], z0, z0 + 1.2, '#b9b4a9', '#c4bfb4', 'geocity:bund-wall');
      } else if (o.op === 'fence' && !far) {
        // (its fence round it in panels, a gate's gap at the middle of its front)
        const [a0, b0, a1, b1] = o.q;
        for (const [ax, lo, hi, at] of [['x', a0, a1, b0], ['x', a0, a1, b1], ['y', b0, b1, a0], ['y', b0, b1, a1]]) {
          const mid = (lo + hi) / 2;
          for (let u = lo; u + 3 <= hi + 1e-6; u += 3) {
            if (Math.abs(u + 1.5 - mid) < 4) continue;
            const [x, y] = ax === 'x' ? [u, at] : [at, u];
            (indStamps.get(`chainlink:${ax}`) ?? indStamps.set(`chainlink:${ax}`, []).get(`chainlink:${ax}`)).push({ pos: P3([x, y, zg(x, y)]) });
          }
        }
      }
    }
    counts.industry.blocks = (counts.industry.blocks ?? 0) + 1;
  }

  /** An outskirts block: two rows along its long sides, each the row its segment puts on that side. */
  function outskirts(b, { x0, y0, x1, y1, longY, zAt, Rb, steps = [] }) {
    // (its masses' plinths down to its terraces, a step under the footprint and its service yards' level, as well as to the land)
    under = (x, y) => zAt(x, y) - 0.2;
    try { outskirtsOf(b, { x0, y0, x1, y1, longY, zAt, Rb, steps }); } finally { under = null; }
  }
  function outskirtsOf(b, { x0, y0, x1, y1, longY, zAt, Rb, steps = [] }) {
    const sides = longY ? ['w', 'e'] : ['s', 'n'], med = Math.max(1, Math.round(b.storeys.median)), brickOf = () => OUT.walls[Math.floor(Rb() * OUT.walls.length)];
    const along = longY ? [y0, y1] : [x0, x1], deep = longY ? x1 - x0 : y1 - y0;
    // a row's frame: `u` along the block from its start, `v` into it from its side's edge
    const at = (s, u, v) => (s === 'w' ? [x0 + v, along[0] + u] : s === 'e' ? [x1 - v, along[0] + u] : s === 's' ? [along[0] + u, y0 + v] : [along[0] + u, y1 - v]);
    const rectOf = (s, u0, u1, v0, v1) => { const p = at(s, u0, v0), q = at(s, u1, v1); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; };
    const L = along[1] - along[0];
    // A COMPLEX'S FRONT (a low-rise's, a walk-up's, a garden block's) on its street side `s`: from each entry its front
    // dresses (frontage.js entriesOf) a PATH across its lawn to the walk; along the block's edge on that side a low iron
    // FENCE, COMPLEX_FENCE, a GATE where each path meets the walk. `bs` its buildings' rects on that side; `span` [lo, hi]
    // along that side the fence keeps to (a walk-up's own lot among houses), the block's side else
    const complexFront = (s, bs, span = null) => {
      const side = b.sides?.[s];
      // (its doors on its street only where its front is entries: a residential front off an arterial and a collector,
      // or anywhere in the outskirts; frontage groundOf)
      if (!side || !((side.kind !== 'arterial' && side.rank !== 'collector') || b.ring === 'outskirts')) return;
      const n = FACINGS[s], t = [-n[1], n[0]], gates = [], CF = COMPLEX_FENCE;
      for (const q of bs) {
        const W = wallsOf(q)[s];
        for (const { u } of entriesOf(W.L, 'residential')) {
          const d = [W.a[0] + t[0] * u, W.a[1] + t[1] * u], h = CF.path / 2;
          const r = s === 's' ? [d[0] - h, y0, d[0] + h, q[1]] : s === 'n' ? [d[0] - h, q[3], d[0] + h, y1] : s === 'w' ? [x0, d[1] - h, q[0], d[1] + h] : [q[2], d[1] - h, x1, d[1] + h];
          if (r[2] - r[0] > 0.2 && r[3] - r[1] > 0.2) {
            // (on the block's pad, its terrace at the path's middle: the lawn it crosses is level across the block)
            const zp = zAt((r[0] + r[2]) / 2, (r[1] + r[3]) / 2) + CF.lift;
            put([[r[0], r[1], zp], [r[2], r[1], zp], [r[2], r[3], zp], [r[0], r[3], zp]], 'geocity:walk', col.walk, [0, 0, 1]); counts.paths = (counts.paths ?? 0) + 1;
            // (its ground claimed from the lawn's grass: circles along it, as a yard's things claim theirs)
            if (BACKS_ON) { const w = r[2] - r[0], hh = r[3] - r[1], m = Math.min(w, hh), k = Math.max(1, Math.ceil(Math.max(w, hh) / Math.max(0.5, m))); for (let j = 0; j < k; j++) { const f = (j + 0.5) / k; backClaims.push(w >= hh ? [r5(r[0] + w * f), r5((r[1] + r[3]) / 2), r5(m * 0.6 + 0.15)] : [r5((r[0] + r[2]) / 2), r5(r[1] + hh * f), r5(m * 0.6 + 0.15)]); } }
          }
          gates.push(s === 's' || s === 'n' ? d[0] : d[1]);
        }
      }
      // (the fence along the block's edge on that side, CF.in inside it, its runs between the gates tiled by its sections)
      const ns = s === 's' || s === 'n', lo = Math.max((ns ? x0 : y0) + CF.end, span ? span[0] : -Infinity), hi = Math.min((ns ? x1 : y1) - CF.end, span ? span[1] : Infinity), at0 = s === 's' ? y0 + CF.in : s === 'n' ? y1 - CF.in : s === 'w' ? x0 + CF.in : x1 - CF.in;
      const P = (c) => (ns ? [c, at0] : [at0, c]), rot = ns ? 0 : Math.PI / 2;
      const gs = gates.filter((g) => g > lo + CF.gate && g < hi - CF.gate).sort((p, q) => p - q);
      for (const g of gs) { const [x, y] = P(g); stamp('gate', [x, y, zAt(x, y)], rot); counts.gates = (counts.gates ?? 0) + 1; }
      const cuts = [lo, ...gs.flatMap((g) => [g - CF.gate / 2, g + CF.gate / 2]), hi];
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const a = cuts[i], c = cuts[i + 1], len = c - a;
        if (len < CF.least) continue;
        const k = Math.max(1, Math.ceil(len / CF.run - 1e-9)), step = k > 1 ? (len - CF.run) / (k - 1) : 0;
        for (let j = 0; j < k; j++) { const m = k > 1 ? a + CF.run / 2 + j * step : (a + c) / 2, [x, y] = P(m); stamp('railing', [x, y, zAt(x, y)], rot); }
      }
    };
    // (what each row leaves behind it, for the back lands: a row of houses' plots and back wall, a row of shops' bays)
    const rows = [];
    const houses = (s, u0, u1) => {
      const PAIR = OUT.house.pair, GAP = OUT.house.gap, len = u1 - u0, n = Math.max(1, Math.floor((len + GAP) / (PAIR + GAP))), f = (len - (n - 1) * GAP) / n, dpt = Math.min(HOUSE_D, deep / 2 - SETBACK - 4);
      if (dpt < 6) return;
      // (in its town's words, `suburbs: 'geotown'`: one house to a lot, its type its own, never its neighbour's)
      if (SUBURB && dpt >= SUBURB.DEPTH && SUBURB.fit(f)) {
        const w = SUBURB.fit(f), R = streamOf(seed, 'suburbs', `${b.id}:${s}`);
        rows.push({ s, kind: 'houses', v0: SETBACK + SUBURB.DEPTH, plots: Array.from({ length: n }, (_, k) => { const a = u0 + k * (f + GAP); return [k ? a - GAP / 2 : u0, k + 1 < n ? a + f + GAP / 2 : u1]; }) });
        let prev = null;
        for (let k = 0; k < n; k++) {
          const u = u0 + k * (f + GAP), type = (prev = SUBURB.pick(R, prev)), D = SUBURB.design(type, w, s), q = rectOf(s, u + f / 2 - w / 2, u + f / 2 + w / 2, SETBACK, SETBACK + D.depth);
          const [x, y] = at(s, u + f / 2, SETBACK), z0 = zAt((q[0] + q[2]) / 2, (q[1] + q[3]) / 2);
          plinth(q[0], q[1], q[2], q[3], z0, '#8a8478', 'geocity:house');
          if (!subStamps.has(D.key)) subStamps.set(D.key, { template: D.faces, transforms: [] });
          subStamps.get(D.key).transforms.push({ pos: P3([x, y, z0]) });
          hold(q[0], q[1], q[2], q[3], z0, z0 + D.top, `${holder}:house`);
          counts.houses++; counts.buildings++; counts.suburbs = (counts.suburbs ?? 0) + 1;
        }
        return;
      }
      // (each house of a pair its own plot, half the pair and half the gap beside it)
      rows.push({ s, kind: 'houses', v0: SETBACK + dpt, plots: Array.from({ length: n }, (_, k) => { const a = u0 + k * (f + GAP), m = a + f / 2; return [[k ? a - GAP / 2 : u0, m], [m, k + 1 < n ? a + f + GAP / 2 : u1]]; }).flat() });
      for (let k = 0; k < n; k++) {
        const u = u0 + k * (f + GAP), q = rectOf(s, u, u + f, SETBACK, SETBACK + dpt), z0 = zAt((q[0] + q[2]) / 2, (q[1] + q[3]) / 2);
        const st = Math.max(1, Math.min(b.storeys.rail[1], OUT.house.most, med + (Rb() < 0.3 ? 1 : 0) - (Rb() < 0.2 ? 1 : 0))), ze = z0 + st * STOREY, zr = ze + Math.min(4.5, OUT.house.pitch * f);
        // the gable to the street, its ridge into the block; or the register's low hip, or its flat roof behind a parapet
        const wallHex = brickOf(), roofHex = OUT.roofs[Math.floor(Rb() * OUT.roofs.length)];
        if (OUT.house.form === 'gable') gable(q[0], q[1], q[2], q[3], z0, ze, zr, longY ? 'x' : 'y', wallHex, roofHex, 'geocity:house');
        else if (OUT.house.form === 'hip') hip(q[0], q[1], q[2], q[3], z0, ze, zr, wallHex, roofHex, 'geocity:house');
        else box(q[0], q[1], q[2], q[3], z0, ze + 0.5, wallHex, roofHex, 'geocity:house');
        // (its windows each storey, its door to its street)
        frontOf(b, q, z0, st, STOREY, 'residential', { house: s });
        counts.houses += 2;
      }
    };
    const shops = (s, storeys, group) => {
      const n = Math.max(1, Math.round(L / 30)), f = L / n;
      rows.push({ s, kind: 'shops', v0: Math.min(SHOP_D, deep / 2 - 2), plots: Array.from({ length: n }, (_, k) => [k * f + 0.4, (k + 1) * f - 0.4]) });
      for (let k = 0; k < n; k++) {
        const q = rectOf(s, k * f + 0.4, (k + 1) * f - 0.4, 0, Math.min(SHOP_D, deep / 2 - 2)), z0 = zAt((q[0] + q[2]) / 2, (q[1] + q[3]) / 2), st = storeys + (Rb() < 0.3 ? 1 : 0);
        box(q[0], q[1], q[2], q[3], z0, z0 + st * STOREY + 0.6, OUT.shops[Math.floor(Rb() * OUT.shops.length)], OUT.roofs[2], group);
        // (its shops on its street, flats or offices over them)
        // (walked into, `shops`: its bays opened, those its walk can step up to; its front lays them open)
        frontOf(b, q, z0, st, STOREY, group === 'geocity:avenue' ? 'office' : 'residential', { only: [s], ...(ENTER ? openShops(b, s, q, z0, z0 + st * STOREY + 0.6) : {}) });
      }
    };
    const onLong = (rank) => sides.find((s) => (rank === 'arterial' ? b.sides[s].kind === 'arterial' : b.sides[s].rank === rank));
    if (b.kind === 'edge' || b.kind === 'main-street') {
      const s = onLong(b.kind === 'edge' ? 'arterial' : 'collector') ?? sides[0], other = sides.find((x) => x !== s);
      shops(s, b.kind === 'edge' ? 2 : 3, b.kind === 'edge' ? 'geocity:avenue' : 'geocity:shops');
      houses(other, 2, L - 2);
    } else if (b.kind === 'lowrise') {
      const n = Math.max(1, Math.floor(L / 40)), lows = [];
      for (let k = 0; k < n; k++) {
        // (on its street behind a short lawn, FRONTS.lowrise; its lot behind it, to its other street)
        const v0 = Math.min(FRONTS.lowrise, Math.max(0, deep / 2 - 7.5)), u = (k + 0.5) * (L / n), q = rectOf(sides[0], u - 14, u + 14, v0, v0 + 15), z0 = zAt((q[0] + q[2]) / 2, (q[1] + q[3]) / 2), z1 = z0 + 4 * STOREY;
        box(q[0], q[1], q[2], q[3], z0, z1, OUT.flats ? OUT.flats[strHash(`${b.id}:${k}`) % OUT.flats.length] : famOf(brick, `${b.id}:${k}`)[0], OUT.roofs[2], 'geocity:lowrise');
        // (its residents' lot between its other street and its wall, backs.js)
        if (BACKS_ON && deep - v0 - 15 - 2 >= 7) rows.push({ s: sides[1], kind: 'lot', v0: 1, v1: deep - v0 - 15 - 1, plots: [[u - 14, u + 14]] });
        lights(q[0], q[1], q[2], q[3], z0, z1, STOREY, Rb);
        frontOf(b, q, z0, 4, STOREY, 'residential');
        lows.push(q);
      }
      complexFront(sides[0], lows);
    } else if (b.kind === 'garden') {
      // GARDEN APARTMENTS: each long side a row of brick bars of two or three storeys, GARDEN_APT, set back on their lawn,
      // a gap between them; the block's middle their shared garden (its lawn, its trees: backs.js volunteers)
      const G = GARDEN_APT, dpt = Math.min(G.depth, deep / 2 - G.setback - 3);
      if (dpt >= 8) for (const s of sides) {
        const n = Math.max(1, Math.floor((L - 2 * G.end + G.gap) / (G.long + G.gap))), f = (L - 2 * G.end - (n - 1) * G.gap) / n, bars = [];
        for (let k = 0; k < n; k++) {
          const u = G.end + k * (f + G.gap), q = rectOf(s, u, u + f, G.setback, G.setback + dpt), z0 = zAt((q[0] + q[2]) / 2, (q[1] + q[3]) / 2);
          const st = G.storeys[0] + (Rb() < 0.5 ? 1 : 0), z1 = z0 + st * STOREY;
          box(q[0], q[1], q[2], q[3], z0, z1 + 0.5, OUT.flats ? OUT.flats[strHash(`${b.id}:${s}:${k}`) % OUT.flats.length] : famOf(brick, `${b.id}:${s}:${k}`)[0], OUT.roofs[2], 'geocity:lowrise');
          lights(q[0], q[1], q[2], q[3], z0, z1, STOREY, Rb);
          frontOf(b, q, z0, st, STOREY, 'residential', { only: [s] });
          counts.gardens = (counts.gardens ?? 0) + 1; bars.push(q);
        }
        complexFront(s, bars);
      }
      // (their shared garden, the block's middle: its trees seeded on its lawn)
      if (BACKS_ON && deep - 2 * (G.setback + dpt) >= 10) { const Fr = backFrame(at(sides[0], 0, 0), sides[0]), v0 = G.setback + dpt + 2, v1 = deep - G.setback - dpt - 2; growBack(Fr, volunteers([G.end, v0, L - G.end, v1], { zAt: (u, v) => zAt(...Fr.xy(u, v)), R: streamOf(seed, 'backs', `${b.id}:garden`) }).trees, `${b.id}:garden`); }
    } else if (b.kind === 'apartments') {
      const q = rectOf(sides[0], 4, 34, FRONTS.apartments, FRONTS.apartments + 14), z0 = zAt((q[0] + q[2]) / 2, (q[1] + q[3]) / 2);
      box(q[0], q[1], q[2], q[3], z0, z0 + 4 * STOREY, OUT.flats ? OUT.flats[strHash(b.id) % OUT.flats.length] : famOf(brick, b.id)[0], OUT.roofs[2], 'geocity:walkup');
      frontOf(b, q, z0, 4, STOREY, 'residential');
      complexFront(sides[0], [q], sides[0] === 's' || sides[0] === 'n' ? [q[0] - 3, q[2] + 3] : [q[1] - 3, q[3] + 3]);
      houses(sides[0], 40, L - 2); houses(sides[1], 2, L - 2);
    } else if (b.kind === 'school') {
      const q = rectOf(sides[0], L / 2 - 30, L / 2 + 30, 6, 22), z0 = zAt((q[0] + q[2]) / 2, (q[1] + q[3]) / 2);
      box(q[0], q[1], q[2], q[3], z0, z0 + 3 * 4, OUT.flats ? OUT.flats[0] : '#9a4f3c', OUT.roofs[2], 'geocity:school');
      const fq = rectOf(sides[1], L * 0.15, L * 0.85, 6, Math.max(8, deep / 2 - 4));
      put([[fq[0], fq[1], zAt(fq[0], fq[1]) + 0.03], [fq[2], fq[1], zAt(fq[0], fq[1]) + 0.03], [fq[2], fq[3], zAt(fq[0], fq[1]) + 0.03], [fq[0], fq[3], zAt(fq[0], fq[1]) + 0.03]], 'geocity:field', col.field);
      // (its pitch on its field, backs.js: on the field's own level)
      const fv1 = Math.max(8, deep / 2 - 4);
      if (BACKS_ON && L * 0.7 - 6 >= 30 && fv1 - 6 - 6 >= 18) { const Fr = backFrame(at(sides[1], 0, 0), sides[1]); layBack(Fr, schoolPitch([L * 0.15 + 3, 9, L * 0.85 - 3, fv1 - 3], { zAt: () => zAt(fq[0], fq[1]) + 0.03, R: streamOf(seed, 'backs', `${b.id}:pitch`) }).faces); }
    } else { houses(sides[0], 2, L - 2); houses(sides[1], 2, L - 2); }
    if (!BACKS_ON || !rows.length) return;
    // ── its BACK LANDS (backs.js), each row's in its side's frame: a row of houses' yards to the spine (the spine's fence the
    // first row's), a row of shops' service yard, a low-rise's lot; a row with no row behind it reaches past the spine to
    // the other side's setback ──
    const Rk = streamOf(seed, 'backs', b.id), spineDrawn = new Set(), stepsU = steps.map((t) => t - along[0]);
    for (const row of rows) {
      const Fr = backFrame(at(row.s, 0, 0), row.s), zS = (u, v) => zAt(...Fr.xy(u, v)), other = rows.some((r) => r.s !== row.s && r.kind !== 'lot');
      const v1 = row.v1 ?? (other ? deep / 2 : deep - SETBACK), spine = !spineDrawn.has('spine') && row.kind !== 'lot';
      if (v1 - row.v0 < 2) continue;
      if (row.kind === 'houses') {
        const Y = rowYards(row.plots, { v0: row.v0, v1, zAt: zS, P: townP, R: Rk, spine, steps: stepsU });
        layBack(Fr, Y.faces); growBack(Fr, Y.trees, `${b.id}:${row.s}`);
        counts2.yards += Y.plans.length;
      } else if (row.kind === 'shops') {
        const Y = shopYards(row.plots, { v0: row.v0, v1, zAt: zS, R: Rk, spine });
        layBack(Fr, Y.faces); parkBack(Fr, Y.cars, `${b.id}:${row.s}`);
      } else {
        const Y = residentsLot(row.plots[0][0], row.plots[0][1], { v0: row.v0, v1, zAt: zS, R: Rk });
        layBack(Fr, Y.faces); parkBack(Fr, Y.cars, `${b.id}:lot`);
      }
      if (spine) spineDrawn.add('spine');
    }
  }

  street();
  streetsNear();
  grid();
  waterfront();
  highways();

  // ── the blocks at a building's detail: their masses through the facade pipeline (its units), back to metres; at
  // night its windows lit on the facades' own grids (city/plan/night.js) ──
  // ── under it (`under`, geocity/podium.js, lib/graph/network): the evoked podiums walked into from their streets, each a lobby
  // level with its plaza and a concourse under it, and the passages under the streets between their concourses; `at`
  // one podium alone. A podium is passed over where it holds no lobby clear of its towers, or where its plaza at its
  // door stands off its floor by more than a kerb ──
  const UN = d.spec.under ?? null, podia = [], tunnels = [], netLaws = [];
  let underWhy = null, dressed = null;
  // (the subway placed first, geocity/subway.js: its stations are nodes of the network under the city, so the PATH's
  // passages meet its mezzanines)
  const SUBP = d.spec.subway ? subwayPlan(d, { S, kerb: KERB }) : null;
  let SUB = null;
  if (UN) {
    const all = lots.filter((l) => l.id.endsWith(':podium')), seatD = (l) => Math.hypot((l.x0 + l.x1) / 2 - d.seat[0], (l.y0 + l.y1) / 2 - d.seat[1]);
    const cands = all.filter((l) => UN.at === undefined || l.id === `${UN.at}:podium`).sort((p, q) => seatD(p) - seatD(q) || (p.id < q.id ? -1 : 1));
    if (UN.at !== undefined && !cands.length) no(`under.at '${UN.at}' is not an evoked tower or podium block (${all.map((l) => `'${l.id.split(':')[0]}'`).join(', ') || 'none is evoked'})`);
    const blockOf = new Map(d.regions.flatMap((r) => r.blocks).map((b) => [b.id, b])), tried = [], fits = [];
    for (const l of cands) {
      const bid = l.id.split(':')[0], zA = zOf.get(bid);
      // (its door on its front, else another side, where the plaza before it is within a kerb of the podium's floor: its
      // lobby's floor is the plaza's)
      const plaza = (F, N) => zA(F[0] + N[0] * 1.5, F[1] + N[1] * 1.5), sides = [l.front, ...['-y', '+y', '-x', '+x'].filter((x) => x !== l.front)];
      const fit = podiumFit(l, { avoid: lots.filter((x) => x.id.startsWith(`${bid}:t`)).map((x) => [x.x0, x.y0, x.x1, x.y1]), sides, accept: (F, N) => Math.abs(plaza(F, N) - l.z0) <= KERB + 1e-6 });
      if (!fit) { tried.push(`${bid}: its podium holds no lobby clear of its towers with its plaza at its floor`); continue; }
      const zp = plaza(fit.F, fit.N);
      fits.push({ lot: l, block: bid, fit, padZ: zp, rect: blockOf.get(bid).rect });
    }
    if (!fits.length) {
      underWhy = tried.join('; ') || 'no tower or podium block is evoked';
      if (UN.at !== undefined) no(`under.at '${UN.at}' cannot be walked into: ${underWhy}`);
    }
    // the network (lib/graph/network): a passage between each two concourses facing each other across one street,
    // straight where they overlap along it and a dog-leg where they do not, kept where both their plans hold its way out
    // (one podium named by `at` stands alone)
    const nodes = [...fits.map((f) => ({ id: f.block, rect: f.rect, room: f.fit.concourse, door: PODIUM.door.width })), ...(SUBP && UN.at === undefined ? SUBP.nodes : [])];
    const fitOf = new Map(fits.map((f) => [f.block, f])), portsOf = (id, es) => es.flatMap((e) => (e.a === id ? [{ id: `${e.a}-${e.b}`, side: e.sideA, u: e.uA }] : e.b === id ? [{ id: `${e.a}-${e.b}`, side: e.sideB, u: e.uB }] : []));
    let edges = [];
    if (UN.at === undefined) for (const e of networkEdges(nodes, { section: SECTION, blocks: [...[...blockOf.values()].map((b) => b.rect), ...(SUBP ? SUBP.nodes.map((q) => q.rect) : [])] })) {
      const next = [...edges, e];
      if ([e.a, e.b].filter((id) => fitOf.has(id)).every((id) => portsHold(fitOf.get(id).fit, portsOf(id, next)))) edges = next;
    }
    for (const f of fits) podia.push({ ...f, I: podiumInside(f.lot, { padZ: f.padZ, fit: f.fit, ports: portsOf(f.block, edges) }) });
    // each passage between its two concourses' ways out, in the concourse's own tiles and at its floor's light
    const podOf = new Map(podia.map((p) => [p.block, p]));
    // (the tile the concourse lays most on that surface, under its own ceiling: a lobby's or a stair's is not its)
    const tileOf = (I, group) => {
      const own = I.faces.filter((x) => x.group === group && x.texture && x.uv && Math.max(...x.corners.map((c) => c[2])) <= I.floor0 + 4.2 && Math.hypot(x.uv[1][0] - x.uv[0][0], x.uv[1][1] - x.uv[0][1]) > 1e-6);
      const n = new Map();
      for (const x of own) n.set(x.texture, (n.get(x.texture) ?? 0) + 1);
      const key = [...n].sort((p, q) => q[1] - p[1] || (p[0] < q[0] ? -1 : 1))[0]?.[0], f = own.find((x) => x.texture === key);
      return f ? { texture: f.texture, scale: r5(Math.hypot(...[0, 1, 2].map((k) => f.corners[1][k] - f.corners[0][k])) / Math.hypot(f.uv[1][0] - f.uv[0][0], f.uv[1][1] - f.uv[0][1])) } : null;
    };
    // (each surface's light as the concourse bakes it: the mean of its corners' light, under the concourse's ceiling)
    const lumOf = (I, group) => {
      const v = I.faces.filter((x) => x.group === group && Math.max(...x.corners.map((c) => c[2])) <= I.floor0 + 4.2).flatMap((x) => x.cornerFills ?? [x.fill]).filter((c) => typeof c === 'string')
        .map((c) => (parseInt(c.slice(1, 3), 16) * 0.3 + parseInt(c.slice(3, 5), 16) * 0.59 + parseInt(c.slice(5, 7), 16) * 0.11) / 255);
      return v.length ? r5(v.reduce((a, x) => a + x, 0) / v.length) : 0.45;
    };
    // (what stands over a point: a block's plaza, where a slab's cover is wanted; else the street's land)
    const blocksBuilt = [...blockOf.values()].filter((b) => zOf.has(b.id));
    const over = (x, y) => { const b = blocksBuilt.find((q) => x >= q.rect[0] && x <= q.rect[2] && y >= q.rect[1] && y <= q.rect[3]); return b ? { z: zOf.get(b.id)(x, y), under: 'slab' } : { z: S(x, y), under: 'ground' }; };
    const stationEdges = edges.filter((e) => !podOf.has(e.a) || !podOf.has(e.b));
    for (const e of edges) {
      if (!podOf.has(e.a) || !podOf.has(e.b)) continue;
      const A = podOf.get(e.a), B = podOf.get(e.b), id = `${e.a}-${e.b}`;
      const look = { floor: tileOf(A.I, 'stage:floor'), wall: tileOf(A.I, 'stage:wall'), ceiling: tileOf(A.I, 'stage:soffit'), light: { floor: lumOf(A.I, 'stage:floor'), wall: lumOf(A.I, 'stage:wall'), ceiling: lumOf(A.I, 'stage:soffit') }, stripe: ROUTES[e.axis === 'y' ? 'ns' : 'ew'] };
      // (each end: its way out's floor, its jambs on its outer face, its head)
      const end = (q) => { const ax = q.side.endsWith('y') ? 0 : 1, P = (u) => { const p = [0, 0]; p[ax] = u; p[1 - ax] = q.plane; return p; }; return { z0: q.z0, lo: P(q.lo), hi: P(q.hi), top: q.top, plane: q.plane }; };
      const pa = end(A.I.ports.find((p) => p.id === id)), pb = end(B.I.ports.find((p) => p.id === id));
      tunnels.push({ ...passageOf({ id, path: pathOf(e, pa, pb), a: pa, b: pb, section: SECTION, over, look, prefix: 'geocity' }), a: e.a, b: e.b, kind: e.kind });
    }
    // the subway built with the ways out its links ask of it, and each link's passage from a concourse down to its
    // mezzanine: its platforms lead on into the PATH's lower level
    if (SUBP) {
      const links = {};
      for (const e of stationEdges) for (const [sid, side, u, width] of [[e.a, e.sideA, e.uA, e.doorA], [e.b, e.sideB, e.uB, e.doorB]]) if (!podOf.has(sid)) (links[sid] ??= []).push({ side, u, width, id: `${e.a}-${e.b}` });
      SUB = subwayUnder(d, { S, kerb: KERB, plan: SUBP, links });
      for (const e of stationEdges) {
        const id = `${e.a}-${e.b}`, P0 = podOf.get(podOf.has(e.a) ? e.a : e.b);
        const look = { floor: tileOf(P0.I, 'stage:floor'), wall: tileOf(P0.I, 'stage:wall'), ceiling: tileOf(P0.I, 'stage:soffit'), light: { floor: lumOf(P0.I, 'stage:floor'), wall: lumOf(P0.I, 'stage:wall'), ceiling: lumOf(P0.I, 'stage:soffit') }, stripe: ROUTES[e.axis === 'y' ? 'ns' : 'ew'] };
        const endOf = (nid) => { if (podOf.has(nid)) { const q = podOf.get(nid).I.ports.find((p) => p.id === id), ax = q.side.endsWith('y') ? 0 : 1, P = (u) => { const pp = [0, 0]; pp[ax] = u; pp[1 - ax] = q.plane; return pp; }; return { z0: q.z0, lo: P(q.lo), hi: P(q.hi), top: q.top, plane: q.plane }; } const q = SUB.ports.find((p) => p.id === id); return { z0: q.z0, lo: q.lo, hi: q.hi, top: q.top, plane: q.plane }; };
        const pa = endOf(e.a), pb = endOf(e.b);
        tunnels.push({ ...passageOf({ id, path: pathOf(e, pa, pb), a: pa, b: pb, section: SECTION, over, look, prefix: 'geocity' }), a: e.a, b: e.b, kind: e.kind, station: true });
      }
    }
    // (its laws over its passages; a line's stations reached from each other by their own running tunnels)
    if (UN.at === undefined && podia.length) netLaws.push(...networkLaws(nodes, [...tunnels, ...(SUBP && UN.at === undefined ? SUBP.rails : [])], { section: SECTION, prefix: 'under', noun: 'concourse' }));
    // dressed (geocity/dress.js): shopfronts along the concourses, a sign over each way out in its route's colour, a food
    // court in the hub
    if (podia.length) dressed = dressUnder({ podia, tunnels: tunnels.filter((t) => !t.station), seed });
  }
  // the ground under each cut round it: its pads (the lobby's floor is the plaza's there, its stair's well open under it,
  // a higher terrace's pad and the retaining face up to it would stand in the lobby) and the land's own drape under the
  // block (it would run through the concourse); under each passage's run inside its blocks, the land's drape where it
  // would run through the passage
  const groundCut = (rect, keep) => {
    for (let i = faces.length - 1; i >= 0; i--) {
      const f = faces[i];
      if (!((f.normal?.[2] ?? 0) > 0.5) || keep(f)) continue;
      const cut = groundLess(f, rect);
      if (cut.length !== 1 || cut[0] !== f) faces.splice(i, 1, ...cut);
    }
  };
  for (const P of podia) {
    const ceilZ = P.I.door.z0 + P.I.plan.h;
    groundCut(P.I.footprint, (f) => Math.min(...f.corners.map((c) => c[2])) >= ceilZ);
    for (let i = faces.length - 1; i >= 0; i--) {
      if (faces[i].group !== 'geocity:retain') continue;
      const cut = wallLess(faces[i], P.I.footprint);
      if (cut.length !== 1 || cut[0] !== faces[i]) faces.splice(i, 1, ...cut);
    }
  }
  // (a shop sunk under its pad: its pad, the land under it and a terrace's face cut round its inside, the face that
  // holds its pad over its walk cut at its door)
  for (const K of sunk) {
    for (const R of [K.I, K.sill]) groundCut(R, (f) => f.group === 'geocity:stoop' || f.group === 'geocity:floor' || Math.min(...f.corners.map((c) => c[2])) >= K.top);
    for (let i = faces.length - 1; i >= 0; i--) {
      if (faces[i].group !== 'geocity:retain') continue;
      const cut = wallLess(faces[i], K.I).flatMap((f) => wallLess(f, K.door));
      if (cut.length !== 1 || cut[0] !== faces[i]) faces.splice(i, 1, ...cut);
    }
  }
  for (const t of tunnels) for (const R of t.footprint) groundCut(R, (f) => Math.min(...f.corners.map((cc) => cc[2])) >= t.top + 0.2);
  // (played: each pad's box, open round what is walked into under its level: a sunk shop and its door, a podium's inside,
  // a passage's run)
  if (PLAY) {
    const open = [...sunk.flatMap((K) => [K.I, K.door]), ...podia.map((P) => P.I.footprint), ...tunnels.flatMap((t) => t.footprint)];
    for (const H of padHolds) for (const r of open.reduce((rs, o) => rs.flatMap((q) => rectLess(q, o)), [H.q])) colliders.push({ min: P3([r[0], r[1], H.bot]), max: P3([r[2], r[3], H.top]), of: H.of });
  }
  // the subway under its street (geocity/subway.js): its stations, tunnels and entrances, the walk open over each
  // entrance's stairwell
  if (SUBP && !SUB) SUB = subwayUnder(d, { S, kerb: KERB, plan: SUBP });
  const streetcars = [];
  if (SUB) {
    for (const R of [...SUB.wells, ...SUB.openings]) groundCut(R, () => false);
    // (nothing of the street's stands in a stairwell or a run's cut: its trees, its lamps, poles and signs kept out of
    // each, by a margin; nor under an el, its stations, its flights and its viaducts over the street)
    const inR = (Rs, m) => (x, y) => Rs.some((R) => x > R[0] - m && x < R[2] + m && y > R[1] - m && y < R[3] + m);
    const inWell = inR([...SUB.wells, ...SUB.openings], 0.6), underEl = inR(SUB.overhead, 1), crownEl = inR(SUB.overhead, 3);
    // (a wire's span checked along its length: a streetcar's contact wire under an el stops short of it)
    const along = (t, f) => { const L = t.scale?.[0] ?? 0, c = Math.cos(t.rotZ ?? 0), sn = Math.sin(t.rotZ ?? 0); for (let u = -L; u <= L + 1e-6; u += 2) if (f(t.pos[0] + c * u, t.pos[1] + sn * u)) return true; return false; };
    for (const [k, list] of stamps) stamps.set(k, list.filter((t) => !inWell(t.pos[0], t.pos[1]) && !(k === 'wire' && SUB.overhead.length ? along(t, underEl) : underEl(t.pos[0], t.pos[1]))));
    for (const [k, list] of trees) trees.set(k, list.filter((t) => !inWell(t.x, t.y) && !crownEl(t.x, t.y)));
    // the streetcars across it: on each streetcar line crossing its street along its run, the metro's own streetcar at
    // the stop each way past the crossing (geocity/streetcar.js)
    const run = SUB.span, o = SUB.line;
    for (const l of d.lines) {
      if (l.axis === o.axis || !l.tracks.length || l.at < run[0] - 40 || l.at > run[1] + 40) continue;
      for (const t of l.tracks) {
        const s0 = o.at + t.dir * (o.half + 4), car = streetcarFaces({ axis: l.axis, at: l.at + t.at, s0: s0 + t.dir * (STREETCAR.length + 1), dir: t.dir, z: S });
        for (const f of car) if (f.hex) put(f.corners, f.group, f.hex, f.normal); else faces.push(f);
        const xs = car.flatMap((f) => f.corners.map((c) => c[0])), ys = car.flatMap((f) => f.corners.map((c) => c[1])), zs = car.flatMap((f) => f.corners.map((c) => c[2]));
        colliders.push({ min: P3([Math.min(...xs), Math.min(...ys), Math.min(...zs)]), max: P3([Math.max(...xs), Math.max(...ys), Math.min(...zs) + STREETCAR.height]), of: `streetcar:${l.id}:${t.dir}` });
        streetcars.push({ line: l.id, dir: t.dir, at: P3([xs.reduce((a, v) => a + v, 0) / xs.length, ys.reduce((a, v) => a + v, 0) / ys.length, Math.min(...zs)]) });
      }
    }
  }
  if (lots.length) {
    const U = CITY_METERS_PER_UNIT, u = (v) => Math.round((v / U) * 1000) / 1000;
    const boxes = lots.map((l) => {
      const { skin, shape } = lotSkin(l);
      return { x: u(l.x0), y: u(l.y0), w: u(l.x1 - l.x0), d: u(l.y1 - l.y0), z0: u(l.z0), z1: u(l.z0 + l.h), kind: 'building', metro: true, floors: l.floors, floorH: u(l.floorH),
        skin, shape: ORGANIC_SHAPES.includes(shape) ? 'box' : shape, front: l.front, roadFaces: [l.front], ...(l.tower ? { tower: true } : {}), lot: l.id };
    });
    const sc = assembleBoxCityScene({ boxes, faces: [], cameras: [], viewBox: { width: 1280, height: 720 }, title: '', light: LIGHT });
    const fs = night ? nightFaces(sc.faces, boxes, new Map(lots.map((l) => [l.id, l])), G.night, seed) : sc.faces;
    for (const f of fs) {
      if (f.group === 'city:night-window' || f.group === 'city:night-shop') counts.panes++;
      // (a facade's own faces come untagged: they are the detail's; the podium walked into cut at its door)
      const F1 = { ...f, group: f.group ?? 'geocity:facade', corners: f.corners.map((c) => c.map((v) => r5(v * U))) };
      faces.push(...podia.reduce((ps, P) => ps.flatMap((x) => cutFace(x, P.I.door)), [F1]));
    }
    if (sc.textures && Object.keys(sc.textures).length) textures = sc.textures;
    counts.buildings += lots.length;
    // (each lot held by its own box: a tower's shape stands inside its lot's)
    const podOfLot = new Map(podia.map((P) => [P.lot, P]));
    for (const l of lots) {
      const inside = podOfLot.get(l);
      if (!inside) { colliders.push({ min: P3([l.x0, l.y0, l.z0]), max: P3([l.x1, l.y1, l.z0 + l.h]), of: l.id }); continue; }
      // (the podium walked into: its mass round its inside, its inside's own walls, the mass over its lobby to its roof)
      const fp = inside.I.footprint, top = Math.max(...inside.I.rooms.map((r) => r.box.max[2])) + 0.3;
      for (const r of rectLess([l.x0, l.y0, l.x1, l.y1], fp)) colliders.push({ min: P3([r[0], r[1], l.z0]), max: P3([r[2], r[3], l.z0 + l.h]), of: l.id });
      if (l.z0 + l.h > top) colliders.push({ min: P3([Math.max(l.x0, fp[0]), Math.max(l.y0, fp[1]), top]), max: P3([Math.min(l.x1, fp[2]), Math.min(l.y1, fp[3]), l.z0 + l.h]), of: `${l.id}:over` });
      colliders.push(...inside.I.colliders);
    }
  }
  // its places of worship near the camera, the city library's (worship above): drawn in the pipeline's units, brought back
  // to metres and lifted onto their ground
  if (sacred.length) {
    const U = CITY_METERS_PER_UNIT, sc = assembleBoxCityScene({ boxes: sacred.map((q) => q.box), faces: [], cameras: [], viewBox: { width: 1280, height: 720 }, title: '', light: LIGHT });
    const owner = (f) => { const c = f.corners[0]; return sacred.find((q) => c[0] >= q.box.x - 0.5 && c[0] <= q.box.x + q.box.w + 0.5 && c[1] >= q.box.y - 0.5 && c[1] <= q.box.y + q.box.d + 0.5) ?? sacred[0]; };
    for (const f of sc.faces) { const z = owner(f).z, cs = f.corners.map((c) => [r5(c[0] * U), r5(c[1] * U), r5(c[2] * U + z)]); faces.push({ ...f, group: f.group ?? 'geocity:sacred', corners: cs, ...(Array.isArray(f.normal) ? {} : { normal: P3(newell(cs)) }) }); }
    if (sc.textures && Object.keys(sc.textures).length) textures = { ...(textures || {}), ...sc.textures };
    counts.buildings += sacred.length;
  }
  // the insides' own faces and the passages', baked in their own lamps (the page's live sun takes none of their light)
  const inFaces = new Set([...podia.flatMap((P) => P.I.faces), ...tunnels.flatMap((t) => t.faces), ...(dressed?.faces ?? []), ...(SUB?.faces ?? [])]);
  if (SUB) { faces.push(...SUB.faces); colliders.push(...SUB.colliders); }
  for (const P of podia) { faces.push(...P.I.faces); counts.buildings++; }
  for (const t of tunnels) { faces.push(...t.faces); colliders.push(...t.colliders); }
  // (its canopies stand outside, over the street doors: in the sun, not among the faces under the city)
  if (dressed) { faces.push(...dressed.faces, ...dressed.street); colliders.push(...dressed.colliders); }
  const inside = podia[0] ?? null;

  // ── the cameras: the skyline from its water (or from past its land's edge), over the metro, the core, up its spine ──
  const [sx, sy] = d.seat, zs = S(sx, sy), toward = d.metro.fall.toward, out = { s: [0, -1], n: [0, 1], w: [-1, 0], e: [1, 0] }[toward];
  const top = Math.max(60, ...d.regions.flatMap((r) => r.blocks.flatMap((b) => (b.towers ?? []).map((t) => t.storeys * office))));
  const W = d.frame.W, D = d.frame.D, far = Math.max(W, D);
  const spine = NS.find((l) => l.rank === 'spine'), up = toward === 's' ? 1 : -1, ex = spine.at + spine.half - sec.walk / 2;
  let eye = [ex, sy + up * (sec.half + 30), 0];
  eye[2] = S(eye[0], eye[1]) + KERB + 1.7;
  let cameras = [
    { name: 'skyline', worldFraming: { cameraPosition: P3([sx + out[0] * far * 0.42 + out[1] * 120, sy + out[1] * far * 0.42 + out[0] * 120, zs + 40]), lookAt: P3([sx, sy, zs + top * 0.35]), horizontalFov: 55 } },
    { name: 'over', worldFraming: { cameraPosition: P3([W * 1.05, -D * 0.25, far * 0.55]), lookAt: P3([W / 2, D / 2, 0]), horizontalFov: 55 } },
    { name: 'core', worldFraming: { cameraPosition: P3([sx + 520, sy + out[1] * 380 + 260, zs + 260]), lookAt: P3([sx, sy, zs + 40]), horizontalFov: 55 } },
    { name: 'street', worldFraming: { cameraPosition: P3(eye), lookAt: P3([ex, eye[1] + up * 120, eye[2] + 8]), horizontalFov: 75 } },
  ];
  // an evocation is seen first where it is: from over it and from its own street (where its walk starts), then as the
  // metro is
  let fb = firstBlock?.rect ?? [sx + 20, sy + 20, sx + 60, sy + 60];
  if (E && E.evoke !== 'skyline') {
    const blocks = d.regions.flatMap((r) => r.blocks), byId = new Map(blocks.map((b) => [b.id, b]));
    // (a geotown's neighbourhood has no blocks of the metro's: the neighbourhood itself is what is shown, as one block)
    const atR = d.regions.find((x) => x.id === E.at), shown = E.blocks.length ? E.blocks.map((id) => byId.get(id)) : [{ rect: atR?.rect ?? [sx - 60, sy - 60, sx + 60, sy + 60], storeys: { median: 3 } }];
    const hull = [Math.min(...shown.map((b) => b.rect[0])), Math.min(...shown.map((b) => b.rect[1])), Math.max(...shown.map((b) => b.rect[2])), Math.max(...shown.map((b) => b.rect[3]))];
    const mid = [(hull[0] + hull[2]) / 2, (hull[1] + hull[3]) / 2], span = Math.max(hull[2] - hull[0], hull[3] - hull[1], 240), zm = S(mid[0], mid[1]);
    const tall = Math.max(30, ...shown.flatMap((b) => [b.storeys.median * office, ...(b.towers ?? []).map((t) => t.storeys * office)]));
    // its street: along the evoked block nearest its middle (a corridor's: along its arterial, from the seat's end)
    let st, look;
    if (E.evoke === 'corridor') {
      const l = d.lines.find((x) => x.id === E.along), ns = l.axis === 'ns', a = ns ? sy : sx, lo = ns ? hull[1] : hull[0], hi = ns ? hull[3] : hull[2], dir = Math.abs(a - lo) <= Math.abs(a - hi) ? 1 : -1, from = Math.max(lo, Math.min(hi, a));
      const off = l.at + l.half - sec.walk / 2;
      st = ns ? [off, from + dir * 30] : [from + dir * 30, off];
      look = ns ? [off, st[1] + dir * 160] : [st[0] + dir * 160, off];
    } else {
      const b = shown.slice().sort((p, q) => Math.hypot((p.rect[0] + p.rect[2]) / 2 - mid[0], (p.rect[1] + p.rect[3]) / 2 - mid[1]) - Math.hypot((q.rect[0] + q.rect[2]) / 2 - mid[0], (q.rect[1] + q.rect[3]) / 2 - mid[1]))[0];
      st = [b.rect[0] - WALK / 2, b.rect[1] - WALK / 2];
      look = [b.rect[2], b.rect[1] - WALK / 2];
      fb = b.rect;
    }
    eye = [st[0], st[1], S(st[0], st[1]) + KERB + 1.7];
    cameras = [
      // (over it: higher than its tallest, so a neighbour's tower never stands between)
      { name: 'evoked', worldFraming: { cameraPosition: P3([mid[0] + span * 0.75, mid[1] - span * 0.95, zm + Math.max(span * 0.55 + tall * 0.6, top * 1.1)]), lookAt: P3([mid[0], mid[1], zm + tall * 0.25]), horizontalFov: 55 } },
      { name: 'street', worldFraming: { cameraPosition: P3(eye), lookAt: P3([look[0], look[1], eye[2] + 10]), horizontalFov: 75 } },
      // the arterial crossing nearest its street, from over one of its arms a little up: its signals, crosswalks and stops
      ...(() => { const c = d.crossings.slice().sort((p, q) => Math.hypot(p.at[0] - st[0], p.at[1] - st[1]) - Math.hypot(q.at[0] - st[0], q.at[1] - st[1]))[0]; const cp = [c.at[0] + 3, c.at[1] - 45]; return c ? [{ name: 'crossing', worldFraming: { cameraPosition: P3([cp[0], cp[1], overDeck(cp, S(cp[0], cp[1]) + 9)]), lookAt: P3([c.at[0], c.at[1], c.z + 2]), horizontalFov: 70 } }] : []; })(),
      ...cameras.filter((c) => c.name === 'skyline' || c.name === 'over'),
    ];
  } else if (E) cameras = cameras.filter((c) => c.name === 'skyline' || c.name === 'over');
  // (the podium walked into: from its plaza into its lobby, and along its concourse from its stair's foot)
  if (inside) {
    // (the concourse from beside the stair's foot, clear of its flight, across to its far side: the way through's last leg)
    const Dr = inside.I.door, o = [Dr.at[0] + Dr.N[0] * 7, Dr.at[1] + Dr.N[1] * 7], [off, far] = inside.I.through.slice(-2);
    cameras.push({ name: 'lobby', worldFraming: { cameraPosition: P3([o[0], o[1], Dr.z0 + 1.7]), lookAt: P3([Dr.at[0] - Dr.N[0] * 8, Dr.at[1] - Dr.N[1] * 8, Dr.z0 + 1.4]), horizontalFov: 70 } },
      { name: 'concourse', worldFraming: { cameraPosition: P3([off[0], off[1], off[2] + 1.7]), lookAt: P3([far[0], far[1], far[2] + 1.3]), horizontalFov: 75 } });
    // (and down the first passage from its first landing)
    const t = tunnels[0];
    if (t) { const a = t.line[1], b = t.line[t.line.length - 2]; cameras.push({ name: 'tunnel', worldFraming: { cameraPosition: P3([a[0], a[1], a[2] + 1.7]), lookAt: P3([b[0], b[1], b[2] + 1.5]), horizontalFov: 70 } }); }
    // (and the food court, from toward the hub's corner furthest from its stair, back over its tables)
    const C = dressed?.readout.court, hub = C ? podia.find((P) => P.block === C.podium) : null;
    if (hub) {
      const tables = dressed.colliders.filter((c) => c.of === `${hub.block}:court`), cb = hub.I.rooms.find((r) => r.id === 'concourse').box, F = hub.I.flight;
      const mid = [tables.reduce((a, c) => a + c.min[0] + c.max[0], 0) / (2 * tables.length), tables.reduce((a, c) => a + c.min[1] + c.max[1], 0) / (2 * tables.length)], fm = [(F[0] + F[2]) / 2, (F[1] + F[3]) / 2];
      const corner = [[cb.min[0], cb.min[1]], [cb.max[0], cb.min[1]], [cb.max[0], cb.max[1]], [cb.min[0], cb.max[1]]].sort((p, q) => Math.hypot(q[0] - fm[0], q[1] - fm[1]) - Math.hypot(p[0] - fm[0], p[1] - fm[1]))[0];
      const at = [mid[0] + (corner[0] - mid[0]) * 0.85, mid[1] + (corner[1] - mid[1]) * 0.85];
      cameras.push({ name: 'food-court', worldFraming: { cameraPosition: P3([at[0], at[1], cb.min[2] + 1.8]), lookAt: P3([mid[0], mid[1], cb.min[2] + 0.6]), horizontalFov: 75 } });
    }
  }
  // (the subway's: down a platform, into a tunnel, an entrance from the walk and down its stair)
  if (SUB) cameras.push(...SUB.cameras);
  // (from a PATH passage that meets a station, looking out through its doorway onto the platform)
  const tl = tunnels.find((t) => t.station);
  if (tl) {
    const toSt = !podia.some((P) => P.block === tl.b) ? tl.line : tl.line.slice().reverse(), a = toSt[Math.max(0, toSt.length - 4)], b = toSt[toSt.length - 1];
    cameras.push({ name: 'subway-path', worldFraming: { cameraPosition: P3([a[0], a[1], a[2] + 1.7]), lookAt: P3([b[0] + (b[0] - a[0]) * 2, b[1] + (b[1] - a[1]) * 2, b[2] + 1.0]), horizontalFov: 75 } });
  }
  // (the first streetcar from across its street, the subway's street behind it)
  if (streetcars[0]) {
    const c = streetcars[0], l = d.lines.find((x) => x.id === c.line), ax = l.axis === 'ns' ? 0 : 1, from = [...c.at];
    from[ax] = l.at - Math.sign(c.at[ax] - l.at || 1) * (l.half - 1);
    from[1 - ax] += (l.axis === 'ns' ? 1 : 1) * 18 * c.dir;
    cameras.push({ name: 'streetcar', worldFraming: { cameraPosition: P3([from[0], from[1], S(from[0], from[1]) + KERB + 1.7]), lookAt: P3([c.at[0], c.at[1], c.at[2] + 1.8]), horizontalFov: 65 } });
  }
  // ── the route round the block nearest the seat (the dummy's), or the evoked block's, on its walk ──
  const o = WALK / 2;
  const ring = [[fb[0] - o, fb[1] - o], [fb[2] + o, fb[1] - o], [fb[2] + o, fb[3] + o], [fb[0] - o, fb[3] + o]], route = [];
  for (let k = 0; k < 4; k++) { const p = ring[k], q = ring[(k + 1) % 4], nn = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2)); for (let i = 0; i < nn; i++) { const x = p[0] + ((q[0] - p[0]) * i) / nn, yy = p[1] + ((q[1] - p[1]) * i) / nn; route.push(P3([x, yy, S(x, yy) + KERB])); } }
  route.push(route[0]);

  // ── the laws the scene adds: the faces' budget ──
  const laws = [...d.laws, { law: 'faces', ok: faces.length <= GEOCITY_FACES, value: `${faces.length} faces (budget ${GEOCITY_FACES})${night ? `, ${counts.panes} lit panes` : ''}`, want: 'the metro as massing' }];
  // the walk clear of the hull: the dummy's route and the walk's spawn stand in no building's box
  const within = (p, c) => p[0] > c.min[0] && p[0] < c.max[0] && p[1] > c.min[1] && p[1] < c.max[1] && p[2] > c.min[2] && p[2] < c.max[2];
  const blocked = [...route, P3(eye)].filter((p) => colliders.some((c) => within([p[0], p[1], p[2] + 0.5], c))).length;
  // (the shops walked into: each door's way clear of every box a body's height up, a metre out and a metre in; each inside
  // under the slot's faces)
  if (ENTER) {
    const inBox = (p) => colliders.some((c) => within(p, c));
    const shut = entered.filter((e) => [e.out, e.door, e.in].some((p) => inBox([p[0], p[1], e.door[2] + 1]))).length, heavy = entered.filter((e) => e.S.faceCount > SLOT.faces).length;
    laws.push({ law: 'entered', ok: entered.length > 0 && shut === 0 && heavy === 0, value: `${entered.length} shops walked into on ${cityStores.size} templates; ${shut} with a box in the door's way; ${heavy} over ${SLOT.faces} faces; ${entered.filter((e) => e.sink > 0).length} sunk under their pads, the deepest ${Math.max(0, ...entered.map((e) => e.sink))} m; ${tight.n} bays too small for a store${tight.n ? ` (the last ${tight.last})` : ''}; ${steep.n} kept shut, their pads over ${r5(STOOP.most + STOOP.sunk)} m above their walks; the highest stoop ${Math.max(0, ...entered.map((e) => e.rise))} m`, want: 'every shop of a row of shops is walked into through its own door, stepped up to from its walk, its inside drawn near the camera only and under its faces' });
  }
  // the STREET TREES' rule: no trunk on a carriageway, an arterial's (its road, l.road, about its line) or a local
  // street's (its width less its walks, WALK, along its runs)
  {
    const onRoad = (x, y) => d.lines.some((l) => Math.abs((l.axis === 'ns' ? x : y) - l.at) < l.road / 2 && x >= l.rect[0] && x <= l.rect[2] && y >= l.rect[1] && y <= l.rect[3])
      || d.regions.some((r) => x >= r.rect[0] && x <= r.rect[2] && y >= r.rect[1] && y <= r.rect[3] && (r.streets ?? []).some((st) => { const ns = st.axis === 'ns', o = Math.abs((ns ? x : y) - st.at), u = ns ? y : x;
        return o < st.w / 2 - walkOf(r) && (st.runs ?? []).some(([a, b]) => u >= a && u <= b); }));
    let n = 0, on = 0; for (const list of trees.values()) for (const t of list) { n++; if (onRoad(t.x, t.y)) on++; }
    laws.push({ law: 'trees-clear', ok: on === 0, value: on ? `${on} of ${n} trees on a carriageway` : `${n} trees, none on a carriageway`, want: 'every street tree on its walk, its verge or in its pit; none where a car drives or parks' });
  }
  laws.push({ law: 'walk-clear', ok: blocked === 0, value: blocked ? `${blocked} of the walk's points inside a building's box` : `the walk clear of ${colliders.length} boxes`, want: 'the route round the seat\'s block and the spawn outside every box' });
  // the TOWNS' SEAMS (towns.js: a composed town on the metro's own streets' ground): along each town's outline, its own
  // street-level ground just inside (its roads, walks, verges, lanes and margin; never a house's pad, stepped over its
  // walk on purpose and closed by its own bank or wall) and the metro's green just outside stand at one height, as built
  // (within TOWN_SEAM: a kerb's)
  if (seamsOf.length) {
    const flat = (f) => { const c = f.corners; if (c.length < 3) return false; const u = [c[1][0] - c[0][0], c[1][1] - c[0][1], c[1][2] - c[0][2]], v = [c[2][0] - c[0][0], c[2][1] - c[0][1], c[2][2] - c[0][2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; return Math.abs(n[2]) > 0.9 * Math.hypot(...n); };
    // (the height of the flat faces in a list at (x, y): the face whose footprint holds it, on its plane)
    const zIn = (list, x, y) => {
      for (const f of list) {
        const c = f.corners; let inPoly = false;
        for (let i = 0, j = c.length - 1; i < c.length; j = i++) if ((c[i][1] > y) !== (c[j][1] > y) && x < ((c[j][0] - c[i][0]) * (y - c[i][1])) / (c[j][1] - c[i][1] || 1e-12) + c[i][0]) inPoly = !inPoly;
        if (!inPoly) continue;
        const [a, b, e] = c, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        return a[2] - (n[0] * (x - a[0]) + n[1] * (y - a[1])) / n[2];
      }
      return null;
    };
    const metro = faces.filter((f) => f.group === 'geocity:margin' && flat(f));
    let worst = 0, where = '', seen = 0;
    for (const T of seamsOf) {
      const [x0, y0, x1, y1] = T.rect, own = faces.slice(T.from, T.to).filter((f) => flat(f) && STREET_LEVEL.test(f.group ?? '')), e = TOWN_SEAM.probe;
      const near = (L, x, y) => L.filter((f) => f.corners.some((c) => Math.abs(c[0] - x) < 30 && Math.abs(c[1] - y) < 30));
      const sides = [[[x0, y0], [x1, y0], [0, -1]], [[x1, y0], [x1, y1], [1, 0]], [[x1, y1], [x0, y1], [0, 1]], [[x0, y1], [x0, y0], [-1, 0]]];
      for (const [p, q, o] of sides) for (let t = 0.05; t < 1; t += 0.1) {
        const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
        const zi = zIn(near(own, x, y), x - o[0] * e, y - o[1] * e), zo = zIn(near(metro, x, y), x + o[0] * e, y + o[1] * e);
        if (zi === null || zo === null) continue;
        seen++;
        if (Math.abs(zi - zo) > worst) { worst = Math.abs(zi - zo); where = ` (${T.id})`; }
      }
    }
    laws.push({ law: 'town-seams', ok: worst <= TOWN_SEAM.tol, value: `${seen} points round ${seamsOf.length} composed town${seamsOf.length === 1 ? '' : 's'}: their ground and the metro's apart by ${worst.toFixed(2)} m at most${where}`, want: `within ${TOWN_SEAM.tol} m (a kerb's)` });
  }
  counts.colliders = colliders.length;
  if (!Object.keys(counts.industry).length) delete counts.industry;
  laws.push(...netLaws);
  const bg = night ? air.fog.color : rgbToHex(air.dome.horizon);
  const kinds = d.regions.flatMap((r) => r.blocks).reduce((acc, b) => ({ ...acc, [b.kind]: (acc[b.kind] ?? 0) + 1 }), {});
  // ── the FRONTAGE dressed (frontage.js): each wall of each building within reach of a person's eye (a camera near the
  // ground) its ground floor by the street it faces (an office's lobby among shops; a residential building's shops on an
  // arterial or a collector in the core and the frame, else its entries; windows only on the water and the land's
  // edge), its windows over it, balconies on some, its cornice; each piece a repeat drawn near the camera ──
  const eyes = cameras.map((c) => c.worldFraming.cameraPosition).filter(([x, y, z]) => z - S(x, y) < FRONT_EYE), frontStamps = new Map();
  const nearEye = (q) => eyes.some(([x, y]) => Math.hypot(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - y, 0, y - q[3])) < NEAR + 60);
  const groundOf = (use, side, b) => {
    // (a wall on an alley, or against its neighbour's: its windows, never a shop or a door)
    if (!side || side.kind === 'water' || side.kind === 'beyond' || side.kind === 'alley' || side.kind === 'party') return 'windows';
    if (use !== 'residential') return 'lobby';
    return (side.kind === 'arterial' || side.rank === 'collector') && b.ring !== 'outskirts' ? 'shops' : 'entries';
  };
  // (its OFFICE tower, `office`: of the office fronts near the eye whose street wall has the room for a lobby, the one nearest
  // the walk's start, its lobby a level's door into the office's own building, gameworld/levels.js officeDoor)
  const lobbies = [], offices = [];
  const leases = d.spec.shopWalk && E?.evoke !== 'skyline' ? collectShops(d.spec.shopWalk, seed, entered, ENTER?.cards) : null;
  for (const F of fronts) {
    if (!nearEye(F.q)) continue;
    const R = streamOf(seed, 'frontage', `${F.b.id}:${F.q.map((v) => Math.round(v)).join(',')}`), one = (xs) => [xs[Math.floor(R() * xs.length)]];
    const palette = { frame: one(FRONT_PAINT.frame), shop: FRONT_PAINT.shop, sign: FRONT_PAINT.sign, awning: FRONT_PAINT.awning, door: FRONT_PAINT.door, rail: one(FRONT_PAINT.rail) };
    const W4 = wallsOf(F.q);
    for (const f of ['s', 'e', 'n', 'w']) {
      if (F.skip.includes(f) || (F.only && !F.only.includes(f))) continue;
      // (a house its door on its street, windows round it)
      // (a row of shops walked into: its ground its shops, each open)
      const side = F.b.sides?.[f], ground = F.open ? 'shops' : F.house ? (f === F.house ? 'entries' : 'windows') : groundOf(F.use, side, F.b);
      if (d.spec.office && F.use === 'office' && ground === 'lobby' && W4[f].L >= FRONTAGE.lobby.w + 2) { const n = FACINGS[f], t = [-n[1], n[0]], o = F.ground ? FRONT_PROUD : 0; lobbies.push({ b: F.b, at: [W4[f].a[0] + n[0] * o + t[0] * W4[f].L / 2, W4[f].a[1] + n[1] * o + t[1] * W4[f].L / 2, F.z0], N: n }); }
      for (const p of frontsOf({ facing: f, a: W4[f].a, L: W4[f].L, z0: F.z0, ...(F.ground ? { out: FRONT_PROUD } : {}) }, { storeys: F.storeys, floorH: F.floorH, use: F.use, ground, palette, ...(leases ? { observeBay: (i, width, pieces) => leases.observe(F.b, f, W4[f], i, width, pieces, F.ground && F.b.kind === 'podium' ? F : null) } : {}), ...(formB ? { panes: true } : {}), ...(F.b.ring !== 'outskirts' ? { blades: true } : {}), lived: true, frames: FRONT_PAINT.frame, ...(F.ground ? { windows: false } : {}), ...(F.house ? { balconies: false } : {}), ...(F.open ? { open: F.open, signs: F.signs, ...(F.sinks ? { sinks: F.sinks } : {}) } : {}) }, R)) {
        // (what a shop puts out on its walk, frontage.js `lived`: the street's kit on the ground it stands on, never the road)
        if (p.key.startsWith('life:')) { const [x, y] = p.pos; if (!roadAt(x, y)) { const b = F.b, q = b?.rect, inB = !!q && x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3]; stamp(p.key.slice(5), [x, y, inB ? zOf.get(b.id)?.(x, y) ?? p.pos[2] : q ? S(x, y) + KERB : p.pos[2]], 0); counts.life = (counts.life ?? 0) + 1; } continue; }
        (frontStamps.get(p.key) ?? frontStamps.set(p.key, []).get(p.key)).push({ pos: leases ? p.pos : P3(p.pos), ...(p.scale ? { scale: p.scale } : {}), ...(p.tint ? { tint: p.tint } : {}) });
        // (a SHOPFRONT for the level that asks, `ctx.shopfronts`: each shop bay's frame, where it faces and the store a
        // tenant would be, a place a job may send a hero to the kerb before; never walked into, and nothing drawn by it)
        if (ENTER && Array.isArray(ctx.shopfronts) && p.key.startsWith('shop-frame')) { const id = `front-${F.b.id}:${f}:${Math.round(p.pos[0])},${Math.round(p.pos[1])}`; ctx.shopfronts.push({ id, block: F.b.id, at: P3(p.pos), N: [...FACINGS[f], 0], card: tenantOf(F.b.kind === 'edge' ? 'avenue' : 'main-street', streamOf(seed, 'tenant', id), { cards: ENTER.cards }) }); }
      }
      counts.fronts = (counts.fronts ?? 0) + 1;
    }
  }
  if (lobbies.length) {
    const from = eyes[0] ?? d.seat, L = lobbies.reduce((m, q) => (Math.hypot(q.at[0] - from[0], q.at[1] - from[1]) < Math.hypot(m.at[0] - from[0], m.at[1] - from[1]) - 1e-9 ? q : m));
    offices.push({ id: `office-${L.b.id}`, block: L.b.id, at: P3(L.at), N: P3([L.N[0], L.N[1], 0]), floor: r5(L.at[2]), ...(typeof d.spec.office?.name === 'string' ? { name: d.spec.office.name } : {}) });
  }
  // ── the TRAFFIC (flow.js): every arterial's travel lanes driven by the fleets' vehicles, a signal at each crossing; the
  // page steps a lane and draws its vehicles only near the camera (scene/channels/flow.js); its kerbs kept clear ──
  const F = E?.evoke === 'skyline' || m.flow === false ? null : flowOf(d, { seed, near: NEAR, kerb: d.spec.junctions === 'road' ? 0 : KERB });
  if (F) { laws.push(...flowLaws(F)); counts.flow = { lanes: F.lanes.length, vehicles: F.cars.length, signals: F.signals.length }; }
  // ── THE ROOFTOPS AND MASTS (rooftop.js): each low or mid-rise flat roof its air handlers, a cell site, dishes, a mast, a
  // satellite dish by its dice; the cell towers on the ground; the aviation lights over the tallest and on each tower ──
  const roofStamps = new Map(), beaconAt = [];
  if (E?.evoke !== 'skyline') {
    for (const it of rooftopPlan(shells, seed)) (roofStamps.get(it.key) ?? roofStamps.set(it.key, []).get(it.key)).push({ pos: P3(it.at) });
    // (and the roofs of the buildings at a facade's detail: a tower's penthouse and cooling towers, a flat roof's bulkhead
    // and kit, rooftop.js lotRoofPlan)
    // (a massing's roofs too: a tower's penthouse and cooling towers, a flat roof's bulkhead and cooling tower; its low kit
    // rooftopPlan's above)
    const massRoofs = shells.filter((sh) => sh.flat && (sh.group === 'geocity:tower' || ROOFTOP.groups.includes(sh.group))).map((sh) => ({ id: sh.id, x0: sh.min[0], y0: sh.min[1], x1: sh.max[0], y1: sh.max[1], z0: sh.min[2], h: sh.max[2] - sh.min[2], tower: sh.group === 'geocity:tower', shape: 'box' }));
    for (const it of lotRoofPlan(massRoofs, seed, { kit: false })) (roofStamps.get(it.key) ?? roofStamps.set(it.key, []).get(it.key)).push({ pos: P3(it.at), ...(it.scale ? { scale: it.scale } : {}) });
    for (const it of lotRoofPlan(lots.map((l) => ({ ...l, shape: l.shape ?? lotSkin(l).shape })), seed)) (roofStamps.get(it.key) ?? roofStamps.set(it.key, []).get(it.key)).push({ pos: P3(it.at), ...(it.scale ? { scale: it.scale } : {}) });
    for (const [x, y, z] of towersAt) { (roofStamps.get('celltower') ?? roofStamps.set('celltower', []).get('celltower')).push({ pos: P3([x, y, z]) }); beaconAt.push([r5(x), r5(y), r5(z + 30.6)]); }
    counts.rooftop = Object.fromEntries([...roofStamps].map(([k, v]) => [k.split(':')[0], v.length]).reduce((m, [k, n]) => m.set(k, (m.get(k) ?? 0) + n), new Map()));
  }
  {
    const tall = [];
    for (const r of d.regions) for (const b of r.blocks ?? []) for (const t of b.towers ?? []) {
      const [a0, b0, a1, b1] = t.rect, cx = (a0 + a1) / 2, cy = (b0 + b1) / 2, z0 = zOf.get(b.id)?.(cx, cy) ?? S(cx, cy) + KERB;
      tall.push({ rect: t.rect, z0, z1: z0 + t.storeys * office });
    }
    beaconAt.push(...beaconsOf(tall));
    if (beaconAt.length) counts.beacons = beaconAt.length;
  }
  // AT NIGHT each lamp's POOL of light on the ground under its head (a decal in its light's colour, soft to its edge) and
  // its head's glow; the street's lamps, a pole's, an alley's wall lamps (NIGHT_CITY)
  if (night && E?.evoke !== 'skyline') {
    const NC = NIGHT_CITY, hex = d.metro.lamps ?? NC.lamps, rgb = hexToRgb(hex), ARM = { lamp: [1.68, 7.9], hydro: [1.4, 7.6], walllamp: [0.55, 3.7] };
    const STEP = { e: [1, 0], w: [-1, 0], n: [0, 1], s: [0, -1] };
    for (const [k, list] of stamps) {
      const [name, f] = k.split(':'), arm = ARM[name];
      if (!arm || !f) continue;
      const [dx, dy] = STEP[f], R = name === 'walllamp' ? NC.pool.alley : NC.pool.r;
      for (const t of list) {
        const x = t.pos[0] + dx * arm[0] * (name === 'walllamp' ? 1 : 1), y = t.pos[1] + dy * arm[0], zh = t.pos[2] + arm[1], zg = Math.max(S(x, y), t.pos[2] - (name === 'walllamp' ? 0 : KERB)) + 0.06;
        faces.push({ corners: [[x - R, y - R, zg], [x + R, y - R, zg], [x + R, y + R, zg], [x - R, y + R, zg]].map(P3), normal: [0, 0, 1], group: 'geocity:pool', fill: hex, decal: 'shadow', shadowAlpha: NC.pool.alpha, shadowColor: rgb, shadowProfile: 'pool' });
        faces.push({ corners: [[x - 0.2, y - 0.2, zh], [x + 0.2, y - 0.2, zh], [x + 0.2, y + 0.2, zh], [x - 0.2, y + 0.2, zh]].map(P3), normal: [0, 0, -1], group: 'geocity:lamp-glow', fill: hex, glow: NC.glow });
        counts.pools = (counts.pools ?? 0) + 1;
      }
    }
  }
  // (nothing stood in a street's mouth: what an arterial's kerb stood across it moved out, its trees with it; what lies
  // flat on the road and what hangs over it stays)
  {
    const boxes = [];
    for (const [id, ms] of MOUTHS) { const l = d.lines.find((x) => x.id === id), R2 = l.road / 2; for (const m of ms) { const [o0, o1] = m.side > 0 ? [R2 - 0.3, l.half + 0.3] : [-l.half - 0.3, -R2 + 0.3]; boxes.push(across(l, o0, o1, m.lo - 0.8, m.hi + 0.8)); } }
    // (an alley's mouth on a neighbourhood's own street: its walk and its kerb lane in front of it kept clear, no car parked
    // across it)
    for (const r of d.regions) for (const al of r.alleys ?? []) al.ends.forEach((k, e) => {
      if (k !== 'street') return;
      const reach = walkOf(r) + 2 * DOWNTOWN.park + 0.8, a0 = al.at - al.w / 2 - 0.6, a1 = al.at + al.w / 2 + 0.6, edge = e ? al.hi : al.lo, [u0, u1] = e ? [edge, edge + reach] : [edge - reach, edge];
      boxes.push(al.axis === 'ew' ? [u0, a0, u1, a1] : [a0, u0, a1, u1]);
    });
    counts.mouths = boxes.length;
    // (and a diamond's ramps and slip roads, highways.js: nothing stood on them, nothing under a ramp's low end)
    for (const r of (d.ramps ?? []).filter((x) => x.slip)) { const h = (d.highways ?? []).find((x) => x.id === r.highway), lo = Math.min(r.u0, r.u1, ...r.slip) - 0.8, hi = Math.max(r.u0, r.u1, ...r.slip) + 0.8, a = r.at - r.w / 2 - 0.6, b = r.at + r.w / 2 + 0.6; if (h) boxes.push(h.axis === 'x' ? [lo, a, hi, b] : [a, lo, b, hi]); }
    const inMouth = (x, y) => boxes.some((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3]), FLAT = new Set(['bar', 'dash', 'line', 'yellow', 'rail', 'wire', 'manhole', 'stain']);
    if (boxes.length) {
      for (const [k, list] of stamps) if (!FLAT.has(k.split(':')[0])) stamps.set(k, list.filter((t) => !inMouth(t.pos[0], t.pos[1])));
      for (const [k, list] of trees) trees.set(k, list.filter((t) => !inMouth(t.x, t.y)));
      const kept = vehicles.filter((v) => !inMouth(v.pos[0], v.pos[1]));
      if (kept.length < vehicles.length) { counts.vehicles -= vehicles.length - kept.length; vehicles.length = 0; vehicles.push(...kept); }
    }
  }
  // (the kit's repeats, each drawn near the camera only; the skyline draws none. Its heavy templates, a vehicle's model,
  // a site's machine, a crane, a shop's inside, ride COMPACT: scene-three.js `compact`, three eighths of the bytes)
  // (the URBAN PIZZA VIEWER, a live page whose world asks for the view cone, scene/channels/city-cone.js: the kit drawn by
  // the cone's rule rather than the ring; an export, and a page without the cone, as before)
  const coned = !!ctx.live && m.cone !== undefined && m.cone !== null, kit = coned ? { cone: 'kit' } : {};
  // (what the street stood on a walk a forecourt now covers, a bench, a bin, a bike ring: on the forecourt)
  if (fores.length) for (const [k, list] of stamps) {
    if (['dash', 'line', 'yellow', 'rail', 'bar', 'wire'].includes(k.split(':')[0])) continue;
    for (const st of list) for (const Fc of fores) {
      const dx = st.pos[0] - Fc.a[0], dy = st.pos[1] - Fc.a[1], u = dx * Fc.t[0] + dy * Fc.t[1], v = dx * Fc.n[0] + dy * Fc.n[1];
      if (u >= 0 && u <= Fc.L && v >= 0 && v <= FORE.depth && st.pos[2] < Fc.zTop(u)) st.pos = P3([st.pos[0], st.pos[1], Fc.zTop(u)]);
    }
  }
  // SETTLED ON WHAT IS DRAWN (settle.js): the street's paint and its furniture, and its trees, were stood on the land; the
  // road and the walk under them are drapes, flat across each cell: each re-seated on the surface drawn under it
  {
    const ground = { carriage: drawnGround(faces, SETTLE.carriage), walked: drawnGround(faces, SETTLE.walked) };
    settleVehicles(vehicles, ground.carriage);
    const st = settleStamps(stamps, ground), tr = settleTrees(trees, ground.walked);
    counts.settled = { pieces: st.seated, trees: tr.seated, left: st.left + tr.left };
    if (signRoads) for (const sign of signRoads.keys()) {
      const drawn = ground.walked.at(...sign.pos, 0.02);
      if (!drawn || !['geocity:walk', 'geocity:paving', 'geocity:promenade', 'geocity:platform'].includes(drawn.group)) signRoads.delete(sign);
    }
  }
  // PLAYED, NOTHING STANDS ON A ROAD: what the street stands (a signal, a lamp, a pole, a hydrant, a bin, a bench, a
  // sign) and every tree is kept only off the carriageway: one found over road surface with no other ground under it
  // (a walk, a paving, a park, a lot) is left out. A road is driven on here, and what stands in it is hit.
  if (PLAY) {
    const ROADS = ['geocity:road', 'geocity:streetcar-row', 'geocity:bike'], flat = faces.filter((f) => f.normal && f.normal[2] > 0.9 && f.corners.length >= 3).map((f) => { const xs = f.corners.map((c) => c[0]), ys = f.corners.map((c) => c[1]); return { road: ROADS.includes(f.group), x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), z: f.corners[0][2], c: f.corners }; });
    const inside = (x, y, c) => { let k = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) if ((c[i][1] > y) !== (c[j][1] > y) && x < ((c[j][0] - c[i][0]) * (y - c[i][1])) / (c[j][1] - c[i][1]) + c[i][0]) k = !k; return k; };
    const onRoad = (x, y, z) => { let road = false; for (const f of flat) { if (x < f.x0 || x > f.x1 || y < f.y0 || y > f.y1 || Math.abs(f.z - z) > 3 || !inside(x, y, f.c)) continue; if (!f.road) return false; road = true; } return road; };
    const STOOD = ['signal', 'lamp', 'hydro', 'can', 'pole', 'hydrant', 'bin', 'bench', 'sign', 'ring', 'papers'];
    for (const [k, list] of stamps) if (STOOD.includes(k.split(':')[0])) stamps.set(k, list.filter((t) => !onRoad(t.pos[0], t.pos[1], t.pos[2])));
    for (const [k, list] of trees) trees.set(k, list.filter((t) => !onRoad(t.x, t.y, t.z0)));
  }
  const shopWalk = leases?.finish((block, x, y) => {
    // zOf is the terrace builder's sampler. Only use it inside that pad; off its edge
    // the surrounding walk is draped, not another tile of the block.
    const q = block.rect, zAt = zOf.get(block.id);
    return q && zAt && x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3] ? r5(zAt(x, y)) : null;
  });
  const buildings = shopWalk && d.spec.shopWalk.families
    ? planStreetwalls(shopWalk.detail, seed, frontStamps, FRONT_PROUD, d.spec.shopWalk.familySeed) : null;
  // One warm destination in the district, not a lamp on every frontage. The
  // same contact grounding remains in the noon comparison.
  let threshold = null;
  if (shopWalk) {
    const ask = d.spec.shopWalk, [x, y] = ask.destination ?? ask.path.at(-1);
    const distance = (b) => Math.hypot(b.at[0] - x, b.at[1] - y);
    const picks = shopWalk.bays.filter(b => b.state === 'open' && b.tier === 'near' && (!ask.destination || distance(b) <= 12))
      .sort((a, b) => distance(a) - distance(b));
    for (const bay of picks) {
      const decals = geoThresholdLight(bay, faces, { warm: night });
      if (!(night ? decals.some(f => f.shadowColor?.[0] === 255) : decals.length)) continue;
      faces.push(...decals);
      threshold = { bay: bay.id, count: decals.length, warm: night };
      break;
    }
  }
  const closeKit = E?.evoke !== 'skyline' ? selectGeoPolish(stamps, d.spec.streetDetail) : null;
  const closeFront = E?.evoke !== 'skyline' ? selectGeoPolish(frontStamps, d.spec.streetDetail, true) : null;
  const named = E?.evoke !== 'skyline' && signRoads
    ? labelGeoSigns(stamps.get('sign') ?? [], signRoads, d.lines, d.spec.streetSigns, seed, NEAR, kit) : null;
  const PK = closeKit?.size ? polishedKitTemplates(LIGHT) : null;
  const repeats = E?.evoke === 'skyline' ? [] : [...stamps].flatMap(([key, list]) => {
    const [kind, facing] = key.split(':'), transforms = key === 'sign' && named?.named.length ? named.plain : list;
    const base = { group: `geocity:${kind}`, template: templateOf(key), transforms, near: NEAR, ...kit };
    return [...(key === 'sign' && named?.named.length && !transforms.length ? [] : splitGeoRepeat(base, closeKit, PK?.[kind]?.[facing])),
      ...(key === 'sign' ? named?.named ?? [] : [])];
  });
  if (E?.evoke !== 'skyline') {
    if (art) repeats.push(...art.repeats(NEAR, kit));
    repeats.push(...underDeck(d, NEAR, kit));
    if (d.spec.ramps === 'diamond') {
      const guides = highwayGuides(d, seed, NEAR, kit);
      repeats.push(...guides, ...highwayDetail(d, NEAR, kit), ...aboveDeck(d, guides, seed, NEAR, kit));
    }
    // (the shops' insides, each a template stamped at its doors, within its own ring)
    for (const [key, { template, transforms }] of [...cityStores].sort(([a], [b]) => a.localeCompare(b))) repeats.push({ group: `geocity:store-${key}`, template, transforms, near: ENTER.near, occlude: false, compact: true });
    // (its vehicles: each model's paint and trim and its roof's extras, cars.js; its machines the shelf's assembly)
    // (none of them an occluder in the ambient bake: a parked car, a machine, a window darkens nothing the bake needs)
    // (a played level's cars a hero gets into, gameworld/cars.js: `ctx.driven` their places, each a body of the level's
    // and so never drawn here; `ctx.parked`, a list the caller hands, is filled with every vehicle parked)
    if (Array.isArray(ctx.parked)) ctx.parked.push(...vehicles);
    // (`ctx.streets`, a list the caller hands, filled with every street a driver keeps to: each arterial across the
    // land and each neighbourhood's own streets, run by run, as [axis (0 along x, 1 along y), its middle, from, to]:
    // gameworld/levels.js cityRoads, the law's police car)
    if (Array.isArray(ctx.streets)) {
      for (const l of d.lines) ctx.streets.push(l.axis === 'ns' ? [1, r5(l.at), r5(ly0), r5(ly1)] : [0, r5(l.at), r5(lx0), r5(lx1)]);
      for (const r of d.regions) for (const st of r.streets ?? []) for (const [a, b] of st.runs ?? []) ctx.streets.push([st.axis === 'ns' ? 1 : 0, r5(st.at), r5(a), r5(b)]);
    }
    const drivenAt = ctx.driven ?? [], undriven = drivenAt.length ? vehicles.filter((c) => !drivenAt.some((q) => Math.abs(q[0] - c.pos[0]) < 0.02 && Math.abs(q[1] - c.pos[1]) < 0.02)) : vehicles;
    // (their models pooled with the traffic's: the templates those bodies are drawn from, scene/channels/cab-pool.js;
    // `ctx.pooled`, the models of bodies the district did not park itself: its fleet's cars a level stands at a kerb)
    // (`ctx.gated`: the models whose bodies move their parts, a driving job's garbage truck: their parts pooled too)
    const bodyModels = drivenAt.length ? [...new Set([...vehicles.filter((c) => !undriven.includes(c)).map((c) => c.model), ...(ctx.pooled ?? [])])].sort().map((model) => ({ model, ...(ctx.gated?.includes(model) ? { gate: true } : {}) })) : [];
    for (const r of carRepeats(undriven, { group: 'geocity:vehicle', ...(F || bodyModels.length ? { pool: [...(F ? F.kinds.filter((k) => k.model !== STREETCAR_MODEL) : []), ...bodyModels] } : {}) })) repeats.push({ ...r, near: NEAR, occlude: false, compact: true, ...kit });
    // (the streetcars the traffic runs on its tracks, flow.js: the metro's streetcar pooled, streetcar.js)
    if (F && F.kinds.some((k) => k.model === STREETCAR_MODEL)) for (const r of streetcarPool()) repeats.push({ ...r, near: NEAR, occlude: false, compact: true, ...kit });
    for (const [arch, transforms] of [...machines].sort(([a], [b]) => a.localeCompare(b))) repeats.push({ group: `geocity:machine-${arch}`, template: siteFaces(LIGHT, `m:${arch}`, () => assembleMachine(arch, { laws: false })), transforms, near: NEAR, occlude: false, compact: true, ...kit });
    // (its suburbs' houses, suburbs.js: each template a type, a width and a facing, seen at any distance, as a house is)
    const subLit = formB && subStamps.size ? formFront() : null;
    for (const [key, { template, transforms }] of [...subStamps].sort(([a], [b]) => a.localeCompare(b))) repeats.push({ group: `geocity:suburb-${key.replace(/:/g, '-')}`, template: subLit ? subLit(template) : template, transforms, occlude: false, ...kit });
    // (its industry's pieces, industry.js: the tall ones seen across their district, the rest near the camera)
    if (indStamps.size) {
      const IT = industryTemplates(LIGHT);
      for (const [key, transforms] of [...indStamps].sort(([a], [b]) => a.localeCompare(b))) {
        const [name, ax] = key.split(':');
        repeats.push({ group: `geocity:industry-${name}`, template: ax ? IT[name][ax] : IT[name], transforms, near: INDUSTRY_FAR.includes(name) ? CRANE_NEAR : NEAR, occlude: false, ...kit });
      }
    }
    // (its rooftops' kit near the camera, its cell towers seen across their district, rooftop.js)
    if (roofStamps.size) {
      const RT = rooftopTemplates(LIGHT);
      for (const [key, transforms] of [...roofStamps].sort(([a], [b]) => a.localeCompare(b))) {
        const [name, f] = key.split(':');
        repeats.push({ group: `geocity:roof-${name}`, template: f ? RT[name][f] : RT[name], transforms, near: name === 'celltower' ? CRANE_NEAR : NEAR, occlude: false, ...kit });
      }
    }
    // (its waterfront's kit and its boats, waterfront.js: near the camera)
    if (wfStamps.size) {
      const WT = waterfrontTemplates(LIGHT);
      for (const [key, transforms] of [...wfStamps].sort(([a], [b]) => a.localeCompare(b))) {
        const [name, ax] = key.split(':'), tpl = name.startsWith('boat-') ? WT.boat[name.slice(5)][ax] : ax ? WT[name][ax] : WT[name];
        repeats.push({ group: `geocity:waterfront-${name}`, template: tpl, transforms, near: NEAR, occlude: false, ...kit });
      }
    }
    // (in the form render a piece carries its paint under no light and the day's light beside it, form/sun-light.js: a
    // template is one a facing and never turned, so the sky and the sun by its facing ride its own corners; the sun's
    // shadow is the page's, the hour's map)
    const FT = frontageTemplates(LIGHT, { frames: FRONT_PAINT.frame, ...(formB ? { flat: true, panes: true } : {}) }), frontLit = formB ? formFront() : null;
    if (buildings) repeats.push(...streetwallRepeats(buildings, LIGHT, frontLit, kit));
    if (shopWalk) repeats.push(...shopWalkRepeats(shopWalk, LIGHT, frontLit, kit));
    for (const [key, transforms] of [...frontStamps].sort(([a], [b]) => a.localeCompare(b))) {
      const fg = `geocity:front-${key.split(':')[0]}`, bake = (tpl) => frontLit && !key.startsWith('interior-') ? frontLit(tpl.map(f => glazed(f, GLAZED, fg))) : tpl;
      const better = closeFront?.size && transforms.some(t => closeFront.has(t)) ? polishedFrontTemplate(key, LIGHT, !!formB) : null;
      repeats.push(...splitGeoRepeat({ group: fg, template: bake(FT[key]), transforms, near: NEAR, occlude: false, ...kit },
        closeFront, better ? bake(better) : null));
      counts.frontPieces = (counts.frontPieces ?? 0) + transforms.length;
    }
  }
  // the street trees grown (vegetation/pool.js): a few variants a species, each at the detail the cameras see it at,
  // their crowns raised over the walk, drawn near the camera only like the kit
  // (read by the seventh generation: the street trees the form grows, each its species at its height, form/flora-read.js)
  let plants = null;
  // (the form grows the trees and the conifers; a palm or a culm, a west coast's or a tropical register's, is pooled
  // as on a painted page, its kind the pool's: vegetation/pool.js)
  const formGrown = (sp) => SPECIES[sp].kind === 'tree' || SPECIES[sp].kind === 'conifer';
  const pooledTrees = form ? new Map([...trees].filter(([sp]) => !formGrown(sp))) : trees;
  // (none where the form grows none: a district whose trees are all pooled, a palm city's downtown)
  if (form && E?.evoke !== 'skyline') { const grown = metroPlants(new Map([...trees].filter(([sp]) => formGrown(sp))), townPlants, backClaims); plants = grown ? { ...grown, ...(CR ? { ...CR, apart: false } : {}) } : null; }
  if (E?.evoke !== 'skyline' && pooledTrees.size) {
    const eyes = cameras.map(({ worldFraming: wf }) => ({ pos: wf.cameraPosition, focalPx: 1280 / (2 * Math.tan((wf.horizontalFov * Math.PI) / 360)) }));
    for (const sp of [...pooledTrees.keys()].sort()) {
      const pool = plantPool({ species: sp, variants: 2, seed: `geocity::${sp}`, light: LIGHT, maxLevel: TREE.level, group: `geocity:tree-${sp}`, clear: TREE.raise });
      if (coned) {
        // (on the cone every tree twice, on one grid of tiles: its near level inside the reach, its far one past it to
        // the ring, the page choosing by the live eye rather than the scene's bookmarks)
        for (const [level, side] of [[TREE.level, 'in'], ['L0', 'out']]) {
          const placed = plantRepeats(pool, pooledTrees.get(sp), { level, sink: 0.05 });
          repeats.push(...placed.repeats.map((r) => ({ ...r, group: `geocity:tree-${r.group}`, near: NEAR, cone: side })));
        }
      } else {
        const placed = plantRepeats(pool, pooledTrees.get(sp), { eyes, level: TREE.level, budget: Math.round(TREE.budget / pooledTrees.size), sink: 0.05 });
        repeats.push(...placed.repeats.map((r) => ({ ...r, group: `geocity:tree-${r.group}`, near: NEAR })));
      }
      if (pool.textures) textures = { ...(textures || {}), ...pool.textures };
      counts.trees = (counts.trees ?? 0) + pooledTrees.get(sp).length;
    }
  }
  // (the massing baked for the form render: each corner its base and the day's light on it; a town composed in comes
  // baked by its own hand, and the glass, a lit window and a detail lot's skin are left as painted. The sun's shadow is
  // the page's where it takes live shadows (ctx.liveSun: the hour's map, drawn along the same sun, takes each corner's
  // sun share away to the pixel); on a page with none it is baked, tested against the city itself)
  let formTown = null;
  if (formB) {
    const { CL, light, ground } = formDay();
    // (its glass gives back the sky, form/town-gloss.js: a window and a glass tower's walls, its curtain wall, baked as
    // the walls are and drawn as a surface that mirrors, the specular channel's painted sheen given over to it)
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      if (f.spec !== GLASS_SPEC || (f.group !== 'geocity:glass' && f.group !== 'geocity:tower')) continue;
      const { spec: _s, ...rest } = f;
      faces[i] = glazed({ ...rest, group: f.group === 'geocity:tower' ? 'geocity:curtain' : f.group }, GLAZED);
    }
    const built = (f) => typeof f.group === 'string' && f.group.startsWith('geocity:') && f.cornerLight === undefined && !FORM_KEEP.has(f.group) && !FORM_GROUND.includes(f.group) && !inFaces.has(f);
    const idx = faces.map((f, i) => (built(f) ? i : -1)).filter((i) => i >= 0), mine = idx.map((i) => (faces[i].textureLit ? { ...faces[i], fill: unlift(faces[i].fill) } : faces[i]));
    // (what shades in a bake: the massing, not the ground it stands on: a level face wider than FORM_SPAN is a road, a
    // walk or a deck, which shades nothing above it; the test's grid a city's, FORM_CELL)
    const wide = (f) => { let lo = [Infinity, Infinity], hi = [-Infinity, -Infinity]; for (const c of f.corners) for (let k = 0; k < 2; k++) { lo[k] = Math.min(lo[k], c[k]); hi[k] = Math.max(hi[k], c[k]); } return Math.max(hi[0] - lo[0], hi[1] - lo[1]) > FORM_SPAN; };
    const shadow = ctx.liveSun ? null : makeSunShadow(mine.filter((f) => !(Array.isArray(f.normal) && f.normal[2] > 0.9 && wide(f))), light.dir, { cell: FORM_CELL });
    // (a road, a walk, a plaza: its base solved on a face turned up, so a low sun leaves it its own paint)
    const B = sunLitFaces(mine, light, { ...(shadow ? { shadow } : {}), lift: FORM_LIFT, level: true, ...(ground ? { ground } : {}) });
    idx.forEach((i, k) => { faces[i] = B.faces[k]; });
    const far = [light.dir[0] * 1e6, light.dir[1] * 1e6, light.dir[2] * 1e6].map(r5);
    const present = new Set([...faces.map((f) => f.group), ...repeats.map((r) => r.group)]), gloss = Object.fromEntries(Object.entries(GLAZED).filter(([g]) => present.has(g)));
    formTown = { lights: [{ at: far, key: light.sun, radius: 1e9, live: true }], ambient: light.ambient, fall: 2, sun: { ground: skyAt([0, 0, -1], light, ground).map(r5) }, keep: [...FORM_KEEP], panes: [], ...(B.unreached.length ? { unreached: B.unreached } : {}), ...(Object.keys(gloss).length ? { gloss } : {}) };
  }
  // the live light's SUN SHARE (ctx.liveSun: a page taking live shadows, scene/live-light.js): each face's key part of
  // its light by its normal (city/plan/scene.js keyShare), so a shadow takes the sun away and leaves the sky; a lit
  // window carries its own light
  if (ctx.liveSun) for (let i = 0; i < faces.length; i++) {
    const f = faces[i];
    if (f.cornerLight !== undefined) continue;   // (baked for the form render: its share is its corners')
    if (f.group === 'geocity:night-window' || f.group === 'city:night-window' || f.group === 'city:night-shop') continue;
    if (inFaces.has(f)) { faces[i] = { ...f, sunShare: 0 }; continue; }
    const N = Array.isArray(f.normal) ? f.normal : newell(f.corners), key = LIGHT.diffuse * Math.max(0, N[0] * LIGHT.toLight[0] + N[1] * LIGHT.toLight[1] + N[2] * LIGHT.toLight[2]), all = litFactor(N, LIGHT);
    faces[i] = { ...f, sunShare: all > 1e-9 ? Math.round(Math.min(1, key / all) * 1000) / 1000 : 0 };
  }
  // the site's machines: the shelf's tower cranes (seen across their district), its machines near the camera
  if (E?.evoke !== 'skyline') {
    for (const [key, transforms] of [...siteStamps].sort(([a], [b]) => a.localeCompare(b))) repeats.push({ group: 'geocity:tower-crane', template: craneAt(LIGHT, Number(key.split(':')[1])), transforms, near: CRANE_NEAR, compact: true, ...kit });
    for (const [key, transforms] of [...siteNears].sort(([a], [b]) => a.localeCompare(b))) {
      const [arch, pose] = SITE[key];
      repeats.push({ group: `geocity:site-${key}`, template: siteFaces(LIGHT, key, () => assembleMachine(arch, { pose, laws: false })), transforms, near: NEAR, compact: true, ...kit });
    }
  }
  repeats.push(...townRepeats.map((r) => ({ ...r, ...kit })));
  counts.kit = repeats.reduce((a, r) => a + r.transforms.length, 0);
  // (read by the seventh generation: the metro's soft ground the form's own, `isekai:ground`, where its land read draws it
  // and grows its grass, form/land-read.js, worlds/world-scene.js; its street trees counted as the form grows them)
  if (form) {
    for (const f of faces) if (FORM_GROUND.includes(f.group)) f.group = 'isekai:ground';
    counts.trees = [...trees.values()].reduce((a, l) => a + l.length, 0);
  }
  // ── THE PEOPLE (played): on the walks of the blocks a person is near, each walking round its block on its sidewalk,
  // one to each stretch of it, turn about one way and the other, at a person's pace; the legacy city's walkers carry them (worlds/world-kinds.js
  // attachCityWalkers, scene/channels/walkers.js: their clothed rigs, a looped path). A block whose shops stand on a
  // forecourt keeps its walk to those who shop there: its ring would pass through its rails. Seeded per block.
  const PEOPLE = { inset: 1.2, stride: 6, speed: SIX_WALK }, walkerLoops = [];
  if (PLAY) {
    // (its CROWD in sixes, crowd.js: each walked block an area, its walk's ring its path, asked its sixes by its walk and
    // its kind; the district's sixes stacked where they are asked, nearest its middle first; each six six different
    // people of one rolled set)
    const railed = new Set(fores.map((f) => f.block)), areas = [], rings = new Map();
    // (a city played wide, `round: 2`: every played block's walk walked, not its evoked neighbourhood's alone; its sixes
    // spread over it, crowd.js `wide`)
    const WIDE = !!E && E.round > 1, WIDE_WALK = 0.9, onWalk = WIDE ? drawnGround(faces, ['geocity:walk', 'geocity:paving', 'geocity:promenade', 'geocity:quay', 'geocity:platform']) : null;
    if (WIDE) for (const r of d.regions) if (massed.has(r.id) && !r.geotown) for (const b of r.blocks ?? []) if (!detail.has(b.id) && !b.urban && Array.isArray(b.rect) && !walked.some((w) => w.id === b.id)) walked.push({ id: b.id, rect: b.rect });
    const mids = walked.map((b) => [(b.rect[0] + b.rect[2]) / 2, (b.rect[1] + b.rect[3]) / 2]), mid = mids.length ? mids.reduce((a, m) => [a[0] + m[0] / mids.length, a[1] + m[1] / mids.length], [0, 0]) : [0, 0];
    const kindOf = new Map(d.regions.flatMap((r) => (r.blocks ?? []).map((b) => [b.id, b.kind])));
    for (const b of walked) {
      if (railed.has(b.id)) continue;
      const [x0, y0, x1, y1] = b.rect, k = PEOPLE.inset;
      if (x1 - x0 < 12 || y1 - y0 < 12) continue;
      const corners = [[x0 - k, y0 - k], [x1 + k, y0 - k], [x1 + k, y1 + k], [x0 - k, y1 + k], [x0 - k, y0 - k]], pts = [];
      for (let i = 0; i + 1 < corners.length; i++) { const [a, c] = [corners[i], corners[i + 1]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / PEOPLE.stride)); for (let j = 0; j < n; j++) pts.push([a[0] + ((c[0] - a[0]) * j) / n, a[1] + ((c[1] - a[1]) * j) / n]); }
      // (a block of a city played wide walked only where its ring keeps to a walk, WIDE_WALK of it: never round a block
      // whose side is an alley, a lawn or a lot)
      if (WIDE && !detail.has(b.id) && pts.filter(([x, y]) => onWalk.at(x, y, S(x, y) + KERB, 1)).length < WIDE_WALK * pts.length) continue;
      rings.set(b.id, [...pts, pts[0]].map(([x, y]) => P3([x, y, S(x, y) + KERB])));
      areas.push({ id: b.id, length: 2 * (x1 - x0 + y1 - y0), kind: kindOf.get(b.id) ?? 'midrise', rank: Math.hypot((x0 + x1) / 2 - mid[0], (y0 + y1) / 2 - mid[1]), ...(WIDE ? { at: [(x0 + x1) / 2, (y0 + y1) / 2] } : {}) });
    }
    const crowd = crowdOf({ crowd: d.metro.crowd, at: d.spec.at });
    for (const six of sixesOf(areas, { crowd, rand: (id) => streamOf(seed, 'people', id), ...(WIDE ? { wide: true } : {}) })) {
      const ring = rings.get(six.area);
      for (const m of six.members) walkerLoops.push({ block: six.area, path: m.reverse ? ring.slice().reverse() : ring, speed: r5(PEOPLE.speed * m.speed), start: m.start, person: m.person });
    }
    if (walkerLoops.length) counts.people = walkerLoops.length;
    counts.crowd = { word: crowd, sixes: walkerLoops.length / SIX, sets: CROWDS[crowd].sets };
  }
  // ── ITS PLAN (played): the metro as a map's ground, in its own metres (gameworld/city-map.js lays it on mana-ui's
  // map): its frame, its land as street, its water, its arterials' roadways, every block by what it is (a park, a
  // lot, a square, else built: how tall it stands in a miniature by its kind), and each shop walked into as a place ──
  let plan = null;
  if (PLAY) {
    const TALL = { tower: 1, podium: 0.7, slab: 0.55, estate: 0.55, midrise: 0.45, village: 0.3 }, KIND = { park: 'park', parking: 'lot', square: 'walk', vacant: 'lot', construction: 'lot' };
    const shapes = [{ kind: 'road', r: [lx0, ly0, lx1, ly1].map(r5) }];
    for (const w of d.water) { const q = { s: [0, 0, d.frame.W, ly0], n: [0, ly1, d.frame.W, d.frame.D], w: [0, ly0, lx0, ly1], e: [lx1, ly0, d.frame.W, ly1] }[w.side]; if (q && q[2] > q[0] && q[3] > q[1]) shapes.push({ kind: 'water', r: q.map(r5) }); }
    for (const r of d.regions) for (const b of r.blocks ?? []) { if (!Array.isArray(b.rect)) continue; const k = KIND[b.kind] ?? 'block', tall = k === 'block' ? TALL[b.kind] ?? 0.16 : 0; shapes.push({ kind: k, r: b.rect.map(r5), ...(tall ? { tall } : {}) }); }
    plan = { box: [0, 0, r5(d.frame.W), r5(d.frame.D)], shapes, places: entered.map((e) => ({ at: [r5(e.door[0]), r5(e.door[1])], kind: 'shop', card: e.S.card })) };
  }
  return {
    faces, ...(formTown ? { form: { town: formTown }, ...(ctx.liveSun ? { shadows: { fit: shadowFit(d), hourBias: SHADOW_FIT.bias, whole: true } } : {}) } : {}), ...(repeats.length ? { repeats } : {}), ...(F ? { flow: { ...F, ...(coned ? { lod: FLOW_LOD } : {}), ...(night ? { night: true } : {}) } } : {}), ...(plan ? { plan } : {}), ...(walkerLoops.length ? { walkerLoops, cityCues: { pedHeight: 1.75 } } : {}), ...(beaconAt.length ? { beacons: { at: beaconAt, color: BEACON.color, period: BEACON.period, duty: BEACON.duty } } : {}), ...(counts.industry?.lines ? { footless: ['geocity:wire'] } : {}), ...(plants ? { plants } : {}), ...(textures ? { textures } : {}), ...(colliders.length ? { colliders } : {}), cameras, viewBox: { width: 1280, height: 720 }, title: ctx.title || `${cube.title} · geocity`,
    // (the city's haze is laid per its world unit, city/plan/scene.js; this world's unit is the metre)
    bg, haze: { color: air.fog.color, density: r5((air.fog.density * CITY_HAZE) / CITY_METERS_PER_UNIT) },
    sky: { zenith: air.dome.zenith, horizon: air.dome.horizon, day: night ? 0 : 1, stars: 0, seed: 1, ...(night ? {} : { sun: { dir: P3(sun), size: 1.4, glow: 1.3 } }), ...(spec.air ? hourSky(spec.air) : {}) },
    ...(podia.length || SUB || entered.length || museums.length || offices.length || cityhalls.length || walkins.length ? { ...(podia.length ? { lights: podia.flatMap((P) => P.I.lights) } : {}), anchors: [
      ...museums.map((M) => ({ ...M, kind: 'museum', use: 'museum', enter: 'door' })),
      ...offices.map((O) => ({ ...O, kind: 'office', use: 'office', enter: 'door' })),
      ...cityhalls.map((H) => ({ ...H, kind: 'cityhall', use: 'office', enter: 'door' })),
      ...walkins.map((M) => ({ ...M, kind: 'walkin', enter: 'door' })),
      ...entered.map((e) => ({ id: `shop-${e.id}`, kind: 'shop', use: 'shop', enter: 'walk', block: e.block, at: P3(e.door), N: P3([e.N[0], e.N[1], 0]), floor: r5(e.door[2]), store: { card: e.S.card, rise: e.rise, ...(e.sink ? { sink: e.sink } : {}), door: P3(e.door), ...(e.till ? { till: e.till, keeper: e.keeper } : {}), inside: e.inside } })),
      ...(SUB?.anchors ?? []),
      ...(dressed?.readout.court ? [{ id: `food-court-${dressed.readout.court.podium}`, kind: 'food-court', podium: `podium-${dressed.readout.court.podium}`, tables: dressed.readout.court.tables }] : []),
      ...podia.map((P) => ({ id: `podium-${P.block}`, kind: 'building', use: 'podium', enter: 'walk', at: P.I.door.at, N: P.I.door.N, floor: P.I.door.z0, rise: P.I.rise, storeys: 2, rooms: P.I.rooms, through: P.I.through, down: P.I.down, ports: P.I.ports.map((q) => ({ id: q.id, side: q.side, at: P3(q.side.endsWith('y') ? [q.u, q.plane, q.z0] : [q.plane, q.u, q.z0]), reach: q.reach })) })),
      ...tunnels.map((t) => { const end = (id) => (podia.some((P) => P.block === id) ? `podium-${id}` : `station-${id}`); return { id: `tunnel-${t.id}`, kind: 'tunnel', from: end(t.a), to: end(t.b), length: t.length, line: t.line }; }),
    ] } : {}),
    walk: m.walk === false ? false : { speed: 6, spawn: P3(eye), minEye: 1.7, gravity: 22, radius: 0.4 },
    // (a physical city: its nearest buildings to the walk's start, each as a shell for rupa/shell-blocks.js, with its
    // finish's material word; absent otherwise)
    ...(m.destruction === 'physical' ? { physicalRing: shells.map((b) => ({ ...b, d: Math.hypot(Math.max(b.min[0] - eye[0], 0, eye[0] - b.max[0]), Math.max(b.min[1] - eye[1], 0, eye[1] - b.max[1])) }))
      .filter((b) => b.d <= RING && b.max[2] - b.min[2] > 1 && (FINISHED[b.group] || RING_WORD[b.group])).sort((a, b) => a.d - b.d || (a.id < b.id ? -1 : 1)).slice(0, RING_MAX)
      .map(({ d: _d, ...b }) => ({ ...b, min: P3(b.min), max: P3(b.max), eave: r5(b.eave), word: FINISHED[b.group] ? FINISHED[b.group][0] : RING_WORD[b.group] })) } : {}),
    route,
    geocube: geocubeReadout(cube, 'geocity', null, m),
    geocity: {
      metro: d.metro.id, grammar: G.label, frame: d.frame, land: d.land.range, seat: d.seat, evoke: d.spec.evoke, play: d.spec.play, ...(night ? { night: { ambient: NIGHT_CITY.ambient, moon: NIGHT_CITY.moon, lamps: d.metro.lamps ?? NIGHT_CITY.lamps } } : {}),
      ...(E ? { evoked: { ...(E.at ? { at: E.at } : {}), ...(E.along ? { along: E.along } : {}), detail: E.blocks.length, massing: E.regions.length } } : {}),
      ...(shopWalk ? { shopWalk: { ...(threshold ? { threshold } : {}), bays: shopWalk.bays, ...(buildings ? { buildings } : {}) } } : {}),
      ...(closeKit || closeFront || named ? { streetDetail: { fixtureStamps: closeKit?.size ?? 0, frontageStamps: closeFront?.size ?? 0, signs: named?.signs ?? [] } } : {}),
      counts: { neighbourhoods: d.regions.length, blocks: Object.values(kinds).reduce((a, n) => a + n, 0), segments: kinds, ...counts, faces: faces.length },
      neighbourhoods: d.regions.map((r) => ({ id: r.id, ring: r.ring, builds: r.builds, ...(r.industrial ? { industrial: true } : {}), storeys: r.storeys.median, blocks: r.blocks.length, park: r.park || !!r.parkRect, ...(r.node ? { node: r.node } : {}), ...(r.beyond.length ? { beyond: r.beyond } : {}) })),
      graph: { nodes: d.graph.nodes.length, edges: d.graph.edges.length, beyond: d.graph.beyond },
      ...(Object.keys(towns).length ? { geotowns: towns } : {}),
      // (its shops walked into: how many, on how many templates, their cards, the faces their templates hold)
      ...(ENTER ? { stores: { near: ENTER.near, shops: entered.length, sunk: entered.filter((e) => e.sink > 0).length, ...(fores.length ? { forecourts: fores.length } : {}), shut: steep.n, small: tight.n, templates: cityStores.size, cards: entered.reduce((a, e) => ({ ...a, [e.S.card]: (a[e.S.card] ?? 0) + 1 }), {}), faces: [...cityStores.values()].reduce((a, v) => a + v.S.faceCount, 0) } } : {}),
      ...(UN ? { under: inside ? {
        podium: inside.block, plan: inside.I.plan, rise: inside.I.rise,
        podia: podia.map((P) => ({ id: P.block, plan: P.I.plan, ports: P.I.ports.length, findings: P.I.findings })),
        section: SECTION.id,
        tunnels: tunnels.map((t) => ({ id: t.id, kind: t.kind, length: r5(t.length), level: t.level, cover: t.cover, slab: t.slab, grade: t.grade, turns: t.turns, ends: t.ends, ...(t.findings.length ? { findings: t.findings } : {}) })),
        faces: [...podia.flatMap((P) => P.I.faces), ...tunnels.flatMap((t) => t.faces)].length, colliders: podia.reduce((a, P) => a + P.I.colliders.length, 0) + tunnels.reduce((a, t) => a + t.colliders.length, 0), lights: podia.reduce((a, P) => a + P.I.lights.length, 0),
        findings: podia.flatMap((P) => P.I.findings), ...(dressed ? { dress: dressed.readout } : {}),
      } : { podium: null, why: underWhy } } : {}),
      ...(SUB ? { subway: { ...SUB.readout, ...(streetcars.length ? { streetcars } : {}) } } : {}),
      ledger: d.ledger, laws: laws.map((l) => ({ law: l.law, ok: l.ok, value: l.value })),
      ...(d.waterfront ? { waterfront: d.waterfront.map((W) => ({ side: W.side, main: W.main, ...(W.boulevard ? { boulevard: true } : {}), segments: W.segments.map((g) => g.kind), reclaimed: Math.round(W.segments.reduce((a, g) => a + (g.a1 - g.a0) * g.depth, 0)) })) } : {}),
      ...(d.highways ? { highways: d.highways.map((h) => ({ id: h.id, role: h.role, along: h.along, length: Math.round(h.hi - h.lo), lanes: h.lanes, ...(h.joins ? { joins: h.joins } : {}), ...(h.over ? { over: h.over } : {}) })) } : {}),
      ...(F ? { flow: { lanes: F.lanes.length, vehicles: F.cars.length, signals: F.signals.length, cycle: F.signals[0].cycle, clearance: F.T.CLEARANCE, near: F.near } } : {}),
      // (its streets' profiles where it asks them: the arterials', and how many of each neighbourhood's streets)
      ...(d.profile ? { profile: { arterials: d.profile.arterials, neighbourhoods: Object.fromEntries(Object.entries(d.profile.neighbourhoods).map(([id, st]) => [id, st.length])), ...(d.spec.slope ? { slope: d.spec.slope } : {}) } } : {}),
    },
  };
}

// a geocity with a subway played as a level (geocity/subway.js): its walker, its line's tunnels or warps, its goal on
// the street; any other geocube passes through
registerLevelKind('geocube', (m, ref) => withGeocitySubwayLevel(m, ref, { designGeocity }));

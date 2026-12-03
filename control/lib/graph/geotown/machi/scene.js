/**
 * THE MACHI, BUILT — a geotown that names `plan: 'machi'` (geotown/scene.js hands it here): its map (design.js) stood on
 * the cube's land at its hour. Only what the map needs is drawn, each surface once:
 *
 *   lanes     each piece's lane in cells along it on the streets' ground, a stone gutter sunk along each side; the road
 *             on through the fields (a road piece's, a lane's beyond the layout to its port), the roji between the lots
 *   lots      each lot a level pad at its front: its open ground (a townhouse's court and garden, a house's garden, its
 *             gravel strip and its car's stall) laid on it, a stone face down from its edges to the land round it
 *   buildings each lot's building (build.js) in its lot's frame on its pad: a townhouse to the lane, a free-standing house
 *             in its walls
 *   shrines   each its precinct's gravel and its approach, its torii where its lane meets it, its stone lanterns, its hall
 *             facing its torii, its grove
 *   fields    each paddy level within its bunds, terraced on the land; a bamboo grove at the fields' far corners
 *   wires     concrete poles along every lane, their wires sagging on from pole to pole across the pieces (none where
 *             `wires: false`)
 *   green     the gardens' trees, the shrine's grove and its approach's cherries, the bamboo: grown variants stamped as
 *             repeats, each held to its room among the buildings
 *
 *   assembleMachiScene(m, ctx) → the payload: faces, repeats, colliders, anchors, cameras, sky, the walk and its route
 *     (through every lane piece and into each shrine), and `geotown`: the plan, its pieces and their joins, its ports,
 *     the ledger, the laws, the counts (ctx.field: the natural ground in the town's frame; ctx.streets: the streets'
 *     ground, a geocity's, so its lanes meet the metro's at its ports)
 *
 * Metres, the design's frame (x east, y north, z up). Pure; seeded dice only.
 */
import { designMachi, BACKLOTS } from './design.js';
import { machiyaOf, ieOf, hallOf, toriiOf, toroAt, poleAt, tenpoOf, parkingOf, apatoOf, mansionOf, konbiniOf, mirrorAt, qilouOf, toutiancuoOf, bieshuOf, templeOf, hanokOf, villaOf, dandokOf, sanggaOf, sachalOf, siheyuanOf, zijianOf, nongfangOf, siOf, oldRowOf, tubeOf, ruanyokOf, nhavuonOf, vacantOf, stallAt, watOf, chuaOf, straitsOf, shoplotOf, teresOf, bahaynabatoOf, pinoyOf, bungalowOf, masjidOf, iglesiaOf, kampungOf, rukoOf, rumahOf, tajugOf, haveliOf, dukaanOf, kothiOf, mandirOf, riadOf, hanoutOf, immeubleOf, darOf, jamaaOf, baytOf, imaraOf, mamlukOf } from './build.js';
import { area, less, lessAll } from './rects.js';
import { readGeocube, geocubeReadout } from '../../era/geocube.js';
import { readPaint, cubeLookSpec, lookLight, hourSky } from '../../city/plan/look.js';
import { shadeHex, scaleHex, hexToRgb, rgbToHex } from '../../polygonizer/vexar.js';
import { makeSunShadow } from '../../era/sun.js';
import { cubeLight } from '../../era/cube-light.js';
import { readHour } from '../../era/geocube-hours.js';
import { sunLitFaces, skyAt } from '../../form/sun-light.js';
import { TOWN_GLOSS, glazed } from '../../form/town-gloss.js';
import { unlift } from '../../matte-paint/detail.js';
import { dressTownFace } from '../../era/town-dress.js';
import { plantPool, plantRepeats } from '../../vegetation/pool.js';
import { SPECIES } from '../../vegetation/species.js';
import { streamOf } from '../../city/plan/dice.js';
import { beastFaces } from '../../figures/beast-asset.js';
import { BEASTS } from '../../historic/beasts.js';
import { townFleet, pickCar, parkCar, carRepeats, carModel, CAR_PAINT_HEX } from '../cars.js';

const r5 = (v) => Math.round(v * 1e5) / 1e5 + 0;
const P3 = (p) => p.map(r5);
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const newell = (c) => { const n = [0, 0, 0]; for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); } return unit(n); };
const mix = (a, b, t) => rgbToHex(hexToRgb(a).map((v, i) => v + (hexToRgb(b)[i] - v) * t));
// a machi's faces at most: a law, advice (a building's own budget times its buildings, and its ground's)
export const MACHI_BUILDING_FACES = 700, MACHI_GROUND_FACES = 9000;
const TREE_FACES = 300000, TREE_EYE = 0.05, TREE_RAISE = 0.35, TREE_LEAST = 3.5, TREE_GAP = 0.5;
// the lane's cells (m) and how far down a lot's stone face runs from its pad
const CELL = 4, SKIRT = 1.6;
// the LIGHT: a face turned down (a soffit, an arcade's ceiling, the shade under a villa) keeps this of its light, the
// sky shut off it; a corner the sun cannot reach keeps only the light's ambient share; a shadow's test starts this far
// off its face, clear of the dress laid over it
const UNDER = 0.72, SHADE_LIFT = 0.12;
// the form render's (gen-7): what it keeps as drawn (what glows), the glass it glazes, its shadow's lift
const FORM_KEEP = new Set(['geotown:sign', 'geotown:lit', 'geotown:lantern']), GLAZED = Object.freeze({ 'geotown:glass': TOWN_GLOSS.window, 'geotown:blueglass': TOWN_GLOSS.window }), FORM_LIFT = 0.3;
// what never throws a shadow (the ground, the wires, the cloth) and what is never shaded by one (the wires, what glows)
const GROUNDS = new Set(['geotown:lane', 'geotown:street', 'geotown:gutter', 'geotown:road', 'geotown:roji', 'geotown:curb', 'geotown:line', 'geotown:court', 'geotown:garden', 'geotown:gap', 'geotown:stall', 'geotown:precinct', 'geotown:sando', 'geotown:plaza', 'geotown:arcade', 'geotown:apron', 'geotown:forecourt', 'geotown:scrub', 'geotown:service', 'geotown:carpark', 'geotown:paddy', 'geotown:bund', 'geotown:grove', 'geotown:skirt']);
const UNSHADED = new Set(['geotown:wire', 'geotown:lit', 'geotown:lantern', 'geotown:sign']);
// an arcade's floor over its lot's pad (m)
const ARCADE_RISE = 0.14;
// a paint as the page's linear tint (as geotown/cars.js tints a parked car)
const lin = (h) => [1, 3, 5].map((k) => { const c = parseInt(h.slice(k, k + 2), 16) / 255; return Math.round((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 1e4) / 1e4; });
const TOWN_HAZE = 0.45;
const no = (msg) => { throw new Error(`geotown (machi): ${msg}`); };

/** The dressed tiles a machi lays (each a generated tile, its colours its own), by face group. */
function finishesOf(Rg) {
  const t = (params, metres, as, seed) => ({ spec: { gen: 'dressed', grit: 0.25, spall: 0.2, pit: 0.12, ...params, seed }, metres, [as]: true });
  return {
    'geotown:roof': t({ cut: 'tile', stone: [92, 96, 103], mortar: [58, 60, 64], rows: 11, cols: 10 }, 2.2, 'roof', 171),
    'geotown:timber': t({ cut: 'boards', stone: [74, 54, 41], mortar: [38, 28, 22], cols: 10 }, 2, 'wall', 173),
    'geotown:plaster': t({ cut: 'stucco', stone: [226, 220, 206], mortar: [176, 168, 152], render: [234, 228, 214], grit: 0.05, spall: 0, pit: 0.02 }, 3, 'wall', 175),
    'geotown:lane': t({ cut: 'gravel', face: 'floor', stone: [158, 144, 122], mortar: [128, 114, 94], vary: 22 }, 1.6, 'floor', 177),
    'geotown:gutter': t({ cut: 'setts', face: 'floor', stone: [104, 102, 98], mortar: [70, 68, 64], rows: 6, cols: 4, vary: 20 }, 1, 'floor', 179),
    'geotown:roji': t({ face: 'floor', stone: [160, 154, 142], mortar: [104, 98, 88], rows: 3, cols: 2, tool: 'none' }, 1.6, 'floor', 181),
    'geotown:sando': t({ face: 'floor', stone: [170, 166, 156], mortar: [110, 104, 96], rows: 3, cols: 2, tool: 'none' }, 1.8, 'floor', 183),
    'geotown:road': t({ cut: 'asphalt', face: 'floor', stone: [72, 72, 74], mortar: [60, 60, 62], vary: 8 }, 4, 'floor', 185),
    // (the contemporary town's: its streets' and car parks' asphalt, a yard's concrete, its buildings' tile cladding)
    'geotown:street': t({ cut: 'asphalt', face: 'floor', stone: [78, 79, 82], mortar: [62, 62, 64], vary: 8, grit: 0.1, spall: 0, pit: 0.04 }, 4, 'floor', 195),
    'geotown:carpark': t({ cut: 'asphalt', face: 'floor', stone: [84, 85, 88], mortar: [66, 66, 68], vary: 8, grit: 0.1, spall: 0, pit: 0.04 }, 4, 'floor', 197),
    'geotown:service': t({ cut: 'pavement', face: 'floor', stone: [168, 166, 160], mortar: [120, 118, 112], cols: 2, vary: 8, grit: 0.1, spall: 0, pit: 0.04 }, 3, 'floor', 199),
    ...Object.fromEntries([[216, 209, 195], [154, 157, 159], [185, 165, 140]].map((rgb, i) => [`geotown:clad-${'abc'[i]}`, t({ cut: 'brick', stone: rgb, mortar: rgb.map((v) => Math.round(v * 0.82)), rows: 16, cols: 6, vary: 6, grit: 0.05, spall: 0, pit: 0.02 }, 0.8, 'wall', 201 + i)])),
    ...Object.fromEntries(['court', 'gap', 'stall', 'precinct'].map((g, i) => [`geotown:${g}`, t({ cut: 'gravel', face: 'floor', stone: [176, 170, 158], mortar: [130, 124, 112], vary: 16 }, 1, 'floor', 187 + i)])),
    // (Taiwan's: an old shophouse's brick, an arcade's tiles, a temple's plaza)
    'geotown:brick': t({ cut: 'brick', stone: [164, 85, 62], mortar: [196, 186, 170], rows: 16, cols: 5, vary: 14, grit: 0.15, spall: 0.1, pit: 0.06 }, 1.2, 'wall', 205),
    'geotown:arcade': t({ cut: 'setts', face: 'floor', stone: [186, 178, 166], mortar: [140, 134, 124], rows: 8, cols: 8, vary: 10, grit: 0.1, spall: 0, pit: 0.04 }, 1.2, 'floor', 207),
    'geotown:plaza': t({ face: 'floor', stone: [176, 172, 164], mortar: [128, 124, 116], rows: 4, cols: 3, tool: 'none' }, 2.4, 'floor', 209),
    // (China's: a self-built house's apron, its hutong walls' grey brick, its white ceramic tile)
    'geotown:apron': t({ cut: 'pavement', face: 'floor', stone: [170, 168, 162], mortar: [120, 118, 112], cols: 2, vary: 8, grit: 0.1, spall: 0, pit: 0.04 }, 2, 'floor', 215),
    'geotown:greybrick': t({ cut: 'brick', stone: [118, 122, 126], mortar: [150, 150, 148], rows: 16, cols: 5, vary: 10, grit: 0.15, spall: 0.1, pit: 0.06 }, 1.2, 'wall', 217),
    // (the MATERIALS every region's builders speak, each tile light and neutral, so a face keeps its own paint and gains its
    // surface: weathered board-formed concrete, a weathered render, small square tiles, lap siding, corrugated sheet,
    // coursed stone and its rubble, boards, concrete block)
    'geotown:concrete': t({ cut: 'concrete', stone: [214, 212, 206], mortar: [168, 166, 160], cols: 2, rows: 1, vary: 10, grit: 0.3, spall: 0, pit: 0.1 }, 2.4, 'wall', 221),
    'geotown:paint': t({ cut: 'stucco', stone: [236, 234, 228], mortar: [196, 194, 188], render: [240, 238, 232], grit: 0.35, spall: 0.12, pit: 0.12 }, 3, 'wall', 223),
    'geotown:stucco': t({ cut: 'stucco', stone: [236, 234, 228], mortar: [196, 194, 188], render: [240, 238, 232], grit: 0.25, spall: 0.08, pit: 0.08 }, 3, 'wall', 225),
    'geotown:temple': t({ cut: 'stucco', stone: [236, 234, 228], mortar: [196, 194, 188], render: [240, 238, 232], grit: 0.2, spall: 0.05, pit: 0.06 }, 3, 'wall', 227),
    ...Object.fromEntries(['tiles', 'whitetile', 'pier'].map((g, i) => [`geotown:${g}`, t({ cut: 'setts', stone: [238, 238, 234], mortar: [196, 196, 192], rows: 16, cols: 12, vary: 5, grit: 0.08, spall: 0, pit: 0.02 }, 2.2, 'wall', 229 + 2 * i)])),
    'geotown:siding': t({ cut: 'clapboard', stone: [236, 234, 228], mortar: [190, 188, 182], rows: 14, vary: 8, grit: 0.1, spall: 0, pit: 0.02 }, 1.6, 'wall', 235),
    'geotown:sheet': t({ cut: 'corrugated', stone: [220, 222, 224], mortar: [170, 172, 174], cols: 12, vary: 10, grit: 0.35, spall: 0, pit: 0.1 }, 2.4, 'roof', 237),
    'geotown:corrugated': t({ cut: 'corrugated', stone: [220, 222, 224], mortar: [170, 172, 174], cols: 12, vary: 10, grit: 0.35, spall: 0, pit: 0.1 }, 2.4, 'wall', 239),
    'geotown:stone': t({ stone: [214, 210, 202], mortar: [168, 164, 156], rows: 4, cols: 2, tool: 'tooled', vary: 14, grit: 0.25, spall: 0.1, pit: 0.08 }, 2, 'wall', 241),
    'geotown:marble': t({ stone: [236, 234, 228], mortar: [200, 198, 192], rows: 3, cols: 2, tool: 'none', vary: 6, grit: 0.05, spall: 0, pit: 0.02 }, 2.4, 'wall', 243),
    'geotown:skirt': t({ stone: [196, 192, 184], mortar: [150, 146, 138], rows: 6, cols: 3, tool: 'pitched', joint: 0.025, vary: 26, grit: 0.4, spall: 0.2, pit: 0.12 }, 2, 'wall', 245),
    'geotown:gate': t({ cut: 'boards', stone: [220, 200, 170], mortar: [150, 130, 100], cols: 6, grit: 0.15, spall: 0, pit: 0.04 }, 1.6, 'wall', 247),
    'geotown:block': t({ cut: 'brick', stone: [222, 220, 214], mortar: [180, 178, 172], rows: 8, cols: 3, vary: 6, grit: 0.15, spall: 0, pit: 0.05 }, 1.6, 'wall', 249),
    'geotown:flatroof': t({ cut: 'concrete', face: 'floor', stone: [200, 198, 192], mortar: [160, 158, 152], cols: 2, rows: 1, vary: 10, grit: 0.3, spall: 0, pit: 0.1 }, 3, 'floor', 251),
    'geotown:greenroof': t({ cut: 'stucco', face: 'floor', stone: [232, 238, 232], mortar: [190, 196, 190], render: [236, 240, 236], grit: 0.3, spall: 0.1, pit: 0.1 }, 3, 'floor', 253),
    'geotown:garden': t({ cut: 'gravel', face: 'floor', stone: [206, 212, 196], mortar: [160, 170, 150], vary: 24 }, 1.2, 'floor', 255),
    // (a region's own surfaces over these)
    ...Object.fromEntries(Object.entries(Rg.surfaces ?? {}).map(([g, params], i) => [`geotown:${g}`, t({ face: 'floor', ...params }, 1.4, 'floor', 211 + i)])),
  };
}

export function assembleMachiScene(m, ctx = {}) {
  if (m.cube === undefined || m.cube === null) no('cube is a preset id or a document');
  const cube = readGeocube(m.cube), seed = m.seed ?? 1, d = designMachi(m.geotown ?? {}, { seed, ...(ctx.field ? { field: ctx.field } : {}), ...(ctx.streets ? { streets: ctx.streets } : {}) });
  const Rg = d.region, C = Rg.paint, { S, N } = d.land, ln = d.lane, gut = Math.min(ln.gutter, ln.width / 4);
  // ── the light: the cube's at its hour, under its clouds (city/plan/look.js: as it lights a geotown) ──
  const paint = readPaint({ geocube: m.cube, amount: 1, ...(m.hour !== undefined ? { hour: m.hour } : {}), ...(m.clouds !== undefined ? { clouds: m.clouds } : {}) });
  const spec = cubeLookSpec(paint), lit = lookLight(spec, paint), LIGHT = lit.light, sun = LIGHT.toLight, air = spec.air ?? spec.ref.air;
  const CC = cube.colour, faces = [], colliders = [], anchors = [], finish = finishesOf(Rg);
  const col = {
    garden: mix(CC.grass, '#7d7a5c', 0.55), court: '#aaa397', gap: '#aaa397', stall: '#a39c90', precinct: '#b2ab9e', skirt: mix('#8e887c', CC.stone, 0.3),
    water: mix(C.water, CC.sky ?? C.water, 0.15), rice: C.rice, bund: mix(C.earth, CC.grass, 0.45), grove: mix(CC.foliage, C.earth, 0.3), lane: '#9d968a', gutter: '#6e6b66', road: '#4d5055', roji: '#a8a194', sando: '#b4afa4',
    street: '#55585c', carpark: '#5a5d61', service: '#a19e97', curb: '#b6b3ab', arcade: C.arcade ?? '#b9b2a6', plaza: '#b8b4ab', apron: '#a7a49c', forecourt: '#a89e8c', scrub: mix(CC.grass, '#7a6a4a', 0.4),
  };
  // a face, wound to `want` (else up), shaded by the cube's light, its finish laid where its group has one
  // (in the form render (gen-7) a face carries its paint as it is, its light baked apart below)
  const formB = !!ctx.formBuildings && !lit.night;
  const put = (corners, group, hex, want = null) => {
    let c = corners, n = newell(c);
    if (want && n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { c = c.slice().reverse(); n = n.map((x) => -x); }
    if (!want && n[2] < 0) { c = c.slice().reverse(); n = n.map((x) => -x); }
    const fill = formB ? hex : n[2] < -0.5 ? scaleHex(shadeHex(hex, n, LIGHT), UNDER) : shadeHex(hex, n, LIGHT), F0 = { corners: c.map(P3), normal: P3(n), outNormal: P3(n), group, fill, cornerFills: c.map(() => fill) }, E = finish[group];
    faces.push(E && (E.roof ? n[2] > 0.2 : E.floor ? Math.abs(n[2]) > 0.7 : Math.abs(n[2]) < 0.3) ? dressTownFace(F0, group, finish) : F0);
  };
  const flat = (r, z, group, hex) => put([[r[0], r[1], z], [r[2], r[1], z], [r[2], r[3], z], [r[0], r[3], z]], group, hex);
  // (ground the buildings' shadows fall on, in cells no wider than `g`, so a shadow has corners to fall on: the painted
  // render's; the form render bakes its own)
  const SHADES = !formB && !lit.night;
  const tiled = (r, z, group, hex, g) => {
    if (!SHADES) return flat(r, z, group, hex);
    const nx = Math.max(1, Math.ceil((r[2] - r[0]) / g)), ny = Math.max(1, Math.ceil((r[3] - r[1]) / g));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) flat([r[0] + ((r[2] - r[0]) * i) / nx, r[1] + ((r[3] - r[1]) * j) / ny, r[0] + ((r[2] - r[0]) * (i + 1)) / nx, r[1] + ((r[3] - r[1]) * (j + 1)) / ny], z, group, hex);
  };
  // (a rect on the streets' ground in cells along `axis`, raised `dz`)
  const draped = (r, axis, group, hex, dz = 0) => {
    const [x0, y0, x1, y1] = r, n = Math.max(1, Math.ceil((axis === 'x' ? x1 - x0 : y1 - y0) / CELL));
    for (let i = 0; i < n; i++) {
      const a = axis === 'x' ? [x0 + ((x1 - x0) * i) / n, y0, x0 + ((x1 - x0) * (i + 1)) / n, y1] : [x0, y0 + ((y1 - y0) * i) / n, x1, y0 + ((y1 - y0) * (i + 1)) / n];
      put([[a[0], a[1], S(a[0], a[1]) + dz], [a[2], a[1], S(a[2], a[1]) + dz], [a[2], a[3], S(a[2], a[3]) + dz], [a[0], a[3], S(a[0], a[3]) + dz]], group, hex);
    }
  };
  // ── the lanes: each its middle on the streets' ground, a gutter sunk along each long side and its walls; the roads ──
  for (const l of d.lanes) {
    if (l.kind === 'road') { draped(l.rect, l.axis, 'geotown:road', col.road); continue; }
    const [x0, y0, x1, y1] = l.rect, ax = l.axis === 'x', run = ax ? [x0, x1] : [y0, y1], across = ax ? [y0, y1] : [x0, x1];
    // (a contemporary street: asphalt, its concrete gutters level at its edges, a white line inside each)
    if (l.kind === 'street' && Rg.lines !== false) {
      const strip = (a, b) => (ax ? [x0, a, x1, b] : [a, y0, b, y1]);
      draped(strip(across[0] + gut, across[1] - gut), l.axis, 'geotown:street', col.street);
      for (const [a, b] of [[across[0], across[0] + gut], [across[1] - gut, across[1]]]) draped(strip(a, b), l.axis, 'geotown:curb', col.curb, 0.005);
      for (const a of [across[0] + gut + 0.25, across[1] - gut - 0.4]) draped(strip(a, a + 0.15), l.axis, 'geotown:line', C.line, 0.012);
      continue;
    }
    // (its middle in strips across, so the shadow a row throws over it has its edge)
    const ns = SHADES ? 3 : 1, [m0, m1] = [across[0] + gut, across[1] - gut];
    for (let q = 0; q < ns; q++) { const a = m0 + ((m1 - m0) * q) / ns, b = m0 + ((m1 - m0) * (q + 1)) / ns; draped(ax ? [x0, a, x1, b] : [a, y0, b, y1], l.axis, `geotown:${l.kind}`, col[l.kind]); }
    const n = Math.max(1, Math.ceil((run[1] - run[0]) / CELL)), P = (t, c, dz = 0) => (ax ? [t, c, S(t, c) + dz] : [c, t, S(c, t) + dz]);
    for (let i = 0; i < n; i++) {
      const ta = run[0] + ((run[1] - run[0]) * i) / n, tb = run[0] + ((run[1] - run[0]) * (i + 1)) / n;
      for (const [g0, g1, inner] of [[across[0], across[0] + gut, across[0] + gut], [across[1] - gut, across[1], across[1] - gut]]) {
        put([P(ta, g0, -ln.drop), P(tb, g0, -ln.drop), P(tb, g1, -ln.drop), P(ta, g1, -ln.drop)], 'geotown:gutter', col.gutter);
        const s = inner === g1 ? -1 : 1, outer = inner === g1 ? g0 : g1, o = (k) => (ax ? [0, k, 0] : [k, 0, 0]);
        put([P(ta, inner, -ln.drop), P(tb, inner, -ln.drop), P(tb, inner), P(ta, inner)], 'geotown:gutter', col.gutter, o(s));
        put([P(ta, outer, -ln.drop), P(tb, outer, -ln.drop), P(tb, outer), P(ta, outer)], 'geotown:gutter', col.gutter, o(-s));
      }
    }
  }
  for (const r of d.roji) draped(r.rect, r.axis, 'geotown:roji', col.roji, 0.02);
  // (the region's jeepneys, its angkot, its petit taxis or its microbuses parked along its lanes, at a gutter's edge on the side they
  // drive (an angkot's the left), each spot by its own dice, clear of the crossings)
  const jeepneys = [], angkots = [], taxis = [], microbuses = [];
  for (const [share, list, stream, paint, step, [hl, hw, hh], of, lh] of [[Rg.jeepneys, jeepneys, 'machi-jeepney', C.jeepney, 22, [3.2, 1.0, 2.35], 'jeepney', false], [Rg.angkots, angkots, 'machi-angkot', C.angkot, 16, [2.0, 0.85, 1.9], 'angkot', true], [Rg.taxis, taxis, 'machi-taxi', C.taxi, 14, [1.9, 0.85, 1.5], 'taxi', false], [Rg.microbuses, microbuses, 'machi-microbus', C.microbus, 16, [2.0, 0.85, 1.9], 'microbus', false]]) if (share) for (const [i, l] of d.lanes.entries()) {
    // (a petit taxi or a microbus waits on a street, never in the old town's lanes: they are too narrow for it)
    if (l.kind === 'road' || ((of === 'taxi' || of === 'microbus') && l.kind !== 'street')) continue;
    const [x0, y0, x1, y1] = l.rect, ax = l.axis === 'x', run = ax ? [x0, x1] : [y0, y1], across = ax ? [y0, y1] : [x0, x1], c = d.cells.find((q) => q.id === l.cell), mid = ax ? c.centre[0] : c.centre[1];
    for (let t = run[0] + 6; t <= run[1] - 6; t += step) {
      if (Math.abs(t - mid) < ln.width / 2 + 6) continue;
      const Rj = streamOf(seed, stream, `${i}:${Math.round(t)}`);
      if (Rj() >= share) continue;
      const side = Rj() < 0.5 ? 0 : 1, cv = side ? across[1] - gut - hw - 0.05 : across[0] + gut + hw + 0.05, x = ax ? t : cv, y = ax ? cv : t, dir = (ax ? [side ? -1 : 1, 0] : [0, side ? 1 : -1]).map((c) => (lh ? 0 - c : c));
      list.push({ pos: P3([x, y, S(x, y) + 0.01]), rotZ: r5(Math.atan2(-dir[0], dir[1])), tint: lin(paint[Math.floor(Rj() * paint.length)]) });
      const [ex, ey] = ax ? [hl, hw] : [hw, hl];
      colliders.push({ min: P3([x - ex, y - ey, S(x, y)]), max: P3([x + ex, y + ey, S(x, y) + hh]), of });
    }
  }
  // (its beasts standing in its lanes, the region's kind and share (India's cows, the Maghreb's donkeys): the historic
  // miniatures' (historic/beasts.js), baked low (figures/beast-asset.js), each across the lane's middle, facing along it)
  let beasts = 0;
  if (Rg.beasts) for (const [i, l] of d.lanes.entries()) {
    if (l.kind === 'road') continue;
    const [x0, y0, x1, y1] = l.rect, ax = l.axis === 'x', run = ax ? [x0, x1] : [y0, y1], across = ax ? [y0, y1] : [x0, x1], c = d.cells.find((q) => q.id === l.cell), mid = ax ? c.centre[0] : c.centre[1];
    const { key, share } = Rg.beasts, B = BEASTS[key];
    for (let t = run[0] + 6; t <= run[1] - 6; t += 10) {
      if (Math.abs(t - mid) < ln.width / 2 + 4) continue;
      const Rc = streamOf(seed, 'machi-beast', `${i}:${Math.round(t)}`);
      if (Rc() >= share) continue;
      const cv = across[0] + (across[1] - across[0]) * (0.35 + 0.3 * Rc()), x = ax ? t : cv, y = ax ? cv : t, z = S(x, y);
      const heading = (ax ? 0 : Math.PI / 2) + (Rc() < 0.5 ? 0 : Math.PI) + (Rc() - 0.5) * 0.6;
      for (const f of beastFaces({ key, recipe: B.recipe, height: B.height, cx: x, cy: y, cz: z + 0.01, heading })) { const n = newell(f.corners); faces.push({ ...f, corners: f.corners.map(P3), normal: P3(n), outNormal: P3(n), group: 'geotown:beast' }); }
      colliders.push({ min: P3([x - 1.1, y - 1.1, z]), max: P3([x + 1.1, y + 1.1, z + B.height]), of: key });
      beasts++;
    }
  }
  // ── the lots: each its pad, its open ground, its stone faces, its building ──
  const Wd = (pl, u, v, z) => [pl.A[0] + pl.ex[0] * u + pl.ey[0] * v, pl.A[1] + pl.ex[1] * u + pl.ey[1] * v, pl.pad + z];
  const outW = (pl, o) => [pl.ex[0] * o[0] + pl.ey[0] * o[1], pl.ex[1] * o[0] + pl.ey[1] * o[1], o[2]];
  const rectW = (pl, [u0, v0, u1, v1]) => { const a = Wd(pl, u0, v0, 0), b = Wd(pl, u1, v1, 0); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; };
  const items = {}, grow = (sp, x, y, z, h) => (items[sp] ||= []).push({ x: r5(x), y: r5(y), z0: r5(z), height: r5(h) });
  const fleet = townFleet(Rg.cars), carsAt = [];
  let shops = 0, kura = 0, built = 0;
  const BUILD = { machiya: machiyaOf, ie: ieOf, tenpo: tenpoOf, parking: parkingOf, apato: apatoOf, mansion: mansionOf, konbini: konbiniOf, qilou: qilouOf, toutiancuo: toutiancuoOf, bieshu: bieshuOf, hanok: hanokOf, villa: villaOf, dandok: dandokOf, sangga: sanggaOf, siheyuan: siheyuanOf, zijian: zijianOf, nongfang: nongfangOf, haveli: haveliOf, dukaan: dukaanOf, kothi: kothiOf, riad: riadOf, hanout: hanoutOf, immeuble: immeubleOf, dar: darOf, bayt: baytOf, imara: imaraOf,
    ruanthaew: (pl, Rg0, R) => oldRowOf(pl, Rg0, R, 'thai'), nhaco: (pl, Rg0, R) => oldRowOf(pl, Rg0, R, 'viet'), tukthaew: (pl, Rg0, R) => tubeOf(pl, Rg0, R, 'thai'), nhaong: (pl, Rg0, R) => tubeOf(pl, Rg0, R, 'viet'),
    ruanyok: ruanyokOf, nhavuon: nhavuonOf, vacant: vacantOf, straits: straitsOf, shoplot: shoplotOf, teres: teresOf, bahaynabato: bahaynabatoOf, pinoy: pinoyOf, bungalow: bungalowOf, kampung: kampungOf, ruko: rukoOf, rumah: rumahOf };
  const PARKED = { parking: 0.55, konbini: 0.5, mansion: 0.6, bieshu: 0.6, villa: 0.7, dandok: 0.6, nongfang: 0.5, teres: 0.6, bungalow: 0.5, rumah: 0.6, kothi: 0.6, dar: 0.5 };
  // (the region's scooters: in its arcades, in its villas' yards; each stamped from one template, tinted)
  const AUTO = C.auto ?? ['#d8d6d0', '#2a3f6a', '#8a2a2a', '#3a3d42', '#f2efe6', '#6a8fb0', '#c9b48a'];
  const tuktuks = [], tricycles = [], scooters = [], SCOOTER_PAINT = ['#d8d6d0', '#2a3f6a', '#8a2a2a', '#3a3d42', '#f2efe6', '#6a8fb0', '#c9b48a'];
  for (const pl of d.lots) {
    const R = streamOf(seed, 'machi-build', pl.id), P = pl.plan;
    const garden = P.parts ? P.parts.filter(([, k]) => k === 'garden' || k === 'scrub').map(([r]) => r) : pl.type === 'machiya' ? less(P.garden, P.kura ?? [0, 0, 0, 0]) : lessAll([[0, 0, pl.w, pl.d]], [P.ring, P.stall]);
    const ground = P.parts ? P.parts.filter(([, k]) => k !== 'house') : pl.type === 'machiya'
      ? [[P.court, 'court'], ...garden.map((r) => [r, 'garden'])]
      : [[P.stall, 'stall'], ...lessAll([P.ring], [P.body, P.stall]).map((r) => [r, 'gap']), ...garden.map((r) => [r, 'garden'])];
    for (const [r, g] of ground) tiled(rectW(pl, r), pl.pad + (g === 'arcade' ? ARCADE_RISE : 0.01), `geotown:${g}`, col[g], 2.5);
    // (an arcade's floor a step over its pad, its riser along the lane)
    if (P.arcade) { const a = Wd(pl, 0, 0, 0), b = Wd(pl, pl.w, 0, ARCADE_RISE); put([[a[0], a[1], pl.pad], [b[0], b[1], pl.pad], [b[0], b[1], b[2]], [a[0], a[1], b[2]]], 'geotown:skirt', col.skirt, outW(pl, [0, -1, 0])); }
    // its stone faces: down from its pad at its sides and back to the land, at its front to the gutter
    const corners = [[0, 0], [pl.w, 0], [pl.w, pl.d], [0, pl.d]];
    for (let k = 0; k < 4; k++) {
      const [u0, v0] = corners[k], [u1, v1] = corners[(k + 1) % 4], a = Wd(pl, u0, v0, 0), b = Wd(pl, u1, v1, 0);
      const lo = k === 0 ? Math.min(S(a[0], a[1]), S(b[0], b[1])) - ln.drop : pl.pad - SKIRT, o = outW(pl, [[0, -1], [1, 0], [0, 1], [-1, 0]][k].concat(0));
      if (pl.pad - lo > 0.01) put([[a[0], a[1], lo], [b[0], b[1], lo], [b[0], b[1], pl.pad], [a[0], a[1], pl.pad]], 'geotown:skirt', col.skirt, o);
    }
    // its building, turned into the world on its pad
    const B = BUILD[pl.type](pl, Rg, R);
    for (const f of B.faces) put(f.c.map(([u, v, z]) => Wd(pl, u, v, z)), `geotown:${f.role}`, f.hex, outW(pl, f.out));
    for (const [u0, v0, u1, v1, top, z0 = 0] of B.boxes) { const q = rectW(pl, [u0, v0, u1, v1]); colliders.push({ min: P3([q[0], q[1], pl.pad + z0]), max: P3([q[2], q[3], pl.pad + top]), of: `${pl.id}:house` }); }
    const door = Wd(pl, B.door[0], B.door[1], 0), q = rectW(pl, [0, 0, pl.w, pl.d]);
    anchors.push({ id: `house-${pl.id}`, kind: 'house', use: pl.shop || pl.type === 'tenpo' || pl.type === 'konbini' || pl.type === 'ruko' || pl.type === 'dukaan' || pl.type === 'hanout' || pl.type === 'immeuble' || pl.type === 'imara' ? 'shop' : pl.type === 'parking' ? 'parking' : 'dwelling', row: pl.type, cell: pl.cell, at: P3(door), N: P3([-pl.ey[0], -pl.ey[1], 0]), floor: r5(pl.pad), box: { min: P3([q[0], q[1], pl.pad]), max: P3([q[2], q[3], pl.pad + B.top]) } });
    built++; if (pl.shop || pl.type === 'tenpo' || pl.type === 'konbini' || pl.type === 'ruko' || pl.type === 'dukaan' || pl.type === 'hanout' || pl.type === 'immeuble' || pl.type === 'imara' || P.arcade) shops++; if (P.kura) kura++;
    // (its scooters: a row along its arcade, noses to its shop; a pair in a villa's yard)
    // (a stall on its apron, the region's share: its cart, its parasol, its stools; a tuk-tuk or a tricycle waiting by
    // some, the scooters' row parted round it)
    // (a haveli's apron its otla, its plinth; a hanout's its sill and its goods: nothing stands on either)
    const ap = pl.type === 'haveli' || pl.type === 'hanout' ? 0 : P.apron;
    const stall = !!(Rg.stalls && ap && streamOf(seed, 'machi-stall', pl.id)() < Rg.stalls);
    if (stall) for (const f of stallAt(pl.w / 2, P.apron * 0.5, streamOf(seed, 'machi-stall-dress', pl.id), C)) put(f.c.map(([u, v, z]) => Wd(pl, u, v, z + 0.01)), `geotown:${f.role}`, f.hex, outW(pl, f.out));
    let hire = false;
    if (Rg.tuktuks && ap && !stall) { const Rk = streamOf(seed, 'machi-tuktuk', pl.id); if (Rk() < Rg.tuktuks) { hire = true; const p = Wd(pl, pl.w / 2, P.apron * 0.5, 0.01); tuktuks.push({ pos: P3(p), rotZ: r5(Math.atan2(-pl.ex[0], pl.ex[1])), tint: lin(AUTO[Math.floor(Rk() * AUTO.length)]) }); } }
    if (Rg.tricycles && ap && !stall) { const Rk = streamOf(seed, 'machi-tricycle', pl.id); if (Rk() < Rg.tricycles) { hire = true; const p = Wd(pl, pl.w / 2, P.apron * 0.5, 0.01); tricycles.push({ pos: P3(p), rotZ: r5(Math.atan2(-pl.ex[0], pl.ex[1])), tint: lin((C.jeepney ?? SCOOTER_PAINT)[Math.floor(Rk() * (C.jeepney ?? SCOOTER_PAINT).length)]) }); } }
    if (Rg.scooters) {
      const row = (depth, dz) => Array.from({ length: Math.max(0, Math.floor((pl.w - 1.1) / 0.85)) }, (_, k) => [0.75 + 0.85 * k, depth * 0.5, dz]);
      const yard = ['bieshu', 'nongfang', 'ruanyok', 'nhavuon', 'teres', 'bungalow', 'rumah', 'kothi', 'dar'].includes(pl.type);
      const at = (P.arcade ? row(P.arcade, ARCADE_RISE) : ap ? row(ap, 0.01) : yard ? [[0.8, 1.4, 0.01], [1.7, 1.4, 0.01]] : []).filter(([u]) => !(stall || (hire && !P.arcade)) || Math.abs(u - pl.w / 2) > (hire ? 1.9 : 1.6));
      at.forEach(([u, v, dz], k) => {
        const Rs = streamOf(seed, 'machi-scooter', `${pl.id}:${k}`);
        if (Rs() >= Rg.scooters) return;
        const p = Wd(pl, u, v + (Rs() - 0.5) * 0.3, dz);
        scooters.push({ pos: P3(p), rotZ: r5(Math.atan2(-pl.ey[0], pl.ey[1]) + (Rs() - 0.5) * 0.25), tint: lin(SCOOTER_PAINT[Math.floor(Rs() * SCOOTER_PAINT.length)]) });
      });
    }
    // (its car park's cars, each stall by its own dice: noses into the lot, or toward the lane from its back row)
    for (const [k, [u, v]] of (P.slots ?? []).entries()) {
      const Rc = streamOf(seed, 'machi-parked', `${pl.id}:${k}`);
      if (Rc() >= (PARKED[pl.type] ?? 0)) continue;
      const c = Wd(pl, u, v, 0), back = v > pl.d / 2 && pl.type === 'parking', dir = back ? [-pl.ey[0], -pl.ey[1]] : pl.ey;
      parkCar(carsAt, { x: c[0], y: c[1], z: pl.pad + 0.01, heading: Math.atan2(-dir[0], dir[1]), paint: CAR_PAINT_HEX[Math.floor(Rc() * CAR_PAINT_HEX.length)], model: pickCar(fleet, streamOf(seed, 'cars', `${pl.id}:${k}`)) });
    }
    // its garden's tree (a townhouse's in its garden clear of its storehouse; a house's in its largest garden), its car
    const Rt = streamOf(seed, 'machi-trees', pl.id), sp = () => Rg.trees.garden[Math.floor(Rt() * Rg.trees.garden.length)];
    if (P.parts) {
      const gr = [...garden].sort((a, b) => area(b) - area(a))[0];
      if (gr && area(gr) > 20 && Rt() < 0.5) { const p = Wd(pl, (gr[0] + gr[2]) / 2, (gr[1] + gr[3]) / 2, 0); grow(sp(), p[0], p[1], pl.pad, 4 + 3 * Rt()); }
    } else if (pl.type === 'machiya') {
      const [, g0, , g1] = P.garden, gd = g1 - g0;
      if (gd >= 3.5 && Rt() < 0.7) { const ku = P.kura ? (P.kura[0] + P.kura[2]) / 2 : null, u = ku === null ? pl.w * (0.3 + 0.4 * Rt()) : ku > pl.w / 2 ? pl.w * 0.28 : pl.w * 0.72, v = P.kura ? (g0 + P.kura[1]) / 2 : g0 + gd * 0.5, p = Wd(pl, u, v, 0); grow(sp(), p[0], p[1], pl.pad, 4 + 4 * Rt()); }
    } else {
      const gr = [...garden].sort((a, b) => area(b) - area(a))[0];
      if (gr && area(gr) > 12) { const p = Wd(pl, (gr[0] + gr[2]) / 2, (gr[1] + gr[3]) / 2, 0); grow(sp(), p[0], p[1], pl.pad, 5 + 4 * Rt()); }
      const s = P.stall, c = Wd(pl, (s[0] + s[2]) / 2, (s[1] + s[3]) / 2, 0);
      parkCar(carsAt, { x: c[0], y: c[1], z: pl.pad + 0.01, heading: Math.atan2(-pl.ey[0], pl.ey[1]), paint: CAR_PAINT_HEX[Math.floor(Rt() * CAR_PAINT_HEX.length)], model: pickCar(fleet, streamOf(seed, 'cars', pl.id)) });
    }
  }
  // ── the shrines: each its precinct, its approach, its torii, its lanterns, its hall facing its torii, its grove ──
  for (const Sh of d.shrines) {
    const z = Sh.pad, F = { ...Sh.frame, pad: z }, [x0, y0, x1, y1] = Sh.rect, cell = d.frame.cell, m = cell / 2;
    const sk = [[x0, y0, x1, y0, [0, -1, 0]], [x1, y0, x1, y1, [1, 0, 0]], [x1, y1, x0, y1, [0, 1, 0]], [x0, y1, x0, y0, [-1, 0, 0]]];
    // (a TEMPLE: its paved ground and its plaza, its hall and what stands before it, banyans at its plaza's edges)
    if (Sh.plaza) {
      tiled(Sh.rect, z, 'geotown:service', col.service, 4);
      tiled(Sh.pavedRect, z + 0.03, 'geotown:plaza', col.plaza, 4);
      for (const [ax, ay, bx, by, o] of sk) put([[ax, ay, z - SKIRT], [bx, by, z - SKIRT], [bx, by, z], [ax, ay, z]], 'geotown:skirt', col.skirt, o);
      // (a folk temple's; a mosque's on its forecourt (a domed one, a Javanese one under its tiers); a church's on its town's plaza)
      const Tm = { miao: templeOf, masjid: masjidOf, iglesia: iglesiaOf, tajug: tajugOf, mandir: mandirOf, jamaa: jamaaOf, mamluk: mamlukOf }[Sh.kind](Sh, Rg, streamOf(seed, 'machi-build', `shrine-${Sh.id}`));
      for (const f of Tm.faces) put(f.c.map(([u, v, zz]) => Wd(F, u, v, zz)), `geotown:${f.role}`, f.hex, outW(F, f.out));
      const [hu0, hv0, hu1, hv1, htop] = Tm.boxes[0], hr = rectW(F, [hu0, hv0, hu1, hv1]), front = Wd(F, Tm.door[0], Tm.door[1], 0);
      colliders.push({ min: P3([hr[0], hr[1], z]), max: P3([hr[2], hr[3], z + htop]), of: `shrine-${Sh.id}:hall` });
      for (const [b0, bv0, b1, bv1, btop] of Tm.boxes.slice(1)) { const q = rectW(F, [b0, bv0, b1, bv1]); colliders.push({ min: P3([q[0], q[1], z]), max: P3([q[2], q[3], z + btop]), of: `shrine-${Sh.id}:tower` }); }
      anchors.push({ id: `shrine-${Sh.id}`, kind: 'shrine', use: { miao: 'temple', masjid: 'mosque', iglesia: 'church', tajug: 'mosque', mandir: 'temple', jamaa: 'mosque', mamluk: 'mosque' }[Sh.kind], cell: Sh.cell, at: P3(front), N: P3([-F.ey[0], -F.ey[1], 0]), floor: r5(z), box: { min: P3([hr[0], hr[1], z]), max: P3([hr[2], hr[3], z + htop]) } });
      const Rs = streamOf(seed, 'machi-trees', `shrine-${Sh.id}`), pd = Sh.plaza[3];
      for (const [u, v] of [[5, 5], [cell - 5, 5], [5, pd - 4], [cell - 5, pd - 4], [6, cell - 6], [cell - 6, cell - 6]]) { const p = Wd(F, u + (Rs() - 0.5), v + (Rs() - 0.5), 0); grow(Rg.trees.shrine[0], p[0], p[1], z, 10 + 6 * Rs()); }
      // (a town plaza's trees along its sides)
      if (Sh.kind === 'iglesia') for (let v = 12; v < pd - 6; v += 8) for (const u of [5, cell - 5]) { const p = Wd(F, u + (Rs() - 0.5), v + (Rs() - 0.5), 0); grow(Rg.trees.sando[0], p[0], p[1], z, 8 + 4 * Rs()); }
      continue;
    }
    tiled(Sh.rect, z, 'geotown:precinct', col.precinct, 4);
    tiled(Sh.pavedRect, z + 0.03, 'geotown:sando', col.sando, 2.5);
    for (const [ax, ay, bx, by, o] of sk) put([[ax, ay, z - SKIRT], [bx, by, z - SKIRT], [bx, by, z], [ax, ay, z]], 'geotown:skirt', col.skirt, o);
    // (a BUDDHIST TEMPLE: its gate, its pagoda and its hall in its frame, pines round its edges)
    if (['sachal', 'si', 'wat', 'chua'].includes(Sh.kind)) {
      const Tm = { sachal: sachalOf, si: siOf, wat: watOf, chua: chuaOf }[Sh.kind](Sh, Rg, streamOf(seed, 'machi-build', `shrine-${Sh.id}`));
      for (const f of Tm.faces) put(f.c.map(([u, v, zz]) => Wd(F, u, v, zz)), `geotown:${f.role}`, f.hex, outW(F, f.out));
      const [hu0, hv0, hu1, hv1, htop] = Tm.boxes[0], hr = rectW(F, [hu0, hv0, hu1, hv1]), front = Wd(F, m, Sh.hall[1] - 3, 0);
      colliders.push({ min: P3([hr[0], hr[1], z]), max: P3([hr[2], hr[3], z + htop]), of: `shrine-${Sh.id}:hall` });
      if (Sh.kind === 'sachal') for (const s of [-1, 1]) { const p = Wd(F, Sh.gate[0] + s * 2.2, Sh.gate[1], 0); colliders.push({ min: P3([p[0] - 0.22, p[1] - 0.22, z]), max: P3([p[0] + 0.22, p[1] + 0.22, z + 4]), of: `shrine-${Sh.id}:gate` }); }
      for (const [b0, bv0, b1, bv1, btop] of Tm.boxes.slice(1)) { const q = rectW(F, [b0, bv0, b1, bv1]); colliders.push({ min: P3([q[0], q[1], z]), max: P3([q[2], q[3], z + btop]), of: `shrine-${Sh.id}:gate` }); }
      anchors.push({ id: `shrine-${Sh.id}`, kind: 'shrine', use: 'temple', cell: Sh.cell, at: P3(front), N: P3([-F.ey[0], -F.ey[1], 0]), floor: r5(z), box: { min: P3([hr[0], hr[1], z]), max: P3([hr[2], hr[3], z + htop]) } });
      const Rs = streamOf(seed, 'machi-trees', `shrine-${Sh.id}`);
      for (let u = 4; u <= cell - 4; u += 8) { grow(Rg.trees.shrine[0], ...Wd(F, u + (Rs() - 0.5) * 2, cell - 4, 0).slice(0, 2), z, 10 + 6 * Rs()); if (Math.abs(u - m) > 8) grow(Rg.trees.shrine[0], ...Wd(F, u + (Rs() - 0.5) * 2, 4, 0).slice(0, 2), z, 9 + 6 * Rs()); }
      for (let v = 12; v <= cell - 12; v += 8) for (const u of [4, cell - 4]) grow(Rg.trees.shrine[0], ...Wd(F, u, v + (Rs() - 0.5) * 2, 0).slice(0, 2), z, 10 + 6 * Rs());
      // (its path's trees: a pagoda's maples, a temple's cypresses flanking its burner)
      const pv = Sh.pagoda ? Sh.pagoda[1] - 6 : Sh.burner ? Sh.burner[1] : Sh.hall[1] - 8;
      for (const s of [-1, 1]) grow(Rg.trees.sando[0], ...Wd(F, m + s * 5, pv, 0).slice(0, 2), z, 6 + 2 * Rs());
      continue;
    }
    const T0 = Sh.torii, tor = toriiOf(Rg);
    for (const f of tor) put(f.c.map(([u, v, zz]) => Wd(F, T0[0] + u, T0[1] + v, zz)), `geotown:${f.role}`, f.hex, outW(F, f.out));
    for (const s of [-1, 1]) { const p = Wd(F, T0[0] + s * 2.1, T0[1], 0); colliders.push({ min: P3([p[0] - 0.21, p[1] - 0.21, z]), max: P3([p[0] + 0.21, p[1] + 0.21, z + 4.7]), of: `shrine-${Sh.id}:torii` }); }
    for (const s of [-1, 1]) { const p = Wd(F, Sh.toro[0] + s * 2.9, Sh.toro[1], 0); for (const f of toroAt(p[0], p[1], z, C.stone, C.recess)) put(f.c, `geotown:${f.role}`, f.hex, f.out); }
    // its hall in the shrine's frame, its front (−v) toward the torii
    const [hu0, hv0, hu1, hv1] = Sh.hall, H = hallOf(hu1 - hu0, hv1 - hv0, Rg), hA = Wd(F, hu0, hv0, 0), hp = { A: [hA[0], hA[1]], ex: F.ex, ey: F.ey, pad: z };
    for (const f of H.faces) put(f.c.map(([u, v, zz]) => Wd(hp, u, v, zz)), `geotown:${f.role}`, f.hex, outW(hp, f.out));
    const hr = rectW(F, Sh.hall), front = Wd(F, m, hv0 - 1.4, 0);
    colliders.push({ min: P3([hr[0], hr[1], z]), max: P3([hr[2], hr[3], z + H.top]), of: `shrine-${Sh.id}:hall` });
    anchors.push({ id: `shrine-${Sh.id}`, kind: 'shrine', use: 'shrine', cell: Sh.cell, at: P3(front), N: P3([-F.ey[0], -F.ey[1], 0]), floor: r5(z), box: { min: P3([hr[0], hr[1], z]), max: P3([hr[2], hr[3], z + H.top]) } });
    // its grove round its edges (its tall conifers), clear of its approach's mouth; its approach's cherries
    const Rs = streamOf(seed, 'machi-trees', `shrine-${Sh.id}`), ring = [];
    for (let u = 3; u <= cell - 3; u += 6.5) { ring.push([u, cell - 3]); if (Math.abs(u - m) > ln.width / 2 + 3) ring.push([u, 3]); }
    for (let v = 9.5; v <= cell - 9.5; v += 6.5) ring.push([3, v], [cell - 3, v]);
    for (const [u, v] of ring) { const p = Wd(F, u + (Rs() - 0.5) * 1.6, v + (Rs() - 0.5) * 1.6, 0); grow(Rg.trees.shrine[Math.floor(Rs() * Rg.trees.shrine.length)], p[0], p[1], z, 16 + 9 * Rs()); }
    for (const s of [-1, 1]) for (const f of [0.28, 0.62]) { const p = Wd(F, m + s * 4.6, hv0 * f, 0); grow(Rg.trees.sando[0], p[0], p[1], z, 6 + 2 * Rs()); }
  }
  // ── the fields: each paddy level within its bunds; a bank where a strip is too narrow for one; the groves ──
  const bh = Rg.paddy.bund / 2, rise = Rg.paddy.rise;
  for (const p of d.paddies) {
    const [x0, y0, x1, y1] = p.rect, z = p.level;
    if (p.kind === 'bank') { flat(p.rect, z + rise, 'geotown:bund', col.bund); continue; }
    // (an urban machi's back lot: a coin car park and its cars in a row, a kitchen garden and its tree, scrub)
    if (BACKLOTS.includes(p.kind)) {
      tiled(p.rect, z + 0.01, `geotown:${p.kind}`, col[p.kind], 2.5);
      const Rb = streamOf(seed, 'machi-backlot', p.id), longX = x1 - x0 >= y1 - y0;
      if (p.kind === 'carpark') for (let s = (longX ? x0 : y0) + 1.6; s + 1.2 < (longX ? x1 : y1) - 0.4; s += 2.6) {
        if (Rb() < 0.3) continue;
        const c = longX ? [s, y0 + 2.8] : [x0 + 2.8, s];
        parkCar(carsAt, { x: c[0], y: c[1], z: z + 0.01, heading: longX ? 0 : -Math.PI / 2, paint: CAR_PAINT_HEX[Math.floor(Rb() * CAR_PAINT_HEX.length)], model: pickCar(fleet, Rb) });
      }
      if (p.kind === 'garden' && Math.min(x1 - x0, y1 - y0) >= 3) grow(Rg.trees.garden[0], (x0 + x1) / 2 + (Rb() - 0.5) * (x1 - x0) * 0.5, (y0 + y1) / 2 + (Rb() - 0.5) * (y1 - y0) * 0.5, z, 3.5 + 2.5 * Rb());
      continue;
    }
    if (p.kind === 'grove') {
      flat(p.rect, z, 'geotown:grove', col.grove);
      const Rb = streamOf(seed, 'machi-trees', p.id);
      for (let x = x0 + 2; x < x1 - 1; x += 3.2) for (let y = y0 + 2; y < y1 - 1; y += 3.2) if (Rb() < 0.7) grow(Rg.trees.grove[0], x + (Rb() - 0.5) * 1.8, y + (Rb() - 0.5) * 1.8, N(x, y), 10 + 6 * Rb());
      continue;
    }
    const In = [x0 + bh, y0 + bh, x1 - bh, y1 - bh];
    // (each paddy its own stand of rice: some still more water than leaf, some grown over)
    flat(In, z, 'geotown:paddy', mix(col.water, col.rice, 0.35 + 0.45 * streamOf(seed, 'machi-paddy', p.id)()));
    for (const r of less(p.rect, In)) flat(r, z + rise, 'geotown:bund', col.bund);
    const inner = [[In[0], In[1], In[2], In[1], [0, 1, 0]], [In[2], In[1], In[2], In[3], [-1, 0, 0]], [In[2], In[3], In[0], In[3], [0, -1, 0]], [In[0], In[3], In[0], In[1], [1, 0, 0]]];
    const outer = [[x0, y0, x1, y0, [0, -1, 0]], [x1, y0, x1, y1, [1, 0, 0]], [x1, y1, x0, y1, [0, 1, 0]], [x0, y1, x0, y0, [-1, 0, 0]]];
    for (const [ax, ay, bx, by, o] of inner) put([[ax, ay, z], [bx, by, z], [bx, by, z + rise], [ax, ay, z + rise]], 'geotown:bund', col.bund, o);
    for (const [ax, ay, bx, by, o] of outer) put([[ax, ay, z - SKIRT], [bx, by, z - SKIRT], [bx, by, z + rise], [ax, ay, z + rise]], 'geotown:bund', col.bund, o);
  }
  // ── the wires: concrete poles along every lane (its north side, or its east), their wires on from pole to pole ──
  let poles = 0;
  if (d.spec.wires) {
    const runs = new Map();
    for (const l of d.lanes.filter((q) => q.kind !== 'road')) {
      const [x0, y0, x1, y1] = l.rect, ax = l.axis === 'x', line = ax ? y1 - gut - 0.3 : x1 - gut - 0.3, [a, b] = ax ? [x0, x1] : [y0, y1];
      // (at one stride from the frame's edge, so a run carries on from piece to piece)
      for (let t = Math.ceil((a + 3 - 6) / 30) * 30 + 6; t <= b - 3; t += 30) {
        const [x, y] = ax ? [t, line] : [line, t], z = S(x, y), P = poleAt(x, y, z, Rg, { can: poles % 3 === 1 });
        // (a developing town's tangle: its bundle of wires hung lower and looser on the pole)
        if (Rg.wireBundle) for (let k = 0; k < Rg.wireBundle - P.wires.length; k++) P.wires.push([x, y + ((k % 5) - 2) * 0.22, z + 8.6 - 0.32 * Math.floor(k / 5) - 0.07 * (k % 3)]);
        // (its crossarm across its run: a north–south run's turned)
        for (const f of P.faces) put(ax ? f.c : f.c.map(([px, py, pz]) => [x + (py - y), y + (px - x), pz]), `geotown:${f.role}`, f.hex, ax ? f.out : [f.out[1], f.out[0], f.out[2]]);
        colliders.push({ min: P3([x - 0.15, y - 0.15, z]), max: P3([x + 0.15, y + 0.15, z + 10]), of: `pole:${poles}` });
        const key = `${l.axis}:${r5(line)}`, ws = ax ? P.wires : P.wires.map(([px, py, pz]) => [x + (py - y), y + (px - x), pz]);
        (runs.get(key) ?? runs.set(key, []).get(key)).push({ t, ws });
        poles++;
      }
    }
    for (const [key, run] of runs) {
      run.sort((p, q) => p.t - q.t);
      for (let i = 0; i + 1 < run.length; i++) {
        if (run[i + 1].t - run[i].t > 31) continue;
        for (let k = 0; k < run[i].ws.length; k++) {
          const a = run[i].ws[k], b = run[i + 1].ws[k], mm = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - (Rg.wireSag ?? 0.45) * (Rg.wireBundle ? 0.8 + 0.4 * ((k * 0.618) % 1) : 1)];
          for (const [u, v] of [[a, mm], [mm, b]]) put([[...u], [...v], [v[0], v[1], v[2] + 0.035], [u[0], u[1], u[2] + 0.035]], 'geotown:wire', C.wire, key.startsWith('x') ? [0, -1, 0] : [-1, 0, 0]);
        }
      }
    }
  }
  // ── the curve mirrors: on the inner corners of a contemporary town's junctions (none in a preserved district) ──
  let mirrors = 0;
  for (const c of d.cells) {
    if (Rg.mirrors === false || !(c.lane === 'street' || (c.lane === 'lane' && d.spec.modern > 0)) || c.arms.length < 2) continue;
    if (c.arms.length === 2 && ((c.arms.includes('w') && c.arms.includes('e')) || (c.arms.includes('n') && c.arms.includes('s')))) continue;
    const h = ln.width / 2, [cx, cy] = c.centre;
    for (const [a, b, sx, sy] of [['n', 'e', 1, 1], ['e', 's', 1, -1], ['s', 'w', -1, -1], ['w', 'n', -1, 1]]) {
      if (!c.arms.includes(a) || !c.arms.includes(b)) continue;
      const x = cx + sx * (h - 0.25), y = cy + sy * (h - 0.25), z = S(x, y), r = Math.SQRT1_2;
      for (const f of mirrorAt(x, y, z, [-sx * r, -sy * r], C)) put(f.c, `geotown:${f.role}`, f.hex, f.out);
      mirrors++;
    }
  }
  // ── the cameras: down a townhouse lane, at a shrine's torii, over the roofs, at the rows' backs from the fields ──
  const cam = (name, from, to, fov) => ({ name, worldFraming: { cameraPosition: P3(from), lookAt: P3(to), horizontalFov: fov } });
  const cameras = [], T = d.cells.find((c) => c.piece === 'shukuba') ?? d.cells.find((c) => c.piece === 'modern') ?? d.cells.find((c) => c.piece === 'houses'), L0 = d.lanes.find((l) => l.cell === T.id && !l.out);
  const ax = L0.axis === 'x', [lx0, ly0, lx1, ly1] = L0.rect, mid = ax ? (ly0 + ly1) / 2 : (lx0 + lx1) / 2, [a0, a1] = ax ? [lx0, lx1] : [ly0, ly1];
  const on = (t, dz, c = mid) => { const [x, y] = ax ? [t, c] : [c, t]; return [x, y, S(x, y) + dz]; };
  cameras.push(cam('street', on(a0 + 6, 1.6, mid - 0.6), on(Math.min(a1, a0 + 60), 2.6), 62));
  for (const Sh of d.shrines.filter((s) => s.joined).slice(0, 1)) {
    const F = { ...Sh.frame, pad: Sh.pad }, e = Wd(F, d.frame.cell / 2 + 1, -22, 0);
    cameras.push(cam(Sh.kind === 'jinja' ? 'torii' : 'temple', [e[0], e[1], S(e[0], e[1]) + 1.6], Wd(F, d.frame.cell / 2, Sh.kind === 'jinja' ? 8 : 14, Sh.kind === 'jinja' ? 4.2 : 6), 58));
  }
  // (down a contemporary street, where there is one)
  const Mc = d.cells.find((c) => c.piece === 'modern'), Ml = Mc ? d.lanes.find((l) => l.cell === Mc.id && !l.out) : null;
  if (Ml) {
    const mx = Ml.axis === 'x', [p0, q0, p1, q1] = Ml.rect, mm = mx ? (q0 + q1) / 2 : (p0 + p1) / 2, [b0, b1] = mx ? [p0, p1] : [q0, q1], at = (t, dz, cc = mm) => { const [x, y] = mx ? [t, cc] : [cc, t]; return [x, y, S(x, y) + dz]; };
    cameras.push(cam('modern', at(b0 + 4, 1.6, mm - 0.8), at(Math.min(b1, b0 + 60), 3.5), 64));
  }
  cameras.push(cam('roofs', on(a0 + (a1 - a0) * 0.1, 15, mid - 1), on(a0 + (a1 - a0) * 0.75, 3), 62));
  const low = d.cells.filter((c) => c.piece === T.piece).sort((p, q) => p.j - q.j || p.i - q.i)[0] ?? T, bx = low.centre[0], by = low.rect[1] - d.frame.band * 0.6;
  cameras.push(cam('backs', [bx, by, N(bx, by) + 6], [bx + 8, low.rect[1] + 8, S(bx, low.rect[1] + 8) + 3], 62));
  const zMean = S(d.frame.W / 2, d.frame.D / 2), span = Math.max(d.frame.W, d.frame.D);
  cameras.push(cam('aerial', [-0.15 * d.frame.W, -0.3 * d.frame.D, zMean + 0.55 * span], [d.frame.W * 0.5, d.frame.D * 0.5, zMean], 55));
  const eye = cameras[0].worldFraming.cameraPosition;
  // ── the trees, each held to its room among the buildings, grown and stamped at the detail the views see them at ──
  const repeats = [], textures = {}, eyes = cameras.map(({ worldFraming: wf }) => ({ pos: wf.cameraPosition, focalPx: (TREE_EYE * 1280) / (2 * Math.tan((wf.horizontalFov * Math.PI) / 360)) }));
  const prints = colliders.filter((c) => c.of.endsWith(':house') || c.of.startsWith('shrine-')).map((c) => [c.min[0], c.min[1], c.max[0], c.max[1]]);
  const roomAt = (x, y) => prints.reduce((a, [x0, y0, x1, y1]) => Math.min(a, Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, y0 - y, y - y1))), Infinity);
  const kept = {}, pools = {};
  let crowded = 0, treeFaces = 0;
  for (const sp of Object.keys(items).sort()) {
    const pool = plantPool({ species: sp, variants: 2, seed: `machi::${sp}`, light: LIGHT, maxLevel: 'L2', group: `geotown:tree-${sp}`, clear: TREE_RAISE });
    const reach = Math.max(0.15, ...pool.variants.map((v) => { const Tt = v.levels?.L1 ?? []; let r = 0, h = 0; for (const f of Tt) for (const c of f.corners) { r = Math.max(r, Math.hypot(c[0], c[1])); h = Math.max(h, c[2]); } return h > 0 ? r / h : 0.5; }));
    pools[sp] = pool; kept[sp] = [];
    for (const it of items[sp]) {
      const h = Math.min(it.height, SPECIES[sp].heights[1], (roomAt(it.x, it.y) - TREE_GAP) / reach);
      if (h < TREE_LEAST) { crowded++; continue; }
      kept[sp].push({ ...it, height: r5(h) });
    }
  }
  const all = Object.values(kept).reduce((a, l) => a + l.length, 0);
  for (const sp of Object.keys(kept).sort()) {
    if (!kept[sp].length) continue;
    const placed = plantRepeats(pools[sp], kept[sp], { eyes, level: 'L2', budget: Math.round((TREE_FACES * kept[sp].length) / (all || 1)), sink: 0.05 });
    treeFaces += placed.stats.drawnFaces; repeats.push(...placed.repeats); Object.assign(textures, pools[sp].textures || {});
  }
  repeats.push(...carRepeats(carsAt, { group: 'geotown:car' }));
  // (the local hires and the jeepneys are the vehicle registry's: the cycle shelf's tuk-tuk and tricycle taxi, the city
  // trucks' jeepney, each one model a town (geotown/cars.js carModel), its paint tinted a vehicle)
  if (tuktuks.length) { const Tk = carModel('cycle:tukTuk'); repeats.push({ group: 'geotown:tuktuk-paint', template: Tk.paint, transforms: tuktuks }, { group: 'geotown:tuktuk-trim', template: Tk.trim, transforms: tuktuks.map(({ tint, ...t }) => t) }); }
  if (tricycles.length) { const Tk = carModel('cycle:tricycleTaxi'); repeats.push({ group: 'geotown:tricycle-paint', template: Tk.paint, transforms: tricycles }, { group: 'geotown:tricycle-trim', template: Tk.trim, transforms: tricycles.map(({ tint, ...t }) => t) }); }
  if (jeepneys.length) { const Tk = carModel('loft:jeepney'); repeats.push({ group: 'geotown:jeepney-paint', template: Tk.paint, transforms: jeepneys }, { group: 'geotown:jeepney-trim', template: Tk.trim, transforms: jeepneys.map(({ tint, ...t }) => t) }); }
  if (angkots.length) { const Tk = carModel('loft:angkot'); repeats.push({ group: 'geotown:angkot-paint', template: Tk.paint, transforms: angkots }, { group: 'geotown:angkot-trim', template: Tk.trim, transforms: angkots.map(({ tint, ...t }) => t) }); }
  // (its petit taxis the registry's supermini, its livery the tint: a town's one colour, as its city paints them)
  if (taxis.length) { const Tk = carModel(townFleet({ supermini: 1 })[0].card); repeats.push({ group: 'geotown:taxi-paint', template: Tk.paint, transforms: taxis }, { group: 'geotown:taxi-trim', template: Tk.trim, transforms: taxis.map(({ tint, ...t }) => t) }); }
  // (an Egyptian town's microbuses: the city trucks' one-box microvan, the angkot's body, in Cairo's white)
  if (microbuses.length) { const Tk = carModel('loft:angkot'); repeats.push({ group: 'geotown:microbus-paint', template: Tk.paint, transforms: microbuses }, { group: 'geotown:microbus-trim', template: Tk.trim, transforms: microbuses.map(({ tint, ...t }) => t) }); }
  // (its scooters the registry's too: the cycle shelf's scooter, parked by the hundred, so drawn coarse; its body tinted)
  if (scooters.length) { const Tp = carModel('cycle:scooter', { coarse: true }); repeats.push({ group: 'geotown:scooter-paint', template: Tp.paint, transforms: scooters }, { group: 'geotown:scooter-trim', template: Tp.trim, transforms: scooters.map(({ tint, ...t }) => t) }); }
  // ── the route: through every lane piece by its joins from the first, out and back, and up each shrine's approach ──
  const route = [], cellOf = new Map(d.cells.map((c) => [c.id, c])), byIJ = new Map(d.cells.map((c) => [`${c.i},${c.j}`, c]));
  const walkTo = (p, q, zf) => { const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2)); for (let k = 1; k <= n; k++) { const x = p[0] + ((q[0] - p[0]) * k) / n, y = p[1] + ((q[1] - p[1]) * k) / n; route.push(P3([x, y, zf ? zf(x, y) : S(x, y)])); } };
  const step = { w: [-1, 0], e: [1, 0], s: [0, -1], n: [0, 1] }, seen = new Set(), start = d.cells.find((c) => c.lane === 'lane' || c.lane === 'road');
  const visit = (c) => {
    seen.add(c.id);
    for (const s of c.joins ?? []) {
      const q = byIJ.get(`${c.i + step[s][0]},${c.j + step[s][1]}`);
      if (!q || seen.has(q.id)) continue;
      if (q.lane === 'end') {
        const Sh = d.shrines.find((x) => x.id === q.id), F = { ...Sh.frame, pad: Sh.pad }, e = Wd(F, d.frame.cell / 2, 0, 0), hf = Wd(F, d.frame.cell / 2, Sh.hall[1] - 2, 0);
        walkTo(c.centre, e); walkTo(e, hf, () => Sh.pad); walkTo(hf, e, () => Sh.pad); walkTo(e, c.centre); seen.add(q.id); continue;
      }
      walkTo(c.centre, q.centre); visit(q); walkTo(q.centre, c.centre);
    }
  };
  if (start) { route.push(P3([...start.centre, S(...start.centre)])); visit(cellOf.get(start.id)); }
  // ── the LIGHT: the sun's shadows cast by the buildings, a corner at a time (the painted render); or the whole town baked
  // for the form render, its sun, its shadows and its glass (gen-7), as the geotown bakes its own ──
  let formTown = null, shaded = 0;
  if (formB) {
    const CL = cubeLight(cube, m.hour !== undefined ? { hour: readHour(m.hour) } : {}), light = { sun: CL.sun.linear, ambient: CL.ambient.linear, dir: CL.sun.dir };
    const bake = (f) => typeof f.group === 'string' && f.group.startsWith('geotown:') && !FORM_KEEP.has(f.group) && !f.group.startsWith('geotown:tree');
    for (let i = 0; i < faces.length; i++) if (GLAZED[faces[i].group]) faces[i] = glazed(faces[i], GLAZED);
    const idx = faces.map((f, i) => (bake(f) ? i : -1)).filter((i) => i >= 0), mine = idx.map((i) => (faces[i].textureLit ? { ...faces[i], fill: unlift(faces[i].fill) } : faces[i]));
    const ground = CL.linearBases.stone ?? CL.linearBases.floor ?? null;
    const B = sunLitFaces(mine, light, { shadow: makeSunShadow(mine, light.dir), lift: FORM_LIFT, level: true, ...(ground ? { ground } : {}) });
    idx.forEach((i, k) => { faces[i] = B.faces[k]; });
    const present = new Set(faces.map((f) => f.group)), gloss = Object.fromEntries(Object.entries(GLAZED).filter(([g]) => present.has(g)));
    formTown = { lights: [{ at: light.dir.map((v) => r5(v * 1e6)), key: light.sun, radius: 1e9, live: true }], ambient: light.ambient, fall: 2, sun: { ground: skyAt([0, 0, -1], light, ground).map(r5) }, keep: [...FORM_KEEP], panes: [], ...(B.unreached.length ? { unreached: B.unreached } : {}), ...(Object.keys(gloss).length ? { gloss } : {}) };
  } else if (!lit.night) {
    // (each corner the sun reaches keeps its light; one it cannot keeps only the ambient share of what its turn gave it,
    // so a face already turned from the sun is never shaded twice)
    const sunOf = makeSunShadow(faces.filter((f) => !GROUNDS.has(f.group) && !UNSHADED.has(f.group) && !String(f.group).startsWith('geotown:tree')), sun, { cell: 1 });
    for (const f of faces) {
      if (UNSHADED.has(f.group) || !f.normal) continue;
      const n = f.normal, lam = n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2];
      if (lam <= 0.02) continue;
      const k = LIGHT.ambient / (LIGHT.ambient + LIGHT.diffuse * lam), fills = f.cornerFills ?? f.corners.map(() => f.fill);
      let dark = 0;
      const next = fills.map((hex, i) => { const p = f.corners[i]; if (sunOf([p[0] + n[0] * SHADE_LIFT, p[1] + n[1] * SHADE_LIFT, p[2] + n[2] * SHADE_LIFT], n)) return hex; dark++; return scaleHex(hex, k); });
      if (!dark) continue;
      f.cornerFills = next; if (dark === fills.length) f.fill = scaleHex(f.fill, k);
      shaded++;
    }
  }
  // ── the scene's laws: the faces' budget ──
  const budget = MACHI_BUILDING_FACES * built + MACHI_GROUND_FACES * Math.max(1, d.cells.length / 2);
  const laws = [...d.laws, { law: 'faces', ok: faces.length <= budget, value: `${faces.length} faces (budget ${Math.round(budget)}); trees ${treeFaces} faces as repeats`, want: 'only what the map needs is drawn' }];
  const night = lit.night, bg = night ? air.fog.color : rgbToHex(air.dome.horizon);
  const types = {};
  for (const pl of d.lots) types[pl.type] = (types[pl.type] ?? 0) + 1;
  const counts = { ...(shaded ? { shaded } : {}), ...(scooters.length ? { scooters: scooters.length } : {}), ...(tuktuks.length ? { tuktuks: tuktuks.length } : {}), ...(tricycles.length ? { tricycles: tricycles.length } : {}), ...(jeepneys.length ? { jeepneys: jeepneys.length } : {}), ...(angkots.length ? { angkots: angkots.length } : {}), ...(taxis.length ? { taxis: taxis.length } : {}), ...(microbuses.length ? { microbuses: microbuses.length } : {}), ...(beasts ? { beasts } : {}), pieces: d.cells.length, lots: d.lots.length, townhouses: types.machiya ?? 0, houses: types.ie ?? 0, types, shops, kura, mirrors, rows: d.rows.length, roji: d.roji.length, shrines: d.shrines.length, ports: d.ports.length, paddies: d.paddies.filter((p) => p.kind === 'paddy').length, groves: d.paddies.filter((p) => p.kind === 'grove').length, poles, cars: carsAt.length, trees: all, crowded, faces: faces.length, treeFaces };
  return {
    faces, repeats, ...(formTown ? { form: { town: formTown } } : {}), ...(Object.keys(textures).length ? { textures } : {}), colliders, anchors, cameras,
    viewBox: { width: 1280, height: 720 }, title: ctx.title || `${cube.title} · machi`,
    bg, haze: { color: air.fog.color, density: r5(air.fog.density * TOWN_HAZE) },
    sky: { zenith: air.dome.zenith, horizon: air.dome.horizon, day: night ? 0 : 1, stars: 0, seed: 1, ...(night ? {} : { sun: { dir: P3(sun), size: 1.4, glow: 1.3 } }), ...(spec.air ? hourSky(spec.air) : {}) },
    walk: m.walk === false ? false : { speed: 6, spawn: P3(eye), minEye: 1.7, gravity: 22, radius: 0.4 },
    route,
    geocube: geocubeReadout(cube, 'geotown', null, m),
    geotown: {
      plan: 'machi', region: d.region.id, layout: d.spec.layout, frame: d.frame, land: d.land.range, lane: { width: ln.width, gutter: ln.gutter },
      pieces: d.cells.map((c) => ({ id: c.id, piece: c.piece, joins: c.joins ?? [], lots: d.lots.filter((pl) => pl.cell === c.id).length })),
      ports: d.ports, counts, ledger: d.ledger, laws: laws.map((l) => ({ law: l.law, ok: l.ok, value: l.value })),
    },
  };
}

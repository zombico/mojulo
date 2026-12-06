/**
 * THE CITY'S WORKING TRUCKS in the form render: the medium-duty and the small trucks that carry a city's goods, at their
 * classes' true numbers (roads/vehicles.js), in the hull kit's language (mil-hull.js, civic-kit.js, haul-kit.js,
 * city-truck-kit.js), drawn, worn and painted as the city's utility vehicles are (road-military.js compileMilitary):
 * previewed, parked, driven and exported. Classes, not replicas: no maker's face, badge or livery.
 *
 *   medium     the medium-duty conventional truck: a bonneted cab (the haulers' straight cab) on two axles, duals
 *              behind; its stake bed (stakes in their pockets, boards between). `dump` gives it a tipping tub
 *              (`tipping` tips it), `flatbed` a bare deck
 *   light      the Asian 2-ton cab-over: a narrow flat-faced cab over its front wheels, its door's low window, on small
 *              wheels and duals; its deck and aluminium drop sides behind its gate guard. By word: `wing` a wing body
 *              (`open` lifts its wings), `box` an aluminium box, `reefer` the box and its fridge unit, `dump` a tipping
 *              tub, `crane` a knuckle-boom crane behind the cab over a shorter deck
 *   wide       the Asian 4-ton wide cab-over: the same face a cab wider and taller, on two axles; its wing body (its
 *              default), or by the same words a box, a reefer, a deck, a crane
 *   mini       the mini goods carrier: a short narrow cab, its face rounded, over its front wheels, on four small
 *              wheels; its deck and its fixed sides; `canvas` (covered, tarp) a tilt over it
 *   cube       the cube van: a cutaway van's nose and cab on duals, its box from behind the cab to the tail and up over
 *              the cab's roof; its roll-up rear door (`unloading` rolls it up), its rear step
 *   beverage   the side-bay beverage truck: a wide cab-over; a body of bays down both sides, each behind its roll-up
 *              shutter; `delivering` (open, unloading) rolls them up, its crates stacked inside
 *   jeepney    the Philippines' jeepney: a long-nosed jeep's front (its bonnet between flat-topped fenders, a chrome
 *              grille of upright slots, round lamps, a chrome bumper, its ornaments and antennas), its split screen and
 *              the driver's open sides; behind them a long body of benches facing each other, open windows down its
 *              sides between their pillars, its belt and skirt in chrome and painted stripes, a roof the length of it
 *              (its rails, its route board over the screen), its doorway in its back over a step between grab rails
 *   angkot     Indonesia's angkot (a mikrolet): a one-box microvan on small wheels, its short flat face and its raked
 *              screen, its cab doors; its kerbside doorway left open behind them over its step, its benches facing each
 *              other inside, its windows in a band round it, a pale stripe down its sides, its route board over the
 *              screen, its rear door's window; painted its route's colour
 *
 *   CITY_TRUCK_CLASSES                physics class → its body kind
 *   cityTruckAxles(cls)               → the axles' stations (+y forward, the body centred), the front first
 *   CITY_TRUCK_BODIES, CITY_TRUCK_KITS  the builders and each kind's kit ([anchor, card, words?], mil-fittings.js)
 *   CITY_TRUCK_LIVERY                 kind → its plain livery (its cab's paint; an aluminium body's skin is its own)
 *   cityTruckWords(words)             → { body, open, tipped, covered }: the body a brief asks, whether it is opened,
 *                                       tipped or covered
 *
 * Each body says its wheels axle by axle (`wheelSet`: singles ahead, duals behind on all but the mini carrier). Vehicle
 * space (+y forward, x across, +x the right side, z up), metres, the wheels' contact at z = 0. Pure and deterministic.
 */
import { VEHICLES } from '../roads/vehicles.js';
import { plate, tube, face, slab } from './mil-hull.js';
import { chassis } from './civic-kit.js';
import { straightCab } from './road-haul.js';
import {
  TC, asianCab, miniCab, vanCab, dropDeck, gateGuard, stakeBed, wingBody, dumpTub, knuckleCrane, bayBody, own, stripes, M, paint, dark, alu,
  rect, xs, X, Y, Z, neg, guard, lamp, black, seam, CC, C, rake, glass, sideFace, outline,
} from './city-truck-kit.js';

export const CITY_TRUCK_CLASSES = Object.freeze({ mediumTruck: 'medium', lightCabover: 'light', wideCabover: 'wide', miniGoods: 'mini', cubeVan: 'cube', beverageTruck: 'beverage', jeepney: 'jeepney', angkot: 'angkot' });

// (each kind's front axle behind its nose)
const AHEAD = Object.freeze({ medium: 1.05, light: 0.85, wide: 1.15, mini: 0.6, cube: 0.85, beverage: 1.15, jeepney: 1.1, angkot: 0.62 });
/** Where each axle stands (+y forward), the front first. */
export function cityTruckAxles(cls) {
  const kind = CITY_TRUCK_CLASSES[cls], v = VEHICLES[cls];
  if (!kind) throw new Error(`car-designer: '${cls}' is not one of the city's working trucks (${Object.keys(CITY_TRUCK_CLASSES).join(', ')})`);
  const yf = v.L / 2 - AHEAD[kind];
  return [yf, yf - v.wheelbase];
}

const BODY_WORDS = Object.freeze({
  wing: ['wing', 'wing body', 'wing van', 'gullwing'], box: ['box', 'van', 'box body', 'dry van'], reefer: ['reefer', 'refrigerated', 'chilled', 'fridge', 'frozen'],
  dump: ['dump', 'tipper', 'dumper', 'tipping body'], crane: ['crane', 'knuckle crane', 'crane truck', 'hiab'], flatbed: ['flatbed', 'flat', 'deck', 'drop side', 'dropside'],
  stake: ['stake', 'stake bed', 'stakebed', 'racks'],
});
/** A city truck's words: the body asked (the first word that names one), whether it is opened, tipped or covered. */
export function cityTruckWords(words = []) {
  const W = words.map((w) => String(w).toLowerCase()), has = (list) => W.some((w) => list.includes(w));
  return {
    body: Object.keys(BODY_WORDS).find((k) => has(BODY_WORDS[k])) ?? null,
    open: has(['open', 'opened', 'unloading', 'delivering', 'loading']),
    tipped: has(['tipping', 'tipped', 'dumping', 'raised']),
    covered: has(['canvas', 'covered', 'tarp', 'tilt']),
  };
}

const rims = (front, rear, { dual = true, rim = '#dfe1e2' } = {}) => [{ w: front, rim }, { w: rear, rim, ...(dual ? { dual: true } : {}) }];
const flaps = (anchors, s, at) => anchors.push({ id: `flap.${s < 0 ? 'L' : 'R'}`, kind: 'flap', at, out: neg(Y), up: Z });
// (the tail of a deck: its lamps and its under-run bar, striped)
function tail(out, { yT, hw, z = 0.62 }) {
  out.push(...plate({ axis: 'x', profile: rect(yT + 0.02, yT + 0.14, z - 0.2, z - 0.06), from: -hw + 0.12, to: hw - 0.12, r: 0.01, seg: 1, look: dark('underrun') }));
  out.push(...stripes({ o: [hw - 0.12, yT + 0.02, z - 0.2], u: neg(X), v: Z, w: 2 * hw - 0.24, h: 0.14, n: neg(Y), colours: [CC.reflRed, CC.reflWhite], part: 'underrun.stripe' }));
  for (const s of [-1, 1]) out.push(...lamp([s * (hw - 0.2), yT + 0.03, z + 0.06], neg(Y), 0.16, 0.12, 'tail', 'taillamp'));
}
// (a plain aluminium box with its rear doors; a fridge unit on its face when `reefer`)
function aluBox(out, { y0, y1, hw, zF, H, reefer, zCab }) {
  const P = (o) => out.push(...plate(o));
  P({ axis: 'y', profile: rect(-hw, hw, zF, H), from: y1, to: y0, r: 0.04, seg: 1, look: own(reefer ? 'reefer.box' : 'box', TC.alu, 'steel') });
  for (const s of [-1, 1]) for (let y = y1 + 0.5; y < y0 - 0.2; y += 0.5) out.push(face([[s * (hw + 0.002), y - 0.01, zF + 0.05], [s * (hw + 0.002), y + 0.01, zF + 0.05], [s * (hw + 0.002), y + 0.01, H - 0.05], [s * (hw + 0.002), y - 0.01, H - 0.05]], M('box.rib', 'seal', TC.aluDark), [s, 0, 0]));
  out.push(face([[-0.006, y1 - 0.004, zF + 0.05], [0.006, y1 - 0.004, zF + 0.05], [0.006, y1 - 0.004, H - 0.06], [-0.006, y1 - 0.004, H - 0.06]], seam, neg(Y)));
  if (reefer) {
    P({ axis: 'y', profile: rect(-0.6 * hw, 0.6 * hw, zCab + 0.08, H - 0.08), from: y0, to: y0 + 0.3, r: 0.05, seg: 2, look: own('reefer', '#d7d9db', 'plate') });
    out.push(...tube([[0, y0 + 0.3, (zCab + H) / 2], [0, y0 + 0.315, (zCab + H) / 2]], Math.min(0.22, (H - zCab) / 3), { sides: 16, look: black('reefer.fan') }));
  }
}

// ── the medium-duty conventional ────────────────────────────────────────────────
function medium(cls, { words = [] } = {}) {
  const v = VEHICLES[cls], out = [], w = cityTruckWords(words), axles = cityTruckAxles(cls), hw = v.W / 2;
  const { anchors, yb, zf, yr, yT, r } = straightCab(out, cls, axles), y0 = yb - 0.15, zD = zf + 0.22;
  if (w.body === 'dump') dumpTub(out, { y0, y1: yT + 0.05, hw: hw - 0.03, zF: zD - 0.06, h: 0.65, tip: w.tipped ? (45 * Math.PI) / 180 : 0, zFrame: zf });
  else if (w.body === 'flatbed') dropDeck(out, { y0, y1: yT, hw: hw - 0.01, zD, h: 0.1 });
  else stakeBed(out, { y0, y1: yT, hw: hw - 0.005, zD, h: 1.1 });
  tail(out, { yT, hw: hw - 0.05, z: 0.6 });
  for (const s of [-1, 1]) flaps(anchors, s, [s * 0.95, yr - r - 0.12, 0.9]);
  return { faces: out.filter(Boolean), anchors, zones: { floor: zf, tub: { x: hw, y: [yT, yb], z: [0.4, 1.1] } }, wheelSet: rims(0.27, 0.25, { rim: '#cfd3d6' }) };
}

// ── the Asian cab-overs: the 2-ton and the 4-ton, and the beverage truck on the wide cab ──────────────────────
// (each cab's numbers: its half width, its floor, its roof, its depth; its frame's top, its deck's)
const CAB = Object.freeze({
  light: { hw: 0.82, z0: 1.0, zTop: 2.0, depth: 1.55, zf: 0.66, zD: 0.9 },
  wide: { hw: 1.21, z0: 1.38, zTop: 2.78, depth: 1.9, zf: 0.96, zD: 1.16 },
  beverage: { hw: 1.21, z0: 1.38, zTop: 2.78, depth: 1.9, zf: 0.96, zD: 1.0 },
});
function cabover(kind, fallback) {
  return function build(cls, { words = [] } = {}) {
    const v = VEHICLES[cls], K = CAB[kind], r = v.wheelRadius, axles = cityTruckAxles(cls), [yf, yr] = axles, yN = v.L / 2, yT = -v.L / 2, hw = v.W / 2, out = [];
    const w = cityTruckWords(words), body = w.body ?? fallback;
    chassis(out, { axles, yT, yN: yN - 0.3, r, hw: hw - 0.02, zf: K.zf, sideRails: kind !== 'light', rails: kind === 'light' ? [0.33, 0.4] : [0.4, 0.5], axleHalf: kind === 'light' ? 0.6 : 0.85 });
    const anchors = asianCab(out, { yN, hw: K.hw, z0: K.z0, zTop: K.zTop, yf, r, depth: K.depth });
    const yB0 = yN - K.depth - 0.1, y1 = yT + 0.02, bh = hw - 0.01;
    if (kind === 'beverage') bayBody(out, { y0: yB0, y1, hw: bh, zF: K.zD, H: v.H, n: 4, open: w.open });
    else if (body === 'wing') wingBody(out, { y0: yB0, y1, hw: bh, zF: K.zD, H: kind === 'light' ? 2.95 : v.H, open: w.open ? 1 : 0 });
    else if (body === 'box' || body === 'reefer') aluBox(out, { y0: yB0, y1, hw: bh, zF: K.zD, H: kind === 'light' ? 2.95 : v.H, reefer: body === 'reefer', zCab: K.zTop });
    else if (body === 'dump') dumpTub(out, { y0: yB0, y1, hw: bh - 0.02, zF: K.zD, h: 0.4, tip: w.tipped ? (50 * Math.PI) / 180 : 0, zFrame: K.zf });
    else {
      // (a deck and its drop sides; behind the cab a gate guard, or a crane over a shorter deck)
      const crane = body === 'crane', y0 = crane ? yB0 - 0.8 : yB0;
      dropDeck(out, { y0, y1, hw: bh - 0.03, zD: K.zD, h: kind === 'light' ? 0.38 : 0.45 });
      if (crane) knuckleCrane(out, { y: yB0 - 0.05, hw: bh, zFrame: K.zf, zTop: K.zTop + 0.2 });
      else gateGuard(out, { y: yB0, hw: bh - 0.04, zD: K.zD, zTop: K.zTop });
    }
    tail(out, { yT, hw: hw - 0.04, z: K.zf - 0.02 });
    for (const s of [-1, 1]) {
      out.push(...guard(yr, r, r + 0.06, 0.2, Math.PI - 0.2, ...xs(s, hw - 0.4, hw - 0.03), black('guard.rear')));
      flaps(anchors, s, [s * (v.track / 2), yr - r - 0.1, K.zf - 0.05]);
    }
    const wheelSet = kind === 'light' ? rims(0.19, 0.17) : rims(0.27, 0.24);
    return { faces: out.filter(Boolean), anchors, zones: { floor: K.zf, tub: { x: hw, y: [yT, yN], z: [0.3, K.zf + 0.2] } }, wheelSet };
  };
}

// ── the mini goods carrier ──────────────────────────────────────────────────────
function mini(cls, { words = [] } = {}) {
  const v = VEHICLES[cls], r = v.wheelRadius, axles = cityTruckAxles(cls), [yf, yr] = axles, yN = v.L / 2, yT = -v.L / 2, hw = v.W / 2, out = [];
  const P = (o) => out.push(...plate(o)), w = cityTruckWords(words), zD = 0.74, depth = 1.3;
  chassis(out, { axles, yT, yN: yN - 0.3, r, hw: hw - 0.02, zf: 0.62, sideRails: false, rails: [0.28, 0.34], axleHalf: 0.55 });
  const anchors = miniCab(out, { yN, hw: hw - 0.03, z0: 0.8, zTop: v.H - 0.02, yf, r, depth });
  // (its deck behind the cab, its fixed sides and headboard, its tailgate; a tilt over bows when covered)
  const y0 = yN - depth - 0.06;
  dropDeck(out, { y0, y1: yT + 0.02, hw: hw - 0.04, zD, h: 0.5 });
  P({ axis: 'y', profile: rect(-hw + 0.02, hw - 0.02, zD, zD + 0.75), from: y0 - 0.04, to: y0, r: 0.01, seg: 1, look: paint('headboard') });
  if (w.covered) {
    for (let y = y0 - 0.15; y > yT + 0.1; y -= 0.55) out.push(...tube([[-hw + 0.03, y, zD + 0.5], [-hw + 0.03, y, v.H - 0.25], [hw - 0.03, y, v.H - 0.25], [hw - 0.03, y, zD + 0.5]], 0.012, { sides: 4, look: dark('bow') }));
    P({ axis: 'y', profile: [[-hw, zD + 0.45], [hw, zD + 0.45], [hw, v.H - 0.2], [hw - 0.12, v.H - 0.12], [-hw + 0.12, v.H - 0.12], [-hw, v.H - 0.2]], from: yT + 0.04, to: y0 - 0.02, r: 0.03, seg: 1, look: M('tarp', 'canvas', TC.tarp) });
  }
  tail(out, { yT, hw: hw - 0.04, z: 0.6 });
  for (const s of [-1, 1]) {
    out.push(...guard(yr, r, r + 0.05, 0.2, Math.PI - 0.2, ...xs(s, hw - 0.3, hw - 0.02), black('guard.rear')));
    flaps(anchors, s, [s * (v.track / 2), yr - r - 0.08, 0.55]);
  }
  return { faces: out.filter(Boolean), anchors, zones: { floor: 0.62, tub: { x: hw, y: [yT, yN], z: [0.3, 0.75] } }, wheelSet: rims(0.15, 0.15, { dual: false }) };
}

// ── the cube van ────────────────────────────────────────────────────────────────
function cube(cls, { words = [] } = {}) {
  const v = VEHICLES[cls], r = v.wheelRadius, axles = cityTruckAxles(cls), [yf, yr] = axles, yN = v.L / 2, yT = -v.L / 2, hw = v.W / 2, out = [];
  const P = (o) => out.push(...plate(o)), w = cityTruckWords(words), hc = 1.0, zTop = 2.25, yb = yN - 2.15, zF = 0.95, H = v.H;
  // (its skin inside the width by its tape)
  chassis(out, { axles, yT, yN: yf + 0.5, r, hw: hw - 0.05, zf: 0.78, sideRails: false, rails: [0.36, 0.44], axleHalf: 0.75 });
  const anchors = vanCab(out, { yN, yb, hw: hc, zBelt: 1.3, zTop, yf, r });
  // (the box from behind the cab to the tail, and its attic out over the cab's roof; its posts, rails, tape and lamps)
  const skin = own('box', '#f0f0ec', 'plate');
  P({ axis: 'y', profile: rect(-hw, hw, zF, H), from: yT, to: yb - 0.04, r: 0.05, seg: 1, look: skin });
  P({ axis: 'x', profile: [[yb - 0.06, zTop + 0.06], [yb + 0.52, zTop + 0.06], [yb + 0.7, zTop + 0.3], [yb + 0.7, H - 0.12], [yb + 0.58, H], [yb - 0.06, H]], from: -hw, to: hw, r: 0.05, seg: 1, look: skin });
  for (const s of [-1, 1]) {
    for (const z of [zF, H - 0.08]) P({ axis: 'y', profile: rect(...xs(s, hw - 0.02, hw), z, z + 0.08), from: yT, to: yb - 0.04, r: 0.01, seg: 1, look: alu('box.rail') });
    out.push(...stripes({ o: [s * (hw - 0.003), s > 0 ? yT + 0.05 : yb - 0.1, zF + 0.1], u: s > 0 ? Y : neg(Y), v: Z, w: yb - yT - 0.15, h: 0.05, n: [s, 0, 0], colours: [CC.reflRed, CC.reflWhite], pitch: 0.3, part: 'tape' }));
    out.push(...guard(yr, r, r + 0.07, 0.2, Math.PI - 0.2, ...xs(s, hw - 0.42, hw - 0.02), black('guard.rear')));
    out.push(...lamp([s * (hw - 0.12), yT + 0.02, 0.9], neg(Y), 0.12, 0.22, 'tail', 'taillamp'));
    flaps(anchors, s, [s * (v.track / 2), yr - r - 0.1, 0.7]);
  }
  // (its roll-up rear door, up when unloading over a dark box; its rear step)
  const zHead = H - 0.18, zD = w.open ? zHead - 0.3 : zF + 0.02;
  if (w.open) out.push(face([[-hw + 0.08, yT - 0.004, zF + 0.02], [hw - 0.08, yT - 0.004, zF + 0.02], [hw - 0.08, yT - 0.004, zD], [-hw + 0.08, yT - 0.004, zD]], M('doorway', 'seal', '#141516'), neg(Y)));
  P({ axis: 'y', profile: rect(-hw + 0.08, hw - 0.08, zD, zHead), from: yT - 0.02, to: yT, look: own('door.rear', '#e4e5e2', 'plate') });
  for (let z = zD + 0.15; z < zHead - 0.04; z += 0.15) P({ axis: 'y', profile: rect(-hw + 0.09, hw - 0.09, z, z + 0.012), from: yT - 0.024, to: yT - 0.02, look: seam });
  P({ axis: 'z', profile: rect(-hw + 0.1, hw - 0.1, yT, yT + 0.3), from: 0.5, to: 0.58, r: 0.01, seg: 1, look: dark('step.rear') });
  return { faces: out.filter(Boolean), anchors, zones: { floor: 0.78, tub: { x: hw, y: [yT, yb], z: [0.35, 0.95] } }, wheelSet: rims(0.22, 0.2) };
}

// ── the jeepney ─────────────────────────────────────────────────────────────────
// (its stripes' colours, its own: what a livery leaves alone, as a body's chrome is)
const JEEP_STRIPES = Object.freeze(['#c8372d', '#f2c230', '#2f6aa8']);
function jeepney(cls) {
  const v = VEHICLES[cls], r = v.wheelRadius, axles = cityTruckAxles(cls), [yf, yr] = axles, yN = v.L / 2 - 0.01, yT = -v.L / 2 + 0.18, hw = v.W / 2 - 0.05, out = [];
  const P = (o) => out.push(...plate(o)), ch = (part) => M(part, 'alloy', '#cfd3d6');
  // its numbers: the grille's face, the cowl, the cab's back; the hood's half width and top; the fenders' top; the body's
  // floor, belt, window head and roof
  const yG = yN - 0.2, yC = yf - 0.45, yB = yC - 0.85, hh = 0.5, zH = 1.3, zFd = r * 2 + 0.08, zF = 0.82, zBelt = 1.32, zHead = 1.95, zR = v.H - 0.24;
  chassis(out, { axles, yT, yN: yN - 0.25, r, hw: hw - 0.25, zf: 0.62, sideRails: false, rails: [0.36, 0.44], axleHalf: 0.72 });
  // (the bonnet between its fenders, its top falling a little to the grille; the grille's chrome surround and its slots)
  P({ axis: 'x', profile: [[yC, 0.62], [yG, 0.62], [yG, zH - 0.08], [yG - 0.08, zH - 0.04], [yC, zH]], from: -hh, to: hh, r: 0.05, seg: 2, look: paint('bonnet') });
  P({ axis: 'y', profile: rect(-hh + 0.02, hh - 0.02, 0.64, zH - 0.1), from: yG - 0.01, to: yG + 0.03, r: 0.02, seg: 1, look: ch('grille.surround') });
  P({ axis: 'y', profile: rect(-hh + 0.07, hh - 0.07, 0.69, zH - 0.15), from: yG + 0.03, to: yG + 0.035, look: black('grille') });
  for (let k = 0; k < 9; k++) { const x = -hh + 0.1 + ((2 * hh - 0.2) * (k + 0.5)) / 9; P({ axis: 'y', profile: rect(x - 0.018, x + 0.018, 0.7, zH - 0.16), from: yG + 0.035, to: yG + 0.06, r: 0.006, seg: 1, look: ch('grille.slot') }); }
  // (its ornaments: a chrome horse's post on the bonnet's nose, an antenna at each fender's front)
  P({ axis: 'z', profile: rect(-0.04, 0.04, yG - 0.2, yG - 0.06), from: zH - 0.04, to: zH + 0.02, look: ch('ornament.base') });
  P({ axis: 'x', profile: [[yG - 0.18, zH + 0.02], [yG - 0.08, zH + 0.02], [yG - 0.04, zH + 0.16], [yG - 0.1, zH + 0.26], [yG - 0.16, zH + 0.18]], from: -0.025, to: 0.025, r: 0.008, seg: 1, look: ch('ornament') });
  for (const s of [-1, 1]) {
    // (a flat-topped fender: its top, its apron down ahead of the wheel, its arch over it; a round lamp in its face)
    const [x0, x1] = xs(s, hh + 0.02, hw - 0.02);
    P({ axis: 'z', profile: rect(x0, x1, yf - r - 0.25, yG - 0.02), from: zFd - 0.03, to: zFd, r: 0.01, seg: 1, look: paint('fender') });
    P({ axis: 'x', profile: [[yf + r * 0.75, 0.62], [yG - 0.02, 0.62], [yG - 0.02, zFd], [yf + r * 0.4, zFd]], from: x0, to: x1, r: 0.02, seg: 1, look: paint('fender.apron') });
    out.push(...guard(yf, r, r + 0.06, 0.15, Math.PI - 0.2, x0, x1, paint('fender.arch')));
    const lx = s * (hh + (hw - hh) / 2), ly = yG - 0.12, lz = zFd + 0.13;
    out.push(...tube([[lx, ly - 0.12, lz], [lx, ly + 0.03, lz]], 0.11, { sides: 16, look: ch('lamp.ring') }));
    out.push(...tube([[lx, ly + 0.03, lz], [lx, ly + 0.035, lz]], 0.088, { sides: 16, look: M('headlamp', 'lamp', C.lamp) }));
    out.push(...lamp([s * (hw - 0.06), yG - 0.03, zFd - 0.06], Y, 0.08, 0.05, 'marker', 'indicator'));
    out.push(...tube([[s * (hw - 0.05), yG - 0.1, zFd], [s * (hw - 0.05), yG - 0.1, zFd + 1.05]], 0.006, { sides: 4, look: ch('antenna') }));
  }
  // (the bumper across the front, wider than the bonnet, its over-riders)
  P({ axis: 'y', profile: rect(-hw, hw, 0.42, 0.6), from: yN - 0.1, to: yN, r: 0.03, seg: 2, look: ch('bumper') });
  for (const s of [-1, 1]) P({ axis: 'y', profile: rect(...xs(s, 0.32, 0.4), 0.4, 0.78), from: yN - 0.1, to: yN, r: 0.015, seg: 1, look: ch('bumper.guard') });
  // (the cowl across the body's width, its split screen on its frame, the route board over it under the roof's visor)
  P({ axis: 'y', profile: rect(-hw, hw, zF - 0.1, zH + 0.06), from: yC - 0.06, to: yC, r: 0.02, seg: 1, look: paint('cowl') });
  for (const s of [-1, 1]) rake(out, [yC - 0.02, zH + 0.08], [yC - 0.1, zHead - 0.03], ...xs(s, 0.04, hw - 0.08), 0.0, 1.0);
  for (const x of [-hw + 0.04, -0.02, hw - 0.08]) P({ axis: 'x', profile: [[yC - 0.06, zH + 0.06], [yC, zH + 0.06], [yC - 0.08, zHead], [yC - 0.14, zHead]], from: x, to: x + 0.06, look: ch('screen.frame') });
  P({ axis: 'y', profile: rect(-hw + 0.08, hw - 0.08, zHead + 0.01, zR - 0.02), from: yC - 0.16, to: yC - 0.08, r: 0.01, seg: 1, look: own('route.board', '#f4f2ea', 'plate') });
  // (the body: its floor; down each side its skirt (round the rear wheel), its panel to the belt, the pillars between its
  // open windows, its header to the roof; the driver's side open at the cab)
  P({ axis: 'z', profile: rect(-hw + 0.02, hw - 0.02, yT + 0.02, yC - 0.06), from: zF - 0.05, to: zF, look: M('floor', 'plate', '#4b4d4f') });
  for (const s of [-1, 1]) {
    const [a, b] = xs(s, hw - 0.04, hw), sx = s * (hw + 0.004);
    for (const [y0, y1] of [[yr + r + 0.1, yB - 0.02], [yT, yr - r - 0.1]]) P({ axis: 'x', profile: rect(y0, y1, 0.5, zF), from: a, to: b, look: paint('skirt') });
    out.push(...guard(yr, r, r + 0.08, 0.1, Math.PI - 0.1, a - s * 0.06, b, paint('arch.rear')));
    P({ axis: 'x', profile: rect(yT, yB, zF, zBelt), from: a, to: b, r: 0.01, seg: 1, look: paint('side') });
    P({ axis: 'x', profile: rect(yB, yC - 0.06, zF, zBelt - 0.25), from: a, to: b, r: 0.01, seg: 1, look: paint('cab.side') });
    P({ axis: 'x', profile: rect(yT, yC - 0.06, zHead, zR), from: a, to: b, r: 0.01, seg: 1, look: paint('header') });
    const n = 7, w = (yB - 0.1 - (yT + 0.15)) / n;
    for (let k = 0; k <= n; k++) { const y = yT + 0.15 + w * k; P({ axis: 'x', profile: rect(y - 0.05, y + 0.05, zBelt, zHead), from: a, to: b, look: paint('pillar') }); }
    P({ axis: 'x', profile: rect(yB - 0.05, yB + 0.05, zBelt - 0.25, zHead), from: a, to: b, look: paint('pillar.cab') });
    // (its chrome mouldings at the belt and the floor, its stripes between them)
    for (const z of [zBelt - 0.02, zF + 0.02]) P({ axis: 'x', profile: rect(yT + 0.02, yC - 0.08, z - 0.02, z + 0.02), from: s * (hw - 0.01), to: s * (hw + 0.025), r: 0.008, seg: 1, look: ch('moulding') });
    JEEP_STRIPES.forEach((c, i) => out.push(face([[sx, yT + 0.1, zF + 0.1 + 0.07 * i], [sx, yB - 0.1, zF + 0.1 + 0.07 * i], [sx, yB - 0.1, zF + 0.15 + 0.07 * i], [sx, yT + 0.1, zF + 0.15 + 0.07 * i]], own(`stripe.${i}`, c, 'plate'), [s, 0, 0])));
    out.push(face([[sx, yT + 0.1, zHead + 0.05], [sx, yC - 0.2, zHead + 0.05], [sx, yC - 0.2, zR - 0.05], [sx, yT + 0.1, zR - 0.05]], own('header.panel', JEEP_STRIPES[1], 'plate'), [s, 0, 0]));
    // (its benches along the walls inside, their backs against them)
    P({ axis: 'z', profile: rect(...xs(s, hw - 0.42, hw - 0.05), yT + 0.25, yB - 0.1), from: zF + 0.36, to: zF + 0.44, r: 0.02, seg: 1, look: M('bench', 'rubber', C.seat) });
    P({ axis: 'x', profile: rect(yT + 0.25, yB - 0.1, zF + 0.5, zBelt - 0.04), from: s * (hw - 0.12), to: s * (hw - 0.05), r: 0.02, seg: 1, look: M('bench.back', 'rubber', C.seat) });
    P({ axis: 'x', profile: rect(yT + 0.25, yB - 0.1, zF, zF + 0.36), from: s * (hw - 0.42), to: s * (hw - 0.38), look: paint('bench.front') });
    // (the driver's seat and the wheel at the cab)
  }
  P({ axis: 'y', profile: rect(-hw + 0.1, -0.05, zF, zF + 0.42), from: yB - 0.05, to: yB + 0.45, r: 0.03, seg: 1, look: M('seat.driver', 'rubber', C.seat) });
  P({ axis: 'y', profile: rect(-hw + 0.1, -0.05, zF + 0.42, zBelt + 0.1), from: yB - 0.05, to: yB + 0.05, r: 0.03, seg: 1, look: M('seat.driver.back', 'rubber', C.seat) });
  out.push(...tube(Array.from({ length: 13 }, (_, k) => { const a = (2 * Math.PI * k) / 12; return [-hw / 2 + 0.18 * Math.cos(a), yC - 0.35 + 0.05 * Math.sin(a), zH + 0.05 + 0.17 * Math.sin(a)]; }), 0.015, { sides: 6, caps: false, look: black('wheel.steering') }));
  // (the roof the body's length, a little proud of its sides, its crown; its rails; its visor over the screen and its lamps)
  P({ axis: 'y', profile: [[-hw - 0.05, zR], [hw + 0.05, zR], [hw + 0.05, zR + 0.06], [hw - 0.2, zR + 0.13], [-hw + 0.2, zR + 0.13], [-hw - 0.05, zR + 0.06]], from: yT - 0.05, to: yC + 0.12, r: 0.02, seg: 1, look: paint('roof') });
  for (const s of [-1, 1]) {
    out.push(...tube([[s * (hw - 0.05), yT + 0.1, zR + 0.12], [s * (hw - 0.05), yT + 0.1, zR + 0.22], [s * (hw - 0.05), yC - 0.05, zR + 0.22], [s * (hw - 0.05), yC - 0.05, zR + 0.12]], 0.018, { sides: 6, look: ch('roof.rail') }));
    for (let k = 0; k < 3; k++) out.push(...lamp([s * (0.2 + 0.25 * k), yC + 0.12, zR + 0.04], Y, 0.1, 0.05, 'marker', 'roof.marker'));
  }
  // (its back: the walls either side of the doorway, its header; the step and its grab rails; its lamps)
  const dw = 0.36;
  for (const s of [-1, 1]) {
    P({ axis: 'y', profile: rect(...xs(s, dw, hw), 0.5, zR), from: yT, to: yT + 0.04, r: 0.01, seg: 1, look: paint('back') });
    out.push(...tube([[s * (dw + 0.04), yT - 0.05, zF + 0.1], [s * (dw + 0.04), yT - 0.05, zHead - 0.1]], 0.018, { sides: 8, look: ch('grab.rail') }));
    out.push(...lamp([s * (hw - 0.18), yT - 0.003, zF + 0.05], neg(Y), 0.18, 0.12, 'tail', 'taillamp'));
    out.push(...stripes({ o: [s > 0 ? dw + 0.02 : -hw + 0.04, yT - 0.002, zF + 0.25], u: X, v: Z, w: hw - dw - 0.06, h: 0.2, n: neg(Y), colours: JEEP_STRIPES, pitch: 0.12, part: 'back.stripe' }));
  }
  P({ axis: 'y', profile: rect(-dw, dw, zHead, zR), from: yT, to: yT + 0.04, r: 0.01, seg: 1, look: paint('back.header') });
  P({ axis: 'z', profile: rect(-dw - 0.05, dw + 0.05, yT - 0.17, yT + 0.02), from: 0.4, to: 0.45, r: 0.01, seg: 1, look: ch('step') });
  const anchors = [-1, 1].flatMap((s) => {
    const Ls = s < 0 ? 'L' : 'R', sd = s < 0 ? neg(X) : X;
    return [
      { id: `post.${Ls}`, kind: 'post', at: [s * hw, yC - 0.05, zBelt + 0.05], out: sd, up: Z },
      { id: `flap.${Ls}`, kind: 'flap', at: [s * (v.track / 2), yr - r - 0.12, 0.55], out: neg(Y), up: Z },
    ];
  });
  return { faces: out.filter(Boolean), anchors, zones: { floor: zF, tub: { x: hw, y: [yT, yN], z: [0.3, zF] } }, wheelSet: rims(0.2, 0.2, { dual: false, rim: '#d8dadc' }) };
}

// ── the angkot ──────────────────────────────────────────────────────────────────
function angkot(cls) {
  const v = VEHICLES[cls], r = v.wheelRadius, axles = cityTruckAxles(cls), [yf, yr] = axles, yN = v.L / 2 - 0.03, yT = -v.L / 2 + 0.05, hw = v.W / 2 - 0.006, out = [];
  const P = (o) => out.push(...plate(o)), ch = (part) => M(part, 'alloy', '#cfd3d6');
  // its numbers: its belt and its roof; its screen's foot and head; its cab door; its doorway (kerbside, the left: it
  // drives on the left), its floor
  const zB = 1.02, zTop = v.H - 0.02, zS0 = zB + 0.02, zS1 = zTop - 0.1, yS1 = yN - 0.62, yd0 = yN - 0.5, yd1 = yN - 1.4, yw0 = yd1 - 0.06, yw1 = yd1 - 1.0, zF = 0.52;
  chassis(out, { axles, yT, yN: yN - 0.3, r, hw: hw - 0.06, zf: 0.42, sideRails: false, rails: [0.28, 0.34], axleHalf: 0.55 });
  out.push(...slab({
    side: [[yT, 0.36], [yN - 0.05, 0.36], [yN, 0.5], [yN - 0.02, zS0], [yS1, zS1], [yS1 - 0.12, zTop], [yT + 0.06, zTop], [yT, zTop - 0.08]],
    front: [[-hw, 0.36], [hw, 0.36], [hw, zTop - 0.16], [hw - 0.12, zTop], [-hw + 0.12, zTop], [-hw, zTop - 0.16]],
    plan: [[-hw, yT], [hw, yT], [hw, yN - 0.25], [hw - 0.16, yN], [-hw + 0.16, yN], [-hw, yN - 0.25]],
    chamfer: 0.05, crease: 8, look: () => paint('body'),
  }));
  // (its face: the screen, the small grille and its lamps, the bumper; its route board over the screen)
  rake(out, [yN - 0.02, zS0], [yS1, zS1], -hw + 0.1, hw - 0.1, 0.04, 0.95);
  P({ axis: 'y', profile: rect(-0.42, 0.42, 0.62, 0.8), from: yN - 0.01, to: yN + 0.006, look: black('grille') });
  P({ axis: 'y', profile: rect(-hw + 0.02, hw - 0.02, 0.32, 0.5), from: yN - 0.08, to: yN + 0.02, r: 0.03, seg: 1, look: M('bumper', 'plate', TC.bumper) });
  P({ axis: 'y', profile: rect(-0.5, 0.5, zS1 - 0.12, zS1 - 0.01), from: yS1 + 0.07, to: yS1 + 0.1, look: own('route.board', '#f4f2ea', 'plate') });
  for (const s of [-1, 1]) {
    out.push(...lamp([s * (hw - 0.22), yN + 0.002, 0.74], Y, 0.24, 0.13, 'lamp', 'headlamp'));
    out.push(...lamp([s * (hw - 0.05), yN - 0.1, 0.62], [s, 0, 0], 0.08, 0.08, 'marker', 'indicator'));
    for (const y of [yf, yr]) out.push(...guard(y, r, r + 0.05, 0.2, Math.PI - 0.2, ...xs(s, hw - 0.26, hw + 0.004), black('arch')));
    // (its cab door and its glass; a band of windows behind; on the kerbside its doorway open, dark, over its step)
    const x = s * (hw + 0.004);
    outline(out, s, x, [yd1, yd0], [0.42, zTop - 0.08]);
    sideFace(out, s, x + s * 0.001, [yd1 + 0.07, Math.min(yd0 - 0.06, yS1 + 0.2)], [zB + 0.06, zS1 - 0.04], glass);
    const panes = s < 0 ? [[yT + 0.18, yw1 - 0.08]] : [[yT + 0.18, (yT + yw0) / 2 - 0.04], [(yT + yw0) / 2 + 0.04, yw0]];
    for (const [a, b] of panes) if (b - a > 0.2) sideFace(out, s, x + s * 0.001, [a, b], [zB + 0.06, zS1 - 0.04], glass);
    out.push(face([[x + s * 0.001, yT + 0.08, 0.74], [x + s * 0.001, yd0 - 0.1, 0.74], [x + s * 0.001, yd0 - 0.1, 0.84], [x + s * 0.001, yT + 0.08, 0.84]], own('stripe', '#f2efe6', 'plate'), [s, 0, 0]));
  }
  // (the doorway: its dark opening cut through the stripe, its benches inside along the walls, its step and grab rail)
  out.push(face([[-hw - 0.006, yw0, 0.44], [-hw - 0.006, yw1, 0.44], [-hw - 0.006, yw1, zTop - 0.1], [-hw - 0.006, yw0, zTop - 0.1]], M('doorway', 'seal', '#141516'), neg(X)));
  P({ axis: 'z', profile: rect(-hw + 0.01, -hw + 0.2, yw1 + 0.05, yw0 - 0.05), from: 0.3, to: 0.34, r: 0.01, seg: 1, look: ch('step') });
  out.push(...tube([[-hw + 0.04, yw0 - 0.04, zF + 0.15], [-hw + 0.04, yw0 - 0.04, zTop - 0.2]], 0.016, { sides: 8, look: ch('grab.rail') }));
  for (const s of [-1, 1]) P({ axis: 'z', profile: rect(...xs(s, hw - 0.42, hw - 0.06), yT + 0.2, yw0 - 0.04), from: zF + 0.32, to: zF + 0.4, r: 0.02, seg: 1, look: M('bench', 'rubber', C.seat) });
  // (its back: the rear door's window, its lamps, its bumper)
  P({ axis: 'y', profile: rect(-hw + 0.2, hw - 0.2, zB + 0.08, zS1 - 0.04), from: yT - 0.006, to: yT + 0.004, look: M('glass.rear', 'glass', '#2a3640') });
  for (const s of [-1, 1]) out.push(...lamp([s * (hw - 0.12), yT - 0.003, 0.8], neg(Y), 0.12, 0.26, 'tail', 'taillamp'));
  P({ axis: 'y', profile: rect(-hw + 0.02, hw - 0.02, 0.32, 0.48), from: yT - 0.06, to: yT + 0.02, r: 0.03, seg: 1, look: M('bumper.rear', 'plate', TC.bumper) });
  const anchors = [-1, 1].map((s) => ({ id: `post.${s < 0 ? 'L' : 'R'}`, kind: 'post', at: [s * hw, yS1 + 0.2, zS0 + 0.05], out: s < 0 ? neg(X) : X, up: Z }));
  return { faces: out.filter(Boolean), anchors, zones: { floor: zF, tub: { x: hw, y: [yT, yN], z: [0.3, zF] } }, wheelSet: rims(0.15, 0.15, { dual: false }) };
}

export const CITY_TRUCK_BODIES = Object.freeze({ medium, light: cabover('light', 'flatbed'), wide: cabover('wide', 'wing'), mini, cube, beverage: cabover('beverage', 'bays'), jeepney, angkot });

const MIRRORS = [['post.L', 'mirror'], ['post.R', 'mirror']];
const FLAPS = [['flap.L', 'mudFlap', { drop: 0.45 }], ['flap.R', 'mudFlap', { drop: 0.45 }]];
/** Each city truck's kit (mil-fittings.js cards on its anchors). */
export const CITY_TRUCK_KITS = Object.freeze(Object.fromEntries(Object.values(CITY_TRUCK_CLASSES).map((k) => [k, Object.freeze([...MIRRORS, ...(k === 'mini' || k === 'angkot' ? [] : FLAPS)])])));

const mono = (c) => Object.freeze({ pattern: 'mono', colours: Object.freeze([c]), marks: Object.freeze({ emblem: false }) });
/** Each city truck's plain livery: its cab's paint. */
export const CITY_TRUCK_LIVERY = Object.freeze({ medium: mono('#9e3b26'), light: mono('#eceae4'), wide: mono('#e9e8e2'), mini: mono('#2c5d9e'), cube: mono('#ecebe6'), beverage: mono('#1f5f8b'), jeepney: mono('#c9ccce'), angkot: mono('#2f6aa8') });

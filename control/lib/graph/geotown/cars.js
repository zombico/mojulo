/**
 * THE TOWN'S CARS — the cars a geotown parks (at its kerbs, on its pads and drives, in its lots and forecourts) are the
 * vehicle registry's family cars (vehicle-registry/roster.js), each read through its row to its car shelf card
 * (car-shelf/car-library.js) and compiled realistic (car-shelf/car-figure.js compileCar), once a model. A town draws
 * hundreds, so a model is one REPEAT (the page instances it): its painted body baked pale and TINTED per car by its
 * paint, its trim (glass, tyres, wheels, lamps, chrome, seals) one more repeat on the same transforms, untinted.
 *
 *   TOWN_CARS                       a town's fleet when its pattern names none: registry words and their weights
 *   townFleet(words?)               → [{ word, vehicle, card, weight }]: each word read through the registry (a word that
 *                                     is no family car the car shelf builds throws, naming why)
 *   carModel(key)                   → { card, L, W, H, roof: { y, z }, paint: faces, trim: faces }, memoized: vehicle space
 *                                     (+y its nose, z up from the ground under its tyres, its middle at the origin); `key`
 *                                     a car shelf card, or `loft:<class>` a realistic loft (a bus, a van, a box truck, a
 *                                     pickup: car-designer/realistic.js) its paint split from its trim the same way;
 *                                     `loft:<class>|<brief>` under its brief's words (a semi's trailer: `|tanker`). A
 *                                     hull-kit class's (road-military.js: a hauler, a city truck, a civic body) compiled
 *                                     in a pale livery: its own paint takes the tint, its bands and its trim its own;
 *                                     `cycle:<archetype>` a cycle shelf machine (a tuk-tuk, a tricycle taxi) off its stand,
 *                                     its palette's paint the tint's
 *   ROOF_EXTRAS                     what a vehicle may carry on its roof (a light bar, a beacon, a taxi's sign)
 *   pickCar(fleet, R)               → one of the fleet by its weight (one die)
 *   parkCar(list, { x, y, z, heading, paint, model, extra? })   a car placed (heading 0: its nose along +y; radians
 *                                     about +z); `extra` one of ROOF_EXTRAS on its roof
 *   carRepeats(list, { group?, pool? }) → repeats: two a model parked (its paint tinted, its trim), and its roof extras';
 *                                     `pool` the models a moving traffic instances (keyed for the flow channel)
 *   CAR_PAINT_HEX                   the paints the town's cars are tinted by
 *
 * Pure and deterministic: the compile is the car shelf's, at its own seed.
 */
import { parkable } from '../vehicle-registry/parked.js';
import { handlesOf } from '../vehicle-registry/roster.js';
import { compileCar } from '../car-shelf/car-figure.js';
import { bakeForm } from '../car-designer/road-form.js';
import { cutPlane } from '../car-designer/road-glass.js';
import { compileRealistic } from '../car-designer/realistic.js';
import { rollVehicleSheet } from '../car-designer/sheet.js';
import { MILITARY_CLASSES } from '../car-designer/road-military.js';
import { refuseGate } from '../car-designer/road-civic-works.js';
import { assembleMachine } from '../construction-shelf/index.js';
import { assembleCycle } from '../cycle-shelf/index.js';
import { lowerAssemblerFaces } from '../worlds/workbench-assembler.js';

const r4 = (v) => Math.round(v * 1e4) / 1e4 + 0;
// the family cars a town keeps, as people say them, and how often each is parked
export const TOWN_CARS = Object.freeze({ sedan: 3, hatchback: 3, crossover: 3, suv: 2, estate: 1, minivan: 1, supermini: 2 });
// a parked car's paint (yards.js CAR_PAINTS, the town's own): tinted over the pale body
export const CAR_PAINT_HEX = Object.freeze(['#8a2a2a', '#2a3f6a', '#d8d6d0', '#3a3d42', '#6a6f75', '#2f5a3a', '#c9b48a']);
const PALE = '#ffffff';
const HULL_PALE = Object.freeze({ pattern: 'mono', colours: Object.freeze([PALE]), marks: Object.freeze({ emblem: false }) });
const lin = (h) => [1, 3, 5].map((k) => { const c = parseInt(h.slice(k, k + 2), 16) / 255; return r4(c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); });
const TINTS = new Map(CAR_PAINT_HEX.map((h) => [h, lin(h)]));

/** A fleet's words read through the registry to their cards. */
export function townFleet(words = TOWN_CARS) {
  return Object.entries(words).map(([word, weight]) => {
    const p = parkable(word, `cars '${word}'`), card = p.car ?? (handlesOf(p.vehicle).car ?? [])[0];
    if (!card) throw new Error(`cars: the ${p.vehicle} is no car the car shelf builds; a town parks its family cars (a sedan, a hatchback, an estate …)`);
    if (!(typeof weight === 'number' && weight > 0)) throw new Error(`cars.${word} is how often it is parked, a number over 0`);
    return { word, vehicle: p.vehicle, card, weight };
  });
}

const MODELS = new Map();
// a workbench assembly drawn coarse: its sweeps in six sides and every third station of a long path, its lathes in ten
const thin = (p) => (p.length > 8 ? p.filter((_, i) => i % 3 === 0 || i === p.length - 1) : p);
const coarsen = (M) => ({ ...M, items: M.items.map((it) => { const s = it.source; return { ...it, source: { ...s,
  ...(s.lathes ? { lathes: s.lathes.map((l) => ({ ...l, samples: Math.min(l.samples ?? 10, 10) })) } : {}),
  ...(s.sweeps ? { sweeps: s.sweeps.map((w) => ({ ...w, sides: Math.min(w.sides ?? 6, 6), path: thin(w.path) })) } : {}) } }; }) });
/** A model compiled once (a card, or a loft by its class): its paint faces pale (the tint paints them) and the rest as
 *  they are, baked under the studio's light, its wheels on their hubs; its roof where an extra stands (a car's top, a
 *  truck's or a van's cab's: the front third's). */
export function carModel(card, { coarse = false } = {}) {
  const key = coarse ? `${card}~coarse` : card;
  let m = MODELS.get(key);
  if (m) return m;
  // (a SITE'S MACHINE, `site:<archetype>` (a mixer, a tipper, a loader, an excavator): the construction shelf's assembly
  // at rest, as a city's site draws it, its colours its own: all trim, nothing tinted; its nose along +y as a car's)
  if (card.startsWith('site:')) {
    const trim = lowerAssemblerFaces(assembleMachine(card.slice(5), { laws: false }).manifest), cs = trim.flatMap((f) => f.corners);
    const xs = cs.map((q) => q[0]), ys = cs.map((q) => q[1]), zs = cs.map((q) => q[2]), top = cs.reduce((a, q) => (q[2] > a[2] ? q : a), cs[0]);
    m = Object.freeze({ card, L: r4(Math.max(...ys) - Math.min(...ys)), W: r4(Math.max(...xs) - Math.min(...xs)), H: r4(Math.max(...zs)), roof: { y: r4(top[1]), z: r4(top[2]) }, paint: [], trim });
    MODELS.set(key, m);
    if (MODELS.size > 32) MODELS.delete(MODELS.keys().next().value);
    return m;
  }
  // (a CYCLE SHELF MACHINE, `cycle:<archetype>` (a tuk-tuk, a tricycle taxi): assembled off its stand, centred on its
  // footprint, its nose along +y as a car's; its paint the faces that change when its palette's paint does (lowered
  // twice, the same faces in the same order), pale for the tint, the rest its own)
  if (card.startsWith('cycle:')) {
    // (`coarse`, a machine parked by the hundred (a town's scooters): its tubes and rings drawn in fewer sides and stations,
    // its shape the same, about a car's faces rather than a hero's)
    const lower = (paint) => { const M = assembleCycle(card.slice(6), { pose: { stand: 'up' }, colors: { paint } }).manifest; return lowerAssemblerFaces(coarse ? coarsen(M) : M); };
    const A = lower(PALE), B = lower('#000000'), cs = A.flatMap((f) => f.corners);
    const lo = [0, 1].map((k) => Math.min(...cs.map((q) => q[k]))), hi = [0, 1].map((k) => Math.max(...cs.map((q) => q[k]))), d = [0, 1].map((k) => (lo[k] + hi[k]) / 2);
    const mv = (f) => ({ ...f, corners: f.corners.map(([x, y, z]) => [x - d[0], y - d[1], z]) }), H = Math.max(...cs.map((q) => q[2]));
    const top = cs.reduce((a, q) => (q[2] > a[2] ? q : a), cs[0]);
    m = Object.freeze({ card, L: r4(hi[1] - lo[1]), W: r4(hi[0] - lo[0]), H: r4(H), roof: { y: r4(top[1] - d[1]), z: r4(top[2]) },
      paint: A.filter((f, i) => f.fill !== B[i].fill).map(mv), trim: A.filter((f, i) => f.fill === B[i].fill).map(mv) });
    MODELS.set(key, m);
    if (MODELS.size > 32) MODELS.delete(MODELS.keys().next().value);
    return m;
  }
  const loft = card.startsWith('loft:'), [cls, brief = ''] = loft ? card.slice(5).split('|') : [];
  // (a hull-kit body in a pale mono livery: its paint is the faces that wear it)
  const hull = loft && !!MILITARY_CLASSES[cls];
  const c = loft ? compileRealistic(rollVehicleSheet({ brief, facets: { pole: 'realistic', class: cls, ...(!brief && ['pickup', 'van'].includes(cls) ? { wear: 'used' } : {}) }, seed: 1 }), { form: true, ...(hull ? { livery: HULL_PALE } : {}) }) : compileCar(card, { form: true });
  const body = c.form.root, wheels = Object.entries(c.form).filter(([b]) => b !== 'root').flatMap(([, fs]) => fs);
  const painted = (f) => f.material === 'paint' || (hull && f.material === 'milPaint' && f.albedo === PALE);
  const paint = bakeForm(body.filter(painted).map((f) => ({ ...f, albedo: PALE, cornerAlbedo: undefined })));
  const trim = bakeForm([...body.filter((f) => !painted(f)), ...wheels]);
  // (its width its body's: a hull-kit body's fittings, its mirrors on their arms, stand off it as a car's do not)
  const cs = body.flatMap((f) => f.corners), ws = body.filter((f) => !f.fitting).flatMap((f) => f.corners.map((q) => q[0]));
  const ys = cs.map((q) => q[1]), L = Math.max(...ys) - Math.min(...ys), W = Math.max(...ws) - Math.min(...ws), H = Math.max(...cs.map((q) => q[2]));
  // (its front third's: the nose found once, not once a corner, a rig's tens of thousands of them)
  const nose = Math.max(...ys), front = loft ? cs.filter((q) => q[1] > nose - L / 3) : cs, top = front.reduce((a, q) => (q[2] > a[2] ? q : a), front[0]);
  // (its WHEELS' hubs, each wheel's own centre, its radius and the side it faces out to, read off its wheel parts: where a
  // spinning hubcap is set on a car the page moves, channels/hub-disc.js)
  const hubs = Object.values(Object.fromEntries(Object.entries(c.form).filter(([b]) => b !== 'root'))).map((fs) => {
    const P = fs.flatMap((f) => f.corners), lo = [0, 1, 2].map((k) => Math.min(...P.map((q) => q[k]))), hi = [0, 1, 2].map((k) => Math.max(...P.map((q) => q[k])));
    const at = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2), side = at[0] >= 0 ? 1 : -1;
    return { at: [r4(side > 0 ? hi[0] : lo[0]), r4(at[1]), r4(at[2])], r: r4((hi[2] - lo[2]) / 2), side };
  }).filter((h) => h.r > 0.05);
  // (a body with a MOVING PART, a refuse truck's tailgate, car-designer/road-civic-works.js refuseGate: its body baked
  // without it, the tailgate about its hinge at its origin, for a page that swings it: scene/channels/cab-pool.js `gate`.
  // Its whole `paint` and `trim` as they were)
  const G = loft ? refuseGate(cls) : null;
  let gate = null;
  if (G) {
    const inG = (f) => G.parts.includes(f.part), pale = (f) => ({ ...f, albedo: PALE, cornerAlbedo: undefined });
    const at = ([py, pz]) => (f) => ({ ...f, corners: f.corners.map(([x, y, z]) => [x, y - py, z - pz]) }), rest = body.filter((f) => !inG(f)), swung = body.filter(inG);
    gate = Object.freeze({ bodyPaint: bakeForm(rest.filter(painted).map(pale)), bodyTrim: bakeForm([...rest.filter((f) => !painted(f)), ...wheels]),
      gatePaint: bakeForm(swung.filter(painted).map(pale).map(at(G.pivot))), gateTrim: bakeForm(swung.filter((f) => !painted(f)).map(at(G.pivot))),
      pivot: G.pivot.map(r4), tip: r4(G.tip - G.closed) });
  }
  m = Object.freeze({ card, L: r4(L), W: r4(W), H: r4(H), roof: { y: r4(top[1]), z: r4(top[2]) }, paint, trim, hubs, ...(gate ? { gate } : {}) });
  MODELS.set(key, m);
  // (a metro's whole fleet, its trucks and rigs among them, kept: a model evicted is compiled again)
  if (MODELS.size > 32) MODELS.delete(MODELS.keys().next().value);
  return m;
}

/** One car of the fleet, by its weight. */
export function pickCar(fleet, R) {
  const sum = fleet.reduce((a, f) => a + f.weight, 0);
  let t = R() * sum;
  for (const f of fleet) { t -= f.weight; if (t <= 0) return f.card; }
  return fleet[fleet.length - 1].card;
}

/** A car parked: where, which way its nose (radians about +z, 0 along +y), its paint, its model (a card), its roof's
 *  extra. */
export function parkCar(list, { x, y, z, heading = 0, paint, model, extra = null }) {
  list.push({ pos: [r4(x), r4(y), r4(z)], rotZ: r4(heading), paint, model, ...(extra ? { extra } : {}) });
}

// ── what a vehicle carries on its roof: a light bar (red and blue, or red), an amber beacon, a taxi's lit sign ──
const SHADE = { up: 1, side: 0.78, down: 0.5 };
const tone = (hex, k) => `#${[1, 3, 5].map((i) => Math.round(Math.min(255, parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('')}`;
const boxAt = ([x0, x1], [y0, y1], [z0, z1], hex) => [
  { corners: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], fill: tone(hex, SHADE.up) },
  { corners: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], fill: tone(hex, SHADE.side) }, { corners: [[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], fill: tone(hex, SHADE.side) },
  { corners: [[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], fill: tone(hex, SHADE.side) }, { corners: [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], fill: tone(hex, SHADE.side) },
];
export const ROOF_EXTRAS = Object.freeze({
  'lightbar-rb': (y, z) => [
    ...boxAt([-0.61, 0.61], [y - 0.115, y + 0.115], [z, z + 0.035], '#262a31'),
    ...[-1, 1].flatMap((s) => [
      ...boxAt([s * 0.38 - 0.045, s * 0.38 + 0.045], [y - 0.075, y + 0.075], [z - 0.08, z], '#25262a'),
      ...[0.14, 0.33, 0.52].flatMap((x) => boxAt([s * x - 0.085, s * x + 0.085], [y - 0.1, y + 0.1], [z + 0.035, z + 0.11], s < 0 ? '#df3139' : '#2460ef')),
    ]),
  ],
  'lightbar-r': (y, z) => [...boxAt([-0.62, 0.62], [y - 0.14, y + 0.14], [z, z + 0.13], '#d23a2a')],
  beacon: (y, z) => boxAt([-0.12, 0.12], [y - 0.12, y + 0.12], [z, z + 0.16], '#e8a12a'),
  'taxi-sign': (y, z) => [
    ...boxAt([-0.3, 0.3], [y - 0.1, y + 0.1], [z, z + 0.16], '#fff4bc'),
    ...boxAt([-0.34, 0.34], [y - 0.12, y + 0.12], [z - 0.025, z], '#222329'),
    ...[-1, 1].flatMap((s) => boxAt([s * 0.26 - 0.04, s * 0.26 + 0.04], [y - 0.105, y + 0.105], [z, z + 0.16], '#222329')),
  ],
});

// The markings ride on the same instance as the roof kit. Cut from the actual
// painted panels so the stripe follows the waist and stops at door seams.
function serviceKit(M, ex) {
  const patrol = ex === 'lightbar-rb' && M.card === 'crossover';
  const taxi = ex === 'taxi-sign' && M.card === 'familySedan';
  const kit = ROOF_EXTRAS[ex](r4(M.roof.y - (patrol ? 0 : 0.3)), M.roof.z);
  if (!patrol && !taxi) return kit;
  const stripe = (poly, z0, z1, fill) => {
    const lo = cutPlane(poly, 2, z0)[1], q = lo && cutPlane(lo, 2, z1)[0];
    if (q) kit.push({ corners: q.map(([x, y, z]) => [r4(x + Math.sign(x) * 0.005), r4(y), r4(z)]), fill });
  };
  for (const { corners } of M.paint) {
    if (!corners.every(([x, y]) => Math.abs(y) < M.L * 0.44 && Math.abs(x) > M.W * 0.34 && Math.sign(x) === Math.sign(corners[0][0]))) continue;
    if (patrol) {
      stripe(corners, 0.78, 0.895, '#193759');
      stripe(corners, 0.905, 0.93, '#407ab1');
    } else {
      // Two rows of checks, with a common pitch across neighbouring panels.
      const ys = corners.map((p) => p[1]), pitch = 0.085;
      for (let i = Math.floor(Math.min(...ys) / pitch); i < Math.ceil(Math.max(...ys) / pitch); i++) {
        const a = cutPlane(corners, 1, i * pitch)[1], cell = a && cutPlane(a, 1, (i + 1) * pitch)[0];
        const z = i % 2 ? 0.72 : 0.635;
        if (cell) stripe(cell, z, z + pitch, '#242426');
      }
    }
  }
  return kit;
}

/** The parked cars as repeats: each model's paint (tinted by each car's paint) and its trim, one transform a car.
 *  `pool` (a metro's traffic, geocity/flow.js: [{ model, extra? }]): each of those models' paint, trim and extra keyed
 *  `<model>|paint`, `|trim`, `|<extra>` for the page's flow channel to instance, there with none parked if none is.
 *  A pool that asks for its MOVING PARTS (`gate: true`, a model with them: carModel `gate`) is given them too, keyed
 *  `|body-paint`, `|body-trim`, `|gate-paint`, `|gate-trim`; none asked, not a row more. */
export function carRepeats(list, { group = 'car', pool = null } = {}) {
  const by = new Map();
  for (const c of list) (by.get(c.model) ?? by.set(c.model, []).get(c.model)).push(c);
  const pooled = new Map();
  const gated = new Set();
  for (const k of pool ?? []) { if (!by.has(k.model)) by.set(k.model, []); (pooled.get(k.model) ?? pooled.set(k.model, new Set()).get(k.model)); if (k.extra) pooled.get(k.model).add(k.extra); if (k.gate) gated.add(k.model); }
  const out = [];
  for (const [card, cars] of [...by].sort(([a], [b]) => a.localeCompare(b))) {
    const M = carModel(card), at = (c) => ({ pos: c.pos, ...(c.slope ? { slope: c.slope } : {}), ...(c.rotZ ? { rotZ: c.rotZ } : {}) }), P = pooled.get(card), key = (part) => (P ? { pool: `${card}|${part}` } : {});
    // (a body with no paint to tint, a site's machine, has none of it)
    if (M.paint.length) out.push({ group: `${group}-paint`, template: M.paint, transforms: cars.map((c) => ({ ...at(c), tint: TINTS.get(c.paint) ?? lin(c.paint) })), ...key('paint') });
    out.push({ group: `${group}-trim`, template: M.trim, transforms: cars.map(at), ...key('trim'), ...(P && M.hubs?.length ? { hubs: M.hubs } : {}) });
    // (its roof's extras, each on the same transforms: set back from the roof's top along its nose a little)
    for (const ex of [...new Set([...cars.filter((c) => c.extra).map((c) => c.extra), ...(P ?? [])])].sort()) out.push({ group: `${group}-${ex}`, template: serviceKit(M, ex), transforms: cars.filter((c) => c.extra === ex).map(at), ...(P?.has(ex) ? { pool: `${card}|${ex}` } : {}) });
    // (its moving parts, for a body that moves them: pooled, none of them parked)
    if (gated.has(card) && M.gate) for (const [part, t] of [['body-paint', M.gate.bodyPaint], ['body-trim', M.gate.bodyTrim], ['gate-paint', M.gate.gatePaint], ['gate-trim', M.gate.gateTrim]]) out.push({ group: `${group}-${part}`, template: t, transforms: [], pool: `${card}|${part}` });
  }
  return out;
}

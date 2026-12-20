// An adobe mission, built of solids. Every thing that stands near is one of mojulo's 3D primitives
// (a box, a round cone, a sphere, a capsule, a lathe), written in metres in its own space and stood
// on the plate's ground. The horse is not a solid but a mesh, the face list mojulo's animal builder
// makes, read onto the same plate (mesh.js). Only the far mesas are drawn flat: at that distance a
// thing is its outline.
// Nothing here says what colour anything looks. The light is chosen afterwards.
import { newScene, GROUND } from '../../lib/graph/paint-2d/form.js';
import { standSolid } from '../../lib/graph/paint-2d/solid.js';
import { standFaces } from '../../lib/graph/paint-2d/mesh.js';
import { seatSand, wearFace, coatSand } from '../../lib/graph/paint-2d/sand.js';
import { animalWorldFaces } from '../../lib/graph/polygonizer/figure-render.js';
import { ZOO_BUILDS } from '../../lib/graph/polygonizer/figure-animal-build.js';
import { arrange } from '../../lib/graph/paint-2d/arrange.js';
import { readHand } from '../../lib/graph/paint-2d/hand.js';
import { edge } from '../../lib/graph/paint-2d/operations.js';
import { mulberry32 } from '../../lib/graph/city/plan/dice.js';

// The lights the study is seen by. A light's `at` is a place on the sheet as built.
export const LIGHTS = {
  afternoon: [{ az: -118, el: 30 }, {}],
  evening: [{ az: 112, el: 11 }, {}],
  against: [{ at: [236, 258] }, { key: .13 }],
};

const add = (id, shape, blend) => ({ id, op: 'add', shape, ...(blend ? { blend } : {}) });
const cut = (id, shape) => ({ id, op: 'subtract', shape });
const box = (center, size, round = 0) => ({ kind: 'box', center, size, round });

// The church in its own space: the front faces +y, x runs across it, z is up.
export function church() {
  const terms = [
    add('nave', box([0, -4, 3.25], [8, 16, 6.5], .35)),
    add('front', box([0, 4.3, 3.9], [8.8, 1.5, 7.8], .4), .5),
    add('gable', { kind: 'ellipsoid', center: [0, 4.3, 7.5], radii: [2.3, .62, 1.25] }, .3),
    add('apse', box([0, -13, 2.4], [5.6, 4, 4.8], .4), .4),
  ];
  for (const s of [-1, 1]) {
    terms.push(add(s < 0 ? 'tower-left' : 'tower-right', box([s * 4.1, 4.5, 4.9], [2.7, 2.7, 9.8], .32), .25));
    terms.push(add(s < 0 ? 'cap-left' : 'cap-right', box([s * 4.1, 4.5, 10.3], [1.7, 1.7, 1.5], .4), .2));
    // The great earth buttresses: a round cone leaning on each tower's foot.
    terms.push(add(s < 0 ? 'buttress-left' : 'buttress-right', { kind: 'roundCone', a: [s * 4.3, 6.3, .2], b: [s * 4.2, 5.5, 5.4], ra: 2.05, rb: .85 }, .5));
    terms.push(cut(s < 0 ? 'bell-left' : 'bell-right', box([s * 4.1, 4.5, 8.2], [1, 3.4, 1.5], .2)));
    terms.push(cut(s < 0 ? 'bell-side-left' : 'bell-side-right', box([s * 4.1, 4.5, 8.2], [3.4, 1, 1.5], .2)));
  }
  terms.push(add('buttress-side', { kind: 'roundCone', a: [5, -6.5, .2], b: [4.3, -6.5, 4.6], ra: 1.9, rb: .8 }, .5));
  terms.push(cut('door', box([0, 5.2, 1.55], [1.9, .7, 3.1], .12)));
  terms.push(cut('window', box([0, 5.2, 5.3], [1.1, .7, 1.3], .1)));
  terms.push(add('cross-post', box([0, 4.3, 9.3], [.16, .16, 1.5])));
  terms.push(add('cross-arm', box([0, 4.3, 9.55], [.8, .16, .16])));
  // Roof beams come through the long wall and throw their shadows down it.
  for (let i = 0; i < 6; i++) terms.push(add('viga-' + i, { kind: 'capsule', a: [3.6, 1.6 - i * 2.2 - (i > 3 ? 1.3 : 0), 5.55], b: [4.75, 1.6 - i * 2.2 - (i > 3 ? 1.3 : 0), 5.55], radius: .13 }));
  // A ladder leans on the nave.
  for (const y of [-1.2, -1.75]) terms.push(add('ladder-rail-' + y, { kind: 'capsule', a: [5.5, y, 0], b: [4.15, y, 6.9], radius: .055 }));
  for (let i = 1; i < 9; i++) terms.push(add('ladder-rung-' + i, { kind: 'capsule', a: [5.5 - 1.35 * i / 9.3, -1.2, 6.9 * i / 9.3], b: [5.5 - 1.35 * i / 9.3, -1.75, 6.9 * i / 9.3], radius: .04 }));
  const wood = '#4a3626', dark = '#2e221b';
  const matters = { door: wood, window: dark, 'cross-post': wood, 'cross-arm': wood, 'bell-left': dark, 'bell-right': dark, 'bell-side-left': dark, 'bell-side-right': dark };
  for (const t of terms) if (/^(viga|ladder)/.test(t.id)) matters[t.id] = wood;
  return { terms, matters };
}

// The recipe: what stands where, in metres, and the view it was written for. A `hand` (hand.js)
// first arranges it (arrange.js: where it stands, where the church sits, what is carried across),
// then restates every solid as it is stood. The recipe stays the same.
// `sheet` draws the same recipe on a sheet that many times the size: nothing is enlarged, every
// solid, face and grain is read again at the new size. `sand` (sand.js) lets grains state what no
// outline does: the far rock worn into beds and gullies, rubble at the feet of what stands, grit
// over the near ground, and the stuff of each thing lying on its own surface.
export function mission({ scale = 2, hand, sheet = 1, sand = false } = {}) {
  const W = 960 * sheet, H = 600 * sheet, built = 318 * sheet;
  const { terms, matters } = church();
  // Water jars turned on a lathe: a foot, a belly, a neck, a lip, eased from one to the next.
  const turned = (marks, n = 20) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, q = Math.max(1, marks.findIndex(m => m[0] >= t)), [t0, r0] = marks[q - 1], [t1, r1] = marks[q], u = (t - t0) / (t1 - t0);
    return { t, radius: r0 + (r1 - r0) * u * u * (3 - 2 * u) };
  });
  const profile = turned([[0, .13], [.1, .22], [.42, .33], [.74, .2], [.88, .13], [1, .2]]);
  const jar = (at, size, albedo, name) => ({ kind: 'jars', terms: [add('jar', { kind: 'lathe', axisFrom: [0, 0, 0], axisTo: [0, 0, .62], profile })], at, size, albedo, name });
  // Stones: a squashed ball with a rough skin.
  const stone = (at, radii, seed, albedo = '#77706c') => ({ kind: 'stones', terms: [add('stone', { kind: 'ellipsoid', center: [0, 0, radii[2] * .55], radii }), { op: 'displace', noise: { amplitude: .22 * radii[2], scale: radii[0] * .9, octaves: 3, seed } }], at, turn: seed * 37, albedo, care: .6, name: '' });
  const set = [
    { kind: 'mission', chief: true, terms, at: [4.8, 41], turn: 38, albedo: '#c79f7b', matters, name: 'church' },
    // The yard wall, with a gate in it, and the oven in front of it.
    { kind: 'wall', terms: [
      add('wall', box([0, 0, .6], [14, .7, 1.3], .3)),
      cut('gate', box([-2.2, 0, .9], [1.9, 2, 2.4], .25)),
      add('post-a', box([-3.4, 0, .85], [.75, .9, 1.75], .3), .15),
      add('post-b', box([-1, 0, .85], [.75, .9, 1.75], .3), .15),
    ], at: [-4.5, 20], turn: 5, albedo: '#bd9470', name: 'wall' },
    { kind: 'oven', terms: [
      add('dome', { kind: 'ellipsoid', center: [0, 0, .5], radii: [1.15, 1.15, 1.2] }),
      add('lip', { kind: 'sphere', center: [0, 1.02, .5], radius: .42 }, .25),
      cut('mouth', { kind: 'capsule', a: [0, 1.7, .42], b: [0, .5, .42], radius: .27 }),
    ], at: [-3.1, 11.8], turn: 28, albedo: '#b98d68', matters: { mouth: '#2a1f1a' }, name: 'oven' },
    jar([-.9, 9.6], 1.25, '#9a5433', 'jar'), jar([-.2, 10.5], .95, '#a7653f', 'small jar'), jar([-3.3, 8.9], 1.1, '#8d4a30', 'left jar'),
    stone([2.6, 8.4], [.62, .45, .36], 3), stone([3.5, 9.3], [.34, .3, .22], 5), stone([-8.6, 13.2], [.8, .6, .5], 8), stone([7.5, 13], [.55, .5, .34], 11, '#6c6663'),
    // A horse stands by the church, head to the door. Its faces come coloured and already lit, so
    // each joined piece (the body, a hoof, a lock of the mane) is read as one matter.
    { kind: 'horse', faces: animalWorldFaces(ZOO_BUILDS.horse).faces, at: [6.6, 18], turn: -70, albedo: '#7a4d2e', fills: 'piece', name: 'horse' },
  ];
  // Each placing carries the hand, so the arrangement measures the solids as they will be restated.
  const plan = arrange({ w: W, h: H, horizon: built, eye: 1.65, focal: W }, hand === undefined ? set : set.map(p => ({ ...p, hand })), readHand(hand).arrange);
  const S = newScene({ ...plan.view, scale }), Y = S.horizon;
  const rnd = mulberry32(2219), R = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
  const quad = (x, y, dx, dy, r) => { const s = r / (Math.hypot(dx, dy) || 1), a = -dy * s, b = dx * s; return [[x, y], [x + dx * .27 + a, y + dy * .27 + b], [x + dx, y + dy], [x + dx * .63 - a, y + dy * .63 - b]]; };

  S.ground({ albedo: '#b08a66' });
  for (let i = 0; i < 2400; i++) {
    const d = rnd() ** 1.4, y = Y + 2 * sheet + d * (H - Y);
    S.mark('ground', quad(R(-40 * sheet, W + 40 * sheet), y, R(8, 30) * (.4 + 2.2 * d) * sheet, R(-1, 1) * sheet, R(.3, 1.2) * (.5 + 2 * d) * sheet), { albedo: pick(['#c9a57e', '#96704f', '#7d5c44', '#d2b48c', '#a07a58']), alpha: R(.12, .4) });
  }
  // Far mesas, flat: two ranges of rock, the nearer one redder. They were written on the sheet as
  // built (horizon 318), so the plan says where each is seen from where the hand stands.
  const range = (pts, rough, albedo, distance, name) => S.stand(plan.card(edge(pts, rough, rnd, 3).map(q => [q[0] * sheet, q[1] * sheet]), distance), { albedo, distance: distance + plan.back, base: plan.row(built, distance), name, shadow: false, round: .25, bevel: 8 * sheet * plan.lens });
  const far = range([[-20, 318], [-20, 286], [60, 280], [150, 262], [262, 260], [300, 282], [420, 288], [520, 276], [640, 270], [700, 252], [820, 250], [860, 274], [980, 280], [980, 318]], .035, '#8a6a5c', 9000, 'far range');
  const near = range([[-20, 318], [-20, 300], [40, 296], [90, 282], [210, 280], [250, 300], [330, 304], [330, 318]], .03, '#9c5d44', 3200, 'red mesa');

  const stood = { mission: [], wall: [], oven: [], jars: [], stones: [], horse: [] };
  for (const { kind, chief, terms: recipe, faces, ...how } of plan.placings) stood[kind].push(faces ? standFaces(S, faces, how) : standSolid(S, recipe, how));

  if (sand) {
    [far, near].forEach((rock, i) => wearFace(S, rock, { n: 12000 * sheet * sheet, seed: 11 + i }));
    seatSand(S, { n: 90000 * sheet * sheet, seed: 7, sheds: [stood.mission[0], stood.wall[0], stood.oven[0], ...stood.stones] });
    // And on the things themselves: mud plaster laid by hand and run by rain, a coat of hair.
    const pool = 16000 * sheet * sheet;
    coatSand(S, stood.mission[0], { n: 3 * pool, seed: 41, size: [.03, .32], run: 4, relief: .24, vary: .16 });
    coatSand(S, stood.wall[0], { n: pool / 2, seed: 42, size: [.04, .3], run: 2.5, relief: .24, vary: .12 });
    coatSand(S, stood.oven[0], { n: pool / 2, seed: 43, size: [.03, .22], run: 1.5, relief: .26, vary: .14 });
    stood.stones.forEach((stone, i) => coatSand(S, stone, { n: pool / 8, seed: 44 + i, size: [.01, .08], relief: .4, vary: .2 }));
    coatSand(S, stood.horse[0], { n: pool / 2, seed: 51, size: [.008, .05], run: 4, relief: .2, vary: .1 });
  }
  // Words for a learned score (score.js): what each thing is made of.
  S.words = new Map([[GROUND, 'ground'], ...[far, near, ...stood.stones].map(t => [t.id, 'rock'])]);
  S.things = { far, near, mission: stood.mission[0], wall: stood.wall[0], oven: stood.oven[0], jars: stood.jars, stones: stood.stones, horse: stood.horse[0] };
  S.plan = plan;
  return S;
}

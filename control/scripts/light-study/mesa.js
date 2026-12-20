// Mesa, painted as form. Nothing here says what colour a thing looks: each mark gives a matter, a
// facing and a distance. The light is chosen afterwards, in render.mjs, and may be changed freely.
import { newScene, GROUND } from '../../lib/graph/paint-2d/form.js';
import { edge } from '../../lib/graph/paint-2d/operations.js';
import { strokeEnvelope } from '../../lib/graph/paint-2d/reservoir.js';
import { seatSand, wearFace } from '../../lib/graph/paint-2d/sand.js';
import { mulberry32 } from '../../lib/graph/city/plan/dice.js';

export function mesa({ scale = 2, sand = true } = {}) {
  const W = 1200, H = 750, Y = 470;
  const S = newScene({ w: W, h: H, horizon: Y, eye: 2.6, scale });
  const rnd = mulberry32(4117), R = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
  const rough = (p, n = .05, t = 3) => edge(p, n, rnd, t);
  const quad = (x, y, dx, dy, r) => { const s = r / (Math.hypot(dx, dy) || 1), a = -dy * s, b = dx * s; return [[x, y], [x + dx * .27 + a, y + dy * .27 + b], [x + dx, y + dy], [x + dx * .63 - a, y + dy * .63 - b]]; };
  const capsule = (x0, y0, x1, y1, w) => {
    const a = Math.atan2(y1 - y0, x1 - x0), r = w / 2, pts = [];
    for (let i = 0; i <= 12; i++) { const t = a + Math.PI / 2 + i / 12 * Math.PI; pts.push([x0 + r * Math.cos(t), y0 + r * Math.sin(t)]); }
    for (let i = 0; i <= 12; i++) { const t = a - Math.PI / 2 + i / 12 * Math.PI; pts.push([x1 + r * Math.cos(t), y1 + r * Math.sin(t)]); }
    return pts;
  };

  // Ground: red sand, with patches of paler dust, darker crust and scrub.
  S.ground({ albedo: '#b3694a' });
  for (let i = 0; i < 3600; i++) {
    const d = rnd() ** 1.4, y = Y + 2 + d * 278;
    S.mark('ground', quad(R(-40, W + 40), y, R(8, 30) * (.4 + 2.2 * d), R(-1, 1), R(.3, 1.2) * (.5 + 2 * d)), { albedo: pick(['#cf8a62', '#8f4a38', '#6b3a30', '#d9a070', '#a05a40']), alpha: R(.15, .5) });
  }
  // The wash: still water with a dark body.
  const centre = [[762, 471], [722, 489], [612, 519], [560, 548], [638, 592], [652, 626], [542, 681], [400, 752]], half = [2, 7, 15, 21, 33, 47, 80, 132];
  const river = [...centre.map(([x, y], i) => [x - half[i], y]), ...centre.map(([x, y], i) => [x + half[i], y]).reverse()];
  S.water(rough([...river, river[0]], .035), { albedo: '#22303a' });

  // Standing rock, by distance. Each is one matter, rounded, with a few planes turned by hand.
  const farRange = [[0, 432], [80, 420], [150, 426], [240, 407], [330, 414], [420, 400], [470, 404], [520, 427], [600, 434], [700, 430], [800, 438], [900, 422], [980, 428], [1080, 410], [1200, 417], [1200, 471], [0, 471]];
  const range = S.stand(rough(farRange, .04), { albedo: '#8c5a48', distance: 42000, shadow: false, name: 'far range' });
  const strata = (thing, x0, x1, top, n) => {
    for (let i = 0; i < n; i++) S.mark(thing, quad(R(x0, x1), R(top, Y), R(8, 60), R(-1.2, 1.2), R(.4, 2.2)), { albedo: pick(['#7a3628', '#c06a48', '#8f4530', '#d48a5e', '#5e2a22']), alpha: R(.2, .6) });
  };
  const butte = S.stand(rough([[120, 471], [150, 422], [175, 396], [190, 332], [200, 302], [215, 297], [232, 271], [262, 267], [276, 289], [330, 292], [352, 284], [380, 290], [392, 330], [410, 392], [445, 426], [480, 471]], .045), { albedo: '#a8523a', distance: 2600, round: .85, bevel: 70, name: 'butte' });
  S.face(butte, [[352, 284], [380, 290], [392, 330], [410, 392], [445, 426], [480, 471], [428, 471], [386, 402], [366, 332]], { facing: { az: 68, tilt: 8 } });
  S.face(butte, [[120, 471], [150, 422], [175, 396], [196, 400], [170, 471]], { facing: { az: -55, tilt: 30 } });
  S.face(butte, [[410, 392], [445, 426], [480, 471], [440, 471]], { facing: { az: 50, tilt: 35 } });
  strata(butte, 120, 480, 267, 900);
  const mesaRock = S.stand(rough([[590, 471], [612, 441], [640, 419], [652, 393], [690, 389], [770, 391], [842, 387], [872, 393], [884, 421], [915, 446], [940, 471]], .04), { albedo: '#9a4c38', distance: 7000, round: .8, bevel: 45, name: 'mesa' });
  S.face(mesaRock, [[590, 471], [612, 441], [640, 419], [666, 424], [640, 471]], { facing: { az: -50, tilt: 32 } });
  S.face(mesaRock, [[872, 393], [884, 421], [915, 446], [940, 471], [890, 471], [862, 424]], { facing: { az: 52, tilt: 32 } });
  strata(mesaRock, 590, 940, 387, 500);
  const spire = S.stand(rough([[965, 471], [985, 431], [1000, 381], [1006, 301], [1014, 263], [1030, 259], [1040, 301], [1046, 381], [1066, 433], [1090, 471]], .04), { albedo: '#b05a3c', distance: 1900, round: .95, name: 'spire' });
  strata(spire, 965, 1090, 259, 400);
  const stub = S.stand(rough([[1100, 471], [1112, 441], [1120, 401], [1136, 397], [1146, 441], [1160, 471]], .04), { albedo: '#a8553a', distance: 2300, round: .95, name: 'stub' });
  strata(stub, 1100, 1160, 397, 150);

  // Cloud: thin, far and pale, rounded top to bottom so its crown faces the sky and its base the ground.
  for (const [x, y, w, h, far] of [[-60, 236, 520, 13, 60000], [310, 286, 430, 9, 70000], [760, 250, 520, 14, 55000], [520, 334, 380, 7, 90000], [60, 350, 330, 6, 95000], [880, 330, 360, 8, 85000]]) {
    const lens = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24; lens.push([x + t * w, y - h * Math.sin(t * Math.PI) ** .7 * (.7 + .3 * rnd())]); }
    for (let i = 24; i >= 0; i--) { const t = i / 24; lens.push([x + t * w, y + h * .45 * Math.sin(t * Math.PI) ** .7]); }
    S.stand(rough(lens, .03), { albedo: '#e8e2da', distance: far, base: y, round: .9, floats: true, translucent: .55, shadow: false });
  }

  // The middle distance. Without it the ground has nothing standing on it to throw a shadow.
  const boulders = [];
  const boulder = (x, y, w, h) => { const p = []; for (let i = 0; i < 18; i++) { const t = i / 18 * 6.2832; p.push([x + w / 2 * Math.cos(t) * R(.8, 1.1), y - h / 2 + h / 2 * Math.sin(t) * R(.8, 1.1)]); } return p; };
  for (const [x, y, w, h] of [[330, 512, 46, 22], [455, 498, 30, 13], [860, 505, 40, 17], [1010, 540, 64, 30], [150, 560, 70, 34], [760, 590, 52, 26], [1120, 500, 30, 12]]) {
    boulders.push(S.stand(boulder(x, y, w, h), { albedo: '#9c5a42', base: y, round: .9, name: x === 1010 ? 'boulder' : '' }));
  }
  const saguaros = [[420, 548, 150, 17, [[1, 478, 24, 44, 10]]], [700, 520, 86, 10, [[-1, 480, 13, 22, 6]]], [960, 596, 168, 19, [[-1, 512, 27, 52, 11], [1, 536, 26, 40, 11]]], [1150, 532, 94, 11, []], [70, 524, 70, 9, []]];
  for (const [x, base, height, w, arms] of saguaros) {
    const parts = [capsule(x, base, x, base - height, w)];
    for (const [side, y, reach, up, w2] of arms) parts.push(capsule(x, y, x + side * reach, y, w2), capsule(x + side * reach, y, x + side * reach, y - up, w2));
    S.stand(parts, { albedo: '#5c7440', base, round: 1, name: x === 960 ? 'far saguaro' : '' });
  }

  // Near things take their distance from where they meet the ground.
  const cacti = [[190, 742, 338, 36, [[-1, 566, 58, 96, 23], [1, 612, 62, 118, 23]]], [1042, 746, 196, 24, [[1, 660, 36, 62, 15]]], [322, 744, 96, 15, []]];
  for (const [x, base, height, w, arms] of cacti) {
    const parts = [capsule(x, base, x, base - height, w)];
    for (const [side, y, reach, up, w2] of arms) parts.push(capsule(x, y, x + side * reach, y, w2), capsule(x + side * reach, y, x + side * reach, y - up, w2));
    const cactus = S.stand(parts, { albedo: '#5c7440', base, round: 1, name: x === 190 ? 'saguaro' : '' });
    for (let k = 1; k < 6; k++) S.mark(cactus, [[x - w / 2 + w * k / 6 - .6, base - height], [x - w / 2 + w * k / 6 + .6, base - height], [x - w / 2 + w * k / 6 + .6, base], [x - w / 2 + w * k / 6 - .6, base]], { albedo: '#3c5230', alpha: .8 });
  }
  const wands = [];
  for (let i = 0; i < 9; i++) {
    const lean = -34 + i * 9 + R(-4, 4), tall = R(120, 190);
    wands.push(strokeEnvelope({ points: [[902 + i * 2, 748], [902 + lean * .45, 748 - tall * .55], [902 + lean, 748 - tall]], width: 3.2, seed: i, profile: 'ink-pen' }).points);
  }
  S.stand(wands, { albedo: '#5a4a34', base: 748, round: 0, name: 'ocotillo' });
  // The near rises are ground of another matter, so shadows cross them as they cross the sand.
  S.mark('ground', rough([[0, 698], [70, 686], [150, 692], [250, 710], [330, 728], [430, 742], [520, 751], [0, 751]], .04), { albedo: '#6e4234', alpha: .9 });
  S.mark('ground', rough([[1200, 716], [1130, 708], [1050, 716], [960, 734], [880, 751], [1200, 751]], .04), { albedo: '#6e4234', alpha: .9 });
  const blades = [];
  for (let i = 0; i < 520; i++) { const x = R(0, 520); blades.push(quad(x, 690 + x * .11 + R(-4, 8), R(-5, 6), -R(8, 26), R(.5, 1.3))); }
  for (let i = 0; i < 320; i++) { const x = R(880, 1200); blades.push(quad(x, 748 - (x - 880) * .11 + R(-6, 6), R(-5, 6), -R(8, 24), R(.5, 1.3))); }
  const grass = S.stand(blades, { albedo: '#8a7a48', base: 756 });

  // Sand: what no outline states. Grains run down the rock faces and cut them, what they cut lies at
  // the feet, and loose grit covers the near ground, thinning to tone with distance.
  if (sand) {
    [butte, mesaRock, spire, stub].forEach((rock, i) => wearFace(S, rock, { n: 24000, seed: 11 + i }));
    boulders.forEach((rock, i) => wearFace(S, rock, { n: 1500, seed: 31 + i, beds: 4, apron: .1 }));
    seatSand(S, { n: 90000, seed: 7, sheds: [butte, mesaRock, spire, stub, ...boulders] });
  }
  // Things that are light: stars and a crescent. They are in every version; the exposure decides
  // whether the eye can see them.
  for (let i = 0; i < 330; i++) {
    const y = R(0, 1) ** 1.7 * 250, x = R(0, W), s = rnd() < .06 ? 1.1 : .6, p = R(.0004, .003);
    S.glow('sky', [[x - s, y], [x, y - s], [x + s, y], [x, y + s]], [p, p, p * R(.8, 1.2)]);
  }
  const moon = [], [mx, my, mr, nx, ny, nr] = [250, 112, 26, 263, 105, 25];
  const md = Math.hypot(nx - mx, ny - my), phi = Math.atan2(ny - my, nx - mx);
  const alpha = Math.acos((md * md + mr * mr - nr * nr) / (2 * md * mr)), beta = Math.acos((md * md + nr * nr - mr * mr) / (2 * md * nr));
  for (let i = 0; i <= 32; i++) { const t = phi + alpha + i / 32 * (2 * Math.PI - 2 * alpha); moon.push([mx + mr * Math.cos(t), my + mr * Math.sin(t)]); }
  for (let i = 0; i <= 32; i++) { const t = phi + Math.PI + beta - i / 32 * 2 * beta; moon.push([nx + nr * Math.cos(t), ny + nr * Math.sin(t)]); }
  S.glow('sky', moon, [.04, .04, .037]);
  // The word for each thing's matter, by owner: what a learned score files its lessons under.
  S.words = new Map([[GROUND, 'ground'], [grass.id, 'grass'], ...[range, butte, mesaRock, spire, stub, ...boulders].map(t => [t.id, 'rock'])]);
  return S;
}

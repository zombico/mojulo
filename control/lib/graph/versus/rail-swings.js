import { swordSurface } from './strike-surface.js';
import { edgePose } from './edge.js';
import { transferArsenal, transfer } from './transfer.js';
import { dressArsenal } from './hero-timing.js';
import { lowerArsenal, TEMPLATE_ARSENALS } from '../gameworld/combos.js';
import { travelAt, footworkAt, SWING_STYLES } from '../polygonizer/hero-swing-body.js';
import { poleCard, r4 } from '../gameworld/feel/cards.js';
import { knee } from './groundfall.js';
const { cos, sin, PI, sqrt, max, min } = Math,
  D = PI / 180;
const add = (a, b) => a.map((x, i) => x + b[i]),
  mul = (a, t) => a.map((x) => x * t);
const yaw = ([x, y, z], a) => [x * cos(a * D) - y * sin(a * D), y * cos(a * D) + x * sin(a * D), z];
const ray = (az, el) => yaw([0, cos(el * D), sin(el * D)], -az);
const sat = (x) => max(0, min(1, x)),
  ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
const mix = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
// Keys describe the arm as a chain. Azimuth, upper arm pitch, elbow bend,
// blade offset, trunk inclination and stance drop. Degrees and mm.
const ready = [10, -58, 66, 48, 9, 50];
const keys = {
  neutral: [
    [88, -3, 55, 30, -6, 125],
    [-8, -16, 21, 17, 19, 96],
    [-74, -39, 16, 14, 23, 137],
  ],
  left: [
    [-78, -42, 24, 8, 14, 154],
    [0, -25, 25, 8, 12, 107],
    [76, -4, 34, 14, 1, 64],
  ],
  right: [
    [85, -18, 30, 8, 9, 137],
    [-7, -20, 20, 9, 21, 131],
    [-82, -19, 25, 10, 19, 155],
  ],
  back: [
    [10, 45, 48, 42, -9, 78],
    [-6, -17, 22, 11, 21, 133],
    [-10, -54, 14, 9, 30, 186],
  ],
};
export function swordString(rail, { room = Infinity, retime = false, weighted = false, edge = weighted } = {}) {
  if (!Object.hasOwn(TEMPLATE_ARSENALS, rail) || !(room >= 0))
    throw RangeError('Expected a sword rail and available travel in metres');
  if (weighted) retime = true;
  const arsenal = weighted
    ? transferArsenal(TEMPLATE_ARSENALS[rail], rail)
    : retime
      ? dressArsenal(TEMPLATE_ARSENALS[rail], rail)
      : TEMPLATE_ARSENALS[rail];
  const set = lowerArsenal(arsenal).find((w) => w.id === 'sword').moveset;
  // Same fallback as the feel compiler's strikeContact. Explicit move windows win.
  const lead = poleCard(rail).moves.string[0],
    total = lead.startup + lead.active + lead.recovery;
  const fallback = [r4(lead.startup / total), r4((lead.startup + lead.active) / total)];
  let node = set.tree,
    frame = 0,
    offset = 0;
  const moves = [];
  for (let i = 0; i < 3; i++) {
    const branch = node.L,
      m = set.moves[branch.move],
      window = m.contact ?? fallback;
    const frames = Math.round(m.dur * 60),
      end = i === 2 ? frames : Math.round(m.cancel * frames);
    const to = window[m.travel.kind === 'step' ? 0 : 1];
    // Runtime chooses the still clip for a step that does not fit.
    const fits = room >= m.travel.m - 1e-9;
    const travel = fits ? { ...m.travel, from: min(m.travel.wait, to * 0.5), to } : null;
    if (fits) room -= m.travel.m;
    moves.push({
      ...m,
      clip: fits ? m.clip : m.clip + '_still',
      window,
      travel,
      frames,
      end,
      start: frame,
      offset,
      id: branch.move,
    });
    frame += end;
    offset += (travel?.m ?? 0) * 1000;
    node = branch.next;
  }
  const style = SWING_STYLES[set.art];
  function pose(f) {
    const i = f < moves[1].start ? 0 : f < moves[2].start ? 1 : 2;
    const m = moves[i],
      u = sat((f - m.start) / m.frames),
      [from, to] = m.window;
    const shape = keys[m.swing],
      reverse = m.swing === 'left',
      vertical = m.swing === 'back';
    const turn = style.turn[reverse ? 'backhand' : 'forehand'];
    function hold(m) {
      const t = style.turn[m.swing === 'left' ? 'backhand' : 'forehand'].follow;
      return [...keys[m.swing][2], t.facing, t.w];
    }
    const initial = i ? hold(moves[i - 1]) : [...ready, -16, 0];
    const cock = [...shape[0], vertical ? -12 : turn.load.facing, turn.load.w];
    const hit = [...shape[1], vertical ? 16 : turn.strike.facing, turn.strike.w];
    const finish = hold(m);
    if (vertical) finish[6] = 25;
    const a = from * (weighted ? 0.4 : 0.29),
      b = (from + to) * 0.5,
      c = min(m.end / m.frames, to + (i === 2 ? 0.13 : 0.075));
    // Match velocity through contact, with a stationary chamber and finish.
    const through = (u) => {
      const h = u < b ? b - a : c - b,
        t = u < b ? (u - a) / h : (u - b) / h;
      return hit.map((x, k) => {
        const left = (x - cock[k]) / (b - a),
          right = (finish[k] - x) / (c - b);
        const speed = left * right > 0 ? (2 * left * right) / (left + right) : 0;
        return u < b
          ? cock[k] + (x - cock[k]) * ease(t) + speed * h * t * t * (t - 1)
          : x + (finish[k] - x) * ease(t) + speed * h * t * (t - 1) ** 2;
      });
    };
    const curve = (u) =>
      retime && u >= a && u < c
        ? through(u)
        : u < a
          ? mix(initial, cock, ease(u / a))
          : u < b
            ? mix(cock, hit, ((u - a) / (b - a)) ** 1.25)
            : u < c
              ? mix(hit, finish, 1 - ((c - u) / (c - b)) ** 1.2)
              : i === 2
                ? mix(finish, [...ready, -16, 0], ease((u - c) / (1 - c)))
                : finish;
    // Lead the sword with the hips. Ease phase offsets to zero at both seams.
    const support = weighted ? transfer(m, u, rail) : null;
    const lead = Math.sin((Math.PI * u * m.frames) / m.end) ** 2;
    const [az, lift, bend, offset] = curve(u);
    const [, , , , lean, drop, twist, weight] = curve(u + (weighted && rail !== 'fallen-angel' ? 0.025 : 0.015) * lead);
    const hipYaw = 0.58 * curve(u + (weighted && rail === 'fallen-angel' ? 0.055 : weighted ? 0.075 : 0.042) * lead)[6];
    const angle = max(43, offset),
      upper = lift - 0.56 * (angle - offset);
    const drive = travelAt(u, m.travel) * 1000 + m.offset,
      feet = footworkAt(u, m.travel);
    const p = {},
      base = support?.y ?? drive + weight * 720,
      x = support?.x ?? 0;
    let z = 945 - drop - (support?.drop ?? 0);
    for (const s of ['L', 'R']) {
      const sign = s === 'R' ? 1 : -1;
      const sole = support?.feet[s],
        heel = s === 'R' && support ? support.heel : 0;
      p['toe' + s] = [
        sign * 150,
        (sole?.y ?? drive + feet[s].dy * 1000) - sign * 190 + 100,
        sole?.lift ?? feet[s].lift * 1000,
      ];
      const ankle = (p['ankle' + s] = p['heel' + s] = add(p['toe' + s], [0, -sqrt(135 ** 2 - heel ** 2), heel]));
      const h = (p['hip' + s] = add([x, base, 0], yaw([sign * 92, 0, 0], hipYaw)));
      z = min(z, ankle[2] + sqrt(938 ** 2 - (ankle[0] - h[0]) ** 2 - (ankle[1] - h[1]) ** 2));
    }
    p.pelvisHub = [x, base, z];
    const spine = ray(0, 90 - lean);
    p.navel = add(p.pelvisHub, mul(spine, 242));
    p.neckHub = add(p.navel, mul(spine, 304));
    p.headBase = add(p.neckHub, [0, 10, 52]);
    p.headTop = add(p.headBase, mul(ray(0, 90 - lean * 0.42), 232));
    for (const s of ['L', 'R']) {
      p['hip' + s][2] = z;
      p['knee' + s] = knee(p['hip' + s], p['ankle' + s], [s === 'R' ? 0.39 : -0.32, 1, 0], 441, 504);
      const right = s === 'R',
        sign = right ? 1 : -1;
      const sh = (p['shoulder' + s] = add(p.neckHub, yaw([sign * 185, 0, -73], twist)));
      const e = (p['elbow' + s] = add(sh, mul(right ? ray(az, upper) : yaw(ray(-49, -62), twist), 306)));
      const fore = right ? ray(az, upper + bend) : yaw(ray(-45, -10), twist);
      p['wrist' + s] = add(e, mul(fore, 270));
      p['fist' + s] = add(e, mul(fore, 351));
    }
    const axis = ray(az, upper + bend + angle),
      normal = ray(az + 90, 0);
    return {
      phase: support?.phase,
      p,
      tip: add(p.fistR, mul(axis, 830)),
      butt: add(p.fistR, mul(axis, -110)),
      normal,
      guardAxis: ray(az, upper + bend + angle + 90),
      index: i,
      u,
      active: u >= from && u <= to,
    };
  }
  const aligned = weighted ? edgePose(pose, moves, edge) : null;
  return {
    moves,
    pose: aligned ? (t) => swordSurface(aligned(t)) : pose,
    frames: frame,
    art: set.art,
    rail,
    rest: Math.round(set.rest * 60),
  };
}

import { groundfall, knee } from './groundfall.js';
import { transfer } from './wargod-3d.js';
import { overlap } from './contact.js';
import { swingKeys } from '../polygonizer/hero-swing.js';
import { artTiming } from '../polygonizer/hero-swing-body.js';
const { cos, sin, PI, min, max, hypot } = Math;
const sub = (a, b) => a.map((x, i) => x - b[i]),
  add = (a, b) => a.map((x, i) => x + b[i]),
  mul = (v, t) => v.map((x) => x * t);
const mix = (a, b, t) => add(a, mul(sub(b, a), t)),
  unit = (v) => mul(v, 1 / (hypot(...v) || 1));
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const sat = (x) => min(1, max(0, x)),
  ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
const Z = [0, 0, 1];
export function alignGrip(p, s, goal) {
  const h = p['shoulder' + s],
    ray = sub(goal, h),
    d = hypot(...ray);
  const f = add(h, mul(unit(ray), max(176, min(651, d))));
  const e = knee(h, f, [s === 'L' ? -0.76 : 0.76, -0.35, -1], 306, 351);
  p['elbow' + s] = e;
  p['wrist' + s] = mix(e, f, 270 / 351);
  p['fist' + s] = f;
  return f;
}
// Attack plane in the lateral/vertical plane. A positive Z starts above the opponent.
const planes = {
  chop: [0.56, 0, 0.83],
  rising: [-0.7, 0, -0.71],
  cleave: [0.05, 0, 1],
  forehand: [1, 0, 0.12],
  backhand: [-1, 0, 0.17],
  upswing: [0.18, 0, -0.98],
};
const chains = [
  ['chop', 'rising'],
  ['forehand', 'backhand'],
  ['upswing', 'cleave'],
  ['backhand', 'chop'],
  ['rising', 'forehand'],
  ['chop', 'cleave'],
  ['forehand', 'upswing'],
  ['backhand', 'cleave'],
];
const shift = (p, v) => Object.fromEntries(Object.entries(p).map(([k, x]) => [k, add(x, v)]));
const turn = ([x, y, z], a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z];
// Swept edge versus a circular guard and padded body segments.
function trace(prev, row, lead) {
  const a = row[lead],
    b = row[1 - lead],
    p = prev[lead],
    q = prev[1 - lead];
  const n = max(1, Math.ceil(max(hypot(...sub(p.tip, a.tip)), hypot(...sub(q.hand, b.hand))) / 15));
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      root = mix(p.fist, a.fist, t),
      tip = mix(p.tip, a.tip, t),
      h = mix(q.hand, b.hand, t);
    const tilt = (lead === 0 ? 1 : -1) * 0.25,
      r = (h[1] - root[1] + tilt * (root[0] - h[0])) / (tip[1] - root[1] - tilt * (tip[0] - root[0]));
    if (r >= 0 && r <= 1) {
      const x = mix(root, tip, r);
      if (hypot(x[0] - h[0], x[2] - h[2]) <= 261) return { fraction: t, point: x, kind: 'guard' };
    }
    for (const [lo, hi, r] of [
      ['headBase', 'headTop', 123],
      ['navel', 'neckHub', 165],
      ['pelvisHub', 'navel', 147],
    ]) {
      const hit = overlap(root, tip, mix(q.p[lo], b.p[lo], t), mix(q.p[hi], b.p[hi], t), r);
      if (hit) return { fraction: t, point: hit.x, kind: 'body' };
    }
  }
}
export function slashPlan(pair, r) {
  const bases = pair.map((d) => groundfall(d.frames, { travel: 0, spatial: true })[0].target);
  const art = r.art || 'freestyle',
    timing = artTiming('normal', art);
  const gap = 1550 + r.range,
    amp = { realistic: 0.84, inspired: 1, freestyle: 1.16, wild: 1.25 }[art];
  return chains.map((words, b) => {
    const lead = b % 2,
      states = [],
      events = [],
      cuts = [];
    for (const [slot, word] of words.entries()) {
      const src = swingKeys(word, 'normal'),
        load = src.keys[2],
        act = src.keys[3],
        plane = unit(planes[word]);
      const contact = Math.round((timing?.strike ?? src.strike) * 36) + (slot ? 0 : 2),
        guard = (b + slot) % 3 !== 1;
      const heavy = word === 'cleave',
        span = heavy ? 7 : 5;
      function pose(t, kick = 0) {
        const x = t - contact,
          wind = ease((t - 1) / (contact - span)),
          release = ease((x + span) / (span * 2));
        const reset = ease((x - span - 1) / (38 - contact - span)),
          work = wind * (1 - reset);
        const strike = wind * (1 - ease((x - 1) / (span + 4)));
        const angle = 1.45 * amp * (1 - 2 * release);
        const turnDeg = load.shoulders + (act.shoulders - load.shoulders) * ease((x + span + 3) / (span * 2));
        const phase = x < -span ? 'Load' : x <= span ? 'Cut' : x <= span + 3 ? 'Follow through' : 'Recover';
        const row = bases.map((base, j) => {
          const active = j === lead,
            sign = j ? -1 : 1;
          const step = active ? ease((t - 3) / (contact - 3)) * (1 - ease((t - contact - 4) / (34 - contact))) : 0;
          const land = shift(base, [0, heavy ? 235 : 186, 0]);
          const { p, contacts } =
            step > 0 ? transfer(base, land, step, 'L') : { p: { ...base }, contacts: { L: true, R: true } };
          const root = p.pelvisHub,
            delta = sub(root, base.pelvisHub);
          const twist = active ? (turnDeg * 0.019 + 0.18 * release) * work : -0.11 * strike;
          const lean = active ? strike * (0.12 + (act.hinge || 0) * 0.005) - 0.09 * wind * (1 - release) : -kick * 0.22;
          for (const key of ['navel', 'neckHub', 'shoulderL', 'shoulderR', 'headBase', 'headTop']) {
            const [X, Y, H] = turn(sub(p[key], root), twist);
            p[key] = add(root, [X, Y * cos(lean) + H * sin(lean), H * cos(lean) - Y * sin(lean)]);
          }
          const block = active ? 0 : guard ? wind * (1 - reset) : 0;
          const shield = alignGrip(
            p,
            'L',
            add(
              delta,
              mix([-347 - 105 * work, 310 - 190 * work, 1160], [0, 446 - 85 * kick, 1320 + plane[2] * 126], block),
            ),
          );
          const ready = [340, 240, 1090],
            v = active ? work : 0;
          const extension = 305 + (330 - 15 * heavy) * cos(angle);
          const lateral = 300 * sin(angle) * (1 - 0.23 * release);
          const target = add([95 - 110 * release, extension, 1320 - (heavy ? 90 : 25) * release], mul(plane, lateral));
          const hand = mix(ready, target, v);
          if (!active) {
            hand[0] += 115 * work;
            hand[1] -= work * 162;
          }
          const fist = alignGrip(p, 'R', add(hand, delta));
          const line = add([-0.09, cos(angle), 0], mul(plane, sin(angle)));
          const forward = unit(sub(fist, p.wristR));
          const axis = unit(mix(unit(mix([0.45, 0.32, 0.86], line, v)), forward, 0.14));
          const tip = add(fist, mul(axis, 830)),
            pommel = add(fist, mul(axis, -115));
          const edge = unit(cross(cross(axis, plane), axis));
          const world = ([x, y, z]) => [sign * x, sign * (y - gap / 2), z];
          return {
            p: Object.fromEntries(Object.entries(p).map(([k, v]) => [k, world(v)])),
            contacts,
            hand: world(shield),
            fist: world(fist),
            tip: world(tip),
            pommel: world(pommel),
            edge: [sign * edge[0], sign * edge[1], edge[2]],
            gaze: j * PI,
          };
        });
        row.word = word;
        row.phase = phase;
        row.cut = x >= -span - 1 && x <= span + 1;
        return row;
      }
      const raw = Array.from({ length: 40 }, (_, i) => pose(i));
      let hit;
      for (let i = contact - span; i <= contact + span && !hit; i++) {
        const h = trace(raw[i - 1], raw[i], lead);
        if (h) {
          hit = { ...h, u: slot * 40 + i, word, stop: heavy ? 4 : 2 };
          events.push(hit);
        }
      }
      // Hold the impact pose, bounce on a shield, carry the blade through a scored hit.
      for (let i = 0; i < 40; i++) {
        const age = hit ? slot * 40 + i - hit.u : -1;
        let t = i;
        if (age >= 0) {
          const start = hit.u - slot * 40 - 1 + hit.fraction;
          t =
            age < hit.stop
              ? start
              : start + ((39 - start) * (age - hit.stop + 1)) / (40 - (hit.u - slot * 40) - hit.stop);
          if (hit.kind === 'guard' && age >= hit.stop)
            t = start * (1 - ease((age - hit.stop + 1) / (40 - (hit.u - slot * 40) - hit.stop)));
        }
        const recoil = age < 0 ? 0 : sin(PI * sat((age - hit.stop + 1) / (39 - (hit.u - slot * 40) - hit.stop + 1)));
        const row = pose(t, recoil);
        if (age >= 0 && age < hit.stop) row.phase = 'Hit stop';
        else if (age >= 0 && hit.kind === 'guard') row.phase = 'Rebound';
        states.push(row);
      }
      cuts.push({ word, hit: hit?.kind ?? 'miss', contact });
    }
    return {
      lead,
      move: words.join(' + '),
      gap,
      angle: 0,
      evade: 0,
      states,
      events,
      cuts,
      event: events[0] ?? null,
      key: 'fistR',
    };
  });
}

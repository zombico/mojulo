import { groundfall, knee } from './groundfall.js';
import { resistance, negotiate, profiles } from './pressure.js';
import { yieldBody } from './contact.js';
const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t),
  sub = (a, b) => a.map((x, i) => x - b[i]),
  len = (v) => Math.hypot(...v);
const smooth = (t) => ((t = Math.min(1, Math.max(0, t))), t * t * (3 - 2 * t));
const both = { L: true, R: true };
const schoolPose = new WeakMap();
function rest(d) {
  if (!schoolPose.has(d)) schoolPose.set(d, groundfall(d.frames, { travel: 0, spatial: true })[0].target);
  return schoolPose.get(d);
}
function grip(p, s, goal) {
  const h = p['shoulder' + s],
    v = sub(goal, h),
    r = len(v);
  const f = lerp(h, goal, Math.min(1, 653 / r)),
    w = lerp(h, f, 1 - 81 / Math.max(145, len(sub(f, h))));
  p['elbow' + s] = knee(h, w, [s === 'L' ? -0.68 : 0.68, -0.2, -1], 306, 270);
  p['wrist' + s] = w;
  p['fist' + s] = f;
  return f;
}
export const lessons = [
  { name: 'Jade Court', chief: 'Sentinel', weapon: false, focus: 'Receive the strike with your lead hand.' },
  { name: 'Ember Hall', chief: 'Conqueror', weapon: false, focus: 'Brace before contact and return from the guard.' },
  {
    name: 'Iron Pavilion',
    chief: 'Duelist',
    weapon: true,
    focus: 'Cover the line with your shield, then return with the wooden sword.',
  },
];
// A rep is a paired receiving drill on two planted marks. Coordinates are mm, +Y forward.
export function lessonFrame(
  pair,
  lesson,
  t,
  { high = true, reply = null, at = 0, ret = false, weighted = true, attempt = true } = {},
) {
  const armed = lesson.weapon,
    gap = armed ? 1550 : 880,
    lead = ret ? 0 : 1,
    guard = 1 - lead;
  const bases = pair.map(rest),
    height = high ? 1470 : 1050;
  const attack = Number(attempt) * smooth((t - 22) / 16) * (1 - smooth((t - 44) / 18));
  const cover = reply === null ? 0 : smooth((t - at) / 7) * (1 - smooth((t - 46) / 13));
  const direction = armed ? 720 : 58;
  const pivot = armed ? 390 : 375;
  const equip = (j, offset, drive) => {
    // Load over the rear leg before delivery. Settle before the next repetition.
    const load = smooth((t - 2) / 17) * (1 - smooth((t - 19) / 12));
    const reset = smooth((t - 44) / 9) * (1 - smooth((t - 53) / 20));
    const pre = j === lead && attempt ? load * (76 - 10 * pair[j].w.rank) + reset * 36 : load * 13;
    offset += pre;
    let p = yieldBody(bases[j], [0, 1, 0], offset, both);
    const def = j === guard,
      c = def ? cover : 0;
    const reach = def ? 0 : drive;
    const turn = (j === lead && attempt ? 0.34 : -0.11) * load;
    const base = p.pelvisHub;
    for (const k of ['shoulderL', 'shoulderR', 'neckHub', 'headBase', 'headTop', 'navel']) {
      const [x, y, z] = sub(p[k], base);
      p[k] = [
        base[0] + x * Math.cos(turn) + y * Math.sin(turn),
        base[1] + y * Math.cos(turn) - x * Math.sin(turn),
        base[2] + z,
      ];
    }
    const idle = [-310, 315, 1190];
    const hand = grip(
      p,
      'L',
      lerp(idle, [0, pivot, reply ? 1470 : 1050], c).map((x, k) => (k === 1 ? x - offset : x)),
    );
    const aim = lerp([300, 180, 1040], [0, 180, height], smooth(reach / 0.5));
    aim[1] += 460 * smooth((reach - 0.45) / 0.55);
    aim[1] -= offset;
    const fist = grip(p, 'R', aim);
    const pitch = armed ? (1 - smooth(reach / 0.45)) * 1.24 : 0;
    const tip = [fist[0], fist[1] + direction * Math.cos(pitch), fist[2] + direction * Math.sin(pitch)];
    return { p, tip, hand, fist };
  };
  const target = equip(guard, 0, 0);
  const test = (r) => {
    const tip = equip(lead, 0, r).tip;
    const radial = Math.hypot(tip[0] + target.hand[0], tip[2] - target.hand[2]);
    const blocked = radial <= (armed ? 234 : 117);
    // Resolve the near face of the guard or the padded torso target.
    const stop = gap - (blocked ? target.hand[1] + (armed ? 32 : 58) : 235);
    return { depth: tip[1] - stop, blocked, radial };
  };
  const raw = test(attack);
  let move = attack;
  if (raw.depth > 0) {
    let lo = 0,
      hi = attack;
    for (let n = 0; n < 12; n++) {
      const mid = (lo + hi) / 2;
      if (test(mid).depth > 0) hi = mid;
      else lo = mid;
    }
    move = lo;
  }
  const power = pair.map(({ w }, j) =>
    resistance(
      { ...profiles[w.style], brace: j === guard ? 0.32 + 0.65 * cover : 0.65 },
      1,
      j === lead ? 1.8 * attack : 0,
    ),
  );
  const shares = weighted ? negotiate(...power) : [0.5, 0.5];
  const recoil = Math.min(110, Math.max(0, raw.depth));
  const bodies = pair.map((_, j) => {
    // At contact, displace both actors while keeping the active grip on the moving surface.
    const back = recoil * shares[j];
    const out = equip(j, back, move);
    if (j === lead && recoil) {
      const wanted = equip(j, 0, move).fist.slice();
      wanted[1] += recoil * shares[guard];
      out.fist = grip(out.p, 'R', wanted);
      out.tip = [
        out.fist[0],
        out.fist[1] + direction * Math.cos((1 - smooth(move / 0.45)) * (armed ? 1.24 : 0)),
        out.fist[2] + direction * Math.sin((1 - smooth(move / 0.45)) * (armed ? 1.24 : 0)),
      ];
    }
    const sign = j ? -1 : 1,
      world = ([x, y, z]) => [sign * x, sign * (y - gap / 2), z];
    const p = Object.fromEntries(Object.entries(out.p).map(([k, v]) => [k, world(v)]));
    return { p, tip: world(out.tip), hand: world(out.hand), fist: world(out.fist), contacts: both, gaze: j * Math.PI };
  });
  const point = bodies[lead].tip;
  const stopped = raw.depth >= 0 && raw.blocked;
  const contact = raw.depth >= 0;
  return { bodies, shares, point, move, contact, stopped, lead, recoil, height, armed };
}

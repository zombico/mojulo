/**
 * hero-kick — A KICK out of the guard (hero-stance.js), the body strikes' leg: the front kick a brawler throws to put a man
 * through a wall (a push kick to the chest, driven off the rear leg), solved from what the kick is for, never keyed angle
 * by angle:
 *
 *   READY → LOAD → CHAMBER → CONTACT → RETRACT → PLANT → READY
 *
 *   • THE LOAD. The weight goes onto the standing (lead) foot first, the body over it, so the kicking foot comes off the
 *     floor light.
 *   • THE CHAMBER. The kicking knee is drawn up to the waist and folded (`chamber` { hip, knee }): the leg loaded like a
 *     spring, the foot under the knee.
 *   • THE DRIVE. The hips square to the target as the knee opens (`turn`: the stance's bladed facing turned to it), the
 *     sole driven out along the line to CONTACT at the opponent's middle (`aim`: its share of the way from the kicker's
 *     own navel to its chest, on an opponent its size), the leg near straight (`extend` { hip, knee }). The trunk leans
 *     back against it (`lean`, the hinge's degrees) so the weight stays over the standing foot.
 *   • THE RETRACT. The knee comes back to the chamber before the foot goes down (a kick is pulled back, never dropped).
 *   • THE PLANT. The foot set back down where it came from, and the guard again.
 *   • THE STANDING FOOT holds where it stands throughout; the body's centre of mass is carried over it (the rig's
 *     `shift`) while the other foot is in the air, its knee given as much bend as lets it reach the floor (`sink`).
 *   • THE HANDS keep the guard throughout; the eyes stay on the target.
 *
 * The guard is right-led, so `kick` kicks with the rear (left) leg; `kickLeft` is its exact mirror. A kick gives its
 * clip (a one-shot from the stance's held pose back to it), its contact (time, point: the sole) and its CHECKS (the machine
 * gate): the sole's height against the aim and its reach ahead, the leg's extension at contact, the standing foot's slide,
 * the centre of mass over the standing foot while the other is up, the ends on the stance. Pure and deterministic.
 */
import { rigNodesAt, HAND_POSES } from './station-loft-rig.js';
import { keyedClip, mirrored } from './hero-jump.js';
import { elbowsDown } from './hero-elbow.js';
import { stanceState, comOf } from './hero-stance.js';
import { HIP_CONE } from './hero-vault.js';

/**
 * The kicks, each from the right-led guard. `leg` the kicking leg (L the rear's).
 *   chamber  { hip, knee } degrees at the chamber: the hip's pitch forward (past the swivel's cone, HIP_CONE, carried
 *            on by the rig's `seat<S>`, as a knee drive's is: hero-vault.js), the knee's fold
 *   extend   { hip, knee } degrees at contact          turn  the share of the stance's bladed facing turned square
 *   lean     the trunk's hinge at contact (degrees, − back)    aim  share of the way from the navel to the chest
 *   timing   { load, chamber, contact, retract, plant } shares of the clip       seconds  its length
 */
export const KICKS = Object.freeze({
  // (the front kick, a push kick off the rear leg: the kick a game's `kick` word plays)
  kick: Object.freeze({
    from: 'guard', leg: 'L', seconds: 0.68, chamber: Object.freeze({ hip: 112, knee: 118 }), extend: Object.freeze({ hip: 112, knee: 0 }),
    turn: 1, lean: -14, aim: 0.25, timing: Object.freeze({ load: 0.14, chamber: 0.32, contact: 0.46, retract: 0.62, plant: 0.82 }),
    serves: Object.freeze(['front kick', 'push kick', 'teep', 'kick']),
  }),
});
export const KICK_NAMES = Object.freeze(Object.keys(KICKS).flatMap((n) => [n, `${n}Left`]));

const r4 = (x) => Math.round(x * 1e4) / 1e4, r1 = (x) => Math.round(x * 10) / 10;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// the sole's middle: halfway from the ankle to the ball
const soleOf = (n, L) => [0, 1, 2].map((i) => (n[L.hock][i] + n[L.toeBase][i]) / 2);

/**
 * Solve a kick on a rig: { name, from, leg, seconds, clip, keys, contact: { t (seconds), at (the sole, rig frame) },
 * checks, serves }.
 * @param {string} name  a KICK_NAMES name (`<name>Left` the mirror)
 * @param {object} R     a validated rig
 */
export function heroKick(name, R, { seconds } = {}) {
  const left = /Left$/.test(name), base = left ? name.slice(0, -4) : name, K = KICKS[base];
  if (!K) throw new Error(`hero-kick: no kick '${name}' (have ${KICK_NAMES.join(', ')})`);
  const T = seconds ?? K.seconds, solved = solveKick(K, R);
  const keys = left ? mirrored(solved.keys) : solved.keys;
  const clip = keyedClip({ seconds: T, keys }, R);
  const leg = left ? (K.leg === 'L' ? 'R' : 'L') : K.leg;
  const at = left ? [-solved.contact[0], solved.contact[1], solved.contact[2]] : solved.contact;
  return { name, from: left ? `${K.from}Left` : K.from, leg, seconds: T, clip, keys, contact: { t: r4(K.timing.contact * T), at: at.map(r4) }, serves: [...K.serves],
    checks: kickChecks(R, clip, { leg, contact: K.timing.contact, aim: left ? [-solved.aim[0], solved.aim[1], solved.aim[2]] : solved.aim }) };
}

function solveKick(K, R) {
  const st = stanceState(K.from, R), { S, ball } = st, rest = R.joints, legs = R.legs, tm = K.timing;
  const kick = K.leg, stand = kick === 'L' ? 'R' : 'L', F = st.facing;
  // (the standing leg's reach to its foot: the hock within its leg's length of the hip)
  const legLenOf = (s) => dist(rest[legs[s].knee], rest[legs[s].hip]) + dist(rest[legs[s].hock], rest[legs[s].knee]);
  const toFeet = Object.fromEntries(['L', 'R'].flatMap((s) => [[`out${s}`, r4((ball[s][0] - rest[legs[s].toeBase][0]) * Math.sign(rest[legs[s].hip][0]))], [`foot${s}`, r4(ball[s][1] - rest[legs[s].toeBase][1])]]));
  // THE PHASES: each a body (the facing, the lean, the kicking leg's angles, how much it is off the floor)
  const P = {
    // (`over`: the share of the weight carried over the standing foot, all of it from the load, before the foot lifts)
    ready: { facing: F, lean: S.lean, hip: 0, knee: 0, up: 0, over: 0 },
    load: { facing: F, lean: S.lean * 0.6, hip: 10, knee: 18, up: 0, over: 1 },
    chamber: { facing: lerp(F, F * (1 - K.turn), 0.5), lean: lerp(S.lean, K.lean, 0.4), ...K.chamber, up: 1, over: 1 },
    contact: { facing: F * (1 - K.turn), lean: K.lean, ...K.extend, up: 1, over: 1 },
    retract: { facing: lerp(F, F * (1 - K.turn), 0.6), lean: lerp(S.lean, K.lean, 0.5), ...K.chamber, up: 1, over: 1 },
    plant: { facing: F, lean: S.lean, hip: 0, knee: 0, up: 0, over: 1 },
  };
  // the trunk at a phase: the stance's, its facing and hinge the phase's, the eyes kept on the target (the head turned
  // back by what the hips turned, as the stance turns it)
  const trunkOf = (p) => {
    const turned = p.facing - F;
    return { ...st.trunk, facing: r1(p.facing), hinge: r1(p.lean), ...(st.trunk.glance !== undefined ? { glance: r1(st.trunk.glance - turned) } : {}),
      head: { ...(st.trunk.head ?? {}), pitch: r1(p.lean * 0.7) } };
  };
  // (the hip past the swivel's cone carried on by the rig's seat, as hero-vault.js drives a knee)
  const legOf = (p) => (p.up > 0 ? { [`hip${kick}`]: { pitch: r1(Math.min(p.hip, HIP_CONE)) }, [`knee${kick}`]: r1(p.knee), ...(p.hip > HIP_CONE ? { [`seat${kick}`]: r1(Math.min(60, p.hip - HIP_CONE)) } : {}) } : {});
  const splay = { splayL: S.toes.L, splayR: -S.toes.R };
  // the weight over the standing foot's middle while the other is up, at the stance's share between
  // the feet while both are down: the core carried by the rig's shift, two corrections for what the leg and the lean move
  // (the stance as it is played, its feet planted: the standing foot's middle, splayed, halfway from its ball to its
  // ankle; and where the centre of mass stands in it)
  // (its stance's hands, as the stance holds them: the guard's fists, throughout)
  const hands = Object.fromEntries(['L', 'R'].filter((h) => S.hands?.[h]?.hand).map((h) => [`fingers${h}`, { ...HAND_POSES[S.hands[h].hand] }]));
  const held = { t: 0, pose: { ...st.held, ...hands }, ...toFeet, sink: st.sink, groundL: 1, groundR: 1, heelL: S.heel, heelR: 0 };
  const n0 = rigNodesAt(R, keyedClip({ seconds: 1, keys: [held, { ...held, t: 1 }] }, R).fn(0)).nodes, restCom = comOf(n0);
  const footMid = (s) => [(n0[legs[s].toeBase][0] + n0[legs[s].hock][0]) / 2, (n0[legs[s].toeBase][1] + n0[legs[s].hock][1]) / 2];
  const sinkFor = (pose) => {
    let sink = st.sink;
    for (let i = 0; i < 80; i++) {
      const n = rigNodesAt(R, { ...pose, sink, support: 'none' }).nodes, L = legs[stand];
      const hock = [ball[stand][0], ball[stand][1] - 0.03, rest[L.hock][2]];
      if (dist(hock, n[L.hip]) <= 0.97 * legLenOf(stand)) return r4(sink);
      sink += 0.004;
    }
    return r4(sink);
  };
  const bodyAt = (p) => {
    const trunk = trunkOf(p), lg = legOf(p), pose0 = { ...trunk, ...st.arms, ...lg };
    // (the centre of mass's ground point carried `over` of the way from where the stance holds it to the standing foot)
    let shift = [0, 0], sink = sinkFor(pose0);
    if (p.over > 0) {
      const want = [lerp(restCom[0], footMid(stand)[0], p.over), lerp(restCom[1], footMid(stand)[1], p.over)];
      for (let k = 0; k < 6; k++) {
        const n = rigNodesAt(R, elbowsDown(R, { ...pose0, shift: { x: shift[0], y: shift[1] }, sink, support: 'none' })).nodes, c = comOf(n);
        shift = [shift[0] + (want[0] - c[0]), shift[1] + (want[1] - c[1])];
        sink = sinkFor({ ...pose0, shift: { x: shift[0], y: shift[1] } });
      }
    }
    return { pose: { ...pose0, ...splay, ...hands, shift: { x: r4(shift[0]), y: r4(shift[1]) } }, sink };
  };
  const at = (name, t, ground) => { const B = bodyAt(P[name]); return { t, pose: B.pose, sink: B.sink, ...toFeet, groundL: 1, groundR: 1, [`ground${kick}`]: ground, heelL: S.heel, heelR: 0 }; };
  // (the ends are the stance's held key exactly: a kick plays from the ready pose and back to it)
  const keys = [
    held,
    at('load', tm.load, 1),
    at('chamber', tm.chamber, 0),
    at('contact', tm.contact, 0),
    at('retract', tm.retract, 0),
    at('plant', tm.plant, 1),
    { ...held, t: 1 },
  ];
  // THE CONTACT: the sole's middle at contact (halfway from the ankle to the ball), and the aim it is for (an opponent its
  // size squared up ahead: the height `aim` of the way from the kicker's own navel to its chest, in the stance)
  const nC = rigNodesAt(R, { ...keys[3].pose, sink: keys[3].sink, support: 'none' }).nodes, sole = soleOf(nC, legs[kick]);
  const chest = (n0.shoulderL[2] + n0.shoulderR[2]) / 2 - 0.12, navel = n0.navel[2];
  return { keys, contact: sole, aim: [0, sole[1], lerp(navel, chest, K.aim)] };
}

/**
 * The machine gate on a kick's clip: { height (metres the sole stands off the aim's height at contact), reach (metres
 * ahead of the standing foot at contact), knee (degrees the kicking knee stays bent at contact), plant (the most the
 * standing foot slides, metres), balance (the least margin of the centre of mass's ground point inside the standing foot
 * while the other is up, metres: under 0, outside it), ends (metres the first and last frames are off the stance) }.
 */
/** metres over its rest height the kicking foot's ball stands when it is off the floor (the balance read from there) */
export const UP = 0.02;
export function kickChecks(R, clip, { leg, contact, aim }) {
  const N = 80, legs = R.legs, stand = leg === 'L' ? 'R' : 'L';
  const frames = Array.from({ length: N + 1 }, (_, i) => rigNodesAt(R, clip.fn(i / N)).nodes);
  const nC = rigNodesAt(R, clip.fn(contact)).nodes, L = legs[leg];
  const sole = soleOf(nC, L), toe0 = frames[0][legs[stand].toeBase];
  const a = nC[L.hip], b = nC[L.knee], c = nC[L.hock], u1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u2 = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
  const knee = (Math.acos(clamp((u1[0] * u2[0] + u1[1] * u2[1] + u1[2] * u2[2]) / (Math.hypot(...u1) * Math.hypot(...u2)), -1, 1)) * 180) / Math.PI;
  let plant = 0, balance = Infinity;
  frames.forEach((n) => {
    const f = n[legs[stand].toeBase];
    plant = Math.max(plant, Math.hypot(f[0] - toe0[0], f[1] - toe0[1]));
    // (while the other foot is off the floor, its ball UP over its rest height (the guard's raised heel is still on it):
    // the standing foot's sole, its ball, its tip and its heel, about the centre of mass)
    if (n[L.toeBase][2] - R.joints[L.toeBase][2] > UP) {
      const S = legs[stand], q = comOf(n), pts = [n[S.toeBase], n[S.toeTip], n[S.hock]].map((p) => [p[0], p[1]]);
      // (a sole a hand wide: its line widened 4 cm each side)
      const side = (p) => [[p[0] - 0.04, p[1]], [p[0] + 0.04, p[1]]], poly = pts.flatMap(side);
      balance = Math.min(balance, marginOf(poly, q));
    }
  });
  const ends = Math.max(...Object.keys(frames[0]).map((k) => dist(frames[0][k], frames[N][k])));
  return { height: r4(Math.abs(sole[2] - aim[2])), reach: r4(sole[1] - toe0[1]), knee: r1(knee), plant: r4(plant), balance: r4(balance), ends: r4(ends) };
}
function marginOf(pts, q) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const r of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], r) <= 0) lo.pop(); lo.push(r); }
  for (const r of p.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], r) <= 0) up.pop(); up.push(r); }
  const H = lo.slice(0, -1).concat(up.slice(0, -1));
  let m = Infinity;
  for (let i = 0; i < H.length; i++) { const a = H[i], b = H[(i + 1) % H.length], e = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(e[0], e[1]); m = Math.min(m, (e[0] * (q[1] - a[1]) - e[1] * (q[0] - a[0])) / l); }
  return m;
}

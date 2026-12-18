import { knee } from '../../lib/graph/versus/groundfall.js';
import { sample, world, guard } from '../../lib/graph/versus/crossing.js';
import { bodyContact } from '../../lib/graph/versus/hit.js';
import { channels, articulate } from '../../lib/graph/versus/reactions.js';
const { min, max, sin, cos } = Math;
const sat = (x) => min(1, max(0, x)),
  ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
const mix = (a, b, t) => a + (b - a) * t;
const add = (a, b) => a.map((x, i) => x + b[i]),
  sub = (a, b) => a.map((x, i) => x - b[i]);
const pitch = ([x, y, z], a) => [x, y * cos(a) + z * sin(a), z * cos(a) - y * sin(a)];
const yaw = ([x, y, z], a) => [x * cos(a) - y * sin(a), y * cos(a) + x * sin(a), z];
export function attack(clips, t, tune = [61, 53, 62]) {
  const pulse = (a, b) => ease((t - a) / (b - a));
  const phase =
    t <= 0
      ? 82.414 * (1 + t)
      : 82.414 -
        8 * pulse(0, 0.134) +
        22 * pulse(0.134, 0.491) -
        24 * pulse(0.48, 0.89) +
        84 * (0.31 * pulse(0.89, 1.29) + 0.69 * pulse(1.18, 2.08));
  const f = sample(clips.greatsword, phase);
  const turn = 0.08 * pulse(0, 0.16) - 0.16 * pulse(0.16, 0.45) + 0.08 * pulse(0.45, 0.78);
  const lean =
    0.035 * pulse(0, 0.16) - 0.035 * pulse(0.32, 0.49) + 0.045 * pulse(0.5, 0.675) - 0.045 * pulse(0.69, 0.86);
  const rot = (q) => pitch(yaw(q, turn), lean);
  const p = f.p,
    o = p.pelvisHub,
    place = (q) => add(o, rot(sub(q, o)));
  for (const k in p) if (!/^(toe|heel|ankle|knee|hip|pelvis)/.test(k)) p[k] = place(p[k]);
  const u = sat((t - 0.74) / 0.63);
  const arc = 4 * u * (1 - u);
  const pull =
    tune[0] * (pulse(0.145, 0.26) - pulse(0.33, 0.48)) +
    tune[1] * (pulse(0.48, 0.63) - pulse(0.72, 0.9)) +
    tune[2] * arc;
  const dip = 68 * (pulse(0.5, 0.58) - pulse(0.58, 0.67)) + 102 * (pulse(1.31, 1.43) - pulse(1.43, 1.72));
  const a = world(
    { p, tip: place(f.tip), butt: place(f.butt), normal: rot(f.normal), guardAxis: rot(f.guardAxis) },
    [0, 680 * ease(u), 410 * arc],
    0,
  );
  return adjust(a, pull, dip, arc);
}
function adjust(a, pull, dip = 0, arc = 0) {
  const p = a.p,
    delta = [0, -pull, -dip],
    pole = {};
  for (const s of ['L', 'R']) pole[s] = sub(p['knee' + s], p['hip' + s]);
  for (const k in p) if (!/^(ankle|toe|heel|knee)/.test(k)) p[k] = add(p[k], delta);
  for (const s of ['L', 'R']) {
    for (const k of ['ankle', 'toe', 'heel'])
      p[k + s] = add(p[k + s], [0, (s === 'L' ? -70 : 35) * arc, (s === 'L' ? 225 : 80) * arc]);
    p['knee' + s] = knee(p['hip' + s], p['ankle' + s], pole[s], 441, 504);
  }
  return { ...a, tip: add(a.tip, delta), butt: add(a.butt, delta) };
}
function blend(a, b, u) {
  const c = {};
  for (const k in a) if (k !== 'feet') c[k] = mix(a[k], b[k], u);
  c.feet = {};
  for (const k of ['L', 'R']) c.feet[k] = a.feet[k].map((v, i) => mix(v, b.feet[k][i], u));
  return c;
}
export function defender(target, t, events) {
  let c;
  for (const { at, id } of events) {
    if (t < at) break;
    const u = t - at;
    if (id === 'knockdown') {
      const down = channels(u + 0.095, id);
      down.travel += 350;
      for (const k of ['L', 'R']) down.feet[k][0] += 350;
      c = blend(c, down, ease(u / 0.37));
    } else {
      const next = channels(u, id);
      if (!c) c = next;
      else {
        const old = blend(c, channels(0, 'light'), ease(u / 0.16));
        for (const k of ['lift', 'travel', 'lean', 'turn', 'head', 'arm', 'fore']) next[k] += old[k];
        c = next;
      }
    }
  }
  return c ? articulate(target, c) : target;
}
export function chain(clips, distance = 2350, tune) {
  const target = world(guard(clips.sword, 0), [0, distance, 0], Math.PI),
    events = [];
  const raw = (t) => ({ a: attack(clips, t, tune), b: defender(target, t, events) });
  for (const [id, lo, hi, stop] of [
    ['light', -0.1, 0.012, 0.033],
    ['medium', 0.16, 0.41, 0.05],
    ['launcher', 0.49, 0.79, 0.083],
    ['knockdown', 0.9, 1.24, 0.108],
  ]) {
    const probe = (t) => {
      const { a, b } = raw(t);
      return bodyContact(a, b);
    };
    let at = lo;
    while (at <= hi && !probe(at)) at += 0.001;
    if (at > hi) break;
    let l = at - 0.001;
    for (let j = 0; j < 18; j++) {
      const m = (l + at) / 2;
      if (probe(m)) at = m;
      else l = m;
    }
    events.push({ id, at, stop, point: probe(at).x, body: probe(at).l });
  }
  // Pull the attacker's upper body just outside the torso capsule. Solve
  // knees again with the original foot anchors. Use only during contact.
  function pose(t) {
    const { a, b } = raw(t);
    if (!bodyContact(a, b)) return { a, b };
    let lo = 0,
      hi = 16;
    const probe = (mm) => bodyContact({ p: { fistR: sub(a.p.fistR, [0, mm, 0]) }, tip: sub(a.tip, [0, mm, 0]) }, b);
    while (hi < 512 && probe(hi)) hi *= 2;
    for (let i = 0; i < 18; i++) {
      const m = (lo + hi) / 2;
      if (probe(m)) lo = m;
      else hi = m;
    }
    return { a: adjust(a, hi), b };
  }
  // Shared playback clock. Freeze both the attacker and the reaction through hit stop.
  let pause = 0;
  for (const e of events) {
    e.time = 1 + e.at + pause;
    pause += e.stop;
  }
  function play(seconds) {
    let t = seconds - 1,
      count = 0,
      beat = null;
    for (const e of events) {
      if (seconds < e.time) break;
      count++;
      beat = e;
      t -= min(seconds - e.time, e.stop);
    }
    const age = beat ? seconds - beat.time : Infinity;
    const stage = !beat
      ? 'Approach'
      : age < beat.stop
        ? 'Impact'
        : count === 1
          ? 'Return cut'
          : count === 2
            ? 'Load'
            : count === 3
              ? 'Pursuit'
              : age < 0.47
                ? 'Slam'
                : age < 1
                  ? 'Down'
                  : age < 1.76
                    ? 'Get up'
                    : 'Ready';
    return { ...pose(t), stage, count, age, point: beat?.point };
  }
  return { events, pose, play, duration: 4 + pause };
}

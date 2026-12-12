// The same plan supplies picture cues for Studio and ordinary game scene beats.
// Coordinates are local to the handoff. Along points towards the giver, across keeps the camera on one side.
import { composeDrama } from '../film/dramaturgy.js';
import { streamOf } from '../city/plan/dice.js';

const r = (n) => Math.round(n * 1000) / 1000;
const cards = {
  espionage: ['escalation', 1.2, 0.42, 0.46, 0.32, 0.38, 0.74, 0.9],
  suspense: ['suspense', 1.45, 0.85, 0.62, 0.29, 0.43, 0.76, 0.7],
  impact: ['sakuga', 0.87, 0.25, 0.31, 0.24, 0.48, 0.92, 0.75],
};
const validPoint = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
export function planExchange(spec, worldSeed = 0) {
  const {
    cast,
    prop,
    centre,
    heading = 90,
    departure,
    headgear,
    seed = worldSeed,
    treatment = 'espionage',
    duration = 2.8,
  } = spec ?? {};
  if (
    !Array.isArray(cast) ||
    cast.length !== 2 ||
    ![...cast, prop, ...(headgear !== undefined ? [headgear] : [])].every((x) => typeof x === 'string' && x.trim()) ||
    new Set([...cast, prop, headgear]).size !== 4 ||
    !validPoint(centre) ||
    !Number.isFinite(heading) ||
    !Number.isInteger(seed) ||
    typeof treatment !== 'string' ||
    !Object.hasOwn(cards, treatment) ||
    !Number.isFinite(duration) ||
    duration < 2.6 ||
    duration > 6 ||
    !Array.isArray(departure) ||
    departure.length !== 2 ||
    !departure.every(validPoint) ||
    Object.keys(spec).some(
      (k) => !['cast', 'prop', 'centre', 'heading', 'departure', 'headgear', 'seed', 'treatment', 'duration'].includes(k),
    )
  )
    throw Error(
      'exchange needs two distinct cast ids, prop, centre, two departure points, optional headgear, heading, integer seed, treatment (espionage, suspense, impact) and duration 2.6–6',
    );
  const [giver, taker] = cast;
  const [arc, slide, pause, ...weights] = cards[treatment];
  const drama = composeDrama(
    { arc, seed },
    ['release', 'anticipation', 'commitment', 'contact', 'reversal', 'reveal'].map((id, i) => ({
      id,
      who: cast,
      moment: [{ opens: prop }, { delays: prop }, {}, { importance: 1 }, {}, { resolves: prop }][i],
    })),
  );
  const rng = streamOf(seed, 'exchange', prop);
  const yaw = (heading * Math.PI) / 180,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const pt = (x, y, z) => [r(centre[0] + x * s + y * c), r(centre[1] - x * c + y * s), ...(z === undefined ? [] : [z])];
  const beats = [],
    cues = [];
  let clock = 0;
  let angle = 0;
  const mark = (id) => {
    const beat = drama.beats.find((b) => b.id === id);
    const camera = beat?.cinematic.treatment ?? 'classic';
    angle = { classic: 0, wonder: 0.14, intimidation: -0.14 }[camera];
    cues.push({ id, at: clock, camera, emphasis: beat?.emphasis ?? 0 });
  };
  const shot = (frame, on, opts = {}) =>
    beats.push({ shot: { frame, on, cut: true, fov: Math.round(43 + rng() * 8), ...opts } });
  const wait = (seconds) => {
    beats.push({ wait: seconds });
    clock = r(clock + seconds);
  };
  const act = (...ops) => beats.push({ do: ops });
  const travel = (who, to, seconds, clip, face) => ({
    glide: { who, to, seconds, ...(clip ? { clip } : {}), ...(face !== undefined ? { face } : {}) },
  });
  const lens = (x, y, z, on, h) =>
    shot('two', on, { from: pt(x * (0.94 + 0.12 * rng()), y + 0.12 * x * angle, r(z * (1 + angle))), lookH: h });
  const sum = weights.reduce((a, b) => a + b);
  const [reach, dive, lock, roll] = weights.map((w) => r((duration * w) / sum));
  const recover = r(duration - reach - dive - lock - roll);
  mark('release');
  lens(1.55, 1.32, 0.31, [prop], 0.03);
  act(
    { spawn: { who: prop, at: pt(0, 1.6, 0.025) } },
    travel(prop, pt(0, 0, 0.025), slide),
    travel(giver, pt(0, 2.05), slide, 'offer', heading - 180),
  );
  wait(slide);
  mark('anticipation');
  shot('close', [taker], { move: 'push', far: 1.3, side: -1 });
  wait(pause);
  mark('commitment');
  lens(3.7, 0, 0.64, cast, 0.89);
  act(travel(taker, pt(-0.08, -0.69), r(reach + dive), 'reach', heading));
  wait(reach);
  act(travel(giver, pt(0.08, 0.73), dive, 'rush', heading - 180));
  wait(dive);
  mark('contact');
  lens(2.5, -0.85, 1.49, cast, 1.03);
  act(
    travel(giver, pt(0.21, 0.59), lock, 'brace'),
    travel(taker, pt(-0.21, -0.59), lock, 'brace'),
    { shake: { k: treatment === 'impact' ? 0.45 : 0.15, for: 0.16 } },
    { puff: { is: 'dust', at: pt(0, 0, 0.04) } },
  );
  if (treatment === 'impact') {
    wait(r(lock * 0.5));
    lens(1.25, -0.2, 1.25, cast, 1.05);
    wait(r(lock - r(lock * 0.5)));
  } else wait(lock);
  mark('reversal');
  lens(1.25, 1.75, 5.35, cast, 0.64);
  act(
    { pin: { who: prop, target: taker, bone: 'handL' } },
    travel(giver, [pt(0.65, 0), pt(0.22, -1.23)], roll, 'rollForward', heading),
    travel(taker, [pt(-0.65, 0), pt(-0.22, 1.23)], roll, 'rollForward', heading - 180),
    ...(headgear ? [travel(headgear, [pt(0.66, 0.08, 1.32), pt(0.95, -0.23, 0.13), pt(1.28, -0.42, 0.09)], roll)] : []),
  );
  wait(roll);
  if (headgear) lens(1.9, -1, 0.36, [headgear], 0.02);

  act(travel(giver, pt(0.22, -1.35), recover, 'recover'), travel(taker, pt(-0.22, 1.35), recover, 'recover'));
  if (!headgear) {
    // Hold the crossing until the taker's head clears the bottom of the close-up.
    const rise = r(recover * 0.29);
    wait(rise);
    lens(0.79, 0.12, 1.52, [taker], 1.42);
    wait(r(recover - rise));
  } else wait(recover);
  mark('separation');
  // Anchor the departing two-shot. A camera orbiting the widening pair can back through a wall.
  const [left, right] = departure;
  const distance = Math.max(4.5, Math.hypot(right[0] - left[0], right[1] - left[1]) * 1.25);
  const eye = pt(0, -distance, 2.15);
  shot('two', cast, {
    from: [r(eye[0] + (left[0] + right[0]) / 2 - centre[0]), r(eye[1] + (left[1] + right[1]) / 2 - centre[1]), eye[2]],
    lookH: 1,
  });
  const [a, b] = departure,
    face = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  act(
    ...cast.map((who, i) => ({
      glide: { who, to: departure[i], seconds: i ? 1.75 : 1.43, walk: 'paced', face: r(i ? face + 180 : face) },
    })),
  );
  wait(1.82);
  mark('reveal');
  shot('close', [prop], { lookH: 0, far: 1.1, yaw: r(face + 180) });
  wait(0.74);
  shot('close', [taker], { side: 1, far: 1, lookH: 1.5, move: 'push' });
  wait(0.85);
  return { beats, cues, seconds: clock, treatment, seed, arc };
}

export function directLevelScene(scene, seed) {
  if (!Array.isArray(scene.beats) || !scene.beats.some((b) => b?.exchange !== undefined)) return scene;
  return {
    ...scene,
    beats: scene.beats.flatMap((b) => {
      if (b?.exchange === undefined) return [b];
      if (Object.keys(b).length !== 1) throw Error('exchange is a beat of its own');
      return planExchange(b.exchange, seed).beats;
    }),
  };
}

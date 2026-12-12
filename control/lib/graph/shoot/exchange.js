import { directReveals } from './reveal.js';
// The same plan supplies picture cues for Studio and ordinary game scene beats.
// Coordinates are local to the handoff. Along points towards the giver, across keeps the camera on one side.
import { composeDrama } from '../film/dramaturgy.js';
import { streamOf } from '../city/plan/dice.js';

const r = (n) => Math.round(n * 1000) / 1000;
const cards = {
  espionage: ['escalation', 1.2, 0.42, 0.43, 0.44, 0.48, 0.67, 0.78],
  suspense: ['suspense', 1.45, 0.85, 0.53, 0.44, 0.5, 0.66, 0.67],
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
    looseProp,
    seed = worldSeed,
    treatment = 'espionage',
    duration = 2.8,
    approach,
    propWidth = 0.36,
  } = spec ?? {};
  if (
    !Array.isArray(cast) ||
    cast.length !== 2 ||
    ![...cast, prop, ...(headgear !== undefined ? [headgear] : [])].every((x) => typeof x === 'string' && x.trim()) ||
    new Set([...cast, prop, headgear]).size !== 4 ||
    (looseProp !== undefined && (typeof looseProp !== 'string' || !looseProp.trim() || headgear !== undefined || [...cast, prop].includes(looseProp))) ||
    !validPoint(centre) ||
    !Number.isFinite(heading) ||
    !Number.isInteger(seed) ||
    typeof treatment !== 'string' ||
    !Object.hasOwn(cards, treatment) ||
    !Number.isFinite(duration) ||
    duration < 2.6 ||
    duration > 6 ||
    !Number.isFinite(propWidth) || propWidth < 0.04 || propWidth > 1 ||
    (approach !== undefined && (!Number.isFinite(approach) || approach < 1 || approach > 4)) ||
    !Array.isArray(departure) ||
    departure.length !== 2 ||
    !departure.every(validPoint) ||
    Object.keys(spec).some(
      (k) => !['cast', 'prop', 'centre', 'heading', 'departure', 'headgear', 'looseProp', 'seed', 'treatment', 'duration', 'approach', 'propWidth'].includes(k),
    )
  )
    throw Error(
      'exchange needs two distinct cast ids, prop, centre, two departure points, optional headgear or looseProp, heading, integer seed, treatment (espionage, suspense, impact), propWidth 0.04–1, approach 1–4 and duration 2.6–6',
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
  // Small props need a closer insert and less floor clearance. Keep the two-shot at human scale.
  const scale = Math.min(1, Math.sqrt(propWidth / 0.36));
  const floor = r(0.025 * scale * scale);
  mark('release');
  // Bring the card down with the offering hand. The slide takes over at its lowest key.
  const lower = r(slide * 0.65);
  lens(1.82, 1.04, 0.56, [giver], 0.59);
  act(
    { spawn: { who: prop, at: pt(-0.29, 1.38, 0.2) } },
    { pin: { who: prop, target: giver, bone: 'handR' } },
    travel(giver, pt(0, 2.05), slide, 'offer', heading - 180),
  );
  wait(lower);
  lens(1.18 * scale, 1.12 * scale, 0.57 * scale, [prop], 0.03 * scale);
  act(travel(prop, [pt(-0.24, 1.22, floor), pt(0, 0, floor)], r(slide * 0.69)));
  wait(r(slide * 0.69));
  mark('anticipation');
  // Two measured steps. The final footfall carries across the cut to the giver.
  const walk = approach ?? r(1 + pause * 1.4);
  const glance = r(Math.min(0.64, walk * 0.4));
  const lead = walk >= 2 ? r(walk * 0.36) : 0;
  if (lead) lens(1.89, -0.42, 0.81, [taker], 1.12);
  act({ glide: { who: taker, to: pt(0.19, -0.76), seconds: walk, walk: 'paced', face: heading } });
  if (lead) wait(lead);
  shot('two', cast, { from: pt(5.35 + 0.28 * rng(), -0.42, 0.74 + angle), fov: 48, lookH: 0.85 });
  wait(r(walk - glance - lead));
  lens(0.63, 1.02, 1.52, [giver], 1.43);
  act(travel(giver, pt(0, 2.05), r(glance + reach), 'gather', heading - 180));
  wait(glance);
  mark('commitment');
  act(travel(taker, pt(0.27, -0.56), r(reach + dive), 'reach', heading));
  // Stay on the decision through the glance back up, then show the plant and the whole leap.
  const hold = r(reach * 0.41);
  wait(hold);
  lens(4.05, 0.48, 0.54, cast, 0.73);
  wait(r(reach - hold));
  act(travel(giver, pt(0.14, 0.81), dive, 'rush', heading - 180));
  const insert = r(dive * 0.28);
  wait(r(dive - insert));
  // Cut on motion, while both hands are still above the card. Anchor on the actors as the prop rises.
  if (scale < 0.75) lens(-1.85 * scale, 0.12, 0.41, [prop], 0.08);
  else lens(1.68 * scale, -0.32 * scale, 0.24 * scale, cast, 0.26 * scale);
  wait(insert);
  mark('contact');
  if (looseProp) {
    // The collision interrupts the first pickup. Keep the two objects legible on opposite
    // sides of the crossing, then let the actors choose independently.
    lens(2.32, 0.33, 1.15, cast, 0.83);
    act(
      travel(giver, pt(0.17, 0.53), lock, 'brace'),
      travel(taker, pt(-0.13, -0.49), lock, 'snatch'),
      travel(prop, pt(0.04, 0.53, floor), lock),
    );
    const hit = r(lock * 0.45);
    wait(hit);
    mark('drop');
    act(
      travel(looseProp, [pt(0.85, -0.54, 0.055), pt(1.06, -0.82, 0.028)], r(lock - hit + 0.23)),
      { shake: { k: treatment === 'impact' ? 0.38 : 0.17, for: 0.12 } },
    );
    const cut = r((lock - hit) * 0.36);
    wait(cut);
    lens(2.29, -1.34, 0.28, [looseProp], 0.08);
    wait(r(lock - hit - cut + 0.31));
    mark('reversal');
    shot('two', cast, { from: pt(1.25 + rng() * 0.2, 1.42, 5.8), lookH: 0.28, fov: 53 });
    act(
      travel(giver, [pt(0.69, 0), pt(1.24, -1.43)], roll, 'rollForward', heading),
      travel(taker, [pt(-0.7, 0), pt(-0.31, 1.21)], roll, 'rollForward', heading - 180),
    );
    wait(roll);
    mark('choice');
    // A brief overhead hold lets the eye locate BOTH prizes before cutting in.
    const chase = r(recover * 0.86);
    act(
      travel(giver, pt(1.34, -1.36), chase, 'reach', heading),
      travel(taker, pt(-0.24, 1.07), r(chase + 0.12), 'reach', heading - 180),
    );
    const overhead = r(chase * 0.56);
    wait(overhead);
    lens(2.04, -0.31, 0.36, [looseProp], 0.12);
    wait(r(chase - overhead));
    act(
      { pin: { who: looseProp, target: giver, bone: 'handL' } },
      travel(giver, pt(1.33, -1.38), 0.54, 'snatch'),
    );
    wait(0.12);
    mark('reveal');
    lens(0.89, 0.18, 0.49, [prop], 0.08);
    act(
      { pin: { who: prop, target: taker, bone: 'handL' } },
      travel(taker, pt(-0.29, 1.11), 0.42, 'snatch'),
    );
    wait(0.42);
    mark('separation');
    const [a, b] = departure;
    const face = r(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI);
    const paced = (who, to, seconds) => ({ glide: { who, to, seconds, walk: 'paced', face } });
    lens(3.95, -2.4, 1.28, cast, 0.95);
    act(paced(taker, b, 1.65), travel(giver, pt(1.33, -1.38), 0.46, 'recover'));
    wait(0.46);
    act(paced(giver, a, 1.19));
    shot('two', cast, {
      from: [r((a[0]+b[0])/2 + 2.5 * s - 6.9 * c), r((a[1]+b[1])/2 - 2.5 * c - 6.9 * s), 2.25],
      lookH: 1, fov: 59,
    });
    wait(1.19);
    return { beats, cues, seconds: clock, treatment, seed, arc };
  }
  act(
    { pin: { who: prop, target: taker, bone: 'handL' } },
    travel(giver, pt(0.21, 0.59), lock, 'brace'),
    travel(taker, pt(-0.21, -0.59), lock, 'snatch'),
    { shake: { k: treatment === 'impact' ? 0.35 : 0.08, for: 0.12 } },
  );
  if (treatment === 'impact') {
    wait(r(lock * 0.5));
    lens(1.25, -0.2, 1.25, cast, 1.05);
    wait(r(lock - r(lock * 0.5)));
  } else wait(lock);
  mark('reversal');
  lens(1.25, 1.75, 5.35, cast, 0.64);
  act(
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
  shot('close', [prop], { lookH: 0, far: Math.max(0.5, r(1.1 * scale)), ...(scale < 0.75 ? { fov: 18 } : {}), yaw: r(face + 180) });
  wait(0.74);
  shot('close', [taker], { side: 1, far: 1, lookH: 1.5, move: 'push' });
  wait(0.85);
  return { beats, cues, seconds: clock, treatment, seed, arc };
}

export function directLevelScene(scene, seed, levels) {
  if (scene.handsFree !== undefined) {
    const { handsFree, ...rest } = scene;
    if (typeof handsFree !== 'boolean') throw Error('handsFree is a boolean');
    const plan = directLevelScene(rest, seed, levels);
    return { ...plan, beats: plan.beats.map(b => b?.shot ? { ...b, shot: { handsFree, ...b.shot } } : b) };
  }
  scene = directReveals(scene, seed, levels);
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

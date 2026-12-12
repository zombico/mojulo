// Pure sequence planning. An expectation is an editorial question, never a claim about a viewer.
import { isDeepStrictEqual } from 'node:util';
import { streamOf, strHash } from '../city/plan/dice.js';
import { direct } from '../shoot/director.js';
import { stageOrder } from '../shoot/blocking.js';
import { READ_PAD } from '../persona/read.js';

const arcs = {
  escalation: [0.2, 0.38, 0.52, 0.78, 1, 0.28],
  suspense: [0.18, 0.5, 0.75, 0.86, 1, 0.17],
  explosive: [0.38, 0.9, 0.48, 0.94, 1, 0.22],
  heroic: [0.28, 0.45, 0.62, 0.88, 1, 0.58],
  comedy: [0.22, 0.65, 0.83, 0.27, 0.49, 1],
  sakuga: [0.24, 0.58, 0.88, 0.54, 1, 0.32],
};
const types =
  'intent anticipation commitment release transit interruption contact reveal reversal reaction consequence resolution'.split(
    ' ',
  );
const fail = (message) => {
  throw Error('dramaturgy: ' + message);
};
const fields = (v, keys) => {
  if (!v || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).some((k) => !keys.includes(k)))
    fail('expected ' + keys.join(', '));
};
const list = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const round = (n) => Math.round(n * 1000) / 1000;

// Water-fill with hard duration limits, then distribute integer ticks by largest remainder.
function allocate(weights, total, min, max) {
  const result = weights.map(() => min);
  let left = total - min * weights.length;
  if (left < 0 || total > max * weights.length) fail('duration outside the supported range for this event count');
  while (left) {
    const active = weights.map((w, i) => ({ i, w })).filter(({ i }) => result[i] < max);
    const sum = active.reduce((s, a) => s + a.w, 0);
    const parts = active.map(({ i, w }) => ({ i, n: (left * w) / sum }));
    for (const { i, n } of parts) {
      const add = Math.min(max - result[i], Math.floor(n));
      result[i] += add;
      left -= add;
    }
    for (const { i } of parts.sort((a, b) => (b.n % 1) - (a.n % 1)))
      if (left && result[i] < max) {
        result[i]++;
        left--;
      }
  }
  return result;
}

export function composeDrama(spec, events) {
  fields(spec, ['arc', 'duration', 'seed', 'blocking', 'performance', 'impactFrames']);
  const {
    arc = 'escalation',
    seed = 0,
    duration = events.length * 6,
    blocking = false,
    performance = true,
    impactFrames = true,
  } = spec;
  if (
    !events.length ||
    events.length > 128 ||
    typeof arc !== 'string' ||
    !Object.hasOwn(arcs, arc) ||
    !Number.isInteger(seed) ||
    !Number.isFinite(duration) ||
    typeof blocking !== 'boolean' ||
    typeof impactFrames !== 'boolean' ||
    ![true, false, 'expressive', 'restrained'].includes(performance)
  )
    fail('check arc, seed, duration, blocking, performance and impactFrames');
  const open = new Map(),
    seen = new Set(),
    advice = [];
  const moments = events.map((e, i) => {
    if (!Array.isArray(e.who) || !e.who.length || new Set(e.who).size !== e.who.length)
      fail('needs distinct cast members for ' + e.id);
    if (seen.has(e.id)) fail('duplicate event ' + e.id);
    seen.add(e.id);
    if (e.directed !== undefined && typeof e.directed !== 'boolean') fail('directed must be boolean');
    const m = e.moment === undefined ? {} : e.moment;
    fields(m, ['type', 'importance', 'opens', 'delays', 'resolves', 'withhold']);
    const {
      type = types.includes(e.id) ? e.id : i === 0 ? 'intent' : i === events.length - 1 ? 'resolution' : 'anticipation',
      importance = 0.5,
      withhold = false,
    } = m;
    if (
      !types.includes(type) ||
      !Number.isFinite(importance) ||
      importance < 0 ||
      importance > 1 ||
      typeof withhold !== 'boolean'
    )
      fail('invalid moment ' + e.id);
    for (const key of ['delays', 'resolves', 'opens'])
      for (const q of list(m[key])) {
        if (typeof q !== 'string' || !q.trim()) fail('expectation needs a name');
        if (key === 'opens') {
          if (open.has(q)) fail(q + ' already open');
          open.set(q, e.id);
        } else if (!open.has(q)) fail(e.id + ' refers to unopened ' + q);
        else if (key === 'resolves') open.delete(q);
      }
    const x = events.length === 1 ? 4 : (i * 5) / (events.length - 1),
      j = Math.floor(x),
      curve = arcs[arc];
    const level = curve[j] + (curve[Math.min(5, j + 1)] - curve[j]) * (x - j);
    const climax = ['release', 'contact', 'reversal', 'reveal'].includes(type);
    const weight = (0.15 + importance) * (0.25 + level) * (climax ? 1.6 : 1);
    const wait = ['anticipation', 'intent', 'interruption'].includes(type) || list(m.delays).length;
    const pace =
      arc === 'comedy' && type === 'reaction'
        ? 5
        : arc === 'suspense' && wait
          ? 4
          : arc === 'explosive' && climax
            ? 0.35
            : arc === 'heroic' && climax
              ? 3
              : arc === 'sakuga' && type === 'release'
                ? 0.45
                : 1;
    return {
      id: e.id,
      type,
      withhold,
      importance,
      level: round(level),
      opens: list(m.opens),
      delays: list(m.delays),
      resolves: list(m.resolves),
      pending: [...open.keys()],
      weight,
      pace: pace * (0.8 + importance * 0.4),
    };
  });
  for (const [q, scene] of open)
    advice.push({
      id: 'open-question',
      scene,
      says: 'Still unresolved: ' + q,
      try: 'Resolve it in a later moment or leave the ending open deliberately.',
    });
  const emphasis = allocate(
    moments.map((m) => m.weight),
    100,
    0,
    100,
  );
  const lengths = allocate(
    moments.map((m) => m.pace),
    Math.round(duration * 1000),
    blocking ? 4000 : 2000,
    60000,
  );
  const peak = emphasis.indexOf(Math.max(...emphasis));
  // Search a bounded set of edits. Penalize consecutive repeats and reuse of the same lens treatment.
  let beam = [{ score: 0, path: [] }];
  for (const m of moments) {
    const rng = streamOf(seed, 'drama', m.id);
    const preferred =
      arc === 'heroic' || arc === 'explosive' || arc === 'sakuga'
        ? 'intimidation'
        : arc === 'suspense'
          ? 'wonder'
          : 'classic';
    const options = ['classic', 'wonder', 'intimidation'].map((t) => ({
      t,
      score: rng() * 0.7 + (t === preferred ? 0.45 : 0) + (m.type === 'reaction' && t === 'classic' ? 0.55 : 0),
    }));
    beam = beam
      .flatMap((b) =>
        options.map(({ t, score }) => ({
          score: b.score + score - (b.path.at(-1) === t ? 0.85 : 0) - (b.path.at(-2) === t ? 0.2 : 0),
          path: [...b.path, t],
        })),
      )
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
  }
  let at = 0;
  const beats = moments.map(({ pace, weight, ...m }, i) => {
    const seconds = lengths[i] / 1000,
      parts = events[i].who;
    const major = i === peak;
    const event =
      m.type === 'resolution' || m.type === 'reaction'
        ? 'victory'
        : m.type === 'reversal' || m.type === 'contact'
          ? 'transformation'
          : parts.length > 1 && ['release', 'commitment'].includes(m.type)
            ? 'boss-entrance'
            : 'discovery';
    const cinematic = {
      event,
      seed: strHash(seed + '|' + m.id),
      duration: seconds,
      treatment: beam[0].path[i],
      blocking: blocking && parts.length > 1 && !m.withhold,
      performance:
        performance === true ? (major || emphasis[i] > 100 / events.length ? 'expressive' : 'restrained') : performance,
      rhythm: m.withhold
        ? 'withhold'
        : arc === 'comedy' && m.type === 'reaction'
          ? 'linger'
          : arc === 'suspense'
            ? 'delay'
            : arc === 'explosive' || arc === 'sakuga'
              ? 'rush'
              : 'classic',
      ...(arc === 'sakuga' && major ? { accent: impactFrames ? 'ink' : 'hold' } : {}),
    };
    // Share the feature shot's centre with animation and sound on the planned film clock.
    const [setup, feature] = direct(cinematic, parts);
    const cue = round(at + setup.for + feature.for / 2);
    const beat = { ...m, at: round(at), cue, seconds, emphasis: emphasis[i], major, cinematic };
    at += seconds;
    return beat;
  });
  return { arc, seed, duration: round(at), beats, advice };
}

function lower(b, who) {
  const c = b.cinematic;
  return {
    cinematic: c,
    ...(c.blocking
      ? stageOrder(c, who)
      : { script: who[0] + ' waits ' + (c.duration - READ_PAD.lead - READ_PAD.tail).toFixed(3) + ' seconds.' }),
  };
}

export function followsPlan(scene, event, beat) {
  if (!event.directed || scene.camera !== undefined) return false;
  const before = lower(beat, event.who);
  return ['script', 'marks', 'cinematic'].every((k) => isDeepStrictEqual(before[k], scene[k]));
}

// Compare to the previous generated values before replacing anything edited by hand.
export function reflowFilm(F, previous) {
  if (!F.order?.dramaturgy) return F;
  const B = F.order,
    plan = composeDrama(B.dramaturgy, B.events);
  const old = previous?.order?.dramaturgy ? composeDrama(previous.order.dramaturgy, previous.order.events) : null;
  return {
    ...F,
    scenes: F.scenes.map((scene) => {
      const i = B.events.findIndex((e) => e.id === scene.id);
      if (i < 0 || !B.events[i].directed) return scene;
      const prior = old?.beats.find((b) => b.id === scene.id);
      if (previous && !prior) return scene;
      if (
        prior &&
        !followsPlan(
          scene,
          previous.order.events.find((e) => e.id === scene.id),
          prior,
        )
      )
        return scene;
      const { marks, ...rest } = scene;
      return { ...rest, ...lower(plan.beats[i], B.events[i].who) };
    }),
  };
}

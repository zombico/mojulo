import { solveClassical } from '../science-worlds/classical/solve.js';
import { solveQuantum } from '../science-worlds/quantum/solve.js';
import { sampleDerivativeExact } from '../views/math/derivative-view.js';
import { streamOf } from '../city/plan/dice.js';
import { mountStudy } from './explain-player.js';

const topics = ['pendulum', 'orbit', 'derivative', 'double-slit'];
const seed = { type: 'integer', minimum: 0, maximum: 4294967295 };
export const explainSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    cuts: {type:'array',minItems:2,maxItems:2,items:{type:'number'},description:'Two increasing fractions of the five-second pendulum cutscene.'},
    cutscene: {
      type: 'boolean',
      description: 'Embed a dramatized 3D pendulum film. Requires local ffmpeg and topic pendulum or all.',
    },
    topic: { enum: ['all', ...topics] },
    modelSeed: seed,
    directionSeed: seed,
    presentationSeed: seed,
  },
};
function checked(r) {
  if (!r.held) throw Error('Study failed solver checks: ' + r.gates.map((g) => g.id).join(', '));
  return r;
}
const round = (x) => +x.toFixed(6);
function motion(orbit, value) {
  const au = 1.496e11;
  const model = orbit
    ? {
        bodies: [
          { id: 'sun', mass: 1.989e30, at: [0, 0, 0] },
          { id: 'planet', mass: 5.97e24, at: [au, 0, 0], v: [0, value * 1000, 0] },
        ],
        laws: [{ law: 'gravity-newton' }],
        duration: 31536000,
      }
    : {
        bodies: [{ id: 'bob', mass: 1, at: [value * Math.sin(Math.PI / 3), 0, value * 0.5] }],
        laws: [{ law: 'gravity-uniform' }, { law: 'rod', between: ['bob', [0, 0, value]] }],
        duration: 4,
      };
  const {
    tracks: { t, bodies: b },
    series,
  } = checked(solveClassical({ model }));
  const frames = t.flatMap((time, i) => {
    if (orbit && i % 10) return [];
    const xy = orbit ? [0, 1].map((k) => (b.planet.x[i][k] - b.sun.x[i][k]) / au) : [b.bob.x[i][0], b.bob.x[i][2]];
    return [
      [
        ...xy,
        orbit ? Math.hypot(...b.planet.v[i].map((v, k) => v - b.sun.v[i][k])) / 1000 : series.ke[i],
        orbit ? time / 86400 : time,
      ].map(round),
    ];
  });
  const event = frames.findIndex((f, i) => i && f[2] >= frames[i - 1][2] && f[2] > frames[i + 1]?.[2]);
  if (event < 0) throw Error('Missing peak');
  return { name: value + (orbit ? ' km/s' : ' m'), frames, event, anchor: orbit ? [0, 0] : [0, value] };
}
function derivative(a) {
  const { samples, slope, fAt } = sampleDerivativeExact({ scenario: 'parabola', at: a });
  return {
    name: 'a = ' + a,
    curve: samples.map((p) => [p.x, p.fx]),
    anchor: [a, fAt],
    slope,
    event: 100,
    frames: Array.from({ length: 201 }, (_, i) => {
      const h = 2 * (1 - i / 200),
        x = a + h;
      return [x, x * x, i === 200 ? slope : (x * x - fAt) / h, h].map(round);
    }),
  };
}
function diffraction(s, seed) {
  const { run, observed } = checked(
    solveQuantum({
      model: {
        system: 'plane',
        plane: { size: '24 nm', points: 128 },
        laws: [{ law: 'slits', count: 2, width: '1 nm', separation: s + ' nm', at: '-3 nm' }],
        state: { packet: { at: '-7 nm', width: ['1 nm', '3 nm'], energy: '2 eV' } },
        duration: '13 fs',
        detections: 400,
        seed,
      },
    }),
  );
  const bins = 61,
    counts = Array(bins).fill(0);
  const frames = run.shots.map((t) => {
    const k = Math.round(((Math.sin(t) + 1) * (bins - 1)) / 2);
    counts[k]++;
    return [k, counts[k], counts.slice()];
  });
  return { name: s + ' nm', frames, event: 99, spacing: observed.fringes.spacing };
}
function study(id, seed) {
  switch (id) {
    case 'orbit':
      return {
        id,
        title: 'Around the Sun',
        parameter: 'Launch speed',
        question: 'Which planet reaches its closest approach first?',
        note: 'Newtonian two-body model • initial radius 1 AU • relative positions in AU • symbols enlarged',
        runs: [25.5, 29.5].map((v) => motion(true, v)),
        beats: [
          'Trace the path from the same starting distance.',
          'At closest approach, relative speed peaks.',
          'Compare the distance covered in one year.',
        ],
      };
    case 'pendulum':
      return {
        id,
        title: 'The swing',
        parameter: 'Rod length',
        question: 'Which bob crosses the bottom first?',
        note: 'Ideal rod • 1 kg • release at 60° • gravity 9.8 m/s² • coordinates in metres',
        runs: [1, 1.6].map((v) => motion(false, v)),
        beats: [
          'Both start at rest at the same angle.',
          'Kinetic energy peaks near the lowest point.',
          'Compare the rhythm over four seconds.',
        ],
      };
    case 'derivative':
      return {
        id,
        title: 'From secant to tangent',
        parameter: 'Point on x²',
        question: 'Which point has the steeper tangent?',
        note: 'Mojulo exact derivative • y = x² • positive h shrinks to zero • equal axis scales',
        runs: [0, 1].map(derivative),
        beats: [
          'Two points determine a secant.',
          'Shrink the gap and watch the slope change.',
          'At h = 0 use the analytic limit, 2a.',
        ],
      };
    case 'double-slit': {
      const runs = [3, 5].map((s) => diffraction(s, seed));
      return {
        id,
        title: 'Interference',
        parameter: 'Slit separation',
        question: 'Which separation produces closer fringes?',
        note: 'Quantum plane solver • 2 eV packet • 1 nm openings • sampled far field in sin θ • model seed ' + seed,
        runs,
        max: Math.max(...runs.flatMap((r) => r.frames.at(-1)[2])),
        beats: [
          'Each detection adds one count.',
          'Look for clusters in the sampled angles.',
          'Compare the model fringe spacing with the noisy counts.',
        ],
      };
    }
  }
}
export function buildExplanation(options) {
  if (options?.cutscene !== undefined) throw Error('Use produceExplanation for cutscene options');
  const result = prepare(options);
  return { ...result, html: renderStudy(result.studies) };
}

export async function produceExplanation(options) {
  const result = prepare(options);
  if (options.cutscene) {
    const { swingFrame, captureFilm } = await import('./explain-film.js');
    const study = result.studies.find((s) => s.id === 'pendulum');
    for (const run of study.runs) {
      const mp4 = await captureFilm((u) => swingFrame(run, study.direction, u, 960, options.cuts));
      run.film = 'data:video/mp4;base64,' + mp4.toString('base64');
    }
    result.recipe.cutscene = true;
  }
  return { ...result, html: renderStudy(result.studies) };
}

function prepare(options) {
  if (
    !options ||
    typeof options !== 'object' ||
    Array.isArray(options) ||
    Object.keys(options).some((k) => !Object.hasOwn(explainSchema.properties, k))
  )
    throw Error('Invalid explain options');
  const { topic = 'all', modelSeed = 91, directionSeed = 91, presentationSeed = 91 } = options;
  if (
    !explainSchema.properties.topic.enum.includes(topic) ||
    ![modelSeed, directionSeed, presentationSeed].every((x) => Number.isInteger(x) && x >= 0 && x <= seed.maximum)
  )
    throw Error('Expected an explain topic and unsigned 32-bit seeds');
  if (
    options.cutscene !== undefined &&
    (typeof options.cutscene !== 'boolean' || (options.cutscene && !['all', 'pendulum'].includes(topic)))
  )
    throw Error('cutscene requires pendulum or all and a boolean');
  const studies = (topic === 'all' ? topics : [topic]).map((id) => ({
    ...study(id, modelSeed),
    direction: streamOf(directionSeed, 'study', id)(),
    style: Math.floor(streamOf(presentationSeed, 'palette', id)() * 4),
  }));
  const {cuts}=options;
  if(cuts!==undefined && (!options.cutscene || !Array.isArray(cuts) || cuts.length!==2 ||
      !cuts.every(Number.isFinite) || !(0<cuts[0] && cuts[0]<cuts[1] && cuts[1]<1)))
    throw Error('cuts needs a cutscene and two increasing fractions inside (0,1)');
  const recipe = { topic, modelSeed, directionSeed, presentationSeed, ...(cuts?{cuts}:{}) };
  return { recipe, studies };
}
function renderStudy(studies) {
  return (
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mojulo · Field studies</title><main></main><script>(' +
    mountStudy.toString() +
    ')(document.querySelector("main"),' +
    JSON.stringify(studies).replaceAll('<', '\\u003c') +
    ')</script>'
  );
}

import { planLesson } from './lesson.js';
// Each instrument owns one controlled relationship. User text never selects
// a solver, changes a unit, or overrides the model's fixed conditions.
const instruments = {
  pulsar: {
    question: 'Which viewing angle gives the closest alignment with a magnetic pole?',
    base: { kind: 'pulsar-view', scenario: 'oblique' },
    param: 'inclination', outcome: 'peakAlignment', x: 'Viewing angle', y: 'Peak alignment',
    unitX: '°', unitY: 'dimensionless', bounds: [0,88], values: [0,15,35,55,74,88],
    fixed: 'One rotation of the oblique pulsar at a fixed magnetic tilt.',
    limit: 'Geometric alignment alone cannot predict the observed flux.',
    read: r => r.peakAlignment,
  },
  lensing: {
    question: 'How far apart do two images of one beacon appear as lens mass increases?',
    base: { kind: 'relativistic-view', scenario: 'lens-pair' },
    param: 'mass', outcome: 'imageSeparation', x: 'Lens mass', y: 'Angular gap',
    unitX: 'M☉', unitY: '°', bounds: [5,20], values: [5,8,11,14,17,20],
    fixed: 'Observer at 900 km coordinate radius. Distant beacon 6° off axis.',
    limit: 'Two direct images of a nonrotating lens without a disk.',
    read: r => r.observed.imageSeparation.value,
  },
  interference: {
    question: 'How does the distance between two slits affect the spacing of bright fringes?',
    base: { kind: 'quantum-view', scenario: 'double-slit' },
    param: 'separation', outcome: 'fringeSpacing', x: 'Slit center separation', y: 'Fringe spacing',
    unitX: 'nm', unitY: 'Δ sin θ', bounds: [3,6.75], values: [3,3.75,4.5,5.25,6,6.75],
    fixed: '2 eV electron packet, two 1 nm openings and seed 17.',
    limit: 'Central peaks from the simulated angular distribution. Detection angles are sampled.',
    read: r => r.observed.fringes.spacing,
  },
  projectile: {
    question: 'Can two different launch angles land at the same distance?',
    base: { kind: 'mechanics-view', scenario: 'projectile', v0: 18, g: 9.8 },
    param: 'angle', outcome: 'range', x: 'Launch angle', y: 'Horizontal range',
    unitX: '°', unitY: 'm', bounds: [5,85], values: [15,30,40,45,50,60,75],
    fixed: '18 m/s launch speed, gravity 9.8 m/s² and level ground.',
    limit: 'Uniform gravity with no air resistance.',
    read: r => {
      const s = r.series[0].samples;
      return +Math.hypot(...[0,1].map(i => s.at(-1).pos[i] - s[0].pos[i])).toFixed(6);
    },
  },
};

export function planExperiment(design) {
  if (!design || typeof design !== 'object' || Array.isArray(design)) throw Error('Supply an experiment design object.');
  const keys = Object.keys(design);
  if (!keys.length) return { catalog: Object.keys(instruments).map(lab => planExperiment({lab})) };
  for (const k of keys) if (!['lab','values','baseline','question','prediction','preview','lesson'].includes(k))
    throw Error('Unsupported design field: ' + k);
  const {lab, prediction = '', preview = false} = design;
  if (typeof lab !== 'string' || !Object.hasOwn(instruments,lab)) throw Error('Choose a lab from design: {}.');
  const {read, values: defaults, question: prompt, ...meta} = instruments[lab];
  const {values = defaults, question = prompt} = design;
  const [min,max] = meta.bounds;
  if (!Array.isArray(values) || values.length < 2 || values.length > 12 || new Set(values).size !== values.length ||
      !Array.from(values).every(v => Number.isFinite(v) && v >= min && v <= max))
    throw Error(`Supply 2–12 distinct values between ${min} and ${max} ${meta.unitX}.`);
  const {baseline = values[0]} = design;
  if (!values.includes(baseline)) throw Error('The baseline must be one of the selected values.');
  if (typeof preview !== 'boolean' || typeof question !== 'string' || !question.trim() || question.length > 120 ||
      typeof prediction !== 'string' || prediction.length > 400 || /[\r\n]/.test(question+prediction))
    throw Error('Supply a single-line question (1–120 characters), optional prediction (up to 400) and boolean preview.');
  const lesson = design.lesson === undefined ? {} : {lesson:planLesson(design.lesson,lab,values)};
  return { ...structuredClone(meta), ...lesson, lab, values:[...values], question:question.trim(), prediction:prediction.trim(), baseline };
}

export function verifyReading(plan, row, result) {
  if (result.ref !== row.ref || result.kind !== plan.base.kind || result.held === false ||
      result.gates?.some(g => !g.ok)) throw Error('Failed experiment checks for ' + row.ref);
  const value = instruments[plan.lab].read(result);
  if (!Number.isFinite(value) || value !== row.outcomes[plan.outcome]) throw Error('Sweep and recipe disagree for ' + row.ref);
  return value;
}

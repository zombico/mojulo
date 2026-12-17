import { capabilities } from './capabilities.js';
import { examples } from './examples.js';

const canonical = value => JSON.stringify(value, (_, item) =>
  item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(k => [k, item[k]])) : item);

export function validate(records) {
  const ids = new Set();
  for (const r of records) {
    if (!r.id || ids.has(r.id)) throw Error('Missing or duplicate capability ID');
    ids.add(r.id);
    if (!r.sources?.length || !r.sources.every(s => typeof s === 'string' && s.trim()))
      throw Error('Missing source for ' + r.id);
    if (!r.change?.quantity || !r.change.unit || !r.fixed?.length || !r.limit || !r.outputs?.length)
      throw Error('Incomplete capability ' + r.id);
    for (const p of r.outputs) {
      if (!p.quantity || !p.unit || !p.frame || !p.access ||
          !['computed','observed','illustrative','decorative'].includes(p.provenance))
        throw Error('Missing port or provenance for ' + r.id);
    }
  }
  return ids;
}

// The register records creation/export only. A review never transfers by title,
// planner name, or renderer, even if two cards share identical visuals.
export function coverage(cards, bindings = examples, records = capabilities) {
  const ids = validate(records);
  const seen = new Set();
  for (const b of bindings) for (const key of b.capabilities)
    if (!ids.has(key)) throw Error('Unknown capability ' + key);
  const sorted = [...cards].sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return sorted.map(row => {
    if (seen.has(row.id)) throw Error('Duplicate card ' + row.id);
    seen.add(row.id);
    const known = bindings.filter(b => b.card === row.id);
    const matches = known.filter(b => ['minted','webgpu-exported'].includes(row.status) && row.manifest === b.manifest && row.create?.id === row.id &&
      canonical(row.create.params) === canonical(b.params));
    const keys = [...new Set(matches.flatMap(b => b.capabilities))].sort();
    return { ...row, capabilityIds:keys, review:keys.length ? 'source-traced' : known.length ? 'changed' : 'unreviewed' };
  });
}

// Match compositions by typed producer outputs. Only a shipped connection
// carries an executable recipe. Missing adapters stay visible as design gaps.
const proposals = [
  {
    change:'mass', observe:'image-separation', unit:'deg',
    needs:[['escape-direction','unit vector','world Z up','computed']], outcome:'computed',
    recipe:'scripts/webgpu-geocube/lensing-notebook.mjs',
    output:{quantity:'image-separation',unit:'deg',frame:'observer',provenance:'computed',access:'get_exhibit observed.imageSeparation.value'},
    limit:'Two direct images only. Schwarzschild lens, 5–20 solar masses.',
    fixed:['900 km coordinate radius','distant beacon 6° off axis','no disk'],
    compare:'Sweep mass with relativistic-view scenario lens-pair and outcome imageSeparation.',
    adapters:[],unresolved:[],assets:['Optional illustrative panorama shared by both views']
  },
  {
    change:'light-bending', observe:'sky-separation', unit:'deg',
    needs:[['escape-direction','unit vector','world Z up','computed'],['ray-fate','category','observer','computed']], outcome:'computed',
    recipe:'scripts/webgpu-geocube/sky-comparison.json',
    output:{quantity:'sky-separation',unit:'deg',frame:'world Z up',provenance:'computed',access:'WebGPU ray probe'},
    limit:'Principal angle only. Captured and unfinished rays have no sky reading.',
    fixed:['observer position','projection','source sky','pixel center','disk disabled'],
    compare:'Match the same pixel in a straight reference and a bent view. Measure angular separation only for escaped rays.',
    adapters:[],unresolved:[],
    assets:['One deterministic angular grid and a movable gold beacon shared by both views']
  },
  {
    change:'rings', observe:'ground-sky-color', unit:'relative RGB',
    needs:[['ring-opacity','dimensionless','Saturn equatorial radii','computed'],['optical-depth','dimensionless','scaled atmosphere radii','computed']], outcome:'model-gap',
    fixed:['surface location','local sky direction','sun vector','air profile','exposure'],
    compare:'Compare the same surface sightline with and without ring occlusion.',
    adapters:['Equatorial radii to scaled atmosphere radii','Common orientation and sun vector','Surface camera and horizon clipping'],
    unresolved:['The atmosphere needs ring visibility along each solar ray. A displayed shadow cannot supply this field.','A surface viewpoint and shared path scale have not been validated.'],
    assets:['Neutral surface without baked shadows']
  },
  {
    change:'bolt-glow', observe:'current', unit:'A', needs:[['bolt-glow','relative RGB','storm Y up','illustrative']], outcome:'unsupported',
    fixed:['channel geometry','camera','exposure'],
    compare:'Compare visible branches only. Do not assign amperes to screen brightness.',
    adapters:[], unresolved:['The glow is illustrative. Supply synchronized current measurements or a validated electrical model.'],
    assets:[]
  }
];

const unknown = reason => ({outcome:'unknown', candidates:[], unresolved:[reason]});

// The caller supplies structured quantities, never a natural-language title.
// Only records joined to an unchanged example should be passed as available.
export function resolveExperiment(question, available = capabilities) {
  validate(available);
  const {change, observe, unit, frame} = question ?? {};
  if (![change,observe,unit].every(x => typeof x === 'string' && x.trim()))
    return unknown('Supply a change, observable and unit.');
  const gap = proposals.find(p => p.change === change && p.observe === observe);
  if (gap) {
    if (gap.unit !== unit || (frame !== undefined && gap.output?.frame !== frame)) return unknown('No verified conversion to that unit or frame.');
    const providers = gap.needs.map(([q,u,f,origin]) => available.filter(r =>
      r.outputs.some(p => p.quantity === q && p.unit === u && p.frame === f && p.provenance === origin)));
    if (providers.some(matches => matches.length !== 1)) return unknown('Missing or ambiguous producer for a required quantity.');
    return {...gap, candidates:[...new Set(providers.flat().map(r => r.id))]};
  }
  const matches = available.flatMap(r => r.change.quantity === change
    ? r.outputs.filter(p => p.quantity === observe && p.unit === unit && (!frame || p.frame === frame))
      .map(output => ({r,output})) : []);
  if (matches.length !== 1) return unknown('No unique reviewed relationship with those units and frame.');
  const {r,output} = matches[0];
  const internal = output.access === 'internal shader' || output.access === 'ray buffer';
  return {change,observe,unit,candidates:[r.id],output,fixed:r.fixed,values:r.change.values,
    compare:r.compare,assets:[r.art],limit:r.limit,
    outcome:internal ? 'adapter-needed' : output.provenance === 'computed' ? 'computed' : 'visual-only',
    adapters:internal ? ['Expose the internal signal in a readout'] : [],
    unresolved:internal ? ['No learner-facing numerical instrument for this signal.'] : []};
}

export const questions = [
  {change:'light-bending',observe:'sky-separation',unit:'deg'},
  {change:'rings',observe:'ground-sky-color',unit:'relative RGB'},
  {change:'bolt-glow',observe:'current',unit:'A'},
  {change:'bob-mass',observe:'period',unit:'s'},
  {change:'inclination',observe:'alignment',unit:'dimensionless'},
  {change:'dust-absorption',observe:'disk-intensity',unit:'relative RGB'}
];

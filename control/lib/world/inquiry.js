import { simulateConcept } from './concept.js';
import { monthlyReview } from './monthly-review.js';

const guide = {
  example: { inquiry: { study: 'monthly' } },
  study: 'Supply inquiry.study as {metric,unit,reported,inputs,model,actions}. Use [before,after,source] for reported and each fixed input. Choose a numeric model output and 1–10000 steps. Optional actions override model.initial controls.',
  views: 'Start with summary (default). For inquiry.view choose evidence or causes (optional input), actions, test (input + action), or source (synthetic example only).',
  review: 'Match units and periods. Report unexplained gaps. Sensitivity cannot establish cause. Compare actions with doing nothing. Use test if a decision hinges on one input.',
  output: 'A direct answer can be complete. Use checked values for a requested spreadsheet, report, dashboard or simulation. Graphics are optional.',
  replay: 'Keep dated inputs, rules and assumptions locally. Rerun via --json @file. On refresh, preserve earlier results and recheck figures, labels and conclusions.',
};

function fields(value, allowed, max = 32) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Expected an inquiry object.');
  const keys = Object.keys(value);
  if (keys.length > max) throw Error('Too many fields. Maximum ' + max + '.');
  for (const key of keys) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(key) || Object.hasOwn(Object.prototype, key) ||
        (allowed && !allowed.includes(key))) throw Error('Invalid inquiry field: ' + key);
  }
  return keys;
}

function reading(row) {
  if (!Array.isArray(row) || row.length !== 3 || !Number.isFinite(row[0]) || !Number.isFinite(row[1]) ||
      typeof row[2] !== 'string' || !row[2].trim() || row[2].length > 160)
    throw Error('Use [before,after,source] with finite numbers and a short source label.');
  return row;
}

function difference(a, b) {
  const delta = a - b;
  if (!Number.isFinite(delta)) throw Error('Non-finite comparison.');
  return delta;
}

// Each query projects one answer. No retained session, hidden file reads or
// model calls. Explanations never use a proposed action to pick a driver.
export function inquire(query) {
  if (!fields(query, ['study', 'view', 'input', 'action']).length) return structuredClone(guide);
  const { view = 'summary', input, action } = query;
  const bundled = query.study === 'monthly';
  const study = bundled ? monthlyReview : query.study;
  fields(study, ['synthetic', 'metric', 'unit', 'reported', 'inputs', 'model', 'actions']);
  const { synthetic = null, metric, unit, reported, inputs, model, actions } = study;
  if (synthetic !== null && typeof synthetic !== 'boolean') throw Error('Use a boolean synthetic flag.');
  if (typeof unit !== 'string' || !unit.trim() || unit.length > 32) throw Error('Name a short unit.');
  const names = fields(inputs);
  if (!names.length) throw Error('Supply report inputs.');
  const [before, after] = reading(reported);
  const base = { synthetic, metric, unit };
  fields(model, ['initial', 'next', 'steps']);
  fields(model.initial);
  if (!fields(model.next).includes(metric)) throw Error('Choose a numeric model output.');
  if (!Number.isInteger(model.steps) || model.steps < 1 || model.steps > 10000) throw Error('Use 1–10000 model steps.');
  if (view === 'source') {
    if (!bundled || input !== undefined || action !== undefined) throw Error('Use source only for the bundled example.');
    return { synthetic, study: structuredClone(study) };
  }
  if (view !== 'test' && action !== undefined) throw Error('Use action with test.');
  if (view === 'evidence' && input === undefined) return { ...base, reading: [...reported] };
  if (view === 'evidence' || view === 'test' || (view === 'causes' && input !== undefined)) {
    if (!names.includes(input)) throw Error('Choose a named input.');
    if (view === 'evidence') return { synthetic, input, reading: [...reading(inputs[input])] };
  } else if (input !== undefined) throw Error('Use input with causes, evidence or test.');

  const prior = {}, current = {};
  for (const key of names) {
    if (Object.hasOwn(model.initial, key) || Object.hasOwn(model.next, key))
      throw Error('Report inputs must be separate from model variables: ' + key);
    [prior[key], current[key]] = reading(inputs[key]);
  }
  function run(values, controls = {}) {
    const initial = { ...model.initial, ...values, ...controls };
    const result = simulateConcept({ ...model, initial, every: model.steps });
    const value = result.trace.at(-1).state[metric];
    if (!Number.isFinite(value)) throw Error('Expected a numeric output.');
    return value;
  }

  const present = run(current);
  if (view === 'summary') {
    return { ...base, before, after, change: difference(after, before),
      reportedMinusModel: [difference(before, run(prior)), difference(after, present)],
      views: ['causes', 'evidence', ...(actions ? ['actions', 'test'] : []), ...(bundled ? ['source'] : [])] };
  }
  const restored = key => ({ ...current, [key]: prior[key] });
  if (view === 'causes') {
    const keys = input ? [input] : names.filter(key => prior[key] !== current[key]);
    const effects = keys.map(key => ({
      input: key, delta: difference(run(restored(key)), present),
    }));
    return { ...base, modeled: present, effects, meaning: 'Restore one prior input at a time. Sensitivities do not prove causation or necessarily add up.' };
  }
  if (!['actions', 'test'].includes(view)) throw Error('Unknown inquiry view. Use inquiry:{} for help.');
  const options = fields(actions, null, 12);
  function controls(key) {
    if (!options.includes(key)) throw Error('Choose a named action.');
    const patch = actions[key];
    const keys = fields(patch);
    if (!keys.length || keys.some(k => !Object.hasOwn(model.initial, k) || Object.hasOwn(model.next, k) ||
        typeof patch[k] !== typeof model.initial[k])) throw Error('Change declared controls only.');
    return patch;
  }
  if (view === 'actions') {
    return { ...base, modeled: present, effects: options.map(key => ({
      action: key, delta: difference(run(current, controls(key)), present),
    })), meaning: 'Each action alone versus no action under current conditions.' };
  }
  const patch = controls(action);
  const alternative = restored(input);
  return { ...base, input, action,
    current: { unchanged: present, acted: run(current, patch) },
    priorInputOnly: { unchanged: run(alternative), acted: run(alternative, patch) } };
}

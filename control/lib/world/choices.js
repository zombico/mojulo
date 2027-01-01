// An input tape is a succession of simultaneous concept steps. No saves,
// host clock, random draws, renderer or access to the next input.
import { simulateConcept } from './concept.js';

function fields(value, allowed) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Expected an object.');
  const keys = Object.keys(value);
  for (const k of keys) {
    if (allowed && !allowed.includes(k)) throw Error('Unexpected field: ' + k);
  }
  return keys;
}

const step = (initial, next) => simulateConcept({ initial, next, steps: 1 }).trace[1].state;

export function rehearseChoices(play) {
  fields(play, ['rules', 'locations', 'trials']);
  const { rules, locations, trials } = play;
  fields(rules, ['actions', 'initial', 'next', 'see', 'win', 'lose']);
  const { actions, initial, next, see, win, lose } = rules;
  if (typeof actions !== 'string' || !/^[A-Za-z.]{2,8}$/.test(actions) || new Set(actions).size !== actions.length)
    throw Error('Use 2–8 distinct letters or dots in actions.');
  const names = fields(initial);
  if (names.length > 28 || names.some(n => ['turn', 'action', 'victory', 'defeat'].includes(n)))
    throw Error('Use up to 28 variables. Reserve turn, action, victory and defeat.');
  fields(next, names);
  if (!Array.isArray(see) || !see.length || new Set(see).size !== see.length || see.some(n => !names.includes(n)))
    throw Error('Choose distinct declared fields for see.');
  const places = fields(locations);
  if (!places.length || places.length > 8 || places.some(p => !p.trim() || p.length > 64))
    throw Error('Use 1–8 named locations of up to 64 characters.');
  for (const place of places) {
    for (const n of fields(locations[place], names)) {
      const value = locations[place][n];
      if (typeof initial[n] !== typeof value || !(typeof value === 'boolean' || Number.isFinite(value)))
        throw Error('Invalid override for ' + n);
    }
  }
  // Check the base declaration even when all trials override the same field.
  simulateConcept({ initial: { ...initial, turn: 0, action: 0 }, next, steps: 0 });
  if (!Array.isArray(trials) || !trials.length || trials.length > 12) throw Error('Supply 1–12 trials.');
  const observe = state => Object.fromEntries(see.map(n => [n, state[n]]));
  const results = trials.map((trial, index) => {
    fields(trial, ['at', 'keys']);
    const { at, keys } = trial;
    if (!places.includes(at) || typeof keys !== 'string' || !keys.length || keys.length > 24 ||
        [...keys].some(k => !actions.includes(k))) throw Error('Trial ' + (index + 1) + ' needs a known location and 1–24 valid keys.');
    let state = { ...initial, ...locations[at] }, outcome = 'open', turn = 0;
    const trace = [observe(state)];
    for (const key of keys) {
      turn++;
      try {
        state = step({ ...state, turn, action: actions.indexOf(key) }, next);
        trace.push(observe(state));
        const { victory, defeat } = step({ ...state, victory: false, defeat: false }, { victory: win, defeat: lose });
        if (victory && defeat) throw Error('Both endings hold.');
        if (victory || defeat) {
          outcome = victory ? 'win' : 'loss';
          break;
        }
        if (turn === 24) outcome = 'timeout';
      } catch (err) {
        throw Error('Trial ' + (index + 1) + ', turn ' + turn + ' · ' + err.message);
      }
    }
    return { at, keys, turn, outcome, trace };
  });
  return { results };
}

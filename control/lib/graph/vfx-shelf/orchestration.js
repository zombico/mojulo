// Author seconds relative to a named parent. Only decorative followers can drift.
// Existing primitives still own their trajectories, materials and natural tails.
import { hash } from './index.js';
import { juiceFloor } from '../scene/juice-style.js';
import { MOMENTS } from '../playscape/elements/moments.js';
import { readCastEffect } from '../playscape/ui/cast.js';

const scores = {
  'look.ice': {
    lead: .82, hold: 1.86, anchor: 'seal',
    beats: [
      ['draw', 'wake.gather', 'attraction', 'start', 0, 'lead'],
      ['seal', 'moment.freeze', 'impulse', 'draw.end', 0],
      ['shell', 'look.ice', 'propagation', 'seal', .065, 'hold'],
      ['rime', 'look.frost', 'inheritance', 'shell', .28, .48, .035],
      ['mist', 'look.steam', 'dissipation', 'shell.end', .015, .85, .012],
    ],
  },
  'moment.strike': {
    lead: .57, hold: .29, anchor: 'strike',
    beats: [
      ['pull', 'look.converge', 'attraction', 'start', 0, 'lead'],
      ['strike', 'moment.strike', 'impulse', 'pull.end', 0],
      ['current', 'look.shock', 'inheritance', 'strike', .055, 'hold'],
      ['contact', 'moment.sparks', 'propagation', 'strike', .105, null, .018],
      ['ash', 'moment.smoke', 'dissipation', 'current.end', .09, null, .025],
    ],
  },
  'look.fire': {
    lead: .61, hold: 1.88, anchor: 'ignite',
    beats: [
      ['fuel', 'wake.gather', 'attraction', 'start', 0, 'lead'],
      ['ignite', 'moment.ignite', 'impulse', 'fuel.end', 0],
      ['column', 'look.fire', 'propagation', 'ignite', .15, 'hold'],
      ['updraft', 'wake.spiral', 'inheritance', 'column', .21, .62, .04],
      ['cinders', 'look.embers', 'dissipation', 'column.end', 0, 1.12],
      ['smoke', 'moment.smoke', 'dissipation', 'column.end', .08, null, .023],
    ],
  },
  'look.power-up': {
    lead: 2.4167, hold: .25, anchor: 'release',
    beats: [
      ['draw', 'wake.gather', 'attraction', 'start', 0, 'lead'],
      ['rise', 'look.power-up', 'inheritance', 'draw', .26, 1.5],
      ['counter', 'wake.spiral', 'opposition', 'rise', .21, .83, .035],
      ['poise', 'look.glow', 'suspension', 'draw.end', 0, 'hold'],
      ['release', 'moment.radiance', 'impulse', 'poise.end', 0],
      ['ground', 'moment.dust', 'propagation', 'release', .083],
    ],
  },
};
export const orchestrations = Object.freeze(Object.keys(scores));
const ms = seconds => Math.round(seconds * 1000) / 1000;
const key = v => Number.isSafeInteger(v) || (typeof v === 'string' && v.length > 0);

export function orchestrate({ orchestrate: id, who, event = 0, world = 0, style = {}, hold, ...rest }) {
  if (Object.keys(rest).length || typeof id !== 'string' || !Object.hasOwn(scores, id))
    throw Error('Use orchestrate with ' + orchestrations.join(', ') + ' and optional who, world, event, style, hold');
  if (![world, event].every(key) || (who !== undefined && (typeof who !== 'string' || !who.trim())))
    throw Error('Expected stable world and event keys and a character id');
  if (!style || typeof style !== 'object' || Array.isArray(style)) throw Error('Expected Studio style');
  const score = scores[id], floor = juiceFloor(style), tempo = 1.25 / floor.rate;
  if (hold !== undefined && (!Number.isFinite(hold) || hold < .25 || hold > 30))
    throw Error('hold must be in [.25,30] seconds');
  const spans = { lead: ms(score.lead * (.76 + .5 * floor.charge.time)), hold: hold ?? ms(score.hold * tempo) };
  // The gather wake releases on its own clock. Keep it in phase with the
  // end of suspension even though the draw status has already handed off.
  const gatherHold = id === 'look.power-up' ? ms(spans.lead + spans.hold) : spans.lead;
  if (gatherHold > 8) throw Error('Power-up preparation including hold exceeds the 8 second wake limit');
  const identity = hash('oem-score-v1', world, who ?? 0, id), cast = hash(identity, event);
  const spin = identity & 1 ? 1 : -1;
  const clocks = new Map([['start', 0]]);
  const timing = score.beats.map(([cue, source, relation, parent, delay, span, jitter = 0]) => {
    const seed = hash(cast, cue);
    let offset = ms(tempo * (delay + jitter * (seed / 2147483648 - 1)));
    // An inherited detail has to begin while its source is still present.
    if (relation === 'inheritance') {
      const parentSpan = clocks.get(parent + '.end') - clocks.get(parent);
      offset = ms(Math.min(offset, parentSpan * .8));
    }
    const at = ms(clocks.get(parent) + offset);
    const [kind, name] = source.split('.');
    const seconds = kind === 'moment' ? MOMENTS[name].dur : spans[span] ?? ms(span * tempo);
    if (!(at >= 0 && seconds > 0)) throw Error('Invalid timing for ' + cue);
    clocks.set(cue, at);
    clocks.set(cue + '.end', ms(at + seconds));
    return { cue, source, relation, parent, offset, at, seconds, seed };
  }).sort((a,b) => a.at - b.at);
  const plan = { id, identity, cast, timing, anchor: score.anchor, impact: clocks.get(score.anchor) };
  if (who === undefined) return { plan };
  const bindings = timing.map(({ cue, source, relation, at, seconds, seed }) => {
    const [kind, name] = source.split('.');
    const look = kind === 'wake' ? { wake: { mode: name, spin: relation === 'opposition' ? -spin : spin,
      strength: .92 + .16 * seed / 4294967296, hold: name === 'gather' ? gatherHold : seconds } } : name;
    const then = kind === 'moment' ? { puff: { who, is: name } } :
      { status: { who, is: 'vfx-' + id.split('.')[1] + '-' + cue, look, for: seconds } };
    readCastEffect(Object.keys(then)[0], then, 'orchestrate.' + cue);
    return { cue, at, then };
  });
  return { ...plan, bindings, usage: 'Schedule each then at its at time in simulation seconds. Align impact to the game event. The host owns scheduling and damage.' };
}

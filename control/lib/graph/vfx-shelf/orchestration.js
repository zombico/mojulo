// Author seconds relative to a named parent. Only decorative followers can drift.
// Existing primitives still own their trajectories, materials and natural tails.
import { hash } from './score-data.js';
import { juiceFloor } from '../scene/juice-style.js';
import { MOMENTS } from '../playscape/elements/moments.js';
import { readCastEffect } from '../playscape/ui/cast.js';

import { EXPLOSIONS } from '../playscape/elements/explosions.js';
import { familyScores } from './family-scores.js';
import { recipeScores } from './recipe-scores.js';

const scores = {
  ...familyScores,
  ...recipeScores(),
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

function bind(row, who, to, id, spin, wakeHold, placement) {
  const { cue, source, relation, at, seconds, seed } = row;
  const [kind, name] = source.split('.');
  if (typeof placement === 'string') who = placement;
  const location = Array.isArray(placement) ? {at:placement} : {who};
  let then;
  if (kind === 'moment') then = { puff: { ...location, is: name } };
  else if (kind === 'explosion') then = { explode: { ...location, is: name } };
  else if (kind === 'beam') {
    then = { beam: { who, to, is: name, ...(name === 'braid' ? { visualSeed: seed } : {}) } };
  } else {
    let look = name;
    if (kind === 'wake') look = { wake: { mode: name, spin: relation === 'opposition' ? -spin : spin,
      strength: .92 + .16 * seed / 4294967296, hold: Math.min(8, wakeHold ?? seconds) } };
    if (kind === 'aura') look = { aura: name };
    if (kind === 'body') look = { swirl: name };
    if (kind === 'print' || kind === 'filaments') look = { [kind]: name, color: '#8cfad2' };
    then = { status: { who, is: 'vfx-' + id.split('.')[1] + '-' + cue, look, for: seconds } };
  }
  readCastEffect(Object.keys(then)[0], then, 'orchestrate.' + cue);
  return { cue, at, then };
}

export function orchestrate(request) {
  const { orchestrate: id, who, to, event = 0, world = 0, style = {}, hold, links = {}, attach = {}, ...rest } = request;
  if (Object.keys(rest).length || typeof id !== 'string' || !Object.hasOwn(scores, id))
    throw Error('Choose an orchestrate ID from vfx:{} with optional who, to, world, event, style, hold, links, attach');
  if (![world, event].every(key) || (who !== undefined && (typeof who !== 'string' || !who.trim())))
    throw Error('Expected stable world and event keys and a character id');
  if (!style || typeof style !== 'object' || Array.isArray(style)) throw Error('Expected Studio style');
  const score = scores[id], floor = juiceFloor(style), tempo = score.fixed ? 1 : 1.25 / floor.rate;
  const targeted = score.anchor === 'launch';
  if (to !== undefined && (!targeted || who === undefined)) throw Error('to needs a beam and who');
  if (targeted && who !== undefined && to == null) throw Error('Beam orchestration requires to');
  if (hold !== undefined && (!score.hold || !Number.isFinite(hold) || hold < .25 || hold > 30))
    throw Error('hold needs a sustained score and [.25,30] seconds');
  const spans = { lead: ms((score.lead ?? 0) * (.76 + .5 * floor.charge.time)),
    hold: hold ?? ms((score.hold ?? 0) * tempo) };
  const identity = hash('oem-score-v1', world, who ?? 0, id), cast = hash(identity, event);
  const spin = identity & 1 ? 1 : -1;
  const byCue = new Map(score.beats.map(b => [b[0], b]));
  for (const options of [links, attach]) {
    if (!options || typeof options !== 'object' || Array.isArray(options) ||
      Object.keys(options).some(k => !byCue.has(k))) throw Error('Expected links and attach keyed by score cue');
  }
  for (const [cue, value] of Object.entries(attach)) {
    const point = Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
    if (!(typeof value === 'string' && value.trim()) && !(point && /^(moment|explosion)\./.test(byCue.get(cue)[1])))
      throw Error('attach needs an actor id or a moment/explosion point for ' + cue);
  }
  // Preserve the entire path to the gameplay marker.
  const locked = new Set();
  for (let k = score.anchor; byCue.has(k) && !locked.has(k); k = byCue.get(k)[3].split('.')[0]) locked.add(k);
  const clocks = new Map([['start', 0]]);
  const timing = score.beats.map(([cue, source, relation, parent, delay, span, jitter = 0]) => {
    const seed = hash(cast, cue);
    let offset = ms(tempo * (delay + jitter * (seed / 2147483648 - 1)));
    if (Object.hasOwn(links, cue)) {
      const link = links[cue];
      if (locked.has(cue) || !link || !clocks.has(link.parent) ||
          !Number.isFinite(link.offset) || Math.abs(link.offset) > 30 ||
          Object.keys(link).some(k => !['parent','offset'].includes(k)))
        throw Error('Expected an unlocked beat, earlier parent or parent.end and offset within ±30 seconds for ' + cue);
      parent = link.parent;
      offset = ms(link.offset);
    }
    // Keep a trailing overlap inside the parent when a hold is shortened.
    const end = parent.endsWith('.end');
    const owner = end ? parent.slice(0,-4) : parent;
    const parentSpan = clocks.get(owner + '.end') - clocks.get(owner);
    if (end && offset < 0) offset = Math.max(offset, -ms(parentSpan * .8));
    if (!end && !Object.hasOwn(links, cue) && (relation === 'inheritance' || relation === 'opposition'))
      offset = ms(Math.min(offset, parentSpan * .8));
    const at = ms(clocks.get(parent) + offset);
    const [kind, name] = source.split('.');
    // Beam flight and hit FX belong to the runtime. A shot is a launch marker.
    const seconds = kind === 'moment' ? MOMENTS[name].dur : kind === 'explosion' ? EXPLOSIONS[name].dur :
      kind === 'beam' ? 0 : spans[span] ?? ms(span * tempo);
    if (!(at >= 0 && (seconds > 0 || kind === 'beam'))) throw Error('Invalid timing for ' + cue);
    clocks.set(cue, at);
    clocks.set(cue + '.end', ms(at + seconds));
    return { cue, source, relation, parent, offset, at, seconds, seed };
  }).sort((a,b) => a.at - b.at);
  const impact = clocks.get(score.anchor);
  if (impact === undefined) throw Error('Missing score anchor ' + id);
  const plan = { id, identity, cast, timing, anchor: score.anchor, impact, targeted, adjustable: !!score.hold };
  // Wakes have an independent release clock. A body hold can outlive a
  // transient spiral, but a gather must release at the actual impulse.
  const gather = timing.find(b=>b.source==='wake.gather');
  const gatherHold = gather && ms(impact - gather.at);
  if (gatherHold > 8) throw Error('Preparation exceeds the 8 second wake limit');
  if (who === undefined) return { plan };
  const bindings = timing.map(row => bind(row, who, to, id, spin,
    row === gather ? gatherHold : undefined, attach[row.cue]));
  return { ...plan, bindings, then: { vfx: request }, usage: 'Use then directly in play.cues or schedule bindings manually. Launch is not arrival. Keep damage on gameplay events.' };
}

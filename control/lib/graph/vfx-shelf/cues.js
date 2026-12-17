import { orchestrate, orchestrations } from './orchestration.js';
import { rankedEffects } from './families.js';
import { registry, score } from './registry.js';
// The shelf returns separate beats. The caller owns their triggers and lifetime.
// Always send preset names to the cast reader. Feeding it a styled snapshot would
// run the world's juice pass twice and can add a second charge delay.
import { swirlPreset, swirls } from './swirl.js';
import { findEffects, resolveEffect } from './index.js';
import { readCastEffect } from '../playscape/ui/cast.js';

function object(v, where) {
  if (!v || Array.isArray(v) || typeof v !== 'object') throw new Error(where + ' must be an object');
}

function cueFor(layer, plan, who, to, duration) {
  const { cue, kind, name, seed } = layer;
  if (kind === 'beam') {
    if (to == null) throw new Error('A beam needs to: a character, position or nearest query');
    const beam = { who, to, is: name };
    if (name === 'braid') beam.visualSeed = seed;
    return { beam };
  }
  if (kind === 'moment') return { puff: { who, is: name } };
  if (kind === 'explosion') return { explode: { who, is: name } };
  // Timed statuses use a dedicated name so they never lift the game's real statuses.
  let look;
  if (kind === 'look') look = name;
  else if (kind === 'aura') look = { aura: name };
  else if (kind === 'wake') look = { wake: {
    mode: name, spin: plan.identity & 1 ? 1 : -1,
    strength: .9 + .2 * seed / 4294967296, hold: Math.min(8, duration),
  } };
  else throw new Error('No cast binding for ' + kind);
  return { status: { who, is: 'vfx-' + plan.id + '-' + cue, look, for: duration } };
}

export function effectRequest(input) {
  object(input, 'vfx');
  if (input.orchestrate !== undefined) return orchestrate(input);
  if (input.oem !== undefined) {
    if (Object.keys(input).length !== 1) throw Error('Use oem alone');
    return { oem: rankedEffects(input.oem) };
  }
  if (input.catalog !== undefined) {
    if(Object.keys(input).length!==1)throw Error('Use catalog alone');
    return {catalog:registry(input.catalog)};
  }
  if (input.swirl !== undefined) {
    const {swirl,seed,who,layers,...rest}=input;
    if(typeof swirl!=='string'||Object.keys(rest).length)throw Error('Use swirl, seed, layers and who');
    const spec=swirlPreset(swirl,seed,layers);
    if(who===undefined)return {plan:spec};
    if(typeof who!=='string'||!who.trim())throw Error('who must be a character id');
    const then={puff:{who,is:'radiance',swirl:spec.swirl}};
    readCastEffect('puff',then,'vfx.swirl');
    return {duration:spec.dur,bindings:[{cue:'start',then}]};
  }
  const { recipe, filter, who, to, duration = 1.2, ...options } = input;
  if (recipe === undefined) {
    if (Object.keys(input).some(k => k !== 'filter')) throw new Error('Choose a recipe or pass only filter');
    if (filter !== undefined) object(filter, 'filter');
    return { ...(filter===undefined?{swirls:Object.keys(swirls),orchestrations}:{}), recipes: findEffects(filter).map(({id, family, anchor, element, tier}) => ({id, family, anchor, element, tier})) };
  }
  if (filter !== undefined || typeof recipe !== 'string') throw new Error('Use a recipe id without filter');
  if (options.replace !== undefined) object(options.replace, 'replace');
  if (options.style !== undefined) object(options.style, 'style');
  const { fineness } = options;
  delete options.fineness;
  if (fineness !== undefined && (recipe !== 'solar-invocation' || !Number.isFinite(fineness) || fineness < 0 || fineness > 1))
    throw new Error('fineness needs solar-invocation and a number in [0,1]');
  const plan = resolveEffect(recipe, {actor: who, ...options});
  plan.timing=score(recipe).map(b=>b.seconds && input.duration!==undefined?{...b,seconds:duration}:b);
  if (recipe === 'solar-invocation' && (fineness ?? options.style?.fineness) !== undefined)
    plan.fineness = fineness ?? options.style.fineness;
  if (who === undefined) {
    if (to !== undefined || input.duration !== undefined) throw new Error('Set who to bind this recipe');
    return {plan};
  }
  if (typeof who !== 'string' || !who.trim()) throw new Error('who must be a character id');
  if (to !== undefined && !plan.layers.some(l=>l.kind==='beam')) throw new Error('Only beams take to');
  if (!Number.isFinite(duration) || duration <= 0 || duration > 60) throw new Error('duration must be in (0,60] seconds');
  const bindings = plan.layers.map((layer,i)=>{
    const then = cueFor(layer, plan, who, to, plan.timing[i].seconds ?? duration);
    readCastEffect(Object.keys(then)[0], then, 'vfx.' + layer.cue);
    return {cue: layer.cue, at:plan.timing[i].at, then};
  });
  const {layers, ...summary} = plan;
  if (recipe === 'solar-invocation') {
    const then = { puff: { who, is: 'radiance', solarSeed: plan.cast, ...(plan.fineness !== undefined ? { fineness: plan.fineness } : {}) } };
    readCastEffect('puff', then, 'vfx.solar');
    return { ...summary, bindings, spectacle: { then, duration: 7, reveal: 2.68 },
      usage: 'Use spectacle.then once for the full ground seal or bindings for separate customizable beats. Replacements and duration affect only bindings. Schedule a unit spawn separately at reveal if desired.' };
  }
  return { ...summary, bindings,
    usage: 'Use each then on its own play.cues trigger. at suggests seconds from the opening beat. The host schedules it. Looks follow who. Puffs use feet. World juice owns playback style. Sound words are suggestions. No unit spawn or custom seal geometry.' };
}

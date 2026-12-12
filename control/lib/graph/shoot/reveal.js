// Studio and gameworld share ordinary shot / cast / wait beats. The scene
// runner owns time, skip and cue order, including overlapping actor movement.
import { streamOf } from '../city/plan/dice.js';

const point = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
const id = x => typeof x === 'string' && x.trim();
const time = t => Number.isFinite(t) && t >= .2 && t <= 120;
const round = x => Math.round(x * 1000) / 1000;
const shot = (who, from, lookH, fov, seconds, frame = 'wide') =>
  ({ shot: { frame, on: [who], from, lookH, fov }, ...(seconds ? { for: seconds } : {}) });

export function scaleReveal({ subject, observer, target, height, seconds, side = 1 }, seed = 0) {
  if (!id(subject) || !point(observer) || !point(target) || !(height > 0 && Number.isFinite(height)) ||
      !time(seconds) || ![1,-1].includes(side)) throw Error('scaleReveal requires a subject, observer and target points, height and seconds');
  const dx = target[0]-observer[0], dy = target[1]-observer[1], d = Math.hypot(dx,dy);
  if (d < 1) throw Error('scaleReveal needs separated subjects');
  const offset = side * (.95 + .24 * streamOf(seed, 'scale-' + subject)());
  const eye = [observer[0]-(dx*2.4+dy*offset)/d, observer[1]-(dy*2.4-dx*offset)/d, observer[2]+1.32].map(round);
  const fov = Math.max(31, Math.min(74, Math.ceil(2.55*Math.atan2(height*.55,d+2.4)*180/Math.PI)));
  return [shot(subject,eye,height*.44,fov,seconds,'low')];
}

export function reactionChain({ who, at, face, clip, seconds, from, lookH = 1.45, fov = 38, delay = 0 }) {
  if (!id(who) || !point(at) || !point(from) || !Number.isFinite(face) || !time(seconds) ||
      !id(clip) || !(Number.isFinite(delay) && delay >= 0)) throw Error('reactionChain needs a timed performance, face, actor and camera marks');
  return [...(delay ? [{ wait: delay }] : []), { do: { glide: { who, to: at, face, clip, seconds } } },
    shot(who,from,lookH,fov,seconds,'close')];
}

// Reuse the actual lens and viewing direction, dropping the original travel.
export function visualCallback({ level, scene, index, origin, target, scale = 1, seconds }, levels) {
  const source = levels?.[level]?.scenes?.find(s => s.id === scene)?.beats?.[index]?.shot;
  if (!point(source?.from) || !point(origin) || !point(target) || !time(seconds) ||
      !(Number.isFinite(scale) && scale > 0)) throw Error('visualCallback requires a fixed source shot, origin, target, scale and seconds');
  const { passage, ...lens } = source;
  const pivot = lens.lookH ?? 1.4;
  const from = lens.from.map((v,i) => {
    const h = i === 2 ? pivot : 0;
    return round(target[i]+h+(v-origin[i]-h)*scale);
  });
  return [{ shot: { ...lens, from }, for: seconds }];
}

export function destructionTransition({ subject, successor, impacts, sinkTo, seconds, revealAt, from, lookH, fov }, seed = 0) {
  if (!id(subject) || !id(successor) || subject === successor || !point(from) || !point(sinkTo) || !point(revealAt) ||
      !time(seconds) || !Array.isArray(impacts) || !impacts.length || impacts.length > 12 || !impacts.every(point))
    throw Error('destructionTransition needs distinct actors, impact points, sinkTo, revealAt and seconds');
  const view = shot(subject, from, lookH ?? 1.4, fov ?? 49);
  view.shot.breakup = { impacts, seconds, seed };
  const beats = [view, { do: { glide: { who: subject, to: sinkTo, seconds } } }];
  impacts.forEach((at,i) => {
    beats.push({ do: [{ explode: { at, is: 'blast', scale: i ? 2.8 : 3.6 } },
      { shake: { k: i ? .42 : .92, for: i ? .32 : .6 } }, { sound: i ? 'big-explosion' : 'huge-explosion' }] });
    beats.push({ wait: seconds / impacts.length });
  });
  beats.push({ do: [...impacts.map(at => ({ puff: { at, is: 'smoke' } })),
    { vanish: { who: subject, with: 'smoke' } }, { spawn: { who: successor } },
    { puff: { at: revealAt, is: 'smoke' } }, { sound: 'metal-tear' }, { sound: 'falling-debris' }] });
  return beats;
}

const plans = { scaleReveal, reactionChain, visualCallback, destructionTransition };
export function directReveals(scene, seed, levels) {
  if (!Array.isArray(scene.beats)) return scene;
  let changed = false;
  const beats = scene.beats.flatMap(b => {
    const k = Object.keys(plans).find(key => b?.[key] !== undefined);
    if (!k) return [b];
    if (!b[k] || Object.keys(b).length !== 1) throw Error(k + ' is a beat of its own');
    changed = true;
    return plans[k](b[k], k === 'visualCallback' ? levels : seed);
  });
  return changed ? { ...scene, beats } : scene;
}

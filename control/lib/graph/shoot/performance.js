import { streamOf } from '../city/plan/dice.js';
import { direct } from './director.js';

// Each pair is the reveal and its answer. Keep actor variation off the camera stream.
const choices = {
  'boss-entrance': [
    ['determined', 'nod', 'point'],
    ['worried', 'headshake', 'think'],
  ],
  discovery: [
    ['hopeful', 'think', 'offer'],
    ['surprise', 'nod', 'shrug'],
  ],
  transformation: [
    ['determined', 'think', 'shrug'],
    ['shocked', 'headshake', 'shrug'],
  ],
  victory: [
    ['happiness', 'bow', 'cheer'],
    ['amused', 'nod', 'clap'],
  ],
};
const r = (x) => Math.round(x * 1000) / 1000;
export function delivery(intent) {
  const rand = streamOf(intent.seed ?? 0, 'performance', intent.event);
  const expressive = intent.performance === 'expressive' || (intent.performance === true && rand() > 0.5);
  return { expressive, delay: r(0.12 + rand() * (expressive ? 0.24 : 0.53)), pace: expressive ? 1.15 : 0.9 };
}

// A silent actor's read. Preserve every authored gaze key and restore the resting expression.
export function performIntent(intent, cast, who, read, walks = []) {
  const [observer, lead = observer] = cast;
  if (!intent.performance || ![lead, observer].includes(who) || read.lines.length) return read;
  const shots = direct(intent, cast);
  const { expressive, delay } = delivery(intent);
  const seconds = read.seconds,
    scale = seconds / (intent.duration ?? 8);
  const reveal = shots[0].for * scale,
    reaction = seconds - shots[2].for * scale;
  const response = who === observer && lead !== observer;
  const [face, quiet, bold] = choices[intent.event][+response];
  const start = response ? (intent.event === 'transformation' ? (reaction + reveal) / 2 : reaction) : reveal;
  const end = response || intent.event === 'transformation' ? seconds : reaction;
  const arrive = walks.at(-1)?.end ?? 0;
  const t = r(Math.max(arrive + 0.72, Math.min(end - 0.28, start + delay + 0.55)));
  const gesture = t < seconds - 0.22 ? (expressive ? bold : quiet) : 'nod';
  const cue = { t: Math.min(t, r(seconds - 0.22)), gesture, cause: 'cinematic' };
  const onset = r(Math.min(seconds - 0.25, start + delay * 0.5)),
    rest = r(Math.min(seconds - 0.04, Math.max(onset + 0.1, cue.t + 0.95)));
  const times = [...new Set([...read.beats.map((b) => b.at), onset, rest])].sort((a, b) => a - b);
  const beats = times.map((at) => {
    const base = read.beats.findLast((b) => b.at <= at) ?? read.beats[0];
    return { ...base, at, ...(at >= onset && at < rest ? { face } : {}) };
  });
  return { ...read, beats, body: [...read.body, cue].sort((a, b) => a.t - b.t) };
}

export const performanceClip = (id) => 'scene:' + id + ':performance';

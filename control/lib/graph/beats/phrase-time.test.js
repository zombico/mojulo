import { renderBeatsMidi } from "./beats-midi.js";
import { renderBeatsOffline, renderBeatsPlan } from "./beats-render.js";
import { expect, it } from 'vitest';
import { buildBeatsKernel, emitBeatsKernel } from './beats-kernel.js';
import { beatsFeatures } from './beats-features.js';
import { validateBeatsManifest } from './beats-manifest.js';

const K = buildBeatsKernel();
const score = (options = {}) => ({
  kind: 'beats-composition', seed: 12, bpm: 60,
  phrases: { motif: [[0, 'D4', 1, .6], { at: 1, n: ['F4','A4'], d: 2, dyn: 'mf' }] },
  parts: [{ name: 'keys', patch: 'pianoGrand3', form: [{ at: 2, phrase: 'motif', ...options }] }],
});
const times = m => K.scoreEvents(m).events.map(e => [e.t, e.dur]);
it('preserves the original phrase and keeps the placement fixed', () => {
  const m = score({ stretch: 2, gate: .25 });
  const before = JSON.stringify(m);
  expect(times(m)).toEqual([[2, .5], [4, 1]]);
  expect(JSON.stringify(m)).toBe(before);
  expect(times(score())).toEqual([[2, 1], [3, 2]]);
  expect(K.scoreEvents(score({stretch:1,gate:1}))).toEqual(K.scoreEvents(score()));
});
it('reverses the ungated rhythm first and keeps the chord together', () => {
  const m = score({ retro: true, stretch: .5, gate: 1.5, transpose: 12 });
  expect(times(m)).toEqual([[2, 1.5], [3, .75]]);
  expect(K.scoreEvents(m).events[0].notes).toEqual(['F5','A5']);
});
it('scales dynamic marks on the opt-in phrase-time path, without changing legacy forms', () => {
  const base = K.scoreEvents(score({ gate: 1 })).events;
  const changed = score({ gate: 1, vel: .5 });
  const emitted = m => Function('return (' + emitBeatsKernel(beatsFeatures(m)) + ')')()();
  const tuned = K.scoreEvents(changed);
  tuned.events.forEach((e,i) => expect(e.vel).toBeCloseTo(base[i].vel / 2));
  expect(emitted(changed).scoreEvents(changed)).toEqual(tuned);
  const legacy = score({ vel: .5 });
  expect(beatsFeatures(legacy)).not.toContain('phraseTime');
  expect(emitted(legacy).scoreEvents(legacy)).toEqual(K.scoreEvents(legacy));
});
it('converts stretched notes across a tempo change', () => {
  const m = score({ stretch: 2 });
  m.tempo = [{at: 3, bpm: 120}];
  expect(times(m)).toEqual([[2, 1.5], [3.5, 2]]);
});
it.each([{stretch:0}, {gate:-1}, {stretch:Infinity}, {gate:'2'}, {stretch:17}, {gate:5}])('rejects %j', opts => {
  expect(validateBeatsManifest(score(opts)).errors.join(' ')).toContain('form[0].' + Object.keys(opts)[0]);
});


it('renders the same plan, MIDI and PCM as notes written out by hand', async () => {
  const m = score({ at: 0, stretch: .5, gate: .5 });
  m.parts[0].patch = 'sinePluck';
  m.parts[0].level = 0;
  m.phrases.motif = [[0, 'D4', 1, .6], [1, 'A4', 2, .5]];
  const literal = { ...m, parts: [{ name: 'keys', patch: 'sinePluck', level: 0, events: [[0, 'D4', .25, .6], [.5, 'A4', .5, .5]] }] };
  delete literal.phrases;
  expect(renderBeatsPlan(m)).toEqual(renderBeatsPlan(literal));
  expect(renderBeatsMidi(m).mid.equals(renderBeatsMidi(literal).mid)).toBe(true);
  const a = await renderBeatsOffline(m), b = await renderBeatsOffline(literal);
  expect(a.wav.equals(b.wav)).toBe(true);
});

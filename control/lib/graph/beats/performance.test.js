import { it, expect } from 'vitest';
import { buildBeatsKernel, emitBeatsKernel } from './beats-kernel.js';
import { beatsFeatures, audioFeatures } from './beats-features.js';
import { validateBeatsManifest } from './beats-manifest.js';
import { renderBeatsMidi } from './beats-midi.js';

const full = buildBeatsKernel();
const make = (performance, events) => ({
  kind: 'beats-composition', title: 'Line', bpm: 60, seed: 17,
  parts: [{ name: 'lead', patch: 'sinePluck', performance, events }],
});
const play = (style, events) => full.compositionEvents(make(style, events)).events;
const line = Array.from({length: 8}, (_, i) => [i, 'D4', 1, .7]);

it.each(['wind','bow','keys','pluck'])('%s is deterministic in the page, world and offline kernels', style => {
  const m = make(style, line);
  const before = JSON.stringify(m);
  expect(validateBeatsManifest(m).ok).toBe(true);
  for (const features of [beatsFeatures(m), audioFeatures({soundtrack:m})]) {
    expect(features).toContain('perform');
    const src = emitBeatsKernel(features);
    expect(src).not.toContain('/*@');
    const browser = new Function('return (' + src + ')')()();
    expect(browser.compositionEvents(m)).toEqual(full.compositionEvents(m));
  }
  expect(full.compositionEvents(m).events.map(e=>e.t)).toEqual(line.map(e=>e[0]));
  expect(full.compositionEvents(m).duration).toBe(8);
  expect(JSON.stringify(m)).toBe(before);
});
it('keeps plain scores on their old path', () => {
  const m = make(undefined, line);
  expect(emitBeatsKernel(beatsFeatures(m))).not.toContain('performLine');
  expect(play(undefined, line).every(e => e.dur === 1 && e.vel === .7)).toBe(true);
});
it('breathes at an attack boundary and respects a written rest', () => {
  expect(play('wind',line)[4].dur).toBeCloseTo(.82);
  const breakLine = line.map(([at,...rest]) => [at + (at >= 5 ? 1 : 0), ...rest]);
  expect(play('wind',breakLine)[4].dur).toBe(1);
});
it('uses elapsed seconds through tempo changes', () => {
  const m = make('wind', line);
  m.tempo = [{at:2,bpm:120}];
  const r = full.compositionEvents(m);
  expect(r.duration).toBe(5);
  expect(r.events[4].dur).toBeCloseTo(.488);
});
it('renews the bow on a held note and exposes both attacks in MIDI', () => {
  const m = make('bow', [[0,'D4',4,.8]]);
  const {events, duration} = full.compositionEvents(m);
  expect(events.map(e=>e.t)).toEqual([0,2]);
  expect(events[0].dur).toBeCloseTo(1.915);
  expect(duration).toBe(4);
  expect(renderBeatsMidi(m).meta.notes).toBe(2);
});
it('keeps unrelated piano keys down until their own repetition', () => {
  const notes = [[0,'C4',4],[1,'G4',2],[2,'C4',1]];
  const [c,g] = play('keys',notes);
  expect(c.dur).toBeCloseTo(1.948);
  expect(g.dur).toBe(2);
});
it('alternates picking weight and resets after a rest', () => {
  const [a,b,c] = play('pluck',[[0,'C4',.25],[.25,'C4',.25],[1,'D4',.25]]);
  expect(a.vel).toBeGreaterThan(b.vel);
  expect(c.vel).toBe(a.vel);
});
it('keeps explicit articulations and ensemble chords intact', () => {
  const notes = [[0,'A4',2,.8,'staccato'],[2,['A4','D4'],4,.8]];
  expect(play('bow',notes)).toEqual(play(undefined,notes));
});
it('reports the exact part for an unknown style', () => {
  expect(validateBeatsManifest(make('brass',line)).errors.join(' ')).toContain('parts[0].performance');
});

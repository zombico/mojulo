import { it, expect } from 'vitest';
import { buildBeatsKernel, emitBeatsKernel } from './beats-kernel.js';
import { beatsFeatures, audioFeatures } from './beats-features.js';
import { validateBeatsManifest } from './beats-manifest.js';
import { renderBeatsMidi } from './beats-midi.js';

const K = buildBeatsKernel();
const score = (amount = 1) => ({
  kind: 'beats-composition', title: 'Pocket', seed: 3, bpm: 60,
  parts: [
    { name: 'kit', patch: 'drumKit', events: [[1,'F#2',.1,.45],[1,'D2',.2,.95]], feel:{ laid:{38:.034} } },
    ...['bass','keys','horn','echo','guide'].map(name => ({ name, patch: 'sinePluck',
      events: [[0,'C4',.25,.6],[1,['D4','F4'],.5,.6],[2,'E4',2,.6]] })),
  ],
  pocket: {leader:'kit', amount, roles:{bass:'lock', keys:'behind', horn:'push', echo:'answer'}},
});
const row = (flat, name) => flat.events.filter(e=>e.channel === name);
it('follows the stronger delayed hit, leaves unassigned parts alone and preserves chords', () => {
  const m = score(), before = JSON.stringify(m), flat = K.compositionEvents(m);
  expect(validateBeatsManifest(m).ok).toBe(true);
  for (const [name,t] of [['bass',1.034],['keys',1.058],['horn',1.016],['guide',1]]) {
    const e = row(flat,name)[1];
    expect(e.t).toBeCloseTo(t,6);
    expect(e.notes).toEqual(['D4','F4']);
  }
  expect(row(flat,'echo')[1].vel).toBeLessThan(.6);
  expect(row(flat,'echo')[2].vel).toBeGreaterThan(.6);
  expect(row(flat,'kit')).toEqual(row(K.compositionEvents(score(0)),'kit'));
  expect(JSON.stringify(m)).toBe(before);
});
it('interpolates timing and velocity and bypasses at zero', () => {
  const m = score(0), off = K.compositionEvents(m);
  delete m.pocket;
  expect(off).toEqual(K.compositionEvents(m));
  expect(beatsFeatures(score(0))).toEqual(beatsFeatures(m));
  const halfway = row(K.compositionEvents(score(.5)), 'bass')[1];
  expect(halfway.t).toBeCloseTo(1.017);
  expect(halfway.vel).toBeCloseTo((.6 + row(K.compositionEvents(score()), 'bass')[1].vel) / 2);
});
it('keeps a silent leader neutral', () => {
  const m = score();
  m.parts[0].events = [[1,'C2',.2,0]];
  const flat = K.compositionEvents(m);
  delete m.pocket;
  expect(flat).toEqual(K.compositionEvents(m));
});
it('protects dense attacks, the first onset and the loop boundary', () => {
  const m = score();
  m.parts[2].events = [[1,'D4',.005],[1.005,'E4',.005],[1.01,'F4',.1],[3.999,'G4',.001]];
  const f = K.compositionEvents(m), keys = row(f,'keys');
  expect(row(f,'horn')[0].t).toBe(0);
  expect(keys.every((e,i)=> e.dur > 0 && (!i || e.t > keys[i-1].t))).toBe(true);
  expect(keys.at(-1).t + keys.at(-1).dur).toBeLessThanOrEqual(4);
  expect(f.duration).toBe(4);
});
it('matches sliced page and world playback through tempo changes, and affects MIDI', () => {
  const m = score();
  m.tempo = [{at:2,bpm:110,ramp:'linear'}];
  m.parts[1].performance = 'pluck';
  for (const features of [beatsFeatures(m),audioFeatures({soundtrack:m})]) {
    const source = emitBeatsKernel(features);
    expect(source).not.toContain('/*@');
    const page = new Function('return (' + source + ')')()();
    expect(page.compositionEvents(m)).toEqual(K.compositionEvents(m));
  }
  const mid = renderBeatsMidi(m).mid;
  delete m.pocket;
  expect(mid.equals(renderBeatsMidi(m).mid)).toBe(false);
});
it.each([{leader:'absent'}, {roles:{kit:'lock'}}, {roles:{keys:'rush'}}, {roles:{}}, {amount:-1}, {amount:2}, {typo:1}])('validates %j', change => {
  const m = score();
  Object.assign(m.pocket, change);
  expect(validateBeatsManifest(m).errors.join(' ')).toContain('pocket');
});

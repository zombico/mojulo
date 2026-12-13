import { expect, it } from 'vitest';
import { distance, expandBeatsManifest, parseChord, planVoicings, voiceChord } from './beats-authoring.js';
import { normalizeBeatsManifest, validateBeatsManifest } from './beats-manifest.js';
import { renderBeatsMidi } from './beats-midi.js';

const progression = 'Cmaj7 Am7 Dm7 G7 Em7 A7 Dm7 G7'.split(' ');
const parse = names => names.map(name => parseChord(name));
const chart = opts => ({ kind: 'beats-composition', title: 'Test', bpm: 112, seed: 76, progression,
  parts: [{ name: 'keys', patch: 'pianoGrand3', octave: 4, chordVoice: 'block', lead: 'loop', ...opts }] });
const events = opts => expandBeatsManifest(chart(opts)).parts[0].events;
const cost = p => p.reduce((sum, chord, i) => sum + distance(chord, p[(i + 1) % p.length]), 0);

it('reduces movement around a complete eight-bar loop, including the return', () => {
  const chords = parse(progression);
  let prev;
  const greedy = chords.map(ch => prev = voiceChord(ch, { octave: 4, prev, lead: true }));
  const path = planVoicings(chords, { octave: 4, loop: true });
  expect(cost(greedy)).toBe(42);
  expect(cost(path)).toBe(30);
  expect(distance(path.at(-1), path[0])).toBe(3);
  expect(events({ lead: true }).at(-1)[1]).toEqual(['G3', 'B3', 'D4', 'F4']);
  expect(events({}).at(-1)[1]).toEqual(['D4', 'F4', 'G4', 'B4']);
});
it('preserves slash bass, chord tones and strict voice order across changes of size', () => {
  const chords = parse(['Dm', 'G7', 'C/E', 'Fmaj7', 'A9']);
  const path = planVoicings(chords);
  expect(path[2]).toEqual(voiceChord(chords[2]));
  const pcs = notes => new Set(notes.map(n => n % 12));
  path.forEach((notes, i) => {
    expect(pcs(notes)).toEqual(pcs(voiceChord(chords[i])));
    expect(notes.every((n,j) => !j || n > notes[j-1])).toBe(true);
  });
});
it('plans only audible chords and anchors the first played chord', () => {
  expect(events({ bars: [2,4] })[0][1]).toEqual(['D4','F4','A4','C5']);
  expect(events({ rhythm: Array(16).fill(0).concat(1,...Array(15).fill(0)) })[0][1]).toEqual(['A4','C5','E5','G5']);
  expect(planVoicings([])).toEqual([]);
});
it.each(['block','chord','arp','strum'])('lowers %s to editable notes and MIDI', chordVoice => {
  const m = chart({ chordVoice, lead:'phrase' });
  expect(validateBeatsManifest(m).ok).toBe(true);
  const literal = expandBeatsManifest(m);
  expect(literal.parts[0].lead).toBeUndefined();
  expect(renderBeatsMidi(normalizeBeatsManifest(literal)).meta.notes).toBeGreaterThan(0);
});
it.each([{chordVoice:'walk'}, {voicing:'power'}, {chordVoice:undefined}])('rejects unsupported %j', opts => {
  expect(validateBeatsManifest(chart(opts)).errors.join(' ')).toContain('lead');
});

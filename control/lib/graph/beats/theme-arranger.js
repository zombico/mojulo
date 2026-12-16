// A six-note cell in natural minor. Each setting writes a plain editable
// composition. Degrees are one-based and may cross into the next octave.
const settings = {
  piano: ['intimate', 84, 'pianoGrand3', 'pianoGrand3', 'pianoGrand3', 'pianoGrand3'],
  journey: ['cinematic', 112, 'frenchHorn3', 'violin3', 'harp', 'cello3'],
  midnight: ['swing', 98, 'saxTenor', 'rhodes', 'rhodes', 'bassUpright'],
  arcade: ['drive', 150, 'chipLead', 'trancePluck', 'sawStab', 'fmBass'],
  clearing: ['intimate', 92, 'flute3', 'harp', 'harp', 'pad'],
  farewell: ['cinematic', 76, 'cello3', 'musicBox', 'pianoGrand3', 'pad'],
};
export const SETTINGS = Object.keys(settings);
const pitches = 'C C# D D# E F F# G G# A A# B'.split(' ');
const note = (n) => pitches[n % 12] + (Math.floor(n / 12) - 1);
const scale = [0, 2, 3, 5, 7, 8, 10];
const pitch = (d) => 12 * Math.floor(d / 7) + scale[(d % 7 + 7) % 7];

export function arrangeTheme(theme, setting) {
  if (!SETTINGS.includes(setting)) throw new Error('choose ' + SETTINGS.join(', '));
  const { degrees, tonic = 'D', title = 'Theme' } = theme;
  if (!pitches.includes(tonic) || !Array.isArray(degrees) || degrees.length !== 6 ||
      !degrees.every((d) => Number.isInteger(d) && d >= 1 && d <= 12)) {
    throw new Error('give tonic C through B (use sharps) and six minor scale degrees from 1 to 12');
  }
  const [style, bpm, lead, reply, harmony, bass] = settings[setting];
  const jazz = setting === 'midnight', fast = setting === 'arcade', wide = setting === 'journey';
  const quiet = setting === 'farewell', air = setting === 'clearing';
  const root = 60 + pitches.indexOf(tonic) - (pitches.indexOf(tonic) > 7 ? 12 : 0);
  const cell = degrees.map((d) => d - 1);
  const rhythm = jazz ? [0.5, 1, 1.66, 3.5, 4.66, 5.5] : fast ? [0, .5, 1.5, 2, 2.75, 3.25]
    : wide ? [0, 1.5, 2, 4, 5, 6] : [0, .75, 1.5, 3.5, 4.5, 5.5];
  const line = (notes, times, offset = 0) => notes.map((d, i) => {
    const length = (times[i + 1] ?? (fast ? 4 : 7.75)) - times[i];
    return [times[i], note(root + pitch(d) + offset), length * (fast ? .58 : jazz ? .76 : .94), [.72, .55, .88, .78, .6, .66][i]];
  });
  const answer = [cell[2], cell[1], cell[0], cell[4], cell[5], 1];
  const close = [cell[0], cell[1], cell[2], 2, 1, 0];
  const phrases = {
    call: line(cell, rhythm),
    answer: line(answer, rhythm),
    return: line(cell, rhythm, air || jazz || quiet ? 0 : 12),
    close: line(close, fast ? [0, .5, 1, 2, 2.5, 3] : [0, 1, 1.5, 2.5, 3, 4]),
  };
  const form = (phrase, at) => ({ phrase, at });
  const first = [form('call', 0), form('return', 16), form('close', fast ? 28 : 24)];
  const second = [form('answer', 8)];
  // Give the upper reprise to the violin and leave the horn in its singing range.
  if (wide) second.push(...first.splice(1, 1));
  if (fast) second.push(form('answer', 4), form('call', 12), form('answer', 20), form('call', 24));
  const parts = [
    { name: 'lead', patch: lead, form: first, transpose: quiet ? -12 : 0, level: fast ? -6 : 0 },
    { name: 'echo', patch: reply, form: second, transpose: quiet || air ? 12 : 0, level: -2 },
  ];
  const add = (name, patch, events, level) => parts.push({ name, patch, events, level });
  const chords = [], low = [], kick = [], back = [], tick = [];
  // Move the upper voices by small steps. The last two bars rest on V then i.
  const roots = [0, -2, -3, -1, -2, -3, -4, 0];
  const voicings = [[0, 2, 4, 8], [0, 2, 4, 5], [-1, 1, 3, 5], [-1, 1, 3, 7],
    [0, 2, 4, 5], [-1, 1, 3, 5], [-1, 1, 2, 4], [0, 2, 4, 8]];
  for (let i = 0; i < 8; i++) {
    const t = 4 * i, b = roots[i], chord = voicings[i].map((d) => note(root - 12 + pitch(d)));
    const last = i === 7;
    if (jazz || fast) {
      for (const q of last ? [0] : jazz ? [.66, 2.5] : [.5, 1.5, 2.5, 3.5]) {
        chords.push([t + q, chord, last ? 3.6 : fast ? .22 : .65, .5]);
      }
    } else {
      const pattern = air ? [0, 2, 3] : quiet ? [0, 1, 2, 3] : [0, 2, 1, 3, 2, 1];
      pattern.forEach((v, j) => chords.push([t + j * (air ? 1.25 : quiet ? .85 : .625), chord[v], .85, j ? .45 : .58]));
    }
    const steps = last && !fast ? [b] : jazz ? [b, b + 2, b + 4, roots[i + 1] + 1]
      : fast ? [b, b + 7, b, b + 4, b, b + 7, b + 4, b] : wide ? [b, b + 4] : [b];
    steps.forEach((d, j) => low.push([t + j * 4 / steps.length, note(root - (wide ? 12 : 24) + pitch(d)), (fast ? 2.6 : 3.8) / steps.length, j ? .54 : .7]));
    if (last && !fast) continue;
    for (const q of fast ? [0, 1, 2, 3] : [0, 2.5]) kick.push([t + q, 'C2', .24, .72]);
    for (const q of [1, 3]) back.push([t + q, 'D2', .18, .55]);
    for (let j = 0; j < 8; j++) tick.push([t + j / 2 + (jazz && j % 2 ? .16 : 0), 'F#2', .12, j % 2 ? .42 : .26]);
  }
  add('harmony', harmony, chords, fast ? -12 : -6);
  add('ground', bass, low, quiet || air ? -9 : -5);
  if (jazz || fast || wide) {
    add('kick', jazz ? 'kickBrush' : wide ? 'bassDrumConcert' : 'kickPunch', kick, -7);
    add('backbeat', jazz ? 'brushSnare' : wide ? 'snareConcert' : 'snarePunch', back, -10);
    if (!wide) add('tick', jazz ? 'hatAcoustic' : 'hat808', tick, -12);
  }
  return { kind: 'beats-composition', title: title + ' / ' + setting, seed: 24, bpm, phrases, parts,
    expression: { style, bars: [0, 2, 4, 6, 8], roles: { lead: 'melody', echo: 'melody' } },
    export: { normalize: { lufs: -16 } } };
}

/**
 * THE FRAMES' SCORE — the music of a frame's field (Terraformers: Warlords of Mars and every game on the frame rail):
 * chunky and gritty, each loop limited a few dB under full scale so it sits under the field. Two loops in D minor with a
 * Phrygian edge: the field's quiet a heavy band in one room (a stadium kit gated, a reese bass kept low, a string machine
 * for the dark, crotales and a tam-tam for the metal of the place), its fight a techno machine (a 909, an acid line, rave
 * stabs, a supersaw). The score follows play (beats/adaptive-music.js): the EXPLORE loop while the field is quiet, the
 * COMBAT loop once the shooting starts, changed on the bar line.
 *
 *   REGOLITH   explore: 84 bpm, half time. Dm | B♭ | Gm | A, four bars each: a pad held low and filtered, the reese bass
 *              on the roots (the one and the and of two), the kit in half time (its snare on three), a bell ping every
 *              other bar answering, the tam-tam on each turn. Spare, heavy, waiting.
 *   HARDPOINT  combat, techno: 134 bpm. Dm | B♭ | C | A, four bars each, twice: a 909 four on the floor (its trance
 *              drive the second pass), an acid line driven hard in sixteenths (the root, its octave, its flat third
 *              and seventh), rave stabs on the offbeats, a poly-string pad under it, and in the second pass a
 *              sixteenth arpeggio over the chord and the supersaw's hook.
 *
 *   BASALT     explore, Regolith's sibling: Phrygian, an eighth-note pulse, tubular bells, the kit held back a chord.
 *   OVERDRIVE  combat, Hardpoint's sibling: 140 bpm, a climbing acid line, a wobble bass and the hoover's hook.
 *   HOLO TABLE the briefing: rim ticks like a clock over a low pulse, a quiet pluck, strings and a bell; no kit.
 *   BAY NINE   the hangar, the game's title and menus: a string drone, a far machine's thud, crotales and a celesta.
 *
 *   FRAME_SCORE                      { explore, combat, tension } the loops and the meter that changes them
 *   FRAME_TRACKS                     { explore: { regolith, basalt }, combat: { hardpoint, overdrive }, briefing, hangar }
 *   frameScore({ explore?, combat?, briefing? }) → { soundtrack, combat, tension, pieces? } a frame level's `audio`
 *                                    music (beats-world.js): its loops by name, the briefing's piece where it has one
 *
 * Regolith is RECORDED (`recorded: true`): its string machine is heard on the sound library's strings where the library
 * is installed (its takes inlined in the page), the synthesized one where it is not, byte for byte as without the switch.
 * Hardpoint is synthesized by design: a techno machine has no recorded twin. Basalt and Bay Nine are recorded as Regolith
 * is (their string machines); Overdrive and the Holo Table are synthesized.
 *
 * Pure: compositions are dice-free by construction, the same score every time.
 */
const f = Object.freeze;
// ("bar:beat:sixteenth")
const at = (bar, beat = 0, six = 0) => `${bar}:${beat}:${six}`;
const ROOM = f({ decay: 2.2, size: 0.6 });

// the progression's roots, a bar each (four bars a chord)
const EXPLORE_ROOTS = f(['D', 'Bb', 'G', 'A']);
const COMBAT_ROOTS = f(['D', 'Bb', 'C', 'A']);
const TRIAD = f({ D: ['D3', 'F3', 'A3'], Bb: ['Bb2', 'D3', 'F3'], G: ['G2', 'Bb2', 'D3'], A: ['A2', 'C#3', 'E3'], C: ['C3', 'E3', 'G3'], Eb: ['Eb3', 'G3', 'Bb3'], F: ['F2', 'A2', 'C3'] });
const LOW = f({ D: 'D1', Bb: 'Bb0', G: 'G0', A: 'A0', C: 'C1', Eb: 'Eb1', F: 'F1' });
const GTR = f({ D: 'D2', Bb: 'Bb1', G: 'G1', A: 'A1', C: 'C2', Eb: 'Eb2', F: 'F2' });

function regolith() {
  const bars = 16, pad = [], bass = [], bell = [], metal = [];
  for (let c = 0; c < 4; c++) {
    const r = EXPLORE_ROOTS[c], b0 = c * 4;
    pad.push([at(b0), TRIAD[r], '4:0:0', 0.32]);
    metal.push([at(b0), 'C3', '2:0:0', c === 0 ? 0.55 : 0.35]);
    for (let b = b0; b < b0 + 4; b++) {
      bass.push([at(b), LOW[r], '0:1:2', 0.42], [at(b, 1, 2), LOW[r], '0:0:2', 0.3]);
      if (b % 4 === 3) bass.push([at(b, 3, 2), r === 'A' ? 'C#1' : LOW[r].replace(/(\d)$/, (m) => String(Number(m))), '0:0:2', 0.4]);
    }
  }
  // (the bell answers every other bar, high and wet: the place's metal)
  const PINGS = ['A5', 'F5', 'D6', 'E5', 'A5', 'G5', 'F5', 'C#6'];
  PINGS.forEach((n, i) => bell.push([at(i * 2 + 1, 2), n, '1:0:0', 0.3]));
  return f({
    kind: 'beats-composition', title: 'Regolith', bpm: 84, swing: 0, loop: true, recorded: true, room: ROOM, master: { limit: -4 },
    parts: [
      { name: 'kit', instrument: 'stadium-kit-gated', send: 0.15, trim: 5, groove: [{ style: 'half-time', bars: [0, bars], fills: 'every-8', crash: 'section', vel: 0.85 }] },
      { name: 'bass', instrument: 'reese-bass', send: 0, trim: -9, chain: [{ type: 'drive', amount: 0.2 }, { type: 'filter', mode: 'lowpass', freq: 520 }], events: bass },
      { name: 'pad', instrument: 'string-machine', send: 0.5, trim: 6, chain: [{ type: 'filter', mode: 'lowpass', freq: 1400 }], events: pad },
      { name: 'bell', instrument: 'crotales', send: 0.7, trim: 3, events: bell },
      { name: 'metal', patch: 'tamTam', send: 0.6, trim: 3, events: metal },
    ],
  });
}

// (a note moved by semitones: 'D2' +3 → 'F2')
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const PC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const shift = (n, k) => { const m = /^([A-G][#b]?)(-?\d+)$/.exec(n), v = (Number(m[2]) + 1) * 12 + PC[m[1]] + k; return `${NAMES[((v % 12) + 12) % 12]}${Math.floor(v / 12) - 1}`; };
// the acid line, a bar of sixteenths over its root: semitones above it, null a rest
const ACID = f([0, null, 0, 12, 0, null, 3, 0, 0, null, 12, 0, 7, null, 0, 10]);

function hardpoint() {
  const passes = 2, acid = [], stabs = [], pad = [], arp = [], lead = [];
  for (let p = 0; p < passes; p++) for (let c = 0; c < 4; c++) {
    const r = COMBAT_ROOTS[c], b0 = p * 16 + c * 4, T = TRIAD[r].map((n) => shift(n, 12));
    pad.push([at(b0), TRIAD[r], '4:0:0', p ? 0.3 : 0.22]);
    for (let b = b0; b < b0 + 4; b++) {
      // (the acid line: sixteenths on the root, its octave and its flat third and seventh, the downbeats leaning)
      ACID.forEach((k, e) => { if (k !== null) acid.push([at(b, Math.floor(e / 4), e % 4), shift(GTR[r], k), '0:0:1', e % 4 === 0 ? 0.85 : 0.55]); });
      // (stabs on the offbeats, the triad an octave up, short)
      for (let q = 0; q < 4; q++) stabs.push([at(b, q, 2), T, '0:0:1', q === 3 ? 0.6 : 0.48]);
      // (the second pass: a sixteenth arpeggio over the chord, two octaves up)
      if (p) for (let e = 0; e < 16; e++) arp.push([at(b, Math.floor(e / 4), e % 4), shift(T[e % 3], 12 * (e % 6 < 3 ? 0 : 1)), '0:0:1', 0.36]);
    }
  }
  // (the hook, in the second pass: two bars called, two answered, over each chord)
  const HOOK = [
    [[0, 0, 'D5', 2], [0, 2, 'F5', 1], [0, 3, 'G5', 1], [1, 0, 'A5', 4]],
    [[0, 0, 'Bb5', 2], [0, 2, 'A5', 1], [0, 3, 'G5', 1], [1, 0, 'F5', 4]],
    [[0, 0, 'G5', 2], [0, 2, 'E5', 1], [0, 3, 'F5', 1], [1, 0, 'G5', 4]],
    [[0, 0, 'E5', 2], [0, 2, 'C#5', 1], [0, 3, 'E5', 1], [1, 0, 'A5', 3], [1, 3, 'G5', 1]],
  ];
  HOOK.forEach((ph, c) => ph.forEach(([b, beat, n, beats]) => lead.push([at(16 + c * 4 + b, beat), n, String(beats), 0.7])));
  return f({
    kind: 'beats-composition', title: 'Hardpoint', bpm: 134, swing: 0, loop: true, room: ROOM, master: { limit: -4, glue: { threshold: -18, ratio: 3 } },
    parts: [
      { name: 'kit', instrument: 'drum-machine-909', send: 0.08, trim: -7, groove: [{ style: 'four-floor', bars: [0, 16], fills: 'every-8', crash: 'section' }, { style: 'trance-drive', bars: [16, 32], fills: 'every-8', crash: 'section' }] },
      { name: 'acid', instrument: 'acid-bass', send: 0, trim: -11, chain: [{ type: 'drive', amount: 0.5 }, { type: 'filter', mode: 'lowpass', freq: 1600 }], events: acid },
      { name: 'stabs', patch: 'raveStab', send: 0.3, trim: -13, events: stabs },
      { name: 'pad', instrument: 'poly-strings', send: 0.5, trim: -13, events: pad },
      { name: 'arp', patch: 'trancePluck', send: 0.45, trim: -14, chain: [{ type: 'delay', time: '1/8', feedback: 0.3, wet: 0.25 }], events: arp },
      { name: 'lead', instrument: 'supersaw-lead', send: 0.4, trim: -13, events: lead },
    ],
  });
}

// ── the field's second pair: the same world heard again, for a level of its own ──

// BASALT, explore: Regolith's sibling, Phrygian (Dm | E♭ | Dm | C), 88 bpm: an eighth-note reese pulse where Regolith
// leans on the one, tubular bells calling a falling line, the kit held back for the first chord and coming in under the
// second, the tam-tam on each turn. Spare, but walking.
const BASALT_ROOTS = f(['D', 'Eb', 'D', 'C']);
function basalt() {
  const bars = 16, pad = [], bass = [], bell = [], metal = [];
  for (let c = 0; c < 4; c++) {
    const r = BASALT_ROOTS[c], b0 = c * 4;
    pad.push([at(b0), TRIAD[r], '4:0:0', 0.3]);
    metal.push([at(b0), 'C3', '2:0:0', c === 0 ? 0.5 : 0.3]);
    for (let b = b0; b < b0 + 4; b++) for (let e = 0; e < 8; e++) if (e !== 3 && e !== 7) bass.push([at(b, Math.floor(e / 2), (e % 2) * 2), LOW[r], '0:0:2', e === 0 ? 0.46 : 0.3]);
  }
  const CALL = ['A4', 'G4', 'F4', 'Eb4', 'D4', 'C4', 'D4', 'A3'];
  CALL.forEach((n, i) => bell.push([at(i * 2, 3), n, '1:0:0', 0.34]));
  return f({
    kind: 'beats-composition', title: 'Basalt', bpm: 88, swing: 0, loop: true, recorded: true, room: ROOM, master: { limit: -4 },
    parts: [
      { name: 'kit', instrument: 'stadium-kit-gated', send: 0.15, trim: 4, groove: [{ style: 'half-time', bars: [4, bars], fills: 'every-8', crash: 'section', vel: 0.8 }] },
      { name: 'bass', instrument: 'reese-bass', send: 0, trim: -10, chain: [{ type: 'drive', amount: 0.25 }, { type: 'filter', mode: 'lowpass', freq: 480 }], events: bass },
      { name: 'pad', instrument: 'string-machine', send: 0.5, trim: 6, chain: [{ type: 'filter', mode: 'lowpass', freq: 1200 }], events: pad },
      { name: 'bell', instrument: 'tubular-bells', send: 0.6, trim: -2, events: bell },
      { name: 'metal', patch: 'tamTam', send: 0.6, trim: 3, events: metal },
    ],
  });
}

// OVERDRIVE, combat: Hardpoint's sibling, 140 bpm, Dm | F | B♭ | A twice: the 909 four on the floor, then its trance
// drive; an acid line that climbs where Hardpoint's sits (the root, the fifth, the octave, the flat seventh), the stabs
// on the and of each beat and the e of four, a wobble bass under the second pass and the hoover's hook over it.
const OVERDRIVE_ROOTS = f(['D', 'F', 'Bb', 'A']);
const ACID2 = f([0, 0, 7, null, 12, 0, 10, null, 0, 7, null, 12, 0, 3, 10, 7]);
function overdrive() {
  const passes = 2, acid = [], stabs = [], wob = [], lead = [];
  for (let p = 0; p < passes; p++) for (let c = 0; c < 4; c++) {
    const r = OVERDRIVE_ROOTS[c], b0 = p * 16 + c * 4, T = TRIAD[r].map((n) => shift(n, 12));
    for (let b = b0; b < b0 + 4; b++) {
      ACID2.forEach((k, e) => { if (k !== null) acid.push([at(b, Math.floor(e / 4), e % 4), shift(GTR[r], k), '0:0:1', e % 4 === 0 ? 0.85 : 0.5]); });
      for (let q = 0; q < 4; q++) stabs.push([at(b, q, 2), T, '0:0:1', 0.5]);
      stabs.push([at(b, 3, 1), T, '0:0:1', 0.42]);
      if (p) wob.push([at(b), LOW[r], '0:2:0', 0.6], [at(b, 2), LOW[r], '0:1:2', 0.5]);
    }
  }
  // (the hook, in the second pass: a held call and a quick answer over each chord, a third above Hardpoint's)
  const HOOK = [
    [[0, 0, 'A5', 3], [0, 3, 'C6', 1], [1, 0, 'D6', 2], [1, 2, 'A5', 2]],
    [[0, 0, 'C6', 3], [0, 3, 'A5', 1], [1, 0, 'F5', 4]],
    [[0, 0, 'D6', 3], [0, 3, 'C6', 1], [1, 0, 'Bb5', 2], [1, 2, 'F5', 2]],
    [[0, 0, 'E5', 2], [0, 2, 'G5', 2], [1, 0, 'A5', 3], [1, 3, 'C#6', 1]],
  ];
  HOOK.forEach((ph, c) => ph.forEach(([b, beat, n, beats]) => lead.push([at(16 + c * 4 + b, beat), n, String(beats), 0.66])));
  return f({
    kind: 'beats-composition', title: 'Overdrive', bpm: 140, swing: 0, loop: true, room: ROOM, master: { limit: -4, glue: { threshold: -18, ratio: 3 } },
    parts: [
      { name: 'kit', instrument: 'drum-machine-909', send: 0.08, trim: -7, groove: [{ style: 'four-floor', bars: [0, 16], fills: 'every-8', crash: 'section' }, { style: 'trance-drive', bars: [16, 32], fills: 'every-8', crash: 'section' }] },
      { name: 'acid', instrument: 'acid-bass', send: 0, trim: -11, chain: [{ type: 'drive', amount: 0.55 }, { type: 'filter', mode: 'lowpass', freq: 1900 }], events: acid },
      { name: 'stabs', patch: 'raveStab', send: 0.3, trim: -13, events: stabs },
      { name: 'wobble', instrument: 'wobble-bass', send: 0, trim: -14, events: wob },
      { name: 'lead', instrument: 'hoover', send: 0.35, trim: -15, events: lead },
    ],
  });
}

// ── the rooms off the field ──

// HOLO TABLE, the briefing: 96 bpm, Dm | B♭ | Gm | A, two bars each: a clock of rim ticks (the downbeats leaning), a sub
// pulse low under it, a quiet plucked arpeggio, held strings and an FM bell calling the motif every other bar. Ready,
// listening; no kit.
function holoTable() {
  const bars = 8, tick = [], pulse = [], arp = [], pad = [], bell = [];
  for (let c = 0; c < 4; c++) {
    const r = EXPLORE_ROOTS[c], b0 = c * 2, T = TRIAD[r].map((n) => shift(n, 12));
    pad.push([at(b0), TRIAD[r], '2:0:0', 0.26]);
    for (let b = b0; b < b0 + 2; b++) {
      for (let e = 0; e < 16; e++) tick.push([at(b, Math.floor(e / 4), e % 4), 'C5', '0:0:1', e % 4 === 0 ? 0.42 : 0.16]);
      for (let q = 0; q < 8; q++) pulse.push([at(b, Math.floor(q / 2), (q % 2) * 2), LOW[r], '0:0:2', q % 2 ? 0.22 : 0.34]);
      for (let e = 0; e < 8; e++) arp.push([at(b, Math.floor(e / 2), (e % 2) * 2), T[e % 3], '0:0:1', 0.28]);
    }
  }
  const CALL = ['D5', 'A4', 'F5', 'E5'];
  CALL.forEach((n, i) => bell.push([at(i * 2 + 1, 0), n, '1:0:0', 0.36]));
  return f({
    kind: 'beats-composition', title: 'Holo Table', bpm: 96, swing: 0, loop: true, room: ROOM, master: { limit: -6 },
    parts: [
      { name: 'tick', patch: 'rimAnalog', send: 0.1, trim: -12, events: tick },
      { name: 'pulse', instrument: 'reese-bass', send: 0, trim: -12, chain: [{ type: 'filter', mode: 'lowpass', freq: 260 }], events: pulse },
      { name: 'arp', patch: 'trancePluck', send: 0.5, trim: -16, chain: [{ type: 'delay', time: '1/8', feedback: 0.35, wet: 0.3 }], events: arp },
      { name: 'pad', instrument: 'poly-strings', send: 0.55, trim: -12, events: pad },
      { name: 'bell', instrument: 'fm-bell', send: 0.6, trim: -6, events: bell },
    ],
  });
}

// BAY NINE, the hangar (the game's title and menus): 72 bpm, D | B♭ | F | A, four bars each, no beat: a wide string
// drone, a sub hum under it, a far machine's thud every other bar, crotales pinging high and wet, a tam-tam swelling on
// the turn, a celesta line walking slowly over the top. The bay at rest between sorties.
const BAY_ROOTS = f(['D', 'Bb', 'F', 'A']);
function bayNine() {
  const bars = 16, drone = [], hum = [], thud = [], ping = [], swell = [], line = [];
  for (let c = 0; c < 4; c++) {
    const r = BAY_ROOTS[c], b0 = c * 4;
    drone.push([at(b0), TRIAD[r], '4:0:0', 0.3]);
    hum.push([at(b0), LOW[r], '4:0:0', 0.32]);
    if (c % 2 === 0) swell.push([at(b0), 'C3', '4:0:0', 0.28]);
    for (let b = b0; b < b0 + 4; b += 2) thud.push([at(b, 2), 'C1', '0:2:0', 0.22]);
  }
  ['A6', 'F6', 'D6', 'E6', 'C6', 'A5', 'D6', 'C#6'].forEach((n, i) => ping.push([at(i * 2 + 1, 1, 2), n, '1:0:0', 0.22]));
  ['D5', 'E5', 'F5', 'D5', 'C5', 'A4', 'F5', 'E5'].forEach((n, i) => line.push([at(i * 2, 2), n, '2:0:0', 0.3]));
  return f({
    kind: 'beats-composition', title: 'Bay Nine', bpm: 72, swing: 0, loop: true, recorded: true, room: f({ decay: 3.2, size: 0.8 }), master: { limit: -8 },
    parts: [
      { name: 'drone', instrument: 'string-machine', send: 0.7, trim: 4, chain: [{ type: 'filter', mode: 'lowpass', freq: 900 }], events: drone },
      { name: 'hum', instrument: 'reese-bass', send: 0, trim: -14, chain: [{ type: 'filter', mode: 'lowpass', freq: 200 }], events: hum },
      { name: 'thud', patch: 'kickBoom', send: 0.6, trim: -12, events: thud },
      { name: 'ping', instrument: 'crotales', send: 0.8, trim: 0, events: ping },
      { name: 'swell', patch: 'tamTam', send: 0.7, trim: 0, events: swell },
      { name: 'line', instrument: 'celesta', send: 0.6, trim: -4, events: line },
    ],
  });
}

// the meter: hits and falls raise it (any body's: a fight in earnest), an alarm fills it; it leaks back to explore
export const FRAME_SCORE = f({ explore: regolith(), combat: hardpoint(), tension: f({ on: f({ 'hit:*': 0.3, down: 0.2 }), enter: 0.55, exit: 0.2, hold: 4, decay: 8 }) });
// every track of the score by name: the field's loops by their role (a level names its own, else Regolith and
// Hardpoint), the briefing's and the hangar's
export const FRAME_TRACKS = f({
  explore: f({ regolith: FRAME_SCORE.explore, basalt: basalt() }),
  combat: f({ hardpoint: FRAME_SCORE.combat, overdrive: overdrive() }),
  briefing: holoTable(),
  hangar: bayNine(),
});

/** A frame level's `audio` music: its explore and combat loops by name (FRAME_TRACKS; absent, Regolith and Hardpoint),
 *  and with `briefing` the holo table's piece (`pieces.briefing`, played while its briefing is up). */
export function frameScore({ explore = 'regolith', combat = 'hardpoint', briefing = false } = {}) {
  const E = FRAME_TRACKS.explore[explore], C = FRAME_TRACKS.combat[combat];
  if (!E) throw new Error(`frame score: explore '${explore}' is one of ${Object.keys(FRAME_TRACKS.explore).join(', ')}`);
  if (!C) throw new Error(`frame score: combat '${combat}' is one of ${Object.keys(FRAME_TRACKS.combat).join(', ')}`);
  return { soundtrack: E, combat: C, tension: { ...FRAME_SCORE.tension, on: { ...FRAME_SCORE.tension.on } }, ...(briefing ? { pieces: { briefing: FRAME_TRACKS.briefing } } : {}) };
}

/**
 * beats-render — offline render of a stored beats recipe to a WAV buffer (B8).
 *
 * The export seam other mojulo subsystems import: a "sound sample" in mojulo is
 * a beats ref, and this file turns its manifest into bytes on demand — the audio
 * sibling of facesToGlb. The recipe stays the only source of truth; nothing here
 * is stored (the /beats.wav route and export_beats regenerate per request), and
 * because the kernel is fully seeded the same manifest + options render the same
 * PCM every time.
 *
 * Two layers, the kernel's own discipline:
 *   renderBeatsPlan  — PURE: lower a manifest to absolute-time schedule entries
 *                      + total duration, per kind, reusing the kernel's pure
 *                      event derivation (ambientBarEvents / compositionEvents /
 *                      patternEvents / cuePlan) and noteFeel exactly as the
 *                      real-time transport applies them. Unit-tested, no audio.
 *   renderBeatsOffline — REALIZER: replay the plan through the kernel's own
 *                      createEngine() against an OfflineAudioContext from
 *                      node-web-audio-api (lazy-imported — the native dep is
 *                      only loaded on an actual export), then encode 16-bit PCM
 *                      WAV in plain JS. One realizer path shared with the
 *                      browser player; no drift between what plays and what
 *                      exports.
 *
 * Duration semantics per kind (loops/scores have no intrinsic file length):
 *   beats-composition — its own flattened duration (bars/loops ignored).
 *   beats-ambient     — `bars` (default: one full progression cycle).
 *   beats-pattern     — `loops` full pattern repetitions (default 2, so the
 *                       per-loop evolving feel is audible).
 *   beats-sfx         — one named `cue` (defaults to the only cue when there is
 *                       exactly one); duration = the cue's own extent.
 * All renders get `tail` seconds (default 2) for reverb/delay/ring-out.
 */

import { buildBeatsKernel } from './beats-kernel.js';
import { expandBeatsManifest } from './beats-authoring.js';
import { PATCHES } from './audio-patches.js';
import { sampleCards } from './beats-features.js';
import { sampleSlice } from '../sound-library/library.js';
import { authorSyllable } from './beats-song-lyrics.js';
import { renderParametricNote } from './beats-song-voice-parametric.js';

// The singing instrument (beats-song S0). A composition part with `patch: 'voice'`
// is not a synth patch: each of its events is a sung syllable, synthesized beside
// the kernel by the parametric vocal emitter and spliced into the offline mix as a
// buffer source. Kept out of the kernel (the reserved `voice:'buffer'` seam).
export const VOICE_PATCH = 'voice';

// Hard ceiling on rendered audio — an export is a sample, not an album side.
export const MAX_RENDER_SECONDS = 300;
// a held voice's default control lane [[t, x], …]: idle, half, full, then let go
export const SUSTAIN_LANE = Object.freeze([[0, 0], [0.6, 0], [0.62, 0.5], [1.4, 0.5], [1.42, 1], [2.4, 1], [2.42, 0], [3.2, 0]].map((p) => Object.freeze(p)));

const kernel = buildBeatsKernel();

function clamp01(v) { return Math.max(0, Math.min(1, v)); }

function posInt(v, name, fallback) {
  if (v === undefined || v === null) return fallback;
  if (!Number.isInteger(v) || v < 1) throw new Error(`beats-render: \`${name}\` must be a positive integer (got ${JSON.stringify(v)})`);
  return v;
}

// A note entry replays exactly what the transport would do at play time:
// patch lookup + noteFeel pluck merge happen in the realizer, so the plan
// stays plain data ({ type, t, channel, patch, pluck, note, dur, vel }).
function noteEntries(events, { seed, feelFor, seedIndexFor, glideFor }) {
  const entries = [];
  events.forEach((ev, ei) => {
    const feel = feelFor(ev);
    const glideFrom = glideFor ? glideFor(ev, ei) : null;
    ev.notes.forEach((n, ni) => {
      const fl = kernel.noteFeel(feel, seed, seedIndexFor(ei), ni, ev.notes.length);
      entries.push(withOverrides(withGlide({
        type: 'note', t: ev.t + fl.timeOffset, channel: ev.channel,
        patch: ev.patch, pluck: fl.pluck, note: n, dur: ev.dur, vel: ev.vel * fl.velScale,
      }, glideFrom), ev));
    });
  });
  return entries;
}

// A gliding row's note carries the previous note it slides from (kernel
// glideNotes); rows without `glide` get no field, so their plans are unchanged.
function withGlide(entry, glideFrom) {
  if (glideFrom != null) entry.glideFrom = glideFrom;
  return entry;
}
// Per-event patch overrides from the score layer (articulations, hairpin
// gain lanes, choke): an event without them adds no field.
function withOverrides(entry, ev) {
  if (ev.pp) entry.pp = ev.pp;
  return entry;
}
function glideLookup(rows, events, wrap) {
  if (!rows.some((r) => r.glide)) return null;
  const prev = kernel.glideNotes(events, wrap);
  return (ev, ei) => { const row = rows.find((r) => r.name === ev.channel); return row && row.glide ? prev[ei] : null; };
}

// Push one `sing` plan entry per event of every voice part, returning the voice
// tail (latest note end) and any lyric-alignment warnings. A `sing` entry stays
// plain data — the syllable→katakana authoring and formant synthesis happen in the
// realizer, mirroring how note entries defer the patch/feel merge.
function voiceEntriesInto(entries, voiceParts, manifest) {
  const bpm = manifest.bpm;
  const swing = manifest.swing || 0;
  const sixteenth = 60 / bpm / 4;
  const beat = 60 / bpm;
  // a score with a meter or tempo map: sung syllables follow the same clock.
  const clock = kernel.scored(manifest) && (manifest.meter || manifest.meters || manifest.tempo) ? kernel.scoreClock(manifest) : null;
  const warnings = [];
  let end = 0;
  for (const part of voiceParts) {
    const events = part.events || [];
    const lyrics = Array.isArray(part.lyrics) ? part.lyrics : [];
    if (lyrics.length !== events.length) {
      warnings.push(`part '${part.name}': ${lyrics.length} lyric syllable(s) for ${events.length} event(s) — ${lyrics.length < events.length ? 'padded with "la"' : 'extra lyrics ignored'}`);
    }
    events.forEach((ev, i) => {
      const [at, notes, dur, vel] = ev;
      let t = clock ? clock.sec(clock.q(at)) : kernel.timeToSeconds(at, bpm);
      if (swing) {
        const pos = t / sixteenth;
        const idx = Math.round(pos);
        if (Math.abs(pos - idx) < 1e-6 && idx % 2 === 1) t += swing * sixteenth * (2 / 3);
      }
      const durSec = clock ? clock.sec(clock.q(at) + (dur == null ? 1 : clock.len(dur, clock.q(at)))) - clock.sec(clock.q(at)) : dur == null ? beat : kernel.timeToSeconds(dur, bpm);
      // A voice sings one pitch: take the melody (first) note of a chord event.
      const note = Array.isArray(notes) ? notes[0] : notes;
      const syllable = lyrics[i] != null ? lyrics[i] : 'la';
      entries.push({
        type: 'sing', t, channel: part.name, syllable, note, durSec,
        vel: vel == null ? 0.8 : vel,
        voice: part.voice || {}, emphasis: part.emphasis || {},
        seed: ((manifest.seed || 0) + i * 0x9e37) >>> 0,
      });
      if (t + durSec > end) end = t + durSec;
    });
  }
  return { warnings, duration: end };
}

// Synthesize one `sing` entry to a mono Float32Array at `sampleRate`. Solo by
// default; if the part carries `voice.ensemble.voices`, render the syllable once per
// de-locked singer (its detune/tract-size/timing nudged off the base voice) and mix —
// the choir as an optional register: the one locked voice, deliberately de-locked per
// singer. Deterministic (each singer seeded off the event seed).
function renderSingMono(e, sampleRate) {
  const v = e.voice || {};
  const kata = authorSyllable(e.syllable, e.durSec);
  const ens = v.ensemble && Array.isArray(v.ensemble.voices) && v.ensemble.voices.length ? v.ensemble.voices : null;
  const singers = ens || [{}];   // solo = one singer with no de-locking
  const parts = [];
  let maxLen = 1;
  singers.forEach((sv, k) => {
    const data = renderParametricNote(kata, e.note, e.durSec, {
      sr: sampleRate,
      seed: (e.seed + k * 0x9e3779b1) >>> 0,
      formantScale: (v.formantScale || 1) * (sv.formantScale || 1),
      detuneCents: (v.detuneCents || 0) + (sv.detuneCents || 0),
      emphasis: e.emphasis || {},
      expression: sv.vib ? { ...(v.expression || {}), vibrato: sv.vib } : (v.expression || {}),
    });
    const offset = Math.max(0, Math.round(((sv.timeMs || 0) / 1000) * sampleRate));
    parts.push({ data, offset });
    maxLen = Math.max(maxLen, data.length + offset);
  });
  if (parts.length === 1 && parts[0].offset === 0) return parts[0].data;
  const mix = new Float32Array(maxLen);
  for (const { data, offset } of parts) for (let i = 0; i < data.length; i++) mix[offset + i] += data[i];
  // scale an N-singer stack back toward a solo's level so the choir doesn't clip.
  if (singers.length > 1) { const g = 1 / Math.sqrt(singers.length); for (let i = 0; i < mix.length; i++) mix[i] *= g; }
  return mix;
}

// Conservative end time for one gesture-op list (cuePlan output).
function opsEnd(ops) {
  let end = 0;
  for (const op of ops) end = Math.max(end, op.at + (op.dur || op.decay || op.len || 0.05) + (op.release || 0) + 0.15);
  return end;
}

/**
 * Lower a normalized beats manifest to { entries, duration, meta } — pure.
 * opts: { bars? (ambient), loops? (pattern), cue? (sfx), variant? (sfx: a
 * per-hit variation counter, 0 = the plain cue) }.
 */
export function renderBeatsPlan(manifest, opts = {}) {
  if (!manifest || typeof manifest !== 'object') throw new Error('beats-render: manifest must be an object');
  // the compact authoring layer (anthem styles) lowers to the literal recipe; a
  // recipe without it is this same object.
  manifest = expandBeatsManifest(manifest);
  const kind = manifest.kind;

  if (kind === 'beats-ambient') {
    const bars = posInt(opts.bars, 'bars', (manifest.progression || []).length || 4);
    const bar = kernel.barSeconds(manifest.bpm);
    const entries = [];
    for (let b = 0; b < bars; b++) {
      // NOTE: no feel layer here, but the live transport DOES apply channel feel
      // in ambient (B6), so an ambient row with `feel` plays humanized live and
      // quantized in export. Matching them changes export bytes for those rows —
      // an open compatibility decision, deliberately not made in code.
      const events = kernel.ambientBarEvents(manifest, b);
      const glideFor = glideLookup(manifest.channels || [], events);
      events.forEach((ev, ei) => {
        const ch = (manifest.channels || []).find((c) => c.name === ev.channel);
        for (const n of ev.notes) {
          entries.push(withGlide({ type: 'note', t: b * bar + ev.t, channel: ev.channel, patch: (ch && ch.patch) || 'sinePluck', pluck: 0, note: n, dur: ev.dur, vel: ev.vel }, glideFor && glideFor(ev, ei)));
        }
      });
    }
    return { entries, duration: bars * bar, meta: { bars } };
  }

  if (kind === 'beats-composition') {
    const parts = manifest.parts || [];
    const voiceParts = parts.filter((p) => p.patch === VOICE_PATCH);
    const instrParts = parts.filter((p) => p.patch !== VOICE_PATCH);

    // Instrument parts go through the kernel's own event derivation, unchanged.
    const flat = kernel.compositionEvents({ ...manifest, parts: instrParts });
    // cue parts (anthem styles) fire their gestures, numbered like the transport's hits.
    const cueAt = instrParts.some((p) => p.cue || p.gesture) ? kernel.cueHits(flat.events, instrParts) : null;
    const cueEntries = [];
    const withPatch = [];
    flat.events.forEach((ev, ei) => {
      const part = instrParts.find((p) => p.name === ev.channel);
      if (cueAt && part && (part.cue || part.gesture)) {
        const cue = { type: 'cue', t: ev.t, channel: ev.channel, gestures: part.cue || [part.gesture], vel: ev.vel };
        if (cueAt[ei]) cue.variant = cueAt[ei];
        cueEntries.push(cue);
        withPatch.push({ ...ev, notes: [], part }); // keeps every event's index (feel seeds, glide)
        return;
      }
      withPatch.push({ ...ev, patch: (part && part.patch) || 'sinePluck', part });
    });
    const entries = noteEntries(withPatch, {
      seed: manifest.seed,
      feelFor: (ev) => (ev.part && ev.part.feel) || manifest.feel,
      seedIndexFor: (ei) => ei,
      glideFor: glideLookup(instrParts, flat.events),
    });
    if (cueEntries.length) entries.push(...cueEntries);

    // Voice parts: each event is a sung syllable. Lyrics align 1:1 with the part's
    // events (in declared order — NOT the cross-part sort), padded/truncated so a
    // mismatch never crashes. Timing mirrors compositionEvents (timeToSeconds +
    // swing) so a voice sits on the same grid as the instruments.
    const { warnings, duration: voiceEnd } = voiceEntriesInto(entries, voiceParts, manifest);
    const meta = warnings.length ? { warnings } : {};
    return { entries, duration: Math.max(flat.duration, voiceEnd), meta };
  }

  if (kind === 'beats-pattern') {
    const loops = posInt(opts.loops, 'loops', 2);
    const pat = kernel.patternEvents(manifest);
    const tracks = manifest.tracks || [];
    const entries = [];
    const glides = [glideLookup(tracks, pat.events), glideLookup(tracks, pat.events, true)];
    for (let cursor = 0; cursor < loops; cursor++) {
      const base = cursor * pat.duration;
      const glideFor = glides[cursor ? 1 : 0];
      kernel.patternLoop(manifest, pat, cursor).forEach((ev, ei) => {
        // a step with prob: the same seeded coin per (loop, event) as the live transport.
        if (ev.prob != null && !kernel.stepKeep(manifest.seed, cursor, ei, ev.prob)) return;
        const tr = tracks.find((c) => c.name === ev.channel);
        if (tr && (tr.cue || tr.gesture)) {
          const cue = { type: 'cue', t: base + ev.t, channel: ev.channel, gestures: tr.cue || [tr.gesture], vel: ev.vel };
          if (tr.vary) cue.variant = cursor * 1000 + ei + 1; // same counter as the live transport
          entries.push(cue);
          return;
        }
        const feel = tr && tr.feel;
        const glideFrom = glideFor && glideFor(ev, ei);
        ev.notes.forEach((n, ni) => {
          // same per-loop evolving seed fold as the live transport (B6.1).
          const fl = kernel.noteFeel(feel, manifest.seed, cursor * 1000 + ei, ni, ev.notes.length);
          entries.push(withOverrides(withGlide({
            type: 'note', t: base + ev.t + fl.timeOffset, channel: ev.channel,
            patch: (tr && tr.patch) || 'sinePluck', pluck: fl.pluck, note: n, dur: ev.dur, vel: ev.vel * fl.velScale,
          }, glideFrom), ev));
        });
      });
    }
    return { entries, duration: loops * pat.duration, meta: { loops } };
  }

  if (kind === 'beats-sfx' && (opts.sustain || (!manifest.cues && manifest.sustains))) {
    // a held voice (the sustain feature), driven along a control lane [[t, x], …] (x 0..1): by default idle, half,
    // full, then off — the run that shows how it answers its control.
    const ids = Object.keys(manifest.sustains || {});
    const id = opts.sustain || (ids.length === 1 ? ids[0] : null);
    if (!id) throw new Error(`beats-render: this sfx artifact has ${ids.length} held voices — pass \`sustain\` (one of: ${ids.join(', ')})`);
    if (!manifest.sustains || !manifest.sustains[id]) throw new Error(`beats-render: unknown held voice '${id}' (held voices: ${ids.join(', ')})`);
    const lane = opts.lane === undefined ? SUSTAIN_LANE : opts.lane;
    if (!Array.isArray(lane) || !lane.length || lane.some((p, i) => !Array.isArray(p) || p.length !== 2 || !(p[0] >= 0) || !(p[1] >= 0 && p[1] <= 1) || (i && p[0] < lane[i - 1][0]))) {
      throw new Error('beats-render: `lane` must be [[t, x], …]: times in seconds, rising, and each x in [0, 1]');
    }
    const end = lane[lane.length - 1][0];
    return { entries: [{ type: 'sustain', t: 0, spec: manifest.sustains[id], lane, end }], duration: end + (manifest.sustains[id].release ?? 0.2), meta: { sustain: id } };
  }

  if (kind === 'beats-sfx') {
    const ids = Object.keys(manifest.cues || {});
    let cue = opts.cue;
    if (!cue) {
      if (ids.length !== 1) throw new Error(`beats-render: this sfx artifact has ${ids.length} cues — pass \`cue\` (one of: ${ids.join(', ')})`);
      cue = ids[0];
    }
    if (!manifest.cues || !manifest.cues[cue]) {
      throw new Error(`beats-render: unknown cue '${cue}' (cues: ${ids.join(', ')})`);
    }
    const gestures = manifest.cues[cue];
    const variant = opts.variant ? posInt(opts.variant, 'variant', 0) : 0;
    // far (0..1, the SFX mixer): the cue placed at a distance, duller and roomier. Absent: where it always was.
    if (opts.far !== undefined && !(Number.isFinite(opts.far) && opts.far >= 0 && opts.far <= 1)) throw new Error('beats-render: `far` must be in [0, 1] (how far away the cue is placed)');
    // pan (-1..1, the SFX mixer's side): the cue placed left or right of the listener. Absent: centred.
    if (opts.pan !== undefined && !(Number.isFinite(opts.pan) && opts.pan >= -1 && opts.pan <= 1)) throw new Error('beats-render: `pan` must be in [-1, 1] (the side the cue is placed on)');
    const place = opts.far || opts.pan ? { ...(opts.far ? { far: opts.far } : {}), ...(opts.pan ? { pan: opts.pan } : {}) } : null;
    const entries = [{ type: 'cue', t: 0, channel: null, gestures, vel: 1, ...(variant ? { variant } : {}), ...(place ? { place } : {}) }];
    return { entries, duration: opsEnd(kernel.cuePlan(gestures, variant)), meta: variant ? { cue, variant } : { cue } };
  }

  throw new Error(`beats-render: unknown manifest kind '${kind}'`);
}

/**
 * Encode an AudioBuffer-shaped object ({ numberOfChannels, sampleRate, length,
 * getChannelData(c) }) as a 16-bit PCM RIFF/WAVE Buffer. Plain JS, no deps.
 */
export function encodeWavPcm16(audioBuffer) {
  const nCh = audioBuffer.numberOfChannels;
  const sr = audioBuffer.sampleRate;
  const len = audioBuffer.length;
  const blockAlign = nCh * 2;
  const dataBytes = len * blockAlign;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);            // fmt chunk size
  buf.writeUInt16LE(1, 20);             // PCM
  buf.writeUInt16LE(nCh, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * blockAlign, 28); // byte rate
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(16, 34);            // bits per sample
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  const channels = [];
  for (let c = 0; c < nCh; c++) channels.push(audioBuffer.getChannelData(c));
  let off = 44;
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < nCh; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      buf.writeInt16LE(s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7FFF), off);
      off += 2;
    }
  }
  return buf;
}

// ── export polish (audio fidelity, opt-in) ───────────────────────────────────
// `bitDepth` 16 | 24 | 32 (float), seeded TPDF `dither` on the integer depths,
// and `normalize` { peak?: dBTP, lufs?: integrated loudness } — export-only,
// never the live page. With none of them set the WAV is encodeWavPcm16's bytes.

// True peak (dBTP, ITU-R BS.1770 style): the sample peak plus 4× oversampled
// intersample values from a Hann-windowed sinc.
export function truePeakDb(channels) {
  const TAPS = 16, taps = [];
  for (const f of [0.25, 0.5, 0.75]) {
    const h = [];
    for (let k = -TAPS + 1; k <= TAPS; k++) {
      const x = k - f;
      h.push((Math.sin(Math.PI * x) / (Math.PI * x)) * (0.5 + 0.5 * Math.cos((Math.PI * x) / TAPS)));
    }
    taps.push(h);
  }
  let pk = 0;
  for (const y of channels) {
    for (let i = 0; i < y.length; i++) {
      const a = Math.abs(y[i]);
      if (a > pk) pk = a;
      if (a < pk * 0.25) continue; // an intersample peak can't exceed ~4× its neighbours here
      for (const h of taps) {
        let v = 0;
        for (let k = 0; k < h.length; k++) { const j = i + k - TAPS + 1; if (j >= 0 && j < y.length) v += y[j] * h[k]; }
        if (Math.abs(v) > pk) pk = Math.abs(v);
      }
    }
  }
  return 20 * Math.log10(pk || 1e-12);
}

// Integrated loudness (LUFS, BS.1770-4): K-weighting, 400 ms blocks at 75 %
// overlap, −70 LUFS absolute gate, −10 LU relative gate.
export function integratedLufs(channels, sr) {
  const biquad = (y, b0, b1, b2, a1, a2) => {
    const o = new Float64Array(y.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < y.length; i++) { const v = b0 * y[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = y[i]; y2 = y1; y1 = v; o[i] = v; }
    return o;
  };
  let K = Math.tan((Math.PI * 1681.974450955533) / sr), Q = 0.7071752369554196;
  const Vh = Math.pow(10, 3.999843853973347 / 20), Vb = Math.pow(Vh, 0.4996667741545416);
  let a0 = 1 + K / Q + K * K;
  const shelf = [(Vh + (Vb * K) / Q + K * K) / a0, (2 * (K * K - Vh)) / a0, (Vh - (Vb * K) / Q + K * K) / a0, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0];
  K = Math.tan((Math.PI * 38.13547087602444) / sr); Q = 0.5003270373238773; a0 = 1 + K / Q + K * K;
  const hp = [1, -2, 1, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0];
  const kw = channels.map((y) => biquad(biquad(y, ...shelf), ...hp));
  const len = kw[0].length, block = Math.round(0.4 * sr), step = Math.round(0.1 * sr);
  const z = [];
  for (let s0 = 0; s0 + block <= Math.max(len, block); s0 += step) {
    let sum = 0;
    const end = Math.min(len, s0 + block), n = Math.max(1, end - s0);
    for (const y of kw) { let e = 0; for (let i = s0; i < end; i++) e += y[i] * y[i]; sum += e / n; }
    z.push(sum);
  }
  const lk = (v) => -0.691 + 10 * Math.log10(v || 1e-12);
  const abs = z.filter((v) => lk(v) > -70);
  if (!abs.length) return -Infinity;
  const rel = lk(abs.reduce((a, b) => a + b, 0) / abs.length) - 10;
  const gated = abs.filter((v) => lk(v) > rel);
  return lk(gated.reduce((a, b) => a + b, 0) / gated.length);
}

// ── master styles at export (anthem styles) ───────────────────────────────────
// A recipe `master.style` plays the era's bus live (the kernel's glue → clip →
// limiter → air); the WAV export then masters to the style's loudness, the way
// the era's records were: a gain into a look-ahead brickwall limiter, searched
// until the integrated loudness hits the target with the true peak under the
// ceiling. Export-only, like normalize, and deterministic (no dice at all).
export const STYLE_TARGETS = { 'loud-00s': { lufs: -8, peak: -0.3 }, 'bright-90s': { lufs: -11, peak: -1 } };
function limitTo(channels, gainDb, ceiling, sr) {
  const g0 = Math.pow(10, gainDb / 20), n = channels[0].length, L = Math.max(1, Math.round(sr * 0.0015));
  const need = new Float32Array(n);
  for (let i = 0; i < n; i++) { let a = 0; for (const y of channels) a = Math.max(a, Math.abs(y[i] * g0)); need[i] = a > ceiling ? ceiling / a : 1; }
  // min over [i − L, i + L] (a monotonic deque), then a moving average over L + 1: at a peak
  // every averaged value is ≤ what it needs, so the peak lands at or under the ceiling.
  const mn = new Float32Array(n), dq = new Int32Array(n + 2 * L + 2);
  let h = 0, t = 0;
  for (let j = 0; j < n + L; j++) {
    if (j < n) { while (t > h && need[dq[t - 1]] >= need[j]) t--; dq[t++] = j; }
    const i = j - L;
    if (i >= 0) { while (dq[h] < i - L) h++; mn[i] = need[dq[h]]; }
  }
  const out = channels.map(() => new Float32Array(n));
  const half = L >> 1, rel = 1 - Math.exp(-1 / (sr * 0.06));
  let sum = 0, g = 1;
  for (let i = -half; i < n + half; i++) {
    if (i + half < n) sum += mn[i + half];
    if (i - half - 1 >= 0) sum -= mn[i - half - 1];
    if (i < 0 || i >= n) continue;
    const cnt = Math.min(n - 1, i + half) - Math.max(0, i - half) + 1;
    const want = sum / cnt;
    g = want < g ? want : g + (want - g) * rel;
    for (let c = 0; c < channels.length; c++) out[c][i] = channels[c][i] * g0 * g;
  }
  return out;
}
export function masterLoudness(channels, sr, { lufs, peak }) {
  let ceilingDb = peak - 0.6, best = null;
  for (let pass = 0; pass < 4; pass++) {
    const ceiling = Math.pow(10, ceilingDb / 20);
    let lo = -30, hi = 30, y = null, got = null;
    for (let it = 0; it < 18; it++) {
      const mid = (lo + hi) / 2;
      y = limitTo(channels, mid, ceiling, sr);
      got = integratedLufs(y, sr);
      if (Math.abs(got - lufs) < 0.05) break;
      if (got < lufs) lo = mid; else hi = mid;
    }
    const tp = truePeakDb(y);
    best = { data: y, lufs: got, truePeakDb: tp, gainDb: (lo + hi) / 2 };
    if (tp <= peak) break;
    ceilingDb -= tp - peak + 0.05;
  }
  return best;
}

// ── loop points (opt-in `loop`) ──────────────────────────────────────────────
// The loop period is the music up to the next BAR LINE, not the last note's end
// (the kernel's loopPeriod, the seam the live transport wraps at); ambient and
// pattern renders are whole periods already.
export function loopSeconds(manifest, duration) {
  if (manifest.kind !== 'beats-composition') return duration;
  return kernel.loopPeriod(manifest, duration);
}

// Fold everything past the period back onto the head (the ring-out the next pass
// would carry live), then cut at the period: the file is exactly one seamless pass.
function foldLoop(audioBuffer, samples) {
  const nCh = audioBuffer.numberOfChannels, data = [];
  for (let c = 0; c < nCh; c++) {
    const x = audioBuffer.getChannelData(c), y = new Float32Array(samples);
    for (let i = 0; i < x.length; i++) y[i % samples] += x[i];
    data.push(y);
  }
  return { numberOfChannels: nCh, sampleRate: audioBuffer.sampleRate, length: samples, getChannelData: (c) => data[c] };
}

// A `smpl` chunk with one forward loop over the whole file (start 0, end = the last
// sample, inclusive): the loop marker DAWs, samplers and game engines read.
function withSmplChunk(wav, sampleRate, samples) {
  const chunk = Buffer.alloc(8 + 60);
  chunk.write('smpl', 0); chunk.writeUInt32LE(60, 4);
  chunk.writeUInt32LE(Math.round(1e9 / sampleRate), 16); // sample period, ns
  chunk.writeUInt32LE(60, 20);                           // MIDI unity note
  chunk.writeUInt32LE(1, 36);                            // one loop
  chunk.writeUInt32LE(0, 52);                            // forward
  chunk.writeUInt32LE(0, 56);                            // start
  chunk.writeUInt32LE(samples - 1, 60);                  // end
  const out = Buffer.concat([wav, chunk]);
  out.writeUInt32LE(out.length - 8, 4);
  return out;
}

// Encode at a chosen depth: 16/24-bit PCM (optionally TPDF-dithered from a
// seeded mulberry32) or 32-bit IEEE float (with the fact chunk non-PCM wants).
export function encodeWav(audioBuffer, { bitDepth = 16, dither = false, seed = 1 } = {}) {
  if (bitDepth === 16 && !dither) return encodeWavPcm16(audioBuffer);
  const nCh = audioBuffer.numberOfChannels, sr = audioBuffer.sampleRate, len = audioBuffer.length;
  const bytes = bitDepth / 8, float = bitDepth === 32, head = float ? 58 : 44;
  const dataBytes = len * nCh * bytes;
  const buf = Buffer.alloc(head + dataBytes);
  buf.write('RIFF', 0); buf.writeUInt32LE(head - 8 + dataBytes, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(float ? 18 : 16, 16); buf.writeUInt16LE(float ? 3 : 1, 20);
  buf.writeUInt16LE(nCh, 22); buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * nCh * bytes, 28);
  buf.writeUInt16LE(nCh * bytes, 32); buf.writeUInt16LE(bitDepth, 34);
  let off = 36;
  if (float) { buf.writeUInt16LE(0, 36); buf.write('fact', 38); buf.writeUInt32LE(4, 42); buf.writeUInt32LE(len, 46); off = 50; }
  buf.write('data', off); buf.writeUInt32LE(dataBytes, off + 4); off += 8;
  const channels = [];
  for (let c = 0; c < nCh; c++) channels.push(audioBuffer.getChannelData(c));
  const full = bitDepth === 24 ? 8388607 : 32767;
  const rng = kernel.mulberry32(kernel.hashSeed(seed >>> 0, 0xD1748));
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < nCh; c++) {
      const s = channels[c][i];
      if (float) { buf.writeFloatLE(s, off); off += 4; continue; }
      const q = Math.round(s * full + (dither ? rng() - rng() : 0));
      const v = Math.max(-full - 1, Math.min(full, q));
      if (bytes === 3) buf.writeIntLE(v, off, 3); else buf.writeInt16LE(v, off);
      off += bytes;
    }
  }
  return buf;
}

// Use the same tuned, transposed notes and post-feel velocities as playVoice.
// Direct cards, unzoned samples and custom slices retain their usual behavior.
export function renderScoreNotes(manifest, plan) {
  const rows = new Map((manifest.channels || manifest.parts || manifest.tracks || []).map((r) => [r.name, r]));
  const notes = new Map();
  for (const e of plan.entries) {
    if (e.type !== 'note') continue;
    const row = rows.get(e.channel);
    const patch = kernel.resolvePatch(PATCHES, { patch: e.patch, patchParams: row?.patchParams }, e.note);
    const p = e.pp ? { ...patch, ...e.pp } : patch;
    if (p?.voice !== 'sample' || !p.zones) continue;
    const hz = p.pitch || kernel.noteHz(e.note) * ((manifest.a4 || 440) / 440) * Math.pow(2, (row?.transpose || 0) / 12);
    const midi = 69 + 12 * Math.log2(hz / 440);
    if (!notes.has(p.library)) notes.set(p.library, []);
    notes.get(p.library).push({ midi, velocity: e.vel ?? 0.8 });
  }
  return notes;
}

/**
 * Render a normalized beats manifest to a WAV Buffer via the kernel's own
 * realizer on an OfflineAudioContext. Deterministic for the same
 * (manifest, opts). opts: { bars?, loops?, cue?, tail? = 2, sampleRate? = 44100,
 * bitDepth?, dither?, normalize?, loop? } — the last four default from the manifest's
 * own `export` block. `loop`: one seamless pass to the bar line, the tail folded
 * onto the head, with a `smpl` loop chunk. Returns { wav, durationSeconds, sampleRate, channels, meta }.
 */
export async function renderBeatsOffline(manifest, opts = {}) {
  return renderWithKernel(kernel, manifest, opts);
}

/**
 * The realizer with the kernel instance passed in. renderBeatsOffline passes
 * the full kernel; a page kernel (emitBeatsKernel(features), evaluated) renders
 * through here to prove a feature slice sounds identical to the full kernel.
 * A slice may lack routeChannel/setMaster (mix off, or the frozen 2.1 kernel):
 * the 2.1 route (chain → channel gain) stands in, which is what they build.
 */
export async function renderWithKernel(K, manifest, opts = {}) {
  manifest = expandBeatsManifest(manifest);
  const sampleRate = opts.sampleRate === undefined ? 44100 : opts.sampleRate;
  if (sampleRate !== 44100 && sampleRate !== 48000) {
    throw new Error('beats-render: `sampleRate` must be 44100 or 48000');
  }
  const tail = opts.tail === undefined ? 2 : opts.tail;
  if (!Number.isFinite(tail) || tail < 0 || tail > 30) throw new Error('beats-render: `tail` must be a number in [0, 30] seconds');

  if (opts.bitDepth !== undefined && ![16, 24, 32].includes(opts.bitDepth)) throw new Error('beats-render: `bitDepth` must be 16, 24 or 32 (float)');
  const plan = renderBeatsPlan(manifest, opts);
  const loop = opts.loop !== undefined ? opts.loop : !!(manifest.export && manifest.export.loop);
  if (loop && manifest.kind === 'beats-sfx') throw new Error('beats-render: `loop` is for music — an sfx cue is a one-shot');
  const period = loop ? loopSeconds(manifest, plan.duration) : null;
  const total = (loop ? period : plan.duration) + tail;
  if (total > MAX_RENDER_SECONDS) {
    throw new Error(`beats-render: requested render is ${total.toFixed(1)}s — the ceiling is ${MAX_RENDER_SECONDS}s. Lower bars/loops.`);
  }

  // Lazy native import: create_beats / the player never load the audio backend.
  const { OfflineAudioContext } = await import('node-web-audio-api');
  const ctx = new OfflineAudioContext(2, Math.max(1, Math.ceil(total * sampleRate)), sampleRate);
  // Count the sampler's decisions at voice scheduling time. A loaded
  // kit or slice alone cannot tell us which notes used a recording.
  const playback = new Map();
  let current = null;
  function onSample(library, source, shift, reason) {
    if (!current) return;
    current[source]++;
    current.libraries[library] = (current.libraries[library] || 0) + 1;
    if (reason) current.reasons[reason] = (current.reasons[reason] || 0) + 1;
    if (source === 'recorded' || source === 'layered') current.maxShift = Math.max(current.maxShift, +shift.toFixed(2));
  }
  const engine = K.createEngine(ctx, opts.reportPlayback ? { onSample } : undefined);
  if (engine.setMaster) engine.setMaster(manifest.master);
  // recorded pieces (the sound library's): their samples decoded before a note is scheduled (`opts.samples`, else the
  // installed library's); with none, each piece plays the synthesized piece it stands in for.
  if (engine.loadSamples) {
    const cards = sampleCards(manifest);
    const slice = cards.length ? (opts.samples !== undefined ? opts.samples : sampleSlice(cards, { notesByInstrument: manifest.kind === 'beats-sfx' ? undefined : renderScoreNotes(manifest, plan) })) : null;
    if (slice) await engine.loadSamples({ cards: slice.cards, bytes: Object.fromEntries(Object.entries(slice.bytes).map(([id, b]) => [id, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)])), ...(slice.roots ? { roots: slice.roots } : {}), ...(slice.loops ? { loops: slice.loops } : {}), ...(slice.vels ? { vels: slice.vels } : {}), ...(slice.keyAt ? { keyAt: slice.keyAt } : {}), ...(slice.keyRoot ? { keyRoot: slice.keyRoot } : {}) });
  }
  // the SFX mixer (a beats-sfx manifest's `mix`): its bus and space, before any row routes.
  if (engine.setSfx && manifest.kind === 'beats-sfx' && manifest.mix) engine.setSfx(manifest.mix);

  // Per-channel chains, exactly as startTransport builds them. Stored B5.2
  // macros are applied statically here: a `tone` value inserts the same
  // chain-head low-pass the live transport uses (only when the recipe carries
  // one, so macro-less renders stay byte-identical to pre-B5.2), and
  // `transpose` shifts note pitch at realize time below.
  const rows = manifest.channels || manifest.parts || manifest.tracks || [];
  const chains = {};
  const transposeFor = {};
  const rowFor = {};
  for (const ch of rows) {
    let input;
    if (engine.routeChannel) input = engine.routeChannel(ch, manifest);
    else { const built = engine.buildChain(ch.chain, manifest.seed, manifest.bpm); built.output.connect(engine.channelGain(ch.name)); input = built.input; }
    // section sweeps (anthem styles): the row's swept nodes sit at its chain head.
    if (engine.sweepNodes) input = engine.sweepNodes(ch, manifest, input);
    let dest = input;
    if (ch.tone !== undefined) {
      const tn = ctx.createBiquadFilter();
      tn.type = 'lowpass'; tn.Q.value = 0.5;
      tn.frequency.value = kernel.toneFreq(ch.tone);
      tn.connect(input);
      dest = tn;
    }
    chains[ch.name] = dest;
    rowFor[ch.name] = ch;
    if (ch.transpose) transposeFor[ch.name] = Math.pow(2, ch.transpose / 12);
  }

  if (engine.startSweeps) engine.startSweeps(manifest, 0);
  // a4 (orchestral 442): the reference pitch, as the live transport applies it.
  const a4r = manifest.a4 ? manifest.a4 / 440 : 1;
  for (const e of plan.entries) {
    // Feel jitter can push a time-zero event a few ms negative; the browser's
    // AudioContext clamps that to "now", but OfflineAudioContext throws.
    const t = Math.max(0, e.t);
    if (e.type === 'sustain') {
      const h = engine.sustain(e.spec);
      for (const [lt, lx] of e.lane) h.set(lx, lt);
      h.stop(e.end);
      continue;
    }
    if (e.type === 'cue') {
      if (e.place) engine.playCue(e.gestures, t, e.channel ? chains[e.channel] : undefined, e.vel, e.variant, e.place);
      else engine.playCue(e.gestures, t, e.channel ? chains[e.channel] : undefined, e.vel, e.variant);
    } else if (e.type === 'sing') {
      // Synthesize the sung syllable at the context rate (no resample) and splice
      // it in as a buffer source — the reserved `voice:'buffer'` seam beside the
      // kernel. Deterministic: same manifest → same PCM (seeded per event).
      const data = renderSingMono(e, sampleRate);
      const len = Math.max(1, data.length);
      const buf = ctx.createBuffer(1, len, sampleRate);
      buf.getChannelData(0).set(data);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = e.vel;
      src.connect(g);
      g.connect(chains[e.channel]);
      src.start(t);
    } else {
      const row = rowFor[e.channel];
      const resolved = kernel.resolvePatch(PATCHES, { patch: e.patch, patchParams: row && row.patchParams }, e.note);
      if (opts.reportPlayback) {
        if (!playback.has(e.channel)) playback.set(e.channel, { part: e.channel, patch: e.patch,
          recorded: 0, synthesized: 0, layered: 0, fallback: 0, missing: 0, maxShift: 0,
          libraries: Object.create(null), reasons: Object.create(null) });
        current = playback.get(e.channel);
        if (!resolved) { current.missing++; current.reasons['unmapped kit note'] = (current.reasons['unmapped kit note'] || 0) + 1; current = null; }
      }
      if (!resolved) continue; // a kit note with no piece
      const patch = e.pp ? { ...resolved, ...e.pp } : resolved;
      let p = e.pluck ? { ...patch, pick: clamp01((patch.pick || 0) + e.pluck) } : patch;
      if (e.glideFrom != null) p = { ...p, glide: row.glide, glideFrom: kernel.noteHz(e.glideFrom) * a4r * (transposeFor[e.channel] || 1) };
      const hz = kernel.noteHz(e.note) * a4r * (transposeFor[e.channel] || 1);
      if (current && p.voice !== 'sample') current.synthesized++;
      engine.playVoice(p, hz, t, e.dur, e.vel, chains[e.channel], kernel.noteKey(manifest.seed, e.channel, e.t, hz));
      current = null;
    }
  }

  let rendered = await ctx.startRendering();
  const loopSamples = loop ? Math.round(period * sampleRate) : 0;
  if (loop) rendered = foldLoop(rendered, loopSamples);
  const ex = { ...(manifest.export || {}) };
  for (const k of ['bitDepth', 'dither', 'normalize']) if (opts[k] !== undefined) ex[k] = opts[k];
  let meta = opts.reportPlayback ? { ...plan.meta, playback: [...playback.values()] } : plan.meta;
  const style = manifest.master && STYLE_TARGETS[manifest.master.style];
  let out = null;
  if (style && ex.normalize === undefined) {
    const data = [];
    for (let c = 0; c < rendered.numberOfChannels; c++) data.push(rendered.getChannelData(c));
    const m = masterLoudness(data, sampleRate, style);
    out = { numberOfChannels: data.length, sampleRate, length: data[0].length, getChannelData: (c) => m.data[c] };
    meta = { ...meta, export: { style: manifest.master.style, gainDb: +m.gainDb.toFixed(2), lufs: +m.lufs.toFixed(2), truePeakDb: +m.truePeakDb.toFixed(2) } };
  }
  if (ex.normalize) {
    const data = [];
    for (let c = 0; c < rendered.numberOfChannels; c++) data.push(rendered.getChannelData(c));
    const tp = truePeakDb(data);
    const lufs = ex.normalize.lufs != null ? integratedLufs(data, sampleRate) : null;
    // a loudness target also respects a −1 dBTP ceiling unless `peak` says otherwise.
    const ceiling = ex.normalize.peak != null ? ex.normalize.peak : -1;
    let gainDb = ceiling - tp;
    const want = lufs != null && Number.isFinite(lufs) ? ex.normalize.lufs - lufs : null;
    if (want != null) gainDb = Math.min(gainDb, want);
    const g = Math.pow(10, gainDb / 20);
    for (const y of data) for (let i = 0; i < y.length; i++) y[i] *= g;
    meta = { ...meta, export: { gainDb: +gainDb.toFixed(2), truePeakDb: +(tp + gainDb).toFixed(2), ...(lufs != null ? { lufs: +(lufs + gainDb).toFixed(2) } : {}), ...(want != null && gainDb < want - 0.01 ? { ceilingLimited: true } : {}) } };
  }
  if (loop) meta = { ...meta, loop: { seconds: +period.toFixed(6), samples: loopSamples } };
  const wav = encodeWav(out || rendered, { bitDepth: ex.bitDepth || 16, dither: !!ex.dither, seed: manifest.seed || 1 });
  return {
    wav: loop ? withSmplChunk(wav, sampleRate, loopSamples) : wav,
    durationSeconds: loop ? loopSamples / sampleRate : total,
    sampleRate,
    channels: rendered.numberOfChannels,
    meta,
  };
}

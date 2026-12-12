// Bake complete tracks at export time. The world keeps its original recipes
// for timing and fallback. No individual instrument recordings go to the page.
import { audioMode, sampleSlice } from '../sound-library/library.js';
import { RECORDED_TWINS } from './audio-patches.js';
import { sampleCards } from './beats-features.js';
import { renderBeatsOffline, renderBeatsPlan, renderScoreNotes } from './beats-render.js';

export async function adaptiveMix(audio, warn = console.warn) {
  if (!audio?.combat || !audio.soundtrack || audio.pieces || audioMode() !== 'render-only') return null;
  const tracks = {};
  for (const key of ['soundtrack', 'combat', 'boss']) {
    const source = audio[key];
    if (source?.kind !== 'beats-composition' || !source.loop || source.recorded === false) continue;
    try {
      const parts = source.parts.map((p) => p.recorded === false || !RECORDED_TWINS[p.patch]
        ? p : { ...p, patch: RECORDED_TWINS[p.patch] });
      const score = { ...source, parts };
      const cards = sampleCards(score);
      if (!cards.length) continue;
      const notesByInstrument = renderScoreNotes(score, renderBeatsPlan(score));
      if (!notesByInstrument.size) continue;
      const samples = sampleSlice(cards, { notesByInstrument });
      if (!samples || ![...notesByInstrument.keys()].some((name) => samples.cards[name])) continue;
      const { wav } = await renderBeatsOffline(score, { samples, loop: true, bitDepth: 16, sampleRate: 44100 });
      // encodeWav's stereo PCM16 payload only, leaving the RIFF and smpl chunks behind.
      tracks[key] = wav.subarray(44, 44 + wav.readUInt32LE(40)).toString('base64');
    } catch (e) {
      warn('Adaptive score ' + key + ' will use live playback. ' + e.message);
    }
  }
  return Object.keys(tracks).length ? tracks : null;
}

import { it, expect, vi, afterEach } from 'vitest';
import { prepareScoreLoops } from '../scene/channels/mixed-score.js';
import { adaptiveMix } from './adaptive-mix.js';
import { audioChannelScript } from '../scene/channels/audio.js';

afterEach(() => vi.unstubAllEnvs());
it('starts the stereo mix on the score clock and releases it through the original engine', () => {
  const channels = [new Float32Array(2), new Float32Array(2)];
  const source = { connect: vi.fn(), start: vi.fn(), stop: vi.fn(), disconnect: vi.fn() };
  const ctx = { currentTime: 4, createBuffer: () => ({ getChannelData: (c) => channels[c] }), createBufferSource: () => source };
  const audio = { soundtrack: {}, combat: {} };
  const stop = vi.fn(), engine = { stop, channelGain: () => 'music' };
  const play = prepareScoreLoops(ctx, audio, { soundtrack: Buffer.from([0,128,0,64,0,0,0,192]).toString('base64'), combat: '?' });
  expect(play(engine, audio.combat)).toBe(false);
  expect(play(engine, audio.soundtrack)).toBe(true);
  expect([...channels[0]]).toEqual([-1, 0]);
  expect([...channels[1]]).toEqual([0.5, -0.5]);
  expect(source.loop).toBe(true);
  expect(source.start).toHaveBeenCalledWith(4.08);
  expect(source.connect).toHaveBeenCalledWith('music');
  engine.stop();
  expect(source.stop).toHaveBeenCalledOnce();
  expect(source.disconnect).toHaveBeenCalledOnce();
  expect(engine.stop).toBe(stop);
  expect(stop).toHaveBeenCalledOnce();
});

it('keeps unconfigured and unavailable scores live', async () => {
  const score = { kind: 'beats-composition', title: 'Cue', seed: 3, bpm: 110, loop: true,
    parts: [{ name: 'melody', patch: 'pianoGrand3', events: [[0, 'D4', 1, .7]] }] };
  const audio = { soundtrack: score, combat: score, tension: { on: {} } };
  vi.stubEnv('MOJULO_AUDIO_MODE', 'synth');
  expect(await adaptiveMix(audio)).toBeNull();
  vi.stubEnv('MOJULO_AUDIO_MODE', 'render-only');
  vi.stubEnv('MOJULO_SOUNDS_DIR', '/nonexistent/mojulo-test');
  expect(await adaptiveMix(audio)).toBeNull();
  expect(audioChannelScript(audio)).not.toContain('__playMix');
  const script = audioChannelScript(audio, { soundtrack: 'AAAAAA==' });
  expect(script).toContain('__playMix(eng, r)');
  expect(() => new Function(script)).not.toThrow();
});

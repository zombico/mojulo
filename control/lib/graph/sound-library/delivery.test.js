import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { audioMode, forgetLibrary, sampleSlice, sampleSliceBase64 } from './library.js';
import { sounds } from './command.js';
import { scoreZones } from './score-zones.js';
import { emitBeatsPlayer } from '../beats/beats-player.js';
import { normalizeBeatsManifest } from '../beats/beats-manifest.js';
import { renderBeatsPlan, renderScoreNotes } from '../beats/beats-render.js';

const score = { kind: 'beats-composition', recorded: true, title: 'Test', bpm: 120, seed: 42,
  parts: [{ name: 'keys', patch: 'pianoRec', events: [[0, 'C4', 0.5, 0.8]] }] };
const music = normalizeBeatsManifest(score);
const notesByInstrument = renderScoreNotes(music, renderBeatsPlan(music));
const id = '0123456789abcdef';
let dir;
function index(delivery) {
  const cards = { keys: { instrument: 'piano', variants: [{ id, root: 59 }, { id: '0000000000000000', root: 60 }] } };
  writeFileSync(join(dir, 'library.json'), JSON.stringify({ cards, delivery }));
  forgetLibrary();
}
describe('local score delivery', () => {
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'mojulo-delivery-'));
    vi.stubEnv('MOJULO_SOUNDS_DIR', dir);
    vi.stubEnv('MOJULO_AUDIO_MODE', 'integrated');
    mkdirSync(join(dir, 'masters'));
    writeFileSync(join(dir, 'masters', id + '.wav'), 'private test data');
    index();
  });
  afterEach(() => {
    forgetLibrary();
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  });
  it('keeps legacy installs compatible and excludes render-only bytes from the actual player', () => {
    const bytes = Buffer.from('private test data').toString('base64');
    expect(emitBeatsPlayer(music)).toContain(bytes);
    index('render-only');
    expect(audioMode()).toBe('render-only');
    expect(emitBeatsPlayer(music)).not.toContain(bytes);
    expect(sampleSliceBase64(['piano'])).toBeNull();
    expect(sampleSlice(['piano'])).toBeNull();
    expect(sampleSlice(['piano'], { notesByInstrument }).cards.piano).toEqual([id]);
    vi.stubEnv('MOJULO_AUDIO_MODE', 'synth');
    expect(sampleSlice(['piano'], { notesByInstrument })).toBeNull();
  });
  it('does not enable embedding on an unknown setting', () => {
    vi.stubEnv('MOJULO_AUDIO_MODE', 'typo');
    expect(audioMode()).toBe('synth');
  });
  it('reports usable cards and rejects standalone effect recipes', async () => {
    expect(await sounds(['status'])).toMatchObject({ indexed: 1, available: 1, instruments: 1 });
    const file = join(dir, 'effect.json');
    writeFileSync(file, JSON.stringify({ kind: 'beats-sfx' }));
    await expect(sounds(['render', file, join(dir, 'test.wav')])).rejects.toThrow(/music recipe/);
  });
  it('uses tuned transposed notes and preserves every tied variation in order', () => {
    const m = { ...music, a4: 442, parts: [{ ...music.parts[0], transpose: 12 }] };
    expect(renderScoreNotes(m, renderBeatsPlan(m)).get('piano')[0].midi).toBeCloseTo(72.0785, 3);
    const notes = [{ midi: 60, velocity: 0.8 }];
    const takes = [{ root: 60 }, { root: 60, vel: 0.2 }, { root: 60.25 }, { root: 60.26 }];
    expect(scoreZones(takes, notes, false)).toEqual([takes[0], takes[2]]);
    expect(scoreZones([{ keyAt: 60.5 }, { keyAt: 60 }, { keyAt: 61 }], notes, true)).toHaveLength(2);
  });
});

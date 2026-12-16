process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { mkdtempSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
process.env.MOJULO_OUTCOMES_DIR = mkdtempSync(path.join(os.tmpdir(), 'mojulo-persona-outcomes-'));

import { createCharacterHandler } from './create-character.js';
import { exportModelHandler } from './sketch-model-export.js';
import { FACE_EMOTE_NAMES } from '../../graph/face-acting/emotes.js';

describe('Sand as an acting target', () => {
  it('plays a selected read with captions and keeps other reads private', async () => {
    const hero = await createCharacterHandler({ as: 'hero', spec: { cast: 'female', form: 'realistic' } });
    const persona = await createCharacterHandler({ as: 'persona', spec: {
      hero: hero.ref, register: 'speech', style: 'thespian',
      reads: { lights: { script: 'Look up. The lights are back.', seed: 41 }, other: { script: 'Private words.' } },
    } });
    const input = { ref: persona.ref, format: 'html', sand: { portrait: 'lin', take: 'lights' } };
    const out = await exportModelHandler(input);
    expect(out.sand).toMatchObject({ source: 'read', silent: true, take: 'lights' });
    const page = readFileSync(out.path, 'utf8');
    expect(page).toContain('lights are back');
    expect(page).not.toContain('Private words');
    expect(page).not.toContain('We made it home');
    expect(Buffer.byteLength(page)).toBe(out.bytes);
    await expect(exportModelHandler({ ...input, sand: { portrait: 'lin' } })).rejects.toThrow('sand.take');
    await expect(exportModelHandler({ ...input, format: 'glb' })).rejects.toThrow('standalone');
    await expect(exportModelHandler({ ...input, sand: { portrait: '../lin' } })).rejects.toThrow('portrait');
    expect((await exportModelHandler({ ...input, write: false })).path).toBeUndefined();
  }, 60000);
  it('plays hero beats and emotes', async () => {
    const hero = await createCharacterHandler({ as: 'hero', spec: { cast: 'female', form: 'realistic',
      perform: { surprise: { seconds: 3, beats: [{ at: 0, face: 'neutral' }, { at: 1, face: 'surprise' }] } },
      emote: { hold: FACE_EMOTE_NAMES[0] },
    } });
    for (const [portrait, take, source] of [['jonah','surprise','perform'],['mira','hold','emote']]) {
      const out = await exportModelHandler({ ref: hero.ref, format: 'html', sand: { portrait, take } });
      expect(out.sand).toMatchObject({ portrait, take, source });
    }
  }, 60000);
});

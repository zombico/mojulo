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
  }, 240000);
  it('plays hero beats and emotes', async () => {
    const hero = await createCharacterHandler({ as: 'hero', spec: { cast: 'female', form: 'realistic',
      perform: { surprise: { seconds: 3, beats: [{ at: 0, face: 'neutral' }, { at: 1, face: 'surprise' }] } },
      emote: { hold: FACE_EMOTE_NAMES[0] },
    } });
    for (const [portrait, take, source] of [['jonah','surprise','perform'],['mira','hold','emote']]) {
      const out = await exportModelHandler({ ref: hero.ref, format: 'html', sand: { portrait, take } });
      expect(out.sand).toMatchObject({ portrait, take, source });
    }
  }, 240000);
});

describe('fitted Sand recipe',()=>{
  it('stores versioned appearance and selects the saved hero through its persona', async()=>{
    const hero=await createCharacterHandler({as:'hero',spec:{
      cast:'female',form:'realistic',head:'landmark',
      sandSurface:{plate:'leela',seed:287,quality:'preview',age:36,hair:'bob'}
    }});
    const persona=await createCharacterHandler({as:'persona',spec:{
      hero:hero.ref,register:'speech',reads:{first:{script:'There you are.'},other:{script:'Unselected words.'}}
    }});
    const input={ref:persona.ref,format:'html',sand:{portrait:'fitted',take:'first'}};
    const result=await exportModelHandler(input);
    expect(result.sand).toMatchObject({portrait:'fitted',plate:'leela',body:false,silent:true});
    const html=readFileSync(result.path,'utf8');
    expect(html).toContain('There you are.');
    expect(html).not.toContain('Unselected words.');
    expect(html).not.toContain('/*SAND_PAYLOAD*/');
    const repeated=await exportModelHandler({...input,write:false});
    expect(repeated.sand.restKey).toEqual(result.sand.restKey);
    expect(repeated.bytes).toEqual(result.bytes);
    await expect(exportModelHandler({...input,sand:{...input.sand,body:true}})).rejects.toThrow('outfit');
  },120000);
});

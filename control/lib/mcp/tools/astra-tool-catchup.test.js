process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { closeDb } from '@/lib/db/index';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { resolveWorldScene } from '@/lib/graph/worlds/world-scene';
import { composeWorld } from './compose-world.js';
import { designGameHandler } from './design-game.js';

vi.mock('@/lib/graph/scene/scene-png-warm', () => ({ warmScenePng: () => {} }));

beforeEach(() => closeDb());

describe('merged Astra tools', () => {
  const streetSigns = { at: [55.66, 64.26], radius: 32, limit: 4, mode: 'numeric' };
  const streetDetail = { at: streetSigns.at, radius: 32, polish: true };
  const weather = { climate: { rain: 1 }, rainStyle: 'fine',
    rainLights: [{ at: [2, 4, 2.2], color: [255, 166, 70], radius: 3.2 }] };

  it('persists legacy city controls and resolves real sign geometry and local rain', async () => {
    const out = composeWorld({ base: 'city', seed: 91, ref: 'street', overrides: { profile: 'metro', region: { x: 0, y: 0, w: 105, d: 105 }, asset: { anchor: 'tower' }, streetSigns, streetDetail, weather } });
    const row = SketchRepository.getByRef('street');
    expect(out.recipe).toMatchObject({ streetSigns, streetDetail, weather });
    expect(row.manifest).toMatchObject({ streetSigns, streetDetail, weather });
    const { payload } = await resolveWorldScene(row);
    expect(payload.faces.some(f => f.group?.startsWith('city:street-sign'))).toBe(true);
    expect(payload.weather.weather).toMatchObject({ rainStyle: 'fine', rainLights: weather.rainLights });
  });

  it('validates before mint, leaves the stock path alone, and keeps the city-plan path independent', () => {
    expect(() => composeWorld({ ref: 'bad', overrides: { streetSigns: { ...streetSigns, mode: 'wrong' } } })).toThrow(/streetSigns/);
    expect(() => composeWorld({ ref: 'bad', overrides: { streetDetail: { ...streetDetail, radius: 0 } } })).toThrow(/streetDetail/);
    expect(SketchRepository.getByRef('bad')).toBeFalsy();
    const original = composeWorld({ ref: 'original' }).recipe;
    const disabled = composeWorld({ ref: 'disabled', overrides: { streetSigns: false, streetDetail: false } }).recipe;
    expect(disabled).toEqual(original);
    const plan = composeWorld({ ref: 'plan', overrides: { plan: { streetSigns, streetDetail } } });
    expect(SketchRepository.getByRef(plan.ref).manifest).toMatchObject({ kind: 'city', streetSigns, streetDetail });
  });

  it('returns the eligible Studio links and removes them on switching to Classic', async () => {
    const out = await designGameHandler({ ref: 'bible', world: { name: 'Tool catchup', id: 'tool-catchup', levels: { entry: { name: 'Entry', walk: { nodes: { path: { trail: true } } } } }, music: {}, book: { layout: 'studio', skin: 'dispatch' } } });
    expect(out.bibleStudio).toEqual({ layout: 'studio', books: {
      atlas: '/api/sketches/bible/bible?book=atlas', score: '/api/sketches/bible/bible?book=score',
    } });
    const out2 = await designGameHandler({ ref: 'bible', patch: [{ op: 'set', path: '/book', value: { layout: 'classic' } }] });
    expect(out2.bibleStudio).toBeUndefined();
    expect(out2.bible).toBe(out.bible);
  });
});

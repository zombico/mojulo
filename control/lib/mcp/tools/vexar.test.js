process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';
import { it, expect } from 'vitest';
import { composeWorld } from './compose-world.js';
import { updateSketchHandler } from './sketch-mint.js';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { resolveWorldScene } from '@/lib/graph/worlds/world-scene';
import { sceneOfWords } from '@/lib/graph/gameworld/scene-words';
import { getCatalyst } from '../catalysts/loader.js';
import { vexarRegister, readVexar } from '@/lib/graph/scene/vexar-recipe';
import { depictBakedWorld } from '@/lib/graph/scene/vexar-baked';
import { packDepiction } from '@/lib/graph/scene/depiction';

it('derives drawing independently of the hour and place', () => {
  const phrase = 'coastal town at sunset';
  const a = sceneOfWords(phrase);
  const b = sceneOfWords(phrase + ' in modern anime style');
  expect(b).toMatchObject({ cube: a.cube, show: 'geotown', hour: 'golden', vexar: { depiction: 'afterglow' } });
  expect(a.vexar).toBeUndefined();
  expect(b.brief.unread).not.toContain('anime');
  expect(getCatalyst('vexar').body).toContain('## @portrait');
});
it('validates before the mint, keeps aliases and packs the same controls for WebGPU', () => {
  for (const vexar of [
    null,
    {},
    { depiction: 'unknown' },
    { depiction: 'cels', portrait: { eyes: 'bad' } },
    { depiction: 'anime', portrait: {} },
    { depiction: 'anime', separation: 1.1 },
  ]) {
    expect(() => composeWorld({ base: 'transport-hub', overrides: { mode: 'subway', vexar } })).toThrow();
  }
  const recipe = {
    depiction: { all: 'afterglow', cast: 'imperfect-cel' },
    portrait: { hair: 'graphic', nose: { ink: 0 } },
  };
  const settings = readVexar(recipe);
  const r = vexarRegister({ steps: 3 }, JSON.parse(JSON.stringify(settings)));
  expect(r.portrait.hair.shine).toBe(0.9);
  expect(r.portrait.nose.ink).toBe(0);
  expect(packDepiction(r.depiction, 0, r.separation, r.portrait.jaw)[18]).toBe(30);
});
it('keeps foreground colour independent of separation and protects luminous faces', () => {
  const f = { fill: '#b25032', cornerFills: ['#df3401'] };
  const glow = { ...f, glow: true };
  function render(separation) {
    const p = { faces: [{ ...f, depictionRole: 'cast' }, glow], repeats: [{ template: [f] }] };
    depictBakedWorld(p, 'geocube', readVexar({ depiction: 'afterglow', separation }));
    return p;
  }
  const a = render(0),
    b = render(1);
  expect(a.faces[0]).toEqual(b.faces[0]);
  expect(a.faces[1]).toBe(glow);
  expect(a.repeats[0].template[0].cornerFills).not.toEqual(b.repeats[0].template[0].cornerFills);
  expect(f.fill).toBe('#b25032');
});
it('stores a recipe, changes World colours and edits the same ref', async () => {
  const vexar = { depiction: 'afterglow' };
  const r = composeWorld({ base: 'transport-hub', seed: 7, overrides: { mode: 'subway', vexar } });
  expect(r.note).toBeUndefined();
  expect(r.recipe.vexar).toEqual(vexar);
  const row = SketchRepository.getByRef(r.ref);
  const { payload: styled } = await resolveWorldScene(row, { live: true });
  const manifest = { ...row.manifest };
  delete manifest.vexar;
  const { payload: base } = await resolveWorldScene({ ...row, manifest }, { live: true });
  expect(styled.faces.length).toEqual(base.faces.length);
  expect(styled.faces.some((f, i) => f.fill !== base.faces[i].fill)).toBe(true);
  expect((await resolveWorldScene(row, { unshaded: true })).payload.vexar).toBeUndefined();
  const edit = (value) => updateSketchHandler({ ref: r.ref, patch: [{ op: 'set', path: '/vexar', value }] });
  await edit({ depiction: 'cels', portrait: { eyes: 'soft' } });
  await expect(edit({ depiction: 'cels', portrait: { eyes: { glow: 2 } } })).rejects.toThrow(/glow/);
  expect(SketchRepository.getByRef(r.ref).manifest.vexar.portrait.eyes).toBe('soft');
}, 60000);

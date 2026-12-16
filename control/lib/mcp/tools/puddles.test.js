process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { createHash } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { CITY_METERS_PER_UNIT as U } from '@/lib/graph/city/fractal-city.js';
import { resolveWorldScene } from '@/lib/graph/worlds/world-scene';
import { composeWorldHandler } from './compose-world.js';
import { createSketchHandler, updateSketchHandler } from './sketch-mint.js';

vi.mock('@/lib/graph/scene/scene-png-warm', () => ({ warmScenePng: () => {} }));

const P = { board:{ cols:5,rows:5,cell:30 }, spine:[{path:'A3>E3'},{path:'C1>C5'}] };
const puddles = { patches:{ stall:{ at:[55/U,75/U],size:[2,3] }, plaza:{ at:[95/U,75/U],size:[2,2] } } };
const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
const scene = async ref => (await resolveWorldScene(SketchRepository.getByRef(ref))).payload;

it('mints, patches by stable key, and restores an identical dry city', async () => {
  const make = await composeWorldHandler({ base:'city', ref:'pud', overrides:{ plan:P, puddles } });
  expect(make.recipe.puddles).toEqual(puddles);
  const a = await scene('pud');
  expect(a.wetRoad.quads.length).toBeGreaterThan(0);
  await updateSketchHandler({ ref:'pud', patch:[{ op:'set', path:'/puddles/patches/stall/at', value:[58/U,75/U] }] });
  const b = await scene('pud');
  expect(b.wetRoad.quads).not.toEqual(a.wetRoad.quads);
  expect(b.wetRoad.quads.filter(q => q[0][0] > 85/U)).toEqual(a.wetRoad.quads.filter(q => q[0][0] > 85/U));
  expect(hash(b.faces)).toBe(hash(a.faces));
  expect(b.walk).toEqual(a.walk);
  expect(b.cameras).toEqual(a.cameras);
  await updateSketchHandler({ ref:'pud', patch:[{ op:'remove', path:'/puddles' }] });
  const { wetRoad, ...dry } = a;
  expect(hash(await scene('pud'))).toBe(hash(dry));
  await expect(composeWorldHandler({ base:'city', ref:'miss', overrides:{ plan:P, puddles:{ patches:{ lamp:{ at:[-10,-10],size:[1,1] } } } } })).rejects.toThrow(/NOT kept.*flat paving/);
  expect(SketchRepository.getByRef('miss')).toBeFalsy();
  const minted = await createSketchHandler({ title:'Paving proof', manifest:{ kind:'city', ...P, puddles } });
  expect((await scene(minted.ref)).wetRoad.authored).toBe(true);
}, 45000);

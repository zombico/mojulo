import { expect, it } from 'vitest';
import { composeWorld } from './compose-world.js';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { resolveWorldScene } from '@/lib/graph/worlds/world-scene';
import { emitThreeWorld } from '@/lib/graph/scene/scene-three';
import { updateSketchHandler } from './sketches.js';

process.env.SQLITE_PATH=':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED='1';

it('validates world currents at composition and edit, emits only when requested', async()=>{
  const base={base:'transport-hub',seed:7};
  const spec={id:'court',at:[0,0,1],radius:2};
  const mint=taijiFields=>composeWorld({...base,overrides:{mode:'subway',taijiFields}});
  expect(()=>mint([{...spec,wrong:true}])).toThrow(/wrong/);
  const {ref,recipe,note}=mint([spec]);
  expect(note).toBeUndefined();expect(recipe.taijiFields).toEqual([spec]);
  const row=()=>SketchRepository.getByRef(ref);
  expect(row().manifest.taijiFields).toEqual([spec]);
  const {payload}=await resolveWorldScene(row());
  expect(emitThreeWorld(payload)).toContain('stepWorldTaiji');
  const edit=taijiFields=>updateSketchHandler({ref,manifest:{...row().manifest,taijiFields}});
  await expect(edit([{...spec,radius:-1}])).rejects.toThrow(/radius/);
  expect(row().manifest.taijiFields).toEqual([spec]);
  await edit([]);
  const empty=(await resolveWorldScene(row())).payload;
  expect(emitThreeWorld(empty)).not.toContain('stepWorldTaiji');
});

it('finds the current manual from the world listing and validates its field examples', async () => {
  const { getViewVocabHandler } = await import('./create-view.js');
  const { readWorldTaiji } = await import('@/lib/graph/effects/world-taiji.js');
  const { cards } = await getViewVocabHandler({ family: 'world' });
  const { id } = cards.find(row => row.when.includes('swirling dust'));
  const { card } = await getViewVocabHandler({ id });
  const part = card.body.split('## Independent Taiji currents')[1];
  const examples = [...part.matchAll(/```json\s+([\s\S]*?)```/g)].map(m => JSON.parse(m[1]));
  expect(examples.length).toBeGreaterThanOrEqual(2);
  for (const example of examples) readWorldTaiji(example.overrides?.taijiFields ?? [example]);
});

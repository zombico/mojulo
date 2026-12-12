process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { describe, it, expect } from 'vitest';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { mintWorkbench } from './workbench.js';
import { resolveWorldScene } from '@/lib/graph/worlds/world-scene';
import { signboardFaces } from '@/lib/graph/signboards/compose.js';
import { muralFaces } from '@/lib/graph/muralizer/mesh.js';

describe('physical signs in the studio', () => {
  it('stores editable artwork, measures the mount and emits the board exactly once', async () => {
    const signboards = [{ id: 'pier', style: 'guide', text: 'Pier 7', arrow: 'left', mount: 'pair', width: 6, height: 2, rise: 3 }];
    const { ref, stats } = mintWorkbench({ title: 'Departure', signboards });
    const sketch = SketchRepository.getByRef(ref);
    expect(sketch.manifest.signboards).toEqual(signboards);
    expect(stats.parts[0]).toMatchObject({ id: 'pier', kind: 'signboard', top: 5 });
    expect(stats.ledger.closed).toBe(false);
    const { payload } = await resolveWorldScene(sketch);
    expect(payload.faces.filter(f => f.group === 'signboard:pier')).toHaveLength(signboardFaces(signboards).length);
  });

  it('also adds to a non-workbench mesh world', async () => {
    const signboards = [{ style: 'shop', text: 'OPEN', at: [1,2,3] }];
    const { payload } = await resolveWorldScene({ manifest: { kind: 'restaurant', seed: 1, signboards } });
    expect(payload.faces.some(f => f.group === 'signboard:0')).toBe(true);
  });
});

it('mints a standalone graffiti recipe and composes it alongside a shop sign', async () => {
  const graffiti = [{ id:'echo', style:'tag', text:'Echo', width:5 }];
  const { ref, stats } = mintWorkbench({ title:'Studio tag', graffiti });
  expect(stats.parts[0]).toMatchObject({kind:'graffiti',id:'echo'});
  expect(stats.ledger.closed).toBe(false);
  const stored = SketchRepository.getByRef(ref);
  expect(stored.manifest.graffiti).toEqual(graffiti);
  const {payload} = await resolveWorldScene(stored);
  expect(payload.faces.some(f=>f.group==='graffiti:echo')).toBe(true);
  const shop = await resolveWorldScene({manifest:{kind:'restaurant',seed:1,graffiti,signboards:[{text:'OPEN'}]}});
  const groups = new Set(shop.payload.faces.map(f=>f.group));
  expect(groups.has('graffiti:echo') && groups.has('signboard:0')).toBe(true);
});

it('mints a standalone mural and combines it with lettering on a mesh world',async()=>{
  const murals=[{id:'watch',subject:'fox',width:12}];
  const {ref,stats}=mintWorkbench({title:'Watch',murals});
  expect(stats.parts[0]).toMatchObject({kind:'mural',id:'watch',top:5});
  const stored=SketchRepository.getByRef(ref);
  expect(stored.manifest.murals).toEqual(murals);
  const {payload}=await resolveWorldScene(stored);
  const shop=await resolveWorldScene({manifest:{kind:'restaurant',seed:1,murals,graffiti:[{text:'Fox',at:[0,-.02,0]}]}});
  for (const scene of [payload,shop.payload]) {
    expect(scene.faces.filter(f=>f.group==='mural:watch')).toHaveLength(muralFaces(murals).length);
  }
  expect(shop.payload.faces.some(f=>f.group==='graffiti:0')).toBe(true);
});

it('mints a paper run as a single editable signboard', async()=>{
  const signboards=[{id:'show',style:'pasteup',text:'ECHO',columns:3,wear:0,at:[1,2,3]}];
  const {ref,stats}=mintWorkbench({title:'Show posters',signboards});
  expect(stats.parts[0]).toMatchObject({kind:'signboard',id:'show',base:3});
  const {payload}=await resolveWorldScene(SketchRepository.getByRef(ref));
  expect(payload.faces.filter(f=>f.group==='signboard:show')).toHaveLength(signboardFaces(signboards).length);
});

import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { mintSolidHandler, getSolidVocabHandler } from './mint-solid.js';
import { updateSketchHandler } from './sketches.js';
import { exportModelHandler } from './sketch-model-export.js';

process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';
process.env.MOJULO_OUTCOMES_DIR = mkdtempSync(tmpdir()+'/mojulo-brush-');

describe('Workbench brush recipe', () => {
  it('survives mint, named part revision, failed edit and GLB export', async () => {
    const ref='brush-shade';
    const shade={id:'shade',axisFrom:{x:0,y:0,z:0},axisTo:{x:0,y:0,z:6},profile:[{t:0,radius:2},{t:1,radius:1}],brush:'fluted-glass'};
    await mintSolidHandler({kind:'workbench',ref,title:'Shade',spec:{lathes:[shade]}});
    const stored=()=>SketchRepository.getByRef(ref).manifest.lathes[0].brush;
    expect(stored()).toBe('fluted-glass');
    const glb=async()=>readFileSync((await exportModelHandler({ref,format:'glb'})).path);
    const first=await glb();
    expect(first.toString('ascii',0,4)).toBe('glTF');
    const edit=brush=>updateSketchHandler({ref,patch:[{op:'set',id:'shade',brush}]});
    const opposite={preset:'fluted-glass',hand:-1};
    await edit(opposite);
    expect(stored()).toEqual(opposite);
    expect((await glb()).equals(first)).toBe(false);
    await expect(edit({pressure:1})).rejects.toThrow(/pressure/);
    expect(stored()).toEqual(opposite);
  });
  it('surfaces the brush controls through the existing manual', async () => {
    const { cards } = await getSolidVocabHandler({ family: 'object' });
    const { id } = cards.find(row => row.when.includes('twisted lantern'));
    const { card } = await getSolidVocabHandler({ id });
    const section = card.sections.find(row => row.summary.includes('lantern'));
    const { sections } = await getSolidVocabHandler({ id, section: section.name });
    expect(sections[0].body).toContain('fluted-glass');
    const examples = [...sections[0].body.matchAll(/```json\s+([\s\S]*?)```/g)].map(m => JSON.parse(m[1]));
    const lamp = examples.find(example => example.spec?.rbrush);
    await mintSolidHandler({ ...lamp, ref: 'manual-lantern' });
    expect(SketchRepository.getByRef('manual-lantern').manifest.rbrush[0].form).toBe('lantern');
  });
});

it('keeps the current as source and regenerates a different GLB after an edit',async()=>{
  const ref='brush-field-lamp';
  const spec={rbrush:[{id:'shade',form:'lantern',field:'air',ribs:4}],
    taijiFields:[{id:'air',at:[0,0,0],turns:.2,shear:.6}]};
  await mintSolidHandler({kind:'workbench',ref,title:'Seed lamp',spec});
  const row=()=>SketchRepository.getByRef(ref).manifest;
  expect(row().rbrush).toEqual(spec.rbrush);
  expect(row().sweeps).toBeUndefined();
  const glb=async()=>readFileSync((await exportModelHandler({ref,format:'glb'})).path);
  const before=await glb();
  expect(before.toString('ascii',0,4)).toBe('glTF');
  const edit=chirality=>updateSketchHandler({ref,manifest:{...row(),taijiFields:[{...spec.taijiFields[0],chirality}]}});
  await edit('left');
  expect((await glb()).equals(before)).toBe(false);
  await expect(edit('bad')).rejects.toThrow(/chirality/);
  expect(row().taijiFields[0].chirality).toBe('left');
});

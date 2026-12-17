process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

process.env.MOJULO_OUTCOMES_DIR = mkdtempSync(path.join(os.tmpdir(), 'mojulo-building-outcomes-'));
import { readFileSync } from 'node:fs';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { exportModelHandler } from './sketch-model-export.js';
import { createExhibitHandler } from './create-exhibit.js';
import stellarRecipes from '../../../scripts/webgpu-geocube/stellar-recipes.json';
import skyRecipes from '../../../scripts/webgpu-geocube/sky-recipes.json';

describe('WebGPU model export', () => {
  it('embeds a saved stage, preserving the recipe and dry run contract', async () => {
    const ref = 'sk_webgpu_stage';
    const manifest = {kind:'stage', kit:'gothic-stone', dress:false, program:{use:'crypt', seed:1}};
    SketchRepository.create({ref, title:'crypt', manifest});
    const dry = await exportModelHandler({ref, format:'webgpu', write:false});
    expect(dry.path).toBeUndefined();
    expect(dry.stats.triangles).toBeGreaterThan(0);
    const page = await exportModelHandler({ref, format:'webgpu'});
    expect(page.stats.triangles).toBe(dry.stats.triangles);
    expect(readFileSync(page.path,'utf8')).toContain('packs/World/scene.bin');
    expect(JSON.parse(readFileSync(path.join(page.dir,'recipe.json'),'utf8'))).toMatchObject(manifest);
  },120000);
});

it('lights an ordinary furnished room and keeps the authored views beside the sofa cameras', async () => {
  const ref = 'sk_webgpu_deco';
  const manifest = JSON.parse(readFileSync('scripts/webgpu-geocube/neo-deco.json','utf8'));
  SketchRepository.create({ref,title:'Neo Deco',manifest});
  const page = await exportModelHandler({ref,format:'webgpu'});
  expect(page.stats.roomLight).toBe(true);
  expect(page.stats.lights).toBeGreaterThan(2);
  expect(page.stats.cams.split(',')).toEqual(expect.arrayContaining(['lounge','velvet','throw','corner','corner-2','dollhouse','doorway','plan']));
  expect(readFileSync(page.path,'utf8')).toContain('packs/World/room-light.bin');
  expect(JSON.parse(readFileSync(path.join(page.dir,'recipe.json'),'utf8'))).toMatchObject(manifest);
},120000);

describe('WebGPU light exhibits', () => {
  it('exports the solved light model with a safe title and the original recipe', async () => {
    const ref = 'sk_webgpu_horizon';
    const manifest = {kind:'relativistic-view', model:{system:'light', laws:[
      {law:'schwarzschild', mass:'10 M☉'}, {law:'observer',distance:'30 Rs',inclination:'80°'},
      {law:'disk', inner:'3 Rs',outer:'12 Rs'}
    ]}, dress:{sky:'stars'}};
    SketchRepository.create({ref, title:'</script><script>alert(1)</script>', manifest});
    const page = await exportModelHandler({ref, format:'webgpu'});
    expect(page.stats).toMatchObject({system:'light', distance:30, inner:3, outer:12, sky:'stars'});
    expect(page.stats.gates.every(g=>g.ok)).toBe(true);
    const html = readFileSync(page.path,'utf8');
    expect(html).toContain('textureStore(outputMap');
    expect(html).not.toContain('<script>alert(1)');
    expect(JSON.parse(readFileSync(path.join(page.dir,'recipe.json'),'utf8'))).toMatchObject(manifest);
  });
  it('keeps disk-free recipes and the legacy EHT display distinct', async () => {
    const models = [
      [{kind:'relativistic-view',model:{system:'light', laws:[
        {law:'schwarzschild',mass:'10 M☉'},{law:'observer',distance:'30 Rs',inclination:'45°'}
      ]}}, {inner:0,outer:0,beta:0}],
      [{kind:'black-hole-view',scenario:'eht'}, {inclination:38,inner:2.7,outer:8,beta:0.5}]
    ];
    for (const [manifest,stats] of models) {
      const ref = 'sk_webgpu_horizon_'+stats.outer;
      SketchRepository.create({ref,title:'Light',manifest});
      const page = await exportModelHandler({ref,format:'webgpu',write:false});
      expect(page.path).toBeUndefined();
      expect(page.stats).toMatchObject(stats);
    }
  });
});

describe('WebGPU stellar studies', () => {
  it.each([...stellarRecipes,...skyRecipes])('exports $id through the regular exhibit path', async input => {
    const {ref} = await createExhibitHandler({...input,title:'</script><script>alert(1)</script>'});
    const page = await exportModelHandler({ref,format:'webgpu'});
    expect(page.stats).toMatchObject({...input.params,render:'webgpu'});
    expect(page.stats.scenarios).toContain(input.params.scenario);
    const html = readFileSync(page.path,'utf8');
    expect(html).toContain('@fragment fn main');
    expect(html).toContain(page.stats.layer);
    expect(html).not.toContain('<script>alert(1)');
    const saved = JSON.parse(readFileSync(path.join(page.dir,'recipe.json'),'utf8'));
    expect(saved).toMatchObject({...input.params,kind:input.id.split('/')[1]+'-view'});
    const dry = await exportModelHandler({ref,format:'webgpu',write:false});
    expect(dry.stats).toEqual(page.stats);
    expect(dry.path).toBeUndefined();
  }, 30000);
});

it('exports the sky comparison via the structured science route',async()=>{
  const { resolveExperiment }=await import('../../graph/exhibit/rails/routes.js');
  const route=resolveExperiment({change:'light-bending',observe:'sky-separation',unit:'deg'});
  const recipe=JSON.parse(readFileSync(path.resolve(process.cwd(),route.recipe),'utf8'));
  const {ref}=await createExhibitHandler({...recipe,title:'</script><script>alert(1)</script>'});
  const page=await exportModelHandler({ref,format:'webgpu'});
  expect(page.stats).toMatchObject({compareSky:true,distance:30,outer:0});
  const html=readFileSync(page.path,'utf8');
  expect(html).toContain('Straight reference');
  expect(html).not.toContain('<script>alert(1)');
  expect(JSON.parse(readFileSync(path.join(page.dir,'recipe.json'),'utf8'))).toMatchObject(recipe.params);
},30000);

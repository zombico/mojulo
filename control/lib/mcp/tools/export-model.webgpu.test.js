process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

process.env.MOJULO_OUTCOMES_DIR = mkdtempSync(path.join(os.tmpdir(), 'mojulo-building-outcomes-'));
import { readFileSync } from 'node:fs';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { mintSolidHandler } from './mint-solid.js';
import { taijiViewer } from '@/lib/graph/scene/taiji-viewer.js';
import { exportModelHandler } from './sketch-model-export.js';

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
    expect(page.stats.taiji).toBeUndefined();
    expect(readFileSync(page.path,'utf8')).not.toMatch(/@taiji-|stepField|taiji\.compute/);
    expect(readFileSync(page.path,'utf8')).toContain('packs/World/scene.bin');
    expect(JSON.parse(readFileSync(path.join(page.dir,'recipe.json'),'utf8'))).toMatchObject(manifest);
  },120000);

  it('embeds one shared compute pass for the lantern and a moving fork', async () => {
    const ref = 'sk_webgpu_lantern';
    const fields = [
      {id:'air',at:[0,0,0],dust:128,leaves:12,turns:.24,chirality:'left'},
      {id:'fork',path:[[0,0,0],[1,0,0]],dust:50,branches:[{axis:[1,0,1]},{axis:[-1,0,1]}]},
    ];
    const spec = { rbrush:[{id:'shade',form:'lantern',field:'air',ribs:4}],taijiFields:fields };
    await mintSolidHandler({kind:'workbench',ref,title:'Lantern',spec});
    const page = await exportModelHandler({ref,format:'webgpu'});
    expect(page.stats.taiji).toMatchObject({currents:2,tracers:190});
    expect(page.stats.triangles).toBeGreaterThan(0);
    const html = readFileSync(page.path,'utf8');
    expect(html.match(/taiji\.compute\(e,now\)/g)).toHaveLength(1);
    expect(html).toMatch(/taiji\.compute\(e,now\)[\s\S]+?taiji\.draw\(p\)[\s\S]+?p\.end\(\)/);
    expect(html).toContain('fn stepField');
    expect(html).not.toContain('@taiji-');
    expect(JSON.parse(readFileSync(path.join(page.dir,'recipe.json'),'utf8')).taijiFields).toEqual(fields);
  },120000);

  it('reports unsupported receivers without inventing tracers or injecting untrusted IDs', () => {
    const fields = [{id:'wind',at:[0,0,0],dust:0,influence:{grass:1}},{id:'actor',follow:'hero'}];
    const {report,hooks} = taijiViewer(fields);
    expect(report).toEqual({currents:0,tracers:0,skippedFollowers:['actor'],skippedMaterialResponses:['wind']});
    expect(hooks).toBeUndefined();
    const active = taijiViewer([...fields,{id:'</script>',at:[0,0,0]}]);
    expect(active.hooks.init).not.toContain('</script>');
    expect(active.report.tracers).toBe(128);
  });
});

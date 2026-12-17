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

// Bake from the same level and camera records as the engine handoff.
// Keep intermediate files private to this invocation, including dry runs.
import {mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {join, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {prepareInterior} from './webgpu-interior.js';
import {resolveHandoff} from './handoff.js';
import {handoffUnrealFiles} from './handoff-unreal.js';
import {bakePack} from '../../../scripts/webgpu-geocube/pack.mjs';
import {writePage} from '../../../scripts/webgpu-geocube/page.mjs';

export async function webgpuPage(sketch) {
  const level=await resolveHandoff(sketch,{what:'level',copies:'list',prepareInterior});
  const root=await mkdtemp(join(tmpdir(),'mojulo-webgpu-'));
  try {
    for(const {file,data} of handoffUnrealFiles(level,{title:sketch.title})){
      if(!['mojulo/level.glb','mojulo/handoff.json','mojulo/copies.bin'].includes(file))continue;
      const path=join(root,file);
      await mkdir(dirname(path),{recursive:true});
      await writeFile(path,data);
    }
    const stats=await bakePack(join(root,'mojulo'),'World',root,{roomLight:true});
    const target=join(root,'world.webgpu.html');
    writePage(root,'World',target);
    return {kind:level.kind,stats,bytes:await readFile(target)};
  } finally {
    await rm(root,{recursive:true,force:true});
  }
}

// Bake from the same level and camera records as the engine handoff.
// Keep intermediate files private to this invocation, including dry runs.
import {mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {join, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {prepareInterior} from './webgpu-interior.js';
import {taijiViewer} from './taiji-viewer.js';
import {resolveHandoff} from './handoff.js';
import {handoffUnrealFiles} from './handoff-unreal.js';
import {bakePack} from '../../../scripts/webgpu-geocube/pack.mjs';
import {writePage} from '../../../scripts/webgpu-geocube/page.mjs';

export async function webgpuPage(sketch) {
  const m = sketch.manifest;
  if (['galaxy-view', 'star-birth-view', 'plasma-globe-view', 'lightning-storm-view',
    'pulsar-view', 'atmosphere-view'].includes(m?.kind) ||
    (m?.kind === 'saturn-view' && !m.gallery && (m.planet ?? 'saturn') === 'saturn')) {
    const { stellarPage } = await import('../science-worlds/stellar/page.js');
    return stellarPage(sketch);
  }
  if (m?.kind === "black-hole-view" || (m?.kind === "relativistic-view" && m.model?.system === "light")) {
    const { blackHolePage } = await import("../science-worlds/relativistic/black-hole-page.js");
    return blackHolePage(sketch);
  }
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
    const {hooks, report} = taijiViewer(level.payload.taijiFields);
    if (report) stats.taiji = report;
    writePage(root,'World',target,hooks);
    return {kind:level.kind,stats,bytes:await readFile(target)};
  } finally {
    await rm(root,{recursive:true,force:true});
  }
}

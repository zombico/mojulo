import {figureParticipants} from './participants.js';
import {bakeAssembly} from './webgpu-assembly.js';
import {readEnvironment} from '../era/environment.js';
import {localWaterPlan} from './local-water.js';
import {connectFalls} from './waterfall.js';
import {joinWater} from './water-join.js';
import {dressField,fordChannels} from './webgpu-terrain.js';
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

export async function webgpuPage(sketch, {cast,extraFigures}={}) {
  const m = sketch.manifest;
  if (m?.kind === 'layered' && m.hero?.sandSurface) {
    const {joinedWebGPU} = await import('../face-acting/sand/joined.js');
    return joinedWebGPU(m);
  }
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
  const walk=m?.participantWorld;
  if(walk!==undefined && (m.kind!=='controllable'||!walk||cast||extraFigures))
    throw Error('participantWorld requires a controllable level without a cast override');
  let rivers;
  const terrain=m?.kind==='geocube' ? {
    preferField:true,
    onWaterworks:plan=>{rivers=plan;},
    prepareField(payload,field){
      const fords=fordChannels(payload,rivers);
      const mouths=joinWater(payload,field,fords);
      const fall=connectFalls(payload,field,rivers??[],fords);
      const brook=fall?[{form:'brook',line:fall.approach,half:fall.brookHalf}]:[];
      if(fall&&rivers.every(w=>w.form==='river'||w.form==='falls')){
        const land=payload.form.land;
        land.depth=null;land.seabed=null;land.waterZ=null;
        delete field.water;
      }
      dressField(field,payload.form.land,[...(rivers??[]),...fords,...brook]);
      if(fall)field.dressing.motion.fall=fall;
      if(mouths)field.dressing.motion.mouths=mouths;
    },
  } : {};
  if(extraFigures)extraFigures=Object.fromEntries(Object.entries(extraFigures).map(([name,fig])=>
    [name,fig.normalTex ? {...fig,derivativeFrame:true} : fig]));
  const root=await mkdtemp(join(tmpdir(),'mojulo-webgpu-'));
  try {
    const assembly=m?.kind==='mesh-assembly';
    if(assembly && (cast||extraFigures))throw Error('Mesh assemblies require static parts');
    const {level,stats}=assembly
      ? {level:{kind:m.kind,payload:{}},stats:await bakeAssembly(m,root)}
      : await bakeLevel();
    const target=join(root,'world.webgpu.html');
    const {hooks, report} = taijiViewer(level.payload.taijiFields);
    if (report) stats.taiji = report;
    const env=m?.kind==='geocube'&&m.cube?.environment!==undefined?readEnvironment(m.cube.environment,m.cube.seasonCycle):undefined;
    const seasons=env?.seasonCycle??(m?.kind==='geocube' && m.cube?.seasonCycle===true);
    if(env?.water.simulation==='local'){
      const {field}=JSON.parse(await readFile(join(root,'packs/World/scene.json'),'utf8'));
      env.patch=localWaterPlan(field,env.water);
      const {nx,ny,cell}=env.patch;
      stats.terrain.water={...env.water,nx,ny,cell,deformation:env.deformation};
    }
    if(seasons){
      const {field}=JSON.parse(await readFile(join(root,'packs/World/scene.json'),'utf8'));
      if(!field?.dressing||!field.grounds.some(g=>g.id==='path'))throw Error('seasonCycle requires a dressed GeoCube trail in the WebGPU export');
      stats.terrain.seasonCycle=true;
    }
    const shadows=walk ? {maxLights:walk.lamps.length,resolution:256,dynamic:true} : assembly ? {maxLights:stats.localLights,resolution:320} : undefined;
    writePage(root,'World',target,hooks,seasons,env,shadows,assembly,!!walk);
    return {kind:level.kind,stats,bytes:await readFile(target)};
  } finally {
    await rm(root,{recursive:true,force:true});
  }

  async function bakeLevel(){
    const level=await resolveHandoff(sketch,{...terrain,what:'level',copies:'list',prepareInterior,extraFigures});
    for(const {file,data} of handoffUnrealFiles(level,{title:sketch.title})){
      if(!file.startsWith('mojulo/field/')&&!['mojulo/level.glb','mojulo/handoff.json','mojulo/copies.bin'].includes(file))continue;
      const path=join(root,file);
      await mkdir(dirname(path),{recursive:true});
      await writeFile(path,data);
    }
    const participants=figureParticipants(level.payload,level.level);
    const stats=await bakePack(join(root,'mojulo'),'World',root,{roomLight:!walk,cast,participants,walk});
    if(level.field)stats.terrain={nx:level.field.nx,ny:level.field.ny,rivers:rivers?.filter(p=>p.form==='river').length??0};
    return {level,stats};
  }
}

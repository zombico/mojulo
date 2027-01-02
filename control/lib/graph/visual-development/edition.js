// Emit the parts and their coordinates alongside the result. Authored marks are
// replayable JSON. No caller-supplied code or filesystem path is evaluated.
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { outcomeDirFor, outcomeUrlFor } from '../../outcomes-paths.js';
import { encodePng, encodePngRgba } from '../landscape/surface-textures.js';
import { paint, frame } from './paint.js';
import { lens, placement } from './placement.js';

export async function paintingEdition(input,level){
  const {painting:spec,decision}=input.rehearse;
  const {w,h}=frame(spec);
  let guide,observation,recipe=input,sample=spec.sample;
  if(level){
    lens(spec.camera,w,h);
    let run;
    if(decision!==undefined){
      if(sample!=='landing' && (!Number.isInteger(sample)||sample<0))throw Error('Use sample "landing" or a zero-based tick from takeoff.');
      const {compareDecision}=await import('../game/course-decision.js');
      run=await compareDecision(level,decision,{inherit:true});
      if(run.blocked) return {ok:false,study:'painting',saved:false,blocked:run.blocked,source:run.source};
      observation=run.observation;
      if(sample==='landing'){
        sample=run.withPress.landing?.sample;
        if(sample===undefined)return {ok:false,study:'painting',saved:false,source:run.source,
          blocked:'No landing on the target floor with this press. Rehearse the decision or choose a numeric sample.'};
      }
      recipe={...input,rehearse:{...input.rehearse,decision:{...decision,recording:run.recording}}};
    }
    guide=placement(level.manifest,spec.camera,w,h,run,sample);
    if(run && run.withPress.landing?.sample===sample)guide.landing=run.withPress.landing;
  }else if(spec.camera!==undefined||spec.sample!==undefined||decision!==undefined){
    throw Error('Camera, sample and decision require a built island game book ref.');
  }
  const {rgb,atlas,ground,flat,report}=paint(spec,guide);
  const png=data=>encodePng(Buffer.from(data),w,h);
  const files={'painting.png':png(rgb),'ground.png':png(ground),'recipe.json':JSON.stringify(recipe),'placement.json':JSON.stringify(report)};
  if(report.finish) files['flat.png']=png(flat);
  if(atlas) files['parts.png']=encodePngRgba(Buffer.from(atlas.data),atlas.w,atlas.h);
  const hash=createHash('sha256');
  for(const [name,data] of Object.entries(files)) hash.update(name).update(data);
  const id='painting_'+hash.digest('hex').slice(0,24);
  const dir=outcomeDirFor(id);
  await mkdir(dir,{recursive:true});
  const paths={};
  for(const [name,data] of Object.entries(files)){
    paths[name]=join(dir,name);
    await writeFile(paths[name],data);
  }
  return {ok:true,study:'painting',saved:false,path:paths['painting.png'],url:outcomeUrlFor(id)+'painting.png',
    files:paths,report,recipe,...(observation?{observation}:{})};
}

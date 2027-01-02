// Emit the parts and their coordinates alongside the result. Authored marks are
// replayable JSON. No caller-supplied code or filesystem path is evaluated.
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { outcomeDirFor, outcomeUrlFor } from '../../outcomes-paths.js';
import { encodePng, encodePngRgba } from '../landscape/surface-textures.js';
import { paint } from './paint.js';
import { preparePainting, requirePainting, paintingGuide } from './limits.js';
import { lens, placement } from './placement.js';

export async function paintingEdition(input,level,verifyFile){
  const {painting,decision}=input.rehearse;
  if(painting?.preflight===true){
    const {check}=preparePainting(painting);
    if(!level&&!painting.layers?.length)check.problems.push('Supply painting.layers or project a course from a book and camera.');
    check.ok=!check.problems.length;
    return {ok:check.ok,study:'painting',saved:false,preflight:check,
      scope:'Static paths, fields and work after deduplication. Replay, coverage, camera and brush deposits require rendering.'};
  }
  const {spec,check}=requirePainting(painting);
  const {w=640,h=360}=spec;
  let guide,observation,sample=spec.sample;
  let recipe={...input,rehearse:{...input.rehearse,painting:spec}};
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
      recipe={...input,rehearse:{...recipe.rehearse,decision:{...decision,recording:run.recording}}};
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
  if(!verifyFile)await mkdir(dir,{recursive:true});
  const paths={};
  for(const [name,data] of Object.entries(files)){
    paths[name]=join(dir,name);
    await (verifyFile??writeFile)(paths[name],data);
  }
  return {ok:true,study:'painting',saved:false,path:paths['painting.png'],url:outcomeUrlFor(id)+'painting.png',
    files:paths,preflight:check,...(observation?{observation}:{}),paintingGuide:paintingGuide(w,h),report,recipe};
}

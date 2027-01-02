import {editionOutcomes,comparePaint,visible,readState} from './edition-outcomes.mjs';
import {workTitle} from './relevance.mjs';
import {metacontext} from './books.mjs';
import {seekWork,seekHelp} from './consequence.mjs';
import { isDeepStrictEqual as equal } from 'node:util';
import { checkRevision, planRevision, watchNotice, inspectSelection, continuedReceipt } from './watch.mjs';
import { workGuide } from './work-guidance.mjs';
import { askHelp, size } from './answer.mjs';
import { explainWork } from './answer-context.mjs';
import { currentSpaceId } from '../roles/scope.js';
import { existingEdition, retainWork, reopenWork, findWork, workPage } from './work-store.mjs';

import { only, record as object, requestedChange } from './difference.mjs';

const usage='Use work alone. Start with {start:recipe} or {adopt:editionId}, inspect with {from}, or add one of move, season, play, read.';
const recovery='Use work:{from,read:"changes"} for allowed edits or work:{from,preview:{...one edit}} to check without saving. For complete JSON call design_game with work:{from,read:"full"} or read:"recipe". Follow next until null. '+askHelp;

const brief='Use work:{from,read:"changes"} for edits, preview:{...one edit} to check, read:"guide" for review budgets. For read:"recipe" or "full" follow next until null. On revisions ask:{need:"why",bytes:1600} explains the change.';

function receipt({from,result:r,evidence,watch}){
  const common={ok:true,from,...watchNotice(watch),path:r.path,url:r.url,recipeFile:r.files['recipe.json'],evidence};
  if(r.recipe.journey){
    const {world,season}=r.recipe.journey;
    return {...common,season,state:r.state,identity:r.identity,
      next:'design_game with work:{from,season:"winter"} or work:{from,play:["W20",".5"]}. W advances 20 ticks per metre. Dot waits during combat. Guard spacing '+world.spacing+' m. Compare identical runs from each pre-hit reference. See sword-journey for all controls.',
      recover:brief};
  }
  const counts=visible(r.report);
  const bounds=watch?.spent&&Object.fromEntries(r.report.parts.map(({id,at,mw,mh})=>[id,[...at,mw,mh]]));
  const selected=watch?.keep.filter(k=>Object.hasOwn(counts,k))??[];
  const names=selected.length?[...new Set(['visible.'+evidence.layer,...selected])]:[];
  return {...common,...(names.length?{values:Object.fromEntries(names.map(k=>[k,counts[k]]))}:{}),size:[r.report.w,r.report.h],layers:r.report.parts.map(p=>p.id),
    ...(bounds&&size(bounds)<=1024?{layerBoundsXYWH:bounds}:{}),
    next:r.recipe.rehearse.painting.finish?
      'This finish prevents local moves. Keep the original and start a separate flat edition. See word-painter for all brushes.':
      'design_game with work:{from,move:{layer:"ID",by:[dx,dy]}} in pixels, positive right and down. Keep this reference to branch again. See word-painter for all brushes.',
    recover:brief};
}

// Source-specific operations are executable. The same selectors, limits and
// pure validators govern a reading, a preview and a dispatched change.
async function editionOperations(source){
  const {recipe}=source.result;
  if(recipe.rehearse){
    const {layers,finish}=recipe.rehearse.painting;
    if(finish)return {};
    const {layerOffsetLimit:limit,requirePainting}=await import('../graph/visual-development/limits.js');
    return {move:{
      accepts:{layers:layers.map(l=>({id:l.id,offset:l.offset??[0,0]})),by:'Nonzero integer [dx,dy]',absoluteLimit:limit},
      resolve(move){
        if(!only(move,['layer','by'])||typeof move.layer!=='string'||!Array.isArray(move.by)||
           move.by.length!==2||!move.by.every(Number.isSafeInteger)||!move.by.some(Boolean))
          throw Error('Move one layer by a nonzero integer pair [dx,dy].');
        const index=layers.findIndex(l=>l.id===move.layer);
        if(index<0)throw Error('Unknown layer. Inspect the source with work:{from}.');
        const prior=layers[index].offset??[0,0];
        return {path:['rehearse','painting','layers',index,'offset'],value:prior.map((v,i)=>v+move.by[i]),
          forecast:{layer:move.layer,check:'Compare changed pixels and count changes outside both crops.'}};
      },
      project(q){requirePainting(q.rehearse.painting);return q;}
    }};
  }
  const {journeySchema,settings}=await import('../world/journey/contract.mjs');
  const {compileJourney}=await import('../world/journey/edition.mjs');
  return {
    season:{
      accepts:journeySchema.properties.season,
      resolve(value){
        return {path:['journey','season'],value,forecast:{check:'Compare world identity, opening state and recording.'}};
      },
      project(q){settings(q.journey);return q;}
    },
    play:{
      accepts:journeySchema.properties.play,
      resolve(value){
        if(!Array.isArray(value))throw Error('Use controller runs.');
        return {path:['journey','play'],value,forecast:{check:'Replay every controller step. Compare first loss and final state.'}};
      },
      output:['journey','checkpoint','inputs'],
      project(q){return compileJourney(q.journey).recipe;}
    }
  };
}

async function moveLayer(source,move,execute,plan){
  const result=await execute(plan.request);
  if(!result.ok)throw Error('The painting could not preserve the requested recipe.');
  plan.verify(result.recipe);
  plan.verifyCounts?.(result);
  const part=r=>r.report.parts.find(p=>p.id===move.layer);
  const a=part(source.result),b=part(result);
  return retainWork(result,async image=>({
    parent:source.from,layer:move.layer,by:move.by,before:a.at,after:b.at,visible:b.visible,
    otherRecipeFieldsUnchanged:true,...await comparePaint(source.image,image,a,b)
  }),plan.watch,source.title);
}

async function continueJourney(source,work,execute,plan){
  const {journey}=source.result.recipe;
  const result=await execute(plan.request);
  plan.verify(result.recipe);
  plan.verifyCounts?.(result);
  if(!result.ok||source.result.identity!==result.identity||!equal(source.result.state,result.inherited)||
      !equal(journey.world,result.recipe.journey.world))throw Error('World, rules or inherited state changed.');
  const evidence={parent:source.from,worldAndOpeningUnchanged:true};
  if(Object.hasOwn(work,'season')){
    if(!equal(journey.checkpoint,result.recipe.journey.checkpoint)||!equal(result.state,result.inherited))
      throw Error('Season revision changed the recording.');
    evidence.seasons=[journey.season,work.season];
    evidence.recordingUnchanged=true;
  }else{
    // Observe each validated step using the same controller without modifying
    // the function serialized into the game or changing the recording identity.
    const {journeyGame}=await import('../world/journey/game.mjs');
    const {startSwordGame}=await import('../world/sword-game.js');
    const replay=journeyGame(journey.world,result.identity,startSwordGame);
    replay.restore(journey.checkpoint);
    let hp=result.inherited.hp,losses=0,firstLoss=null;
    for(const run of work.play)for(let i=0;i<Number(run.slice(1));i++){
      replay.step(run[0]);
      const state=replay.read();
      if(state.hp<hp){
        losses++;
        firstLoss??={tick:state.tick,before:hp,after:state.hp,opponent:state.remaining[0]};
      }
      hp=state.hp;
    }
    if(!equal(replay.read(),result.state)||!equal(replay.checkpoint(),result.recipe.journey.checkpoint))
      throw Error('Step trace disagrees with the exported recording.');
    Object.assign(evidence,{firstLoss,losses});
  }
  return retainWork(result,()=>evidence,plan.watch,source.title);
}

function representations({result,evidence},q){
  const full={ok:true,form:'full',result};
  if(q.need==='full')return [full];
  if(q.need==='final'){
    const state=result.recipe.journey?
      {season:result.recipe.journey.season,state:result.state,identity:result.identity}:
      {size:[result.report.w,result.report.h],layers:result.report.parts.map(p=>p.id)};
    return [{ok:true,form:'final',path:result.path,...state},full];
  }
  if(!evidence)return [];
  const change={ok:true,form:'difference',evidence};
  if(q.need==='difference')return [change];
  const writes=evidence.layer?'rehearse.painting.layers[].offset':evidence.seasons?'journey.season':'journey.checkpoint.inputs';
  const check=evidence.layer?'Compare the rendered pixels inside and outside both layer crops.':
    evidence.seasons?'Check the world, opening state and controller recording.':
    'Replay each input from the inherited checkpoint. Check every loss and match the exported state and recording.';
  return [{...change,form:'dependencies',writes,check}];
}

export async function editionWork(input,context,execute){
  if((context.userRole&&context.userRole!=='admin')||context.userSpaceId||currentSpaceId()!==null)
    throw Error('Local editions are restricted to the studio operator.');
  const w=input.work;
  if(!only(input,['work'])||!object(w))throw Error(usage);
  if(Object.hasOwn(w,'adopt')){
    if(!only(w,['adopt']))throw Error(usage);
    const kind=typeof w.adopt==='string'&&w.adopt.startsWith('painting_')?'painting':'journey';
    const result=await existingEdition(w.adopt,kind,async(recipe,verify,opening)=>{
      if(kind==='painting'){
        if(!only(recipe,['rehearse'])||!only(recipe.rehearse,['study','painting'])||
            recipe.rehearse.study!=='painting')throw Error(usage);
        const {paintingEdition}=await import('../graph/visual-development/edition.js');
        return paintingEdition(recipe,undefined,verify);
      }
      const {journeyEdition}=await import('../world/journey/edition.mjs');
      return journeyEdition(recipe,verify,opening);
    });
    return receipt(await retainWork(result));
  }
  if(Object.hasOwn(w,'find'))return findWork(w,'design_game',source=>({...receipt(source),...inspectSelection(source)}),
    async source=>{
      const ops=await editionOperations(source);
      return {ops,outcomes:editionOutcomes(source,ops)};
    });
  if(Object.hasOwn(w,'start')){
    const title=workTitle(w);
    const q=w.start;
    const free=only(q,['rehearse'])&&only(q.rehearse,['study','painting'])&&
      q.rehearse.study==='painting'&&object(q.rehearse.painting)&&!q.rehearse.painting.preflight;
    if(!only(w,['start','title'])||!(free||(only(q,['journey'])&&object(q.journey))))
      throw Error('Start from a free painting recipe or a journey alone.');
    const result=await execute(q);
    if(!result.ok||!result.recipe)throw Error('No complete edition to retain.');
    return receipt(await retainWork(result,undefined,undefined,title));
  }
  if(!Object.hasOwn(w,'from'))throw Error(usage);
  const source=await reopenWork(w.from);
  if(Object.hasOwn(w,'metacontext'))return metacontext(source,w);
  if(Object.hasOwn(w,'ask'))return explainWork(source,w,representations);
  if(only(w,['from']))return {...receipt(source),...inspectSelection(source)};
  if(only(w,['from','read','offset'])&&['recipe','full'].includes(w.read))
    return workPage(source,w.read,w.offset);
  const ops=await editionOperations(source);
  if(Object.hasOwn(w,'seek'))return seekWork(source,w,ops,editionOutcomes(source,ops));
  if(w.read==='guide'&&only(w,['from','read']))return workGuide(source,ops,{next:receipt(source).next,recover:recovery,seek:seekHelp});
  const {reply,preview,change}=requestedChange(w,ops);
  if(reply)return reply;
  if(!ops.move&&change?.move&&source.result.recipe.rehearse)
    throw Error('Local movement requires finish 0. Keep the original and start a separate flat edition.');
  const plan=planRevision(source,ops,change);
  if(plan.checkConsent){
    // Evaluate on a copy before exporting anything, then verify the actual
    // output again before retaining the edit and its consent history.
    const owner=editionOutcomes(source,ops);
    const trial=await owner.evaluate(plan,change);
    const review=checkRevision(plan,source,preview,owner.values,trial.values,undefined,
      {...trial.evidence,values:trial.values});
    if(review)return review;
    plan.verifyCounts=result=>{
      const values=result.recipe.journey?readState(result.state):visible(result.report);
      if(!equal(values,trial.values))throw Error('Saved measurements differ from the approved trial.');
    };
  }
  if(preview)return {ok:true,from:w.from,preview:plan.preview};
  const saved=plan.preview.operation==='move'?
    await moveLayer(source,change.move,execute,plan):await continueJourney(source,change,execute,plan);
  return continuedReceipt(source,saved,receipt(saved),plan.thisEdit);
}

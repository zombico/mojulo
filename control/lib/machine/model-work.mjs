import {workTitle} from './relevance.mjs';
import {metacontext} from './books.mjs';
import {seekWork,seekHelp} from './consequence.mjs';
import { checkRevision, planRevision, watchNotice, inspectSelection, continuedReceipt } from './watch.mjs';
import { workGuide } from './work-guidance.mjs';
import { askHelp, size } from './answer.mjs';
import { explainWork } from './answer-context.mjs';
import { currentSpaceId } from '../roles/scope.js';
import { conceptInfluence, conceptRules, simulateConcept, compareConcepts } from '../world/concept.js';
import { reopenWork, retainWork, findWork, workPage } from './work-store.mjs';
import { record, only, requestedChange } from './difference.mjs';

const owner='run_experiment_sweep';
const pick=(keys,data)=>Object.fromEntries(keys.map(k=>[k,data[k]??null]));
function operations({recipe:{model},observe},inputs=conceptInfluence(model,observe)){
  const names=Object.keys(inputs);
  if(!names.length)return {};
  return {set:{
    accepts:{oneOf:pick(names,model.initial),rule:'Change one listed constant to a different value of the same type.'},
    resolve(value){
      if(!record(value)||Object.keys(value).length!==1)throw Error('Set exactly one constant.');
      const [name]=Object.keys(value);
      if(!Object.hasOwn(inputs,name))throw Error('Protected or unrelated variable. Use read:"changes".');
      const next=value[name];
      if(typeof next!==typeof model.initial[name]||next===model.initial[name]||
         (typeof next==='number'&&!Number.isFinite(next)))throw Error('Use a different finite value of the original type.');
      return {path:['model','initial',name],value:next,
        forecast:{earliestPossible:pick(observe,inputs[name].delay),via:inputs[name].via,
          meaning:'Null means unreachable during this horizon. Conditional effects may never occur. Execution checks every step.'}};
    }
  }};
}

const instructions={next:'Via maps output to prior-step input on one possible shortest path. Use run_experiment_sweep with work:{from,set:{NAME:VALUE}} for one listed constant. Use work:{from,preview:{set:{NAME:VALUE}}} for possible effects. Use work:{from,read:"changes"}, "recipe" or "full" for detail. For recipe or full reads follow next until null. Work {from} reopens the comparison. '+askHelp+' Limit ask.outputs to the names in question. Use why directly for rules plus measurements. For recovery instructions give the call. Fetch full without outputs when the trace or verification is requested.'};

function summary({from,result,evidence,watch}){
  const {observe,measured}=result;
  const inputs=conceptInfluence(result.recipe.model,observe);
  const allowed=operations(result,inputs).set?.accepts.oneOf;
  const exposure=watch?.spent&&Object.fromEntries(Object.entries(inputs).map(([key,{delay}])=>
    [key,watch.keep.filter(k=>Object.hasOwn(delay,k))]));
  return {ok:true,from,...watchNotice(watch),steps:measured.steps,every:measured.every,
    ...(evidence?{evidence}:{final:pick(observe,measured.trace.at(-1).state)}),
    adjustable:allowed??{},
    ...(exposure&&size(exposure)<=1024?{couldAffectProtected:exposure}:{}),
    next:'Use run_experiment_sweep work:{from,set:{NAME:VALUE}} for one listed constant. Preview with preview:{set:{NAME:VALUE}}. Use read:"changes" or "guide" for limits and review budgets. For read:"recipe" or "full" follow next until null. On revisions use why directly for rules and measurements via ask:{need:"why",outputs:[OUTPUT],bytes:1600}. For pages set ask.offset to nextOffset until null.'};
}

async function representations(source,q,verifiedParent){
  const {result:{measured,recipe},evidence}=source;
  const {steps,every,trace}=measured;
  const {need,outputs}=q;
  const full={ok:true,form:'full',result:measured};
  if(need==='full')return [full];
  if(need==='final'){
    const final={ok:true,form:'final',step:steps,values:pick(outputs,trace.at(-1).state)};
    return [final,full];
  }
  if(!evidence)return [];
  const {parent,changed,checkedSteps,effects}=evidence;
  const {result:base}=verifiedParent??await reopenWork(parent,owner);
  const previous=pick(Object.keys(changed),base.recipe.model.initial);
  const facts={ok:true,parent,previous,changed,steps,every,checkedSteps};
  const selected=pick(outputs,effects);
  if(need==='why'){
    const rules=conceptRules(recipe.model,outputs);
    return [{...facts,form:'dependencies',effects:selected,rules}];
  }
  const options=[{...facts,form:'difference',effects:selected}];
  // Complete paired traces can be cheaper on very short dense models.
  // Never try to infer an exact first divergence from skipped transitions.
  if(trace.length===steps+1&&base.measured.trace.length===trace.length&&
      outputs.length===Object.keys(recipe.model.initial).length){
    options.push({ok:true,form:'traces',parent,changed,before:base.measured,after:measured});
  }
  return options;
}

export async function modelWork(input,context={}){
  if((context.userRole&&context.userRole!=='admin')||context.userSpaceId||currentSpaceId()!==null)
    throw Error('Local comparisons are restricted to the studio operator.');
  const w=input.work;
  if(!only(input,['work'])||!record(w))throw Error('Use work alone.');
  if(Object.hasOwn(w,'find'))return findWork(w,owner,source=>({...summary(source),...inspectSelection(source)}),
    source=>({
      ops:operations(source.result),outcomes:modelOutcomes(source.result)
    }));
  if(Object.hasOwn(w,'start')){
    const title=workTitle(w);
    if(!only(w,['start','observe','title'])||!only(w.start,['model'])||!record(w.start.model))
      throw Error('Start with work:{start:{model},observe:[...names]}.');
    const recipe=structuredClone(w.start),observe=structuredClone(w.observe);
    conceptInfluence(recipe.model,observe);
    const measured=simulateConcept(recipe.model);
    return summary(await retainWork({owner,recipe,observe,measured},undefined,undefined,title));
  }
  const source=await reopenWork(w.from,owner);
  if(Object.hasOwn(w,'metacontext'))return metacontext(source,w);
  if(Object.hasOwn(w,'ask'))return explainWork(source,w,representations);
  if(only(w,['from']))return {...summary(source),...inspectSelection(source)};
  if(only(w,['from','read','offset'])&&['recipe','full'].includes(w.read))
    return workPage(source,w.read,w.offset);
  const {recipe,observe,measured}=source.result;
  const ops=operations(source.result);
  if(Object.hasOwn(w,'seek'))return seekWork(source,w,ops,modelOutcomes(source.result));
  if(w.read==='guide'&&only(w,['from','read']))return workGuide(source,ops,{...instructions,seek:seekHelp});
  const {reply,preview,change}=requestedChange(w,ops);
  if(reply)return reply;
  const plan=planRevision(source,ops,change);
  if(preview&&!plan.checkConsent)return {ok:true,from:w.from,preview:plan.preview};
  const name=Object.keys(change.set)[0];
  const {delay,via}=conceptInfluence(recipe.model,observe)[name];
  const {result,effects,checkedSteps}=compareConcepts(recipe.model,plan.request.model,observe,delay,measured);
  plan.verify(plan.request);
  if(plan.checkConsent){
    const first=Object.fromEntries(observe.filter(k=>effects[k].first).map(k=>[k,effects[k].first.step]));
    const review=checkRevision(plan,source,preview,pick(observe,measured.trace.at(-1).state),
      pick(observe,result.trace.at(-1).state),first,{checkedSteps,via,effects});
    if(review)return review;
  }
  const saved=await retainWork({owner,recipe:plan.request,observe,measured:result},
    ()=>({parent:w.from,changed:change.set,checkedSteps,via,effects}),plan.watch,source.title);
  return continuedReceipt(source,saved,summary(saved),plan.thisEdit);
}

// Restrict the trial space to constants with a structural path within
// the horizon. A measured slope proposes another sample, never a proof.
function modelOutcomes({recipe:{model},observe,measured}){
  const links=conceptInfluence(model,observe);
  const values=pick(observe,measured.trace.at(-1).state);
  const inputs=Object.keys(links);
  return {
    values,inputs,controls:{using:inputs,rule:'Optionally restrict seek.using to a subset of these constants.'},
    scope:'Observed final values. Keep protects every simulated step. Only single constant changes are tried. Check real-world input limits separately.',
    *propose(target,goal,keep,using=inputs){
      const paths=using.filter(k=>Object.hasOwn(links[k].delay,target));
      // Rank by exposure of protected outputs, then distance. A path
      // through a conditional rule is a reason to check, never a veto.
      const exposure=name=>keep.filter(k=>Object.hasOwn(links[name].delay,k)).length;
      paths.sort((a,b)=>exposure(a)-exposure(b)||links[a].delay[target]-links[b].delay[target]);
      for(const name of paths){
        const value=model.initial[name];
        if(typeof value==='boolean'){yield {set:{[name]:!value}};continue}
        const delta=Number.isFinite(goal)&&goal<values[target]?-1:1;
        const first=yield {set:{[name]:value+delta}};
        if(Number.isFinite(first)&&first!==values[target]&&Number.isFinite(goal)){
          const estimate=value+delta*(goal-values[target])/(first-values[target]);
          if(Number.isFinite(estimate)&&estimate!==value)yield {set:{[name]:estimate}};
        }
        yield {set:{[name]:value-delta}};
      }
    },
    evaluate(plan,{set}){
      const [name]=Object.keys(set);
      const {delay,via}=links[name];
      let trial;
      try{trial=compareConcepts(model,plan.request.model,observe,delay,measured)}
      catch(error){
        if(!/Non-finite result/.test(error.message))throw error;
        return null;
      }
      const {effects,checkedSteps}=trial;
      const disturbed=new Set(observe.filter(k=>effects[k].first));
      return {values:pick(observe,trial.result.trace.at(-1).state),disturbed,
        evidence:{checkedSteps,via,firstChanges:Object.fromEntries([...disturbed].map(k=>[k,effects[k].first.step]))}};
    }
  };
}

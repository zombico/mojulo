import { currentSpaceId } from '../roles/scope.js';
import { conceptInfluence, simulateConcept, compareConcepts } from '../world/concept.js';
import { reopenWork, retainWork, workPage } from './work-store.mjs';
import { record, only, planDifference, requestedChange } from './difference.mjs';

const owner='run_experiment_sweep';
const pick=(keys,data)=>Object.fromEntries(keys.map(k=>[k,data[k]??null]));
function operations({recipe:{model},observe}){
  const inputs=conceptInfluence(model,observe);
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

function summary({from,result,evidence}){
  const {observe,measured}=result;
  const allowed=operations(result).set?.accepts.oneOf;
  return {ok:true,from,steps:measured.steps,every:measured.every,
    ...(evidence?{evidence}:{final:pick(observe,measured.trace.at(-1).state)}),
    adjustable:allowed??{},
    next:'Via maps output to prior-step input on one possible shortest path. Use run_experiment_sweep with work:{from,set:{NAME:VALUE}} for one listed constant. Use work:{from,preview:{set:{NAME:VALUE}}} for possible effects. Use work:{from,read:"changes"}, "recipe" or "full" for detail. Follow next until null.'};
}

export async function modelWork(input,context={}){
  if((context.userRole&&context.userRole!=='admin')||context.userSpaceId||currentSpaceId()!==null)
    throw Error('Local comparisons are restricted to the studio operator.');
  const w=input.work;
  if(!only(input,['work'])||!record(w))throw Error('Use work alone.');
  if(Object.hasOwn(w,'start')){
    if(!only(w,['start','observe'])||!only(w.start,['model'])||!record(w.start.model))
      throw Error('Start with work:{start:{model},observe:[...names]}.');
    const recipe=structuredClone(w.start),observe=structuredClone(w.observe);
    conceptInfluence(recipe.model,observe);
    const measured=simulateConcept(recipe.model);
    return summary(await retainWork({owner,recipe,observe,measured}));
  }
  const source=await reopenWork(w.from,owner);
  if(only(w,['from']))return summary(source);
  if(only(w,['from','read','offset'])&&['recipe','full'].includes(w.read))
    return workPage(source,w.read,w.offset);
  const {recipe,observe,measured}=source.result;
  const ops=operations(source.result);
  const {reply,preview,change}=requestedChange(w,ops);
  if(reply)return reply;
  const plan=planDifference(recipe,ops,change);
  if(preview)return {ok:true,from:w.from,preview:plan.preview};
  const name=Object.keys(change.set)[0];
  const {delay,via}=conceptInfluence(recipe.model,observe)[name];
  const {result,effects,checkedSteps}=compareConcepts(recipe.model,plan.request.model,observe,delay,measured);
  plan.verify(plan.request);
  return summary(await retainWork({owner,recipe:plan.request,observe,measured:result},
    ()=>({parent:w.from,changed:change.set,checkedSteps,via,effects})));
}

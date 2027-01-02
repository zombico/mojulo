// Reverse questions are reads on one immutable receipt. Only owner operations
// can supply candidates. No arbitrary predicates, paths or dispatch callbacks.
import {savedSelection} from './watch.mjs';
import {spanLimit} from './protection.mjs';
import {only,record,planDifference} from './difference.mjs';

const predicates={eq:(a,b)=>a===b,atLeast:(a,b)=>a>=b,atMost:(a,b)=>a<=b};
const number=Number.isFinite;
const maximum=8;
export const seekHelp='Use work:{from,seek:{}} for outcomes. Try seek:{target,eq,keep:[name],limit:8}. Keep and limit are optional. For numbers use eq, atLeast or atMost. Review any proposal before a separate authorized call.';

// A request for a different value of a protected measurement is a
// contradiction at the current revision. A side effect is weaker evidence:
// it describes one trial, never all possible solutions.
function decision(result,source,detail){
  return {...result,status:'decision needed',...savedSelection(source),
    decision:{...detail,owner:'human'},
    next:'Pause before saving. Ask the person whether to keep the protection and revise the request or authorize an exception. A trial is not permission.'};
}

export async function seekWork(source,w,ops,owner){
  if(!only(w,['from','seek'])||!record(w.seek))throw Error(seekHelp);
  const q=w.seek;
  const {values,scope,propose,evaluate,controls,inputs}=owner;
  const common={from:source.from,saved:false,scope};
  if(!Object.keys(q).length)return {...common,...savedSelection(source),values,controls,limit:maximum,use:seekHelp};
  // Reuse only facts this owner can measure during a trial. Check the full
  // saved watch separately, including any rectangle, on the real revision.
  const prior=source.watch;
  const inherited=prior?.keep.filter(k=>Object.hasOwn(values,k))??[];
  const {target,keep=inherited,limit=maximum}=q;
  const protectedTarget=inherited.includes(target);
  const tests=Object.keys(predicates).filter(k=>Object.hasOwn(q,k));
  const [test]=tests;
  const using=q.using;
  if(Object.hasOwn(q,'using')&&(!inputs||!Array.isArray(using)||!using.length||using.length>inputs.length||
      new Set(using).size!==using.length||using.some(k=>!inputs.includes(k))))
    throw Error('Use a nonempty list of distinct adjustable model constants.');
  if(!only(q,['target','keep','limit','using',...tests])||tests.length!==1||
      typeof target!=='string'||!Object.hasOwn(values,target)||
      !Number.isInteger(limit)||limit<1||limit>maximum||
      !Array.isArray(keep)||keep.length>8||new Set(keep).size!==keep.length||
      keep.some(k=>typeof k!=='string'||(k===target&&!protectedTarget)||!Object.hasOwn(values,k))||
      (number(values[target])?!number(q[test]):test!=='eq'||typeof q[test]!==typeof values[target]))
    throw Error(seekHelp);
  const before=values[target],goal=q[test];
  const meets=value=>predicates[test](value,goal);
  const result={...common,target,before,keep,tried:0,rejected:0,conflicts:0};
  if(meets(before))return {...result,...savedSelection(source),status:'already met'};
  const active=prior&&prior.edits<=spanLimit;
  if(protectedTarget&&!active)
    throw Error('Watch exceeds eight edits. Review the original requirement before changing this target.');
  if(protectedTarget)
    return decision(result,source,{reason:'protected target',name:target,current:before,requested:{[test]:goal}});
  // An explicit trial filter can add constraints. Dropping a name from
  // that filter is not consent to change a saved requirement.
  const required=active?[...new Set([...keep,...inherited])]:keep;
  if(required.length!==keep.length)result.checked=required;
  const trials=propose(target,goal,required,using);
  const seen=new Set();
  let feedback,witness;
  while(result.tried<limit){
    const {done,value:change}=trials.next(feedback);
    if(done)break;
    feedback=undefined;
    const key=JSON.stringify(change);
    if(seen.has(key))continue;
    seen.add(key);
    result.tried++;
    let plan;
    try{plan=planDifference(source.result.recipe,ops,change)}
    catch{result.rejected++;continue}
    const observed=await evaluate(plan,change);
    if(!observed){result.rejected++;continue}
    const after=observed.values[target];
    if(typeof after!==typeof before||(number(before)&&!number(after)))throw Error('Missing outcome measurement.');
    feedback=after;
    if(!meets(after))continue;
    if(required.some(k=>!Object.hasOwn(observed.values,k)||typeof observed.values[k]!==typeof values[k]||
        (number(values[k])&&!number(observed.values[k]))))
      throw Error('Missing protected measurement.');
    const conflicts=required.filter(k=>observed.values[k]!==values[k]||observed.disturbed?.has(k));
    if(conflicts.length){
      result.conflicts++;
      result.lastConflict=conflicts;
      if(active&&!witness&&conflicts.some(k=>inherited.includes(k))){
        const effects=Object.fromEntries(conflicts.map(k=>[k,{
          before:values[k],after:observed.values[k],
          ...(observed.disturbed?.has(k)?{firstStep:observed.evidence.firstChanges[k]}:{})
        }]));
        witness={reason:'observed side effect',trial:{input:plan.preview.input,value:plan.preview.after,
          targetAfter:after,effects},scope:'One trial reached the goal. Other edits may work.'};
      }
      continue;
    }
    // Only an accepted proposal starts a watch. Never rebase an existing
    // one during a search, even if a different trial selection is supplied.
    const attach=!prior&&keep.length>0;
    const follow=prior?.book?' The current commitments carry forward automatically.':
      prior?.edits>=spanLimit?' Watch exceeds eight edits on the next revision. Check shorter spans.':
      (attach||prior)?' On the new revision ask:{need:"check"} verifies the saved watch.':'';
    return {...result,status:'found',after,evidence:observed.evidence,
      proposal:{work:{from:source.from,...change,...(attach?{watch:{keep:[...keep]}}:{})}},
      ...(prior?.book?savedSelection(source):prior?{savedWatch:prior}:{}),
      // Review only the revision that the owner will actually create. Restrict
      // model evidence to the target and protected outputs for this request.
      review:{work:{from:'NEW_REFERENCE',ask:{need:'review',...(inputs?{outputs:[target,...keep]}:{})}}},
      next:'Review before applying. Use the actual new reference for review and seek:{} to confirm the target.'+follow};
  }
  if(witness)return decision(result,source,witness);
  return {...result,status:'no match found',next:'Only the tried changes were checked. Inspect read:"guide" or preview a different edit.'};
}

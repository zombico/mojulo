// Reverse questions are reads on one immutable receipt. Only owner operations
// can supply candidates. No arbitrary predicates, paths or dispatch callbacks.
import {only,record,planDifference} from './difference.mjs';

const predicates={eq:(a,b)=>a===b,atLeast:(a,b)=>a>=b,atMost:(a,b)=>a<=b};
const number=Number.isFinite;
const maximum=8;
export const seekHelp='Use work:{from,seek:{}} for outcomes. Try seek:{target,eq,keep:[name],limit:8}. Keep and limit are optional. For numbers use eq, atLeast or atMost. Review any proposal before a separate authorized call.';

export async function seekWork(source,w,ops,owner){
  if(!only(w,['from','seek'])||!record(w.seek))throw Error(seekHelp);
  const q=w.seek;
  const {values,scope,propose,evaluate,controls,inputs}=owner;
  const common={from:source.from,saved:false,scope};
  if(!Object.keys(q).length)return {...common,values,controls,limit:maximum,use:seekHelp};
  const {target,keep=[],limit=maximum}=q;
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
      keep.some(k=>typeof k!=='string'||k===target||!Object.hasOwn(values,k))||
      (number(values[target])?!number(q[test]):test!=='eq'||typeof q[test]!==typeof values[target]))
    throw Error(seekHelp);
  const before=values[target],goal=q[test];
  const meets=value=>predicates[test](value,goal);
  const result={...common,target,before,keep,tried:0,rejected:0,conflicts:0};
  if(meets(before))return {...result,status:'already met'};
  const trials=propose(target,goal,keep,using);
  const seen=new Set();
  let feedback;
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
    const conflicts=keep.filter(k=>observed.values[k]!==values[k]||observed.disturbed?.has(k));
    if(conflicts.length){
      result.conflicts++;
      result.lastConflict=conflicts;
      continue;
    }
    return {...result,status:'found',after,evidence:observed.evidence,
      proposal:{work:{from:source.from,...change}},
      // Review only the revision that the owner will actually create. Restrict
      // model evidence to the target and protected outputs for this request.
      review:{work:{from:'NEW_REFERENCE',ask:{need:'review',...(inputs?{outputs:[target,...keep]}:{})}}},
      next:'Review before applying through the same tool. Check the new receipt separately. Substitute its from in review. Recheck the target via seek:{} on that revision.'};
  }
  return {...result,status:'no match found',next:'Only the tried changes were checked. Inspect read:"guide" or preview a different edit.'};
}

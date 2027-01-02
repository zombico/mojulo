// A watch records a question alongside one branch of local work. It never
// grants permission to edit, changes the recipe or caches a verdict.
import { isDeepStrictEqual as equal } from 'node:util';
import { only, planDifference, record } from './difference.mjs';
import { question, size } from './answer.mjs';
import { kindOf, validateProtection, spanLimit } from './protection.mjs';

export function watchNotice(watch){
  if(!watch)return {};
  return watch.edits>spanLimit?{watchExpired:true}:{watchEdits:watch.edits};
}

// Show the recorded selection separately from measured values. Expired
// selections require an explicit read of the guide and a shorter span.
export function savedSelection({watch}){
  if(!watch||watch.edits>spanLimit)return {};
  return {savedWatch:watch,...(watch.spent?.length?{
    consent:'Spent exceptions are history only. Keep every protected outcome at its current value. Ask before another change, even an undo. Use seek for a read-only trial.'
  }:{})};
}

// Only continuing a live watch pays for a history walk. The save has
// succeeded already. A missing ancestor must never turn it into a failed
// edit (inviting a retry), or turn an unchecked result into a pass.
export async function continuedReceipt(parent,saved,receipt){
  const {watch}=saved;
  if(!watch||watch.edits<2||watch.edits>spanLimit)return receipt;
  if(watch.spent)receipt={...receipt,...savedSelection(saved)};
  const retry='Use work:{from,ask:{need:"check"}} on this saved reference.';
  try{
    const {impact}=await import('./impact.mjs');
    const q=question(resolveWatch(saved,{from:saved.from,ask:{need:'check'}}),saved.result.observe);
    const proof=await impact(saved,q,parent);
    if(proof.edits!==watch.edits)throw Error('Unexpected watch length.');
    return {...receipt,watchCheck:size(proof)<=4096?proof:
      {verdict:'unresolved',reason:'Check requires paging. '+retry}};
  }catch{
    return {...receipt,watchCheck:{verdict:'unresolved',reason:'Could not verify the complete history. '+retry}};
  }
}

function startWatch({from,result,watch},selection){
  if(!only(selection,['keep','box','restart'])||
      (Object.hasOwn(selection,'restart')&&selection.restart!==true))throw Error('Use watch:{keep:[NAME]} or a painting box. Use watch:false to stop.');
  const {restart,...facts}=selection;
  const {keep,box}=question({from,ask:{need:'check',...facts}},result.observe);
  const kind=kindOf({result});
  validateProtection(kind,result,keep,box);
  // Restating the same promise, even in another order, must not erase an
  // earlier change. Expired watches can explicitly start again as in 05.
  if(watch&&watch.edits<=spanLimit&&!restart&&equal(box,watch.box)&&
      keep.length===watch.keep.length&&keep.every(k=>watch.keep.includes(k)))
    return {...watch,edits:watch.edits+1};
  return {base:from,keep:[...keep],...(box?{box:[...box]}:{}),edits:1};
}

// An operator records a person's exception on the edit itself. There is
// no outstanding grant. A spent record describes a transition and is never
// used to authorize a future change, even an undo on the same field.
function consent(prior,watch,change){
  const requested=Object.hasOwn(change,'once');
  if(!requested&&!prior?.spent)return;
  const once=change.once;
  // At the history limit, renew only on a clean edit with the same
  // protections. Old receipts keep their records in the previous span.
  const renew=!requested&&prior?.edits===spanLimit&&change.watch?.restart===true&&
    equal(prior.box,watch.box)&&prior.keep.length===watch.keep.length&&
    prior.keep.every(k=>watch.keep.includes(k));
  if(!renew&&(!prior||prior.edits>=spanLimit||watch?.base!==prior.base||watch.edits!==prior.edits+1))
    throw Error('Keep the same protections. After eight edits renew them with restart:true on an unchanged protected state.');
  if(requested&&(!only(once,['name','before','after'])||!prior.keep.includes(once.name)||
      !Object.hasOwn(once,'before')||!Object.hasOwn(once,'after')||once.before===once.after))
    throw Error('Use once:{name,before,after} only for one explicitly approved change to an existing protection.');
  return (before,after,first={})=>{
    for(const name of prior.keep){
      if(!Object.hasOwn(before,name)||!Object.hasOwn(after,name)||
          !['string','boolean','number'].includes(typeof before[name])||typeof before[name]!==typeof after[name])
        throw Error('A one-time exception requires measurable outcomes for every protection.');
      if(requested&&name===once.name){
        if(before[name]!==once.before||after[name]!==once.after)
          throw Error('The measured change does not match the approved values.');
      }else if(before[name]!==after[name]||Object.hasOwn(first,name)){
        throw Error('Protected outcome would change: '+name+'. Ask the person before saving. Past exceptions are spent.');
      }
    }
    if(renew)return {...watch,spent:[]};
    if(!requested)return watch;
    const {name}=once;
    const entry={edit:watch.edits,name,before:before[name],after:after[name],
      ...(Object.hasOwn(first,name)?{firstStep:first[name]}:{})};
    return {...watch,spent:[...(prior.spent??[]),entry]};
  };
}

// A preview validates the same edit and selection without saving them.
export function planRevision(source,ops,change){
  if(!record(change))throw Error('Choose exactly one change.');
  const {watch:selection,once,...operation}=change;
  const plan=planDifference(source.result.recipe,ops,operation);
  const prior=source.watch;
  const watch=Object.hasOwn(change,'watch')?
    (selection===false?undefined:startWatch(source,selection)):
    prior&&{...prior,edits:prior.edits+1};
  if(watch||prior)plan.preview.watch=watch??false;
  return {...plan,watch,checkConsent:consent(prior,watch,change)};
}

// An explicit check remains independent. Only the empty selection invokes
// the saved question. Never mix its fields with a caller-supplied baseline.
export function resolveWatch(source,work){
  if(!source.watch||work.ask?.need!=='check'||!only(work.ask,['need','bytes','offset']))return work;
  const {base,keep,box,edits}=source.watch;
  if(edits>spanLimit)
    throw Error('Watch exceeds eight edits. Check shorter spans with explicit base and facts. Start a new watch on a later edit.');
  return {...work,ask:{...work.ask,base,keep,...(box?{box}:{})}};
}

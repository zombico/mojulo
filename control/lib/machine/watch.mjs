// A watch records a question alongside one branch of local work. It never
// grants permission to edit, changes the recipe or caches a verdict.
import { isDeepStrictEqual as equal } from 'node:util';
import { only, planDifference, record } from './difference.mjs';
import { question } from './answer.mjs';
import { kindOf, validateProtection, spanLimit } from './protection.mjs';

export function watchNotice(watch){
  if(!watch)return {};
  return watch.edits>spanLimit?{watchExpired:true}:{watchEdits:watch.edits};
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

// A preview validates the same edit and selection without saving them.
export function planRevision(source,ops,change){
  if(!record(change))throw Error('Choose exactly one change.');
  const {watch:selection,...operation}=change;
  const plan=planDifference(source.result.recipe,ops,operation);
  const prior=source.watch;
  const watch=Object.hasOwn(change,'watch')?
    (selection===false?undefined:startWatch(source,selection)):
    prior&&{...prior,edits:prior.edits+1};
  if(watch||prior)plan.preview.watch=watch??false;
  return {...plan,watch};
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

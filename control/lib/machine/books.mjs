// A period belongs to one branch of local work. No global "latest" index.
// Keep the enforcement facts hot, but never read a reason to decide permission.
import {isDeepStrictEqual as equal} from 'node:util';
import {only} from './difference.mjs';
import {impact} from './impact.mjs';
import {spanLimit} from './protection.mjs';
import {visible,readState} from './edition-outcomes.mjs';
import {reopenWork,readRecord,storeRecord} from './work-store.mjs';

export function bookNotice(watch){
  if(!watch?.book)return {};
  return {closedPeriods:watch.book.closed,
    metacontextHelp:'Keep every watched fact. Preview conflicts and ask before changing them. Past exceptions are spent. For the latest recorded reason only, use work:{from,metacontext:{name:FACT}}. For the last close use metacontext:{close:true}. Both are reads.'};
}

export async function metacontext(source,w){
  const {from,watch}=source,book=watch?.book,q=w.metacontext;
  if(!book||!only(w,['from','metacontext']))throw Error('Use metacontext alone on work with books.');
  const common={from,saved:false,closedPeriods:book.closed};
  if(only(q,['close'])&&q.close===true){
    if(!book.last)throw Error('No closed period yet.');
    const close=await readRecord('close',book.last);
    if(close.period!==book.closed||!equal(close.keep,watch.keep))throw Error('Inconsistent close.');
    return {...common,close};
  }
  if(!only(q,['name'])||!watch.keep.includes(q.name))throw Error('Select one recorded fact by name.');
  const ref=Object.hasOwn(book.notes,q.name)&&book.notes[q.name];
  if(!ref)return {...common,name:q.name,recorded:false};
  const note=await readRecord('reason',ref);
  if(note.name!==q.name)throw Error('Inconsistent decision.');
  return {...common,recorded:true,note,permission:'Historical only. Ask before another change, including an undo.'};
}

function values(result,keep){
  const data=result.observe?result.measured.trace.at(-1).state:
    result.recipe.journey?readState(result.state):visible(result.report);
  return Object.fromEntries(keep.map(k=>[k,data[k]]));
}

function requireProof(ok){
  if(!ok)throw Error('Cannot close period. Check the eight saved transitions and their exceptions.');
}

// Check each adjacent transition, including changes later undone. A single
// aggregate verdict only contains the FIRST divergence for each fact.
async function reconcile(current){
  const {watch:{base,keep,spent,book},result}=current;
  const closing=values(result,keep);
  for(let i=spanLimit;i>0;i--){
    const {watch,evidence}=current;
    requireProof(watch.edits===i&&watch.base===base&&equal(watch.keep,keep)&&
      watch.book.closed===book.closed&&watch.book.last===book.last&&
      equal(watch.spent,spent.filter(e=>e.edit<=i)));
    const parent=await reopenWork(evidence.parent,result.owner);
    const proof=await impact(current,{keep,outputs:keep},parent);
    const entries=spent.filter(e=>e.edit===i);
    requireProof(proof.edits===1&&!proof.review.length&&entries.length<=1&&
      equal(Object.keys(proof.changed),entries.map(e=>e.name)));
    for(const e of entries){
      requireProof(e.before===values(parent.result,keep)[e.name]&&
        e.after===values(current.result,keep)[e.name]&&e.firstStep===proof.changed[e.name].step);
    }
    current=parent;
  }
  requireProof(current.from===base&&(book.closed===0?!current.watch:
    current.watch?.edits===spanLimit&&current.watch.book?.last===book.last&&
    current.watch.book.closed===book.closed&&equal(current.watch.keep,keep)));
  return {period:book.closed+1,previous:book.last,base,keep,opening:values(current.result,keep),
    closing,spent,edits:spanLimit};
}

// Side records are immutable and reachable only through the issued work
// receipt. A failed write can leave an unreferenced record, never a new head.
export async function filePeriod(current){
  const {watch,evidence}=current;
  const {book,spent,edits}=watch;
  const close=edits===spanLimit?await reconcile(current):null;
  const entry=spent.find(e=>e.edit===edits);
  if(entry){
    const note={period:book.closed+1,parent:evidence.parent,...entry,reason:book.reason};
    book.notes={...book.notes,[entry.name]:await storeRecord('reason',note)};
    delete book.reason;
  }
  if(close){
    book.last=await storeRecord('close',close);
    book.closed++;
  }
}

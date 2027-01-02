// An explicit acknowledgement of ONE retained answer, scoped to the local
// operator. No implicit session state, user profile, or second copy on disk.
import { createHash } from 'node:crypto';
import { isDeepStrictEqual as equal } from 'node:util';
import { resolveWatch } from './watch.mjs';
import { reopenWork } from './work-store.mjs';
import { priceContinuity } from './continuity.mjs';
import { record } from './difference.mjs';
import { answer, cheapest, question, size } from './answer.mjs';

const needs=['final','difference','why'];
const retry='Cannot reuse that answer. Repeat this ask without since for independent evidence.';
const owner=source=>source.result.owner??'design_game';

// Portable within the original studio. The checksum detects stale answers
// and transcription errors. It grants no authority to access the source.
function ticket(source,q,value,anchor=false){
  const indices=(q.outputs??[]).map(k=>source.result.observe.indexOf(k));
  const header=Buffer.concat([Buffer.from(source.from.slice(5),'hex'),
    Buffer.from([needs.indexOf(q.need),...indices])]);
  const check=createHash('sha256').update(anchor?'anchor/':'').update(owner(source)).update(header)
    .update(JSON.stringify(value)).digest().subarray(0,16);
  return (anchor?'a1_':'r1_')+Buffer.concat([header,check]).toString('base64url');
}

async function previous(source,token,representations,anchor=false){
  if(!/^[ra]1_[A-Za-z0-9_-]{66,108}$/.test(token))throw Error(retry);
  const raw=Buffer.from(token.slice(3),'base64url');
  const from='work_'+raw.subarray(0,32).toString('hex');
  const old=from===source.from?source:await reopenWork(from,owner(source));
  const parent=source.evidence?.parent;
  if(old!==source&&(!parent||(from!==parent&&old.evidence?.parent!==parent)))throw Error(retry);
  const ask={need:needs[raw[32]]};
  const indices=[...raw.subarray(33,-16)];
  if(indices.length)ask.outputs=indices.map(i=>old.result.observe?.[i]);
  const q=question({from,ask},old.result.observe);
  const {value}=cheapest(await representations(old,q));
  if(ticket(old,q,value,anchor)!==token)throw Error(retry);
  return value;
}

// JSON Pointer paths within the answer only. Null is a real observation.
// Arrays (expressions, points, recordings) are replaced as whole values.
const escape=k=>k.replaceAll('~','~0').replaceAll('/','~1');
export function changedAnswer(before,after){
  const replace={},remove=[];
  function visit(a,b,path){
    if(equal(a,b))return;
    if(!record(a)||!record(b)){
      replace[path]=b;
      return;
    }
    for(const k of Object.keys(a))if(!Object.hasOwn(b,k))remove.push(path+'/'+escape(k));
    for(const [k,value] of Object.entries(b)){
      const p=path+'/'+escape(k);
      if(Object.hasOwn(a,k))visit(a[k],value,p);
      else replace[p]=value;
    }
  }
  visit(before,after,'');
  return {ok:true,form:'update',replace,remove};
}

export async function explainWork(source,w,representations){
  const q=question(resolveWatch(source,w),source.result.observe);
  if(q.need==='review'){
    const {review}=await import('./review.mjs');
    return review(source,w,q,representations);
  }
  if(q.need==='impact'||q.need==='check'){
    const {impact}=await import('./impact.mjs');
    return answer(q,[await impact(source,q)]);
  }
  const options=await representations(source,q);
  if(q.rounds!==undefined){
    const {value}=cheapest(options);
    const anchor=ticket(source,q,value,true);
    const plan=priceContinuity(w,q,value,anchor);
    if(q.quote)return answer(q,[{ok:true,form:'quote',...plan}]);
    return answer(q,plan.policy==='anchor'?[{...value,anchor}]:options);
  }
  if(q.against!==undefined){
    let basis;
    try{basis=await previous(source,q.against,representations,true);}
    catch{throw Error('Cannot reuse that anchor. Repeat this ask without against.')}
    // Every update applies directly to the first answer. No intermediate
    // answer or extra ticket is needed. An independent answer can still win.
    const {value}=cheapest(options);
    const update={...changedAnswer(basis,value),basis:'anchor'};
    // The original page protocol always reassembles a standalone answer.
    return answer(q,size(update)<=q.bytes?[value,update]:[value]);
  }
  if(!q.carry&&q.since===undefined)return answer(q,options);
  const {value}=cheapest(options);
  const next=ticket(source,q,value);
  let response={...value,ticket:next};
  if(q.since!==undefined){
    let base;
    try{base=await previous(source,q.since,representations);}
    catch{throw Error(retry)}
    const update={...changedAnswer(base,value),ticket:next};
    if(size(update)<size(response))response=update;
  }
  // A page by itself never establishes that the caller holds a full answer.
  // Prefer a standalone answer over forcing pagination for ticket overhead.
  if(size(response)>q.bytes)return answer(q,options);
  if(q.offset)throw Error('Complete reply has no continuation.');
  return response;
}

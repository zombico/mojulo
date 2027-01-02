// An explicit acknowledgement of ONE retained answer, scoped to the local
// operator. No implicit session state, user profile, or second copy on disk.
import { createHash } from 'node:crypto';
import { isDeepStrictEqual as equal } from 'node:util';
import { reopenWork } from './work-store.mjs';
import { record } from './difference.mjs';
import { answer, cheapest, question, size } from './answer.mjs';

const needs=['final','difference','why'];
const retry='Cannot reuse that answer. Repeat this ask without since for independent evidence.';
const owner=source=>source.result.owner??'design_game';

// Portable within the original studio. The checksum detects stale answers
// and transcription errors. It grants no authority to access the source.
function ticket(source,q,value){
  const indices=(q.outputs??[]).map(k=>source.result.observe.indexOf(k));
  const header=Buffer.concat([Buffer.from(source.from.slice(5),'hex'),
    Buffer.from([needs.indexOf(q.need),...indices])]);
  const check=createHash('sha256').update(owner(source)).update(header)
    .update(JSON.stringify(value)).digest().subarray(0,16);
  return 'r1_'+Buffer.concat([header,check]).toString('base64url');
}

async function previous(source,token,representations){
  if(!/^r1_[A-Za-z0-9_-]{66,108}$/.test(token))throw Error(retry);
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
  if(ticket(old,q,value)!==token)throw Error(retry);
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
  const q=question(w,source.result.observe);
  const options=await representations(source,q);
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

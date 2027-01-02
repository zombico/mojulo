// A forecast for repeated questions against one common parent. No future
// references are searched. Only the actual answers can establish a change.
import { size } from './answer.mjs';

const compact=value=>Buffer.byteLength(JSON.stringify(value));
const pointer=name=>name.replaceAll('~','~0').replaceAll('/','~1');

// Approximate one alternative of the same kind. For each reachable output
// reserve the entire first event (which can appear or disappear) and the
// new final value. Charge every selected rule once in the standalone price.
function forecast(value){
  const replace={};
  let depth=0;
  if(value.effects&&value.changed){
    for(const [name,v] of Object.entries(value.changed)){
      replace['/changed/'+pointer(name)]=v;
      if(Object.hasOwn(value.rules?.initial??{},name))replace['/rules/initial/'+pointer(name)]=v;
    }
    for(const [name,e] of Object.entries(value.effects)){
      if(e.earliest===null)continue;
      depth=Math.max(depth,e.earliest);
      const path='/effects/'+pointer(name);
      replace[path+'/first']=e.first??{step:e.earliest,before:e.before,after:e.after};
      replace[path+'/after']=e.after;
    }
  }else if(value.evidence){
    for(const [name,v] of Object.entries(value.evidence)){
      if(name==='parent'||name==='worldAndOpeningUnchanged'||name==='otherRecipeFieldsUnchanged')continue;
      replace['/evidence/'+pointer(name)]=v;
    }
  }else return null;
  return {depth,update:{ok:true,form:'update',basis:'anchor',replace,remove:[]}};
}

export function priceContinuity(w,q,value,token){
  const guess=forecast(value);
  const standalone=compact(value);
  const opening=size({...value,anchor:token});
  // Price JSON without indentation. Opaque IDs cost more tokens per byte
  // than repeated field names. Add one extra unit per ID byte in each direction.
  const {rounds,quote,remaining,offset,...ask}=w.ask;
  const request=compact({...ask,rounds})-compact(ask);
  const setup=request+compact({...value,anchor:token})-standalone+token.length;
  const ack=compact({...ask,against:token})-compact(ask)+token.length;
  const later=guess?compact(guess.update)+ack:null;
  const saving=guess?standalone-later:0;
  const breakEven=saving>0?2+Math.floor(setup/saving):null;
  // The caller's remaining allowance starts at the current reply. Estimate
  // the next work request plus its answer, excluding host/transport framing.
  const nextRequest=compact({work:{from:w.from,ask:{...ask,against:token}}});
  const future=guess?nextRequest+size(guess.update):null;
  const room=remaining===undefined||!guess?rounds-1:
    Math.max(0,Math.floor((remaining-opening)/future));
  const affordable=1+Math.min(rounds-1,room);
  let reason='saves';
  if(rounds===1)reason='last round';
  else if(!guess)reason='no stable comparison';
  else if(opening>q.bytes)reason='reply limit';
  else if(!breakEven||rounds<breakEven)reason='cost';
  else if(affordable<breakEven)reason='remaining budget';
  return {policy:reason==='saves'?'anchor':'independent',reason,rounds,affordable,breakEven,
    depth:guess?.depth??null,units:{standalone,setup,later},
    bytes:{opening,future},estimate:'Same question, parent and edit field. Depth is the longest earliest delay. Units are weighted compact bytes.'};
}

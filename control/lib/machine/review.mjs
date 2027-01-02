// Review answers "what changed?" Explicit impact, why and difference reads
// keep their own contracts. Each candidate must cover the requested span.
import { answer, prepareAnswer, size } from './answer.mjs';
import { impact, minimumImpact } from './impact.mjs';
import { reopenWork } from './work-store.mjs';

const compact=value=>Buffer.byteLength(JSON.stringify(value));

// Charge the real page envelope, escaping and each continuation request.
// Price from offset zero even on a later page so the choice stays stable.
function delivery(work,bytes,value){
  const {quote,offset:ignored,...ask}=work.ask;
  const read=prepareAnswer(bytes,[value]);
  let calls=0,total=0,offset=0;
  do{
    const page=read(offset);
    total+=compact({work:{from:work.from,ask:offset?{...ask,offset}:ask}})+size(page);
    calls++;
    offset=page.nextOffset;
  }while(offset);
  return {calls,bytes:total};
}

function preference(a,b){
  return a.calls-b.calls||a.bytes-b.bytes;
}

export async function review(source,work,q,representations){
  const {evidence:e,result}=source;
  if(!e?.parent)throw Error('Use a revision to review changes.');
  // A play receipt tracks losses but cannot tell us which checkpoint fields
  // changed. A crop count alone cannot settle a particular region.
  const required=q.base&&q.base!==e.parent?'history':q.box?'region':
    result.recipe.journey&&!e.seasons?'play':null;
  const price=value=>delivery(work,q.bytes,value);
  function finish(value,reason,prices){
    if(!q.quote)return answer(q,[value]);
    return answer(q,[{ok:true,form:'quote',selected:value.form,reason,...prices,
      units:'Calls and UTF-8 bytes for review without quote. Compact work requests and indented replies.'}]);
  }
  if(required){
    const full=await impact(source,q);
    return finish(full,required,q.quote?{impact:price(full)}:undefined);
  }

  // Validate the parent once regardless of which reply wins. A paired trace
  // would force the caller to derive the first difference, so exclude it.
  const parent=await reopenWork(e.parent,result.owner??'design_game');
  const options=await representations(source,{...q,need:'difference'},parent);
  const direct=options.find(v=>v.form==='difference');
  if(!direct)throw Error('No measured difference available.');
  const floor=size(minimumImpact(source));
  const bytes=size(direct);
  if(bytes<=q.bytes&&bytes<=floor){
    return finish(direct,'lower bound',q.quote?
      {difference:price(direct),minimumImpactReplyBytes:floor}:undefined);
  }
  const full=await impact(source,q,parent);
  // A single complete response always wins against a paged response.
  const fits=bytes<=q.bytes,fullFits=size(full)<=q.bytes;
  if(!q.quote&&(fits||fullFits))return answer(q,[direct,full]);
  const prices={difference:price(direct),impact:price(full)};
  return finish(preference(prices.difference,prices.impact)<=0?direct:full,
    prices.difference.calls===prices.impact.calls?'bytes':'calls',prices);
}

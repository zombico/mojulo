// Owners supply only answers that prove the requested facts. Price the whole
// two-space JSON text sent by the studio, without assuming a host tokenizer.
import { only } from './difference.mjs';

export const size=value=>Buffer.byteLength(JSON.stringify(value,null,2));
export const askHelp='Read work:{from,ask:{need:"difference",bytes:1600}} for saved evidence. Need can be final, difference, why, review, impact, check or full. Use 512–11000 reply bytes. For ask pages set ask.offset to nextOffset until null. Join json strings, then parse once.'+
  ' For sibling reviews set ask.rounds including now (optional remaining bytes). If given an anchor, keep that first answer and use ask.against:ANCHOR each time. Otherwise read independently. For rolling updates use carry:true then since:TICKET with the latest complete answer. Apply replace/remove pointers to the specified basis. Omit against/since to recover. Read full, review, check and impact independently.';

export function question(work,observed){
  if(!only(work,['from','ask'])||!only(work.ask,['need','bytes','outputs','offset','carry','since','rounds','remaining','against','quote','base','box','keep']))
    throw Error('Ask is a read on one reference. '+askHelp);
  const {need,bytes=4096,outputs=observed,offset=0}=work.ask;
  if(!['final','difference','why','review','impact','check','full'].includes(need)||
      !Number.isSafeInteger(bytes)||bytes<512||bytes>11000||
      !Number.isSafeInteger(offset)||offset<0)throw Error(askHelp);
  if(Object.hasOwn(work.ask,'outputs')&&(!observed||need==='full'||!Array.isArray(outputs)||
      !outputs.length||outputs.length>observed.length||new Set(outputs).size!==outputs.length||
      outputs.some(k=>!observed.includes(k))))throw Error('Select distinct watched model outputs. Omit outputs for full or for editions.');
  if(need==='impact'||need==='review'||need==='check'){
    const {base,box}=work.ask;
    const keys=['need','base','box','bytes','offset',need==='check'?'keep':'outputs'];
    if(need==='review'&&work.ask.quote===true)keys.push('quote');
    if(!only(work.ask,keys)||
        (Object.hasOwn(work.ask,'base')&&(typeof base!=='string'||!/^work_[a-f0-9]{64}$/.test(base))))
      throw Error('Ask for impact, review or check independently. Optional base is an earlier work reference.');
    if(Object.hasOwn(work.ask,'box')&&(!Array.isArray(box)||box.length!==4||
        !box.every((n,i)=>Number.isSafeInteger(n)&&n>=(i<2?0:1))))
      throw Error('Use a pixel box [x,y,width,height] with positive size.');
    if(need==='check'){
      const keep=Object.hasOwn(work.ask,'keep')?work.ask.keep:box?['box']:[];
      if(!Array.isArray(keep)||!keep.length||keep.length>8||new Set(keep).size!==keep.length||
          !keep.every(k=>typeof k==='string'&&k.length&&(!observed||observed.includes(k))))
        throw Error('Check one to eight distinct facts. For a model use watched outputs.');
      return {need,base,box,keep,outputs:observed?keep:undefined,bytes,offset};
    }
    return {need,base,box,outputs,bytes,offset,quote:work.ask.quote};
  }
  if(Object.hasOwn(work.ask,'keep'))throw Error('Use keep only with check.');
  if(Object.hasOwn(work.ask,'base')||Object.hasOwn(work.ask,'box'))throw Error('Use base and box only for impact, review or check.');
  const wants=Object.hasOwn(work.ask,'carry'),uses=Object.hasOwn(work.ask,'since');
  const {carry,since}=work.ask;
  if((wants&&carry!==true)||(uses&&typeof since!=='string')||(uses&&wants)||
      (need==='full'&&(wants||uses)))throw Error('Use carry:true or since:TICKET on a final, difference or why question. Read full independently.');
  const {rounds,remaining,against,quote}=work.ask;
  const series=Object.hasOwn(work.ask,'rounds'),anchored=Object.hasOwn(work.ask,'against');
  if((series&&(!Number.isSafeInteger(rounds)||rounds<1))||
      (anchored&&typeof against!=='string')||
      (Object.hasOwn(work.ask,'quote')&&(!series||quote!==true))||
      ((series||anchored)&&(need==='full'||wants||uses||(series&&anchored))))
    throw Error('Use rounds including now, or against:ANCHOR, independently of carry and since. Quote needs rounds.');
  if(Object.hasOwn(work.ask,'remaining')&&(!Number.isSafeInteger(remaining)||remaining<512))
    throw Error('Supply at least 512 remaining bytes or omit remaining.');
  return {need,bytes:Math.min(bytes,remaining??bytes),outputs,offset,carry,since,rounds,remaining,against,quote};
}

export function cheapest(options){
  if(!options.length)throw Error('No comparison on this source. Use a revision reference.');
  const choices=options.map(value=>({value,price:size(value)}));
  return choices.reduce((a,b)=>b.price<a.price?b:a);
}

export function answer({bytes,offset=0},options){
  return prepareAnswer(bytes,options)(offset);
}

// A review can price several pages in one call. Serialize each candidate
// once and use the same page boundaries for pricing and actual delivery.
export function prepareAnswer(bytes,options){
  const best=cheapest(options);
  if(best.price<=bytes)return offset=>{
    if(offset)throw Error('Complete reply has no continuation.');
    return best.value;
  };
  // Never replace a requested proof with a partial claim. Split the same
  // compact JSON at a UTF-16 boundary and re-price after escaping each slice.
  const text=JSON.stringify(best.value);
  const lowSurrogate=i=>i<text.length&&/[\uDC00-\uDFFF]/.test(text[i]);
  return offset=>slicePage(text,bytes,offset,lowSurrogate);
}

function slicePage(text,bytes,offset,lowSurrogate){
  if(offset>=text.length||lowSurrogate(offset))throw Error('Invalid page offset.');
  function page(end){
    return {ok:true,form:'page',offset,json:text.slice(offset,end),
      nextOffset:end===text.length?null:end,
      use:'Repeat this ask with offset set to nextOffset until null. Join json fragments and parse once.'};
  }
  let lo=offset,hi=Math.min(offset+bytes,text.length);
  while(lo<hi){
    const mid=Math.ceil((lo+hi)/2);
    if(size(page(mid))<=bytes)lo=mid;
    else hi=mid-1;
  }
  if(lowSurrogate(lo))lo--;
  const result=page(lo);
  if(lo<=offset||size(result)>bytes)throw Error('Increase the reply budget.');
  return result;
}

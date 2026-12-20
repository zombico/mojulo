import {forwardContext} from '../forward.mjs';

export const bytes = value => Buffer.byteLength(JSON.stringify(value));
const pages = {
  map:'Original roof (5,3), alternate pads (6,-12) and (6,11). Inland z<0. Stone (0,-5), sand (1.5,-5).',
  edits:'rain region on/off | move x z | wait ticks (20/s) | soft region value | pour x z cubicMetres | boot x z. Regions coast,inland. Boot picks up water above 0.02 m depth and can transfer it at next contact.',
  fields:'tick roofX roofZ covered directRain wetness depthM material softness sole worldMarks worldTransfers'
};

function edit([op,a,b,c]) {
  switch(op) {
    case 'rain': return {op,region:a,on:({on:true,off:false})[b]};
    case 'move': return {op,id:'pavilion',x:+a,z:+b};
    case 'wait': return {op,ticks:+a};
    case 'soft': return {op,region:a,value:+b};
    case 'boot': return {op,x:+a,z:+b};
    case 'pour': return {op,x:+a,z:+b,volume:+c};
    default: return {op};
  }
}

// One session owns one paused world. All successful writes publish a new revision.
export function session(world, mode, budget) {
  if (!['full','paged'].includes(mode) || !Number.isSafeInteger(budget) || budget<0) throw Error('configuration');
  let rev=0, left=budget;
  const cache=new Map();
  return function request(line) {
    const [cmd,...args]=line.trim().split(/\s+/);
    let payload, hit=false;
    if (cmd==='get' && Object.hasOwn(pages,args[0])) payload=pages[args[0]];
    else if (cmd==='read') {
      const [x,z]=args.map(Number);
      const key=JSON.stringify([rev,x,z]);
      hit=cache.has(key);
      const row=cache.get(key) ?? forwardContext({op:'observe',x,z},world);
      if (!row.error) cache.set(key,row);
      const fields=args.slice(2);
      if(row.error || mode==='full' || !fields.length) payload=row;
      else if(fields.some(k=>!Object.hasOwn(row,k))) payload={error:'field'};
      else payload=Object.fromEntries(fields.map(k=>[k,row[k]]));
    } else if(cmd==='do') {
      // Reserve the larger acknowledgement before changing the world.
      if(left<bytes({ok:false})) return {denied:true,left,rev};
      const ops=line.trim().slice(2).split(';').map(s=>edit(s.trim().split(/\s+/)));
      const ok=world.apply(ops).ok;
      if(ok){rev++;cache.clear()}
      payload={ok};
    } else payload={error:'request'};
    const size=bytes(payload);
    if(size>left) return {denied:true,left,rev};
    left-=size;
    return {payload,left,rev,hit};
  };
}

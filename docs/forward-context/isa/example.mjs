import {mandala} from './mandala.mjs';
import {simulator} from '../simulator.mjs';
import {fresh} from '../mmu/compat/bridge.mjs';
import assert from 'node:assert/strict';

export function experiment(ask){
 const receipts=[];
 function send(command){
  const r=ask(command);
  if(!r.ok)throw Error(r.error);
  receipts.push(r);
  return r;
 }
 const start=send({op:'BIND',core:'mojulo/1',
  profiles:['mandala/1','edit/1','clock/1','water/1','bytes/1'],budget:180});
 const moved=send({op:'APPLY',at:start.revision,actions:[['rain','coast',true],['move',6,-12]]});
 const elapsed=send({op:'ADVANCE',at:moved.revision,ticks:40});
 const view=send({op:'READ',address:[5,3],fields:['tick','covered','directRain','wetness','depthM']});
 assert.equal(view.revision,elapsed.revision);
 return receipts;
}
const a=experiment(mandala(simulator('../Mandala.html')(),{lateral:true})());
const b=experiment(mandala(fresh())());
assert.deepEqual(a,b);
console.log(JSON.stringify(a,null,2));

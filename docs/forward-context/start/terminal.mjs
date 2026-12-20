import {fresh} from '../mmu/compat/bridge.mjs';
import {connect} from './pages.mjs';
import {make,run,pilot,T} from '../mmu/irq/engine.mjs';
import {simulator} from '../simulator.mjs';
import {mandala} from '../isa/mandala.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const create=simulator(new URL('../Mandala.html',import.meta.url));
export function play(choose,seed=pilot,readOnly=false,alternate=false,prepared=null){
 const world=prepared?.world??(alternate?fresh():create()),ask=prepared?.ask??mandala(world,{lateral:!alternate,readOnly})();
 const {send,page}=connect(world,ask,768);let remaining=768;
 const d=send('DESCRIBE').value;
 const profiles=prepared?.bind.profiles??['mandala/1','edit/1','clock/1','bytes/1'];
 for(const p of profiles)if(!d.profiles.includes(p))throw Error('missing '+p);
 const budget=prepared?.bind.budget??65536;
 let {revision}=send('BIND',{core:'mojulo/1',profiles,budget});
 const input=make(seed),result=run(input,'irq',choose);
 assert.equal(result.plan?.length,T);
 const pads={C:d.resource.anchors[0],I:d.resource.anchors[1]},pages=[];
 let left;
 for(let t=0;t<T;t++){
  const side=input.rain[t+1],roof=result.plan[t];
  revision=send('APPLY',{at:revision,actions:[['move',...pads[roof]],['rain','coast',side==='C'],['rain','inland',side==='I']]}).revision;
  revision=send('ADVANCE',{at:revision,ticks:1}).revision;
  const address=pads[side],fields=['tick','covered','directRain'];
  const r=send('READ',{address,fields});left=r.left;
  assert.equal(r.revision,revision);
  const protectedNow=result.trace[t]==='1';
  assert.deepEqual(r.value,{tick:t+1,covered:protectedNow,directRain:!protectedNow});
  if((t+1)%120===0){
   const a=page(revision,address,fields),b=page(revision,address,fields);
   assert.deepEqual(a.payload,r.value);assert.deepEqual(b.payload,a.payload);assert.equal(b.hit,true);
   pages.push({revision,tick:t+1,side,value:a.payload,bytes:remaining-b.left,hit:b.hit});remaining=b.left;
  }
 }
 return {seed,tickMs:d.resource.tickMs,profiles,revision,rain:input.rain.slice(1).join(''),roof:result.plan,trace:result.trace,hits:result.hits,calls:result.calls,pages,readBytes:budget-left};
}
export async function main(cmd){
 if(cmd==='describe')return console.log(fs.readFileSync('catalogue.txt','utf8'),mandala(create(),{lateral:true})()({op:'DESCRIBE'}).value);
 assert.ok(['record','resume'].includes(cmd));
 const {choose}=await import(pathToFileURL(resolve('skill.mjs')));
 const take=play(choose);
 if(cmd==='record')fs.writeFileSync('take.json',JSON.stringify(take,null,2)+'\n');
 else assert.deepEqual(take,JSON.parse(fs.readFileSync('take.json')));
 console.log(cmd,take.hits,'protected ticks',take.calls.length,'interrupts',take.pages.length,'verified pages');
}
if(process.argv[1]===new URL(import.meta.url).pathname||process.argv[1]?.endsWith('/computer.mjs'))await main(process.argv[2]);

import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {bed} from '../study19/provider.mjs';
import {mandala} from '../mandala.mjs';
import {fresh} from '../../mmu/compat/bridge.mjs';
import {simulator} from '../../simulator.mjs';
import {registry} from '../registry.mjs';
const json=p=>JSON.parse(readFileSync(p));
const isa=json('../Mojulo-ISA.json'),water=json('../study18/Mojulo-Catalogue.json'),soil=json('../study19/Study-19-Catalogue.json');
const reg=registry(isa,[water,soil]);
const full=simulator('../../Mandala.html');
const providers={
 Mandala:()=>mandala(full(),{lateral:true})(),
 columns:()=>mandala(fresh())(),
 retaining:()=>bed()(),
 recovering:()=>bed({retains:false})(),
 mislabeled:()=>bed({retains:false,advertise:true})()
};
const results={};
for(const [cat,names,operations,claim] of [
 [water,['Mandala','columns'],['depth','pour','wait','tick'],'lateral/1'],
 [soil,['retaining','recovering','mislabeled'],['height','patch','load','wait','tick'],'retention/1']
]){
 for(const name of names)for(const requireGuarantee of [false,true]){
  const intent={address:cat.addressProfile,revision:cat.revision,operations,guarantees:requireGuarantee?[claim]:[]};
  const ask=providers[name](),desc=ask({op:'DESCRIBE'}).value;
  const decision=reg.plan(desc,intent);
  const expectMissing=requireGuarantee&&['columns','recovering'].includes(name);
  assert.deepEqual(decision.missing,expectMissing?[claim]:[]);
  const response=decision.bind?ask(decision.bind):null;
  if(expectMissing)assert.equal(response,null);
  else assert(response.ok&&response.revision===0);
  results[name+(requireGuarantee?'Claim':'Read')]={intent,decision,response};
 }
}
const desc=providers.recovering()({op:'DESCRIBE'}).value;
const limited={...desc,profiles:desc.profiles.filter(p=>p!=='yield/1')};
const history=[];
for(const id of 'ABCD'){
 const plans=json('../study19/operators/'+id+'-plan.json');
 for(const k of ['M','R']){
  const intent=results[k==='M'?'recoveringRead':'recoveringClaim'].intent;
  const r=reg.audit(limited,intent,plans[k].profiles);
  assert.deepEqual(r.unjustified,k==='M'&&id==='B'?['yield/1']:[]);
  assert.deepEqual(r.omitted,[]);
  assert.equal(!!r.bind,k==='M');
  history.push({id,k,unjustified:r.unjustified,missing:r.missing});
 }
}
writeFileSync('Study-20-Traces.json',JSON.stringify({results,history},null,2)+'\n');
console.table(history);

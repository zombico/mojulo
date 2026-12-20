import {registry} from './registry.mjs';
import {readFileSync} from 'node:fs';
const isa=JSON.parse(readFileSync(new URL('Mojulo-ISA.json',import.meta.url)));
const has=(a,k)=>Object.hasOwn(a,k);
const record=x=>x!==null && typeof x==='object' && !Array.isArray(x);
const exact=(x,names)=>record(x)&&Object.keys(x).length===names.length&&names.every(k=>has(x,k));
const list=x=>Array.isArray(x)&&x.every(s=>typeof s==='string')&&new Set(x).size===x.length;
const cost=x=>Buffer.byteLength(JSON.stringify(x),'utf8');

// Exactly one owner per world. All bindings share the same revision counter.
export function endpoint(provider){
 const {profiles,resource}=structuredClone(provider.description);
 const reg=registry(isa,provider.catalogue?[provider.catalogue]:[],provider.external??[]);
 if(!list(profiles)||!profiles.includes(resource.address)||
    (provider.catalogue&&provider.catalogue.addressProfile!==resource.address))throw Error('bad manifest');
 if(!reg.closed(profiles))throw Error('incomplete manifest');
 let revision=0;
 function connection(){
  const scope=new Set(),fail=error=>({ok:false,error,revision});
  let left=null,bound=false;
  function dispatch(q){
   if(!record(q))return fail('INVALID');
   if(q.op==='DESCRIBE'){
    if(!exact(q,['op']))return fail('INVALID');
    return {ok:true,revision,value:structuredClone({core:isa.core,profiles,resource})};
   }
   if(q.op==='BIND'){
    if(bound||!list(q.profiles)||typeof q.core!=='string')return fail('INVALID');
    if(q.core!==isa.core)return fail('VERSION');
    const metered=q.profiles.includes('bytes/1');
    if(!exact(q,metered?['op','core','profiles','budget']:['op','core','profiles'])||
      (metered&&(!Number.isSafeInteger(q.budget)||q.budget<0)))return fail('INVALID');
    if(!q.profiles.includes(resource.address)||q.profiles.some(p=>!profiles.includes(p))||
       !reg.closed(q.profiles))return fail('UNSUPPORTED');
    for(const p of q.profiles)scope.add(p);
    left=metered?q.budget:null;bound=true;
    return {ok:true,revision,left};
   }
   if(!bound)return fail('UNBOUND');
   let value,mutation;
   if(q.op==='READ'){
    if(!exact(q,['op','address','fields'])||!list(q.fields)||!q.fields.length)return fail('INVALID');
    const result=provider.project(q.address,q.fields,p=>scope.has(p));
    if(result.error)return fail(result.error);
    value=result.value;
   }else if(q.op==='APPLY'||q.op==='ADVANCE'){
    const edit=q.op==='APPLY';
    if(!scope.has(edit?'edit/1':'clock/1'))return fail('UNSUPPORTED');
    if(!exact(q,['op','at',edit?'actions':'ticks'])||!Number.isSafeInteger(q.at)||q.at<0)return fail('INVALID');
    if(q.at!==revision)return fail('STALE');
    if(edit){
     if(!Array.isArray(q.actions)||!q.actions.length)return fail('INVALID');
     const result=provider.compile(q.actions,p=>scope.has(p));
     if(result.error)return fail(result.error);
     mutation=result.ops;
    }else{
     if(!Number.isSafeInteger(q.ticks)||q.ticks<1||q.ticks>resource.maxTicks)return fail('INVALID');
     mutation=provider.advance(q.ticks);
    }
    value={committed:true};
   }else return fail('UNSUPPORTED');
   const debit=left===null?0:cost(value);
   if(left!==null&&debit>left)return fail('BUDGET');
   if(mutation){
    if(revision===Number.MAX_SAFE_INTEGER||!provider.commit(mutation))return fail('REJECTED');
    revision++;
   }
   if(left!==null)left-=debit;
   return {ok:true,revision,value,left};
  }
  return dispatch;
 }
 return connection;
}

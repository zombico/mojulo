import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {endpoint} from '../core.mjs';
export const cat=JSON.parse(readFileSync(new URL('Routes.json',import.meta.url)));
// Streaming accumulator stores no historical values. Missing ticks are omitted by the source.
function accumulator(events){
 let min=Infinity,count=0,last=-1,ordered=true;
 for(const [tick,value] of events){
  ordered &&= tick===last+1;
  min=Math.min(min,value);count++;last=tick;
 }
 return {summary:{count,ordered,last,min:count?min:null}};
}
// Indexed store uses an explicit expected domain and a gap list.
function table(events,n){
 const store=new Map(events);
 const missing=Array.from({length:n},(_,i)=>i).filter(t=>!store.has(t));
 return {records:Array.from(store.entries()),missing};
}
export function open(values,{summary=false,records=false,lie=false,tickMs=50}={}){
 if(!values.length||!values.every(x=>x===null||Number.isFinite(x)))throw Error('invalid signal');
 const events=values.flatMap((x,i)=>x===null?[]:[[i,x]]);
 const profiles=['signal/1','last/1','bytes/1'],fields={'last/1':['last']};
 const data={last:values.at(-1)};
 if(summary){
  profiles.push('window/1','extrema/1');
  fields['extrema/1']=['summary'];
  Object.assign(data,accumulator(events));
  if(lie)data.summary.min=data.last;
 }
 if(records){
  profiles.push('timeline/1','samples/1','integrity/1');
  fields['samples/1']=['records'];fields['integrity/1']=['missing'];
  Object.assign(data,table(events,values.length));
 }
 const resource={address:cat.addressProfile,fields,tickMs,epoch:randomUUID()};
 return endpoint({catalogue:cat,description:{profiles,resource},
  project(address,keys,can){
   if(address!=='sensor')return {error:'INVALID'};
   if(keys.some(k=>!can(Object.keys(fields).find(p=>fields[p].includes(k)))))return {error:'UNSUPPORTED'};
   return {value:structuredClone(Object.fromEntries(keys.map(k=>[k,data[k]])))};
  }
 });
}

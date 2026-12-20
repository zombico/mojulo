// Exact minimum by distinct profile count. No endpoint calls or mutation.
const unique=a=>[...new Set(a)].sort();
const versioned=id=>typeof id==='string'&&/^.+\/[1-9]\d*$/.test(id);
const strings=a=>Array.isArray(a)&&a.every(s=>typeof s==='string'&&s.length>0);
const get=(table,k)=>table&&Object.hasOwn(table,k)?table[k]:undefined;
const fail=(error,detail)=>({ok:false,error,detail});
const lex=a=>JSON.stringify(a);
export function resolve(cat,description,goal){
 const d=description?.value, resource=d?.resource;
 if(cat?.schema!=='mojulo-capabilities/1'||!cat.revision||!versioned(cat.core)||!cat.profiles||
    !description?.ok||!goal||typeof goal!=='object'||Array.isArray(goal)||!strings(d?.profiles)||!resource)return fail('INVALID','catalogue, description or goal');
 if(goal.revision!==cat.revision||cat.core!==d.core||goal.core!==cat.core)
   return fail('VERSION',{catalogue:cat.revision,core:d.core});
 if(cat.addressProfile!==resource.address)return fail('ADDRESS',resource.address);
 const {facts=[],profiles=[],operations=[],witnesses=[],budget}=goal;
 if(![facts,profiles,operations,witnesses].every(strings)||Object.keys(goal).some(k=>!['facts','profiles','operations','witnesses','budget','tickMs','revision','core'].includes(k)))
   return fail('INVALID','goal');
 if(goal.tickMs!==undefined&&(!(Number.isFinite(goal.tickMs)&&goal.tickMs>0)||resource.tickMs!==goal.tickMs))return fail('CLOCK',goal.tickMs);
 if(budget!==undefined&&(!Number.isSafeInteger(budget)||budget<0))return fail('INVALID','budget');
 const offered=new Set(d.profiles),must=[resource.address,...profiles],ops=[...operations];
 if(budget!==undefined)must.push('bytes/1');
 for(const id of unique(witnesses)){
  const w=get(cat.witnesses,id);
  if(!w)return fail('UNKNOWN_WITNESS',id);
  if(!strings(w.operations)||!strings(w.requires??[]))return fail('INVALID',id);
  if(w.tickMs!==undefined&&w.tickMs!==resource.tickMs)return fail('CLOCK',id);
  for(const n of [w.ticks,w.durationTicks,w.afterReleaseTicks])if(n!==undefined&&!(resource.maxTicks>=n))return fail('LIMIT',id);
  must.push(...w.requires??[]);ops.push(...w.operations);
 }
 for(const id of unique(ops)){
  const o=get(cat.operations,id);
  if(!o)return fail('UNKNOWN_OPERATION',id);
  if(!strings(o.requires))return fail('INVALID',id);
  if(o.op==='READ'&&!o.requires.some(p=>get(resource.fields,p)?.includes(o.field)))return fail('FIELD',id);
  must.push(...o.requires);
 }
 const issues=[],cache=new Map();
 function closure(id,path=[]){
  if(cache.has(id))return cache.get(id);
  const p=get(cat.profiles,id),chain=[...path,id];
  const drop=reason=>{issues.push({reason,chain});return null};
  if(!versioned(id)||!p)return drop('UNKNOWN_PROFILE');
  if(!offered.has(id))return drop('UNAVAILABLE');
  if(path.includes(id))return drop('CYCLE');
  if(!strings(p.requires)||!strings(p.provides))return drop('INVALID');
  if(id==='bytes/1'&&budget===undefined)return drop('NEEDS_BUDGET');
  if((p.bindArguments??[]).some(x=>x!=='budget'||id!=='bytes/1'))return drop('BIND_ARGUMENT');
  const all=[id];
  for(const dep of unique(p.requires)){
   const sub=closure(dep,chain);
   if(!sub)return null;
   all.push(...sub);
  }
  const set=unique(all);cache.set(id,set);return set;
 }
 const roots=unique(must),fixed=[];
 for(const id of roots){
  const c=closure(id);
  if(!c)return fail(issues.at(-1).reason,issues.at(-1).chain);
  fixed.push(...c);
 }
 const obligations=unique(facts),choices=new Map();
 for(const f of obligations){
  const options=[];
  for(const id of Object.keys(cat.profiles).sort()){
   if(!cat.profiles[id]?.provides?.includes(f))continue;
   const c=closure(id);if(c)options.push(c);
  }
  if(!options.length)return fail('UNRESOLVED',{fact:f,issues});
  choices.set(f,options);
 }
 let best;
 const visited=new Set();
 function search(ids){
  if(best&&ids.length>best.length)return;
  const key=lex(ids);
  if(visited.has(key))return;
  visited.add(key);
  const given=new Set(ids.flatMap(id=>cat.profiles[id].provides));
  const next=obligations.filter(f=>!given.has(f)).sort((a,b)=>choices.get(a).length-choices.get(b).length)[0];
  if(next===undefined){
   if(!best||ids.length<best.length||key<lex(best))best=ids;
   return;
  }
  if(best&&ids.length>=best.length)return;
  for(const c of choices.get(next))search(unique([...ids,...c]));
 }
 search(unique(fixed));
 const bind={op:'BIND',core:cat.core,profiles:best};
 if(budget!==undefined)bind.budget=budget;
 return {ok:true,revision:cat.revision,bind,roots,operations:unique(ops),witnesses:unique(witnesses),
  dependencies:best.flatMap(id=>unique(cat.profiles[id].requires).map(dep=>[id,dep])),
  suppliedBy:Object.fromEntries(obligations.map(f=>[f,best.filter(id=>cat.profiles[id].provides.includes(f))])),
  evidence:'unverified'};
}
// Caller supplies records from a trusted evaluator. A binding is never itself a witness.
export function evidence(plan,instance,records){
 if(!plan.ok||!plan.witnesses.length||!instance)return 'unverified';
 const states=plan.witnesses.map(w=>{
  const matches=records.filter(r=>r.instance===instance&&r.catalogue===plan.revision&&r.core===plan.bind.core&&r.witness===w);
  return matches.some(r=>r.pass===false)?'failed':matches.some(r=>r.pass===true)?'passed':'unverified';
 });
 return states.includes('failed')?'failed':states.includes('unverified')?'unverified':'passed';
}

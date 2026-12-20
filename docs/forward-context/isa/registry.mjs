// Each installation takes a private snapshot. No shared mutable singleton.
const record=x=>!!x && typeof x==='object' && !Array.isArray(x);
const text=x=>typeof x==='string' && x.trim().length>0;
const list=x=>Array.isArray(x)&&x.every(text)&&new Set(x).size===x.length;
const id=x=>text(x)&&/^[a-z][a-z0-9._-]*\/[1-9][0-9]*$/.test(x);
function check(ok,why){if(!ok)throw Error(why)}
const sorted=a=>[...a].sort();
const same=(a,b)=>JSON.stringify(sorted(a))===JSON.stringify(sorted(b));

export function registry(isa,inputs=[],legacy=[]){
 const core=isa.core,defs=new Map(),shared=new Map(),domains=new Map();
 function install(name,requires){
  check(id(name)&&list(requires),'invalid profile '+name);
  if(defs.has(name))check(same(defs.get(name),requires),'conflicting dependencies '+name);
  else defs.set(name,sorted(requires));
 }
 for(const [name,v] of Object.entries(isa.extensions))install(name,v.requires??[]);
 for(const name of legacy)if(!defs.has(name))install(name,[]);
 for(const c of structuredClone(inputs)){
  check(c.schema==='mojulo-capabilities/1'&&c.core===core&&text(c.revision),'catalogue version');
  check(record(c.profiles)&&record(c.operations)&&Object.hasOwn(c.profiles,c.addressProfile),'missing address');
  check(!domains.has(c.addressProfile),'duplicate domain '+c.addressProfile);
  domains.set(c.addressProfile,c);
  for(const [name,p] of Object.entries(c.profiles)){
   install(name,p.requires);
   check(list(p.provides)&&list(p.excludes),'invalid facts '+name);
   if(shared.has(name)){
    const prior=shared.get(name);
    for(const k of ['provides','bindArguments'])
     check(same(prior[k]??[],p[k]??[]),'conflicting '+k+' '+name);
   }else shared.set(name,p);
   for(const ref of p.witnesses??[])check(Object.hasOwn(c.witnesses,ref),'unknown witness '+ref);
  }
  for(const [key,o] of Object.entries(c.operations)){
   check(['READ','APPLY','ADVANCE'].includes(o.op)&&list(o.requires),'invalid operation '+key);
   for(const dep of o.requires)check(Object.hasOwn(c.profiles,dep),'unknown operation requirement '+dep);
   const base={READ:null,APPLY:'edit/1',ADVANCE:'clock/1'}[o.op];
   if(base)check(o.requires.includes(base),'missing instruction requirement '+base);
  }
  for(const w of Object.values(c.witnesses??{})){
   for(const key of w.operations)check(Object.hasOwn(c.operations,key),'unknown operation '+key);
   for(const p of w.requires??[])check(Object.hasOwn(c.profiles,p),'unknown witness requirement '+p);
  }
 }
 const done=new Set(),active=new Set();
 function visit(p){
  if(done.has(p))return;
  check(defs.has(p),'unknown dependency '+p);
  check(!active.has(p),'dependency cycle '+p);
  active.add(p);for(const d of defs.get(p))visit(d);active.delete(p);done.add(p);
 }
 for(const p of defs.keys())visit(p);
 for(const c of domains.values())for(const p of Object.keys(c.profiles))
  for(const dep of defs.get(p))check(Object.hasOwn(c.profiles,dep),'unlisted dependency '+dep);

 // For provider registration and raw BIND. Never silently add rights here.
 function closed(names){
  const set=new Set(names);
  return names.every(p=>defs.has(p)&&defs.get(p).every(d=>set.has(d)));
 }
 function plan(description,intent){
  const {address,revision,operations,guarantees,budget}=intent;
  const catalog=domains.get(address);
  check(catalog&&catalog.revision===revision,'unpinned catalogue');
  check(description.core===core&&description.resource.address===address,'wrong endpoint');
  check(list(description.profiles)&&list(operations)&&list(guarantees),'invalid requirements');
  check(Object.keys(intent).every(k=>['address','revision','operations','guarantees','budget'].includes(k)),'unknown intent key');
  const reasons=new Map(),roots=[];
  function add(p,reason){
   check(Object.hasOwn(catalog.profiles,p),'unknown requirement '+p);
   roots.push({profile:p,...reason});
   // One shortest chain per root and profile. Keep separate roots even if shared.
   const queue=[[p]],seen=new Set([p]);
   for(const path of queue){
    const name=path.at(-1);
    if(!reasons.has(name))reasons.set(name,[]);
    reasons.get(name).push({...reason,path});
    for(const d of defs.get(name))if(!seen.has(d)){seen.add(d);queue.push([...path,d])}
   }
  }
  add(address,{kind:'address',source:address});
  for(const key of operations){
   check(Object.hasOwn(catalog.operations,key),'unknown operation '+key);
   const op=catalog.operations[key];
   for(const p of op.requires)add(p,{kind:op.op==='READ'?'observation':'operation',source:key});
  }
  for(const p of guarantees)add(p,{kind:'guarantee',source:p});
  if(budget!==undefined){
   check(Number.isSafeInteger(budget)&&budget>=0,'bad budget');
   add('bytes/1',{kind:'accounting',source:'budget'});
  }
  const profiles=sorted(reasons.keys()),offered=new Set(description.profiles);
  check(profiles.includes('bytes/1')===(budget!==undefined),'missing budget');
  const missing=profiles.filter(p=>!offered.has(p));
  const bind=missing.length?null:{op:'BIND',core,profiles,...(budget===undefined?{}:{budget})};
  return {address,revision,roots,profiles,reasons:Object.fromEntries(reasons),missing,bind};
 }
 function audit(description,intent,candidate){
  check(list(candidate),'invalid candidate');
  const result=plan(description,intent);
  return {...result,unjustified:sorted(candidate.filter(p=>!result.profiles.includes(p))),
    omitted:result.profiles.filter(p=>!candidate.includes(p))};
 }
 return Object.freeze({closed,plan,audit});
}

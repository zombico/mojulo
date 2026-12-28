const fixed=['braced','lamp_red','vents_open','on_ridge'];
function validate(batch){
 if(batch.length>4)throw Error('over gas');
 for(const r of batch){
  const {act,need,block,add,remove}=r;
  if(!act || act.length>72 || need.length+block.length>3 || add.length+remove.length>2 ||
    [...need,...block,...add,...remove].some(f=>!/^[a-z_]{1,32}$/.test(f)) ||
    [...add,...remove].some(f=>[...fixed,'fired'].includes(f)))throw Error(JSON.stringify(r));
 }
}
const start=fire=>({facts:[...fixed,...(fire?['fired']:[])].sort(),path:[]});
function applyRule(state,rules,i){
 const r=rules[i], f=new Set(state.facts);
 if(!r || state.path.includes(i) || r.need.some(x=>!f.has(x)) || r.block.some(x=>f.has(x)))return;
 r.remove.forEach(x=>f.delete(x));r.add.forEach(x=>f.add(x));
 const facts=[...f].sort();
 if(facts.join()==state.facts.join())return;
 return {facts,path:[...state.path,i]};
}
function explore(rules,fire){
 const q=[start(fire)], seen=new Set(), outcomes=new Map(), live=new Set();
 for(const s of q){
  const outcome=s.facts.filter(f=>f!='fired').join(), key=outcome+'|'+[...s.path].sort().join();
  if(seen.has(key))continue;
  seen.add(key);
  if(!outcomes.has(outcome))outcomes.set(outcome,s.path);
  for(let i=0;i<rules.length;i++){
   const n=applyRule(s,rules,i);if(n){live.add(i);q.push(n)}
  }
 }
 return {live,outcomes};
}
function score(first,extra){
 validate(first);validate(extra);
 const rules=first.concat(extra), L=explore(rules,true),D=explore(rules,false),A=explore(extra,true);
 const firedOnly=[...L.live].filter(i=>!D.live.has(i));
 const linked=[...L.live].filter(i=>i>=first.length&&!A.live.has(i-first.length));
 const both=linked.filter(i=>firedOnly.includes(i));
 const witness=[...L.outcomes.values()].pop();
 return {spent:rules.length,enabled:L.live.size,firedOnly,linked,both,depth:witness.length,witness,
   configurations:L.outcomes.size,dry:D.outcomes.size,uniqueLive:[...L.outcomes.keys()].filter(k=>!D.outcomes.has(k)).length};
}
if(typeof module!=='undefined')module.exports={score,start,applyRule};

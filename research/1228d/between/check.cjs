const fs=require('fs'),assert=require('node:assert/strict'),crypto=require('crypto');
const {score,start,applyRule}=require('./engine.js');
const files=['A','AA','AD','B','BB','BE','C','CC','CF'];
const data=Object.fromEntries(files.map(k=>[k,require('./'+k+'.json')]));
const results={};
for(const row of fs.readFileSync('frozen.sha256','utf8').trim().split('\n')){
 const [hash,file]=row.split('  ');
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),hash);
}
assert.equal(require('./07.json').t,4);assert.equal(require('./08.json').t,4+1/14);
function independent(rules,fire){
 const acts=new Set(), maps=new Map(),visits=[];
 function step(f,p){
  const key=Object.keys(f).filter(x=>f[x]&&x!=='fired').sort().join();
  if(!maps.has(key)||maps.get(key)>p.length)maps.set(key,p.length);
  visits.push([p,key]);
  rules.forEach(({need,block,add,remove},i)=>{
   if(p.includes(i)||!need.every(x=>f[x])||block.some(x=>f[x])||(!add.some(x=>!f[x])&&!remove.some(x=>f[x])))return;
   const ff={...f};for(const a of add)ff[a]=true;for(const a of remove)ff[a]=false;
   acts.add(i);step(ff,[...p,i]);
  });
 }
 step({braced:true,lamp_red:true,vents_open:true,on_ridge:true,fired:fire},[]);
 return {acts,maps,visits};
}
for(const id of files){
 const a=data[id[0]],b=id.length>1?data[id]:[],r=a.concat(b),s=score(a,b);
 const L=independent(r,true),D=independent(r,false),O=independent(b,true);
 assert.equal(s.depth,Math.max(...L.maps.values()));assert.equal(s.configurations,L.maps.size);
 assert.equal(s.dry,D.maps.size);assert.equal(s.enabled,L.acts.size);
 assert.equal(s.uniqueLive,[...L.maps.keys()].filter(k=>!D.maps.has(k)).length);
 assert.deepEqual([...s.both].sort(),[...L.acts].filter(i=>i>=a.length&&!D.acts.has(i)&&!O.acts.has(i-a.length)).sort());
 for(const fire of [true,false])for(const [p,k] of independent(a,fire).visits){
  const t=p.reduce((x,i)=>applyRule(x,r,i),start(fire));
  assert.equal(t.facts.filter(f=>f!=='fired').join(),k);
 }
 results[id]=s;console.log(id,s.enabled,s.both.length,s.configurations,s.depth,s.witness,s.uniqueLive,L.visits.length);
}
if(process.argv.includes('--record'))fs.writeFileSync('results.json',JSON.stringify(results,null,2));
else assert.deepEqual(results,require('./results.json'));

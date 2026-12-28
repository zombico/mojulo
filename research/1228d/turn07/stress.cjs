// Supplementary envelopes. Identical policy programs, costs, resets and paired orders.
// Blind: the host only reports that a maintenance window opened at each intervention.
// Random: instead of shifting by one, wire each layout to an independently permuted order.
// Shadow: prohibit passing on answers while retaining correct fresh cut results in memory this turn.
const fs=require('fs'),assert=require('node:assert/strict')
const worlds=require('./worlds.json'),{names,orders,layouts}=require('./results.json')
const workers=names.map(n=>Function(fs.readFileSync('agents/'+n+'.js','utf8')+';return work')())
const {begin,execute,scene,check}=Function(fs.readFileSync('loom.js','utf8')+';return {begin,execute,scene,check}')()
let seed=7100523
function draw(layout){
 let a=layout.slice()
 for(let i=7;i>0;i--){seed=(Math.imul(1664525,seed)+1013904223)>>>0;let j=Math.floor(seed*(i+1)/4294967296);[a[j],a[i]]=[a[i],a[j]]}
 return a
}
const alternatives=layouts.map(layout=>Array.from({length:4},()=>draw(layout)))
let results={}
for(let h=0;h<8;h++)for(let mode of ['broad','original',...(h===6?['shuffle']:[])]){
 let ok=[0,0,0,0],gas=0,cut=0,n=0,errors=0,individual=names.map(()=>[0,0])
 for(let [l,layout] of layouts.entries())for(let alt of mode==='shuffle'?alternatives[l]:[null])for(let order of orders)for(let j=0;j<8;j++){
  let g=begin(layout)
  for(let i=0;i<4;i++){
   const a=order[i],{map,version,notice}=scene(h,i,layout),real=alt||map
   let scope=mode==='broad'&&(i===0||h===7&&i===2)?15:notice
   g=g.map(([m,b,f])=>[m,b,+(f||!!(scope&m))]);check(g,real)
   const t=worlds[version].jobs[(j+i*3)%8].t
   const z=execute(workers[a],t,g,real,3-i)
   g=z.next;check(g,real);n++;errors+=+!!z.err;ok[i]+=+(real[z.at]===t);gas+=4+z.ops.length;cut+=z.ops.filter(v=>v.op==='cut').length
   if(i===0){individual[a][0]+=+(real[z.at]===t);individual[a][1]++}
  }
 }
 if(mode==='original'){const r=require('./results.json').history[h].methods.carry;assert.deepEqual([ok.reduce((a,b)=>a+b),gas,cut],[r.ok,r.n*4+r.cuts+r.reads,r.cuts])}
 results[h+'_'+mode]={n,ok,gas,cut,errors,individual}
 console.log(h,mode,ok,gas,cut,errors)
}
fs.writeFileSync('stress.json',JSON.stringify(results,null,1))

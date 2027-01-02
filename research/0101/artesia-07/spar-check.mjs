const T=await import(JSON.parse(readFileSync('base/Artesia-06.html','utf8').split('<script type="importmap">')[1].split('</script>')[0]).imports['three-core'])
import {cap,air7} from './crossing.mjs'
import {readFileSync} from 'node:fs'
const A=Function('T','cap','air7',readFileSync('arms.js','utf8')+';return arms9()')(T,cap,air7)
import assert from 'node:assert/strict'
const D=Function('T','cap',readFileSync('spar.js','utf8')+';return spar9')(T,cap)(A)
const test=(k,policy,n=660)=>{
 const s=D.state(k)
 for(let i=0;i<n;i++){
  const input=policy(s),old=s.log.length,previous=[...s.e.edge,...s.h.edge]
  D.tick(s,input)
  for(const f of [s.h,s.e]){
   assert(f.pos.length()<=3.120001)
   assert(f.points<=3)
   assert(Math.abs(f.edge[0].distanceTo(f.edge[1])-.785)<1e-6)
   for(const x of f.steps)assert(Number.isFinite(x.at.length()))
  }
  if(s.log.length>old&&s.flash?.key==='parry'&&s.freeze===7){
   const edges=[...s.e.edge,...s.h.edge]
   const minimum=Math.min(...Array.from({length:7},(_,j)=>D.closest(...edges.map((x,i)=>A.vec(previous[i],x,j/6))).gap))
   assert(minimum<.088)
  }
 }
 return s
}
const reference=[[98,'block'],[198,'parry'],[217,'riposte'],[358,'miss'],[385,'touch'],[518,'parry'],[537,'riposte']]
for(const k of [0,1]){
 const s=test(k,D.demo)
 assert.deepEqual(s.log,reference);assert.equal(s.win,'Artesia')
 assert.equal(s.h.salute,1)
 assert.equal(test(k,()=>({})).win,'Tideguard')
 const early=test(k,()=>({guard:true}),310)
 assert.deepEqual(early.log.map(x=>x[1]),['block','block','block'])
 const late=test(k,s=>s.e.seq===2?{}:D.demo(s),240)
 assert.deepEqual(late.log[1],[199,'taken'])
 const skip=test(k,s=>s.e.seq===3?{}:D.demo(s),380)
 assert.deepEqual(skip.log[3],[342,'taken'])
 const spam=test(k,()=>({cut:true}))
 assert.equal(spam.log[0][1],'shield')
 assert.equal(spam.win,'Tideguard')
 console.log(k?'Knight':'Wayfinder',JSON.stringify(s.log),'idle loses, hold blocks, late guard and skipped step concede. Continuous attacks',spam.h.points,spam.e.points)
 let seed=1009
 const r=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let a=0;a<6;a++)test(k,()=>({cut:r()<.014,guard:r()<.47,dodge:r()<.022,side:Math.round(2*r()-1),walk:Math.round(2*r()-1)}),450)
}

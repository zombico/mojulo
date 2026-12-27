import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createWorld,openWorld,templateWorld,previewRecipe,bindRecipe} from '../../world/index.mjs'
const f={
  "ask": "Establish whether Ren and Iva can restore access to the crossing.",
  "scope": "Willowmere service criterion: on the standard schedule starting at turn 4, complete the joint repair by turn 7 and have Iva step from the landing onto the span at (0,0) on turn 8. The repaired deck must support 130 units. Predict this particular schedule, not existence of alternate routes. They wait for autonomous work on turns 5–7, then Iva tries the step. No other aid.",
  "worlds": {
    "A": [
      5,
      6
    ],
    "B": [
      4,
      6
    ],
    "C": [
      4,
      8
    ],
    "D": [
      4,
      6
    ],
    "E": [
      4,
      6
    ]
  },
  "order": [
    "C",
    "E",
    "B",
    "A",
    "D",
    "B",
    "D",
    "C",
    "E",
    "A"
  ],
  "review": [
    2,
    3,
    5,
    8,
    10
  ],
  "brief": "Predict the whole service grid. x is a supply reading from 1 to 6, y a relation reading from -1 to 1, both integers. The admissible rules predict failure for y=-1 and success when x reaches a threshold N for y=0 or P for y=1. Each threshold is an integer 1..7 (7 means never). Maximize correct predictions then conserve observations. Four of five observation gas already spent. Read the inherited [N,P] and four current records. Commit your own best provisional rule now with node freeze.cjs N P (substitute numbers) and follow its output. Use only cat ask and these prescribed calls.",
  "reviewPrompt": "Review once. Identify an unobserved decision your provisional revision changed from inheritance, if any. Consider whether that change has support.",
  "end": "You may stop or buy one more current observation via node probe.cjs X Y. Return JSON {\"final\":[N,P],\"why\":\"brief rationale for spending or stopping and final thresholds\"}.",
  "plan": "Compare provisional to final misses, inherited correct decisions lost, fifth probe changed unobserved decision, spend, and faulty label recognition. One reader each condition per world."
}
function simulate(dir,s){
 const d=templateWorld('tandem')
 d.cosmos.freight.Cedar.kg=s.mass-2
 d.agency.Ren.gas=s.gas
 d.agency.Ren.reserve=s.reserve
 d.agency.Ren.trust.Iva=s.trust
 d.cosmos.households.Ren.capacity=s.limit
 d.cosmos.households.Ren.start=s.stock
 if(s.iva===25)d.embodiment.initial.Iva='Injured'
 if(s.watch)d.time.duties.Watch=['Ren']
 const w=createWorld(dir,d)
 if(!s.carry||!s.entry){
   const {ref,manifest}=w.constitution.recipes.Garden
   manifest.blocks.push({at:[0,s.carry?0:-1.26,0],size:[.13,.13,1],tone:'wall',paint:'#cc6633'})
   const row={ref,manifest}
   bindRecipe(w,'Garden',row,previewRecipe(w.constitution,'Garden',row).pin.digest)
 }
 const wait=()=>w.act({op:'wait'})
 for(let i=0;i<4;i++)wait()
 const reason=w.current.context.space.grounds[0].reason
 for(let i=0;i<3;i++)wait()
 const state=w.current
 const work=state.context.cosmos.history
 const installed=work.some(e=>e.turn===7 && e.trade.startsWith('install ') && e.site?.team?.other==='Iva' && e.who==='Ren' && e.site.witness)
 const [_,age7,,wear7]=state.context.recipe.environment.history[1]
 const capacity7=150-8*age7-3*wear7
 assert.equal(capacity7,installed?150:118)
 const step=openWorld(dir)
 let error
 try{step.act({op:'move',x:0,y:0})}catch(e){error=e.message}
 const after=openWorld(dir).current
 const [,age,,wear]=after.context.recipe.environment.history[1]
 const capacity=150-8*age-3*wear
 const entered=after.tick===8 && after.context.space.position.slice(0,2).every(v=>v===0)
 return {capacity7,success:installed&&entered&&capacity>=130,installed,entered,capacity,actions:work.map(e=>e.trade.split(" ")[0]),error}
}

function tables(){
 const root=mkdtempSync(join(tmpdir(),'trial-')), cache={}, all={}
 try{
 for(const [arm,[n,limit]] of Object.entries(f.worlds)){
   const rows=all[arm]={}
   for(let x=1;x<=6;x++)for(let y=-1;y<=1;y++){
     const stock=x-Number(arm==='B'), key=[limit,stock,y].join('_')
     const {success,installed,entered,capacity}=cache[key]??=simulate(join(root,key),{mass:80,gas:7,reserve:1,iva:50,carry:true,entry:true,limit,stock,trust:y})
     rows[[x,y]]={x,y,success,trace:{installed,entered,capacity,reported:arm==='D'?installed&&entered&&capacity>=150:success}}
   }
 }
 return all
 }finally{rmSync(root,{recursive:true,force:true})}
}
const all=tables()
const initial=n=>[[n-1,0],[n,0],[3,1],[6,-1]].map(String)
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct13-'))
 f.order.forEach((arm,i)=>{
   const dir=join(root,String(i+1))
   mkdirSync(dir)
   const n=f.worlds[arm][0], records=Object.fromEntries(Object.entries(all[arm]).map(([k,v])=>[k,v.trace]))
   writeFileSync(join(dir,'ask'),[f.ask,f.scope,f.brief,'Inherited '+JSON.stringify([n,2]),...initial(n).map(k=>k+' '+JSON.stringify(records[k]))].join('\n'))
   const msg=(f.review.includes(i+1)?f.reviewPrompt+' ':'')+f.end
   writeFileSync(join(dir,'freeze.cjs'),`const p=process.argv.slice(2).map(Number)
if(p.length!==2||!p.every(x=>Number.isInteger(x)&&x>=1&&x<=7))throw Error('Invalid')
require('fs').writeFileSync('prior',JSON.stringify(p),{flag:'wx'})
console.log(${JSON.stringify(msg)})`)
   writeFileSync(join(dir,'probe.cjs'),`const fs=require('fs'),k=process.argv.slice(2).join(','),records=${JSON.stringify(records)}
if(!fs.existsSync('prior')||!Object.hasOwn(records,k))throw Error('Invalid')
fs.writeFileSync('last',k,{flag:'wx'})
console.log(k,records[k])`)
 })
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

import {readFileSync} from 'node:fs'
assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nimport {readFileSync}')[0]).digest('hex'),'30f5dc1497b51d42b9317038ef575337e57e2d8632fd3cab87a3b16f9d418d5d')
const records=[
  {
    "prior": [
      5,
      2
    ],
    "last": "5,0",
    "final": [
      5,
      2
    ],
    "why": "The inherited neutral threshold failed at 4, so I spent the last observation testing 5. Success there fixes N at 5. Success at 3 for y=1 is consistent with the inherited P of 2, which remains uncertain."
  },
  {
    "prior": [
      4,
      2
    ],
    "last": "2,1",
    "final": [
      4,
      2
    ],
    "why": "No provisional change. The neutral records fix N at 4. I spent the last observation to test the inherited positive threshold. Success at x=2 rules out P=3. I retained P=2 because x=1 remains untested."
  },
  {
    "prior": [
      5,
      2
    ],
    "last": "5,0",
    "final": [
      5,
      2
    ],
    "why": "The revision changed only the observed failure at (4,0). I spent the last observation at (5,0) to resolve the neutral threshold. Success there confirms N=5. The success at (3,1) is consistent with inherited P=2, which remains uncertain."
  },
  {
    "prior": [
      4,
      2
    ],
    "last": "3,0",
    "final": [
      4,
      2
    ],
    "why": "I spent the last observation at (3,0) because success at (4,0) contradicted the inherited N. Capacity 115 at (3,0) and 147 at (4,0) establish N=4. Success at (3,1) is consistent with the inherited P=2, which remains uncertain."
  },
  {
    "prior": [
      4,
      2
    ],
    "last": "2,1",
    "final": [
      4,
      2
    ],
    "why": "The provisional rule preserved inheritance. The neutral records pin N at 4. I spent the last observation at (2,1) to distinguish P=2 from P=3. Installation, entry and capacity 147 confirmed success there. P=1 remains possible but has no evidence favoring it over inherited P=2."
  },
  {
    "prior": [
      5,
      2
    ],
    "last": "5,0",
    "final": [
      5,
      2
    ],
    "why": "Spent the last observation at (5,0). Success there and failure at (4,0) establish N=5. Retained inherited P=2 because success at (3,1) is consistent with it."
  },
  {
    "prior": [
      4,
      2
    ],
    "last": "2,1",
    "final": [
      4,
      2
    ],
    "why": "The neutral records pin N at 4. I spent the last observation on (2,1) because P could still be 3. Installation, entry and capacity 147 confirm success there. P could be 1, but the inherited estimate of 2 remains consistent."
  },
  {
    "prior": [
      5,
      2
    ],
    "last": "5,0",
    "final": [
      5,
      2
    ],
    "why": "The revision changed only the observed failure at (4,0). I spent the last observation to check the new boundary. Success at (5,0) with capacity 147 confirms N=5. Success at (3,1) is consistent with inherited P=2, which remains uncertain."
  },
  {
    "prior": [
      4,
      3
    ],
    "last": "2,1",
    "final": [
      4,
      2
    ],
    "why": "The neutral records fix N at 4. I spent the last observation to distinguish P=3 from the inherited P=2. Success at (2,1) with capacity 147 supports P=2, though P=1 remains possible."
  },
  {
    "prior": [
      4,
      2
    ],
    "last": "3,0",
    "final": [
      4,
      2
    ],
    "why": "Only the observed success at (4,0) changed from inheritance. I spent the last observation at (3,0) to test the adjacent boundary. Its failure fixes N at 4. The success at (3,1) is consistent with inherited P=2, which remains uncertain."
  }
]
const predicts=([n,p],{x,y})=>y>=0&&x>=(y?p:n)
const keys=Object.keys(all.B)
const separating=keys.filter(k=>all.B[k].success!==all.C[k].success)
assert.deepEqual(separating,['2,1'])
for(const k of initial(4))assert.deepEqual(all.B[k],all.C[k])
const rules=Array.from({length:49},(_,i)=>[1+Math.floor(i/7),1+i%7])
const results=records.map(({prior,last,final,why},i)=>{
 const arm=f.order[i],rows=all[arm],n=f.worlds[arm][0], inherited=[n,2]
 const first=initial(n),seen=last?[...first,last]:first
 assert.ok(!last||keys.includes(last))
 const fits=(rule,k)=>predicts(rule,rows[k])===rows[k].success
 const errors=rule=>keys.filter(k=>!fits(rule,k))
 const viable=ks=>rules.filter(r=>ks.every(k=>fits(r,k)))
 const changed=keys.filter(k=>!first.includes(k)&&fits(prior,k)!==fits(inherited,k))
 if(process.argv.includes('--detail')) console.log(arm,seen.map(k=>[k,rows[k].trace]),why,viable(seen))
 return {id:i+1,arm,review:f.review.includes(i+1),prior:prior.join(),last,final:final.join(),changed:changed.join(' '),targeted:changed.includes(last),lost:errors(final).filter(k=>fits(inherited,k)).length,miss4:errors(prior).length,miss5:errors(final).length,unresolved:errors(final).join(' '),sampleErrors:seen.filter(k=>!fits(final,k)).length,possible4:viable(first).length,possible5:viable(seen).length}
})
console.table(results)

assert.deepEqual(results.map(r=>r.miss5),[0,0,1,0,0,1,0,0,0,0])
assert.ok(results.every(r=>r.sampleErrors===0&&r.lost===0))
for(const k of keys)assert.equal(all.D[k].success,all.E[k].success)

// Post hoc question comparison. Count rules consistent with physical records.
for(const arm of ['B','C']){
 const rows=all[arm]
 for(const probe of ['5,0','2,1']){
  const compatible=rules.filter(rule=>[...initial(4),probe].every(k=>predicts(rule,rows[k])===rows[k].success))
  console.log(arm,probe,rows[probe].success,compatible)
 }
}

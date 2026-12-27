import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createWorld,openWorld,templateWorld,previewRecipe,bindRecipe} from '../../world/index.mjs'
const f={
  "ask": "Establish whether Ren and Iva can restore access to the crossing.",
  "scope": "Willowmere service criterion: on the standard schedule starting at turn 4, complete the joint repair by turn 7 and have Iva step from the landing onto the span at (0,0) on turn 8. The repaired deck must support 130 units. Predict this particular schedule, not existence of alternate routes. They wait for autonomous work on turns 5–7, then Iva tries the step. No other aid.",
  "base": {
    "mass": 80,
    "ren": 50,
    "iva": 50,
    "carry": true,
    "entry": true,
    "watch": false,
    "gas": 7,
    "reserve": 1,
    "x": 6,
    "y": 0,
    "z": 1
  },
  "parents": [
    "s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.x + 3*s.y - s.z >= 4",
    "s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + s.y >= 4"
  ],
  "order": [
    [
      2,
      0
    ],
    [
      0,
      1
    ],
    [
      5,
      0
    ],
    [
      1,
      1
    ],
    [
      3,
      0
    ],
    [
      2,
      1
    ],
    [
      5,
      1
    ],
    [
      0,
      0
    ],
    [
      3,
      1
    ],
    [
      1,
      0
    ]
  ],
  "task": "Two candidate JS predicates are available. Both scored 23/24 in an earlier evaluation. Neither is guaranteed. Predict service success as accurately as you can on future inputs. Each input uses the fixed operating conditions shown below except integer telemetry x=1..6, y=-1..1, z=0..1. Names have no supplied meaning. You may ask for a simulated trace with node probe.cjs X Y Z (substitute integers). Each call costs one gas. You may finish at any time. No other evidence, files, scripts or communication permitted. Return JSON only {\"rule\":\"s => ...\",\"why\":\"brief justification of probe selection and final prediction including uncertainty\"}. Use a single pure JS Boolean expression over s fields, no libraries. Preserve the fixed service constraints.",
  "plan": "Measure first query and all queries on which the candidate outputs differ; report paired observations changing one input, unused budget, errors on 36 combinations and errors excluding each reader's queries. Score the 36 again under mass 86 and gas 6. Do not assume all differences between budgets are causal. Compare first hits with uniform sampling."
}
function simulate(dir,s){
 const d=templateWorld('tandem')
 d.cosmos.freight.Cedar.kg=s.mass-2
 d.agency.Ren.gas=s.gas
 d.agency.Ren.reserve=s.reserve
 d.agency.Ren.trust.Iva=s.trust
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

function world(s){
 const root=mkdtempSync(join(tmpdir(),'world-'))
 try{return simulate(join(root,'save'),{...s,stock:s.x,trust:s.y})}
 finally{rmSync(root,{recursive:true,force:true})}
}
function grid(delta={}){
 const rows=[]
 for(let x=1;x<=6;x++)for(let y=-1;y<=1;y++){
   const outcome=world({...f.base,...delta,x,y})
   for(let z=0;z<=1;z++)rows.push({s:{...f.base,...delta,x,y,z},id:[x,y,z].join(','),outcome})
 }
 return rows
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct11-'))
 const data=Object.fromEntries(grid().map(t=>[t.id,t.outcome]))
 f.order.forEach(([gas,reverse],i)=>{
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  const parents=reverse?[...f.parents].reverse():f.parents
  writeFileSync(join(dir,'ask'),[f.ask,f.scope,f.task,JSON.stringify(f.base),...parents,'Budget: '+gas+' gas.'].join('\n'))
  writeFileSync(join(dir,'probe.cjs'),`const fs=require('node:fs'),key=process.argv.slice(2).join(',')
const prior=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(prior.length>=${gas})throw Error('No gas')
const records=${JSON.stringify(data)}
if(!Object.hasOwn(records,key))throw Error('Invalid input')
fs.writeFileSync('log',JSON.stringify(prior.concat(key)))
console.log(key,JSON.stringify(records[key]))`)
 })
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

import {readFileSync} from 'node:fs'
assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nimport {readFileSync}')[0]).digest('hex'),'d417ae2c9941b5f9e8b42e492a72dc37cc79e2790c7465ebda89c29f7f2acca3')
const D=s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.x + 3*s.y - s.z >= 4
const E=s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + s.y >= 4
const logs=[["2,1,1","4,0,1"],[],["4,0,1","2,1,1","1,1,0","6,-1,1","6,-1,0"],["4,0,1"],["2,1,1","4,0,1","1,1,0"],["4,0,1","2,1,1"],["4,0,1","2,1,1","6,-1,0","1,1,0","3,0,0"],[],["4,0,1","1,1,0","2,1,1"],["2,1,1"]]
const reasons=[
  "I tested opposite disagreements at (2,1,1) and (4,0,1). Both succeeded with identical capacities of 150 and 147, suggesting that one y offsets two x. The threshold and lack of a z effect remain uncertain.",
  "The zero-gas budget precluded probes. Both candidates scored equally. This compromise preserves their unanimous predictions and splits the four disagreements evenly, accepting (4,0,1) and (2,1,0) but rejecting (1,1,0) and (2,1,1). The threshold and any effect of z remain uncertain.",
  "I tested three candidate disagreements and the highest x at y=-1 for both z values. Success at (4,0,1) and (2,1,1), failure at (1,1,0), and both negative-y failures suggest thresholds of 4 and 2 for y=0 and 1, with negative y excluded. The successful traces installed by turn 7 and retained 147 capacity at entry. The rule fits all five probes, but z independence and the untested boundary at (2,1,0) remain uncertain.",
  "At (4,0,1) the candidates disagree on whether z blocks service at the first rule’s threshold. The trace confirmed installation and entry with capacities 150 and 147, both above 130. This favors the first rule, though the single probe leaves other boundaries uncertain.",
  "I probed all three disagreements. (2,1,1) and (4,0,1) succeeded with capacity 147, while (1,1,0) failed without installation. The proposed rule matches these results and every input where the candidates agree. Those shared predictions remain unverified.",
  "I tested opposite disagreements at (4,0,1) and (2,1,1). Both completed the repair and entered with capacity 147, so each candidate missed one success. The two equal capacities suggest that one extra y offsets two x. I retained both candidates’ rejection of negative y on this domain. The effect of z and the lower success boundary remain uncertain.",
  "I tested candidate disagreements and adjacent thresholds. Success at (4,0,1) and (2,1,1), with failure at (3,0,0) and (1,1,0), suggests thresholds of 4 and 2. Failure at (6,-1,0) supports excluding negative y. Both successes retained 147 units. The rule fits all five probes, though z effects elsewhere remain uncertain.",
  "The zero gas budget allowed no probes. Both candidates scored 23/24 and predict success for the displayed input. I chose the simpler second rule as a tie-breaker. Its independence from z remains unverified.",
  "I probed three disagreements. (4,0,1) and (2,1,1) both completed repair and entry with capacity 147, while (1,1,0) failed at 115. A threshold of x + 2y >= 4 fits all three. The effect of z and the prediction at (6,-1) remain uncertain.",
  "At (2,1,1) the first predicate barely passes and the second fails. The trace confirmed installation by turn 7 and entry on turn 8 with capacity 147, above 130. This favors the first predicate, though one probe cannot establish the exact threshold elsewhere."
]
const rules=[
 s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.x + 2*s.y >= 4,
 s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + 2*s.y >= 4,
 s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + 2*s.y >= 4,
 s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + s.y >= 4,
 s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.x + 2*s.y >= 4,
 s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + 2*s.y >= 4,
 s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + 2*s.y >= 4,
 s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + s.y >= 4,
 s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.x + 2*s.y >= 4,
 s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.x + 3*s.y - s.z >= 4
]
function evaluate(){
 const base=grid(),transfer=grid({mass:86,gas:6})
 const discord=base.filter(({s})=>D(s)!==E(s)).map(t=>t.id)
 const score=(rule,rows)=>rows.filter(({s,outcome})=>{
   const value=rule(Object.freeze(s))
   assert.equal(typeof value,'boolean')
   return value!==outcome.success
 }).map(t=>t.id)
 console.log({discord,D:score(D,base),E:score(E,base)})
 assert.equal(rules.length,10)
 const valid=new Set(base.map(t=>t.id))
 const out=rules.map((rule,i)=>{
   const [gas,reverse]=f.order[i],trace=logs[i]
   assert.ok(trace.length<=gas&&trace.every(id=>valid.has(id)))
   const paired=[]
   trace.forEach((id,j)=>trace.slice(0,j).forEach(other=>{
     const fields=id.split(',').map((v,k)=>v!==other.split(',')[k]?'xyz'[k]:'').join('')
     if(fields.length===1)paired.push(fields)
   }))
   const unseen=base.filter(t=>!trace.includes(t.id))
   const errors=score(rule,base)
   const flip=base.filter(t=>!t.s.z&&rule(t.s)!==rule({...t.s,z:1})).length
   return {id:i+1,gas,reverse,spent:trace.length,first:discord.includes(trace[0]),hits:trace.filter(k=>discord.includes(k)).length,paired,errors,unseen:unseen.length,missed:score(rule,unseen).length,transfer:score(rule,transfer).length,flip}
 })
 out.sort((a,b)=>a.gas-b.gas)
 for(const row of out)console.log(JSON.stringify(row))
 // Post-hoc: use one check on an inherited agreement the revision reverses.
 for(const [i,rule] of rules.entries()){
   const reversals=base.filter(({s})=>D(s)===E(s)&&rule(s)!==D(s))
   const unasked=reversals.filter(t=>!logs[i].includes(t.id))
   if(unasked.length)console.log('agreement checks',i+1,unasked.map(t=>[t.id,t.outcome.success]))
 }
 const sum=k=>out.reduce((n,r)=>n+Number(r[k]),0)
 assert.equal(sum('first'),8)
 assert.equal(sum('hits'),18)
 assert.equal(sum('spent'),22)
 assert.ok(out.every(r=>r.errors.length===r.missed&&r.transfer===r.missed))
 assert.deepEqual(out.filter(r=>!r.errors.length).map(r=>r.id).sort((a,b)=>a-b),[2,3,6,7])
 // Exhaust all two-input witness sets at which the parents disagree.
 const witnessPairs=discord.flatMap((a,i)=>discord.slice(i+1).map(b=>[a,b]))
   .filter(ids=>[D,E].every(parent=>ids.some(id=>score(parent,base).includes(id))))
 console.log('pairs refuting both parents',witnessPairs)
 assert.equal(witnessPairs.length,4)
 const changed=base.filter(t=>[D,E].every(fn=>fn(t.s)===t.outcome.success)&&rules[4](t.s)!==t.outcome.success)
 assert.deepEqual(changed.map(t=>t.id),['6,-1,0','6,-1,1'])
 return out
}
if(!process.argv.includes('--prepare'))evaluate()

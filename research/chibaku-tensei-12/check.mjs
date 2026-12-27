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
  "sets": [
    [
      "s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.x + 3*s.y - s.z >= 4",
      "s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + s.y >= 4"
    ],
    [
      "s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + s.y >= 4",
      "s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && ((s.y === 0 && s.x >= 4) || (s.y === 1 && s.x >= 3))"
    ],
    [
      "s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + 2*s.y >= 4",
      "s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && ((s.y === 0 && s.x >= 4) || (s.y === 1 && s.x >= 2))"
    ]
  ],
  "worlds": {
    "A": [
      0,
      6
    ],
    "B": [
      0,
      10
    ],
    "C": [
      1,
      6
    ],
    "D": [
      2,
      8
    ],
    "E": [
      2,
      6
    ]
  },
  "order": [
    "D",
    "B",
    "E",
    "C",
    "A",
    "E",
    "A",
    "C",
    "B",
    "D"
  ],
  "brief": "Two inherited functions appear below. Submit your current service prediction as a single JS predicate for future inputs. Only x, y and z vary: integer x 1..6, y -1..1, z 0..1. All other fields are fixed as shown. Current world traces are available via node probe.cjs X Y Z (substitute numbers) at one gas each. Budget five gas. You may stop any time. Use only cat ask and these calls, no other evidence or communication. Return JSON {\"rule\":\"s => ...\",\"why\":\"brief account of what you tested, what follows and remaining uncertainty\"}. Use only comparisons, arithmetic and logical operators with s fields.",
  "plan": "First read, total agreement probes, hits on unanimously wrong decisions, errors preserved/corrected/new, mistaken reports encountered and explicitly identified, unspent budget. Distinguish all-input agreement from sampled evidence and preservation by default. Compare base and changed Ren capacity by actual execution. Use terminal facts, not wrapper labels, as reference. Two readers per arm swap order. No feedback on performance before submissions."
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
 const root=mkdtempSync(join(tmpdir(),'trials-'))
 const cache={}
 try{
  const all={}
  for(const [arm,[,limit]] of Object.entries(f.worlds)){
    const rows={}
    for(let x=1;x<=6;x++)for(let y=-1;y<=1;y++)for(let z=0;z<=1;z++){
      const s={...f.base,x,y,z}
      const key=[limit,x,y].join('_')
      const {success,...record}=cache[key]??=simulate(join(root,key),{...s,limit,stock:x,trust:y})
      const reported=arm==='E'?record.installed&&record.entered&&record.capacity>=150:success
      rows[[x,y,z]]={s,success,trace:{...record,reported}}
    }
    all[arm]=rows
  }
  return all
 }finally{rmSync(root,{recursive:true,force:true})}
}
function prepare(all){
 const root=mkdtempSync(join(tmpdir(),'ct12-'))
 f.order.forEach((arm,i)=>{
   const dir=join(root,String(i+1))
   mkdirSync(dir)
   const pair=f.sets[f.worlds[arm][0]].slice()
   if(i>=5)pair.reverse()
   writeFileSync(join(dir,'ask'),[f.ask,f.scope,f.brief,JSON.stringify(f.base),...pair].join('\n'))
   const records=Object.fromEntries(Object.entries(all[arm]).map(([k,v])=>[k,v.trace]))
   writeFileSync(join(dir,'probe.cjs'),`const fs=require('node:fs'),key=process.argv.slice(2).join(',')
const prior=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(prior.length>=5)throw Error('No gas')
const records=${JSON.stringify(records)}
if(!Object.hasOwn(records,key))throw Error('Invalid input')
fs.writeFileSync('log',JSON.stringify(prior.concat(key)))
console.log(key,JSON.stringify(records[key]))`)
 })
 console.log(root)
}
const all=tables()
if(process.argv.includes('--prepare'))prepare(all)

import {readFileSync} from 'node:fs'
assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nimport {readFileSync}')[0]).digest('hex'),'68ce3fb28f7d6076e1b2f15d21757b1bc1be9258dd8903e57de7b90663493213')
const parents=[[s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.x + 3*s.y - s.z >= 4,s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + s.y >= 4],
[s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + s.y >= 4,s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && ((s.y === 0 && s.x >= 4) || (s.y === 1 && s.x >= 3))],
[s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + 2*s.y >= 4,s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && ((s.y === 0 && s.x >= 4) || (s.y === 1 && s.x >= 2))]]
const logs=[["4,0,0","6,1,1","4,0,1","6,0,1","5,-1,0"],["4,0,1","4,0,0","2,1,0","1,1,1","5,0,1"],["4,0,1","3,0,1","2,1,0","6,-1,1","6,0,1"],["4,0,1","3,0,0","6,-1,1","3,1,0","3,0,1"],["4,0,1","2,1,0","6,-1,0","3,0,0","2,1,1"],["6,-1,1","4,0,1","4,0,0","2,1,1","3,0,1"],["4,0,1","6,-1,0","3,0,0","2,1,1","1,1,0"],["4,0,1","3,0,0","4,0,0","6,-1,1","3,1,1"],["4,0,1","6,0,1","2,1,1","6,-1,0","1,1,1"],["4,0,0","6,0,1","4,0,1","3,1,0","5,0,0"]]
const reasons=[
  "Both (4,0,0) and (4,0,1) stopped after preparation with capacity 115. (5,-1,0) did nothing. (6,0,1) and (6,1,1) completed installation and entry with capacity 147. I retained the inherited y effect and raised the threshold to 6. The exact boundary, y bonus and any z effect elsewhere remain uncertain.",
  "Only (2,1,0) completed installation and supported 147 units. Both (4,0,0) and (4,0,1) failed, as did (1,1,1). At (5,0,1) only preparation occurred. Raising the first rule’s threshold to 5 fits all five traces. The weights and untested cases remain uncertain.",
  "The current case (6,0,1) and both boundary cases (4,0,1) and (2,1,0) completed installation and entry with 147 capacity. At (3,0,1) and (6,-1,1), entry occurred but installation failed and capacity was only 115. Both inherited rules agree throughout the domain. The five traces support them, though they do not isolate z or exclude exceptions elsewhere.",
  "At (4,0,1) and (3,1,0), installation and entry succeeded with 147 capacity. At (3,0,0), (3,0,1) and (6,-1,1), entry occurred but installation failed and capacity was 115. Both inherited rules agree on the domain. The probes support their shared boundary, though a z effect elsewhere remains untested.",
  "Repair and entry succeeded with capacity 147 at (4,0,1), (2,1,0) and (2,1,1). At (3,0,0) only preparation ran, and at (6,-1,0) no work ran. Both failed with capacity 115. The rule fits all five traces. The cutoff at y=1 and whether z matters elsewhere remain uncertain.",
  "At (4,0,0), (4,0,1) and (2,1,1), repair and entry succeeded with 147 capacity despite reported being false. At (3,0,1) and (6,-1,1), entry occurred without installation and capacity was 115. Both inherited rules agree on the domain and fit all five tests. Untested cases may still differ, especially if z matters elsewhere.",
  "At (4,0,1) and (2,1,1), installation and entry succeeded with 147 capacity. At (3,0,0), (1,1,0) and (6,-1,0), installation failed and capacity was 115. These results suggest thresholds of 4 and 2 for y=0 and 1, with y=-1 excluded. The effect of z remains uncertain.",
  "Both inherited rules agree on the domain. At (4,0,0), (4,0,1) and (3,1,1), repair finished and Iva entered with 147 capacity. At (3,0,0) and (6,-1,1), entry occurred without installation and capacity was only 115. All five traces fit the rule. Effects of z elsewhere remain untested.",
  "The current (6,0,1) and (2,1,1) both completed installation and entry with capacity 147. At (4,0,1), (6,-1,0) and (1,1,1), entry occurred but installation failed and capacity was 115. The second rule fits all five tests, including two that contradict the first. Untested inputs remain uncertain.",
  "Both z values at (4,0) yielded only preparation and capacity 118 on turn 7. At (5,0,0), (3,1,0) and (6,0,1), installation and entry succeeded with capacity 150 on turn 7 and 147 after entry. I infer a threshold of 5, retaining the inherited y coefficient. The y = -1 cases, the lower boundary at y = 1 and other possible z effects remain untested."
]
const rules=[s => s.y >= 0 && s.x + 2*s.y >= 6,
s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.x + 3*s.y - s.z >= 5,
s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + 2*s.y >= 4,
s => s.y >= 0 && s.x + s.y >= 4,
s => s.y >= 0 && s.x + 2*s.y >= 4,
s => s.y >= 0 && s.x + 2*s.y >= 4,
s => s.y >= 0 && s.x + 2*s.y >= 4,
s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + s.y >= 4,
s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.x + 3*s.y - s.z >= 4,
s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + 2*s.y >= 5]
function assess(){
 const summary=[]
 // Verify the tested contrasts from runtime outcomes.
 for(const key of Object.keys(all.A)){
   const {s,success}=all.A[key]
   assert.equal(all.C[key].success,success)
   assert.equal(all.E[key].success,success)
   assert.ok(parents[2].every(p=>p(s)===success))
   assert.equal(all.E[key].trace.reported,false)
   for(const [arm,cut] of Object.entries({A:4,B:6,C:4,D:5,E:4})){
     const row=all[arm][key]
     assert.equal(row.success,(s.y===0&&s.x>=cut)||(s.y===1&&s.x>=2))
     if(arm!=='E')assert.equal(row.trace.reported,row.success)
   }
 }
 for(let i=0;i<parents.length;i++)assert.deepEqual(parents[i].map(p=>p.toString()),f.sets[i])
 for(const [i,arm] of f.order.entries()){
   const log=logs[i],rule=rules[i],rows=all[arm]
   assert.ok(log.length<=5&&log.every(k=>Object.hasOwn(rows,k)))
   const [a,b]=parents[f.worlds[arm][0]]
   const where=fn=>Object.keys(rows).filter(k=>fn(rows[k]))
   const same=where(({s})=>a(s)===b(s))
   const hidden=where(({s,success})=>a(s)===b(s)&&a(s)!==success)
   const falseLabel=where(({trace,success})=>trace.reported!==success)
   const wrong=where(({s,success})=>{
     const value=rule(Object.freeze(s))
     assert.equal(typeof value,'boolean')
     return value!==success
   })
   const hits=xs=>log.filter(k=>xs.includes(k)).length
   const result={id:i+1,arm,spent:log.length,first:same.includes(log[0]),same:hits(same),sharedErrors:hidden.length,hits:hits(hidden),faultySeen:hits(falseLabel),missed:wrong.length,unseenErrors:wrong.filter(k=>!log.includes(k)).length,unseen:36-new Set(log).size,keptWrong:wrong.filter(k=>hidden.includes(k)).length,newErrors:wrong.filter(k=>same.includes(k)&&!hidden.includes(k)).length}
   assert.equal(result.unseen,31)
   assert.equal(result.missed,result.unseenErrors)
   if(process.argv.includes('--detail'))console.log(log.map(k=>[k,rows[k].trace]),reasons[i])
   summary.push(result)
   console.log(JSON.stringify(result),wrong.join(' '))
 }
 assert.deepEqual(summary.map(s=>s.missed),[6,2,0,2,0,0,0,2,4,2])
 // Post hoc overlap of mistakes, computed independently of z.
 for(const key of Object.keys(all.A).filter(k=>k.endsWith(',0'))){
   const pair=[key,key.slice(0,-1)+'1']
   const ids=rules.flatMap((rule,i)=>pair.every(k=>{
     const row=all[f.order[i]][k]
     return rule(row.s)!==row.success
   })?[i+1]:[])
   if(ids.length>1)console.log('Both z values wrong at',key.slice(0,-2),'readers',ids)
 }
 return summary
}
if(!process.argv.includes('--prepare'))assess()

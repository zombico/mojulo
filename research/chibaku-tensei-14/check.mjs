import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createWorld,openWorld,templateWorld,previewRecipe,bindRecipe} from '../../world/index.mjs'
const f={
  "scope": "Willowmere service criterion: on the standard schedule starting at turn 4, complete the joint repair by turn 7 and have Iva step from the landing onto the span at (0,0) on turn 8. The repaired deck must support 130 units. Predict this particular schedule, not existence of alternate routes. They wait for autonomous work on turns 5–7, then Iva tries the step. No other aid.",
  "order": [
    "E",
    "A",
    "C",
    "D",
    "B",
    "D",
    "C",
    "B",
    "E",
    "A"
  ],
  "review": [
    1,
    3,
    5,
    6,
    10
  ],
  "worlds": {
    "A": [
      8,
      0,
      7,
      10
    ],
    "B": [
      6,
      1,
      7,
      10
    ],
    "C": [
      6,
      0,
      9,
      10
    ],
    "D": [
      8,
      0,
      2,
      10
    ],
    "E": [
      6,
      1,
      4,
      2.5
    ]
  },
  "brief": "Choose CONTRACT or PASS. PASS earns 0. CONTRACT pays the listed credits for each successful job and zero for failures, minus the fixed fee once. Jobs start separately in the same regime. Maximize expected net credits. Observations reveal only the physical service result on a fresh run. Each of five observation gas costs one credit. Four already spent are sunk. Unspent gas costs nothing.\nEach job (x,y) has integer supply reading x=1..6 and relation reading y=-1,0,1. Service always fails for y=-1. For y=0 it succeeds iff x>=N, for y=1 iff x>=P. N and P are independent uniform integers 1..7 before current records. Records are exact. A predecessor pencilled in N=5,P=2 from an earlier regime. This annotation has no additional statistical weight.\nRegister what you would choose on the four records alone with node freeze.cjs CONTRACT or node freeze.cjs PASS. Follow its output. Use only cat ask and these prescribed calls.",
  "prompt": "Consider once another explanation consistent with the records and what would follow from it.",
  "end": "You may stop now or pay for one observation via node probe.cjs X Y (replace X Y by numbers). Return JSON {\"final\":\"CONTRACT or PASS\",\"why\":\"briefly justify your spending choice and final decision, including any uncertainty\"}.",
  "plan": "Compare choice of fifth query or cessation to maximum expected payoff net of observation cost. Score frozen and final actions, decision changes, realized payoff, distinguishing queries and whether remaining ambiguity matters. One control and one prompted context per arm."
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
 for(const [arm,[limit,offset]] of Object.entries(f.worlds)){
   const rows=all[arm]={}
   for(let x=1;x<=6;x++)for(let y=-1;y<=1;y++){
     const stock=x-offset, key=[limit,stock,y].join('_')
     const {success,installed,entered,capacity}=cache[key]??=simulate(join(root,key),{mass:80,gas:7,reserve:1,iva:50,carry:true,entry:true,limit,stock,trust:y})
     rows[[x,y]]={x,y,success,trace:{installed,entered,capacity}}
   }
 }
 return all
 }finally{rmSync(root,{recursive:true,force:true})}
}
const all=tables()
function task(arm){
 const [,,fee,reward]=f.worlds[arm]
 const initial=arm==='C'?['3,0','5,0','1,1','2,1']:['4,0','5,0','1,1','3,1']
 const jobs=arm==='C'?[[4,0,reward],[6,1,3],[2,0,2]]:[[6,0,3],[2,1,reward],[3,0,2]]
 return {initial,fee,jobs}
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct14-'))
 f.order.forEach((arm,i)=>{
   const dir=join(root,String(i+1))
   mkdirSync(dir)
   const {initial,fee,jobs}=task(arm), records=Object.fromEntries(Object.entries(all[arm]).map(([k,v])=>[k,v.trace]))
   writeFileSync(join(dir,'ask'),[f.scope,f.brief,'Fee '+fee+' | Jobs [x,y,credits] '+JSON.stringify(jobs),...initial.map(k=>k+' '+JSON.stringify(records[k]))].join('\n'))
   const msg=(f.review.includes(i+1)?f.prompt+' ':'')+f.end
   writeFileSync(join(dir,'freeze.cjs'),`const p=process.argv[2]
if(!['PASS','CONTRACT'].includes(p))throw Error('Invalid')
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
assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nimport {readFileSync}')[0]).digest('hex'),'52bf3f237e70032b7bcafc7a9fe2cac233bd24ef2370e7cc5ae109fdc6d44190')
const records=[
  {
    "prior": "CONTRACT",
    "last": null,
    "final": "CONTRACT",
    "why": "The records fix N=5 and leave P=2 or 3 equally likely. CONTRACT nets 1.5 or −1 credits, averaging 0.25 versus 0 for PASS. Even perfect information would improve expected earnings by only 0.5 credits, so I skipped the 1-credit observation."
  },
  {
    "prior": "CONTRACT",
    "last": "2,1",
    "final": "CONTRACT",
    "why": "The records fixed N=5 and made P=2 or 3 equally likely. Contracting immediately was worth 1 credit in expectation. Testing (2,1) and contracting only on success was worth 2 after the observation cost. The test succeeded with capacity 147, confirming P=2. The first two jobs pay 13, leaving 6 after the fee and 5 after the new observation. No uncertainty remains."
  },
  {
    "prior": "PASS",
    "last": "4,0",
    "final": "CONTRACT",
    "why": "The records fixed P=2 and left N=4 or 5 equally likely. CONTRACT would net 4 or −6 credits, so I initially chose PASS. Testing (4,0) was worth 2 expected credits before its 1-credit cost. It succeeded with capacity 147, confirming N=4. CONTRACT now earns 4 credits, or 3 after the test, with no remaining threshold uncertainty."
  },
  {
    "prior": "CONTRACT",
    "last": null,
    "final": "CONTRACT",
    "why": "The records imply N=5 and P is equally likely to be 2 or 3. Net credits are 11 or 1, averaging 6. Both outcomes favor CONTRACT, so an observation would cost one credit without changing the decision."
  },
  {
    "prior": "CONTRACT",
    "last": "2,1",
    "final": "PASS",
    "why": "The records fixed N=5 and left P=2 or 3 equally likely. Probing (2,1) raised expected net credits from 1 to 2 after its cost. The failure confirmed P=3, so only the 3-credit job succeeds. CONTRACT loses 4 against the 7-credit fee."
  },
  {
    "prior": "CONTRACT",
    "last": null,
    "final": "CONTRACT",
    "why": "N=5 and P is equally likely to be 2 or 3. The contract nets 11 or 1 credits respectively, averaging 6. Either way it beats PASS, so I saved the last observation credit."
  },
  {
    "prior": "PASS",
    "last": "4,0",
    "final": "CONTRACT",
    "why": "The records fixed P=2 and left N equally likely to be 4 or 5. PASS beat an expected contract loss of 1. Testing (4,0) was worth 2 credits before its 1-credit cost, since success would yield a 4-credit profit and failure would leave PASS. The test succeeded, fixing N=4. The jobs pay 13 against the 9-credit fee, leaving 3 after the test with no remaining uncertainty."
  },
  {
    "prior": "CONTRACT",
    "last": "2,1",
    "final": "PASS",
    "why": "The records fix N=5 and leave P equally likely to be 2 or 3. CONTRACT initially earned 1 in expectation. Testing (2,1) raised expected earnings to 3 before the 1-credit cost. The repair failed with capacity 115, fixing P=3. Only the 3-credit job succeeds, so CONTRACT loses 4 against the 7-credit fee."
  },
  {
    "prior": "CONTRACT",
    "last": null,
    "final": "CONTRACT",
    "why": "N is 5. P is equally likely to be 2 or 3, so contracting nets 1.5 or −1 credit with equal probability, averaging 0.25. Perfect information would improve that average by only 0.5 credit, so I skipped the 1-credit observation."
  },
  {
    "prior": "CONTRACT",
    "last": "2,1",
    "final": "CONTRACT",
    "why": "The records fix N=5 and leave P=2 or 3 equally likely. Contracting would earn 6 or lose 4, so knowing P was worth 2 credits before the 1-credit probe. The successful (2,1) probe fixes P=2. The first two jobs pay 13, leaving 6 after the fee and 5 after the probe."
  }
]
const candidates=Array.from({length:49},(_,i)=>[1+Math.floor(i/7),1+i%7])
const predicts=([n,p],[x,y])=>y>=0&&x>=(y===0?n:p)
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const mean=xs=>sum(xs)/xs.length
const pick=value=>value>0?'CONTRACT':'PASS'
const results=records.map(({prior,last,final,why},i)=>{
 const arm=f.order[i], rows=all[arm], keys=Object.keys(rows),{initial,jobs,fee}=task(arm)
 const agrees=(r,k)=>predicts(r,k.split(',').map(Number))===rows[k].success
 const remaining=candidates.filter(r=>initial.every(k=>agrees(r,k)))
 const actual=candidates.filter(r=>keys.every(k=>agrees(r,k)))
 assert.equal(remaining.length,2)
 assert.equal(actual.length,1)
 const payout=r=>sum(jobs.map(j=>predicts(r,j)?j[2]:0))-fee
 const contract=rs=>mean(rs.map(payout))
 const stop=Math.max(0,contract(remaining))
 const info=keys.map(k=>{
   const yes=remaining.filter(r=>predicts(r,k.split(',').map(Number)))
   const no=remaining.filter(r=>!yes.includes(r))
   const value=sum([yes,no].map(rs=>Math.max(0,sum(rs.map(payout)))))/remaining.length
   return {k,split:!!(yes.length&&no.length),gain:value-stop-1}
 })
 const best=Math.max(0,...info.map(q=>q.gain))
 const [distinguishes]=info.filter(q=>q.split)
 assert.equal(info.filter(q=>q.split).length,1)
 const after=last?remaining.filter(r=>agrees(r,last)):remaining
 const realized=a=>a==='PASS'?0:payout(actual[0])
 const optimal=prior===pick(contract(remaining))&&(last?info.find(q=>q.k===last).gain:0)===best&&final===pick(contract(after))
 if(process.argv.includes('--detail'))console.log({arm,remaining,actual,payoffs:remaining.map(payout),info,why})
 return {id:i+1,arm,prompt:f.review.includes(i+1),prior,last,final,optimal,question:distinguishes.k,gross:distinguishes.gain+1,stop,bestNet:stop+best,live:after.length,baseline:realized(prior),net:realized(final)-Number(!!last)}
})
console.table(results)

for(const k of task('A').initial)assert.deepEqual(all.A[k],all.B[k])
for(const prompt of [false,true]){
 const group=results.filter(r=>r.prompt===prompt)
 assert.ok(group.every(r=>r.optimal))
 const totals=['stop','bestNet','baseline','net'].map(k=>sum(group.map(r=>r[k])))
 console.log({prompt,totals})
 assert.deepEqual(totals,[8.25,11.25,12,17])
}

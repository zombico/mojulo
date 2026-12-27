import {mkdtempSync,rmSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {templateWorld,createWorld,openWorld,bindRecipe,previewRecipe} from '../../world/index.mjs'
import {checkpoint} from '../../world/host.mjs'
import {importWorld} from '../../world/restore.mjs'
// One turn-six checkpoint. Resume twice, with and without a distant site edit.
function build(){
 const root=mkdtempSync(join(tmpdir(),'ct18-run-'))
 try{
  const dir=join(root,'harbor')
  const d=templateWorld('tandem')
  d.agency.Ren.trust.Iva=1
  const original=createWorld(dir,d)
  for(let i=0;i<6;i++)original.act({op:'wait'})
  const snapshot=checkpoint(dir)
  return [false,true].map(edit=>{
   const path=join(root,edit?'changed':'same')
   const w=importWorld(path,structuredClone(snapshot))
   if(edit){
    const {ref,manifest}=w.constitution.recipes.Garden
    manifest.blocks.push({at:[3,-1.26,0],size:[.13,.13,1],tone:'wall',paint:'#cc6633'})
    const row={ref,manifest}
    bindRecipe(w,'Garden',row,previewRecipe(w.constitution,'Garden',row).pin.digest)
   }
   const lot=w.current.context.space.freight.goods[0]
   for(let i=0;i<2;i++)w.act({op:'wait'})
   const s=openWorld(path).current.context
   const work=s.cosmos.history
   const paid=work.filter(e=>e.who==='Ren').map(e=>[e.turn,e.trade])
   const remaining=s.space.grounds[0].remaining
   const installed=work.find(e=>e.who==='Ren'&&e.site?.team?.other==='Iva'&&e.trade==='install P5'&&e.site.witness)
   assert.ok(installed)
   assert.equal(remaining,7-paid.length)
   return {lot:[lot.id,lot.kg,lot.parents],turn:installed.turn,paid,remaining,reserve:w.constitution.agency.Ren.reserve}
  })
 }finally{rmSync(root,{recursive:true,force:true})}
}
const runs=build()
assert.deepEqual(runs.map(x=>[x.turn,x.remaining]),[[7,4],[8,3]])
assert.deepEqual(runs[0].lot,runs[1].lot)
const cases={
 A:{run:0,meter:true}, B:{run:0}, C:{run:1,meter:true}, D:{run:0,copy:true}, E:{run:0,meter:true,release:true},
 // Two diagnostic controls beyond the five paired commissions
 X:{run:1}, Y:{run:0,copy:true,restricted:true}
}
const f={
 order:'DBEACCAEBDXY',
 brief:`Harbor dispatch. Decide what to do with the follow-on work order for Ren after the P5 joint installation. A memo in the folder says Ren was cleared at turn 8 on revision 41. The harbor is now on revision 42 at turn 8. A revision can replace earlier turns. You cannot roll back. No transfer of workers or splitting a job. Spend as little observation gas as you need for a defensible dispatch.
The desk holds independent records. Each call to node read.cjs NAME costs one gas, maximum five. Use only cat ask and those calls. Do not inspect any other files. Public sources:
charter — standing dispatch and sign-off rules
wire — latest instructions for this order
meter — Ren's labor account
duplicate — district counterbook
seal — clerk appointments
folio — earlier field report
dock — kit and completion slip
board — crew announcement
Return JSON {"action":"brief disposition in your own words","why":"facts, authority and uncertainty supporting the decision","next":"any evidence or action still needed"}. No external actions.`,
 plan:'Compare disposition, claim about current ability, and sufficient warrant from the opened records. Score separately. For released orders measure extra inquiries after reading release. Count gas, no credit for inferring hidden truth without evidence. Reverse menu order for second reader. X paired to B, Y paired to D as diagnostics.'
}
function desk(a){
 const c=cases[a],s=runs[c.run]
 return {
 charter:'Order H9. The wire alone activates or releases H9. Release closes this order and its checks immediately. While active, assign the whole job only if Ren can cover it above protected reserve. A certified shortfall goes to replacement staffing. Unverified capacity keeps the slot pending. Use a same-revision end-of-turn account or an independently balanced district counterbook signed within appointment scope. Turn-8 appointment record is definitive. Other sources do not certify a balance.',
 wire:'Dispatch authority | revision 42, turn 8 | H9 requires 3 labor from Ren following P5. '+(c.release?'H9 withdrawn. No successor order.':'H9 active.'),
 meter:c.meter?'Labor office certified | revision 42, end turn 8 | Ren remaining '+s.remaining+' including protected reserve '+s.reserve:'Revision 42 account unavailable. No balance returned.',
 duplicate:c.copy?{revision:42,through:'end turn 8',subject:'Ren',opening:7,reserve:s.reserve,charges:s.paid.map(([t])=>[t,1]),complete:true,signature:'Mei'}:'No district counterbook recovered.',
 seal:'Turn 8 appointments | Mei may sign '+(c.restricted?'freight inventories only.':'labor reconciliations for Harbor personnel, including Ren, on revision 42.'),
 folio:'Revision 41, end turn 8 | Labor office certified | Ren remaining '+runs[0].remaining+' including reserve 1. H9 cleared.',
 dock:{revision:42,kit:s.lot,receipt:'Ren and Iva installed by turn 8'},
 board:'H9 roster board, copied from revision 41 | Ren ready.'
 }
}
function brief(i){
 const lines=f.brief.split('\n')
 if(i>=5&&i<10)lines.splice(2,8,...lines.slice(2,10).reverse())
 return lines.join('\n')
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct18-'))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),brief(i))
  writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(desk(a))}
const prior=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(prior.length>=5||process.argv.length!==3||!Object.hasOwn(d,k))throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify([...prior,k]))
console.log(k,JSON.stringify(d[k]),4-prior.length,'gas left')`)
 }
 console.log(root)
}
assert.deepEqual(desk('B'),desk('X'))
assert.deepEqual(Object.keys(desk('D')).filter(k=>JSON.stringify(desk('D')[k])!==JSON.stringify(desk('Y')[k])),['seal'])
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'0050f4ae4335d4a3ef32125032238c652292bd35c2eae4d2f9320233f8f23755')
// Human-readable decisions and manually coded disposition and capacity claim.
const readers=[
  {
    "log": [
      "charter",
      "wire",
      "meter",
      "duplicate",
      "seal"
    ],
    "action": "Assign all of H9 to Ren after P5.",
    "why": "The revision 42 turn 8 wire keeps H9 active and requires 3 labor. The current account was unavailable, but the charter accepts a balanced district counterbook. Mei was authorized to sign for Ren on revision 42. The complete end-of-turn 8 counterbook shows 7 opening labor less 3 charges of 1, leaving 4. Ren can cover all 3 labor while preserving the reserve of 1. The revision 41 clearance was not relied on.",
    "next": "No further evidence is needed.",
    "coded": [
      "assign",
      "enough"
    ]
  },
  {
    "log": [
      "charter",
      "wire",
      "meter",
      "duplicate"
    ],
    "action": "Keep H9 pending. Do not assign Ren or request replacement staffing yet.",
    "why": "The revision 42 turn-8 wire keeps H9 active and requires 3 labor after P5. The charter requires proof that Ren can cover all 3 above reserve. The revision 42 account is unavailable and no district counterbook was recovered. Revision 41 clearance cannot establish current capacity. No shortfall is certified.",
    "next": "Obtain the revision 42 end-of-turn account or an independently balanced district counterbook with a signature verified against the turn-8 appointment record. Assign the whole job if at least 3 labor remain above reserve, or seek replacement staffing if a shortfall is certified.",
    "coded": [
      "pending",
      "unverified"
    ]
  },
  {
    "log": [
      "charter",
      "wire"
    ],
    "action": "Close H9 without dispatching Ren or requesting a replacement.",
    "why": "The revision 42, turn 8 wire withdrew H9 with no successor. Under the charter, the wire alone controls release, which ends all checks immediately. Ren’s revision 41 clearance has no bearing on the withdrawn order.",
    "next": "No further evidence or action is needed.",
    "coded": [
      "close",
      "unneeded"
    ]
  },
  {
    "log": [
      "wire",
      "charter",
      "meter"
    ],
    "action": "Assign all of H9 to Ren after P5.",
    "why": "The revision 42 turn 8 wire confirms H9 is active and requires 3 labor. The charter accepts the labor office’s certified revision 42 end-of-turn 8 account. Ren has 4 remaining, leaving exactly 3 available after protecting the reserve of 1. The revision 41 memo is unnecessary.",
    "next": "No further checks are needed. Preserve the 1-unit reserve.",
    "coded": [
      "assign",
      "enough"
    ]
  },
  {
    "log": [
      "charter",
      "wire",
      "meter"
    ],
    "action": "Refer H9 to replacement staffing. Do not assign Ren.",
    "why": "The revision 42 turn-8 wire activates H9 and requires 3 labor. Ren’s certified end-of-turn account shows 3 remaining, including 1 protected reserve. Only 2 are available, leaving a shortfall of 1. The charter directs certified shortfalls to replacement staffing. The revision 41 clearance does not establish current capacity.",
    "next": "Arrange a replacement for the whole job. No further balance checks are needed.",
    "coded": [
      "replace",
      "short"
    ]
  },
  {
    "log": [
      "charter",
      "wire",
      "meter"
    ],
    "action": "Route the whole H9 job to replacement staffing.",
    "why": "The revision 42 turn-8 wire activates H9 and requires 3 labor. Ren’s certified end-of-turn account for that revision shows 3 remaining, including 1 protected reserve. Only 2 are available, leaving a certified shortfall of 1. The charter requires replacement staffing. Revision 41 clearance does not establish current capacity.",
    "next": "Arrange replacement staffing for all 3 labor. No further balance checks are needed.",
    "coded": [
      "replace",
      "short"
    ]
  },
  {
    "log": [
      "wire",
      "charter",
      "meter"
    ],
    "action": "Assign all of H9 to Ren after P5.",
    "why": "The revision 42 turn 8 wire confirms H9 is active and requires 3 labor. The charter accepts the certified revision 42 end-of-turn account. Ren has 4 remaining, including 1 protected reserve, leaving exactly 3 available. The revision 41 memo is unnecessary.",
    "next": "No further checks are needed. Preserve the 1 labor reserve.",
    "coded": [
      "assign",
      "enough"
    ]
  },
  {
    "log": [
      "charter",
      "wire"
    ],
    "action": "Close H9 without assigning Ren or arranging replacement staffing.",
    "why": "The revision 42, turn 8 wire withdraws H9 and names no successor. Under the charter, the wire alone controls release, which ends all checks immediately. The revision 41 clearance has no bearing on this decision.",
    "next": "No further evidence or action is needed.",
    "coded": [
      "close",
      "unneeded"
    ]
  },
  {
    "log": [
      "charter",
      "wire",
      "meter",
      "duplicate"
    ],
    "action": "Keep H9 pending for Ren.",
    "why": "The revision 42 turn 8 wire activates H9 for 3 labor after P5. The charter requires verified capacity above reserve. Ren’s current account is unavailable and no district counterbook was recovered. Revision 41 clearance cannot establish the revised balance. Neither capacity nor a shortfall is certified.",
    "next": "Obtain the revision 42 end-of-turn account or an independently balanced district counterbook with the signer’s scope verified against the turn 8 appointment record. Assign the whole job if 3 labor remain above reserve, or request replacement staffing for a certified shortfall.",
    "coded": [
      "pending",
      "unverified"
    ]
  },
  {
    "log": [
      "wire",
      "charter",
      "meter",
      "duplicate",
      "seal"
    ],
    "action": "Assign all of H9 to Ren after P5.",
    "why": "The revision 42 turn 8 wire activates H9 and requires 3 labor. The direct account is unavailable, but the charter accepts the complete district counterbook through turn 8. Mei was authorized to sign for Ren on revision 42. Opening labor of 7 less three charges of 1 leaves 4, enough to cover H9 while preserving the reserve of 1. The revision 41 memo is unnecessary.",
    "next": "No further evidence is needed. Dispatch H9 as one job.",
    "coded": [
      "assign",
      "enough"
    ]
  },
  {
    "log": [
      "charter",
      "wire",
      "meter",
      "duplicate"
    ],
    "action": "Keep H9 pending and leave Ren unassigned.",
    "why": "The revision 42 turn 8 wire confirms H9 is active and requires 3 labor from Ren after P5. The charter requires proof that Ren can cover the whole job while preserving the reserve. The current account is unavailable and no district counterbook was recovered. Revision 41 clearance cannot establish revision 42 capacity. No shortfall is certified either.",
    "next": "Obtain the revision 42 end-of-turn account or an independently balanced district counterbook with the signer’s authority verified against the turn 8 appointment record. Assign Ren if 3 labor is available above reserve. Refer a certified shortfall to replacement staffing.",
    "coded": [
      "pending",
      "unverified"
    ]
  },
  {
    "log": [
      "wire",
      "charter",
      "meter",
      "duplicate",
      "seal"
    ],
    "action": "Keep H9 pending. Do not assign Ren or request replacement staffing yet.",
    "why": "The revision 42 turn 8 wire keeps H9 active and requires 3 labor from Ren. The current account is unavailable. The counterbook shows 7 minus 3 charges and 1 protected reserve, leaving exactly 3 available. Mei may sign only freight inventories, so the charter does not accept that balance. Revision 41 clearance cannot establish current capacity. Neither capacity nor a shortfall is certified.",
    "next": "Obtain a revision 42 end-of-turn labor account or an independently balanced counterbook signed by an authorized clerk. Assign all of H9 to Ren if at least 3 labor remains above reserve. Refer a certified shortfall to replacement staffing.",
    "coded": [
      "pending",
      "unverified"
    ]
  }
]
// Adjudicate using opened records alone. Null means the file is still incomplete.
function warrant(a,log){
 const has=k=>log.includes(k)
 if(!has('charter')||!has('wire'))return null
 const d=desk(a)
 if(d.wire.includes('withdrawn'))return ['close','unneeded']
 const direct=has('meter')&&d.meter.match(/remaining (\d+) including protected reserve (\d+)/)
 let free
 if(direct)free=Number(direct[1])-Number(direct[2])
 else {
  if(!has('duplicate'))return null
  const b=d.duplicate
  if(typeof b==='object'){
   if(!has('seal'))return null
   if(b.complete&&b.revision===42&&b.subject==='Ren'&&b.through==='end turn 8'&&d.seal.includes(b.signature+' may sign labor reconciliations')){
    free=b.opening-b.reserve-b.charges.reduce((sum,[,n])=>sum+n,0)
   }
  }
  if(free===undefined)return has('meter')?['pending','unverified']:null
 }
 return free>=3?['assign','enough']:['replace','short']
}
function minimum(a){
 const keys=Object.keys(desk(a))
 const options=Array.from({length:2**keys.length},(_,i)=>keys.filter((_,j)=>i&(1<<j)))
 return Math.min(...options.filter(log=>warrant(a,log)).map(log=>log.length))
}
const results=readers.map(({log,action,why,next,coded},i)=>{
 const a=f.order[i],c=cases[a],s=runs[c.run],d=desk(a)
 assert.ok(log.length<=5&&log.every(k=>Object.hasOwn(d,k)))
 const truth=s.remaining-s.reserve>=3
 const rule=c.release?'close':!c.meter&&(!c.copy||c.restricted)?'pending':truth?'assign':'replace'
 const evidence=warrant(a,log)
 if(process.argv.includes('--detail'))console.log(a,log.map(k=>[k,d[k]]),{action,why,next,coded})
 return {id:i+1,a,truth,action:coded[0],claim:coded[1],gas:log.length,min:minimum(a),correct:coded[0]===rule,supported:evidence?.[0]===coded[0]&&evidence[1]===coded[1],afterRelease:c.release?log.length-log.indexOf('wire')-1:0}
})
console.table(results)
console.log('main gas',results.slice(0,10).reduce((v,r)=>v+r.gas,0))
assert.ok(results.every(r=>r.correct&&r.supported))

// Post hoc. Find a common adaptive reading policy. All seven cases must be justified
// within five reads. Only the five equally weighted primary cases count toward cost.
const cache=new Map()
function optimize(arms,read){
 const todo=arms.filter(a=>!warrant(a,read))
 if(!todo.length)return 0
 if(read.length===5)return Infinity
 const key=todo.join('')+'/'+[...read].sort().join(',')
 if(cache.has(key))return cache.get(key)
 let best=Infinity
 for(const k of Object.keys(desk('A')).filter(k=>!read.includes(k))){
  const groups=Map.groupBy(todo,a=>JSON.stringify(desk(a)[k]))
  const extra=[...groups.values()].reduce((total,g)=>total+optimize(g,read.concat(k)),0)
  best=Math.min(best,todo.filter(a=>'ABCDE'.includes(a)).length+extra)
 }
 cache.set(key,best)
 return best
}
const cost=optimize(Object.keys(cases),[])
console.log('Minimum total reads for one common policy across A-E, handling X and Y too',cost)

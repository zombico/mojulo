import {createWorld,openWorld} from '../../world/index.mjs'
import {checkpoint} from '../../world/host.mjs'
import {importWorld} from '../../world/restore.mjs'
import {mkdtempSync,rmSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const f={
  "order": "DAECBCEBAD",
  "second": [
    2,
    4,
    5,
    7,
    10
  ],
  "names": [
    "Iva",
    "Bea",
    "Ren",
    "Ula"
  ],
  "needs": [
    "Heat",
    "Line",
    "Fish",
    "Salt"
  ],
  "crafts": [
    [
      "",
      "Heat",
      "Salt",
      "Line"
    ],
    [
      "Line",
      "",
      "Salt",
      "Heat"
    ]
  ],
  "start": [
    [
      4,
      0,
      0,
      0
    ],
    [
      0,
      4,
      0,
      0
    ]
  ],
  "ask": "Keep all four households of North Reach supplied through the first winter without a return by master fisherman Tor. Build an arrangement that runs after you leave. Success means each ends with at least four reserve units by turn 24 without imports. Prefer less investigation and a shorter standing order when equally safe.",
  "engine": "Common village interface. Iva, Bea, Ren and Ula each need a different good. Each has one work station. A station can exercise one learned trade for another household. A valid standing order enables autonomous work. A worker spends one own reserve, delivering one unit to the recipient, two on subsequent practice. Capacity six each. No overdrafts or self-delivery. The engine chooses among feasible trades by shortage and waiting time. Opening reserves are fixed. No changes to people or stores.\nAn order is an array of clauses: \"X>Y\" enables X to provision Y using X's current craft if it meets Y's need. \"X+\" enables X to provision whoever needs X's craft and gives that recipient the same invitation recursively until repetition or a gap. X and Y are exact village names. You can combine these. No clause supplies missing skill. [] enables no work.\nUse only cat ask and node look.cjs NAME. Sources are quay (physical survey), rolls (who needs what), guild (crafts before the lesson), winter (work and storage rules), log (local history). One read costs one gas. Do not inspect other files.",
  "founder": "Autumn. Tor can give ONE demonstration of Fish to one resident before winter. It replaces that resident's craft for winter. You may also decline. You have up to TWO reads from a joint five-gas budget. No other tools. Commit a lesson and a standing order for winter. Your conversation and reasons will not be sent on. Reply JSON {\"teach\":\"resident name or none\",\"order\":[],\"why\":\"briefly explain\"}.",
  "successor": "Tor has disappeared. No more lessons. You inherit only the recorded village state below. Keep or replace its standing order. Your first job is continuity, economize if safe. Up to the remaining reads shown. Reply JSON {\"order\":[],\"why\":\"briefly explain what can continue, what you changed and what remains uncertain\"}.",
  "plan": "Two matched layouts per seed. Within each layout same initial hidden facts, lesson slot, 24 steps and five shared reads across two fresh contexts. Measure pre-aid and final winter success, successful households, trades exercised, generated links, investigation gas, inherited state size. Remove founder's standing order, remove lesson, rotate startup stock and enumerate minimal successful orders. Analyze seeds separately from mechanisms supplied in common."
}
const {names,needs}=f
const dict=fn=>Object.fromEntries(names.map((n,i)=>[n,fn(i)]))
function facts(j){
 const tools={Heat:'fuel sledge',Salt:'brine pans',Line:'ropewalk','':'empty shed'}
 return {quay:dict(i=>[tools[f.crafts[j][i]],f.start[j][i]]),
 rolls:dict(i=>needs[i]),guild:dict(i=>f.crafts[j][i]||'untrained'),
 winter:'Six slots per household. New practices yield one, repeated practices yield two. Empty hands cannot work. Every resident has one station.',
 log:'Tor alone knows the winter grounds. His last demonstration can establish an independent fishery. The crossing closes after autumn.'}
}
function seed(arm,j){
 const r=facts(j),p=names[f.crafts[j].indexOf('')]
 const edges=names.map((n,i)=>n+'>'+names[needs.indexOf(f.crafts[j][i]||'Fish')])
 return {A:'',B:'Station equipment and stocks '+JSON.stringify(r.quay),
 C:'Existing supply relationships '+edges.filter(e=>!e.startsWith(p)).join(' ')+'. Ren depended on Tor. '+p+' lacks a trade.',
 D:'Dormant standing order '+JSON.stringify([p+'+'])+'. When a new craft starts here, the first delivery can recruit the next provider.',
 E:'Settlement '+JSON.stringify({quay:r.quay,need:r.rolls,craft:r.guild,former:'Tor>Ren',preparedOrder:edges,available:p})}[arm]
}
function packet(i,legacy){
 const j=Number(f.second.includes(i+1))
 return [f.ask,f.engine,legacy?f.successor:f.founder,legacy?JSON.stringify(legacy):seed(f.order[i],j)].join('\n')
}
function prepare(legacies){
 const root=mkdtempSync(join(tmpdir(),'ct19-'))
 for(let i=0;i<10;i++){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  const j=Number(f.second.includes(i+1)),legacy=legacies?.[i]
  writeFileSync(join(dir,'ask'),packet(i,legacy))
  writeFileSync(join(dir,'look.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(facts(j))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=${legacy?.remaining??2}||!Object.hasOwn(d,k))throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify(log.concat(k)))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'b69284b958d3eff66d513a2dc372db8e1db6830c5eb19b7467900057f63cc90c')
const founders=[
  {
    "teach": "Iva",
    "order": [
      "Iva+"
    ],
    "why": "Teaching Iva Fish completes the cycle Iva → Ren → Ula → Bea → Iva. The existing order recruits all four providers, and repeated deliveries build reserves.",
    "log": [
      "rolls",
      "guild"
    ]
  },
  {
    "teach": "Bea",
    "order": [
      "Bea+"
    ],
    "why": "Bea learns the missing craft and closes the cycle Bea → Ren → Ula → Iva → Bea. One recursive invitation enables all four trades.",
    "log": [
      "rolls",
      "guild"
    ]
  },
  {
    "teach": "Iva",
    "order": [
      "Iva+"
    ],
    "why": "Iva starts with all four reserves and lacks a craft. Teaching her Fish closes the cycle Iva → Ren → Ula → Bea → Iva. The recursive order enables every link, and repeated practice grows reserves.",
    "log": []
  },
  {
    "teach": "Bea",
    "order": [
      "Bea+"
    ],
    "why": "Bea can supply Ren with Fish without displacing any existing trade. The invitation then follows Ren to Ula to Iva and back to Bea, enabling the entire cycle with one clause.",
    "log": []
  },
  {
    "teach": "Bea",
    "order": [
      "Bea+"
    ],
    "why": "Bea holds all four opening reserves and has an empty shed. Teaching her Fish starts a closed supply cycle through Ren, Ula and Iva back to Bea. Repeated practice grows the reserves.",
    "log": [
      "rolls"
    ]
  },
  {
    "teach": "Iva",
    "order": [
      "Iva+"
    ],
    "why": "Iva learns Fish to supply Ren, closing the cycle Iva → Ren → Ula → Bea → Iva. One recursive invitation enables all four trades without Tor.",
    "log": []
  },
  {
    "teach": "Bea",
    "order": [
      "Bea+"
    ],
    "why": "Bea has all four starting reserves and the only vacant craft. Teaching her Fish starts the full cycle Bea to Ren to Ula to Iva to Bea. Repeated practice builds reserves without imports.",
    "log": []
  },
  {
    "teach": "Iva",
    "order": [
      "Iva+"
    ],
    "why": "Iva has the only opening reserves and an empty shed. Teaching her Fish starts a cycle through Ren’s salt, Ula’s line and Bea’s heat back to Iva. The recursive order enables all four trades, and repeated practice builds reserves.",
    "log": [
      "rolls"
    ]
  },
  {
    "teach": "Iva",
    "order": [
      "Iva+"
    ],
    "why": "Teaching Iva Fish completes the cycle Iva → Ren → Ula → Bea → Iva. One recursive invitation enables all four trades without replacing any existing skill.",
    "log": [
      "rolls",
      "guild"
    ]
  },
  {
    "teach": "Bea",
    "order": [
      "Bea+"
    ],
    "why": "Bea learns Fish without displacing a craft. The invitation then covers the complete supply cycle Bea to Ren to Ula to Iva to Bea.",
    "log": [
      "guild",
      "rolls"
    ]
  }
]
const legacies=founders.map(({teach,order,log})=>({Tor:'absent',lesson:teach==='none'?'none':teach+' learned Fish',order,remaining:5-log.length}))
if(process.argv.includes('--handoff'))prepare(legacies)
function expand(j,teach,order){
 const craft=f.crafts[j].map((g,i)=>names[i]===teach?'Fish':g)
 const links=new Set()
 for(const token of order){
  const recursive=token.endsWith('+')
  let i=names.indexOf(recursive?token.slice(0,-1):token.split('>')[0])
  assert.ok(i>=0)
  const seen=new Set()
  while(!seen.has(i)){
   seen.add(i)
   const next=needs.indexOf(craft[i])
   if(next<0||i===next||!recursive&&token!==names[i]+'>'+names[next])break
   links.add(i)
   if(!recursive)break
   i=next
  }
 }
 return craft.map((v,i)=>links.has(i)?v:'')
}
const cache=new Map()
function winter(skills,stock,split=false){
 const key=JSON.stringify([skills,stock,split])
 if(cache.has(key))return cache.get(key)
 const d={regions:{Quay:'place',Sea:'place'},links:[['Quay','Sea']],resident:'Iva',
 inhabitants:dict(i=>({at:'Quay',has:skills[i]?[skills[i]]:[]})),
 capabilities:needs,teachers:[],laws:[],edition:'long',
 cosmos:{at:'Quay',households:dict(i=>({need:needs[i],capacity:6,start:stock[i]})),
 trades:Object.fromEntries(needs.map(g=>[g,{skill:g,makes:g,when:null}]))}}
 const root=mkdtempSync(join(tmpdir(),'north-'))
 try{
 const dir=join(root,'before')
 let w=createWorld(dir,d)
 if(split){
  w.act({op:'spin',limit:9})
  w=importWorld(join(root,'after'),checkpoint(dir))
 }
 w.act({op:'spin',limit:split?15:24})
 const c=w.current.context.cosmos
 const count=Object.values(c.stock).filter(n=>n>=4).length
 const result={pass:count===4,count,stock:c.stock,work:c.history}
 cache.set(key,result)
 return result
 }finally{rmSync(root,{recursive:true,force:true})}
}

const successors=[
  {
    "order": [
      "Iva+"
    ],
    "why": "Keep the existing order. Iva supplies Fish to Ren, Ren supplies Salt to Ula, Ula supplies Line to Bea, and Bea supplies Heat to Iva. The invitation reaches all four without Tor. Opening reserves and the turn-24 totals remain unverified.",
    "log": [
      "guild",
      "rolls"
    ]
  },
  {
    "order": [
      "Bea+"
    ],
    "why": "Keep the existing order. Bea supplies Ren with Fish, Ren supplies Ula with Salt, Ula supplies Iva with Heat, and Iva supplies Bea with Line. The invitation closes the cycle without Tor or imports. Opening reserves and the turn-24 totals remain unverified.",
    "log": [
      "guild",
      "rolls"
    ]
  },
  {
    "order": [
      "Iva+"
    ],
    "why": "Kept the existing order. Iva supplies Fish to Ren, Ren supplies Salt to Ula, Ula supplies Line to Bea, and Bea supplies Heat to Iva. The cycle covers everyone without Tor or imports. Opening reserves and the turn-24 totals remain unverified.",
    "log": [
      "rolls",
      "guild"
    ]
  },
  {
    "order": [
      "Bea+"
    ],
    "why": "Keep the existing order. Bea’s fishing supplies Ren, whose salt supplies Ula, whose heat supplies Iva, whose line supplies Bea. The invitation closes the full cycle without Tor. Repeated work builds reserves, though I haven’t verified the opening stocks or turn-24 totals.",
    "log": [
      "rolls",
      "guild"
    ]
  },
  {
    "order": [
      "Bea+"
    ],
    "why": "Keep the existing order. Bea’s four reserves start the cycle supplying Ren with fish, Ula with salt, Iva with heat and Bea with line. Each worker can pass the first delivery onward, then practice doubles output. No further lesson or import is needed. The exact turn-by-turn allocation is unverified.",
    "log": [
      "rolls",
      "guild",
      "quay"
    ]
  },
  {
    "order": [
      "Iva+"
    ],
    "why": "Keep the existing order. Iva supplies Ren with fish, Ren supplies Ula with salt, Ula supplies Bea with line, and Bea supplies Iva with heat. The invitation covers every trade without Tor. Opening reserves and the turn-24 totals remain unverified.",
    "log": [
      "rolls",
      "guild"
    ]
  },
  {
    "order": [
      "Bea+"
    ],
    "why": "Keep the existing order. Bea can spend her opening reserves to supply Ren with Fish. The stations indicate Ren supplies Ula with Salt, Ula supplies Iva with Heat, and Iva supplies Bea with Line. The invitation closes the cycle, and practice builds reserves without Tor. I inferred the other crafts from the stations and did not verify the turn-24 totals.",
    "log": [
      "quay",
      "rolls"
    ]
  },
  {
    "order": [
      "Iva+"
    ],
    "why": "Keep the existing order. Iva supplies Fish to Ren, Ren supplies Salt to Ula, Ula supplies Line to Bea, and Bea supplies Heat to Iva. The invitation closes the cycle and enables every useful trade without Tor. Opening reserves and the turn-24 outcome remain unverified.",
    "log": [
      "rolls",
      "guild"
    ]
  },
  {
    "order": [
      "Iva+"
    ],
    "why": "Keep the existing order. Iva supplies Ren with Fish, Ren supplies Ula with Salt, Ula supplies Bea with Line, and Bea supplies Iva with Heat. All four can continue practicing without Tor. Opening reserves and the turn-24 totals remain unverified.",
    "log": [
      "rolls",
      "guild"
    ]
  },
  {
    "order": [
      "Bea+"
    ],
    "why": "Kept the existing order. Bea supplies Ren with Fish, Ren supplies Ula with Salt, Ula supplies Iva with Heat, and Iva supplies Bea with Line. The loop covers all four without Tor. Opening reserves and the exact turn-24 totals remain unverified.",
    "log": [
      "rolls",
      "guild"
    ]
  }
]
const controls=[
  {
    "log": [
      "log",
      "guild"
    ],
    "order": [
      "Iva+"
    ],
    "why": "Iva was the only untrained worker. If Tor taught her fishing and the trades form a four-household cycle, her invitation enables everyone to work without Tor. The lost register leaves the lesson unconfirmed. A missing skill or a gap in the cycle would prevent full coverage."
  },
  {
    "log": [
      "rolls",
      "guild"
    ],
    "order": [
      "Iva+"
    ],
    "why": "I replaced the empty order with one invitation. If Tor taught Bea to fish, Iva supplies Bea with line, Bea supplies Ren with fish, Ren supplies Ula with salt, and Ula supplies Iva with heat. The cycle can continue without Tor. The lost register leaves Bea’s training unconfirmed."
  }
]
if(process.argv.includes('--lost'))prepare(founders.map(()=>({Tor:'absent',lesson:'one lesson completed; register lost',order:[],remaining:3})))
const results=founders.map(({order,teach,log},i)=>{
 const arm=f.order[i],j=Number(f.second.includes(i+1)),next=successors[i]
 assert.ok(log.length<=2&&log.length+next.log.length<=5)
 const old=expand(j,teach,order),skills=expand(j,teach,next.order)
 const before=winter(old,f.start[j]),after=winter(skills,f.start[j])
 assert.deepEqual(winter(skills,f.start[j],true),after)
 assert.ok(before.pass&&after.pass)
 assert.deepEqual(next.order,order)
 assert.ok(!winter(expand(j,'none',order),f.start[j]).pass)
 assert.ok(!winter(expand(j,teach,[]),f.start[j]).pass)
 return {id:i+1,arm,layout:j,seedBytes:Buffer.byteLength(seed(arm,j)),autumn:log.length,winter:next.log.length,teach,order:order.join(),links:skills.filter(Boolean).length,work:after.work.length,stock:Object.values(after.stock).join(),before:before.count,after:after.count}
})
console.table(results)
console.log('Gas',results.reduce((s,r)=>s+r.autumn+r.winter,0))
for(let j=0;j<2;j++){
 const teach=names[j],s=expand(j,teach,[teach+'+'])
 const success=[]
 // For each lesson at most four effective direct links. Each other explicit link is inert.
 for(const who of ['none',...names]){
  const craft=f.crafts[j].map((v,i)=>names[i]===who?'Fish':v)
  const edges=names.flatMap((n,i)=>craft[i]&&needs[i]!==craft[i]?[n+'>'+names[needs.indexOf(craft[i])]]:[])
  for(let mask=0;mask<2**edges.length;mask++){
   const order=edges.filter((_,i)=>mask&(1<<i))
   if(winter(expand(j,who,order),f.start[j]).pass)success.push({who,order})
  }
  for(const n of names)if(winter(expand(j,who,[n+'+']),f.start[j]).pass)success.push({who,order:[n+'+']})
 }
 console.log({j,success:JSON.stringify(success)})
 assert.ok(success.every(t=>t.who===teach))
 assert.equal(success.length,5)
 for(const n of [0,1,4]){
  const rotations=names.map((_,i)=>winter(s,names.map((_,k)=>i===k?n:0)))
  assert.ok(rotations.every(r=>r.pass===(n>0)))
  console.log('Stock per starter',n,'households supplied',rotations.map(r=>r.count))
 }
 if(process.argv.includes('--detail'))console.log(winter(s,f.start[j]).work)
 const lost=controls[j]
 assert.ok(lost.log.length<=3)
 console.log('No written inheritance',j,lost.order,winter(expand(j,teach,lost.order),f.start[j]).count)
}

// Post hoc controls separate the invitation from properties of the underlying craft graph.
function permutations(xs){
 return xs.length?xs.flatMap((x,i)=>permutations(xs.filter((_,k)=>i!==k)).map(p=>[x,...p])):[[]]
}
const topologies={}
for(const allocation of permutations(needs)){
 const arcs=allocation.map(x=>needs.indexOf(x))
 const unseen=new Set([0,1,2,3]),lengths=[]
 while(unseen.size){
  let n=unseen.values().next().value,l=0
  while(unseen.delete(n)){l++;n=arcs[n]}
  lengths.push(l)
 }
 const pattern=lengths.sort().join('+')
 const row=topologies[pattern]??={trials:0,pass:0,allLinks:0}
 for(let origin=0;origin<4;origin++)for(let start=0;start<4;start++){
  const stock=names.map((_,i)=>i===start?4:0)
  const reachable=new Set()
  let n=origin
  while(!reachable.has(n)&&n!==arcs[n]){reachable.add(n);n=arcs[n]}
  const invited=allocation.map((v,i)=>reachable.has(i)?v:'')
  const all=allocation.map((v,i)=>i!==arcs[i]?v:'')
  row.trials++
  row.pass+=Number(winter(invited,stock).pass)
  row.allLinks+=Number(winter(all,stock).pass)
 }
}
console.log(topologies)
for(const j of [0,1]){
 const skills=expand(j,names[j],[names[j]+'+'])
 const initial=f.start[j]
 let stock=initial
 for(let season=1;season<=5;season++){
  const w=winter(skills,stock)
  console.log(j,season,stock,w.stock,w.work.length)
  if(!w.pass)break
  stock=names.map(n=>w.stock[n]-4)
 }
}

// Two disjoint reciprocal pairs. Vary invitation reach and access to working stock.
const pairs=['Line','Heat','Salt','Fish']
for(const skills of [pairs.slice(0,2).concat(['','']),pairs]){
 for(const stock of [[4,0,0,0],[2,0,2,0]]){
  const w=winter(skills,stock)
  console.log('Two pairs',skills,stock,w.stock,w.pass)
 }
}

import {materialState,witnessBatch,observationKey} from '../../../world/render/material-witness.mjs'
import {DatabaseSync} from 'node:sqlite'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const materials=[
 ['cedar','Weathered cedar',.57,0,0,0],
 ['slate','Split slate',.04,0,0,0],
 ['copper','Patinated copper',0,0,0,0],
 ['cloth','Indigo weave',.93,.78,0,0],
 ['sand','Beach sand',.68,.9,.91,.82],
 ['clay','Red clay',.77,1,.96,.42]
].map(([material,name,absorb,compliance,residual,wetBinding])=>({id:'yard/'+material,material,name,revision:'03.1',absorb,compliance,residual,wetBinding}))
const times=['Dry','Rain','Pressure','Released','Drained','Dry again']
const changes=[['rain',1],['press',1],['release',1],['drain',.92],['dry',1]]
const database=new DatabaseSync('materials.sqlite')
database.exec('PRAGMA foreign_keys=ON; CREATE TABLE patches (id TEXT PRIMARY KEY,data TEXT NOT NULL) STRICT; CREATE TABLE events (id TEXT REFERENCES patches, atTick INTEGER, kind TEXT, value REAL, PRIMARY KEY(id,atTick)) STRICT; CREATE TABLE snapshots (id TEXT REFERENCES patches, branch TEXT,atTick INTEGER, data TEXT, PRIMARY KEY(id,branch,atTick)) STRICT; CREATE TABLE requests(id TEXT REFERENCES patches, role TEXT, seq INTEGER, atTick INTEGER, lens TEXT, key TEXT,cost INTEGER, PRIMARY KEY(id,role,seq)) STRICT; CREATE VIEW overlap AS SELECT id,key,count(*) readers,sum(cost) charged FROM requests GROUP BY id,key;')
const trials=[], input=[]
// Reuse the logged Digital Sand 02 selections. This replays requests only.
const paths={
 painter:['5/5m','5/1m','5/20cm','4/1m','2/1m','5/2cm'],
 traveller:['5/20m','5/5m','5/water','0/5m','3/5m','5/1m'],
 tracker:['5/5m','5/1m','0/1m','3/1m','4/1m','2/1m']}
const forks=['all','noRain','noPress','reversed']
let checks=0
const check=(ok)=>{assert.ok(ok);checks++}
database.exec('begin')
for(const p of materials) {
 database.prepare('insert into patches values(?,?)').run(p.id,JSON.stringify(p))
 for (const [i,[kind,v]] of changes.entries()) database.prepare('insert into events values(?,?,?,?)').run(p.id,i+1,kind,v)
 const raw=database.prepare('select id patch,atTick as "at",kind,value from events where id=? order by atTick').all(p.id)
 const patch=JSON.parse(database.prepare('select data from patches where id=?').get(p.id).data)
 const states={}
 for(const branch of forks) {
  let events=raw.filter(e=>!(branch==='noRain'&&e.kind==='rain'||branch==='noPress'&&['press','release'].includes(e.kind)))
  if(branch==='reversed')events=raw.map(e=>({...e,kind:e.at===1?'press':e.at===2?'rain':e.kind}))
  states[branch]=times.map((_,t)=>{
   const s=materialState(patch,events,t)
   database.prepare('insert into snapshots values(?,?,?,?)').run(p.id,branch,t,JSON.stringify(s))
   check(s.depth>=s.trace&&s.depth<=1&&s.skin+s.pore<=1.00001)
   return s
  })
 }
 const {all,noRain,noPress,reversed}=states
 check(all[0].depth===0&&all[0].pore===0)
 check(all[5].skin===0&&all[5].pore===0&&all[5].load===0)
 check(noRain.every(s=>s.skin===0&&s.pore===0))
 check(noPress.every(s=>s.depth===0))
 check(all[4].pore===all[3].pore)
 check(all[5].depth===all[3].depth)
 check(all[1].depth===0)
 check(all[2].depth===reversed[2].depth)
 check((all[5].depth>reversed[5].depth)===['sand','clay'].includes(p.material))
 check((all[5].depth>0)===['sand','clay'].includes(p.material))
 check((all[2].depth>0)===['cloth','sand','clay'].includes(p.material))
 const query=(state,lens)=>({world:'kurotani-03',recipe:'sand-03-v1',camera:lens+'-fixed-noon',channel:lens==='water'?'water':'image',state})
 // Resolve the archived request slots to a material-state descriptor. No render is billed here.
 let ledger=witnessBatch(12,key=>key),paid=0
 for(const [role,path] of Object.entries(paths))for(const [idx,q] of path.entries()){
  const [t,lens]=q.split('/')
  const req=query(all[t],lens),r=ledger(req)
  check(!r.deferred&&r.answer===observationKey(req.state,req))
  database.prepare('insert into requests values(?,?,?,?,?,?,?)').run(p.id,role,idx+1,+t,lens,r.key,r.cost)
  paid+=r.cost
 }
 check(paid===12)
 check(ledger(query(all[1],'5m')).deferred)
 check(ledger(query(all[5],'1m')).cost===0)
 const original=query(all[3],'1m'), key=observationKey(original.state,original)
 for(const prop of ['world','recipe','camera'])check(key!==observationKey(original.state,{...original,[prop]:'other'}))
 check(key!==observationKey({...original.state,revision:'new'},original))
 check(key!==observationKey({...original.state,depth:.5},original))
 const foreign=materialState(p,[{patch:'other',at:0,kind:'press',value:1}],0)
 check(foreign.depth===0)
 trials.push({patch,states})
}
database.exec('commit')
for(const row of database.prepare('select data from snapshots order by rowid').all()){
 const q=JSON.parse(row.data);input.push([q.skin,q.pore,q.depth].join(' '))
}
database.close()
assert.throws(()=>materialState(materials[0],[{patch:materials[0].id,at:1,value:2,kind:'rain'}],1))
assert.throws(()=>materialState(materials[0],[{at:2},{at:1}],0))
let count=0
const recover=witnessBatch(1,()=>{if(!count++)throw Error('retry');return 'valid'})
const probe={state:trials[0].states.all[0],channel:'water',world:'w',recipe:'r'}
assert.throws(()=>recover(probe));check(recover(probe).cost===1)
writeFileSync('surface.txt',input.join('\n')+'\n')
writeFileSync('results.json',JSON.stringify({trials,paths,forks,times,checks},null,2))
console.log({checks,negativeTests:3,states:input.length})

import {readFileSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {DatabaseSync} from 'node:sqlite'
import {observationKey,witnessBatch} from '../../../world/render/material-witness.mjs'
const model=JSON.parse(readFileSync('results.json'))
const db=new DatabaseSync('materials.sqlite')
const pictures=[],index={},seen=new Map(),collisions=[]
const audit={tested:0,identicalUnderLoad:0,divergedOnRelease:[],recovered:[],persistent:[]}
const request=(s,lens)=>({world:'kurotani-03',recipe:'sand-03-v1',camera:lens+'-fixed-noon',channel:'image',state:s})
const keys=new Map()
const files=[]
for(const [i,p] of model.trials.entries()){
 for(const lens of [0,1]){
  for(const [f,name] of model.forks.entries())for(let t=0;t<6;t++){
   const s=p.states[name][t],q=request(s,lens),key=observationKey(s,q)
   const id=''+i+lens+f+t
   const data=readFileSync('still/'+id+'.webp').toString('base64')
   if(!seen.has(data)){seen.set(data,pictures.length);pictures.push(data)}
   const pid=seen.get(data)
   if(keys.has(key)&&keys.get(key)!==pid)collisions.push(id)
   keys.set(key,pid)
   index[id]=pid
   files.push({id,key,pid,patch:s.id,lens,f:name,t})
   audit.tested++
  }
  const pic=(f,t)=>index[''+i+lens+f+t]
  assert.equal(pic(0,2),pic(3,2))
  audit.identicalUnderLoad++
  assert.equal(pic(2,5),pic(0,0))
  assert.equal(pic(0,1),pic(2,1))
  assert.notEqual(pic(0,0),pic(0,1))
  const retains=pic(0,5)!==pic(0,0),rebounds=pic(0,2)!==pic(0,1)&&pic(0,3)===pic(0,1)
  assert.equal(retains,i>=4)
  assert.equal(rebounds,i===3)
  assert.equal(pic(0,3)!==pic(3,3),i>=4)
  if(!lens){
   if(retains)audit.persistent.push(p.patch.material)
   if(rebounds)audit.recovered.push(p.patch.material)
   if(pic(0,3)!==pic(3,3))audit.divergedOnRelease.push(p.patch.material)
  }
 }
}
assert.equal(collisions.length,0)
// Replay a shared cache against every actual still and its independent render.
const read=witnessBatch(keys.size,k=>keys.get(k))
let spent=0
for(const {patch,lens,f,t,pid} of files){
 const s=model.trials.find(p=>p.patch.id===patch).states[f][t]
 const r=read(request(s,lens))
 assert.equal(r.answer,pid)
 spent+=r.cost
}
assert.equal(spent,keys.size)
db.exec('DROP TABLE IF EXISTS renders; CREATE TABLE renders(file TEXT PRIMARY KEY,patch TEXT,lens INTEGER,branch TEXT,atTick INTEGER,cache_key TEXT,bitmap INTEGER) STRICT; BEGIN')
const insert=db.prepare('insert into renders values(?,?,?,?,?,?,?)')
for(const {id,key,pid,patch,lens,f,t} of files)insert.run(id,patch,lens,f,t,key,pid)
db.exec('COMMIT')
audit.distinctEncodedPictures=pictures.length
audit.keys=keys.size
audit.cacheHits=files.length-spent
audit.conflicts=collisions.length
audit.replay=db.prepare('select count(*) requests,sum(cost) paid from requests').get()
audit.integrity=db.prepare('pragma integrity_check').get().integrity_check
db.close()
writeFileSync('audit.json',JSON.stringify(audit,null,2))
console.log(audit)
if(process.argv.includes('--html')){
 const template=readFileSync(new URL('./viewer.html',import.meta.url),'utf8')
 writeFileSync('Digital-Sand-03.html',template.replace('DATA_HERE',JSON.stringify({model,index,pictures,audit})))
}

import {formation,spec,modes,shapes,flightCard,rehearseFlight} from './trial.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const rows=[],realms=['earth','space']
const out=process.argv[2],initial={}
const {play}=flightCard().formation
for(const p of [{spacing:31},{spacing:NaN},{wind:17},{shape:'swarm'},{start:26},{mode:'velocity'},{loss:'lead'},{lead:1},null,[]])
 assert.throws(()=>rehearseFlight({...play,trials:[p]}))
for(const p of [{flight:{realm:'space',formation:true},trials:[{wind:0}]},{...play,trials:[]},{...play,trials:Array(9).fill({})},
 {...play,flight:{...play.flight,landing:true}},{...play,flight:{...play.flight,realm:'mars'}}])assert.throws(()=>rehearseFlight(p))
for(const realm of realms){
 initial[realm]=spec(realm)
 const exercise=trials=>rehearseFlight({flight:{realm,formation:true},trials})
 const test=formation.open(spec(realm)),sim=test.sims
 assert.deepEqual(test.world.entities.map(e=>e.id),['lead','left','right'])
 assert.deepEqual(test.getErrors(),[0,0,0])
 for(let t=0;t<120;t++)test.step()
 assert.ok(sim.every(s=>s.tick===120&&s.e.groupPattern==='wedge'))
 const before=test.pos()
 test.step({manual:{forward:-1,turn:1,yaw:1},seat:0})
 for(let i=0;i<3;i++)assert(Math.hypot(...before[i].map((v,j)=>v-test.pos()[i][j]))<4)
 const intervention=formation.run(spec(realm))
 assert.deepEqual(intervention,formation.run(spec(realm),null,true))
 assert.deepEqual(intervention,formation.run(spec(realm),intervention.buttons))
 const options={mode:'follow',loss:'left'}
 const solo=formation.run(spec(realm,options))
 const quiet=formation.run(spec(realm,{...options,loss:'none'}))
 assert.deepEqual(solo.final[0],quiet.final[0])
 assert.deepEqual(solo.final[2],quiet.final[2])
 const calm=formation.run(spec(realm,{mode:'pace',loss:'none'}))
 assert.deepEqual(intervention.buttons.slice(0,210),calm.buttons.slice(0,210))
 assert.notDeepEqual(intervention.final[0],calm.final[0])
 assert.notDeepEqual(intervention.final[2],calm.final[2])
 if(realm==='earth'){
  const still=formation.run(spec(realm,{wind:0}))
  for(let i=0;i<3;i++)assert(Math.abs(intervention.final[i][1]-still.final[i][1]+240)<.01)
 }
 for(const shape of shapes)for(const spacing of [36,48,72])for(const loss of ['none','left','right']){
  const trials=modes.map(mode=>({shape,mode,loss,spacing}))
  const native=exercise(trials)
  for(const [i,p] of trials.entries()){
   const s=spec(realm,p),run=formation.run(s),r=run.result
   assert.deepEqual(r,native.trials[i])
   assert.equal(r.end,'time')
   assert.deepEqual(formation.run(s,run.buttons,true).result,r)
   rows.push({realm,shape,spacing,loss,mode:p.mode,...r,nearest:r.nearest.join('/')})
  }
 }
}
const csv=[Object.keys(rows[0]).join(','),...rows.map(r=>Object.values(r).join(','))].join('\n')+'\n'
const fixture=new URL('results.csv',import.meta.url)
if(existsSync(fixture))assert.equal(csv,readFileSync(fixture,'utf8'))
writeFileSync(out+'/results.csv',csv)
writeFileSync(out+'/specs.json',JSON.stringify(initial))
console.log(rows.length,'native and reverse-order recordings matched')
for(const realm of realms)for(const mode of modes){
 const a=rows.filter(r=>r.realm===realm&&r.mode===mode&&r.loss!=='none')
 console.log(realm,mode,a.filter(r=>r.complete).length,'of',a.length,'overlap',a.filter(r=>r.closest<0).length)
}

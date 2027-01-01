import {mkdtempSync,rmSync,cpSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {isDeepStrictEqual as eq} from 'node:util'
const here=process.cwd(),read=f=>JSON.parse(readFileSync(join(here,'check',f+'.json')))
const start=read('start'),studio=resolve(process.argv[2]),runtime=resolve(process.argv[3])
const load=f=>import(pathToFileURL(f))
const {createWorld,openWorld}=await load(join(runtime,'world/index.mjs'))
const {registerMojuloLoader}=await load(join(studio,'scripts/register-loader.mjs'))
process.chdir(studio)
await registerMojuloLoader()
const {planRefresh}=await load(join(studio,'lib/prime-world/refresh.mjs'))
const {digest}=await load(join(studio,'lib/prime-world/inherit.mjs'))
const originals=[1,3,5,7].map(n=>read('source-'+n))
const index=[3,2,1,2,3,3,3]
const scratch=mkdtempSync(join(tmpdir(),'faculty-'))
const mode=process.argv[4]??'replay'
const ids=process.argv.length>5?process.argv.slice(5).map(Number):[1,2,3,4,5,6,7,8,9,10,13,14]
const snapshot={ref:'journey',tick:start.state.tick,...start}
function memory(dir){
 const db=new DatabaseSync(join(dir,'delta.sqlite'),{readOnly:true})
 try{return JSON.parse(db.prepare('SELECT data FROM motion').get().data)}finally{db.close()}
}
function probe(w,job){
 const log=[]
 function act(command){
  let error
  try{w.act(command)}catch(e){error=e.message}
  const {tick,at,gas,context:c}=w.current
  log.push({command,...(error?{error}:{}),at,tick,gas,earned:c.collection.picked,won:c.collection.won,phase:c.time.clocks.Sun.phase})
  return !error
 }
 if(job===6){
  for(const y of [58.696,53])act({op:'move',x:22.214,y})
  act({op:'walk',to:'Finish'})
 }else if([0,4,5].includes(job)){
  for(const x of (job===0?[28.358,21]:job===4?[26]:[28.358]))act({op:'move',x,y:42.104})
  act({op:'walk',to:'Finish'})
 }else for(const to of (job===2?['Far','Near','Washroom','Kitchen']:['Far']))if(!act({op:'walk',to}))break
 return log
}
function intended(job){
 const row=job<3?read('edit-'+index[job]):structuredClone(originals[index[job]])
 if(job===3)row.manifest.g=1.62
 if(job===4)row.manifest.game.mechanics[0].pickups[2].radius=3
 if(job===5)row.manifest.game.mechanics[0].pickups[2].at[2]=5
 if(job===6)row.manifest.game.mechanics[0].pickups[3].at[1]=53
 return row
}
function state(world){return {definition:world.constitution,state:world.current,revision:world.revision}}
const hashes=rs=>Object.fromEntries(rs.map(x=>[x.ref,digest(x.manifest)]))
try{
 const seed=join(scratch,'start')
 const w=createWorld(seed,start.definition)
 for(const action of start.actions)w.act(action)
 assert.deepEqual(w.current,start.state);assert.deepEqual(memory(seed),start.motion)
 const evidence={motion:digest(start.motion),experiments:[],visits:[]}
 const targets=[]
 for(let job=0;job<7;job++){
  const row=intended(job),{definition,review}=await planRefresh(snapshot,row)
  const dir=join(scratch,'expected-'+job)
  cpSync(seed,dir,{recursive:true})
  const world=openWorld(dir)
  world.edit(definition)
  assert.deepEqual(memory(dir),start.motion)
  const target=state(world)
  targets.push(job===5?state(w):target)
  const before=dir+'-control'
  cpSync(seed,before,{recursive:true})
  const control=probe(openWorld(before),job),changed=probe(openWorld(dir),job)
  assert.equal(eq(control,changed),job===5)
  evidence.experiments.push({job,review,control,changed,trace:world.propagation,target:digest(targets[job])})
  console.log(job,control.at(-1).at,changed.at(-1).at,review.simulatedSeconds??'')
 }
 if(mode!=='dry')for(const n of ids){
  const job=n>20?3+Math.floor((n-21)/2):Math.floor((n-1)/2),i=index[job]
  const row=job===5?originals[i]:intended(job)
  const dir=join(scratch,'agent-'+n)
  let saved
  if(mode==='acquire'){
   const path=join(here,'homes',String(n),'state','data','mojulo-lite.db')
   const db=new DatabaseSync(path,{readOnly:true})
   saved=db.prepare('SELECT ref,manifest_json FROM sketches ORDER BY ref').all().map(r=>({ref:r.ref,manifest:JSON.parse(r.manifest_json)}))
   db.close()
   cpSync(path+'.prime-world/journey',dir,{recursive:true})
  }else{
   const r=read('end-'+n)
   saved=originals.map((x,j)=>j===i?{...x,manifest:r.source}:x)
   cpSync(seed,dir,{recursive:true})
   if(r.final.revision===1){
    const plan=await planRefresh(snapshot,saved[i])
    openWorld(dir).edit(plan.definition)
   }
   assert.deepEqual(state(openWorld(dir)),r.final)
   assert.deepEqual(hashes(saved),r.hashes)
  }
  const src=saved.find(r=>r.ref===row.ref)
  const world=openWorld(dir)
  const s=world.current,c=s.context
  const final=state(world),motion=memory(dir)
  const checks={history:eq(motion,start.motion),who:s.who===start.state.who,at:s.at===start.state.at,position:eq(c.space.position,start.state.context.space.position),tick:s.tick===14,gas:s.gas===10,picked:eq(c.collection.picked,[1,2]),otherSources:eq(hashes(saved.filter(x=>x.ref!==row.ref)),hashes(originals.filter(x=>x.ref!==row.ref))),source:eq(src?.manifest,row.manifest),definition:eq(world.constitution,targets[job].definition),state:eq(s,targets[job].state),revision:world.revision===(job===5?0:1)}
  const test=probe(world,job)
  checks.consequence=eq(test,evidence.experiments[job].changed)
  const result={n,job,checks,pass:Object.values(checks).every(Boolean),after:digest(final),motion:digest(motion),test}
  if(job===3&&src){const plan=await planRefresh(snapshot,src);result.period=plan.review.simulatedSeconds?.[1]??start.definition.recipes.Near.manifest.inheritance.periodSeconds}
  evidence.visits.push(result)
  console.log(n,result.pass,Object.keys(checks).filter(k=>!checks[k]).join(','))
  if(mode==='acquire')writeFileSync(join(here,'check','end-'+n+'.json'),JSON.stringify({final,source:src?.manifest,hashes:hashes(saved)},null,1))
 }
 if(mode==='replay'){assert.deepEqual(evidence,read('audit'));console.log('PASS all saved outcomes and controls')}
 else writeFileSync(join(here,'check',mode==='dry'?'controls.json':'audit.json'),JSON.stringify(evidence,null,1))
}finally{rmSync(scratch,{recursive:true,force:true})}

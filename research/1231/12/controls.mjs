// Exercise single-axis and unchanged-picture controls on a private study
// home. Compare both installed renderer outputs with reopened resident data.
import {readFileSync,writeFileSync,mkdtempSync,cpSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=resolve('studio/node_modules'),read=p=>JSON.parse(readFileSync(p))
const load=p=>import(pathToFileURL(join(root,p)))
const tmp=mkdtempSync(join(tmpdir(),'controls-'))
const ref='journey',master=read('check/source-7.json'),recipeRef=master.ref
process.env.MOJULO_HOME=join(tmp,'home')
delete process.env.SQLITE_PATH
delete process.env.MOJULO_DATA_DIR
const save='data/mojulo-lite.db.prime-world/journey'
cpSync('seed',process.env.MOJULO_HOME,{recursive:true})
const runtime='@mojulo/world-runtime/world/'
const {openWorld}=await load(runtime+'index.mjs')
const {digest}=await load('mojulo/lib/prime-world/inherit.mjs')
const {witness}=await load('mojulo/lib/prime-world/witness.mjs')
const {witnessViews,take}=await load(runtime+'render/witness.mjs')
const at=join(process.env.MOJULO_HOME,save)
const old=openWorld(at),before=old.current
const run=async (change,expected)=>{
  const row=structuredClone(master)
  change(row.manifest.game.mechanics[0].pickups)
  const report=await witness({ref,recipeRef,digest:expected},()=>row)
  const data=JSON.parse(report.content[0].text)
  assert.equal(data.digest,digest(row.manifest))
  assert.deepEqual(data.preserved.picked,[1,2])
  assert.equal(data.preserved.tick,14)
  return data
}
try{
  const move=p=>p[2].at[0]=21
  const x=await run(move)
  assert(x.landingDifferenceObserved)
  assert.equal(x.screen.views.resident.changed,0)
  assert(x.screen.views.down.attributed>0)
  assert.equal(x.screen.views.inspection.other,0)
  const warm=await run(move,x.stamp)
  assert.deepEqual(warm.screen,x.screen)
  assert.equal(warm.cost.probes,0)
  await assert.rejects(run(p=>p[2].radius=3,x.stamp),/Stale evidence/)
  await assert.rejects(run(p=>{move(p);p[3].at[1]=53}),/Ambiguous/)
  await assert.rejects(run(()=>{}),/pending pickup/)
  const radius=await run(p=>p[2].radius=3)
  const z=await run(p=>p[2].at[2]=5)
  const y=await run(p=>p[3].at[1]=53)
  for(const v of [radius,z])for(const pair of Object.values(v.screen.views))assert.equal(pair.changed,0)
  assert(radius.landingDifferenceObserved)
  assert(!z.landingDifferenceObserved)
  assert(y.landingDifferenceObserved&&y.screen.views.inspection.attributed>0)
  assert.equal(y.id,4)
  const reopened=openWorld(at)
  assert.deepEqual(reopened.current,before)
  assert.equal(reopened.revision,0)
  for(const [name,value] of Object.entries({x,warm,radius,z,y})){
    const {cost,screen:{views},landingDifferenceObserved}=value
    console.log(name,landingDifferenceObserved,Object.values(views).map(v=>v.changed),cost.materialSetupMs,cost.elapsedMs)
  }
  writeFileSync('controls.json',JSON.stringify({x,warm,radius,z,y},null,2))
  // Recreate all three camera pairs from committed saves. The witness
  // view never supplies geometry, camera positions or world state here.
  if(process.argv.includes('--reopen'))for(const n of [1,2]){
    const saved=openWorld(join('homes',String(n),'state',save))
    const actual=saved.current
    assert.equal(saved.revision,1)
    assert.equal(digest(actual),x.proposedState)
    const {screen}=witnessViews(before,actual,recipeRef,3,x.before,x.after)
    assert.deepEqual(screen,x.screen)
    for(const [side,state] of [['before',before],['after',actual]]){
      const view=take(state,screen.part,null)
      assert.equal(view.summary.image,screen.views.resident[side].image)
      if(n===1)writeFileSync('resident-'+side+'.png',view.bytes)
    }
    console.log('PASS reopened',n,digest(actual))
  }
}finally{rmSync(tmp,{recursive:true,force:true})}

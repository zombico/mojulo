// Node 24. Real world saves in an isolated home. The studio lookup is an in-memory fixture.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {registerMojuloLoader} from '../../../control/scripts/register-loader.mjs'
const root=mkdtempSync(join(tmpdir(),'prime-17-'))
process.on('exit',()=>rmSync(root,{recursive:true,force:true}))
Object.assign(process.env,{MOJULO_CONTROL_DIR:fileURLToPath(new URL('../../../control/',import.meta.url)),MOJULO_HOME:root,SQLITE_PATH:join(root,'study.db')})
await registerMojuloLoader()
const {studioRoot}=await import('../../../control/lib/world/named.mjs')
const {invoke:worker}=await import('../../../control/lib/prime-world/bridge.mjs')
const {inherit,digest}=await import('../../../control/lib/prime-world/inherit.mjs')
const {refreshStudio}=await import('../../../control/lib/prime-world/refresh.mjs')
const {createWorld,openWorld}=await import('../../../world/index.mjs')
const {applyManifestPatch}=await import('../../../control/lib/mcp/tools/manifest-patch.js')
const {registerPrimeWorldTools,primeWorldHandler}=await import('../../../control/lib/mcp/tools/prime-world.js')
registerPrimeWorldTools(t=>{
  assert(t.manual.operations.previewRefresh.includes('change'))
  assert(!t.manual.operations.refresh.includes('change'))
})
await assert.rejects(primeWorldHandler({op:'previewRefresh',change:{}},{userRole:'guest'}),/local operator/)
await assert.rejects(primeWorldHandler({op:'refresh',ref:'a',change:{}}),/Unexpected field/)
const bytes=q=>Buffer.byteLength(JSON.stringify(q))
const records=[]
async function run(ref,manifest,change,effect,path,value,exercise){
  const row={ref:'studio-'+ref,manifest},recipeRef=row.ref
  const lookup=id=>id===recipeRef?row:null
  const d=(await inherit({ref,recipeRef,change},lookup)).definition
  const dir=join(studioRoot(),ref)
  const world=createWorld(dir,d)
  if(ref==='trail')assert.deepEqual(world.act({op:'move',x:0,y:.5}).context.collection.picked,[2])
  const snapshot=()=>({ref,definition:world.constitution,tick:world.current.tick,revision:world.revision,state:world.current})
  const invoke=async raw=>{
    const q=JSON.parse(raw)
    assert.equal(q.ref,ref)
    assert.equal(q.op,'inspect')
    return snapshot()
  }
  const preview=change=>refreshStudio({op:'previewRefresh',ref,recipeRef,change},lookup,invoke)
  const key=digest([snapshot(),row])
  const full=await preview()
  const menu=await preview({})
  const find=await preview({effect})
  const test=await preview({path,value})
  const actual=await refreshStudio({op:'previewRefresh',ref,recipeRef,change:{path,value}},lookup,worker)
  assert.deepEqual(actual,test)
  assert.equal(menu.effects[effect],find.count)
  const all=[...find.paths]
  let page=find
  while(page.nextOffset){
    page=await preview({effect,offset:page.nextOffset})
    all.push(...page.paths)
  }
  assert.equal(all.length,find.count)
  assert(menu.widerProbes<=8)
  if(ref==='clock'){
    assert(full.unconfirmed.some(f=>f.path===path))
    assert(all.some(f=>f.path===path&&f.sample===3))
  }
  assert(all.some(f=>f.path===path))
  assert(test.changed.includes(effect))
  assert.equal(test.saved,false)
  assert(!('digest' in test))
  assert(full.manual&&full.edit&&full.fields.length)
  for(const bad of [null,[],{effect:'absent'},{effect,offset:-1},{path,value:NaN},{path,value,extra:true},
      {path:'/__proto__/name',value:1},{path,value:test.from}]){
    await assert.rejects(preview(bad))
  }
  assert.equal(digest([snapshot(),row]),key)
  const after=applyManifestPatch(manifest,[{op:'set',path,value}]).manifest
  const edited={ref:recipeRef,manifest:after}
  await assert.rejects(refreshStudio({op:'previewRefresh',ref,recipeRef,change:{}},()=>edited,invoke),/already changed/)
  const next=await refreshStudio({op:'previewRefresh',ref,recipeRef},()=>edited,invoke)
  for(const [k,v] of Object.entries(test.consequences))assert.deepEqual(next[k],v)
  const result=await exercise({world,test,preview,dir,manifest,edited,ref,recipeRef,invoke,next})
  records.push({ref,effect,path,value,widerProbes:menu.widerProbes,changed:test.changed,unchanged:test.unchanged,consequences:test.consequences,
    bytes:{full:bytes(full),menu:bytes(menu),firstPage:bytes(find),exact:bytes(test)},result})
}
await run('floor',{kind:'floorplan',rooms:[{glyph:'L',x:0,y:0,w:10,h:10},{glyph:'K',x:10,y:0,w:10,h:10}]},
  {},'links','/rooms/1/x',11,async({test,preview})=>{
    assert.deepEqual(test.consequences.removed,['Kitchen → Lounge'])
    await assert.rejects(preview({path:'/rooms/1/x',value:9}),/Overlapping/)
    const wider=await preview({path:'/rooms/1/w',value:11})
    assert(wider.unchanged.includes('links'))
    return {wider:wider.changed,overlap:'refused'}
  })
const pickup='/game/mechanics/0/pickups/0/radius'
await run('trail',{kind:'stage',entities:[{pilotable:true,transform:{pos:[0,0,0]}}],
  game:{mechanics:[{kind:'collect',pickups:[{item:'coin',at:[1,0,0],radius:.25},{item:'coin',at:[0,.5,0],radius:.25}]},
    {kind:'reach-exit',at:[4,0,0]}]}},{required:2},'collection inputs',pickup,.75,
  async({world,dir,test,preview,edited,ref,recipeRef,invoke,next})=>{
    assert(test.unchanged.includes('Trail geometry'))
    assert.deepEqual(test.consequences.slotsMoved,[1])
    await assert.rejects(preview({path:pickup,value:-1}),/collection stage/)
    const before=createWorld(join(root,'before'),world.constitution)
    before.act({op:"move",x:0,y:.5})
    const move={op:'move',x:.5,y:0}
    const first=before.act(move).context.collection
    const apply=worker
    const args={op:'refresh',ref,recipeRef,revision:next.revision,tick:next.tick,digest:next.digest}
    await assert.rejects(refreshStudio({...args,digest:'old'},()=>edited,apply),/Stale source/)
    await assert.rejects(refreshStudio({...args,tick:next.tick+1},()=>edited,apply),/Stale world/)
    const updated=await refreshStudio(args,()=>edited,apply)
    assert(updated.committed)
    assert.equal(updated.motionUnchanged,true)
    assert.deepEqual(openWorld(dir).current.context.collection.picked,[2])
    const second=openWorld(dir).act(move).context.collection
    assert.deepEqual([first.unlocked,second.unlocked],[false,true])
    return {move,motionUnchanged:updated.motionUnchanged,unlocked:[first.unlocked,second.unlocked]}
  })
await run('clock',{kind:'mechanics-view',scenario:'pendulum',length:1,g:9.81,angle:15},
  {secondsPerTurn:.4},'Near periodSeconds','/length',4,async({test,preview})=>{
    assert(test.changed.includes('time'))
    const flat=await preview({path:'/length',value:1.01})
    assert.deepEqual(flat.changed,[])
    const small=await preview({path:'/length',value:2.1})
    assert(small.changed.includes('Near periodSeconds')&&small.unchanged.includes('time'))
    return {withinClamp:flat.changed,smallChange:small.consequences.halfPeriodTicks}
  })
console.log(JSON.stringify(records,null,2))

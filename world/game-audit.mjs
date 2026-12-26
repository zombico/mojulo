// Source checkout only. Exercise the actual builders without loading a page or changing a user's save.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'
import {composeLive,composeControllable,emissionSource,EMISSION,EMISSION_OPT_IN} from '../control/lib/graph/worlds/controllable/compose.js'
import * as greybox from '../control/lib/graph/level/greybox-scene.js'
import {createWorld,openWorld,reciprocalWorld} from './index.mjs'
import {checkpoint} from './host.mjs'
import pins from '../docs/4.0/phase-23-baselines.json' with {type:'json'}

const engines=[
  ['live',composeLive(),greybox],
  ['emitted',runInNewContext(emissionSource({heave:true,clock:true})),greybox]
]
if(process.argv.includes('--history')){
  // Four import-free modules at the reviewed main revision. Never evaluate a supplied recipe.
  async function historical(path){
    const sha=pins.blobs['control/lib/graph/'+path+'.js'][0]
    const bytes=execFileSync('git',['cat-file','blob',sha],{cwd:fileURLToPath(new URL('../',import.meta.url))})
    return import('data:text/javascript;base64,'+bytes.toString('base64'))
  }
  const builder=name=>historical('worlds/controllable/'+name)
  const {buildCore}=await builder('core')
  const {buildRulesBasic}=await builder('rules-basic')
  const {buildHeave}=await builder('heave')
  engines.push(['main',composeControllable([buildCore,buildRulesBasic,buildHeave]),await historical('level/greybox-scene')])
}

function probe([name,E,G],{recipe,space},lift){
  // 3.3 main can read the geometry subset. Keep the metadata in the Prime save.
  const manifest={kind:'greybox',blocks:recipe.blocks}
  if(name==='main'){
    assert.throws(()=>G.readGreybox(manifest),/block's word/)
    manifest.blocks=recipe.blocks.map(({at,size,turn=0,tone})=>({at,size,turn,tone}))
  }
  const {blocks}=G.readGreybox(manifest)
  const colliders=G.greyboxColliders(blocks)
  const {radius,height}=space.body
  const pilot={id:'Iva',pilotable:true,transform:{pos:[...space.position],heading:Math.PI/2},
    rule:{type:'walk',speed:2,collideRadius:radius,collideHeight:height}}
  const state=E.createWorld({entities:[pilot],pilot:'Iva',colliders,
    ...(lift?{heave:{pieces:[{id:'crate',...colliders[7]}]}}:{})})
  const dt=1/60
  if(lift){
    E.stepWorld(state,{act:true},dt)
    assert.equal(state.heave.held,'crate')
    return
  }
  for(let i=0;i<60;i++)E.stepWorld(state,{forward:1},dt)
  assert.ok(Math.abs(state.time-1)<1e-8)
  return Array.from(state.byId.Iva.transform.pos,n=>Number(n.toFixed(5)))
}

for(const [,E] of engines.slice(0,2)){
  const state=E.createWorld({tempo:{moments:[{on:'strike',scale:.25,hold:2}]}})
  E.tempoMoment(state,'strike')
  for(let i=0;i<60;i++)E.stepWorld(state,{},1/60)
  assert.ok(Math.abs(state.tempo.real-1)<1e-8)
  assert.ok(Math.abs(state.time-.25)<1e-8)
}

const dir=mkdtempSync(join(tmpdir(),'game-audit-'))
try{
  // A separate save exposes the gap between oriented sweeps and axis-aligned bounds.
  const edge=createWorld(join(dir,'edge'),reciprocalWorld())
  edge.act({op:'move',x:0,y:-1})
  edge.act({op:'move',x:0,y:-.88})
  assert.equal(edge.current.context.space.position[1],-.88)
  const w=createWorld(join(dir,'play'),reciprocalWorld())
  const ask={op:'recruit',block:8,who:'Ren'},reach={op:'reach',block:8},slide={op:'slide',block:8,direction:'east'}
  for(const a of [{op:'learn',from:'Ren',skill:'signals'},{op:'move',x:0,y:-1},reach,slide,ask,ask])w.act(a)
  const before=w.current.context
  assert.equal(before.recipe.blocks[7].massKg,80)
  assert.deepEqual(before.space.replies.map(r=>r.decision),['duty','need'])
  assert.equal(before.space.paths[0].block,8)
  assert.throws(()=>w.act(slide),/Too heavy alone/)
  const saved=checkpoint(join(dir,'play'))
  const blocked=engines.map(engine=>{
    probe(engine,before,true)
    return probe(engine,before,false)
  })
  assert.deepEqual(checkpoint(join(dir,'play')),saved)
  for(const a of [{op:'spin',limit:1},reach,ask,slide])w.act(a)
  const after=openWorld(join(dir,'play')).current.context
  assert.equal(after.space.reply.decision,'accept')
  assert.equal(after.space.paths[0].blocked,null)
  assert.deepEqual(after.recipe.blocks[7].at,[.85,0,0])
  const moved=engines.map(engine=>probe(engine,after,false))
  console.log({base:EMISSION.length,optional:Object.keys(EMISSION_OPT_IN).length})
  for(const [i,[name]] of engines.entries())console.log(name,{blocked:blocked[i],moved:moved[i],liftWithoutConsent:true})
  assert.deepEqual(blocked[0],blocked[1])
  assert.deepEqual(moved[0],moved[1])
  for(const [i] of engines.entries()){
    assert.ok(blocked[i][1]<edge.current.context.space.position[1])
    assert.deepEqual(moved[i],[0,1,0])
  }
  w.act({op:'walk',to:'Tower'})
  assert.equal(openWorld(join(dir,'play')).current.at,'Tower')
  console.log('PASS game comparison and Prime return')
}finally{rmSync(dir,{recursive:true,force:true})}

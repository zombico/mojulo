// Exercise ownership, refusal and eviction cheaply with a tiny compiler double.
// run.mjs separately compares the production compiler and all four real layers.
import assert from 'node:assert/strict'
import {syncBuiltinESMExports} from 'node:module'
import child from 'node:child_process'
import {writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {digest} from '../../../world/recipe-node.mjs'
import fixture from '../03/chamber.json' with {type:'json'}
const calls=[]
let failedDir
const original=child.execFileSync
child.execFileSync=(_,args,{input})=>{
  assert(args[0].endsWith('stage-compiler.mjs'))
  const value=JSON.parse(input)
  const page=m=>'const CAMS = [{"pos":[0,1,2],"target":[3,4,5],"vfov":60}];\nconst GROUPS = [{"name":"room"}];\n'+JSON.stringify(m)
  calls.push(value)
  if(!Array.isArray(value))return page(value)
  assert(value.length<=4)
  for(const [i,m] of value.entries()){
    writeFileSync(join(args[1],String(i)),page(m))
    if(m.rooms[0].id==='failure'){failedDir=args[1];throw Error('test interruption')}
  }
  return ''
}
syncBuiltinESMExports()
try{
  const {prepareStage,prepareStages,stageStats}=await import('../../../world/stage-node.mjs')
  const pin=m=>({kind:'stage',digest:digest(m),manifest:m})
  const load=m=>prepareStage(pin(m),{})
  const a=load(fixture)
  a.camera.pos[0]=99
  a.groups.length=0
  a.gzip='changed'
  const b=load(fixture)
  assert.equal(calls.length,1)
  assert.equal(b.camera.pos[0],0)
  assert.deepEqual(b.groups,['room'])
  assert.notEqual(b.gzip,'changed')
  const variant=n=>{const m=structuredClone(fixture);m.lights[0].radius=n;return m}
  assert.throws(()=>prepareStage({...pin(fixture),manifest:variant(2)},{}),/Invalid stage binding/)
  const moves=Array.from({length:7},(_,i)=>({region:'Quay',index:0,at:[i,1,1]}))
  const def=m=>({recipes:{Quay:pin(m)}})
  const family=prepareStages(def(fixture),moves)
  assert.equal(Object.keys(family).length,8)
  assert.deepEqual(calls.slice(1).map(v=>v.length),[4,3])
  assert.equal(stageStats().entries,8)
  assert.equal(stageStats().compiled,8)
  load(variant(10))
  assert.equal(stageStats().entries,8)
  load(fixture)
  assert.equal(stageStats().compiled,10)
  const fresh=variant(2)
  delete fresh.geocube.palette.seed
  load(fresh);load(fresh)
  assert.equal(stageStats().compiled,12)
  const broken=structuredClone(fixture)
  broken.rooms[0].id='failure'
  assert.throws(()=>prepareStages(def(broken),moves),/test interruption/)
  assert(!existsSync(failedDir))
  assert.equal(stageStats().compiled,12)
  const before=calls.length
  assert.throws(()=>prepareStages(def(fixture),[...moves,{region:'Quay',index:0,at:[2,2,2]}]),/Invalid stage/)
  assert.equal(before,calls.length)
  console.log('PASS isolated caller edits, stale pin, 4+3, bounded eviction, unseeded, failed batch, invalid family')
}finally{
  child.execFileSync=original
  syncBuiltinESMExports()
}

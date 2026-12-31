// Independent count of scheduled compiles. This replays the exact input
// digests with a tiny emitter double and does not contribute timing data.
import {syncBuiltinESMExports} from 'node:module'
import child from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fixture from '../03/chamber.json' with {type:'json'}
const records=[]
let calls=[]
const original=child.execFileSync
child.execFileSync=(exe,args,{input})=>{
  assert(args[0].endsWith('stage-compiler.mjs'))
  const v=JSON.parse(input)
  calls.push(Array.isArray(v)?v.length:1)
  const page='const CAMS = [{"pos":[0,1,2],"target":[3,4,5],"vfov":60}];\nconst GROUPS = [{"name":"room"}];'
  if(!Array.isArray(v))return page
  for(const [i] of v.entries())writeFileSync(join(args[1],String(i)),page)
}
syncBuiltinESMExports()
try{
  for(const root of process.argv.slice(2)){
    const load=p=>import(pathToFileURL(resolve(root,'world',p+'.mjs')))
    const {prepareStages,prepareStage}=await load('stage-node')
    const {digest}=await load('recipe-node')
    const moves=[{at:[5,4.6,2.4]},{cast:'authored'},{cast:'authored',color:'#428fff'}]
      .map(edit=>({region:'Quay',index:0,...edit}))
    const m=structuredClone(fixture),display={}
    const pin=()=>({kind:'stage',manifest:m,digest:digest(m)})
    const build=()=>assert.equal(Object.keys(prepareStages({recipes:{Quay:pin()}},moves)).length,4)
    calls=[]
    prepareStage(pin(),display)
    prepareStage(pin(),display)
    build()
    build()
    m.lights[0].intensity=2.3
    prepareStage(pin(),display)
    build()
    prepareStage(pin(),{})
    records.push(calls)
  }
  assert.deepEqual(records,[Array(15).fill(1),[1,3,1,3]])
  console.log(JSON.stringify(records))
}finally{
  child.execFileSync=original
  syncBuiltinESMExports()
}

import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,shrineWorld} from '../../world/index.mjs'
import {createProjection,createMaterials,cpuFrame,retainedCPU} from '../../world/render/frame.mjs'
import {detailReview} from '../../world/render/detail-review.mjs'

const dir=mkdtempSync(join(tmpdir(),'review-'))
try{
  const world=createWorld(dir,shrineWorld())
  const frame=createProjection()(world.current,{angle:0,pitch:-24})
  const materials=createMaterials(new Uint8Array(512*512*4))
  const view=retainedCPU().draw(frame,materials,{coverage:true,gas:0})
  const {w,h,meritMap}=view
  const ref=cpuFrame(frame,materials).rgb
  const offset=i=>3*i+1+Math.floor(i/w)
  function sample(i){
    assert.equal(meritMap[i],3)
    const j=offset(i)
    return ref[j]*65536+ref[j+1]*256+ref[j+2]
  }
  function errors(rgb){
    let count=0
    for(let i=0;i<w*h;i++){
      const j=offset(i)
      if([0,1,2].some(k=>Math.abs(ref[j+k]-rgb[j+k])>4))count++
    }
    return count
  }
  const before=errors(view.rgb),review=detailReview()
  const result=review(view,{epoch:1,gas:512,sample})
  const after=errors(result.rgb)
  const eligible=[]
  meritMap.forEach((v,i)=>{if(v===3)eligible.push(i)})
  const uniform=view.rgb.slice()
  for(let k=0;k<result.spent;k++){
    const i=eligible[Math.floor((k+.5)*eligible.length/result.spent)]
    const j=offset(i)
    uniform.set(ref.subarray(j,j+3),j)
  }
  console.log({w,h,deferred:view.merit.deferredSamples,before,after,spent:result.spent,
    repaired:result.repairs.length,uniformRepaired:before-errors(uniform)})
  assert.equal(result.spent,new Set(result.tested).size)
  assert.ok(result.spent<=512)
  assert.equal(before-after,result.repairs.length)
  assert.equal(errors(view.rgb),before)
  assert.ok(after<before)
}finally{rmSync(dir,{recursive:true,force:true})}

const fixture={w:8,h:2,rgb:new Uint8Array(50),meritMap:new Uint8Array(16).fill(3)}
fixture.meritMap.set([0,1,2])
const review=detailReview()
const run=(value,gas=8,epoch=1)=>review(fixture,{gas,epoch,sample:()=>value})
assert.equal(run(0,0).spent,0)
assert.equal(run(0x040404).spent,1)
assert.equal(run(0xffffff).spent,8)
assert.equal(run(0).spent,4)
assert.equal(run(0).spent,1)
assert.equal(run(0xff).spent,8)
assert.deepEqual(run(0,8,2).tested,[3])
assert.throws(()=>run(0,Infinity))
assert.throws(()=>run(-1))
assert.deepEqual(run(0,1,2).tested,[4])
assert.equal(new Set(Array.from({length:13},()=>run(0,1).tested[0])).size,13)
const all=run(0xff,200)
assert.equal(all.repairs.length,13)
assert.equal(all.rgb[24],255)
assert.equal(all.rgb[25],0)
assert.equal(all.rgb[49],255)
assert.ok(fixture.rgb.every(x=>x===0))
fixture.meritMap.fill(1)
assert.equal(run(0xff).spent,0)

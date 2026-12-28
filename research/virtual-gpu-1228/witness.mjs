import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,shrineWorld} from '../../world/index.mjs'
import {createProjection,createMaterials,cpuFrame,retainedCPU,version} from '../../world/render/frame.mjs'
import {surfaceWork} from '../../world/render/manifestation.mjs'
import {detailReview} from '../../world/render/detail-review.mjs'
import {pixelWitness} from '../../world/render/pixel-witness.mjs'

const materials=createMaterials(new Uint8Array(512*512*4))
const offset=(k,w)=>3*k+1+Math.floor(k/w)
function read({rgb,w},k){
  const i=offset(k,w)
  return rgb[i]*65536+rgb[i+1]*256+rgb[i+2]
}
let checked=0
function compare(label,frame,all=false){
  const probe=pixelWitness(frame,materials)
  const {width:w,height:h}=frame.packet.viewBox
  const n=w*h,keys=new Set([0,w-1,n-w,n-1,Math.floor(h/2)*w+Math.floor(w/2)])
  for(let i=0;i<(all?n:4096);i++)keys.add(all?i:Math.floor((i+.5)*n/4096))
  assert.throws(()=>probe.sample(-1),RangeError)
  assert.throws(()=>probe.sample(n),RangeError)
  assert.throws(()=>probe.sample(.5),RangeError)
  assert.equal(probe.stats().queries,0)
  const answers=Uint32Array.from(keys,k=>probe.sample(k))
  const ref=cpuFrame(frame,materials)
  let index=0
  for(const k of keys)assert.equal(answers[index++],read(ref,k),label+' pixel '+k)
  assert.equal(probe.stats().queries,keys.size)
  assert.ok(probe.stats().shades<=keys.size)
  checked+=keys.size
  console.log(label,probe.stats())
}

function boundaries(){
  const quad=(y,fill,y2=y)=>({fill,corners:[[-1,y,-1],[1,y2,-1],[1,y2,1],[-1,y,1]]})
  const packet={viewBox:{width:91,height:53},bg:'#123456',faces:[],
    cameras:[{worldFraming:{cameraPosition:[0,0,0],lookAt:[0,1,0],horizontalFov:90}}]}
  const frame={version,packet},mid=26*91+45
  assert.equal(pixelWitness(frame,materials).inspect(mid).face,null)
  packet.faces=[quad(.05,'#ffffff'),quad(8001,'#ffffff'),quad(3,'#abcdef'),quad(1,'#ff0000'),quad(1,'#00ff00')]
  const hit=pixelWitness(frame,materials).inspect(mid)
  assert.equal(hit.face,3)
  assert.deepEqual(hit.position,[0,1,0])
  compare('ties and clipping',frame,true)
  packet.faces=[quad(1.5,'#336699'),quad(.04,'#cc8855',3),quad(1,'#eeaa11',8100)]
  compare('crossing both planes',frame,true)
  // A second equal double may exceed the rounded-down depth buffer.
  packet.faces=[quad(25,'#ff0000'),quad(25,'#00ff00')]
  assert.equal(pixelWitness(frame,materials).inspect(mid).face,1)
  compare('float depth',frame,true)
}

function integration(frame){
  const view=retainedCPU().draw(frame,materials,{coverage:true,gas:0})
  const probe=pixelWitness(frame,materials)
  const opts={epoch:1,gas:512}
  const result=detailReview()(view,{...opts,sample:probe.sample})
  assert.equal(probe.stats().queries,result.spent)
  assert.equal(result.spent,512)
  assert.ok(result.repairs.length>0)
  const ref=cpuFrame(frame,materials)
  const expected=detailReview()(view,{...opts,sample:k=>read(ref,k)})
  assert.deepEqual(result.tested,expected.tested)
  assert.deepEqual(result.repairs,expected.repairs)
  assert.ok(Buffer.from(result.rgb).equals(Buffer.from(expected.rgb)))
  console.log('review',probe.stats(),result.repairs.length,'repairs')
}

function measure(frame){
  const now=()=>performance.now(),samples={}
  function timed(key,fn){
    const start=now(),value=fn()
    ;(samples[key]??=[]).push(now()-start)
    return value
  }
  for(let i=0;i<7;i++){
    const probe=timed('prepare',()=>pixelWitness(frame,materials))
    const one=timed('one',()=>probe.sample(372600))
    const batch=timed('batch512',()=>Array.from({length:512},(_,j)=>probe.sample(j*1453)))
    const ref=timed('full',()=>cpuFrame(frame,materials))
    assert.equal(one,read(ref,372600))
    batch.forEach((rgb,j)=>assert.equal(rgb,read(ref,j*1453)))
  }
  console.log('median ms',Object.fromEntries(Object.entries(samples).map(([key,v])=>
    [key,+v.sort((a,b)=>a-b)[3].toFixed(4)])))
}

const dir=mkdtempSync(join(tmpdir(),'witness-'))
try{
  boundaries()
  const original=createWorld(join(dir,'original'),shrineWorld())
  const base=createProjection()(original.current,{angle:0,pitch:-24})
  compare('original',base,process.argv.includes('--all'))
  integration(base)
  const seed=shrineWorld()
  seed.shrine.cargo='unloading'
  const world=createWorld(join(dir,'cargo'),seed),project=createProjection()
  const fixed={angle:0,pitch:-24}
  const first=project(world.current,fixed)
  compare('entrance',first)
  integration(first)
  if(process.argv.includes('--time'))measure(first)
  materials.field.forEach((_,i,a)=>a[i]=(i*73^(i>>8))&255)
  materials.work=surfaceWork('combined',16)
  world.act({op:'move',x:0,y:-1})
  world.act({op:'reach',block:4})
  const held=project(world.current,fixed)
  compare('held',held)
  world.act({op:'slide',block:4,direction:'east'})
  const moved=project(world.current,fixed)
  compare('moved',moved)
  const turned=project(world.current,{angle:47,pitch:-10})
  compare('turned',turned)
  const small=structuredClone(turned)
  small.packet.viewBox={width:181,height:103}
  compare('small',small,true)
  console.log(checked,'RGB checks passed')
}finally{rmSync(dir,{recursive:true,force:true})}

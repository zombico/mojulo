import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,shrineWorld} from '../../world/index.mjs'
import {createProjection,createMaterials,cpuFrame} from '../../world/render/frame.mjs'
import {rememberView,moveView,difference} from '../../world/render/moving-witness.mjs'
import {traceContradictions} from '../../world/render/contradiction.mjs'

const dir=mkdtempSync(join(tmpdir(),'indra-'))
try{
  const seed=shrineWorld()
  seed.shrine.cargo='unloading'
  const world=createWorld(dir,seed),project=createProjection()
  const materials=createMaterials(new Uint8Array(512*512*4))
  world.act({op:'move',x:0,y:-1})
  world.act({op:'reach',block:4})
  const old=project(world.current,{angle:0,pitch:-24})
  const history=rememberView(old,cpuFrame(old,materials),1)
  world.act({op:'slide',block:4,direction:'east'})
  for(const angle of [0,2]){
    const frame=project(world.current,{angle,pitch:-24})
    const view=moveView(history,frame,1)
    const {w,h}=view
    const run=(limit,probes=16)=>traceContradictions(view,materials,{limit,probes})
    assert.equal(run(0).spent,0)
    const small=run(512),result=run(4096),baseline=run(result.spent,result.spent)
    assert.ok(small.spent<=512&&result.spent<=4096)
    const ref=cpuFrame(frame,materials)
    const current=rememberView(frame,ref,1)
    // Identical full-detail fallback in holes isolates inheritance errors.
    const before=ref.rgb.slice(),after=ref.rgb.slice()
    let errors=0,wrong=0,x0=w,y0=h,x1=0,y1=0
    function put(buffer,j,v){
      buffer[j]=v>>16;buffer[j+1]=v>>8;buffer[j+2]=v
    }
    for(const k of view.candidates){
      const x=k%w,y=Math.floor(k/w),j=3*k+1+y
      const rgb=(ref.rgb[j]<<16)|(ref.rgb[j+1]<<8)|ref.rgb[j+2]
      const mismatch=current.owner[k]!==view.owner[k]
      if(mismatch)wrong++
      const bad=mismatch||difference(rgb,view.color[k])>4
      if(bad)errors++
      put(before,j,view.color[k])
      put(after,j,result.repairs.get(k)??view.color[k])
      if(result.repairs.has(k)){
        assert.ok(bad)
        assert.equal(result.repairs.get(k),rgb)
        x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
      }
    }
    console.log({angle,errors,wrong,small:small.repairs.size,spent:result.spent,
      spread:baseline.repairs.size,repaired:result.repairs.size,x0,y0,x1,y1})
    if(angle===0){
      assert.equal(Buffer.compare(after,ref.rgb),0)
      assert.equal(errors,result.repairs.size)
    }
    if(process.argv[2])for(const [label,pixels] of Object.entries({before,after,reference:ref.rgb})){
      const data=Buffer.alloc(w*h*3)
      for(let y=0;y<h;y++)data.set(pixels.subarray(y*(3*w+1)+1,(y+1)*(3*w+1)),y*3*w)
      writeFileSync(join(process.argv[2],label+angle+'.ppm'),Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),data]))
    }
  }
}finally{rmSync(dir,{recursive:true,force:true})}

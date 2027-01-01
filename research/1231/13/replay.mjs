// Node 24. Read the sealed 12 observations only. Neither save is altered.
import {readFileSync,writeFileSync} from 'node:fs'
import {hash} from 'node:crypto'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {digest} from '../../../world/recipe-node.mjs'
import {trailOwner} from '../../../world/participation.mjs'
import {createProjection,createMaterials,cpuFrame,inspectPixel,retainedCPU,packFrame} from '../../../world/render/frame.mjs'
import {changes} from '../../../world/render/changes.mjs'
import {stillwater} from '../../../world/render/stillwater.mjs'
import {png} from '../../../world/virtual-gpu.mjs'
const [input,out]=process.argv.slice(2)
const read=name=>JSON.parse(readFileSync(join(input,name+'.json')))
const save=(name,bytes)=>writeFileSync(join(out,name),bytes)
const controls=read('controls'),rows=[]
function hydrate({state,definition}){
  const pin=definition.recipes.Trail,r=state.context.recipe
  assert.equal(digest(pin.manifest),pin.digest)
  assert.equal(pin.digest,r.digest)
  assert.equal(pin.ref,r.ref)
  assert.deepEqual(pin.manifest.blocks,r.blocks)
  assert.deepEqual([state.at,state.tick,state.gas],['Trail',14,10])
  r.trail=trailOwner(pin)
  return state
}
const start=hydrate(read('check/start'))
const mats=createMaterials(stillwater()),w=840,h=434
for(const [edit,id] of [['x',1],['radius',9]]){
  const end=hydrate(read('check/end-'+id).final)
  const {lens,views}=controls[edit].screen
  for(const [name,view] of Object.entries({resident:{},down:{pitch:-72},inspection:lens})){
    const ref=views[name],project=createProjection(),session=retainedCPU()
    function frame(source,legacy=false){
      const s=structuredClone(source),space=s.context.space
      if(view.eye){
        space.position=view.eye.slice()
        space.position[2]-=space.body.height*.91
        space.paths=[]
      }
      if(legacy)delete s.context.recipe.trail
      const f=project(s,view)
      f.packet.viewBox={width:w,height:h}
      assert.equal(!!f.packet.trail,!legacy)
      return f
    }
    const a=frame(start),b=frame(end),row={edit,name,original:ref.plan.redraw}
    const key=edit+'-'+name
    const f=changes(a,b),gpu=changes(a,b,null,true)
    const mask=new Uint8Array(h*(w*3+1))
    let first
    for(const [side,shot] of [['before',a],['after',b]]){
      const warm=session.draw(shot,mats)
      const cold=cpuFrame(shot,mats)
      assert(Buffer.from(warm.rgb).equals(Buffer.from(cold.rgb)))
      const bytes=png(w,h,cold.rgb)
      assert.equal(hash('sha256',bytes),ref[side].image)
      save(key+'-'+side+'.png',bytes)
      if(!first){first=cold.rgb;continue}
      assert.equal(warm.changes.redraw,f.redraw)
      let changed=0
      for(let k=0;k<w*h;k++){
        const i=3*k+1+Math.floor(k/w)
        const diff=[0,1,2].some(j=>cold.rgb[i+j]!==first[i+j])
        const planned=f.mask?f.mask[k]:f.redraw===w*h
        if(diff){changed++;assert(planned)}
        mask.set(diff?[255,191,89]:planned?[46,152,154]:[15,25,37],i)
      }
      assert.equal(changed,ref.changed)
      save(key+'-mask.png',png(w,h,mask))
      const sample=ref.after.sample
      if(sample){
        const p=inspectPixel(shot,sample.x,sample.y,mats)
        assert.equal(p.address,sample.address)
        assert.equal(p.owner.revision,end.context.recipe.digest)
        assert.equal(p.owner.role,'pickup')
        assert(packFrame(shot).vertices.byteLength>p.vertexByteOffset)
        row.hit={x:sample.x,y:sample.y,address:p.address,rgb:sample.rgb,owner:p.owner,offset:p.vertexByteOffset}
      }
      Object.assign(row,{changed,redraw:f.redraw,reason:f.reason,gpuPlan:gpu.redraw,gpuReason:gpu.reason})
    }
    // Alternate the two packets. Include bookkeeping, material checks, result
    // copies and reverse edits. Compare to the direct full CPU rasterizer.
    const old=[frame(start,true),frame(end,true)],previous=retainedCPU()
    assert.equal(changes(...old).redraw,ref.plan.redraw)
    previous.draw(old[1],mats)
    const times=[[],[],[]],wall=[[],[],[]],order=[[0,1,2],[1,2,0],[2,0,1],[0,2,1],[2,1,0],[1,0,2]]
    for(let i=0;i<14;i++){
      const s=i%2?b:a,images=[]
      for(const j of order[Math.floor(i/2)%6]){
        const t=performance.now(),base=process.threadCpuUsage()
        images[j]=j===0?cpuFrame(s,mats):j===1?session.draw(s,mats):previous.draw(old[i%2],mats)
        const {user,system}=process.threadCpuUsage(base)
        if(i>=2){
          times[j].push((user+system)/1000)
          wall[j].push(+(performance.now()-t).toFixed(2))
        }
      }
      assert(Buffer.from(images[1].rgb).equals(images[0].rgb))
      assert(Buffer.from(images[2].rgb).equals(images[0].rgb))
    }
    const [fullMs,heldMs,legacyMs]=times.map(t=>{
      const sorted=t.map(n=>+n.toFixed(2)).sort((x,y)=>x-y)
      return +((sorted[5]+sorted[6])/2).toFixed(2)
    })
    console.log(key,f.reason,f.redraw,gpu.redraw,fullMs,heldMs,legacyMs)
    rows.push({...row,fullMs,heldMs,legacyMs,wall,samples:times.map(t=>t.map(n=>+n.toFixed(2)))})
  }
}
save('trail.json',JSON.stringify(rows,null,2)+'\n')

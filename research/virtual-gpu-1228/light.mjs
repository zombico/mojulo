import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,shrineWorld} from '../../world/index.mjs'
import {createProjection,createMaterials} from '../../world/render/frame.mjs'
import {softLight} from '../../world/render/soft-light.mjs'

const dir=mkdtempSync(join(tmpdir(),'light-'))
const materials=createMaterials(new Uint8Array(512*512*4))
const fixed={angle:0,pitch:-24}
function error(a,b){
  let sum=0,bad=0
  for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++){
    const k=y*(a.w*3+1)+1+x*3
    let peak=0
    for(let j=k;j<k+3;j++){
      const d=Math.abs(a.rgb[j]-b.rgb[j])
      peak=Math.max(peak,d)
      sum+=d*d
    }
    if(peak>4)bad++
  }
  return {rmse:Math.sqrt(sum/(a.w*a.h*3)),bad}
}
function save(name,{rgb,w,h}){
  const data=Buffer.alloc(w*h*3)
  for(let y=0;y<h;y++)data.set(rgb.subarray(y*(3*w+1)+1,(y+1)*(3*w+1)),y*3*w)
  writeFileSync(join(process.argv[2],name+'.ppm'),Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),data]))
}
function replay(name,old,frame,options={}){
  const draw=softLight()
  let prepaid=0
  for(let i=0;i<7;i++)prepaid+=draw(old,materials).stats.spent
  const after=draw(frame,materials,options)
  const before=softLight()(frame,materials,options)
  const ref=softLight()(frame,materials,{...options,rays:64})
  assert.ok(before.stats.sites>0)
  assert.equal(before.stats.spent,after.stats.spent)
  const a=error(before,ref),b=error(after,ref)
  console.log(name,{...after.stats,prepaid},a,b)
  if(name==='blocker')assert.ok(after.stats.invalid>0)
  if(name==='colour')assert.equal(after.stats.reused,after.stats.sites)
  if(name==='direction'){
    assert.equal(after.stats.reused,0)
    assert.equal(error(after,before).rmse,0)
  }
  if(['slide','turn','blocker','colour'].includes(name)){
    assert.ok(b.rmse<a.rmse)
    assert.ok(after.stats.reused>0)
    if(process.argv[2])for(const [key,image] of Object.entries({before,after,ref}))save(name+key,image)
  }
  // Refill to the reference ceiling. A stale visibility sum would survive.
  const full=draw(frame,materials,{...options,rays:64})
  assert.equal(error(full,ref).rmse,0)
}
try{
  const seed=shrineWorld()
  seed.shrine.cargo='unloading'
  const world=createWorld(dir,seed),project=createProjection()
  world.act({op:'move',x:0,y:-1})
  world.act({op:'reach',block:4})
  const held=project(world.current,fixed)
  world.act({op:'slide',block:4,direction:'east'})
  const moved=project(world.current,fixed)
  replay('slide',held,moved)
  replay('turn',moved,project(world.current,{angle:12,pitch:-24}))
  replay('colour',moved,project(world.current,{...fixed,sun:'#ff8866'}))
  // Controlled edit to the render packet to force a moving shadow across the pier.
  const edited=structuredClone(moved)
  for(const f of edited.packet.faces)if(f.part==='harbour-v1/cargo')
    for(const p of f.corners){p[0]-=1.65;p[1]+=2.2}
  replay('blocker',moved,edited)
  replay('direction',moved,moved,{direction:[.3,-.55,.76]})
}finally{rmSync(dir,{recursive:true,force:true})}

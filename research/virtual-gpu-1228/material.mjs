import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,shrineWorld} from '../../world/index.mjs'
import {createProjection,createMaterials,cpuFrame} from '../../world/render/frame.mjs'
import {surfaceMemory} from '../../world/render/surface-memory.mjs'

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
function trial(name,old,frame,options={}){
  const draw=surfaceMemory()
  const warm=draw(old,{samples:6})
  const after=draw(frame,options)
  const cold=surfaceMemory()(frame,options)
  const ref=surfaceMemory()(frame,{...options,samples:8})
  assert.equal(cold.stats.spent,after.stats.spent)
  const a=error(cold,ref),b=error(after,ref)
  console.log(name,{...after.stats,prior:warm.stats.spent},a,b)
  if(name==='reset')assert.equal(after.stats.reused,0)
  else assert.ok(b.rmse<a.rmse)
  if(process.argv[2]&&name!=='reset'){
    const stock=cpuFrame(frame,materials)
    for(const [k,img] of Object.entries({stock,cold,after,ref}))save(name+k,img)
  }
  assert.equal(error(draw(frame,{...options,samples:8}),ref).rmse,0)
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
  trial('cargo',held,moved)
  trial('rain',moved,moved,{wet:1})
  trial('lens',moved,project(world.current,{...fixed,angle:12}))
  trial('sunset',moved,project(world.current,{...fixed,sun:'#ff8855'}))
  trial('reset',moved,moved,{revision:1})
}finally{rmSync(dir,{recursive:true,force:true})}

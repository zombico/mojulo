// Counterfactual pixel budgets, NOT timings. All samples come from full CPU
// references. Only the verifier may look at unscheduled colours.
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync,mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {createWorld,shrineWorld,openWorld} from '../../world/index.mjs'
import {checkpoint} from '../../world/host.mjs'
import {createMaterials,createProjection,cpuFrame} from '../../world/render/frame.mjs'

const root=mkdtempSync(join(tmpdir(),'shrine-reuse-'))
const all=[0,0,1200,620]
// For opaque, locally shaded faces under a fixed lens. Fall back on
// near-plane crossings. This is not valid for cast light or reflections.
function bounds(packet,face){
  const {cameraPosition:eye,lookAt,horizontalFov}=packet.cameras[0].worldFraming
  const [a,b,c]=lookAt.map((v,i)=>v-eye[i]),d=Math.hypot(a,b)
  const f=600/Math.tan(horizontalFov*Math.PI/360)
  let l=1200,t=620,r=0,h=0
  for(const p of face.corners){
    const [x,y,z]=p.map((v,i)=>v-eye[i]),depth=x*a+y*b+z*c
    if(depth<=.1)return all
    const u=600+f*(b*x-a*y)/d/depth,v=310-f*(d*z-c*(a*x+b*y)/d)/depth
    l=Math.min(l,Math.floor(u)-1);t=Math.min(t,Math.floor(v)-1)
    r=Math.max(r,Math.ceil(u)+1);h=Math.max(h,Math.ceil(v)+1)
  }
  return [Math.max(0,l),Math.max(0,t),Math.min(1200,r),Math.min(620,h)]
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function damage(a,b){
  if(!same(a.cameras,b.cameras)||a.bg!==b.bg)return [all]
  const rects=[]
  for(let i=0;i<Math.max(a.faces.length,b.faces.length);i++){
    const x=a.faces[i],y=b.faces[i]
    if(same(x,y))continue
    if(x)rects.push(bounds(a,x))
    if(y)rects.push(bounds(b,y))
  }
  return rects
}
function compare(prev,next,rects){
  const {w,h,rgb}=next
  assert.deepEqual([w,h],[1200,620])
  const mask=new Uint8Array(w*h)
  for(const [l,t,r,b] of rects)if(l<r)for(let y=t;y<b;y++)mask.fill(1,y*w+l,y*w+r)
  let requests=0,wrong=0,abs=0
  for(let y=0,i=0,k=0;y<h;y++){
    i++
    for(let x=0;x<w;x++,k++,i+=3){
      // One parity of a 2x2 pattern plus any invalidated samples.
      if(mask[k]||(!(x%2)&&!(y%2))){requests++;continue}
      const e=Math.abs(rgb[i]-prev.rgb[i])+Math.abs(rgb[i+1]-prev.rgb[i+1])+Math.abs(rgb[i+2]-prev.rgb[i+2])
      if(e)wrong++
      abs+=e
    }
  }
  return {requests,wrong,mae:+(abs/(3*w*h)).toFixed(5)}
}
try{
  let field=process.argv[2]
  if(!field){
    mkdirSync(join(root,'lab'))
    execFileSync(process.execPath,[fileURLToPath(new URL('../rendering-24a/bake.mjs',import.meta.url))],{cwd:root})
    field=join(root,'lab/field24576.bin')
  }
  const bytes=readFileSync(field)
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'cbf770fbf07b6b0d1e2a70cfd6be159871fe3a566ae07fc85148c8c261474225')
  const mat=createMaterials(bytes),project=createProjection(),seed=shrineWorld()
  seed.shrine.cargo='unloading'
  const path=join(root,'world'),w=createWorld(path,seed)
  w.act({op:'move',x:0,y:-1})
  w.act({op:'reach',block:4})
  const read=(world,angle=0)=>{
    const frame=project(world.current,{angle,pitch:-24})
    return {pin:world.current.context.recipe.digest,packet:frame.packet,pixels:cpuFrame(frame,mat)}
  }
  const before=read(w)
  w.act({op:'slide',block:4,direction:'east'})
  const state=checkpoint(path),after=read(w)
  assert.equal(before.pin,after.pin)
  assert.deepEqual(before.packet.cameras,after.packet.cameras)
  if(process.env.FRAMES){
    for(const [key,view] of Object.entries({before,after})){
      const {w,h,rgb}=view.pixels
      const rows=Array.from({length:h},(_,y)=>rgb.subarray(y*(3*w+1)+1,(y+1)*(3*w+1)))
      writeFileSync(join(process.env.FRAMES,key+'.ppm'),Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),...rows]))
    }
  }
  const rows={}
  for(const [label,x,y] of [['slide',before,after],['reopen',after,read(openWorld(path))],['turn',after,read(w,30)]]){
    const blind=compare(x.pixels,y.pixels,[])
    const guarded=compare(x.pixels,y.pixels,damage(x.packet,y.packet))
    assert.equal(guarded.wrong,0)
    rows[label]={blind,guarded}
  }
  assert.ok(rows.slide.blind.wrong>0&&rows.slide.guarded.requests<1200*620)
  assert.equal(rows.turn.guarded.requests,1200*620)
  assert.equal(rows.reopen.guarded.requests,1200*620/4)
  assert.deepEqual(checkpoint(path),state)
  console.log(JSON.stringify(rows,null,2))
}finally{rmSync(root,{recursive:true,force:true})}

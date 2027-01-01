import {addPickups,trailBinding,validTrailPacket} from './pickups.mjs'
import {reconstructPass} from './ember.mjs'
import {meritField,adaptiveGas} from './merit.mjs'
import {observations} from './observation.mjs'
import {illumination} from './illumination.mjs'
import {changes,describe,snapshot} from './changes.mjs'
export {changes,describe} from './changes.mjs'
// Mojulo resident frame v1. No device objects, commands or save handles.
import {readGreybox} from '../../control/lib/graph/level/greybox-scene.js'
export {residentGem} from '../light.mjs'
import {residentGem,bindLight} from '../light.mjs'
import {earth} from '../earth.mjs'
import {sky} from '../sky.mjs'
import {surfaceProjector,materialize,axis,occluded} from '../../research/rendering-24a/harbour.mjs'
import {createRill,season} from '../../research/rendering-24a/kit/rill.mjs'
import {perspective} from '../eyes.mjs'
export const version='mojulo.resident/1'
// Per projection, keep only the last complete packet. A backend may skip a
// producer frame, so its own applied snapshot still controls actual redraw.
function reporter(gems=[]){
  const light=illumination(),environmentCache={},project=surfaceProjector()
  let prior,inputs,board,stats
  return ({tick,region,scope,...view})=>{
    const {camera,sun='#ffdda2',assist,...recipe}=view
    const id=JSON.stringify(['resident/1',region,recipe.digest,scope??''])
    if(board?.identity!==id){
      const expected=residentGem(region,recipe.digest,scope??'')
      const baked=Array.isArray(gems)&&gems.find(g=>g?.identity===id)
      // Saved annotations cannot authorize a missing dependency.
      const verified=baked&&JSON.stringify(baked)===JSON.stringify(expected)
      board=bindLight(verified?baked:expected)
      board.baked=!!verified
    }
    // Compare resolved facts too. Digest alone misses slides and live edits.
    const facts={recipe:JSON.stringify(recipe),assist:JSON.stringify(assist??null),sun,camera:JSON.stringify(camera)}
    const cold=!prior||inputs.id!==id
    const keys=Object.keys(facts).filter(k=>cold||facts[k]!==inputs[k])
    const route=board.route(keys)
    const inherit=!cold&&!route.full&&!route.jobs.includes('reconstruction')
    const frame={version,tick,region,...(scope===undefined?{}:{scope})}
    if(inherit){
      frame.packet=structuredClone(prior.packet)
      frame.packet.cameras[0].worldFraming=structuredClone(camera)
      frame.ran=keys.length?['view','frame']:[]
      frame.illumination={...stats,reused:stats.tested+stats.reused,tested:0,lightSolves:0}
    }else{
      const trail=trailBinding(region,recipe)
      const {packet,ran,evaluated}=project({...view,region,floorKey:trail?.floor})
      if(trail)packet.trail=trail
      Object.assign(frame,{packet,ran})
      light(frame)
      reconstructPass(packet,environmentCache)
      addPickups(packet,recipe.ref,recipe.pickups,recipe.pickupScale)
      frame.illumination.lightSolves=evaluated
    }
    frame.changes=describe(changes(prior,frame))
    frame.light={identity:id,baked:board.baked,keys,jobs:route.jobs,mode:cold?'initiate':inherit?
      (keys.length?'view':'preserve'):frame.changes.reason==='topology'?'rebind':'modify'}
    // No consumer receives a mutable alias to our history.
    if(!inherit)prior={region,scope,packet:structuredClone(frame.packet)}
    else prior.packet.cameras=structuredClone(frame.packet.cameras)
    inputs={...facts,id}
    stats={...frame.illumination}
    return frame
  }
}
export function createProjection(gems){
  const report=reporter(gems)
  return (state,options={})=>{
    const world=earth(state),{camera}=sky(world,options)
    if(!camera)throw Error('A resident greybox view is required')
    return report({...world.recipe,tick:state.tick,region:state.at,camera,assist:world.space.assist,sun:options.sun})
  }
}
export function createMaterials(field){
  if(!(field instanceof Uint8Array)||field.length!==512*512*4)throw Error('Invalid Stillwater field')
  const rill=createRill()
  season(rill)
  return {field,rill}
}
const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const hex=c=>typeof c==='string'&&/^#[a-f\d]{6}$/i.test(c)
export function validateFrame(frame){
  if(frame?.version!==version)throw Error('Unsupported resident frame')
  const {faces,viewBox,cameras,bg}=frame.packet
  const camera=cameras?.[0]?.worldFraming
  if(![viewBox?.width,viewBox?.height].every(n=>Number.isInteger(n)&&n>0&&n<=4096)||
    !hex(bg)||!Array.isArray(faces)||faces.length>4096||
    !faces.every(f=>hex(f.fill)&&Array.isArray(f.corners)&&f.corners.length===4&&f.corners.every(point)))
    throw Error('Invalid resident geometry')
  for(const f of faces)if(f.shadows!==undefined){
    if(!hex(f.ambient)||!Array.isArray(f.shadows)||!f.shadows.every(s=>
      typeof s?.caster==='string'&&Array.isArray(s.bounds)&&s.bounds.length===4&&s.bounds.every(Number.isFinite)&&
      Array.isArray(s.corners)&&s.corners.length===4&&s.corners.every(point)&&
      Array.isArray(s.edges)&&s.edges.length>=9&&s.edges.length%3===0&&s.edges.every(Number.isFinite)))
      throw Error('Invalid shadow evidence')
  }
  if(!point(camera?.cameraPosition)||!point(camera.lookAt)||!Number.isFinite(camera.horizontalFov)||
     camera.horizontalFov<=0||camera.horizontalFov>=180)throw Error('Invalid lens')
  const direction=camera.lookAt.map((v,i)=>v-camera.cameraPosition[i])
  if(Math.abs(Math.hypot(...direction)-1)>1e-5||Math.hypot(...direction.slice(0,2))<1e-6)
    throw Error('Invalid camera direction')
  return frame.packet
}
export function cpuFrame(frame,{field,rill,work}){
  return perspective(materialize(validateFrame(frame),field,rill,undefined,work))
}

const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
export function packLens(frame){
  const {cameras,bg,viewBox:{width,height}}=validateFrame(frame)
  const {cameraPosition:eye,lookAt,horizontalFov}=cameras[0].worldFraming
  const [a,b,c]=lookAt.map((v,i)=>v-eye[i]),d=Math.hypot(a,b)
  const focal=width/2/Math.tan(horizontalFov*Math.PI/360)
  const camera=new Float32Array([...eye,focal,b/d,-a/d,0,2*focal/width,
    -c*a/d,-c*b/d,d,2*focal/height,a,b,c,0])
  return {width,height,camera,clear:[...rgb(bg),1]}
}

export function packFace(vertices,i,face){
  const q=face.corners
  const chart=end=>{
    const v=end.map((x,j)=>x-q[0][j]),len=Math.hypot(...v)
    return q.map(p=>len?p.reduce((s,x,j)=>s+(x-q[0][j])*v[j],0)/len:0)
  }
  const u=chart(q[1]),v=chart(q[3]),base=rgb(face.fill)
  // Preserve the two original material classes and the nine-float stride.
  const kind=(!face.surface?0:face.group==='greybox:prop'?2:1)+(face.ember??0)/32
  for(const k of [0,1,2,0,2,3]){
    vertices.set([...q[k],u[k],v[k],...base,kind],i)
    i+=9
  }
}

export function packFrame(frame){
  const lens=packLens(frame),faces=frame.packet.faces
  const vertices=new Float32Array(faces.length*54)
  faces.forEach((face,i)=>packFace(vertices,i*54,face))
  return {...lens,vertices}
}

// The inspector moves the lens only. Overview uses the first deck instead
// of distant water/background blocks so the working area stays in view.
export function draftLens(manifest,{block,angle=0,zoom=1}={}){
  if(manifest?.kind!=='greybox'||!Number.isFinite(angle)||!(zoom>=.25&&zoom<=4))
    throw Error('Choose a greybox and valid lens')
  const {blocks}=readGreybox(manifest)
  const focus=block===undefined?blocks.find(b=>b.tone==='floor')??blocks[0]:blocks[block]
  if(!focus)throw Error('Choose a block')
  const [x,y,z]=focus.at,[w,d,h]=focus.size
  const overview=block===undefined
  const target=[x,y+(overview?d*.6:0),z+(overview?h+.5:h/2)]
  const radius=(overview?Math.max(5,w,d)*1.13:Math.max(.55,w,d,h)*2.4)/zoom
  const yaw=angle*Math.PI/180
  const direction=[-.8*Math.sin(yaw),.8*Math.cos(yaw),-.6]
  const cameraPosition=target.map((v,i)=>v-radius*direction[i])
  return {cameraPosition,lookAt:cameraPosition.map((v,i)=>v+direction[i]),horizontalFov:72}
}
export function studioProjection(){
  const report=reporter()
  return ({manifest,lens,digest,region,tick,...view})=>{
    if(manifest){
      view.camera=draftLens(manifest,lens)
      view.blocks=manifest.blocks
      view.background=manifest.background
      digest='draft'
    }
    return report({...view,tick,region,scope:view.scope??'',digest})
  }
}

// A single applied image, owned by the display. A cold restart always works.
// Compare exact bytes, including in-place material changes. Nothing retained
// here is part of a player's checkpoint.
export function identical(a,b){
  if(!a||a.length!==b.length)return false
  for(let i=0;i<b.length;i++)if(a[i]!==b[i])return false
  return true
}
// 2,048 records per page. Preserve double precision UVs and the exact
// footprint. Only the live prefix is traversed, in original screen order.
function storeSample(list,index,k,u,v,f,tag,key,peak){
  const page=list.pages[index>>11]??={
    uvf:new Float64Array(6144),tint:new Uint32Array(2048),pixel:new Uint32Array(2048),
    key:new Uint32Array(2048),peak:new Float32Array(2048)}
  const i=index&2047
  page.uvf[3*i]=u;page.uvf[3*i+1]=v;page.uvf[3*i+2]=f
  page.tint[i]=tag;page.pixel[i]=k;page.key[i]=key;page.peak[i]=peak
}

export function retainedCPU(){
  const observe=observations(),budget=meritField()
  let prior,pixels,field,rill,reset,workCode,integrals,previousMerit,pending,lastFused,lastSparse
  function invalidate(reason='external'){
    prior=pixels=field=rill=integrals=pending=undefined
    reset=reason
  }
  function draw(frame,materials,{coverage=false,gas=Infinity,cacheAware=true,fused=true,sparse=true}={}){
    const adaptive=gas==='adaptive'
    const automatic=gas==='auto'
    if(automatic)gas=Infinity
    const packet=validateFrame(frame)
    const water=materials.rill?.bytes()??new Uint8Array()
    const stale=prior&&(workCode!==materials.work?.code||!identical(field,materials.field)||!identical(rill,water))
    const switched=prior&&(fused!==lastFused||sparse!==lastSparse)
    const change=changes(prior,frame,stale?'materials':switched?'quality':reset)
    const cold=!prior||stale||change.reason==='scope'||change.reason==='ownership'
    const area=packet.viewBox.width*packet.viewBox.height
    if(adaptive)gas=adaptiveGas(materials.work,change,cold,previousMerit,area,packet.cameras[0].worldFraming)
    const map=coverage?new Uint8Array(area):undefined
    const history=observe(packet,cold,map)
    // Local synthesis depends on chart texel and material channel, never on
    // the observer or world-space shadow. No retained colour or depth.
    if(!materials.work?.reuse)integrals=undefined
    else{
      if(cold||!integrals)
        integrals=new Float64Array(2*512*512).fill(NaN)
      history.integrals=integrals
      history.stats.integralBytes=integrals.byteLength
    }
    const inline=fused&&gas!==Infinity
    if(!inline)pending=undefined
    if(switched)pending=undefined
    const list=inline&&sparse?(pending??={pages:[],count:0,key:0,priority:0}):null
    let base,surface
    // The ordinary depth winners emit demand while resolving direct light.
    // Save only pending local inputs. No saved face is projected a second time.
    function raster(demand){
      if(list)list.count=0
      else if(!pending?.tint||pending.tint.length!==area)
        pending={uvf:new Float64Array(area*3),tint:new Uint32Array(area)}
      const {uvf,tint}=pending
      if(!list)tint.fill(0)
      history.collect=(face,u,v,footprint,color,k,stone)=>{
        if(!demand(face,u,v,footprint,k))return false
        const tag=color|(stone?0x1000000:0x2000000)
        if(list)storeSample(list,list.count++,k,u,v,footprint,tag,list.key,list.priority)
        else{
          uvf[k*3]=u;uvf[k*3+1]=v;uvf[k*3+2]=footprint
          tint[k]=tag
        }
        return true
      }
      history.budgeted=true
      surface=materialize(packet,materials.field,materials.rill,history,materials.work)
      base=perspective(surface)
      history.collect=undefined
    }
    const {delta,merit,grants,field:meritMap,prepass,pixels:ids,patches}=budget(packet,change,gas,cold||switched,false,coverage,
      cacheAware&&gas!==Infinity?integrals:undefined,inline?raster:undefined,list)
    if(!adaptive||cold)previousMerit=undefined
    if(adaptive&&merit)previousMerit={...merit,camera:structuredClone(packet.cameras[0].worldFraming)}
    else if(previousMerit&&change.reason==='camera')previousMerit={camera:previousMerit.camera}
    history.grants=grants
    history.budgeted=!!merit
    let result=pixels
    const stats=history.stats
    stats.prepasses=Number(!!prepass)
    stats.geometryPasses=stats.prepasses+Number(inline?!!base:!!delta.redraw)
    stats.pendingPeakBytes=list?list.pages.length*81920:pending?area*28:0
    stats.resolveVisits=0
    stats.shadedSamples=0
    if(inline&&delta.redraw){
      result=base??{...pixels,rgb:pixels.rgb.slice()}
      surface??=materialize(packet,materials.field,materials.rill,history,materials.work)
      const {rgb}=result
      let kept=0
      stats.resolveVisits=list?list.count:area
      for(let i=0;i<stats.resolveVisits;i++){
        const page=list?list.pages[i>>11]:pending
        const slot=list?i&2047:i,k=list?page.pixel[slot]:i
        const {uvf,tint}=page,tag=tint[slot]
        if(!tag||grants&&!grants[k]||!base&&delta.mask&&!delta.mask[k])continue
        const t=3*slot
        if(list&&ids[k]!==0xffffffff&&!patches[ids[k]].ready){
          if(kept!==i)storeSample(list,kept,k,uvf[t],uvf[t+1],uvf[t+2],tag,page.key[slot],page.peak[slot])
          kept++
          continue
        }
        stats.shadedSamples++
        const color=surface.shade(!!(tag&0x1000000),uvf[t],uvf[t+1],uvf[t+2],tag&0xffffff,k)
        const j=3*k+1+Math.floor(k/packet.viewBox.width)
        rgb[j]=color>>16;rgb[j+1]=color>>8;rgb[j+2]=color
        if(!list)tint[k]=0
      }
      if(list){
        list.count=kept
        list.pages.length=Math.ceil(kept/2048)
      }
    }else if(delta.redraw)result=perspective(materialize(packet,materials.field,materials.rill,history,materials.work),
      delta.reuse?{mask:delta.mask,rgb:pixels.rgb}:undefined)
    if(list&&list.count!==merit.deferredSamples)throw Error('Outstanding sample count mismatch')
    stats.pendingSamples=merit?.deferredSamples??0
    stats.pendingBytes=list?list.pages.length*81920:stats.pendingPeakBytes
    lastSparse=sparse
    lastFused=fused
    prior=snapshot(frame)
    if(!field||stale){
      workCode=materials.work?.code
      field=new Uint8Array(materials.field)
      rill=water.slice()
    }
    pixels=result
    reset=undefined
    return {...pixels,...(automatic||adaptive?{control:{policy:merit?'misses':'bypass',timed:false,adaptive}}:{}),...(merit?{merit}:{}),...(meritMap?{meritMap}:{}),...(coverage?{coverage:map}:{}),observation:history.stats,rgb:pixels.rgb.slice(),changes:describe(delta)}
  }
  return {draw,invalidate}
}

// 25K counterfactual attribution. Reproject both snapshots from three
// headings. These small flat-colour views test placement and palette,
// excluding texture, shadow history and high-frequency material detail.
export function explainViews(before,after){
  function views(mesh,camera){
    const {cameraPosition:p,lookAt}=camera
    const [x,y]=lookAt.map((v,i)=>v-p[i])
    const images=[]
    for(const a of [-.42,0,.42]){
      const c=Math.cos(a),s=Math.sin(a)
      const lens={...camera,lookAt:[p[0]+x*c-y*s,p[1]+x*s+y*c,lookAt[2]]}
      images.push(perspective({...mesh,cameras:[{worldFraming:lens}],viewBox:{width:120,height:62}}).rgb)
    }
    return images
  }
  const old=before.cameras[0].worldFraming,current=after.cameras[0].worldFraming
  const base=views(before,old),target=views(after,current)
  const colours=mesh=>new Map(mesh.faces.map(f=>[f.address,f.fill]))
  const paint=(mesh,source)=>{
    const palette=colours(source)
    return {...mesh,bg:source.bg,faces:mesh.faces.map(f=>({...f,fill:palette.get(f.address)??f.fill}))}
  }
  let energy=0
  for(const [j,image] of target.entries())
    for(let i=0;i<image.length;i++)energy+=(image[i]-base[j][i])**2
  if(!energy)return {decision:'unchanged',rank:[]}
  const rank=[]
  function score(family,trial){
    let dot=0,norm=0
    for(const [j,image] of trial.entries())for(let i=0;i<image.length;i++){
      const delta=image[i]-base[j][i]
      dot+=delta*(target[j][i]-base[j][i])
      norm+=delta*delta
    }
    const scale=Math.max(0,Math.min(1.6,dot/(norm||1)))
    rank.push({family,gain:(2*scale*dot-scale*scale*norm)/energy})
  }
  score('viewpoint',views(before,current))
  score('structure',views(paint(after,before),old))
  score('colour',views(paint(before,after),old))
  rank.sort((a,b)=>b.gain-a.gain)
  const margin=rank[0].gain-rank[1].gain
  return {decision:rank[0].gain>=.35&&margin>=.06?rank[0].family:'unresolved',rank,margin}
}

// 25L, restricted to looks available from Iva's feet. Choose an angle
// before evaluating the new observation. Do not charge or advance a turn.
export function inspectPass(before,after,materials){
  if(![before,after].every(p=>p.environment||p.slots?.[0]?.key==='pass-v1/court'))return {decision:'unresolved',views:0}
  const old=before.cameras[0].worldFraming,current=after.cameras[0].worldFraming
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  const previous=new Map(before.faces.map(f=>[f.address,f]))
  const variants=[['unchanged',before,old]]
  if(!equal(old,current))variants.push(['viewpoint',before,current])
  if(before.faces.length!==after.faces.length||after.faces.some(f=>!equal(f.corners,previous.get(f.address)?.corners)))
    variants.push(['structure',{...after,bg:before.bg,faces:after.faces.map(f=>({...f,fill:previous.get(f.address)?.fill??f.fill}))},old])
  // A moved face receiving different lamp spill is already explained by its pose.
  const recoloured=f=>{
    const prior=previous.get(f.address)
    if(!prior||prior.fill===f.fill)return false
    return equal(prior.corners,f.corners)||(prior.unlitFill??prior.fill)!==(f.unlitFill??f.fill)
  }
  if(before.bg!==after.bg||after.faces.some(recoloured)){
    const paint=new Map(after.faces.map(f=>[f.address,f.fill]))
    variants.push(['colour',{...before,bg:after.bg,faces:before.faces.map(f=>({...f,fill:paint.get(f.address)??f.fill}))},old])
  }
  if(variants.length===1)return {decision:'unchanged',views:0}
  const lens=(camera,yaw,pitch)=>{
    const p=camera.cameraPosition,[x,y,z]=camera.lookAt.map((v,i)=>v-p[i])
    const a=Math.atan2(x,y)+yaw*Math.PI/180,t=Math.max(-1.39,Math.min(1.39,Math.asin(z)+pitch*Math.PI/180))
    return {...camera,lookAt:[p[0]+Math.sin(a)*Math.cos(t),p[1]+Math.cos(a)*Math.cos(t),p[2]+Math.sin(t)]}
  }
  const packet=(mesh,camera,yaw,pitch,w)=>({...mesh,cameras:[{worldFraming:lens(camera,yaw,pitch)}],
    viewBox:{width:w,height:Math.round(w*31/60)}})
  const render=(mesh,camera,yaw,pitch,w)=>perspective(packet(mesh,camera,yaw,pitch,w)).rgb
  const rms=(a,b)=>{
    let sum=0
    for(let i=0;i<a.length;i++)sum+=(a[i]-b[i])**2
    return Math.sqrt(sum/a.length)
  }
  const candidates=[]
  for(const yaw of [0,-30,30])for(const pitch of [-15,0,15]){
    if(!yaw&&!pitch)continue
    const images=variants.map(([name,mesh,camera])=>[32,64].map(w=>render(mesh,camera,yaw,pitch,w)))
    let least=Infinity
    for(let i=1;i<images.length;i++)for(let j=0;j<i;j++)
      least=Math.min(least,(rms(images[i][0],images[j][0])+rms(images[i][1],images[j][1]))/2)
    // No traversal cost. Each look costs one observation.
    candidates.push({yaw,pitch,least})
  }
  // Stress the leading pair with two previously unsampled directions.
  const pair=candidates.sort((a,b)=>b.least-a.least).slice(0,2)
  for(const c of pair){
    c.floor=c.least
    for(const sign of [-1,1]){
      const samples=variants.map(([,mesh,camera])=>render(mesh,camera,c.yaw+sign*2,c.pitch-sign*1.5,64))
      for(let i=1;i<samples.length;i++)for(let j=0;j<i;j++)
        c.floor=Math.min(c.floor,rms(samples[i],samples[j]))
    }
  }
  const nearTie=pair[1].least>=.95*pair[0].least
  const [best,runner]=pair.sort((a,b)=>b.floor-a.floor)
  if(best.floor<4)return {decision:'unresolved',views:8,best,runner,nearTie}
  const {yaw,pitch}=best
  const checks=[32,64,128].map(w=>{
    const seen=render(after,current,yaw,pitch,w)
    const scores=variants.map(([name,mesh,camera])=>({name,error:rms(seen,render(mesh,camera,yaw,pitch,w))**2}))
    const energy=scores[0].error
    scores.sort((a,b)=>a.error-b.error)
    return {width:w,winner:scores[0].name,gain:energy?1-scores[0].error/energy:0,
      margin:energy?(scores[1].error-scores[0].error)/energy:0}
  })
  const {winner,gain,margin}=checks[1]
  const accepted=winner!=='unchanged'&&gain>=.35&&margin>=.06&&checks.every(c=>c.winner===winner)
  const view=packet(after,current,yaw,pitch,600)
  return {decision:accepted?winner:'unresolved',views:8,best,runner,nearTie,checks,
    image:perspective(materialize(view,materials.field,materials.rill))}
}

// Replay a single virtual sample through the same clipping, coverage, depth and
// material rules as the full CPU reference. No persistent per-pixel object map.
export function inspectPixel(frame,x,y,{field,rill,work}){
  const packet=validateFrame(frame),{width,height}=packet.viewBox
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=width||y>=height)
    throw Error('Pixel outside the virtual display')
  const scene=materialize(packet,field,rill,undefined,work)
  const result={region:frame.region,tick:frame.tick,x,y,rgb:parseInt(packet.bg.slice(1),16),part:null}
  perspective({...scene,visibilityOnly:true,sampleSurface(face,a,b,c,footprint,color,pixel){
    const slot=packet.slots?.find(s=>s.key===face.part)
    const owner=packet.trail
    if(owner&&slot&&validTrailPacket(packet)&&(slot.key===owner.floor||slot.pickup)){
      result.owner={region:frame.region,ref:owner.ref,revision:owner.revision,source:owner.source,
        role:slot.pickup?'pickup':'floor',id:slot.key}
    }
    const [o,right,,up]=face.corners
    const u=axis(o,right)(a,b,c),v=axis(o,up)(a,b,c)
    const casters=(face.shadows??[]).filter(s=>occluded([s],u,v)).map(s=>s.caster)
    const faceIndex=packet.faces.indexOf(face)
    Object.assign(result,{part:face.part,address:face.address,slot:slot?structuredClone(slot):null,
      vertexByteOffset:faceIndex*54*4,point:[a,b,c],uv:[u,v],footprint,casters,
      rgb:scene.sampleSurface(face,a,b,c,footprint,color,pixel)})
    return result.rgb
  }},{probe:[x,y]})
  return result
}

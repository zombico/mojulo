// Phase 24A reference path. No page, graphics library, or persistent writes.
import {alpine} from '../../world/render/ember-light.mjs'
import {earth} from '../../world/earth.mjs'
import {sky} from '../../world/sky.mjs'
import {residentScene} from '../../world/eyes.mjs'
import {solveLight,seen} from '../../control/lib/graph/color-theorist/light.js'
import {GREYBOX_SUN,GREYBOX_TONES} from '../../control/lib/graph/level/greybox-scene.js'
import {machine} from './kit/engine.mjs'
import {surfaceAddress} from './kit/contracts.mjs'

const clamp=x=>Math.max(0,Math.min(1,x))
// CPU translation of the Sunwell 23A coverage integral, in chart units.
export function band(d,half,w){
  return w>0?clamp((Math.min(d+.5*w,half)-Math.max(d-.5*w,-half))/w):Number(Math.abs(d)<=half)
}
const program={
  material:r=>JSON.stringify([r('pin'),r('palette'),r('light')]),
  shape:r=>JSON.stringify([r('pin'),r('placement'),r('helper')]),
  view:r=>r('lens'),
  frame:r=>JSON.stringify([r('material'),r('shape'),r('view')])
}

// One instance per open world. The packet contains plain data. Only the
// local CPU adapter below creates functions. Caching never controls play.
export function projector(){
  const project=surfaceProjector()
  return (state,options={})=>{
    const world=earth(state),{camera}=sky(world,options)
    if(!camera)throw Error('A resident greybox view is required')
    return project({...world.recipe,region:world.at,camera,assist:world.space.assist,sun:options.sun})
  }
}

// Shared optical path for an authorised resident view and an editor draft.
// Callers own the camera. No simulated resident or second clock is needed.
export function surfaceProjector(){
  const assess=machine(program)
  const geometry=[]
  let light,shades
  return ({blocks,parts,slides,environment,region,digest,background,camera,assist,floorKey,sun='#ffdda2'})=>{
    const mesh=residentScene(blocks,camera,background,assist,geometry)
    const slots=blocks.map((b,i)=>({
      key:i===0&&floorKey?floorKey:parts?(parts[i].startsWith('pass-v1/')?parts[i]:'harbour-v1/'+parts[i]):'snapshot/'+digest+'/'+i,
      ...(b.movable?{movable:true}:{}),shape:b.size.slice(),pose:[b.at.slice(),b.turn??0],material:[b.tone??'floor',b.paint??null]
    }))
    for(const slide of slides??[])slots[slide.block-1].slide={...slide}
    const targets=blocks.map(b=>typeof b.paint==='string'&&/^#[0-9a-f]{6}$/i.test(b.paint)
      ?b.paint:GREYBOX_TONES[['floor','wall','edge','prop'].includes(b.tone)?b.tone:'floor'])
    if(!/^#[0-9a-f]{6}$/i.test(sun))throw Error('Expected an RGB sun')
    const {trace}=assess({pin:digest,palette:JSON.stringify(targets),light:sun,
      placement:JSON.stringify(blocks),helper:JSON.stringify(assist??null),lens:JSON.stringify(camera)})
    if(trace.find(t=>t.key==='material').ran){
      light=solveLight({targets,sky:'#92baff',sun,contrast:.52})
      shades=new Map()
    }
    let evaluated=0
    const faces=mesh.faces.map((face,j)=>{
      const i=Number(face.id.slice(6))
      const part=slots[i]?.key??('helper/'+assist.who+'/'+(i-blocks.length))
      const address=surfaceAddress({physicalRevision:JSON.stringify(['local',region??'',part]),stateKey:['top','east','west','north','south'][j%5]})
      if(i>=blocks.length)return {...face,part,address}
      const cos=face.normal.reduce((s,n,j)=>s+n*GREYBOX_SUN[j],0)
      if(shades.get(j)?.cos!==cos){
        shades.set(j,{cos,colours:{fill:seen(light.bases[i],light,cos),ambient:seen(light.bases[i],light,0)}})
        evaluated++
      }
      return {...face,...shades.get(j).colours,part,address,surface:address}
    })
    return {packet:{...mesh,faces,slots,...(environment?{environment}:{})},evaluated,ran:trace.filter(t=>t.ran).map(t=>t.key)}
  }
}

export function occluded(shadows,u,v){
  outer:for(const {bounds,edges} of shadows){
    if(u<bounds[0]||v<bounds[1]||u>bounds[2]||v>bounds[3])continue
    for(let i=0;i<edges.length;i+=3)
      if(u*edges[i]+v*edges[i+1]+edges[i+2]<0)continue outer
    return true
  }
  return false
}
export function axis(a,b){
  const [x,y,z]=b.map((v,i)=>v-a[i]),len=Math.hypot(x,y,z)
  if(!len) return ()=>0
  return (u,v,w)=>((u-a[0])*x+(v-a[1])*y+(w-a[2])*z)/len
}
const fract=x=>x-Math.floor(x)
const byte=x=>Math.round(clamp(x/255)*255)

// Flat quads only. The recovered 512² field is periodic. Face-local metres
// keep the pattern attached through rotation and movement. No displacement.
export function materialize(packet,field,rill,history,work){
  if(!(field instanceof Uint8Array)||field.length!==512*512*4)throw Error('Expected Stillwater RGBA8 field')
  const compatible=!rill||rill.width===1024&&rill.height===192
  const charts=new Map(packet.faces.filter(f=>f.surface).map(f=>{
    const [a,b,,d]=f.corners
    return [f,{observe:history?.chart(f),u:axis(a,b),v:axis(a,d),stone:f.group!=='greybox:prop'}]
  }))
  return {...packet,deferred:!!history,shade,sampleSurface(face,x,y,z,footprint,color,pixel){
    const chart=charts.get(face)
    if(!chart)return face.ember?alpine(face.ember,color,x,y,z,packet.cameras[0].worldFraming.cameraPosition):color
    const u=chart.u(x,y,z),v=chart.v(x,y,z)
    const proof=chart.observe?.(u,v,pixel)
    if(proof===2||(!proof&&face.shadows&&occluded(face.shadows,u,v)))color=parseInt(face.ambient.slice(1),16)
    if(face.ember)color=alpine(face.ember,color,x,y,z,packet.cameras[0].worldFraming.cameraPosition)
    const pending=footprint*85<1&&history?.collect?.(face,u,v,footprint,color,pixel,chart.stone)
    return shade(chart.stone,u,v,footprint,color,pixel,pending)
  }}
  function shade(stone,u,v,footprint,color,pixel,pending=false){
    // Very small negative coordinates can round fract() to exactly one.
    const s=Math.min(fract(u/2),1-Number.EPSILON),t=Math.min(fract(v/2),1-Number.EPSILON)
    const row=Math.floor(t*512),k=4*(Math.floor(s*512)+512*row)
    // Within one grain row the 192-row deposit grid can cross at most
    // one boundary. Its row parity disambiguates the two possibilities.
    const index=!history?0:stone?Math.floor(s*1024)+1024*row+
      524288*(Math.floor(t*192)%2):1048576+k/4
    const deferred=pending||history&&(footprint*85>=1&&history.budgeted||history.grants&&!history.grants[pixel])
    let response=deferred?0:compatible?history?.detail[index]:undefined
    if(!Number.isFinite(response)){
      const grain=field[k+(stone?0:2)]/255-.5
      const deposit=stone&&rill?rill.sample(s,t):null
      const weather=deposit?(.22*deposit.relief-.32*deposit.moisture)/255:0
      response=grain*.85+weather
      if(history){
        if(compatible)history.detail[index]=response
        history.stats.detailSolves++
      }
    }else if(!deferred)history.stats.detailHits++
    const fade=clamp(1-footprint*85)
    const joint=band(fract(v*3+.5)-.5,.012,footprint*3)
    if(work&&!deferred&&fade>0){
      const key=(k>>2)+(stone?0:262144)
      let extra=history?.integrals?.[key]
      if(Number.isFinite(extra)){
        history.stats.surfaceHits=(history.stats.surfaceHits??0)+1
      }else{
        extra=work.sample(field,k,stone)
        if(history?.integrals)history.integrals[key]=extra
        if(history)history.stats.surfaceSamples=(history.stats.surfaceSamples??0)+1
      }
      response+=extra
    }
    const value=1+fade*response-.24*joint
    return byte((color>>16)*value)<<16|byte(((color>>8)&255)*value)<<8|byte((color&255)*value)
  }
}

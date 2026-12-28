import {perspective} from '../eyes.mjs'
import {validateFrame} from './frame.mjs'
import {axis,occluded} from '../../research/rendering-24a/harbour.mjs'
import {GREYBOX_SUN} from '../../control/lib/graph/level/greybox-scene.js'

const {sin,cos,floor,min,max,abs,hypot}=Math
const sat=x=>max(0,min(1,x)),frac=x=>x-floor(x),mix=(a,b,t)=>a+t*(b-a)
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const unit=a=>{const d=hypot(...a)||1;return a.map(v=>v/d)}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
function hash(x,y){
  let n=Math.imul(x,374761393)+Math.imul(y,668265263)
  n=Math.imul(n^(n>>>13),1274126177)
  return ((n^(n>>>16))&65535)/65535
}
function noise(x,y){
  const i=floor(x),j=floor(y),u=frac(x),v=frac(y)
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)
}
function role(part){
  if(part.endsWith('/water'))return 'water'
  if(/\/(glass|window|light|lens)(\/|$)/.test(part))return 'glass'
  if(/\/(high|low|cap|roof|top|gallery|lintel)$/.test(part))return 'metal'
  if(/\/(station|landing|quay)$/.test(part))return 'stone'
  return part.endsWith('/cargo')?'crate':'wood'
}
// Return relative pigment, tangent slopes, roughness and metal fraction.
function relief(kind,u,v,w,h){
  const grit=noise(u*240,v*240),cloud=noise(u*4,v*4)
  if(kind==='water'){
    const ripple=sin(v*32+4*noise(u*3,v*9))+sin(69*v+5*noise(u*6,v*12))
    return [.8+.18*ripple+.25*cloud,.08*(grit-.5),.16*ripple,.18,0]
  }
  if(kind==='stone'){
    const x=frac(u*1.5+floor(v*2)*.5),y=frac(v*2),edge=min(x,1-x,y,1-y)
    return [(.57+.56*grit+.27*cloud)*(.55+.45*sat(edge*45)),.19*(grit-.5),.2*(cloud-grit),.83,0]
  }
  if(kind==='metal')return [.86+.32*grit,.04*(grit-.5),.05*(cloud-.5),.32,.82]
  if(kind==='glass')return [1.01,0,0,.14,0]
  const crate=kind==='crate',size=crate ? .2 : .235
  const row=floor(v/size),t=frac(v/size),seed=hash(row,13)
  const q=u+seed*8,dx=(frac(q*.72)-.5)*3,dy=(t-.48)*2.8
  const knot=hypot(dx,dy)
  const warp=v+.009*sin(q*8)+.016*noise(q*3,v*9)+.024*Math.exp(-knot*3)
  const grain=sin(470*warp+4*noise(q*5,warp*43)+6*Math.exp(-knot*3))
  const fibre=noise(q*13,warp*330),joint=min(t,1-t)*size
  const rim=sat((joint-.001)*300),bevel=(t<.5?1:-1)*sat(1-joint*110)
  let tone=(.56+.36*seed+.21*cloud+.35*fibre+.1*grain+.18*grit)*(.37+.63*rim)
  tone*=1-.56*Math.exp(-knot*11)
  const edge=min(u,w-u,v,h-v)
  const bolt=hypot(min(u,w-u)-.047,abs(t-.5)*size)
  if(crate&&(min(u,w-u)<.069||min(v,h-v)<.028)){
    const stud=bolt<.012
    return [(stud?1.5:.33)+.17*grit,stud ? .6 : 0,edge<.008 ? .4 : .07*grain,.36,.88]
  }
  if(!crate&&bolt<.009)return [.34,0,.4,.4,.8]
  return [tone,.08*(fibre-.5),bevel*.75+.11*grain+.13*(grit-.5),.66+.12*cloud,0]
}
function shade(m,base,wet,U,V,N,eye,x,y,z,lit,kind){
  const n=unit(N.map((a,i)=>a+m[1]*U[i]+m[2]*V[i]))
  const view=unit([eye[0]-x,eye[1]-y,eye[2]-z])
  const half=unit(view.map((a,i)=>a+GREYBOX_SUN[i]))
  const facing=sat(dot(view,n)),metal=m[4],rough=m[3]*(1-.72*wet)
  const gloss=(.04+.96*(1-facing)**5)*(1-rough)
  const spec=lit*sat(dot(n,half))**(2+70*(1-rough))*(1-rough)*.9
  const sky=sat(2*facing*n[2]-view[2])
  const sheen=gloss*(kind==='water' ? .52 : .4+wet*.86+metal)+metal*.14+spec*.78
  const diffuse=m[0]*(1-.33*wet)*(1+.85*lit*(dot(n,GREYBOX_SUN)-dot(N,GREYBOX_SUN)))
  let out=0
  for(let k=0;k<3;k++){
    const s=16-8*k,env=mix([247,188,124][k],[92,158,206][k],sky)
    const tint=kind==='wood'&&N[2]===0 ? mix(1,diffuse,.62) : diffuse
    const value=((base>>s)&255)*tint+env*sheen+(kind==='glass'?[22,16,8][k]:0)
    out|=Math.round(max(0,min(255,value)))<<s
  }
  return out
}

// Cache only intrinsic material samples. Every view recomputes the lighting.
export function surfaceMemory(){
  let previous=new Map()
  return (frame,{samples=2,wet=0,revision=0}={})=>{
    if(!Number.isInteger(samples)||samples<1||samples>8||!Number.isFinite(wet)||wet<0||wet>1)
      throw RangeError('Invalid material options')
    const packet=validateFrame(frame),eye=packet.cameras[0].worldFraming.cameraPosition
    const next=new Map(),rows=new Map(),stats={sites:0,reused:0,spent:0}
    for(const f of packet.faces){
      if(!f.surface)continue
      const [a,b,,d]=f.corners,u=axis(a,b),v=axis(a,d)
      const U=unit(sub(b,a)),V=unit(sub(d,a)),w=hypot(...sub(b,a)),h=hypot(...sub(d,a))
      const kind=role(f.part),step=kind==='water' ? .025 : .006
      const key=JSON.stringify([frame.region,f.address,w,h,kind,revision])
      if(next.has(key))throw Error('Duplicate surface')
      const old=previous.get(key),cells=new Map()
      next.set(key,cells)
      rows.set(f,(x,y,z,base)=>{
        const s=u(x,y,z),t=v(x,y,z),i=floor(s/step),j=floor(t/step)
        const id=i+j*1048576
        let cell=cells.get(id)
        if(!cell){
          stats.sites++
          const prior=old?.get(id)
          if(prior)stats.reused++
          const start=prior?.count??0,count=min(start+samples,8)
          const sum=prior?prior.sum.slice():[0,0,0,0,0]
          for(let k=start;k<count;k++){
            const point=relief(kind,(i+((k*5%8)+.5)/8)*step,(j+(([2,6,0,4,7,3,5,1][k])+.5)/8)*step,w,h)
            for(let n=0;n<5;n++)sum[n]+=point[n]
            stats.spent++
          }
          cell={sum,count,m:sum.map(q=>q/count)}
          cells.set(id,cell)
        }
        const shadow=f.shadows&&occluded(f.shadows,s,t)
        if(shadow)base=parseInt(f.ambient.slice(1),16)
        const rain=kind==='water'?1:wet*max(0,f.normal[2])
        return shade(cell.m,base,rain,U,V,f.normal,eye,x,y,z,shadow?0:1,kind)
      })
    }
    const image=perspective({...packet,deferred:true,sampleSurface(f,x,y,z,footprint,base){
      return rows.get(f)?.(x,y,z,base)??base
    }})
    previous=next
    return {...image,stats}
  }
}

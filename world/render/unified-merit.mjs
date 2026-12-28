// Three premultiplied RGBA8 layers in back-to-front order. One unit buys
// one full-resolution point query of a single layer. No reference feedback.
const tile=8
import {subpixelHistory} from "./subpixel.mjs"

function expand(src,w,h){
  const W=w*2,out=new Float32Array(16*w*h)
  for(let y=0;y<2*h;y++)for(let x=0;x<W;x++){
    const u=Math.max(0,(x-.5)/2),v=Math.max(0,(y-.5)/2)
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
    const k=(j*w+i)*4,dx=i===w-1?0:4,dy=j===h-1?0:w*4
    for(let c=0;c<4;c++){
      const p=k+c
      out[(y*W+x)*4+c]=(1-b)*((1-a)*src[p]+a*src[p+dx])+b*((1-a)*src[p+dy]+a*src[p+dy+dx])
      if(!Number.isFinite(out[(y*W+x)*4+c]))throw Error("Invalid interpolation")
    }
  }
  return out
}
function composite(layers,k,c){
  const [back,light,front]=layers
  return front[k+c]+(1-front[k+3]/255)*(light[k+c]+(1-light[k+3]/255)*back[k+c])
}
export function coarseLayers(w,h,samplers){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<8||h<8||w%8||h%8||samplers.length!==3)
    throw RangeError('Expected three layers and complete tiles')
  const layers=samplers.map(sample=>{
    const data=new Uint8Array(w*h)
    for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2)sample(x+1,y+1,data,y*w+2*x)
    return data
  })
  const queues=layers.map(()=>[]),W=w/2
  // Estimate each layer's independent effect on the composite by substituting
  // neighbouring observations. Occluded contrast receives little credit.
  for(let y=0;y<h;y+=tile)for(let x=0;x<w;x+=tile){
    const score=[0,0,0]
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
      const u=x/2+i,v=y/2+j,k=4*(v*W+u)
      const [back,light,front]=layers,T=1-front[k+3]/255,L=1-light[k+3]/255
      for(const d of [u+1<W?4:-4,v+1<h/2?4*W:-4*W,u?-4:4,v?-4*W:4*W]){
        const p=k+d
        for(let c=0;c<3;c++){
          const b=back[k+c],lit=light[k+c]+L*b
          score[0]+=((back[p+c]-b)*L*T)**2
          score[1]+=((light[p+c]-light[k+c]+(light[k+3]-light[p+3])*b/255)*T)**2
          score[2]+=(front[p+c]-front[k+c]+(front[k+3]-front[p+3])*lit/255)**2
        }
      }
    }
    score.forEach((s,l)=>{if(s>0)queues[l].push({x,y,s,l})})
  }
  for(const q of queues)q.sort((a,b)=>b.s-a.s)
  return {w,h,queues,background:layers[0],layers:layers.map(a=>expand(a,W,h/2)),base:3*w*h/4}
}

// The material layer can retain history through a pure rotation.
// Dynamic overlays always stay separate from the background cache.
export function retainBackground(){
  const draw=subpixelHistory()
  return (plan,camera,epoch)=>{
    const {w,h,layers}=plan,src=plan.background,rgb=new Uint8Array(w*h*3/4)
    for(let p=0;p<rgb.length/3;p++)for(let c=0;c<3;c++)rgb[p*3+c]=src[p*4+c]
    const result=draw({w:w/2,h:h/2,rgb,camera,epoch})
    for(let p=0;p<w*h;p++)for(let c=0;c<3;c++)layers[0][p*4+c]=result.rgb[p*3+c]
  }
}

export function resolveMerit(plan,samplers,gas,policy,weights=[1,1,1]){
  if(!Number.isSafeInteger(gas)||gas<0||gas%64||!['fixed','adaptive'].includes(policy))
    throw RangeError('Expected a nonnegative whole tile budget and a policy')
  const {w,h,queues}=plan,layers=plan.layers.map(a=>a.slice()),counts=[0,0,0]
  let spent=0
  const scores=[0,0,0],gains=[0,0,0]
  while(spent<gas){
    let best
    for(let l=0;l<3;l++){
      const t=queues[l][counts[l]]
      if(!t)continue
      if(!best||(policy==='fixed'?counts[l]<counts[best.l]:t.s*weights[l]>best.s*weights[best.l]))best=t
    }
    if(!best)break
    const {l,x,y}=best
    for(let j=y;j<y+tile;j++)for(let i=x;i<x+tile;i++){
      const k=4*(j*w+i)
      samplers[l](i+.5,j+.5,layers[l],k)
      for(let c=0;c<3;c++){
        let diff=layers[l][k+c]-plan.layers[l][k+c]
        if(l===0)diff*=(1-plan.layers[1][k+3]/255)*(1-plan.layers[2][k+3]/255)
        if(l===1)diff=(diff-(layers[l][k+3]-plan.layers[l][k+3])*plan.layers[0][k+c]/255)*(1-plan.layers[2][k+3]/255)
        if(l===2)diff-=(layers[l][k+3]-plan.layers[l][k+3])*(plan.layers[1][k+c]+(1-plan.layers[1][k+3]/255)*plan.layers[0][k+c])/255
        if(!Number.isFinite(diff))throw Error("Invalid correction")
        gains[l]+=diff*diff
      }
    }
    scores[l]+=best.s
    counts[l]++
    spent+=64
  }
  return {rgb:compose(layers,w,h),counts,spent,scores,gains}
}
function compose(layers,w,h){
  const rgb=new Uint8ClampedArray(3*w*h)
  for(let k=0;k<w*h;k++)for(let c=0;c<3;c++)rgb[3*k+c]=composite(layers,4*k,c)
  return rgb
}
export function fullLayers(w,h,samplers){
  return compose(samplers.map(sample=>{
    const data=new Float32Array(w*h*4)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)sample(x+.5,y+.5,data,4*(y*w+x))
    return data
  }),w,h)
}

// Learn the ratio of observed correction to predicted contrast from paid
// samples only. Keep rankings inside each queue identical across policies.
export function adaptiveMerit(bounded=false){
  const weights=[1,1,1]
  return (plan,samplers,gas)=>{
    const result=resolveMerit(plan,samplers,gas,'adaptive',weights)
    for(let l=0;l<3;l++)if(result.counts[l]>=4&&result.scores[l]>0){
      const ratio=result.gains[l]/result.scores[l]
      weights[l]=.6*weights[l]+.4*Math.max(.01,Math.min(4,ratio))
    }
    if(bounded){
      const mean=weights.reduce((a,b)=>a+b,0)/3
      for(let i=0;i<3;i++)weights[i]=Math.min(1.25,Math.max(.8,weights[i]/mean))
    }
    return result
  }
}

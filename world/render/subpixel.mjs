// Rectilinear lens with radians relative to the source view, no translation.
export function lens(yaw,pitch,fov){
  if(![yaw,pitch,fov].every(Number.isFinite)||fov<=0||fov>=Math.PI)
    throw RangeError('Invalid subpixel lens')
  const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch)
  return {right:[a,0,-b],down:[-b*d,c,-a*d],front:[b*c,d,a*c],fov}
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export function rotationMap(from,to,w,W){
  const f=w/2/Math.tan(from.fov/2),g=W/2/Math.tan(to.fov/2)
  return [to.right,to.down,to.front].flatMap((v,i)=>{
    const s=i===2?1:g
    return [dot(from.right,v)*s/f,dot(from.down,v)*s/f,dot(from.front,v)*s]
  })
}

// Packed RGB8, origin at upper left. Linear interpolation at 2x output.
export function bilinear2x({rgb,w,h}){
  const W=2*w,H=2*h,out=new Uint8Array(W*H*3)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=Math.max(0,(x-.5)*.5),v=Math.max(0,(y-.5)*.5)
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
    const k=3*(i+w*j),dx=i+1<w?3:0,dy=j+1<h?w*3:0
    for(let c=0;c<3;c++){
      const p=k+c
      out[3*(x+W*y)+c]=Math.round((1-b)*((1-a)*rgb[p]+a*rgb[p+dx])+b*((1-a)*rgb[p+dy]+a*rgb[p+dy+dx]))
    }
  }
  return out
}

// Carry raw observations only. Reproject each directly to avoid recursive blur.
// The caller changes epoch on translation, relighting, edits or moving objects.
export function subpixelHistory(length=8){
  if(!Number.isInteger(length)||length<1||length>32)throw RangeError('Invalid history length')
  let frames=[],last
  return ({rgb,w,h,camera,epoch})=>{
    if(epoch==null||!(rgb instanceof Uint8Array)||!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||
      w<1||h<1||w>4096||h>4096||rgb.length!==w*h*3)throw RangeError('Invalid observation')
    if(last!==epoch||frames[0]?.w!==w||frames[0]?.h!==h)frames=[]
    last=epoch
    frames.unshift({rgb:Uint8Array.from(rgb),camera:structuredClone(camera),w,h})
    frames.length=Math.min(length,frames.length)
    const W=w*2,H=h*2,n=W*H
    const out=bilinear2x({rgb,w,h})
    if(frames.every(f=>JSON.stringify(f.camera)===JSON.stringify(camera)))return {rgb:out,count:frames.length}
    const sums=new Float32Array(n*4)
    for(const frame of frames){
      const m=rotationMap(frame.camera,camera,w,W),src=frame.rgb
      for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=3){
        const u=i+.5-w/2,v=j+.5-h/2,z=m[6]*u+m[7]*v+m[8]
        if(z<=0)continue
        const x=(m[0]*u+m[1]*v+m[2])/z+W/2-.5,y=(m[3]*u+m[4]*v+m[5])/z+H/2-.5
        const l=Math.floor(x),t=Math.floor(y)
        for(let b=t;b<=t+1;b++)for(let a=l;a<=l+1;a++){
          if(a<0||b<0||a>=W||b>=H)continue
          const q=(1-Math.abs(a-x))*(1-Math.abs(b-y)),weight=q*q
          const p=4*(a+b*W)
          sums[p]+=weight*src[k];sums[p+1]+=weight*src[k+1];sums[p+2]+=weight*src[k+2]
          sums[p+3]+=weight
        }
      }
    }
    for(let k=0;k<n;k++){
      const wsum=sums[4*k+3],mix=Math.min(1,wsum*2)
      if(wsum>0)for(let c=0;c<3;c++){
        const p=3*k+c
        out[p]=Math.round(out[p]*(1-mix)+mix*sums[4*k+c]/wsum)
      }
    }
    return {rgb:out,count:frames.length}
  }
}

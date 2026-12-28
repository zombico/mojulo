// The Virtual GPU's unit here is one water height at one requested location.
// Base refraction has first claim. Additional light can only use the remainder.
import {surfaceBudget} from '../../../world/render/surface-budget.mjs'

const width=1440, height=540, step=6, nx=241, ny=91
export const cap=nx*ny, packet=64
const {max,min,sin,cos,floor,PI}=Math
const sat=x=>min(1,max(0,x))

// Keep the propagation geometry, never the answer. The only stored quantity
// is distance to a fixed grid site. A move or a new reach gets another stencil.
export function sampler(){
  const cache=new Map()
  let bytes=0,created=0
  function stencil(p,reach){
    const key=[p.x,p.y,reach].join('/')
    if(cache.has(key))return cache.get(key)
    const ids=[], distances=[]
    for(let j=max(0,floor((p.y-reach)*7.5));j<ny && j<=Math.ceil((p.y+reach)*7.5);j++){
      for(let i=max(0,floor((p.x-reach)*15));i<nx && i<=Math.ceil((p.x+reach)*15);i++){
        const d=Math.hypot(i*step/90-p.x,j*step/45-p.y)
        if(d<=reach){ids.push(j*nx+i);distances.push(d)}
      }
    }
    const data={ids:Uint16Array.from(ids),d:Float64Array.from(distances)}
    if(cache.size>=20){
      const id=cache.keys().next().value, old=cache.get(id)
      bytes-=old.ids.byteLength+old.d.byteLength
      cache.delete(id)
    }
    bytes+=data.ids.byteLength+data.d.byteLength
    created++
    cache.set(key,data)
    return data
  }
  function sample(sol){
    const {stones,t,reach,speed}=sol.o
    const sums=new Float64Array(cap), covered=new Uint8Array(cap)
    let used=0
    // Match the D09 wave sampler in source order, rounding once to Float32.
    function emit(p,at){
      if(t<at || t>=at+reach/speed+.9)return
      const {ids,d}=stencil(p,reach)
      for(let k=0;k<ids.length;k++){
        const arrival=at+d[k]/speed
        if(t<arrival||t>=arrival+.9)continue
        const i=ids[k], phase=(t-arrival)/.9
        if(!covered[i]){covered[i]=1;used++}
        sums[i]+=(.1-.055*(d[k]/reach))*(1-phase)**2*cos(3*PI*phase)
      }
    }
    for(const p of stones)emit(p,p.at)
    const order=sol.lit.map((v,i)=>i).filter(i=>sol.lit[i]!==null).sort((a,b)=>sol.lit[a]-sol.lit[b])
    for(const i of order)emit(sol.list[i],sol.lit[i])
    return {grid:new Float32Array(sums),used}
  }
  return {sample,stats:()=>({bytes,created,stencils:cache.size})}
}

// The submitted cost of one page is 64 water queries. The allocation depends
// on the projected length of a moving crest and the light each open bud emits.
function offers(sol){
  const rows=[], {t,reach}=sol.o
  function add(kind,i,x,y,r,power,blue){
    if(power<=0 || x+r<0 || x-r>width || y-r/2>height || y+r/2<0)return
    const merit=power*(blue?1.45:1)
    const count=kind==='crest'?4:2
    for(let j=0;j<count;j++)rows.push({kind,i,x,y,r,power,blue,j,count,loss:[merit,merit*.36,0]})
  }
  for(const [i,p] of sol.list.entries()){
    if(sol.lit[i]===null)continue
    const a=t-sol.lit[i], lit=sat(a/.38)
    add('mirror',i,p.x*90,p.y*45,64,lit*lit*(3-2*lit),i===sol.o.pads.length && sol.which>=0)
  }
  const blue=sol.list[sol.o.pads.length]
  for(const [i,p] of sol.rings.entries()){
    const power=sat(p.r/.45)*sat((reach-p.r)/.55)*min(1,p.r*.88)
    add('crest',i,p.x*90,p.y*45,p.r*90,power,blue?.x===p.x&&blue.y===p.y)
  }
  return rows
}

export function waterPass(sol,enhance=true,field=sampler()) {
  const {grid,used}=field.sample(sol)
  const rows=enhance?offers(sol):[]
  const {modes,spent}=surfaceBudget(rows.map(q=>q.loss),floor((cap-used)/packet))
  const meter={base:used,mirror:0,crest:0,limit:cap}
  function shade(image) {
    for(let i=0;i<rows.length;i++)if(modes[i]) {
      const row=rows[i], amount=modes[i]*packet
      scatter(image.data,sol,row,amount)
      meter[row.kind]+=amount
    }
    if(meter.crest+meter.mirror!==spent*packet || used+spent*packet>cap)throw Error('Water budget exceeded')
  }
  return {grid,shade,meter}
}

// Compact emissive splats in the water plane. The painter draws petals above them.
function glint(dst,x,y,w,h,k,blue){
  if(k<.01)return
  const r=(blue?45:255)*k, g=(blue?205:126)*k, b=(blue?255:54)*k
  const left=max(0,Math.ceil(x-w)),right=min(width-1,floor(x+w))
  for(let j=max(0,Math.ceil(y-h));j<=min(height-1,y+h);j++){
    let o=(j*width+left)*4
    const u=1-((y-j)/h)**2
    for(let i=left;i<=right;i++,o+=4){
      const v=u-((x-i)/w)**2
      if(v<=0)continue
      const a=v*v
      dst[o]+=a*r;dst[o+1]+=a*g;dst[o+2]+=a*b
    }
  }
}
function scatter(dst,sol,row,n) {
  const {kind,x,y,r,power,blue,j,count}=row, {t}=sol.o
  let seed=(11731+x*777+y*973+j*337)>>>0
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(let i=0;i<n;i++){
    const a=rand(),b=rand(),d=rand()
    if(kind==='mirror'){
      const s=(i+j*n+.5)/(n*count), z=14+165*s*s
      const X=x+(a+b-1)*(35+z*.22), Y=y+z
      const height=sol.rise(X/90,Y/45)
      const xx=X+9*sin(.51*z+1.7*t)+3*sin(1.61*z-1.3*t)+135*height
      const yy=Y-152*height+1.2*sin(.13*X+.23*Y+2*t)
      const pulse=.5+.5*cos(.45*Y+.04*X+2.8*t+31*height)
      const strength=power*(1-s*s)*(.09+.9*pulse*pulse)*(blue?2:1.22)
      glint(dst,xx,yy,4+14*d,1.1+1.7*d,strength,blue)
      if(i%10===0)glint(dst,xx,yy,26,11,strength*.16,blue)
      if(d>.96&&pulse>.7)glint(dst,xx,yy,1.8,5,strength*1.6,blue)
    }else{
      const u=(j+(i+a)/n)*2*PI/count
      const dist=max(0,r-2-32*b*b)
      const X=x+dist*cos(u),Y=y+.5*dist*sin(u)
      const wave=sol.rise(X/90,Y/45)
      const energy=1.35*power*(.1+sat(wave*9))*(.35+.65*d)*(.6+.4*sin(5*u+2*t))
      const yy=Y-wave*70
      glint(dst,X,yy,4+7*a,1.8+1.7*d,energy,blue)
      if(i%4===0)glint(dst,X,yy,16,10,energy*.17,blue)
    }
  }
}

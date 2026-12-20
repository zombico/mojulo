// The last three embers from the closing stalls.
const {sin,cos,min,max,hypot,ceil,floor}=Math
const unit=x=>min(1,max(0,x))
function ease(x){x=unit(x);return x*x*(3-2*x)}
const mix=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t)
const sub=(a,b)=>a.map((x,k)=>x-b[k])
const up=([x,y,z],h)=>[x,y+h,z]
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]

// Gather local surfaces once. Clip the broad phase to occupied cells at
// walking height. All roles cast shadows, including stair treads.
export function shadows(path,model){
 const cells=new Map()
 function visit(a,b,fn){
   for(let i=floor(min(a[0],b[0])/3); i<=floor(max(a[0],b[0])/3);i++)
    for(let j=floor(min(a[2],b[2])/3); j<=floor(max(a[2],b[2])/3);j++)
     if(fn(i+','+j)) return true
   return false
 }
 for(const [x,y,z] of path)visit([x-3,0,z-3],[x+3,0,z+3],k=>{
   const cell=cells.get(k)??{low:Infinity,high:-Infinity,faces:[]}
   cell.low=min(cell.low,y-.5);cell.high=max(cell.high,y+2.3);cells.set(k,cell)
 })
 for(const {corners:c} of model.patches){
   let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
   for(const p of c)for(let k=0;k<3;k++){lo[k]=min(lo[k],p[k]);hi[k]=max(hi[k],p[k])}
   let face
   visit(lo,hi,key=>{
     const cell=cells.get(key)
     if(!cell||lo[1]>cell.high||hi[1]<cell.low)return
     face??={lo,hi,a:c[0],tris:c.slice(2).map((v,i)=>[sub(c[i+1],c[0]),sub(v,c[0])])}
     cell.faces.push(face)
   })
 }
 return (a,b)=>{
   const d=sub(b,a),lo=a.map((x,i)=>min(x,b[i])),hi=a.map((x,i)=>max(x,b[i]))
   return visit(a,b,key=>{
     outer:for(const f of cells.get(key)?.faces??[]){
       for(let j=0;j<3;j++)if(f.lo[j]>hi[j]||f.hi[j]<lo[j])continue outer
       const s=sub(a,f.a)
       for(const [e,h] of f.tris){
         const p=cross(d,h),det=dot(e,p)
         if(Math.abs(det)<1e-10)continue
         const u=dot(s,p)/det
         if(u<0||u>1)continue
         const q=cross(s,e),v=dot(d,q)/det
         if(v<0||u+v>1)continue
         const t=dot(h,q)/det
         if(t>1e-6&&t<1)return true
       }
     }
     return false
   })
 }
}

function walk(path){
 const s=[0]
 for(let i=1;i<path.length;i++){
   const [x,,z]=sub(path[i],path[i-1])
   s.push(s[i-1]+hypot(x,z))
 }
 function at(x){
   if(x<=0)return path[0]
   if(x>=s.at(-1))return path.at(-1)
   let l=0,r=s.length-1
   while(r-l>1){const m=(l+r)>>1;if(s[m]<=x)l=m;else r=m}
   return mix(path[l],path[r],(x-s[l])/(s[r]-s[l]))
 }
 return {s,at,end:s.at(-1)}
}

// Lag, height and stride differ. On bends the distant sibling calls
// across to the nearer two. They gather closer on the last approach.
const cast=[
 ['pip','#ffad68',1.56,.89,.47],
 ['hearth','#ffdb8c',2.38,1.33,.81],
 ['reed','#b5ead6',4.05,1.13,.54]
]
export function direct({path,model,range}){
 const {s,at,end}=walk(path)
 const blocked=shadows(path,model)
 const stride=min(1,range/5.9)
 function plot(x,i){
   const [, ,lead,h]=cast[i]
   const target=min(end,x+stride*(lead+[.28,.34,.62][i]*sin(.72*x+2*i)+.16*sin(1.16*x+i)))
   const a=at(target-.42),b=at(target+.42),c=at(target)
   const [dx,,dz]=sub(b,a),len=hypot(dx,dz)||1
   const center=mix(c,mix(a,b,.5),.48)
   const side=[-.33,.21,.04][i]+.18*sin(target*.99+2*i)+.09*cos(.44*target)
   const origin=up(c,h)
   let point=up(center,h+.105*sin(.92*target+i*2))
   point[0]+=dz/len*side;point[2]-=dx/len*side
   for(let j=0;j<5;j++){
     if(![-.095,0,.095].some(d=>blocked(origin,up(point,d))))break
     point=mix(origin,point,.5)
   }
   const eye=up(at(x),1.6)
   const clear=[-.07,0,.07].filter(d=>!blocked(eye,up(point,d))).length/3
   return {point,clear}
 }
 const n=max(1,ceil(end/.065))
 const tracks=cast.map((_,i)=>{
   const raw=Array.from({length:n+1},(_,k)=>plot(k*end/n,i))
   // Round off individual steps and feather the edge of a shadow.
   return raw.map((_,k)=>{
     let p=[0,0,0],v=0
     for(let j=-5;j<=5;j++){
       const {point,clear}=raw[max(0,min(n,k+j))]
       const w=(6-Math.abs(j))/36
       for(let l=0;l<3;l++)p[l]+=point[l]*w
       v+=clear*w
     }
     return {p,v}
   })
 })
 return ({index,time})=>{
   const x=s[index],u=end?x*n/end:0,k=min(n-1,floor(u)),f=u-k
   const eye=up(path[index],1.6),left=end-x
   // Give the cool light the melody only while its path bends away.
   const near=sub(at(x+1.45*stride),at(x))
   const far=sub(at(x+4.35*stride),at(x+1.45*stride))
   near[1]=far[1]=0
   const turn=ease((1-dot(near,far)/max(1e-8,hypot(...near)*hypot(...far)))*1.45)
              *ease((left-1.5)/2)
   return cast.map(([id,color,,,power],i)=>{
     const a=tracks[i][k],b=tracks[i][k+1]
     const beat=time*(1.53+.22*i)+i*2.3
     const position=up(mix(a.p,b.p,f),.044*sin(beat)+.019*sin(.83*time+i))
     const distance=hypot(...sub(position,eye))
     const mist=ease((range-distance)/min(.85,range*.25))
     const light=.89+.075*sin(beat+.65)+.035*cos(.73*time+2*i)
     const visible=a.v+(b.v-a.v)*f
     const farewell=i===1?.39+.61*ease(left/1.65):ease((left-.15)/(1.2+.9*i))
     const call=[.95,1-.26*turn,.64+.87*turn][i]
     return {id,color,position,intensity:unit(power*light*mist*visible*farewell*call)}
   })
 }
}

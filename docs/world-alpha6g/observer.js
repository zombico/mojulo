// A sparse visibility pass, independent of the dense geometry and beauty frames.
// Rasterize into a 72 x 48 depth buffer. Recover the world-space location
// from perspective-correct barycentric weights for visible coarse faces.
const observer={contact:null,signals:[],blend:false,weights:tiles.map(()=>0)}
const W=72,H=48,N=W*H,depth=new Float32Array(N),owner=new Int8Array(N),
 along=new Float32Array(N),above=new Float32Array(N)
const pv=new T.Matrix4(),samples=new Map()
let blockers
function raster(v,a,b,c,id){
 const m=pv.elements
 const ax=v[a],ay=v[a+1],az=v[a+2],bx=v[b],by=v[b+1],bz=v[b+2],cx=v[c],cy=v[c+1],cz=v[c+2]
 const A=m[3]*ax+m[7]*ay+m[11]*az+m[15],B=m[3]*bx+m[7]*by+m[11]*bz+m[15],C=m[3]*cx+m[7]*cy+m[11]*cz+m[15]
 if(min(A,B,C)<.06)return
 const x=((m[0]*ax+m[4]*ay+m[8]*az+m[12])/A+1)*W/2
 const u=((m[0]*bx+m[4]*by+m[8]*bz+m[12])/B+1)*W/2
 const s=((m[0]*cx+m[4]*cy+m[8]*cz+m[12])/C+1)*W/2
 const l=max(0,Math.ceil(min(x,u,s)-.5)),r=min(W-1,floor(max(x,u,s)-.5))
 if(l>r)return
 const y=((m[1]*ax+m[5]*ay+m[9]*az+m[13])/A+1)*H/2
 const v1=((m[1]*bx+m[5]*by+m[9]*bz+m[13])/B+1)*H/2
 const t=((m[1]*cx+m[5]*cy+m[9]*cz+m[13])/C+1)*H/2
 const det=(u-x)*(t-y)-(v1-y)*(s-x)
 if(abs(det)<1e-7)return
 for(let j=max(0,Math.ceil(min(y,v1,t)-.5));j<=min(H-1,max(y,v1,t)-.5);j++)for(let i=l;i<=r;i++){
  const p=((i+.5-x)*(t-y)-(j+.5-y)*(s-x))/det
  const q=((j+.5-y)*(u-x)-(i+.5-x)*(v1-y))/det
  if(p<0||q<0||p+q>1)continue
  const e=(1-p-q)/A,f=p/B,g=q/C,k=j*W+i,z=1/(e+f+g)
  if(z>=depth[k])continue
  depth[k]=z;owner[k]=id
  if(id>=0){along[k]=-(e*az+f*bz+g*cz)*z;above[k]=(e*ay+f*by+g*cy)*z}
 }
}
function survey(d,y){
 const i=Math.round(d*8),j=Math.round(y*8),key=i*64+j
 if(samples.has(key))return samples.get(key)
 d=i/8;y=j/8
 const x=base(d,y),h=face(d,y)
 // Predicted change in local light visibility along the 6F key-light ray.
 function blocked(fn,start){
  for(const a of [.08,.16,.32,.64]){
   if(d-.34*a<22||y+.82*a>5.75)break
   if(fn(d-.34*a,y+.82*a)>start+.47*a+.01)return true
  }
  return false
 }
 const result={dx:h-x,shadow:blocked(base,x)!==blocked(face,h)}
 samples.set(key,result)
 return result
}
function observe(){
 const start=performance.now()
 camera.updateMatrixWorld()
 pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 depth.fill(Infinity);owner.fill(-1)
 const v=verts.array
 if(!blockers){
  blockers=[]
  for(let k=0;k<v.length;k+=9){
   if(min(v[k],v[k+3],v[k+6])>1||max(v[k],v[k+3],v[k+6])< -22||
    min(v[k+1],v[k+4],v[k+7])>6||max(v[k+1],v[k+4],v[k+7])<-.25||
    min(v[k+2],v[k+5],v[k+8])>0||max(v[k+2],v[k+5],v[k+8])< -42)continue
   blockers.push(k)
  }
 }
 for(const k of blockers)raster(v,k,k+3,k+6,-1)
 for(const [i,{low}] of tiles.entries()){
  const ix=low.index.array
  for(let k=0;k<ix.length;k+=3)raster(low.attributes.position.array,3*ix[k],3*ix[k+1],3*ix[k+2],i)
 }
 const rows=tiles.map(t=>({d:t.d,seen:0,outline:0,shape:0,motion:0,shadow:0,contact:0}))
 const m=pv.elements
 for(let k=0;k<N;k++){
  const id=owner[k]
  if(id<0)continue
  const row=rows[id],z=depth[k],{dx,shadow}=survey(along[k],above[k])
  const u=(k%W+.5)*2/W-1,v=(floor(k/W)+.5)*2/H-1
  const shift=abs(dx/max(.06,z+m[3]*dx))
  const px=shift*hypot(384*(m[0]-u*m[3]),256*(m[1]-v*m[3]))
  const edge=(k%W>0&&owner[k-1]<0)||(k%W<W-1&&owner[k+1]<0)
  row.seen++
  row.shape+=max(0,px-2)
  if(edge)row.outline+=max(0,px-1)*3
  // Differential parallax under a prospective 24 cm camera-side step.
  row.motion+=max(0,560*.24*shift*abs(m[3])/z-1)
  if(shadow)row.shadow+=max(0,min(px,5)-1)
 }
 const target=observer.contact
 if(target){
  const [d,y]=target
  if(d<22||d>42||y<-.25||y>5.75)throw Error('Outside cutting')
  const row=rows[min(4,floor((d-22)/4))]
  row.contact=abs(touch(d,y)-base(d,y))*1000
  if(row.contact>10)for(const other of rows)if(other!==row&&d>=other.d-.25&&d<=other.d+4.25)other.contact=row.contact
 }
 for(const r of rows){
  r.score=r.shape+r.outline+r.motion+r.shadow
  r.reason=r.contact>10?'contact':r.score<120?'hold':Object.keys({outline:1,shape:1,motion:1,shadow:1}).sort((a,b)=>r[b]-r[a])[0]
  for(const key in r)if(typeof r[key]==='number')r[key]=Math.round(r[key]*100)/100
 }
 observer.signals=rows
 observer.weights=rows.map((r,i)=>{
  const a=r.reason==='hold'?0:1
  if(!observer.blend)return a
  return clamp(observer.weights[i]+(a?1:-1)*.25)
 })
 observer.ms=performance.now()-start
 return observer.weights
}

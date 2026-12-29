// Coordinates on the original waist loops. k increases from chest to pelvis.
// a=0 at sternum, a=32 at the flank, a=64 at spine. Positive side = left.
const sat10=x=>Math.min(1,Math.max(0,x))
const sm10=(l,h,x)=>{const t=sat10((x-l)/(h-l));return t*t*(3-2*t)}
const bell10=x=>Math.exp(-x*x)
function margin10(a){return 143+7.5*Math.sin(Math.PI*a/59)-1.7*bell10((a-6)/6)}
function rim10(a){return 190-10.5*bell10((a-31)/14)-5*sm10(34,59,a)}
function sample10(mesh,side,k,a,src,stride){
 const {step}=mesh,w=128/step,base=mesh.fork.base
 const u=(96+side*a)/step,q=(k-130)/step-1,i=Math.floor(u),r=Math.floor(q),x=u-i,y=q-r
 const b=base+r*w,l=(b+i%w)*stride,h=(b+(i+1)%w)*stride,t=w*stride
 const xyz=[]
 for(let c=0;c<3;c++)xyz.push((1-y)*((1-x)*src[l+c]+x*src[h+c])+y*((1-x)*src[l+t+c]+x*src[h+t+c]))
 return xyz
}
function ribbon10(mesh,side,src,stride,offset=0,reverse=false){
 const top=(reverse?17:35)+offset,bottom=(reverse?34:17)+offset
 const path=[]
 let length=0
 for(let i=0;i<=32;i++){
  const u=i/32,a=top+(bottom-top)*u+1.4*Math.sin(u*Math.PI)
  const k=(1-u)*margin10(a)+u*rim10(a)
  const point=sample10(mesh,side,k,a,src,stride)
  if(i){const prev=path[i-1];length+=Math.hypot(point[0]-prev[0],point[1]-prev[1],point[2]-prev[2])}
  path.push(point)
 }
 return {path,length}
}
export function waist10(mesh,m,cfg){
 const {p,v,step}=mesh,w=128/step,base=mesh.fork.base
 const level=cfg.version==='09'?0:(cfg.link??1)
 const sides=[-1,1],records=[]
 if(!mesh.seed10){
  mesh.seed10=sides.map(side=>[-8,0,8,99].map(offset=>ribbon10(mesh,side,p,6,offset===99?0:offset,offset===99).length))
 }
 // Derive the response from lengths in the already posed 09 cage.
 const drivers=sides.map((side,i)=>[-8,0,8,99].map((off,j)=>ribbon10(mesh,side,v,10,j===3?0:off,j===3).length/mesh.seed10[i][j]-1))
 for(let row=step;row<=78;row+=step){
  const k=130+row,start=base+(row/step-1)*w
  let ox=0,oy=0,oz=0
  for(let j=0;j<w;j++){
   const i=(start+j)*10
   ox+=v[i];oy+=v[i+1];oz+=v[i+2]
  }
  ox/=w;oy/=w;oz/=w
  for(let j=0;j<w;j++){
   const i=(start+j)*10,theta=(j*step+96)%128-64
   const a=Math.abs(theta),side=theta<0?0:1
   const lo=margin10(a),hi=rim10(a),u=sat10((k-lo)/(hi-lo))
   const across=a-(35-18*u+1.4*Math.sin(Math.PI*u))
   const field=drivers[side],mix=sat10(.5+across/16)
   const strain=field[1]*.65+.35*(field[0]*(1-mix)+field[2]*mix)
   const tension=Math.tanh((field[3]-strain)*3.5)
   if(cfg.finish==='paths'){
    v[i+6]=theta;v[i+7]=k;v[i+8]=strain
   }
   if(level<=0||k<=138||k>=196)continue
   const lateral=sm10(3,15,a)*(1-sm10(41,59,a))
   const blend=sm10(138,148,k)*(1-sm10(186,196,k))*lateral
   if(blend===0)continue
   const frame=Math.sin(Math.PI*u)
   const width=10.7+.9*tension
   const belly=bell10(across/width)
   const wrap=bell10((across-12)/10)
   const back=bell10((a-41)/9)
   const edge=bell10((across+11)/3.4)
   const corner=bell10((a-21)/8)
   const rim=bell10((k-hi)/3.9)
   const rib=bell10((k-lo)/4.3)
   const lengthwise=bell10((a-31)/11)

   const compression=Math.tanh(Math.max(0,-strain)*5.5)
   const extension=Math.tanh(Math.max(0,strain)*4.5)
   const bend=(m.lean-m.tilt)*(side===0?-1:1)
   const crowd=sat10(.055*bend+.043*m.squash)
   const frontWall=(1-sm10(23,43,a))
   const depth=cfg.actor==='Anika'?.82:cfg.actor==='Erik'?1.07:1
   const muscle=(3.1+4.25*compression+1.35*tension-1.35*extension)*belly
     +1.4*wrap-2.4*edge+back*(1+1.7*tension)
   const seat=3.15*rim+1.65*corner*bell10((k-hi-.85)/2.4)-1.2*bell10((k-hi+4)/3.4)
   const costal=2.25*rib-1.75*bell10((k-lo-4.6)/3.1)
   const hollow=lengthwise*frame*(-3.6-2.6*extension+2.1*crowd)
   const foldAt=hi-7.4-3.4*(a-26)/12
   const fold=crowd*(3.5*bell10((k-foldAt+2.4)/2.7)-3.2*bell10((k-foldAt)/1.9))*bell10((a-29)/13)
   const radius=level*blend*depth*(muscle*frame+seat+costal+hollow+fold)
   const x=v[i]-ox,y=v[i+1]-oy,z=v[i+2]-oz
   const f=radius/Math.max(1,Math.hypot(x,y,z))
   // Slide the soft part of the flank toward the shortening diagonal.
   // Both terminal curves stay anchored. Local rotation avoids linear collapse.
   const slide=level*blend*frame*frame*(frontWall*.018+.038)*tension*(side===0?-1:1)
   v[i]=ox+(1+f)*(x*Math.cos(slide)-y*Math.sin(slide))
   v[i+1]=oy+(1+f)*(y*Math.cos(slide)+x*Math.sin(slide))
   v[i+2]+=z*f+level*blend*frame*frame*(compression*3-extension*1.6)
  }
 }
 for(const [j,side] of sides.entries()){
  const diagonal=ribbon10(mesh,side,v,10)
  const opposite=ribbon10(mesh,side,v,10,0,true)
  const ribs=[],crest=[]
  for(let a=0;a<=64;a+=2){
   ribs.push(sample10(mesh,side,margin10(a),a,v,10))
   crest.push(sample10(mesh,side,rim10(a),a,v,10))
  }
  const ref=cfg.zero10?[diagonal.length,opposite.length]:mesh.neutral10[j]
  const ratio=diagonal.length/ref[0]-1
  records.push({side,diagonal,opposite,ribs,crest,rest:ref[0],ratio,reverse:opposite.length/ref[1]-1})
 }
 if(cfg.finish==='paths')for(let row=step;row<=78;row+=step){
  const start=base+(row/step-1)*w
  for(let j=0;j<w;j++)v[(start+j)*10+8]=records[(j*step+96)%128<64?0:1].ratio
 }
 mesh.paths=records
}

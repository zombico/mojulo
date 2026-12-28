'use strict'
const W=512,H=288,N=W*H,limit=9000000,pi=Math.PI,{sin,cos,sqrt,floor,max,min,abs}=Math
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],sub=(a,b)=>add(a,mul(b,-1))
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
function norm(a){return mul(a,1/(sqrt(dot(a,a))||1))}
const rgb=(r,g,b)=>(max(0,min(255,r))<<16)|(max(0,min(255,g))<<8)|max(0,min(255,b))
function mix(a,b,t){const s=1-t;return rgb((a>>16)*s+(b>>16)*t,((a>>8)&255)*s+((b>>8)&255)*t,(a&255)*s+(b&255)*t)}
function noise(i){i=Math.imul(i^(i>>>16),0x45d9f3b);return ((i^(i>>>16))>>>0)/4294967296}
const lamp=[-2.3,3.65,1.1],moon=norm([-.75,.52,-2.9])
const cameras=[
 [[.1,1.45,5.7],[0,1.15,0],423],
 [[-1.5,6.2,2.2],[.65,0,-.35],420],
 [[.25,1.28,5.1],[0,-.12,0],316],
 [[4.95,1.55,3.45],[-.42,1.52,0],342]
]
function conditions(i){return {i,lit:i<9,move:i>=18,wet:i>=27}}
function build(state,staticOnly=false,block=null){
 const {i,lit,move,wet}=state,t=i/35,faces=[],shade=[],mirror=[]
 let caster=false
 function tri(a,b,c,col,glow=false){
  const m=mul(add(add(a,b),c),1/3),v=sub(lamp,m),d=dot(v,v),n=norm(cross(sub(b,a),sub(c,a)))
  const amber=!staticOnly&&lit?min(1,6/(1+d))*(.3+.7*abs(dot(n,norm(v)))):0
  const k=glow?1:.54+.34*abs(dot(n,moon))+.17*abs(n[1])
  const color=glow?col:rgb((col>>16)*(k+amber*.78)+amber*38,((col>>8)&255)*(k+amber*.38)+amber*16,(col&255)*(k+.06))
  faces.push([a,b,c,color])
  if(caster&&lit){
   const shadow=p=>{const s=lamp[1]/(lamp[1]-p[1]);return [lamp[0]+s*(p[0]-lamp[0]),.002,lamp[2]+s*(p[2]-lamp[2])]}
   shade.push([shadow(a),shadow(b),shadow(c),0x101624])
  }
  const reflect=p=>[p[0],-p[1],p[2]]
  mirror.push([reflect(a),reflect(b),reflect(c),color])
 }
 function quad(a,b,c,d,col,g){tri(a,b,c,col,g);tri(a,c,d,col,g)}
 function rod(a,b,r,s,col,count=6,glow=false,flat=1){
  const axis=norm(sub(b,a)),u=norm(cross(axis,abs(axis[1])>.95?[0,0,1]:[0,1,0])),v=cross(axis,u)
  const cell=j=>add(mul(u,cos(j*2*pi/count)),mul(v,flat*sin(j*2*pi/count)))
  let A=add(a,mul(cell(0),r)),B=add(b,mul(cell(0),s))
  for(let j=1;j<=count;j++){const w=cell(j),C=add(a,mul(w,r)),D=add(b,mul(w,s));quad(A,B,D,C,col,glow);tri(b,B,D,col,glow);A=C;B=D}
 }
 function post(x,z,h,r,col){rod([x,0,z],[x,h,z],r,r,col,6)}
 function roof(x,y,z,w,r){
  for(const sign of [-1,1])for(let j=-3;j<3;j++){
   const edge=(k,f)=>[x+k*w/3,y+f*r*.56+.18*(k/3)**4,z+sign*r*(1-f)]
   quad(edge(j,0),edge(j+1,0),edge(j+1,1),edge(j,1),0x233544)
   rod(edge(j,0),edge(j+1,0),.055,.055,0x526674,4)
  }
 }
 if(block){
  const [x,z,id]=block,y=1.2+noise(id+60)*1.2
  const wall=[0x633f37,0x444b50,0x673e32][id%3]
  for(let k=0;k<4;k++){
   const pt=(u,h,v)=>[x+[u,v,-u,-v][k],h,z+[v,-u,-v,u][k]]
   quad(pt(-1.4,0,1),pt(1.4,0,1),pt(1.4,y,1),pt(-1.4,y,1),wall)
   for(let j=-2;j<=2;j++){
    const u=j*.44
    quad(pt(u-.16,.48,1.01),pt(u+.16,.48,1.01),pt(u+.16,y-.18,1.01),pt(u-.16,y-.18,1.01),noise(30*id+j+5*k)>.36?0xffac63:0x28313e,true)
   }
  }
  for(let k of [-1,1]){
   quad([x-1.75,y,z+1.41*k],[x+1.75,y,z+1.41*k],[x+1.56,y+.84,z],[x-1.56,y+.84,z],0x253343)
   tri([x+1.4*k,y,z+1],[x+1.4*k,y,z-1],[x+1.4*k,y+.84,z],wall)
  }
 }else if(staticOnly){
  for(let j=0;j<50;j++){
   const x=-11+noise(119+j)*22,z=-5-noise(230+j)*7,h=3+noise(j+71)*7
   rod([x,0,z],[x,h,z],.09,.028,0x253845,4)
   for(let k=0;k<3;k++)rod([x,h*(.31+k*.18),z],[x,h*(.66+k*.17),z],(1-k*.2)*(.45+noise(j+45)),.035,0x1b3440+k*0x030506,5)
  }
  for(const side of [-1,1]){
   for(let j=0;j<6;j++){
    const x=side*(2.6+.74*j)
    post(x,-4.6,2.45,.092,0x673e36)
    quad([x,-.1,-4.7],[x+side*.74,-.1,-4.7],[x+side*.74,2.4,-4.7],[x,2.4,-4.7],0x35414a)
    for(let k=0;k<3;k++)for(let f=0;f<2;f++){
     const a=x+side*(.09+k*.2),b=a+.17*side,y=.7+f*.48
     quad([a,y,-4.65],[b,y,-4.65],[b,y+.43,-4.65],[a,y+.43,-4.65],j===4?0x67463d:0xf1a05c,true)
    }
   }
   roof(side*4.7,2.35,-4.75,2.65,1.32)
   post(side*1.8,-3.2,3.77,.17,0xbd4328)
   post(side*1.8,-3.2,.6,.22,0x303645)
   post(side*1.8,-3.2,3.85,.115,0x943421)
  }
  rod([-2.4,3,-3.2],[2.4,3,-3.2],.14,.14,0xad321e,4)
  for(let j=-4;j<4;j++){
   let v=k=>[k*.73,3.65+.29*(k/4)**4,-3.2]
   rod(v(j),v(j+1),.2,.2,0xc84323,4);rod(add(v(j),[0,.19,0]),add(v(j+1),[0,.19,0]),.19,.19,0x172532,4)
  }
  for(let j=0;j<24;j++){
   const x=-6+j*.52
   post(x,-2.96,.74,.033,0x734938)
  }
  for(const y of [.23,.68])rod([-6,y,-2.96],[6,y,-2.96],.048,.048,0x974837,4)
  for(const x of [-2.85,2.85]){
   post(x,-2,.98,.088,0x302d32)
   rod([x,.78,-2],[x,1.18,-2],.16,.13,0xffba64,6,true)
   rod([x,1.18,-2],[x,1.39,-2],.32,.04,0x293a43,6)
  }
  post(-2.8,1.1,4.15,.087,0x65463b)
  rod([-2.9,4,1.1],[-2.05,4,1.1],.055,.055,0x56372a)
 }else{
  rod(add(lamp,[0,-.27,0]),add(lamp,[0,.28,0]),.19,.19,lit?0xffcd72:0x5a352c,8,lit)
  for(let k=-2;k<=2;k++)rod(add(lamp,[0,k*.115,0]),add(lamp,[0,k*.115+.014,0]),.2,.2,0x6a392b,8)
  caster=true
  for(let side of [1,-1]){
   const phase=2*pi*t+side*.46,swing=sin(phase),x=-side*(1.03+.12*cos(phase))+(side===-1&&move?.68:0),z=side*.17
   const f=(u,h,v=0)=>[x+u*side,h,z+v*side],torso=side===1?0x36667b:0x974331,trim=side===1?0xa8d8ce:0xffae60
   for(const foot of [-1,1]){
    const p=f(.39*foot,.08,.18*foot),knee=f(.24*foot+.1,.48,.17*foot)
    rod(p,add(p,[.17*side,0,0]),.09,.085,0x171d27)
    rod(p,knee,.073,.115,0x373649)
    rod(f(.33*foot,.25,.15*foot),f(0,.96,.1*foot),.21,.13,0x27313d,8)
   }
   const lean=.08*swing
   rod(f(0,.75),f(.06+lean,1.46),.32,.255,torso,10)
   rod(f(.02,.93),f(.03,1.05),.299,.294,0x402428,10)
   rod(f(.02,1),f(.02,1.035),.302,.302,trim,10)
   rod(f(.08+lean,1.43),f(.12+lean,1.78),.147,.164,0xc68b67,8)
   rod(f(.12+lean,1.64),f(.12+lean,1.83),.18,.155,0x21202a,10)
   rod(f(.1+lean,1.64),f(.1+lean,1.72),.19,.186,trim,8)
   rod(f(.08+lean,1.76),f(.05+lean,1.98),.38,.052,side===1?0xa08055:0x513937,12)
   rod(f(.08+lean,1.75),f(.08+lean,1.77),.383,.383,0x2c2730,12)
   tri(f(0,1.64),f(-.62,1.46+.15*swing,.05),f(-.1,1.56),trim)
   const grip=f(.58+lean,1.14+.24*swing,-.1)
   for(let k of [-1,1]){
    const elbow=f(.2,1.12+.18*swing,k*.34)
    rod(f(.08+lean,1.4,k*.18),elbow,.15,.17,torso)
    rod(elbow,grip,.12,.077,0x453338)
    rod(elbow,add(elbow,mul(sub(grip,elbow),.25)),.126,.125,trim)
   }
   const angle=.58+.69*cos(phase),axis=[side*cos(angle),sin(angle),.05*side],blade=d=>add(grip,mul(axis,d)),guard=[-.105*sin(angle),.105*side*cos(angle),0]
   rod(blade(-.23),blade(.1),.037,.035,0x241e23)
   rod(sub(blade(.09),guard),add(blade(.09),guard),.027,.027,0xffbd68,5)
   rod(blade(.12),blade(1.26),.032,.008,0xe8fbff,5,true)
  }
 }
 return {faces,shade,mirror}
}
const channels=['faces','shade','mirror']
function bounds(points){
 const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
 for(const p of points)for(let i=0;i<3;i++){box[i]=min(box[i],p[i]);box[i+3]=max(box[i+3],p[i])}
 return box
}
function leaf(name,g){
 const box={}
 for(const k of channels)if(g[k].length)box[k]=bounds(g[k].flatMap(t=>t.slice(0,3)))
 return {name,...g,box}
}
function group(children){
 const box={}
 for(const k of channels){
  const v=children.filter(c=>c.box[k]).flatMap(c=>[c.box[k].slice(0,3),c.box[k].slice(3)])
  if(v.length)box[k]=bounds(v)
 }
 return {children,box}
}
// City coordinates are implicit. The partial final row and central square are empty.
const valid=(a,b)=>a*313+b<100016&&!(a>=158&&a<162&&b>=154&&b<158)
const X=a=>(a-159.5)*4,Z=b=>(b-155.5)*4
const site=leaf('court',build(conditions(0),true))
function travel(i,id){
 const [eye,target,f]=cameras[id],j=i-(id===3?18:0)
 if(j<3)return [eye,target,f]
 const d=8+(j-3)*2.27,tilt=.09*sin(j*.47)
 const routes=[
 [[0,1.45,d],[tilt*4,1.19,d+5]],
 [[-d,6.2,0],[-d-2,0,.52]],
 [[d,1.28,0],[d+5,-.12,tilt*4]],
 [[.06,1.55,d],[2.1,1.52,d+3.7]]
 ]
 return [...routes[id],f]
}
function panel(name,points,color,s){
 const g={faces:[],shade:[],mirror:[]}
 for(const ids of [[0,1,2],[0,2,3]]){
  const p=ids.map(i=>points[i])
  g.faces.push([...p,color])
  g.mirror.push([...p.map(([x,y,z])=>[x,-y,z]),color])
  if(s.lit)g.shade.push([...p.map(([x,y,z])=>{const t=lamp[1]/(lamp[1]-y);return [lamp[0]+t*(x-lamp[0]),.002,lamp[2]+t*(z-lamp[2])]}),0x101624])
 }
 return leaf(name,g)
}
function make(s){
 const x=-1.99+.075*sin(s.i*.6),z=.88
 const fan=panel('vane',[[x-.11,3.08,z-.07],[x+.11,3.08,z-.07],[x+.11,3.08,z+.07],[x-.11,3.08,z+.07]],0xf7bc55,s)
 const h=(s.lower??(s.i>=22))?1.76:2.74
 const banner=panel('banner',[[.22,h,-1.95],[.68,h,-1.95],[.68,h+.62,-1.95],[.22,h+.62,-1.95]],0xf55b32,s)
 return group([site,leaf('duel',build(s)),fan,banner])
}
function render(w,state,id,pool=new Map(),reference=false,cap=limit){
 const [eye,target,f]=travel(state.i,id),axis=norm(sub(target,eye)),right=norm(cross(axis,[0,1,0])),up=cross(right,axis)
 const pix=new Uint32Array(N),depth=new Float32Array(N),ref=new Uint32Array(N),rd=new Float32Array(N)
 let tests=N,visible=0,vertices=0
 const project=p=>{const x=p[0]-eye[0],y=p[1]-eye[1],z=p[2]-eye[2],d=x*axis[0]+y*axis[1]+z*axis[2];vertices++
 if(d<.2)return null
 return [W/2+f*(x*right[0]+y*right[1]+z*right[2])/d,H/2-f*(x*up[0]+y*up[1]+z*up[2])/d,1/d]}
 function mesh(tris,m){
  const dst=m===1?ref:pix,zb=m===1?rd:depth
  for(const face of tris){
   const a=project(face[0]),b=project(face[1]),c=project(face[2]);if(!a||!b||!c)continue
   const x0=max(0,floor(min(a[0],b[0],c[0]))),x1=min(W-1,floor(max(a[0],b[0],c[0]))),y0=max(0,floor(min(a[1],b[1],c[1]))),y1=min(H-1,floor(max(a[1],b[1],c[1])))
   if(x1<x0||y1<y0)continue
   const u=b[0]-a[0],v=b[1]-a[1],r=c[0]-a[0],s=c[1]-a[1],det=u*s-r*v
   if(abs(det)<1e-7)continue
   tests+=(x1-x0+1)*(y1-y0+1)
   if(tests+vertices>cap)throw Error('Gas exceeded')
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const h=x+.5-a[0],j=y+.5-a[1],l=(h*s-j*r)/det,k=(j*u-h*v)/det
    if(k<0||l<0||k+l>1)continue
    const q=y*W+x,d=a[2]+l*(b[2]-a[2])+k*(c[2]-a[2])
    if(d>zb[q]){if(m!==1)receiver[q]=0;dst[q]=face[3];zb[q]=d;visible++;(m===1?mirrors:owners)[q]=current}
   }
  }
 }
 const plan={faces:[],shade:[],mirror:[],stats:{}}
 const receiver=new Int32Array(N),strength=new Float64Array(H)
 const requests=new Map(),owners=new Int32Array(N),mirrors=new Int32Array(N)
 let current=0,branches=0,query=0,leafTests=0
 const ea=eye[0],eb=eye[1],ec=eye[2]
 function unfold(a,b,m){
  const key=a*313+b
  requests.set(key,(requests.get(key)||0)|(m?2:1))
  let g=pool.get(key)
  if(!g){
   g=build(state,true,[X(a),Z(b),key])
   if(!reference)pool.set(key,g)
  }
  current=key+1
  mesh(m?g.mirror:g.faces,m)
  current=0
 }
 // Project all eight corners of a conservative box. A box straddling the
 // near plane is never occlusion-rejected. Depth increases towards the eye.
 function walk(a,b,c,d,m,part=-1){
  branches++
  const single=c-a===1&&d-b===1
  if(single&&!valid(a,b))return
  if(single&&part<0)leafTests++
  const high=single?2.04+noise(a*313+b+60)*1.2:3.24
  const low=part<1?0:high-.84+(part-1)*.21,top=part<0?high:part===0?high-.84:low+.21
  const rx=part===0?1.4:1.75,rz=part===0?1.4:part<0?1.41:1.41*(5-part)/4
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,lo=Infinity,hi=-Infinity
  let mask=15
  for(let k=0;k<8;k++){
   const x=(k&1?X(c-1)+rx:X(a)-rx)-ea
   const z=(k&2?Z(d-1)+rz:Z(b)-rz)-ec
   const y=(k&4?top:low)*(m?-1:1)-eb
   const t=x*axis[0]+y*axis[1]+z*axis[2]
   lo=min(lo,t);hi=max(hi,t)
   const dx=f*(x*right[0]+y*right[1]+z*right[2]),dy=f*(x*up[0]+y*up[1]+z*up[2])
   mask&=(dx< -W/2*t-1e-6?1:0)|(dx>W/2*t+1e-6?2:0)|(dy< -H/2*t-1e-6?4:0)|(dy>H/2*t+1e-6?8:0)
   if(t<.2)continue
   const h=W/2+f*(x*right[0]+y*right[1]+z*right[2])/t
   const v=H/2-f*(x*up[0]+y*up[1]+z*up[2])/t
   x0=min(h,x0);x1=max(h,x1);y0=min(v,y0);y1=max(v,y1)
  }
  tests+=8
  if(hi<.2||mask)return
  if(lo>=.2){
   x0=max(0,Math.ceil(x0-.500001));y0=max(0,Math.ceil(y0-.500001))
   x1=min(W-1,floor(x1-.499999));y1=min(H-1,floor(y1-.499999))
   if(x0>x1||y0>y1)return
   const zbuf=m?rd:depth,nearest=1/lo+1e-7
   let blocked=true,budget=single?4096:256
   outer:for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    query++;tests++
    if(zbuf[y*W+x]<=nearest||--budget<=0){blocked=false;break outer}
   }
   if(blocked)return
  }
  if(single){
   if(part===-1&&lo>=.2){
    let found=false
    for(let i=0;i<=4&&!found;i++)found=walk(a,b,c,d,m,i)
    if(!found)return
   }
   if(part>=0)return true
   unfold(a,b,m);return
  }
  if(c-a>=d-b){
   const u=(a+c)>>1
   if(ea<X(u)-2){walk(a,b,u,d,m);walk(u,b,c,d,m)}
   else{walk(u,b,c,d,m);walk(a,b,u,d,m)}
  }else{
   const u=(b+d)>>1
   if(ec<Z(u)-2){walk(a,b,c,u,m);walk(a,u,c,d,m)}
   else{walk(a,u,c,d,m);walk(a,b,c,u,m)}
  }
 }
 // Independent flat scan. Circumscribed spheres exclude only houses
 // wholly outside the camera. No inter-house occlusion or distance test.
 function flat(m){
  const r=2.8,tx=W/(2*f),ty=H/(2*f),rx=r*sqrt(1+tx*tx),ry=r*sqrt(1+ty*ty)
  for(let a=0;a<320;a++)for(let b=0;b<313;b++){
   if(!valid(a,b))continue
   const x=X(a)-ea,z=Z(b)-ec,y=(m?-1.62:1.62)-eb
   const t=x*axis[0]+y*axis[1]+z*axis[2]
   if(t+r<.2||abs(x*right[0]+y*right[1]+z*right[2])>tx*t+rx||abs(x*up[0]+y*up[1]+z*up[2])>ty*t+ry)continue
   unfold(a,b,m)
  }
 }
 function town(m){if(reference)flat(m);else walk(0,0,320,313,m)}
 for(const node of w.children){
  for(const k of channels)if(node[k].length)plan[k].push(node)
 }
 if(!reference)rd.fill(Infinity)
 if(reference){for(const node of plan.mirror)mesh(node.mirror,1);town(1)}
 const moonPos=project(add(eye,mul(moon,300)))
 const rain=state.wet
 for(let y=0;y<H;y++){
  const j=(H/2-y-.5)/f,vy=axis[1]+j*up[1],dy=-eye[1]/vy
  for(let x=0;x<W;x++){
   const q=y*W+x
   if(vy>=0||dy>85){
    let color=mix(0xeaa477,0x172e50,min(1,max(0,vy*2.85)))
    if(moonPos){const d=(x-moonPos[0])**2+(y-moonPos[1])**2;color=mix(color,0xffedbd,d<320?1:.32/(1+d/1000))}
    pix[q]=color;continue
   }
   depth[q]=1/dy
   const h=(x+.5-W/2)/f,X=eye[0]+(axis[0]+h*right[0]+j*up[0])*dy,Z=eye[2]+(axis[2]+h*right[2]+j*up[2])*dy
   const row=floor(Z/.74),col=X/1.25+(row&1)*.5,ix=floor(col),crack=Z/.74-row<.018||col-ix<.009
   const stone=crack?0x172736:mix(0x344958,0x59747c,.65*noise(ix+row*101)+.1*sin(52*Z+sin(X*3)))
   const light=state.lit?1/(1+((X+2.3)**2+(Z-1.1)**2)*.39):0
   const base=mix(stone,0xe3914c,light*.72)
   const ripple=rain?floor(1.9*sin(44*Z+state.i*.72+sin(X*6))):0
   const ixr=y*W+max(0,min(W-1,x+ripple))
   strength[y]=(rain?.55:.21)+.18*max(0,1+vy)
   if(reference){owners[q]=-mirrors[ixr];pix[q]=mix(base,ref[ixr]||0x6a8997,strength[y])}
   else{pix[q]=base;receiver[q]=ixr+1}
  }
 }
 for(const node of plan.shade)mesh(node.shade,2)
 for(const node of plan.faces)mesh(node.faces,0)
 town(0)
 if(!reference){
  tests+=2*N
  for(let q=0;q<N;q++)if(receiver[q])rd[receiver[q]-1]=0
  for(const node of plan.mirror)mesh(node.mirror,1)
  town(1)
  for(let q=0;q<N;q++)if(receiver[q]){
   const j=receiver[q]-1
   owners[q]=-mirrors[j];pix[q]=mix(pix[q],ref[j]||0x6a8997,strength[floor(q/W)])
  }
 }
 if(rain)for(let k=0;k<430;k++){
  const x=floor(noise(k+612)*W),y=(floor(noise(k+14)*H)+state.i*(k%5+7))%H
  for(let d=0;d<5&&y+d<H;d++){const q=(y+d)*W+x;pix[q]=mix(pix[q],0xc0e2ed,.23);tests++}
 }
 if(tests+vertices>cap)throw Error('Gas exceeded')
 const seen=new Map()
 for(const k of owners)if(k)seen.set(abs(k)-1,(seen.get(abs(k)-1)||0)|(k<0?2:1))
 return {owners,pix,gas:tests+vertices,vertices,tests,visible,requests,seen,branches,query,leafTests}
}
function bytes(pix){
 const a=new Uint8ClampedArray(N*4)
 for(let k=0;k<N;k++){let v=pix[k];a[4*k]=v>>16;a[4*k+1]=(v>>8)&255;a[4*k+2]=v&255;a[4*k+3]=255}
 return a
}
if(typeof module!=="undefined")module.exports={W,H,N,limit,conditions,make,render,bytes,valid,travel,X,Z}

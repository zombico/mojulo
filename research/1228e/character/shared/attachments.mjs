// Mojulo 1228c CLOSE 02. Modified from the recovered 05D.2 study. See NOTICE.
const {surface14,atelier,device,courier}=(()=>{// 1228c / Character 01. Each carrier resolves an address to a point and outward normal in mm.
function surface14(body){
 const {p,v,step}=body,W=192/step
 let idx=body.loomIndex
 if(!idx){
  idx=body.loomIndex=new Int32Array(W*(1+200/step)).fill(-1)
  for(let i=0;i<body.fork.stop;i++){
   const u=p[i*6+3],h=p[i*6+4]
   if(h<=200)idx[(h/step)*W+u/step]=i*10
  }
  for(const u of [64,160])idx[130/step*W+u/step]=idx[130/step*W+(u-32)/step]
 }
 return (u,h)=>{
  const x=((u%192+192)%192)/step,y=h/step,b=Math.floor(y),s=x-Math.floor(x),t=y-b
  let a=Math.floor(x),next=(a+1)%W
  // Once the sleeves branch, a torso sample skips the 32 sleeve tracks on each side.
  if(h>=131){
   if(a*step===32)a=64/step
   if(a*step===128)a=160/step
   next=(a+1)%W
   if(next*step===32)next=64/step
   if(next*step===128)next=160/step
  }
  const i=b*W+a,j=b*W+next
  const A=idx[i],B=idx[j],C=idx[i+W],D=idx[j+W]
  if(Math.min(A,B,C,D)<0||h<2||h>=200)throw Error('Address crosses a missing surface '+[u,h])
  const f=k=>(v[A+k]*(1-s)+v[B+k]*s)*(1-t)+(v[C+k]*(1-s)+v[D+k]*s)*t
  return {p:[f(0),f(1),f(2)],n:unit([f(3),f(4),f(5)])}
 }
}
const plus=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]],minus=(a,b)=>plus(a,b,-1)
const unit=a=>{const m=Math.hypot(...a)||1;return a.map(x=>x/m)}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],{sin,cos,PI,abs,pow,exp}=Math
const g=x=>exp(-x*x),blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),shade=(c,k)=>c.map(x=>x*k)
function atelier(){
 const points=[],faces=[],log=[]
 function vertex(p,n,c,k){points.push(...p,...n,...c,k);return points.length/10-1}
 function quad(a,b,c,d){faces.push(a,b,c,b,d,c)}
 function patch(id,w,h,fn,paint,kind=2.1,closed=false){
  const o=points.length/10,begin=faces.length,grid=[]
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++)grid.push(fn(i/w,j/h))
  const at=(i,j)=>grid[Math.max(0,Math.min(h,j))*(w+1)+(closed?(i+w)%w:Math.max(0,Math.min(w,i)))]
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const {p,n}=at(i,j),d=cross(minus(at(i+1,j).p,at(i-1,j).p),minus(at(i,j+1).p,at(i,j-1).p))
   const N=unit(dot(d,n)<0?d.map(x=>-x):d)
   const a=vertex(p,Math.hypot(...N)<.5?n:N,paint(i/w,j/h,i,j),kind)
   if(i&&j)quad(a-w-2,a-w-1,a-1,a)
  }
  log.push({id,vertices:points.length/10-o,triangles:(faces.length-begin)/3})
 }
 // Rigid vessel or seal of revolution. The axis and reference direction come from its seat.
 function turn(id,base,axis,ref,profile,colors,n=36,phase=0,flute=0,signature=[]){
  const z=unit(axis),y=unit(cross(z,ref)),x=cross(y,z)
  for(let j=1;j<profile.length;j++){
   const [lo,r]=profile[j-1],[hi,s]=profile[j],c=colors[j-1]
   const start=points.length/10
   for(let i=0;i<=n;i++){
    const a=i*2*PI/n+phase,d=plus(x.map(k=>k*cos(a)),y,sin(a)),k=signature[i%n]??(1-(i%2?flute:0))
    const N=unit(plus(d.map(q=>q*(hi-lo)),z,r-s))
    for(const [l,R] of [[lo,r],[hi,s]])vertex(plus(plus(base,z,l),d,R*k),N,c,2.2)
    if(i){let a=start+i*2;quad(a-2,a,a-1,a+1)}
   }
  }
  log.push({id,triangles:2*n*(profile.length-1),origin:base})
 }
 return {patch,turn,log,finish:()=>({v:new Float32Array(points),f:new Uint32Array(faces),log})}
}
// A personal device is independent of the carrier and its layout.
function device(turn,at,n,ref,rays,scale=1,signature=[]){
 const ink=[.066,.108,.142],bronze=[.49,.284,.122],brass=[.895,.657,.31],thread=[.94,.804,.52],seal=[.064,.54,.55]
 const lathe=(id,o,z,u,profile,...args)=>turn(id,o,z,u,profile.map(a=>a.map(x=>x*scale)),...args)
  lathe('compass surround',at,n,ref,[[ -3,0],[-3,25],[1,27],[4,26],[6,24],[6,22],[5,20],[5,0]],[ink,bronze,bronze,brass,brass,bronze,ink],48)
  lathe('compass rose',at,n,ref,[[4,0],[5,21],[8,11],[9,0]],[bronze,brass,thread],rays*2,0,.54,signature)
  lathe('sea glass',at,n,ref,[[8,0],[8,7],[10,7],[13,4],[14,0]],[brass,brass,seal,shade(seal,1.5)],16)
}
function courier(surface,spec){
 const {patch,turn,log,finish}=atelier(),{rain,dispatch,keepsake,side,cloth,rays}=spec
 const rust=cloth,ink=[.066,.108,.142],trim=[.92,.66,.31],bronze=[.49,.284,.122],brass=[.895,.657,.31],thread=[.94,.804,.52],seal=[.064,.54,.55],leather=[.236,.129,.084]
 const point=(u,h,lift=0)=>{const {p,n}=surface(u*side,h);return {p:plus(p,n,lift),n}}
 const theta=u=>u*PI/96
 const hem=u=>86+rain*.24+12*cos(theta(u)+1.1)+10*g((u+10)/12)+6*sin(theta(u)*2-.6)+4*cos(theta(u)*3+.2)
 const neck=u=>45+8*cos(theta(u))+.9*sin(theta(u)*3)
 const height=(u,h)=>{
  if(!rain)return 0
  const t=(h-neck(u))/(hem(u)-neck(u)),a=theta(u)
  const billow=sin(11*a+.7*sin(4*a)+t*2)+.52*cos(18*a+sin(4*a)-t*3)
  return 8+rain*.046+3*billow*(.25+.75*t)+3.4*sin(t*11-1.4*sin(a+.8))*(1-t)+4*g((t-.055)/.06)
 }
 const outer=(u,h)=>rain&&h<=hem(u)+6?height(u,Math.min(h,hem(u)))*Math.min(1,(hem(u)+6-h)/6):0
 if(rain){
  patch('storm mantle',144,44,(s,t)=>{
   const u=192*s-96,k=neck(u)+(hem(u)-neck(u))*t
   return point(u,k,height(u,k))
  },(u,v,i,j)=>j===44||j===41?trim:j===42||j===43?ink:j===39&&i%4<2?thread:j<=1?ink:shade(rust,.82+.10*cos(PI*6*u)+.05*sin(54*u)+.07*sin(16*v)),2.1,true)
  patch('rolled edge',144,3,(s,t)=>{const u=s*192-96;return point(u,hem(u)-t,height(u,hem(u))*(1-.96*t))},()=>shade(ink,.85),2.1,true)
  patch('folded collar',128,26,(s,t)=>{
   const u=s*192-96,a=theta(u),k=neck(u)-3+20*t+5*t*cos(a-.7)+6*sin(a)*t
   return point(u,k,height(u,k)+5+7*sin(PI*t)+2.2*sin(t*11+sin(a*2)*1.7))
  },(u,v,i,j)=>j===26?bronze:j===25?trim:j===1?ink:shade(rust,1.06-.14*sin(v*11)),2.1,true)
 }
 // A strap is close to the body. Its endpoints stay in the same material coordinates on each pose.
 const path=(t,f,back=false)=>{
  const u=21-44*t+f*4.2, h=86+92*t+f*3.25
  const a=back?96-u:u
  return point(a,h,outer(a,h)+5.5+1.4*(1-f*f))
 }
 if(dispatch){
  const dye=(u,v,i,j)=>i===0||i===16?ink:i===2||i===14?(j%3?bronze:thread):i===1||i===15?shade(leather,1.36):leather
  for(const back of [false,true])patch(back?'return webbing':'shoulder webbing',16,100,(s,t)=>path(t,2*s-1,back),dye)
  patch('shoulder bridge',16,46,(s,t)=>{
   const f=2*s-1,u=21+f*4.2+(54-8.4*f)*t,k=86+3.25*f-6*sin(t*PI)
   return point(u,k,outer(u,k)+5.5+1.4*(1-f*f))
  },dye)
  patch('waist support',128,12,(s,t)=>{
   const u=s*128-64,a=u>=32?u+32:u< -32?u-32:u
   return point(a,171+t*9,6+2*sin(t*PI))
  },(s,t,i,j)=>j===0||j===12?bronze:j===2||j===10?ink:leather,2.1,true)
  const offset=spec.mount==='Twin chest loops'?.535:.645
  const seat=path(offset,0),d=unit(minus(path(offset+.12,0).p,path(offset-.12,0).p)),up=seat.n
  const axis=unit(plus(d,up,-dot(up,d))),r=13+dispatch*.15,w=52+dispatch*.42
  // Lift the cylinder until its underside clears the addressed strap samples.
  let lift=spec.rail?37:r+7
  for(let i=0;i<=32;i++){
   const u=path(offset+(i/32-.5)*.43,0)
   if(abs(dot(minus(u.p,seat.p),axis))<w)lift=Math.max(lift,r+3+dot(minus(u.p,seat.p),up))
  }
  const at=plus(seat.p,up,lift)
  for(const j of [-1,1]){
   const a=plus(at,axis,j*(w-28)),end=path(offset+.12*j,0).p,x=minus(end,a)
   turn('saddle',a,unit(x),axis,[[0,0],[0,8],[Math.hypot(...x)+3,8],[Math.hypot(...x)+3,0]],[ink,bronze,ink],12)
  }
  log.push({id:'TP mount',at,axis,up})
 }
 if(keepsake){
  const u=-11,h=81,seat=point(u,h,outer(u,h)+4),at=seat.p,n=seat.n
  const ref=minus(point(u,h-6).p,point(u,h+6).p)
  device(turn,at,n,ref,rays,1,spec.signature)
 }
 return finish()
}

return {surface14,atelier,device,courier}})()

const dyes05=[[[.38,.075,.12],[.85,.4,.1],[.96,.67,.27]],[[.098,.27,.28],[.73,.9,.81],[.38,.9,.85]],[[.095,.125,.155],[.57,.22,.12],[.88,.53,.25]]]
// Every cut is drawn on a posed carrier or in the wearer's local head space.
// No garment is a prebuilt mesh. Coordinates on the torso follow the skin.
function cut05(surface,c){
 const {patch,turn,finish}=atelier()
 const {PI,sin,cos,exp,abs,pow}=Math,T=PI*2,L=c.fast?1:2
 const add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]),sub=(a,b)=>add(a,b,-1),mul=(a,k)=>a.map(x=>x*k)
 const unit=a=>mul(a,1/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const mix=(a,b,t)=>add(mul(a,1-t),b,t)
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
 const [base,dye,metal]=c.fabric||dyes05[c.fit],ink=[.046,.061,.095],black=[.032,.024,.037],gold=[.98,.65,.235],bronze=[.57,.285,.093],silk=[.98,.838,.544],glass=[.045,.59,.63],fire=[1,.36,.053],shell=[.74,.89,.85],red=c.redD||[.61,.077,.07]
 const adorn=c.adorn??true,clad=c.clad??true,ease=c.ease05??1
 const hue=c.color05||dye
 // Each point in the drawn profile controls the hem at a material longitude.
 const hemline=a=>{
  if(!c.profile05)return 0
  const f=(a/PI+1)*4,k=Math.floor(f),w=f-k
  return c.profile05[k%8]*(1-w)+c.profile05[(k+1)%8]*w
 }
 const spot=(u,h,r=0)=>{const {p,n}=surface(u,h);return {p:add(p,n,r),n}}
 function ball(id,p,r,col,k=2.2){
  patch(id,8*L,7,(s,t)=>{let a=T*s,b=(t-.5)*3.139,n=[cos(b)*sin(a),cos(b)*cos(a),sin(b)];return {p:add(p,n.map((v,i)=>v*r[i])),n}},()=>col,k,true)
 }
 function pipe(id,path,r,col,k=2.2,N=24,ref=Z){
  patch(id,5*L,N,(s,t)=>{
    const p=path(t),axis=unit(sub(path(Math.min(t+.001,1)),path(Math.max(t-.001,0))))
    const y=unit(cross(axis,ref)),x=cross(y,axis),n=add(mul(x,cos(T*s)),y,sin(T*s))
    return {p:add(p,n,typeof r=='function'?r(t):r),n}
  },()=>col,k,true)
 }
 function disc(id,p,n,r,col,style=2.2,thick=3){
   let x=unit(cross(n,Z)),y=cross(x,n)
   patch(id,18*L,5,(s,t)=>{
    const norm=add(mul(x,sin(T*s)),y,cos(T*s))
    return {p:add(add(p,norm,r*sin(.001+3.139*t)),n,thick*cos(t*PI)),n:add(mul(norm,sin(PI*t)),n,cos(t*PI))}
   },()=>col,style,true)
 }
 // An angled hanging band, or a closed wrap with a variable hem.
 function wrap(id,first,last,depth,paint,kind=2.1,rows=22,range=[-96,96]){
   patch(id,72*L,rows,(s,t)=>{
    const u=range[0]+s*(range[1]-range[0]),a=u*T/192,h=first(a,u)*(1-t)+last(a,u)*t
    return spot(u,h,depth(a,t,u))
   },(s,t,i,j)=>paint((range[0]+s*(range[1]-range[0]))*T/192,t,i,j,rows),kind,range[1]-range[0]===192)
 }
 function belt(h,col,w){
  const U=s=>s*128-64,a=s=>U(s)+(U(s)>=32?32:U(s)<-32?-32:0)
  patch('waist binding',64*L,12,(s,t)=>spot(a(s),h+t*w,9+2*sin(PI*t)),(s,t,i,j)=>j===0||j===12?metal:j===2||j===10?ink:col,2.1,true)
  const q=spot(0,h+w*.5,13)
  turn('buckle',q.p,q.n,Z,[[0,0],[0,25],[6,25],[6,18],[4,18],[4,0]],[ink,bronze,metal,bronze,ink],8)
 }
 function band(id,u1,h1,u2,h2,w,col,raise){
  patch(id,14,64,(s,t)=>spot(u1+(u2-u1)*t+(s-.5)*w,h1+(h2-h1)*t-(s-.5)*(u2-u1)*.16,raise(t)+2*sin(PI*s)),(s,t,i,j)=>i==0||i==14?ink:i==2||i==12?(j%3?bronze:silk):col)
 }
 function collar(){
   wrap('ember cowl',a=>33+7*cos(a),a=>88+9*cos(a+.7)+hemline(a),(a,t)=>17-(c.balance||0)*5+(14-5*(c.balance||0))*sin(t*PI)+4*cos(27*t+sin(3*a)+4*sin(a))+2*cos(12*a-5*t),(a,t,i,j,n)=>j===0||j===n?bronze:mul(red,.88+.19*sin(27*t+4*sin(a))),2.1,42)
 }
 const cape=c.cape??c.fit
 if(clad&&c.fit===0){
  // Long, bias-cut sash, lamp suspended over a stiff, pleated shoulder cloth.
  band('sun sash',-19,89,19,177,20,mul(base,.74),t=>6+1.4*t)
  belt(174,ink,13)
 }
 if(clad&&cape===0){
  const hem=a=>104+9*sin(a+.5)+4*cos(3*a)+hemline(a)
  const pleat=(a,t)=>9+ease*(7+4.3*cos(22*a+2*t)+2.3*sin(46*a+t))*(.1+t)+3*sin(13*t+3*a)
  wrap('saffron folds',a=>57+8*cos(a),hem,pleat,(a,t,i,j,n)=>j===n||j===n-4?metal:j>n-4?base:j===n-6&&i%3?silk:mul(hue,.87+.09*cos(6*a)+.06*sin(t*19)),2.1,36)
  wrap('plum silk',a=>31+8*cos(a),a=>70+9*cos(a+1),(a,t)=>(11+8*t)+8*sin(PI*t)+3.1*sin(17*t+3*cos(a+1.4))+6*t,(a,t,i,j,n)=>j===n||j===0?metal:mul(base,1.13+.22*cos(17*t+3*cos(a+1.4))),2.1,31)
 }
 if(clad&&c.fit===0){
  if(adorn){
   for(let row=0;row<2;row++){
    const path=t=>spot(-21+42*t,76+11*row+29*sin(PI*t),(31+5*row)*Math.min(1,.8+sin(t*PI)*3)).p
    pipe('chain',path,1.7,gold,2.2,34,Y)
    for(let j=0;j<=20;j++){const size=(j%3===1?5.8:3.2);ball('bead',path(j/20),[size,size,size],j%3===1?glass:silk)}
   }
   const q=spot(0,120,42),p=q.p,n=q.n
   turn('lamp back',p,n,Z,[[-18,0],[-18,38],[0,45],[5,43],[6,33],[9,31],[10,0]],[black,bronze,gold,bronze,ink,black],44)
   for(let j=0;j<14;j++){
    const a=T*j/14,v=add(mul(unit(cross(n,Z)),sin(a)),unit(cross(cross(n,Z),n)),cos(a))
    turn('ray',add(p,n,9),v,n,[[29,1],[36,5],[j%2?46:53,.4]],[gold,bronze],6)
   }
   disc('opal',add(p,n,11),n,29,[1,.51,.098],2.31,17)
   disc('wick',add(p,n,25),n,18,[1,.8,.38],2.31,7)
  }
 }
 if(clad&&c.fit===1){
   // Open sternum. Opposing strips overlap at the waist and free both fins.
   belt(178,base,9)
   for(let d of [-1,1]){
    band('cross-current',d*21,87,-d*13,178,12,ink,t=>8+(d+1)*3)
   }
 }
 if(clad&&cape===1){
   for(const d of [-1,1]){
    for(let j=0;j<5;j++){
     const w=23-j*1.7
     patch('valve',26,35,(s,t)=>{
      let u=d*(1.5+(w+s*11-10)*Math.pow(1-t,.84)+6*sin(t*PI)+j*.59),h=53+j*8+t*(84-j*2)+s*5
      return spot(u,h,10+ease*((4-j*.62)*6*(1-t)+10*sin(PI*t)+9*sin(s*PI))+j*1.6)
     },(s,t,i,l)=>i===0||i===26||l===35?metal:i===3?base:mul(mix(hue,base,j*.18),.94+.1*cos(s*17)))
    }
   }
   wrap('seal lining',a=>57+6*cos(a),a=>90+7*cos(a)+hemline(a),(a,t)=>6+3*cos(12*t+2*sin(a)),(a,t,i,j,n)=>j===n?metal:mul(base,.56))
   wrap('high seal',a=>34+9*cos(a),a=>63+7*cos(a),(a,t)=>14+4*cos(12*t+2*sin(a)),(a,t,i,j,n)=>j===0||j===n?metal:ink)
 }
 if(clad&&c.fit===1){
   if(adorn){
    for(let j=0;j<5;j++){
     let q=spot(0,72+j*14,cape===1?25:40),r=8+j*1.9
     disc('resonator',q.p,q.n,r+3,ink)
     disc('phosphor',add(q.p,q.n,3),q.n,r,[.17,.92,.87],2.31)
    }
   }
 }
 if(clad&&c.fit===2){
  belt(171,mul(hue,.49),16)
  band('rawhide',22,80,-17,174,12,mul(hue,.68),t=>14+1*(1-t))
  band('apron binding',-21,87,-15,172,7,black,t=>6)
  wrap('heat apron',a=>98+11*cos(a*2),a=>175,(a,t)=>9+3*cos(23*a)*t,(a,t,i,j,n)=>j==0?metal:j===2?black:mul(hue,.49+.04*cos(26*a)),2.1,34,[-17,17])
 }
 if(clad&&cape===2){
  const fit=c.balance||0
  const rim=(j,a)=>91+14*j+5*cos(a*3)-fit*(4+j*2)
  const relief=(j,a)=>12+(3-j)*11*ease+4*cos(a*12)-fit*(4+4.5*(3-j)*ease+2*cos(a*12))

  for(let j=0;j<3;j++){
   wrap('hammered copper',a=>67+j*10+5*cos(a*3)-fit*j*2,a=>rim(j,a),(a,t)=>relief(j,a)+5*sin(PI*t), (a,t,i,k,n)=>k===n||i===0||i===72*L?metal:k===n-2?ink:mul(hue,.85+.13*cos(6*a)),2.2,24,[-86+j*6,-8-j*3])
  }
  collar()
  if(adorn){
   for(let j=0;j<3;j++)for(let u=-68;u<=-22;u+=9){
    const a=u*PI/96,q=spot(u,rim(j,a)-2,relief(j,a)+3)
    ball('rivet',q.p,[5,5,5],gold)
   }
  }
 }
 if(clad&&c.fit===2&&adorn){
   for(let j=0;j<3;j++){
    const q=spot(6-j*4.3,119+j*10,30)
    turn('flux tube',q.p,unit([.78,.14,-.63]),q.n,[[-37,0],[-37,8],[-33,9],[-28,8],[23,8],[25,9],[31,9],[31,0]],[ink,metal,bronze,glass,bronze,gold,ink],16)
   }
 }
 if(clad){
  // Return straps connect the shoulder and belt around the back.
  const straps=c.fit===1?[-1,1]:[c.fit===0?-1:1]
  for(const d of straps){
   band('return strap',96-17*d,85,96+(c.fit===1?13:15)*d,177,c.fit===0?15:9,c.fit===0?mul(base,.73):c.fit===1?ink:mul(hue,.58),t=>5+4*t+(c.fit===1&&d===1?4:0))
  }
 }
 // Headdress belongs to the individual. Axes here are local to the skull.
 if(c.personal!==false&&c.hat05===0){
  const k=1.491,M=1.498,indigo=[.149,.067,.155],plum=[.532,.071,.138]
  ball('wrapped crown',[0,-11,61],[88,107,80],indigo,k)
  for(let j=0;j<5;j++){
   const path=t=>{const a=T*t,b=sin(a-.43),r=1-.032*j
    return [(93-6*(j>2))*r*sin(a)+j*1.7,-9+110*r*cos(a),25+18*j+26*cos(a)+(j%2?13:-22)*b]}
   pipe('turban fold',path,17,j%2?plum:[.36,.053,.116],k,84)
   for(let h of [-5,-1,9])pipe('woven silk',t=>add(add(path(t),[sin(T*t),cos(T*t),0],h==9?14:17),Z,h),h==-1?1.1:.82,h==9?indigo:h< -2?gold:[.93,.42,.152],M,96)
  }
  const pin=[-38,108,63]
  disc('brooch',pin,Y,18,gold,M,7)
  disc('cabochon',add(pin,Y,5),Y,13,glass,M,9)
  for(const d of [-1,1]){
   pipe('hoop',t=>[d*(80+11*sin(T*t)),4+20*sin(T*t),-50+28*cos(T*t)],2.7,gold,M,36,X)
   ball('gold drop',[d*80,4,-80],[4,5,9],gold,M)
  }
 }
 if(c.personal!==false&&c.hat05===2){
  const M=1.498
  pipe('visor strap',t=>[87*sin(T*t),-5+99*cos(T*t),43+11*cos(T*t)],10,black,1.491,80)
  for(let d of [-1,1]){
   const p=[d*38,81,53],n=unit([d*.34,1,.35])
   for(let [z,r,C,h] of [[0,36,black,21],[11,33,bronze,15],[20,31,gold,10],[25,27,black,8],[28,24,[.047,.22,.23],7],[31,19,[.045,.32,.36],5]]){
    disc('welding glass',add(p,n,z),n,r,C,M,h)
   }
   ball('reflection',add(add(add(p,n,35),X,-8),Z,7),[4,3,2],shell,M)
   ball('hinge',[d*76,68,51],[8,9,9],bronze,M)
  }
  pipe('bridge',t=>[(t-.5)*32,99+6*sin(t*PI),53+8*sin(t*PI)],4,bronze,M,16)
 }
 return finish()
}


export {surface14,atelier,device,courier,cut05,dyes05}

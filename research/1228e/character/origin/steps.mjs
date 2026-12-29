// Rest space: ankle y=0, sole z=0. Positive y heads toward the toes.
// The toe edge is the fixed point. Integrate the sole tangent BACK from
// that edge, with constant curvature across a 96 mm metatarsal flex zone.
export function rocker13(y,h,r){
 const a=r.pitch,b=r.tip,w=96,end=165,start=end-w
 if(a===0)return [y,h]
 if(a<0)return [-70+(y+70)*Math.cos(a)+h*Math.sin(a),h*Math.cos(a)-(y+70)*Math.sin(a)]
 let u=201+(Math.max(y,end)-201)*Math.cos(b),v=(201-Math.max(y,end))*Math.sin(b)
 const len=Math.min(w,Math.max(0,end-y)),theta=b+(a-b)*len/w
 const half=(theta-b)*.5,mid=b+half,arc=len*(half<1e-7?1:Math.sin(half)/half)
 u-=arc*Math.cos(mid);v+=arc*Math.sin(mid)
 if(y<start){u+=(y-start)*Math.cos(a);v+=(start-y)*Math.sin(a)}
 return [u+h*Math.sin(theta),v+h*Math.cos(theta)]
}
export function groundfall15(cfg){
 const {t,mirror=false,steps=2,stride:L=420,clear14=64,shift14=1,yield14=1}=cfg
 const n=steps,s=mirror?-1:1,rad=Math.PI/180
 const clamp=x=>Math.min(1,Math.max(0,x))
 const S=(x,a,b)=>{let k=clamp((x-a)/(b-a));return k*k*(3-2*k)}
 const E=(a,b)=>S(t,a,b),B=(a,b,c,d)=>E(a,b)-E(c,d)
 const swing=mirror?1:0,half=94,D=3.05
 const last=4.4+D*(n-1),shift=cfg.version==='centre'?0:shift14
 const start=[-s*half,-21],plant=[s*half,-21],placements=[start,plant]
 let x=94*E(.04,1.18),y=L*(.105*E(.17,1.96)+.508*E(1.21,3.18)+.276*E(2.62,4.33))
 let dip=19*B(.02,.69,.7,1.61),tilt=0,pelvis=-3*B(.12,.68,.69,1.43),arm=-.21*B(.11,.73,.76,1.48),lower=0,turn=0,lean=3.1*B(.12,1.19,1.2,2.68)
 const stride=L/420,feet=[null,null],weights=[0,0]
 let supporting=1-swing,travel=swing,idx=0,air=false
 for(let j=0;j<n;j++){
  const u=t-j*D,dir=j%2?-1:1,i=j%2?1-swing:swing,first=j===0,more=j+1<n
  const e=(a,b)=>S(u,a,b),bell=(a,b,c,d)=>e(a,b)-e(c,d)
  const dest=[-s*dir*78,(j+1)*L-21],from=placements[j]
  placements.push(dest)
  if(u>=.56||first){travel=i;supporting=1-i;idx=j}
  const height=clear14*Math.sin(Math.PI*clamp((u-1.1)/1.55))**2
  const moving=u>1.10000001&&u<2.64999999
  air=air||moving
  const down=bell(2.56,3.09,3.09,4.34)*yield14
  const twist=bell(.62,2.52,2.75,4.4)
  const receive=e(2.65,more?4.12:3.87)
  x-=dir*((first?116:102)*e(1.83,3.81)+(first?(more?56:51):(more?54:49))*receive)
  if(!first)y+=L*(.28*e(.21,2.21)+.47*e(1.21,3.18)+.25*e(2.62,4.33))
  dip+=-9*bell(1.18,1.88,1.91,2.64)+27*stride*e(1.93,2.67)+38*down-(more?27*stride:24)*e(3.07,4.39)
  tilt+=dir*(-3.6*bell(.49,1.55,1.56,2.47)+3.4*bell(2.25,3.09,3.21,4.38))
  pelvis+=dir*(stride*10*twist+3*e(1.6,4.4))
  arm+=dir*bell(.52,2.48,2.59,4.4)
  lean-=dir*2.9*bell(2.44,3.22,3.22,4.4);lower+=down;turn+=twist
  if(first||u>=0){
   const p=e(1.10,2.65)
   const at=[from[0]+(dest[0]-from[0])*p-s*dir*.15*height,from[1]+(dest[1]-from[1])*p]
   const angle=(first?23*e(.52,1.46):(20+14*stride)*e(-.30,1.02))*(1-e(1.46,2.07))-11*bell(2.07,2.53,2.65,3.05)
   const ratio=first?.12*e(.85,1.1)+.88*e(1.1,1.57):.16*e(.19,.97)+.84*e(1.1,1.57)
   const load=(first?.34*(1-e(.04,1.18)):(.84-.64*e(-.4,.82))*(1-e(.35,1.1)))+.85*e(2.65,3.09)-.19*e(3.12,4.38)
   if(first||u>=.35)feet[i]={at,angle,ratio,gap:moving?height:0,load}
  }
  if(first||u>=.35){
   const back=1-i,a=(20+14*stride)*e(2.75,4.07)
   const load=first?.34+.50*e(.04,1.18)-.64*e(2.65,3.87):.85-.19*e(.07,1.33)+.18*e(1.33,1.75)-.64*e(2.65,3.87)
   feet[back]={at:placements[j+1],angle:a,ratio:.16*e(3.24,4.02),gap:0,load}
  }
 }
 arm*=s*(.55+.45*stride)
 const posture={dx:s*x*shift,dy:y,dip,tilt:s*shift*tilt,pelvis:s*pelvis,chest:-8*arm,tip:2.5*turn+2*lower,flex:5*B(.16,1.28,last-1.53,last-.01)+3.2*lower,lean:s*shift*lean}
 const u=t-idx*D,phase=t<.05?'Ready':u<1.1?(idx?'Transfer':'Gather'):u<1.56?'Toe-off':u<2.2?'Pass':u<2.65?'Reach':u<3.05?'Heel contact':u<3.6?'Receive':'Settle'
 for(const f of feet){
  const a=f.angle*rad,b=a<0?a:a*f.ratio
  Object.assign(f,{pitch:a,tip:b,extension:(a-b)/rad,compression:4*f.load,active:true})
  const [forward,up]=rocker13(0,88-f.compression,f)
  const state=f.gap>0?'Air':a<-.000001?'Heel':b>.000001?'Toe':a>.000001?'Forefoot':'Flat'
  Object.assign(f,{forward,up,heel:rocker13(-70,0,f)[1],state,contact:state!=='Air'})
 }
 return {feet,posture,phase,arm,air,placements,idx,swing:travel,support:supporting,sign:s,off:idx*D+1.1,hit:idx*D+2.65,centre:y,start:placements[idx],plant:placements[idx+1],end:placements[idx+2],half,length:L,offset:0,duration:last}
}

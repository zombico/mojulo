import {forkPattern11,bridge11} from './hip.mjs';import {waist10} from './waist.mjs';import {center08,performance08} from './performance.mjs';import {girdle09} from './shoulder.mjs'
// The neck, rib cage and arms share the same index buffer and vertex positions.
// Coordinates in mm. Positive Y faces forward. Section depth increases downward.
const {sin,cos,exp,hypot,abs,PI,min,max,sqrt}=Math
const mix6=(x,y,t)=>x+(y-x)*t
const s6=(a,b,v)=>{let k=min(1,max(0,(v-a)/(b-a)));return k*k*(3-2*k)}
const g6=x=>exp(-x*x)
const q6=48,split6=32
const cat6=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-3*c+d-a)))
function curve6(knots,u,mirror=0){
 const n=knots.length-1,i=min(n-1,Math.floor(u)),t=u-i
 return knots[i].map((_,j)=>{
  const b=knots[i][j],c=knots[i+1][j]
  let a=i?knots[i-1][j]:mirror===1&&j!==0?c:2*b-c
  let d=i+2<=n?knots[i+2][j]:mirror===1&&j!==1?b:2*c-b
  return cat6(a,b,c,d,t)
 })
}
// Each control record is [lateral distance, front, back, front drop, back drop].
// Width, rib depth and height change independently through the acromion.
const levels6=[
 [[0,45,-78,142,116],[21,42,-76,140,116],[39,33,-70,137,118],[51,23,-58,132,119],[58,13,-46,128,120],[61,2,-32,125,121],[62,-15,-15,123,123]],
 [[0,53,-93,159,131],[31,50,-90,157,130],[57,41,-84,151,129],[78,30,-73,145,129],[88,18,-56,139,130],[93,3,-38,136,132],[94,-17,-17,134,134]],
 [[0,64,-108,179,152],[42,61,-106,175,149],[79,53,-101,166,145],[109,43,-89,156,141],[130,27,-70,149,139],[139,7,-48,144,139],[141,-20,-20,141,141]],
 [[0,76,-120,204,179],[51,74,-118,198,174],[92,67,-111,189,165],[126,53,-99,177,155],[153,37,-82,164,150],[174,13,-56,157,149],[180,-19,-19,153,153]],
 [[0,88,-126,232,211],[52,88,-126,229,207],[94,81,-118,222,196],[125,59,-102,207,184],[153,47,-92,190,174],[185,29,-71,182,171],[201,-18,-18,176,176]],
 [[0,97,-131,263,249],[50,103,-130,261,247],[94,89,-111,255,244],[124,59,-87,246,238],[145,36,-75,235,226],[190,32,-72,226,217],[213,-17,-17,218,218]],
 [[0,104,-131,286,282],[53,106,-126,285,281],[99,84,-106,283,279],[128,45,-67,278,274],[137,9,-35,266,263],[181,33,-67,263,262],[219,-13,-13,259,259]]
]
function upper6(j,front){
 const a=PI*j/(2*q6),X=sin(a),Y=cos(a)*(front?1:-1),fr=max(0,Y)
 const neck=(w,f,b,d)=>[X*w,-6+Y*(Y>0?f+6:b-6),d]
 const p=[neck(42,39,78,13+10*fr),neck(46,40,61,36+9*fr),neck(43,41,54,61+7*fr),neck(40.6,39,52,83+6*fr),neck(41,36,54,100+7*fr),neck(45,37,61,111+12*fr)]
 for(const row of levels6){
  const k=row.map(r=>[r[0],r[front?1:2],r[front?3:4]])
  p.push(curve6(k,j/8,1))
 }
 return p
}
// Two underarm saddles turn each circumferential row into three loops.
// No separate sleeve caps or floating shoulder pieces.
function lower6(j,front,t,arm){
 const s=s6,b=g6,a=arm?(j-32)*PI/16:j*PI/64
 const c=cos(a),sn=sin(a),sign=front?1:-1
 const v=308+t*534-24*b((j-32)/5)*(1-s(0,.116,t))
 if(arm){
  const h=t*108
  const d=308+h*5.05-24*b((j-32)/5)*(1-s(0,.116,t))
  const ax=182+23*s(308,456,v)-5*s(457,716,v)
  const radius=44-12*s(310,474,d)+2*b((d-356)/40)+6.4*b((d-526)/52)-11*s(548,698,d)+1.9*b((d-696)/7)
  const glove=s(710,761,d),taper=Math.sqrt(max(.0001,1-max(0,(d-784)/69.41)**2))
  const round=(radius+glove*17)*taper
  const thumb=26*b((d-766)/28)*b((c-.70)/.32)*max(sign*sn,0)
  return [ax-round*c-thumb,-11+sign*sn*(round+(5+glove*7)*taper),d]
 }
 const width=138-28*s(317,508,v)+39*s(503,699,v)-5*s(713,819,v)
 const x=width*sn
 const center=-11+8*s(315,478,v)-16*s(506,728,v)
 const frontDepth=110+15*b((v-321)/52)-27*s(354,486,v)+20*s(490,678,v)-11*s(690,836,v)
 const backDepth=121-30*s(352,522,v)+54*s(520,751,v)-13*s(750,839,v)
 const shape=front?(frontDepth+20*b((x-67)/49)*b((v-321)/53)-5*b(x/33)*b((v-320)/45)):backDepth
 const angle=Math.pow(Math.max(0,c),.86)
 return [x,center+sign*shape*angle,v]
}
export function pattern06(step=1){
 const faces=[],P=[]
 const put=(x,y,d,j,k,arm)=>{
  const id=P.length/6
  P.push(x,y,d,j,k,arm)
  return id
 }
 const W=192/step,split=130,rows=108
 const xy=Array.from({length:W},(_,index)=>{
  const i=index*step
  const front=i<=48||i>=144,j=min(i,abs(i-96),192-i)
  const side=i<=96?1:-1,arm=j>32
  const path=upper6(j,front)
  path.push(lower6(j,front,0,arm),lower6(j,front,.057,arm))
  return {side,j,path,arm,front}
 })
 const quad=(a,b,c,d)=>faces.push(a,b,c,b,d,c)
 let last=[]
 for(let k=0;k<=split;k+=step){
  const ring=[]
  for(let i=0;i<W;i++){
   if(k===split&&(i*step===64||i*step===160)){ring.push(ring[i-32/step]);continue}
   const {side,j,path,arm}=xy[i]
   let [x,y,d]=curve6(path,k/10)
   const sleeve=s6(20,44,j)*s6(73,119,k)
   ring.push(put(side*x,y,d,i*step,k,sleeve))
  }
  if(k)for(let i=0;i<W;i++)quad(last[i],last[(i+1)%W],ring[i],ring[(i+1)%W])
  last=ring
 }
 for(const [begin,arm] of [[32,true],[128,true],[64,false]]){
  const indices=(arm?Array.from({length:32},(_,j)=>j+begin):Array.from({length:128},(_,i)=>i<64?64+i:(160+i-64)%192)).filter(i=>i%step===0)
  let prev=indices.map(i=>last[i/step])
  for(let l=step;l<=rows;l+=step){
   let next=indices.map(i=>{
    const {side,j,front}=xy[i/step]
    const [x,y,d]=lower6(j,front,l/rows,arm)
    return put(side*x,y,d,i,split+l,mix6(s6(20,44,j),arm?1:0,s6(0,20,l)))
   })
   const n=next.length
   for(let i=0;i<n;i++)quad(prev[i],prev[(i+1)%n],next[i],next[(i+1)%n])
   prev=next
  }
 }
 // Smooth down individual longitudinal tracks across the axilla. At the two
 // shared saddles the two tracks have identical positions and motion weights.
 const map=new Int32Array(192*239)
 for(let i=0;i<P.length;i+=6)map[P[i+4]*192+P[i+3]]=i
 map[130*192+64]=map[130*192+32];map[130*192+160]=map[130*192+128]
 for(let pass=0;pass<2;pass++){
  const before=P.slice()
  for(let i=0;i<P.length;i+=6){
   const idx=P[i+3],k=P[i+4],width=2+6*s6(83,113,k)
   if(k<25||k>212)continue
   let sum=0,x=0,y=0,z=0
   for(let r=-Math.floor(2*width/step)*step;r<=2*width;r+=step){
    const l=map[(k+r)*192+idx],w=g6(r/width)
    sum+=w;x+=before[l]*w;y+=before[l+1]*w;z+=before[l+2]*w
   }
   const keep=1-.68*g6((k-130)/6)*g6((Math.min(idx,Math.abs(idx-96),192-idx)-32)/4)
   P[i]=mix6(before[i],x/sum,keep);P[i+1]=mix6(before[i+1],y/sum,keep);P[i+2]=mix6(before[i+2],z/sum,keep)
  }
 }
 for(let i=0;i<P.length;i+=6){
  const w=abs(P[i]),d=P[i+2]
  P[i+2]+=s6(48,177,w)*(14.8+3.7*g6((w-111)/28))*s6(103,138,d)*(1-s6(170,277,d))
  P[i]*=1-.039*s6(60,156,w)
 }
 // Relax the saddle neighbourhood on the actual topology after posing.
 const neighbors=new Map(),strip=new Map()
 for(let i=0;i<P.length;i+=6){
  const lane=min(P[i+3],abs(P[i+3]-96),192-P[i+3])
  if(lane>=20&&P[i+4]>79&&P[i+4]<144)strip.set(i/6,new Set())
  if(abs(lane-32)<7&&abs(P[i+4]-130)<15)neighbors.set(i/6,new Set())
 }
 for(let i=0;i<faces.length;i+=3)for(let j=0;j<3;j++){
  const a=faces[i+j],b=faces[i+(j+1)%3]
  strip.get(a)?.add(b);strip.get(b)?.add(a)
  neighbors.get(a)?.add(b);neighbors.get(b)?.add(a)
 }
 const patches=Array.from(neighbors,([id,near])=>{
   const i=id*6,lane=min(P[i+3],abs(P[i+3]-96),192-P[i+3])
   const weight=.68*g6((lane-32)/3.7)*g6((P[i+4]-130)/8)
   return {index:id*10,ns:Array.from(near,j=>j*10),weight}
 })
 const shoulderZone=Array.from(strip,([id,near])=>{
   const i=id*6,k=P[i+4],lane=min(P[i+3],abs(P[i+3]-96),192-P[i+3])
   return {index:id*10,ns:Array.from(near,j=>j*10),weight:.68*s6(79,105,k)*(1-s6(127,144,k))*s6(20,33,lane)}
 })
 const fork=forkPattern11(P,faces,step)
 return {fork,shoulderZone,patches,step,p:new Float32Array(P),f:new Uint32Array(faces),v:new Float32Array(P.length/6*10)}
}
export function pose06(mesh,m,h,cfg){
 const {p,f,v}=mesh,{chest,clavicle,reach,surge,rise,expand,neck}=m
 const rad=PI/180,s=s6,b=g6


 // Store a neutral reference in this actor, mesh density and surface mode.
 const refKey=[cfg.version,cfg.link,cfg.plain].join('/')
 if(!cfg.zero10&&mesh.refKey!==refKey){
  const rest={...cfg,t:0,clip:'twist',ribs:0,hips:0,lock:false,zero10:true}
  const pose=performance08(rest)
  pose06(mesh,pose.body,pose.h,rest)
  mesh.refKey=refKey
  mesh.neutral10=mesh.paths.map(r=>[r.diagonal.length,r.opposite.length])
 }
 const breath=expand
 const modern09=cfg.version!=='08'
 const [right09,left09]=[-1,1].map(side=>girdle09(cfg,m,side))
 mesh.girdle=[right09,left09]
 const [yaw,pitch,roll]=h.head.map(x=>x*rad)
 const yawRel=yaw+rad*chest,local=true
 const trig=[]
 for(let k=0;k<192;k++){
  const a=k*PI/96
  trig.push([sin(a),cos(a),min(a,2*PI-a),min(k,abs(k-96),192-k)])
 }
 for(let i=0,j=0;i<mesh.fork.stop*6;i+=6,j+=10){
  let x=p[i],y=p[i+1],d=p[i+2],idx=p[i+3],k=p[i+4],arm=p[i+5]
  const [X,Y,theta,lane]=trig[idx]
  const mid=abs(x),side=Math.sign(x),fr=max(Y,0),bk=max(-Y,0)
  const band=s(39,168,d),slope=mix6(1.82,.16,band)+.07*sin(band*PI)
  const cord=theta-slope,act=max(-1,min(1,(1.65*yawRel+2.1*roll)*side))
  const fade=s(22,53,d)*(1-s(145,175,d))
  const forward=s(-7,46,y),rear=s(-13,-92,y)
  const weight=s(42,146,d)*(mesh.joined?s(0,44,k):1),anchor=s(170,490,d)
  const shoulder=s(60,169,mid)*s(103,175,d)*(1-s(225,400,d))
  const blade=rear*b((mid-87)/49)*b((d-218)/61)
  const sternum=forward*b(x/20)
  const trap=b((theta-1.93)/.46)*b((d-125)/24)
  const frontNeck=fr*fr*fade
  const under=mesh.joined?0:16.4*b((d-85)/16)+6.7*b((d-95)/11)
  const tendon=(2.25-.95*act)*b(cord/.226)+1.2*b((cord-.32)/.3)-1.52*b((cord-.56)/.39)*b((d-120)/34)
  const throat=1.65*b(x/10)*b((d-122)/14)
  const collarD=171-.11*mid+2.4*sin(.073*mid-.45)+1.4*s(90,160,mid)
  const shelf=forward*s(5,23,mid)*(1-s(133,164,mid))
  const clav=shelf*b((d-collarD)/5.45)
  const recess=shelf*b((d-collarD+11)/10)
  const hollow=sternum*b((d-168)/9.5)

  const neckPass=modern09?1-.72*s(93,151,d):1
  const muscle=(mesh.joined?s(0,21,k):1)*cfg.relief*(fade*(tendon+throat)+(2.25*clav-1.52*recess)*neckPass-3.4*hollow)
  x+=X*muscle
  y+=Y*muscle+fr*(.39+.61*fr*fr)*under+(mesh.joined?s(0,25,k):1)*frontNeck*14*pitch*b((d-96)/18)
  d-=cfg.relief*(2.2*clav*neckPass+3.4*trap-.91*recess)
  // The upper sleeve stays attached to its shoulder. The elbow rotates its
  // own distal rings, and the armpit shares the proximal rotation.
  const dist=p[i+2],neg=side<0?1:0,positive=1-neg
  const press=m.push*neg,back=m.push*positive,guard=m.brace,load=m.load
  const flow08=(clavicle*(-side)+press*16+guard*7)*s(12,160,mid)
  const flow=modern09?flow08*s(282,338,dist)*(1-arm):flow08
  const rootB=mesh.faired?s(0,23,k):1,girdle=rootB*s(93,159,d)*(1-s(245,376,d))
  const breathe=rootB*s(90,216,d)*(1-s(350,489,d))
  const frontPec=forward*b((mid-70)/67)*b((dist-277-6*press)/48)
  const pecBase=forward*b((mid-78)/66)*b((dist-327+mid*.09)/15)
  const breast=cfg.actor==='Anika'
  if(!breast)y+=(1-arm)*(8.8*frontPec-2.6*pecBase-3.1*sternum*b((dist-271)/65))
  const delta=chest-m.pelvis,abd=s(332,429,d)*(1-s(560,665,d))*(1-arm)
  const bellows=b((d-453)/110)*(1-arm)
  const flank=side*(m.lean-m.tilt),bend=(m.flex-m.tip)*Y+flank*abs(X)
  const crush=(m.squash/15+.063*bend)*abd
  const loadSide=Math.max(0,crush),stretch=Math.max(0,-crush)
  const braceMass=guard*abd
  const plane=d-463+side*delta*.35+(mid-75)*(.4+.007*delta*side)
  const groove=forward*b((mid-67)/14)*b((d-478)/98)
  const rectus=forward*b((mid-35)/33)*b((d-488)/116)
  const centre=forward*b(x/10)*b((d-474)/127)
  const oblique=b((mid-96)/30)*b((plane-37)/80)*(1-arm)
  const flankFold=(b((plane-29)/14)-.62*b((plane-42)/9))*b((mid-75)/43)
  const crest=b((d-580+mid*.33)/23)*b((mid-99)/26)
  const backLine=rear*b(x/14)*b((d-375)/190)
  const fullness=2.4*oblique+2.1*crest+4.7*rectus-2.25*groove-2.1*centre-3.8*backLine
  const volume=loadSide*3.8-stretch*2.7+braceMass*3.3+fullness*(1-arm)
  const compression=cfg.plain?0:(1.75*loadSide+.36*abs(delta)/28)*flankFold
  x+=side*(breathe*breath*.92*s(18,125,mid)*(1-arm)+s(28,123,mid)*(volume+compression)+.042*delta*side*abd*Y)
  const keep=modern09?s(280,338,dist):1
  y+=girdle*flow+forward*breathe*breath*1.13-rear*blade*(6.5-press*3)*keep
  y+=forward*bellows*(4.7*m.inhale+guard*3.2)+Y*(volume+compression)
  d-=.67*breath*breathe+girdle*(flow*.81+guard*6*shoulder*keep)
  const foldAxis=d-269+(130-mid)*.58+1.35*sin(mid*.092)+8*press
  const folds=b((mid-126)/39)*(b(foldAxis/6)-.62*b((foldAxis-8)/7)+.32*b((foldAxis+18)/8))
  y+=(modern09&&dist<338?.13+.87*keep:1)*(cfg.plain?.36:1)*(forward*(2.4+2*press)*folds-rear*1.86*folds)
  y-=Math.sign(Y)*2.4*b((lane-32)/2.8)*b((k-122)/18)
  if(arm>0){
   const elbow=477+(cfg.actor==='Anika'?0:11)
   const swing=rad*((m.walk?12*m.walk.arm*side:0)-4+press*41-back*12+guard*(16+14*positive)+load*12)
   const bendElbow=rad*((m.walk?5+5*m.walk.arm*side:0)+12+press*48+back*16+guard*(108-12*positive)+load*39)
   const cross=rad*(press*45+guard*(15+positive*6)+load*17)
   const elbowMix=s(elbow-43,elbow+41,dist)
   const c=bendElbow*elbowMix,cy=y+11,cd=d-elbow
   const ey=cy*cos(c)+cd*sin(c),ed=cd*cos(c)-cy*sin(c)+elbow-207
   const sy=ey*cos(swing)+ed*sin(swing),sd=ed*cos(swing)-ey*sin(swing)
   const ax=side*(cfg.actor==='Anika'?187:cfg.actor==='Erik'?213:205)
   const inward=side*cross
   const f=arm*(modern09?s(151,316,dist):s(154,320,dist))
   const xx=ax+(x-ax)*cos(inward)-sy*sin(inward)+side*(28*press+guard*19)*s(212,390,dist)
   const yy=-11+sy*cos(inward)+(x-ax)*sin(inward)+flow
   x=mix6(x,xx,f);y=mix6(y,yy,f);d=mix6(d,sd+207,f)
  }
  const frontAxis=s(-9,49,p[i+1]),backAxis=1-s(-85,4,p[i+1])
  const area=(1-s(279,339,dist))*s(76,148,dist)*s(39,73,k)
  const rig=side<0?right09:left09
  let maskClav=0,maskBlade=0,maskSocket=0
  if(modern09&&(area>0||arm>0)){
   const {scale,drive,up,delta:shift,spin}=rig
   const lateral=mid/scale
   const across=s(14,174,lateral)
   const trapezius=s(26,153,lateral)*s(88,159,dist)
   const support=area*s(55,185,lateral)
   const outer=s(110,191,lateral)
   const follow=mix6(support,1,arm*s(196,291,dist))
   const u=(lateral-17)/151
   const bar=175-19*u-5.2*sin(u*4.3)
   maskClav=area*frontAxis*s(3,21,lateral)*(1-s(133,173,lateral))*b((dist-bar)/8)
   const groove09=area*frontAxis*s(14,45,lateral)*(1-s(129,171,lateral))*b((dist-bar+11)/11)
   const cross=s(10,169,lateral)*(1-s(173,290,dist))*area
   const upper=s(82,136,dist)*(1-s(189,278,dist))
   const depthMix=frontAxis*cross+backAxis*trapezius*area*.83
   const liftMix=mix6(follow,Math.max(follow,depthMix),upper)
   // The scapula glides laterally and its inferior angle sweeps outward.
   const B=Math.abs(rig.blade[0])/scale,dx=lateral-B,z=dist-223
   const U=dx*cos(spin)-z*sin(spin),V=z*cos(spin)+dx*sin(spin)
   const medial=U+25-.047*V
   const width=50-29*s(-32,57,V)
   const rim=1-s(.57,1.19,Math.hypot((U-3)/width,(V+4)/79))
   const spine=b((V+24+.31*U)/8.6)*b(((U-14)/47))
   const bladeEdge=b(medial/7)*b((V-3)/42)
   const tip09=b((U+3)/16)*b((V-46)/19)
   maskBlade=area*backAxis*s(18,47,lateral)*(1-s(131,167,lateral))
   const sculpture=maskBlade*((5.3-1.25*drive)*rim+2.48*spine-.86*bladeEdge+1.95*tip09)
   const deltoid=b((lateral-183)/44)*b((dist-211)/63)*area
   const seam=frontAxis*area*b((lateral-139+(dist-203)*.32)/9)*b((dist-214)/41)
   const frontFan=area*frontAxis*b((lateral-113)/56)*b((dist-239+(lateral-125)*.35)/34)
   const axilla=area*b((lane-32)/6.2)*b((dist-264)/39)
   const lat=area*backAxis*b((lateral-132)/31)*b((dist-259+(lateral-119)*.63)/35)
   const fold09=area*frontAxis*b((dist-255+(lateral-124)*.48)/10)*b((lateral-127)/33)
   maskSocket=Math.min(1,.95*deltoid+.84*axilla+.39*frontFan+.46*lat)
   // Carry the entire arm from the displaced socket. The narrow collar
   // over the sternum and the bottom of the ribs remain independent.
   x+=shift[0]*follow+side*(1-s(109,161,lateral))*maskBlade*drive*5
   y+=shift[1]*(follow+.20*(1-follow)*depthMix-.20*frontAxis*deltoid)
   d-=shift[2]*liftMix
   x+=side*(5.2*deltoid+2.6*lat-1.35*seam)
   d-=3.2*deltoid+2.55*maskClav+.34*shift[2]*area*b((lateral-93)/48)*b((dist-146)/30)
   y+=3.18*maskClav-2.4*groove09-sculpture-4.2*lat
   y+=frontAxis*(3.4*deltoid-2.25*seam)+(2.6+5.5*drive)*frontFan
   y+=Math.sign(Y)*(1.9*axilla+1.4*deltoid)-1.85*fold09*(1+.45*drive)
   maskBlade*=Math.min(1,.78*rim+spine+.45*tip09)
  }
  if(m.open&&arm>0){
   const w=arm*s(188,373,dist),u=m.open*rad*w
   const xx=side*x-186,z=d-211
   x=side*(186+xx*cos(u)+z*sin(u))
   d=211+z*cos(u)-xx*sin(u)
  }
  const collarRow=cfg.high?40.5:72.5+10.25*fr**5-3.2*bk*bk
  const edge=k-collarRow
  const sewn=cfg.plain?0:1
  const trim=sewn*(1.65*b((edge-1.22)/1.04)+.65*b((edge-4.95)/.54)+.45*s(0,1.2,edge))
  x+=trim*X*.52;y+=trim*Y*.8;d-=trim*(.83-.44*fr)
  const belt=sewn*(1-arm)*(2.8*b((dist-612)/6)+3.1*b((dist-639)/7)-2.6*b((dist-626)/10))
  x+=side*belt*abs(X);y+=belt*Y
  const depth=mix6(dist,230,arm*s(205,328,dist))
  const hip=s(355,620,depth)
  const turn=-(1-weight)*yaw+rad*(mix6(chest,m.pelvis,hip)*weight+neck*4*weight*(1-weight))
  const tilt=(local?-1:1)*pitch*(1-weight),lean=roll*(1-weight)
  let up=-d+26,fore=y+7
  const lifted=up*cos(tilt)+fore*sin(tilt)
  fore=-up*sin(tilt)+fore*cos(tilt)
  up=x*sin(lean)+lifted*cos(lean)
  x=x*cos(lean)-lifted*sin(lean)
  y=fore-7
  const origin=center08(m,depth),pitchT=rad*mix6(m.flex,m.tip,hip)*weight,leanT=rad*mix6(m.lean,m.tilt,hip)*weight
  const off=up-26+depth
  let xx=cos(turn)*x+sin(turn)*y,yy=cos(turn)*y-sin(turn)*x
  const zz=off*cos(pitchT)-yy*sin(pitchT)
  yy=yy*cos(pitchT)+off*sin(pitchT)
  const localZ=zz*cos(leanT)-xx*sin(leanT)
  xx=xx*cos(leanT)+zz*sin(leanT)
  const blend=s(72,200,depth)*s(0,46,k)
  v[j]=xx+mix6(reach,origin[0],blend)
  v[j+1]=yy+mix6(surge,origin[1],blend)
  v[j+2]=localZ-depth+mix6(rise,origin[2],blend)
  v[j+3]=v[j+4]=v[j+5]=0
  v[j+6]=edge;v[j+7]=lane;v[j+8]=k;v[j+9]=2
  if(cfg.finish==='map'){v[j+6]=maskClav;v[j+7]=maskBlade;v[j+8]=maskSocket}
 }
 const passes=mesh.step===1?12:4
 const relax=modern09?(mesh.step===1?16:5):0
 for(let pass=0;pass<passes+relax;pass++){
  const group=pass<passes?mesh.patches:mesh.shoulderZone
  for(const a of group){
   let x=0,y=0,z=0
   for(const o of a.ns){x+=v[o];y+=v[o+1];z+=v[o+2]}
   const i=a.index,r=1/a.ns.length
   v[i+3]=mix6(v[i],x*r,a.weight);v[i+4]=mix6(v[i+1],y*r,a.weight);v[i+5]=mix6(v[i+2],z*r,a.weight)
  }
  for(const a of group){
   const i=a.index
   v[i]=v[i+3];v[i+1]=v[i+4];v[i+2]=v[i+5];v[i+3]=v[i+4]=v[i+5]=0
  }
 }
 if(cfg.finish==='paths')for(let i=6;i<v.length;i+=10){v[i]=0;v[i+1]=110;v[i+2]=0}
 v.fill(0,mesh.fork.stop*10)
 waist10(mesh,m,cfg)
 bridge11(mesh,m,cfg)
 for(let j=0;j<f.length;j+=3){
  const a=f[j]*10,b=f[j+1]*10,c=f[j+2]*10
  const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],u=v[c]-v[a],w=v[c+1]-v[a+1],h=v[c+2]-v[a+2]
  const nx=y*h-z*w,ny=z*u-x*h,nz=x*w-y*u
  v[a+3]+=nx;v[a+4]+=ny;v[a+5]+=nz
  v[b+3]+=nx;v[b+4]+=ny;v[b+5]+=nz
  v[c+3]+=nx;v[c+4]+=ny;v[c+5]+=nz
 }
 for(let j=3;j<v.length;j+=10){
  const mag=sqrt(v[j]*v[j]+v[j+1]*v[j+1]+v[j+2]*v[j+2])||1
  v[j]/=mag;v[j+1]/=mag;v[j+2]/=mag
 }
 // Measure abdominal material lines against the original sampled surface.
 // The last 128/step vertices per lower ring are the five connected torso sectors.
 const width=128/mesh.step,count=108/mesh.step,first=mesh.fork.base
 const measures=[]
 for(let r=1;r<count-1;r++){
  const K=130+(r+1)*mesh.step
  if(K<134||K>209)continue
  const trace=[],sample=K===138||K===166||K===194
  let sum=0,left=0,right=0,ln=0,rn=0,perim=0
  for(let j=0;j<width;j++){
    const q=first+r*width+j,c=q*10,a=(q-width)*10,b=(q+width)*10,u=(q-width)*6,w=(q+width)*6
    const now=hypot(v[b]-v[a],v[b+1]-v[a+1],v[b+2]-v[a+2])
    const len=hypot(p[w]-p[u],p[w+1]-p[u+1],p[w+2]-p[u+2])||1
    const strain=now/len-1
    if(cfg.finish==='grid')v[c+6]=strain
    if(sample){
     const z=(q+(j+1===width?1-width:1))*10
     perim+=hypot(v[c]-v[z],v[c+1]-v[z+1],v[c+2]-v[z+2])
     trace.push([v[c],v[c+1],v[c+2]])
     sum+=strain
     if(p[q*6]<-72){left+=strain;ln++}else if(p[q*6]>72){right+=strain;rn++}
    }
  }
  if(sample)measures.push({K,trace,mean:sum/width,left:left/ln,right:right/rn,perim})
 }
 mesh.measures=measures
 return mesh
}

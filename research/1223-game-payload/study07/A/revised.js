// Goldthread
// x, near, far, width, beacon
const ledges=[
 [0,-6,9,11,0],[1,18,28,10,1],[-5,37,43,5,0],
 [-3,52,62,9,2],[4,70,74,5,0],[-2,81,85,5,0],[3,94,109,10,3]
];
function init(seed=1){
 return {hero:{x:0,y:0,z:0},stage:0,status:'play',light:100,
 hint:'Run forward. Hold A over the abyss',time:0,line:[],safe:[0,0],
 far:0,wave:-7,vy:0,lit:[false,false,false,false],msg:'',ttl:0}
}
function thread(s,x,z){
 return s.line.some(t=>Math.max(Math.abs(t[0]-x),Math.abs(t[1]-z))<=.74)
}
function rock(x,z){
 return ledges.findIndex(([c,a,b,w])=>z>=a&&z<=b&&Math.abs(x-c)<=w/2)
}
function note(s,m){s.msg=m;s.ttl=75}
function tick(s,p){
 if(s.status!='play')return
 let h=s.hero
 s.time++
 s.wave=Math.max(s.wave+.065,h.z-15)
 s.line=s.line.filter(t=>t[1]+.75>s.wave)
 if(h.z<s.wave){
  s.status='lost';s.hint='The ridge gave way';return
 }
 let dx=p.lx||0,dz=p.ly||0,k=(h.y<0?.135:.10125)/Math.max(1,Math.hypot(dx,dz))
 h.x+=k*dx;h.z+=k*dz
 let {x,z}=h,i=rock(x,z)
 if(h.y<0){
  h.y+=(s.vy-=.024)
  if(h.y<-4){
   let [u,v]=s.safe
   if(v<=s.wave+.5){
    s.status='lost';s.hint='Your anchor crumbled';return
   }
   h.x=u;h.z=v;h.y=s.vy=0
   s.light=Math.max(0,s.light-12)
   note(s,'Recalled to stone   −12')
  }
 }else if(i>=0){
  let [c,a,b,w,r]=ledges[i]
  s.safe=[Math.max(c-w/2+.7,Math.min(c+w/2-.7,x)),Math.max(a+.7,Math.min(b-.7,z))]
  s.far=Math.max(i,s.far)
  if(r&&r<3){
   s.stage=Math.max(s.stage,r)
   if(!s.lit[r]&&Math.hypot(x-c,z-a-4)<2){
    s.light=Math.min(100,s.light+26)
    s.lit[r]=true;note(s,'Fire caught   •   light restored')
   }
  }
  if(r==3&&z>=99&&Math.abs(x-c)<2.7){
   s.stage=3;s.status='won';s.hint='The valley lights up';return
  }
 }else if(!thread(s,x,z)){
  if(p.a){
   s.line.push([x,z,s.time])
   s.light=Math.max(0,s.light-1.95)
  }else{
   h.y=s.vy=-.024
   note(s,'Hold A to weave a bridge')
  }
 }
 if(!s.light){
  s.status='lost';s.hint='The last spark went into the thread';return
 }
 let target=(ledges.find(l=>l[2]>h.z)||ledges[6])[0]-h.x
 if(i>=0)target=ledges[Math.min(6,i+1)][0]-h.x
 let dir=target>2?'right':target< -2?'left':'ahead'
 s.hint=--s.ttl>0?s.msg:
  h.z-s.wave<3?'Run! The ridge is falling':
  s.far==6?'Pass between the gold pillars':
  i>0&&ledges[i][4]&&!s.lit[ledges[i][4]]?'Touch fire to refill':
  i<0?'Thread costs light. Aim '+dir:
  s.far?'Save light. Find stone '+dir:'Run forward. Hold A over the abyss'
}
function demo(s,f){
 let h=s.hero
 let [x,z]=[[0,7],[1,22],[0,27],[-5,38],[-5,42],[-3,56],[-1,61],[4,71],[3,73],[-2,82],[-1,84],[3,96],[3,105]].find(t=>t[1]>h.z+.12)||[3,110]
 let l=Math.hypot(x-h.x,z-h.z)
 return {lx:(x-h.x)/l,ly:(z-h.z)/l,a:true,b:false,x:false,y:false}
}
function view(s){
 let v=[],h=s.hero,t=s.time,F=s.wave
 function box(x,y,z,w,a,d,color){
  if(z+d/2>h.z-17&&z-d/2<h.z+74)v.push({x,y,z,w,h:a,d,color})
 }
 let snow='#acdae2',blue='#497598',ink='#20334c',gold='#ffb125',hot='#fff5a8',lit=s.status=='won'
 // A spine of fractured basalt, snow on the rim
 for(let [x,a,b,w,r] of ledges){
  if(b<F)continue
  let e=Math.max(a,F),d=b-e,m=b-d/2
  if(d<.01)continue
  box(x,-.19,m,w,.38,d,snow)
  box(x,-.69,m,w-.08,.62,d,blue)
  for(let j=0;j<4;j++){
   let H=6+4*Math.sin(19*j+b)
   box(x+(j-1.5)*w/4,-1-H/2,m,w/4-.05,H,d-.01,j%2?ink:'#314868')
  }
  for(let side of [-1,1]){
   let u=x+side*(w/2-.19)
   box(u,.025,m,.12,.05,d,'#6c9cb2')
   if(b>F+.4)box(u,.18,b-.22,.32,.36,.42,gold)
   if(a>F)box(u,.48,a+.22,.32,.96,.4,hot)
  }
  if(!r||a+4<F)continue
  let z=a+4
  if(r==3){
   for(let side of [-3,3]){
    box(x+side,2.8,z+1,.62,5.6,1,ink)
    box(x+side,2.8,z+.45,.3,5.6,.1,lit?hot:gold)
   }
   box(x,5.6,z+1,7.8,.45,1.5,gold)
   box(x,6.3,z+1,2,.95,1,lit?hot:ink)
   box(x,.012,z+1,6,.025,1,gold)
  }else{
   box(x,.08,z,2,.16,2,ink)
   box(x,.22,z,1.4,.14,1.4,gold)
   if(!s.lit[r])for(let j=0;j<6;j++){
    let q=(t/38+j/6)%1
    box(x+.28*Math.sin(j*9+t/12),.5+2*q,z,.65-q*.42,.6,.55,j%2?hot:'#ff7622')
   }
  }
 }
 for(let [x,z,born] of s.line){
  let age=t-born
  box(x,-.14,z,1.5,.28,1.5,age<9?hot:'#e28726')
  box(x,.013,z,.4,.026,.82,hot)
  if(age<20)for(let k of [-1,1])box(x+k*age*.055,age*.06,z,.13,.22,.13,gold)
 }
 // The shuttle above the shoulder empties into each new stitch
 let u=h.x+.61,y=h.y+1.42,z=h.z-.27,L=.18+.33*s.light/100
 if(!lit){
  box(u,y-.34,z,.49,.09,.49,ink)
  box(u,y+.34,z,.49,.09,.49,ink)
  if(s.light)box(u,y,z,L,L,L,s.light<18?'#ff6420':hot)
  let last=s.line[s.line.length-1]
  if(last&&t-last[2]<8&&h.y==0){
   for(let j=0;j<7;j++){
    let q=(j+t%3/3)/7
    box(u+(last[0]-u)*q,y*(1-q),z+(last[1]-z)*q,.12,.14,.12,j%2?gold:hot)
   }
  }
 }else{
  for(let j=0;j<21;j++){
   let a=j*2.399,r=1+j*.15
   box(3+r*Math.cos(a),3+r*Math.sin(a)*.7,101+j*.15,.24,.48,.24,j%2?hot:gold)
  }
 }
 // Closing fracture
 for(let j=-10;j<=10;j++){
  let q=(t/28+Math.sin(j*57)+1)%1
  box(j,-q*q*6,F-2*q,.92,1.6,.84,j%2?blue:ink)
  box(j,.3+q*2,F-q,.23,.29,.29,'#ff5350')
 }
 for(let side of [-1,1])for(let j=-2;j<26;j++){
  let z=j*6,x=side*(15+3*Math.sin(j*13)),a=4+Math.sin(7*j+side)*5
  box(x,a-14,z,8,28,5.9,lit?'#90543c':'#354563')
  box(x,a,z,8.2,.54,6,snow)
  box(x+side*7,a-8,z,7,35,8,lit?gold:blue)
  if(lit)box(x-side*4,1,z,.45,3,1,hot)
 }
 return v
}

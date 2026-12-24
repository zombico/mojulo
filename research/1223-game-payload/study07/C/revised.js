// WICK / an open lantern flies
// centre, near edge, far edge, height, half-width
const shelves=[[0,-6,9,0,4],[0,19,34,1,4],[-5,48,64,2.5,3.6],[2,75,81,3.5,2.7],[-4,95,108,5,4]]
function init(seed=1){
 return {hero:{x:0,y:0,z:0},stage:0,status:'play',light:100,hint:'Run to gold • hold A to rise',t:0,land:0,safe:0,vy:0,heat:0,wall:-13,trail:[],pads:0,flash:0,fire:false}
}
function endWick(s,hint,status='lost'){
 s.status=status;s.hint=hint
}
function tick(s,p){
 if(s.status!='play')return
 const h=s.hero, clamp=x=>Math.min(1,Math.max(-1,x||0))
 s.t++;s.wall+=.078;s.flash--
 s.trail=s.trail.filter(q=>++q.t<34)
 if(h.z<s.wall)return endWick(s,'Buried by the pass')
 s.fire=!!p.a
 if(s.fire){
  s.land=-1
  s.vy=.106
  s.light=Math.max(0,s.light-(++s.heat>44?1.28:.52))
  if(s.t%2==0)s.trail.push({...h,t:0})
  if(!s.light)return endWick(s,'The flame went out')
 }
 let air=s.land<0
 h.x+=clamp(p.lx)*(air?.146:.07875)
 h.z+=clamp(p.ly)*(air?.19:.07875)
 if(!air){
  let [x,z,e,y,w]=shelves[s.land]
  if(h.z<z||h.z>e||Math.abs(h.x-x)>w)s.land=-1
 }
 if(!s.fire)s.vy-=.005
 let prev=h.y
 h.y+=s.vy
 let crash=h.y<shelves[s.safe][3]-2.4
 // blue ice cuts into the second and fourth crossings
 for(let [x,z,dir] of [[-2,41,1],[-1,89,1]])
  if(Math.abs(h.z-z)<1.15&&h.x>x-.25&&h.x<x+9&&h.y<17)crash=true
 if(crash){
  let [x,z,e,y]=shelves[s.safe]
  s.light=Math.max(0,s.light-13)
  if(!s.light||e-2<=s.wall)return endWick(s,'No ledge left to catch you')
  Object.assign(h,{x,y,z:e-2})
  s.fire=false;s.flash=59;s.land=s.safe;s.vy=s.heat=0
 }
 if(s.vy<=0)shelves.forEach(([x,z,e,y,w],i)=>{
  if(h.z>=z&&h.z<=e&&Math.abs(h.x-x)<=w&&prev>=y&&h.y<=y){
   h.y=y;s.land=i;s.vy=s.heat=0
   s.safe=Math.max(s.safe,i)
   s.stage=Math.min(2,s.safe)
  }
 })
 let i=s.land
 if(i==1||i==2){
  let [x,z]=shelves[i]
  if(Math.abs(h.z-z-8)<1.55&&Math.abs(h.x-x)<1.5&&!(s.pads&1<<i)){
   s.light=Math.min(100,s.light+20)
   s.pads|=1<<i;s.flash=50;s.hint='Sheltered • flame restored'
  }
 }
 if(i==4&&h.z>=101&&Math.abs(h.x+4)<2){
  s.stage=3;return endWick(s,'The valley wakes','won')
 }
 if(h.z-s.wall<4)s.hint='Pass collapsing • move!'
 else if(crash)s.hint='Caught! • launch again'
 else if(s.flash<=0||s.fire)s.hint=s.fire?(s.heat>44?'Flame scattering! Release A':'Release A to coast • watch the sparks'):
 i<0?'A to climb again':i==4?'Carry it to the crown':i==0?'Run to gold • hold A to rise':i==1?'Fly left of the ice':i==2?'Aim right • land to cool':'Left again • clear the ice'
}
function demo(s,f){
 let h=s.hero,i=s.safe,[x,z,e]=shelves[i],dx=(i==4?-4:shelves[i+1][0])-h.x
 if(s.land>=0&&i<3)dx=x-h.x
 // sweep left immediately on the small shelf
 let lx=Math.max(-.73,Math.min(.73,dx*1.4))
 if(i==3&&s.land>=0)lx=Math.max(-.27,lx)
 return {lx,ly:Math.sqrt(1-lx*lx),a:i<4&&(h.z>e-1||s.heat>0)&&s.heat<[29,42,40,43][i],b:false,x:false,y:false}
}
function view(s){
 let out=[],h=s.hero
 function box(x,y,z,w,H,d,color){out.push({x,y,z,w,h:H,d,color})}
 const ice='#70c5dd',snow='#dcf6f3',gold='#ffb534',mint='#40ffd9',dark='#272346',rock='#43416c'
 shelves.forEach(([x,z,e,y,w],i)=>{
  for(let j=z;j<e;j+=2){
   let l=Math.min(2,e-j),t=Math.max(0,s.wall-j)
   if(t>5)continue
   let a=y-t*t,b=j+l/2
   box(x,a-6,b,w*2,11.7,l,rock)
   box(x,a-.16,b,w*2,.32,l,j%4<2?'#aecdd9':'#bbdbe1')
   for(let side of [-1,1]){
    box(x+side*(w-.12),a,b,.24,.09,l,snow)
    if(j%3==0)box(x+side*(w-.5),a-8,b,1.15,14,1.4,dark)
   }
  }
  if(i<4&&e>s.wall){
   for(let a of [-1.55,-.9,-.25])box(x,y+.025,e+a,w*1.6,.05,.29,gold)
  }
  if(i>0&&z>s.wall){
   for(let side of [-1,1]){
    let X=x+side*(w-.14)
    box(X,y+.8,z,.17,1.6,.17,dark)
    box(X,y+1.7,z,.43,.45,.43,gold)
   }
  }
  if((i==1||i==2)&&!(s.pads&1<<i)&&z+8>s.wall){
   box(x,y+.05,z+8,3,.1,3,mint)
   for(let j=-1;j<=1;j++)box(x+j,y+.65+.18*Math.sin(s.t*.1+j),z+8,.2,.42,.2,mint)
  }
 })
 for(let [x,z] of [[-2,41],[-1,89]])
 for(let j=0;j<6;j++){
  let y=12+Math.sin(j*8)*2
  box(x+.75+1.5*j,y-15,z,1.5,30,1.8,j%2?ice:'#4983b7')
  box(x+.75+1.5*j,y,z,1.5,.42,1.9,snow)
  box(x+.75+1.5*j,6,z-.94,1.45,.38,.1,'#fc4967')
 }
 for(let j=-1;j<20;j++)for(let k of [-1,1]){
  let x=k*(16+2*Math.cos(4*j+k)),z=7*j,y=4+6*Math.sin(5*j+k)
  box(x,y-18,z,7,36,8,dark)
  box(x,y+1,z,5,3,5,rock)
  box(x,y+3,z,3,1.5,4,snow)
 }
 // lantern behind shoulder
 let r=.11+.22*s.light/100
 box(h.x,h.y+1,h.z-.39,.43,.11,.43,dark)
 box(h.x,h.y+1.25,h.z-.39,r,r*1.32,r,s.heat>44?'#ff5028':'#fff298')
 box(h.x,h.y+1.5+(s.fire?.18:0),h.z-.39,.41,.09,.41,gold)
 for(let q of s.trail){
  let t=q.t,w=.36-t*.009
  box(q.x+.035*t*Math.sin(q.z*5),q.y+.6-t*.07,q.z,w,w,w,t<12?gold:'#ff532d')
 }
 let win=s.status=='won'
 for(let i=-3;i<=3;i++){
  let y=1+Math.abs(i)*.55
  box(-4+i*.63,5+y/2,104,.54,y,.66,dark)
  box(-4+i*.63,5+y,104,.55,.3,.7,gold)
  if(win)box(-4+i*.63,5+y+2,104,.48,4-Math.abs(i),.5,i%2?gold:'#fff693')
 }
 return out
}

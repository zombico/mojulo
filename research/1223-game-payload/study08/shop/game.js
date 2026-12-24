// Wickwing
const shelves=[[0,-4,15,0,5],[0,31,50,-2.5,4.5],[-7,72,92,-5.1,4],[4,121,138,-8.1,3.8]]
function init(seed=1){
 return {hero:{x:0,y:0,z:0},stage:0,status:'play',light:100,hint:"Run forward • Hold A to spread your sail at the gold lip",
 t:0,front:-6,vy:0,open:false,ground:true,save:100,thread:true,flash:0,oil:0}
}
function demo(s,f){
 const {x,z}=s.hero,i=s.stage,q=shelves[i],fly=i<3&&z>=q[2]-1
 let dx=(fly?shelves[i+1]:q)[0]-x
 let lx=Math.min(.78,Math.max(-.78,dx*.32+(fly&&i===2?.25:0)))
 return {lx,ly:Math.sqrt(1-lx*lx),a:fly&&z<shelves[i+1][1]+1,b:false,x:false,y:false}
}
function tick(s,p){
 if(s.status!='play')return
 const h=s.hero,i=s.stage,[u,l,r,v,w]=shelves[i],q=shelves[i+1]
 if(!s.t&&!p.a&&Math.hypot(p.lx,p.ly)<.15)return
 s.t++
 s.front=Math.max(s.front+.114,h.z-6)
 s.flash--
 s.open=!!p.a
 let speed=p.a?.21:.145
 h.x+=speed*p.lx-(i===2&&h.z>=r&&p.a?.052:0)
 h.z+=speed*p.ly
 if(p.a)s.light=Math.max(0,s.light-.30)
 let prev=h.y
 s.vy=p.a?-.014:s.vy-.019
 h.y+=s.vy
 s.ground=false
 for(let k=i;k<=Math.min(i+1,3);k++){
  let [x,a,b,y,d]=shelves[k]
  if(h.z>=a&&h.z<=b&&Math.abs(h.x-x)<=d&&prev>=y&&h.y<=y){
   h.y=y;s.vy=0;s.ground=true
   if(k>i&&s.light>0&&h.z>=s.front){s.stage=k;s.save=s.light;s.flash=0}
  }
 }
 if(s.light<=0||h.z<s.front||h.y<v-5){
  let out=s.light<=0
  if(!s.thread){
   s.status='lost'
   s.hint=out?'The last spark went out':h.z<s.front?'The pass fell away':'Lost beneath the ice'
   return
  }
  s.thread=false;s.flash=110
  s.hero={x:u,y:v,z:l+5}
  s.front=l-6;s.vy=0;s.light=s.save;s.ground=true;s.open=false;s.oil=Math.max(0,Math.min(i-1,s.oil))
  s.hint="Time rewound • Your silver thread broke"
  return
 }
 if(i>0&&i<3&&s.oil<i&&s.ground&&Math.hypot(h.x-u,h.z-l-10)<1.7){
  s.light=Math.min(100,s.light+20);s.oil=i;s.flash=30;s.hint="Oil +20 • Fold the sail to save light"
 }
 if(i===3&&s.ground&&Math.hypot(h.x-u,h.z-133)<2.1){
  s.status='won';s.open=false;s.hint='Dawn returns to the valley'
 }else if(s.flash<=0){
  s.hint=i===3?'Carry the light to the brazier':
  s.open?'Sparks in the wind • Release A above snow':
  !s.ground?'Hold A to sail!':
  i>0&&s.oil<i&&h.z<l+11?'Run through the jade oil flask':
  i===2?'Hold A at the lip • Steer right against the gale':
  i===1?'Hold A at the lip • Aim left':
  'Run forward • Hold A at the gold lip'
 }
}
function view(s){
 let out=[],h=s.hero,t=s.t,win=s.status==='won'
 function b(x,y,z,w,h,d,color){out.push({x,y,z,w,h,d,color})}
 let snow='#dcf9ff',ice='#78c6da',rock='#344366',dark='#20283f',gold='#ffba47',red='#ff5832',jade='#10cc9c'
 for(let k=0;k<4;k++){
  let [x,a,c,y,w]=shelves[k]
  if(c<h.z-12||a>h.z+52)continue
  for(let j=a;j<c;j+=3){
   let d=Math.min(3,c-j),z=j+d/2,fall=Math.max(0,s.front-z)
   if(fall>5)continue
   for(let m of [-1,1]){
    let e=x+m*w/2,base=y-fall*fall*(.4+.07*m)
    b(e,base-.2,z,w,.4,d,snow)
    b(e,base-1.4,z,w-.03,2,d,ice)
    b(e,base-10,z,w-.1,15.2,d,rock)
    let drop=Math.max(0,s.front+7-z+m)
    if(drop<6&&z<h.z+18){
     b(x+m*(w+1),y-.45-drop*drop*.36,z,1.85,.85,d-.08,ice)
     b(x+m*(w+1),y-.85-drop*drop*.36,z,1.22,2,d-.26,rock)
    }
    if(j<c-3&&z<h.z+24)b(x+m*(w-.35),base+.04,z,.35,.08,d*.76,ice)
   }
  }
  if(k<3&&c>s.front){
   b(x,y+.05,c-.5,w*2,.1,1,gold)
   for(let m of [-1,1]){
    let e=x+m*(w-.2)
    b(e,y+1.5,c,.2,3,.2,dark)
    b(e,y+2.7,c,1,.48,.25,red)
   }
   for(let j=0;j<4;j++){
    let z=c+4+j*(shelves[k+1][1]-c-7)/3
    let e=x+(shelves[k+1][0]-x)*(j+1)/5
    b(e,y+.75-.61*j,z,.28,.28,.28,gold)
   }
  }
  if(k&&a>s.front){
   b(x,y+.04,a+.3,2*w,.08,.6,jade)
   for(let m of [-1,1]){
    b(x+m*w,y+2,a,.38,4,.38,dark)
    b(x+m*w,y+4,a,.7,.7,.7,jade)
   }
  }
  if(k&&k<3&&s.oil<k){
   b(x,y+.95,a+10,1,1.25,1,jade)
   b(x,y+1.72,a+10,.55,.35,.55,gold)
   b(x,y+1,a+9.48,.36,.38,.05,snow)
  }
 }
 for(let j=Math.floor(h.z/7)-1;j<h.z/7+9;j++){
  for(let m of [-1,1]){
   let x=m*(20+4*Math.sin(j*17+m)),y=6+10*Math.cos(j*4+m)-j*.42
   b(x,y-28,j*7,10,48,7.1,rock)
   b(x,y-2,j*7,6,4,6,ice)
   b(x,y+.6,j*7,4,1.2,4,snow)
   b(m*13,-32,j*7,6,27+6*Math.sin(j+m),7,dark)
  }
 }
 for(let j=0;j<19;j++){
  let x=((j*17+t*(s.stage===2?-.34:-.06))%30+30)%30-15
  b(x,h.y+4*Math.sin(j*7),h.z+j*2,s.stage===2?1.6:.36,.07,.08,snow)
 }
 if(s.open){
  b(h.x,h.y+1.95,h.z,4,.12,.88,red)
  for(let m of [-1,1])b(h.x+m*1.25,h.y+1.76,h.z-.55,1.2,.18,.42,gold)
  for(let j=0;j<8;j++){
   let p=(t+j*3)%24/24
   b(h.x+p*Math.sin(j*9),h.y+1+p,h.z-.5-p*4,.14,.14,.28,j%2?gold:red)
  }
 }
 if(!win){
  b(h.x,h.y+1.04,h.z-.47,.44,.52,.34,dark)
  let size=.13+.29*s.light/100
  b(h.x,h.y+1.04,h.z-.66,size,size,.08,gold)
 }
 if(s.thread)b(h.x,h.y+.74,h.z-.58,.9,.08,.1,snow)
 if(h.z>62){
  b(4,-7.4,134,2,1.4,2,dark)
  b(4,-6.55,134,3,.4,3,gold)
  for(let j=-2;j<=2;j++){
   let y=win?6-Math.abs(j)*2:.55
   b(4+j*.55,-6.35+y/2,134,.55,y,1,win?(j%2?gold:red):rock)
  }
 }
 return out
}

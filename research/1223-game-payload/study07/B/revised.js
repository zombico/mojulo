function init(seed=1){
 return {hero:{x:0,y:0,z:0},stage:0,status:'play',light:100,
 hint:'Run forward · hold A to spread the light',t:0,vx:0,vz:0,vy:0,
 span:0,hit:0,tip:0,heal:0,used:false,ground:true,front:-9,
 gates:[[16,0,1.95],[46,3.7,1.7],[76,-3.7,1.6],[91,2.6,1.5]],
 land:[[-10,8],[24,35],[55,65],[100,117]]}
}
function tick(s,p){
 if(s.status!='play')return
 let h=s.hero,abs=Math.abs,min=Math.min,max=Math.max
 let move=(v,u,d)=>v+max(-d,min(d,u-v))
 s.t++
 s.front+=.066
 if(s.hit)s.hit--
 if(s.tip)s.tip--
 if(p.b&&s.ground&&!s.used&&s.light<100&&!s.heal)s.heal=66
 let open=p.a&&!s.heal
 let speed=s.heal?1.89:open?8:s.ground?4.725:6.3
 if(s.heal){
  if(--s.heal==26){s.light=min(100,s.light+40);s.used=true}
 }
 s.span=move(s.span,open?1:0,.1)
 let run=(v,input)=>move(v,(input||0)*speed,(input?60:80)/60)
 s.vx=run(s.vx,p.lx);s.vz=run(s.vz,p.ly)
 h.x=min(6,max(-6,h.x+s.vx/60))
 h.z=min(107,h.z+s.vz/60)
 s.vy=move(s.vy,open?4:-3.6,(open?30:12)/60)
 h.y=min(2.8,h.y+s.vy/60)
 if(h.y>=2.8)s.vy=0
 s.ground=s.land.some(([a,b])=>h.z>=a&&h.z<=b)&&h.y<=0&&h.y>-.15&&s.vy<=0
 if(s.ground)h.y=s.vy=0
 for(let [z,x,w] of s.gates){
  if(abs(h.z-z)<.82&&!s.hit&&abs(h.x-x)+.34+s.span*2.25>w){
   s.light=max(0,s.light-36)
   s.hit=54;s.tip=114
   s.vy=-2
   s.vz*=.45
  }
 }
 let n=s.stage
 if(h.z>=s.land[n+1][0]&&(n<2||s.ground&&abs(h.x)<2&&h.z>=105)){
  s.stage++;s.used=false
 }
 s.hint=s.heal?'Cupping the flame…':s.tip&&!s.ground?'Crystal burn! Fold before the slit':
 s.ground&&s.light<100&&!s.used?'B · tend flame here (+40)':
 h.z>97?'Land on the gold path · release A':
 h.y<-.1?'Hold A! Catch the air':
 s.gates.some(([z])=>z>h.z&&z-h.z<5)?'Release A · slip through':
 h.z<10?'Run forward · hold A to spread the light':
 s.gates.some(([z])=>h.z>=z&&h.z-z<.85)?'Keep folded…':'Hold A · line up with mint markers'
 if(h.z<s.front||h.y<-2.7||!s.light){
  s.status='lost'
  s.hint=!s.light?'The last light splintered':h.y<-2.7?'Lost in the gorge':'The pass swallowed you'
 }else if(s.stage==3){
  s.status='won';s.hint='One flame. A hundred windows.'
 }
}
function demo(s,f){
 let h=s.hero,g=s.gates.find(([z])=>z+1.2>h.z)
 let lx=Math.max(-.72,Math.min(.72,((g?g[1]:0)-h.x)*.64))
 return {lx,ly:Math.sqrt(1-lx*lx),a:h.z>4&&h.z<99&&(h.z<19.8||h.z>28)&&(!g||g[0]==16||g[0]-h.z>3.3),b:h.z>=24&&h.z<30,x:false,y:false}
}
function view(s){
 let {x,y,z}=s.hero,t=s.t,out=[],sin=Math.sin,win=s.status=='won'
 let ice='#bce8ed',ink='#283650',dark='#192638',mint='#48ffcb',red='#ff405c',gold='#ffc345',hot='#fffbc4'
 function box(x,y,q,w,h,d,color){
  if(q>z-12&&q<z+62)out.push({x,y,z:q,w,h,d,color})
 }
 for(let side of [-1,1]){
  for(let k=-3;k<35;k++){
   let q=k*4,H=9+sin(k*51+side)*4,X=side*(9+sin(k*7))
   box(X,H/2-6,q,4,H,4.2,k%2?ink:'#415474')
   box(X,H-5.8,q,4.1,.5,4.3,ice)
   box(side*15,H-8,q,7,2*H,5,'#637497')
   box(side*15,H*2-7,q,7.1,2,5,ice)
   if(k%3==1)box(side*6.9,-4,q,1,9,1.5,dark)
  }
 }
 for(let [a,b] of s.land){
  for(let i=a;i<b;i++){
   let drop=Math.pow(Math.max(0,s.front-i),2)
   if(drop>12)continue
   box(0,-2-drop,i+.5,13,3.9,.99,ink)
   box(0,-.08-drop,i+.5,13,.16,.98,i==b-1?gold:drop?red:ice)
   if(i>=100)box(0,.02,i+.5,4,.04,1,gold)
   else if(i%2==0)box(0,.02-drop,i+.5,.35,.04,.78,'#5190ae')
  }
 }
 for(let [q,c,w] of s.gates)for(let d of [-1,1]){
  let edge=c+w*d
  box(edge-d*.17,0,q,.19,.16,6,mint)
  for(let i=0;i<10;i++){
   let a=edge+d*(i+.5)
   if(Math.abs(a)>7.5)break
   let H=-1+.5*sin(i*39+q)
   box(a,H/2-4,q,.98,H+8,1,'#832854')
   box(a,H+.4,q,.66,.8,.68,red)
   box(a,H+1,q,.28,.52,.35,'#ffb6ae')
   box(a,3,q,.14,8,.16,red)
   box(a,6.6,q,.99,.8,.7,'#832854')
   box(a,6*((i*.31+t*.025)%1),q,.33,.54,.32,'#ffb6ae')
  }
  box(edge,3,q,.1,8,.14,red)
 }
 for(let i=0;i<12;i++){
  let u=(i*.618+t*.025)%1
  box(6*sin(i*14),-6+u*7,s.front+sin(i),.5,.6,.7,i%2?ice:ink)
 }
 for(let i=0;i<12;i++){
  let X=(i%2?-1:1)*(3+i%3*2.8),q=109+i*1.4,H=2+i*.55
  box(X,H/2,q,2.7,H,3,dark)
  box(X,H,q,3,.5,3.3,ice)
  for(let j=0;j<6;j++)box(X-.65+j%2*1.3,H-1-Math.floor(j/2)*.8,q-1.53,.52,.52,.1,win?j%2?gold:hot:ink)
 }
 for(let d of [-1,1])for(let i=0;i<8;i++){
  let q=Math.floor(z/4)*4+i*4
  let r=((q*.71+t*.011)%1+1)%1
  box(d*(7.7-r*1.9),10-19*r*r,q,.84,1.1,.88,ink)
 }
 if(!win&&s.light){
  for(let d of [-1,1]){
   let l=.16+s.span*2.25,C=s.hit&&t%8<4?red:gold
   for(let i=1;i<=5;i++){
    let a=i/5
    box(x+d*l*a,y+1+a*a*.6,z-.39,l*.23,.15,.32,C)
   }
   box(x+d*l,y+1.68,z-.4,.32,.43,.42,hot)
   for(let i=1;i<5;i++)box(x+d*l+.12*sin(i+t*.2),y+1.7+i*.07,z-.5-i*.22,.1,.11,.17,C)
  }
 }
 return out
}

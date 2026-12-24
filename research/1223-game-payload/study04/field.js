function init(seed=1){
 let n=seed|0,rand=()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296;
 rand();rand();let a=rand()*6.283, pillars=[0,1,2].map(i=>{let t=a+i*2.0944,r=2.8+rand()*1.2;return{x:r*Math.cos(t),y:r*Math.sin(t),r:.76+.46*rand()}})
 function person(t){let x=6*Math.cos(t),y=6*Math.sin(t),angle=t+Math.PI;
 return {x,y,angle,torso:angle,hands:[-1,1].map(k=>({x:x+.28*k*Math.sin(t),y:y-.28*k*Math.cos(t),mode:'free'})),stamina:1,tug:0,tired:false}}
 let t=rand()*6.283
 return {bodies:[person(t),person(t+Math.PI+rand()-.5)],pillars,time:0,win:0,brain:{side:rand()<.5?-1:1,delay:4+Math.floor(rand()*9),phase:rand()*6.28}}
}
function bd(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function ba(a,b){return Math.atan2(b.y-a.y,b.x-a.x)}
function bw(t){return Math.atan2(Math.sin(t),Math.cos(t))}
function bo(b,f,l){return{x:b.x+Math.cos(b.torso)*f-Math.sin(b.torso)*l,y:b.y+Math.sin(b.torso)*f+Math.cos(b.torso)*l}}
function bclear(a,b,ps,pad=0){let dx=b.x-a.x,dy=b.y-a.y
 return !ps.some(p=>{let t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(a.x+t*dx-p.x,a.y+t*dy-p.y)<p.r+pad})}
function bview(s,i){
 let h=s.bodies[i],o=s.bodies[1-i],vis=Math.abs(bw(ba(h,o)-h.angle))<Math.PI*5/18&&bclear(h,o,s.pillars)
 function show(b){return{x:b.x,y:b.y,angle:b.angle,torso:b.torso,bell:bo(b,-.33,0),hands:b.hands.map(v=>({...v}))}}
 let left=26-s.time/60,done=!!s.win||left<=0
 return {hero:show(h),other:vis?show(o):null,pillars:s.pillars.map(p=>({...p})),done,
 status:s.win===3?'Both bells stolen • Draw':s.win?s.win===i+1?'You stole their bell!':'Your bell was stolen!':done?'Sunset • Draw':(h.tired?'Guard exhausted':o.tug?'Your bell is caught!':h.tug?'Keep pulling!':'Steal their bell')+' · '+Math.ceil(left)+'s',
 meters:[{name:'Guard',value:h.stamina},{name:'Pull',value:h.tug/7},{name:'Danger',value:o.tug/7}],contact:bd(h,o)<.69,seconds:left,tired:h.tired}
}
function view(s){return bview(s,0)}
function tick(s,p){
 if(s.win||s.time>=1560)return
 let q=demo(bview(s,1),s.brain),ps=[p,q],bs=s.bodies
 function push(b,o,r,scale=1){let d=bd(b,o);if(d<r){let t=ba(o,b);b.x+=Math.cos(t)*(r-d)*scale;b.y+=Math.sin(t)*(r-d)*scale}}
 bs.forEach((b,i)=>{
 let c=ps[i],u=c.lx||0,v=c.ly||0,z=Math.max(1,Math.hypot(u,v))
 if(Math.hypot(c.rx,c.ry)>.15)b.angle+=Math.max(-.19,Math.min(.19,bw(Math.atan2(c.ry,c.rx)-b.angle)))
 b.torso+=Math.max(-.038,Math.min(.038,bw(b.angle-b.torso)))
 b.angle=b.torso+Math.max(-1.56,Math.min(1.56,bw(b.angle-b.torso)))
 let g=!b.tired&&(c.x||c.y)
 b.stamina=Math.max(0,Math.min(1,b.stamina+(g?-.013:.008)))
 if(!b.stamina)b.tired=true
 if(b.stamina>.6)b.tired=false
 let speed=(g?2.65:4)/60/z
 b.x+=u*speed;b.y+=v*speed
 })
 for(let j=0;j<5;j++){
 for(let b of bs){
 let r=Math.max(1,Math.hypot(b.x,b.y)/8.67);b.x/=r;b.y/=r
 for(let p of s.pillars)push(b,p,p.r+.33)}
 push(bs[0],bs[1],.66,.5);push(bs[1],bs[0],.66)
 }
 bs.forEach((b,i)=>{
 let c=ps[i],o=bs[1-i],bell=bo(o,-.33,0),side=Math.sin(ba(b,bell)-b.torso)
 b.hands.forEach((h,k)=>{
 let l=k?-1:1,g=!b.tired&&(k?c.y:c.x),a=k?c.b:c.a
 let shoulder=bo(b,0,.235*l),goal=g?bo(b,-.315,.07*l):a?bo(b,.81,.24*l):bo(b,.23,.34*l)
 if(a&&!g&&(Math.abs(bw(ba(b,o)-b.angle))<Math.PI*5/18&&bclear(b,o,s.pillars)||bd(h,bell)<.09)&&side*l>-.19&&Math.cos(ba(b,bell)-b.torso)>.12&&bd(shoulder,bell)<.88&&Math.cos(ba(o,b)-o.torso)<.13&&bclear(shoulder,bell,s.pillars,.03))goal=bell
 let step=Math.min(1,.13/(bd(h,goal)||1))
 h.x+=(goal.x-h.x)*step;h.y+=(goal.y-h.y)*step
 for(let p of s.pillars)push(h,p,p.r+.03)
 h.mode=g?'guard':a?'reach':'free'
 if(goal===bell&&bd(h,bell)<.09)h.mode='grip'
 })
 })
 bs.forEach((b,i)=>{
 let o=bs[1-i],bell=bo(o,-.33,0),guards=o.hands.filter(h=>h.mode==='guard'&&bd(h,bell)<.14).length
 let grip=b.hands.some(h=>h.mode==='grip')
 b.tug=grip&&guards<2?b.tug+(guards?.5:1):Math.max(0,b.tug-1)
 if(b.tug>=7){b.tug=7;s.win+=i+1}
 })
 s.time++
}
function demo(v,m){
 let h=v.hero,o=v.other,t=m.t=(m.t||0)+1
 if(!m.side)m.side=1
 if(m.delay&&t%m.delay&&m.last)return m.last
 if(o){m.mark={x:o.x,y:o.y};m.seen=t}
 let recent=m.mark&&t-m.seen<48,goal=o||(recent?m.mark:{x:0,y:0}),d=bd(h,goal),a=ba(h,goal)
 let head=o||recent&&d>.6?a:h.angle+.18*(m.delay||1)*m.side
 let move=a,guard=false,reach=false
 if(o){
 let exposed=Math.cos(ba(o,h)-o.torso),threat=Math.cos(a-h.torso)
 if(d<2.7){
 let side=m.side*(Math.sin(t/(m.delay?39:55)+(m.phase||0))>0?1:-1)
 if(exposed<.55)side=Math.sin(ba(o,h)-o.torso)>0?-1:1
 move=a+side*(exposed<-.42?.12:d<1.05?1.39:d<1.7?.94:.48)
 if(exposed<-.3)move=ba(h,o.bell)
 if(threat<.15&&exposed>.3)move=a+Math.PI
 guard=threat<.46&&d<1.32&&exposed>.05
 reach=d<1.6
 }
 }else{
 guard=v.contact||v.meters[2].value>0
 if(v.contact){move=h.torso;head=h.torso+Math.PI*.97*m.side}
 if(!recent&&d<1){move=t*.034+(m.phase||0);head=a}
 }
 for(let p of v.pillars){
 let delta=bw(ba(h,p)-move),r=bd(h,p)
 if(r<p.r+1.5&&Math.abs(delta)<1.5&&r<d+.5){
 let off=Math.asin(Math.min(1,(p.r+.42)/r))
 if(Math.abs(delta)<off)move=ba(h,p)+(delta>0?-1:1)*off
 }}
 return m.last={lx:Math.cos(move),ly:Math.sin(move),rx:Math.cos(head),ry:Math.sin(head),a:reach,b:reach,x:guard,y:guard}
}

// Live mission. World events and player position drive the radio, targeting and encounters.
const touching=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches;
let setPanel=()=>{};
const keys=new Set(),pads=new Map()
let run=null,mode='home',paused=false,musicOn=true,filmTime=0,homeTime=0,stickX=0,stickY=0,fireHeld=false
function newRun(){
 resetKeys();mode='play';paused=false
 run=mission.newRun()
 setPanel();scoreAt(10)
}
function update(dt,input){
 const phase=run.phase
 mission.update(dt,input)
 if(mission.mode!==mode){
   mode=mission.mode
   if(mode==='victory'){filmTime=67;scoreAt(67)}
   else score.pause()
   setPanel()
 }else if(phase!==run.phase){
   if(run.phase===4)scoreAt(38)
   if(run.phase===5)scoreAt(58)
 }
}
function controls(){
 const p=(navigator.getGamepads?.()||[])[0],b=i=>!!p?.buttons[i]?.pressed,d=i=>Math.abs(p?.axes[i]||0)>.16?p.axes[i]:0
 let k=(x,y)=>Number(keys.has(x)||keys.has(y))
 return {x:clamp(k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')+d(0)+stickX,-1,1),
  z:clamp(k('KeyS','ArrowDown')-k('KeyW','ArrowUp')+d(1)+stickY,-1,1),fire:k('Space','KeyJ')||b(7)||fireHeld,boost:k('ShiftLeft','ShiftRight')||b(0)||keys.has('boost')}
}
function live(){
 const s=run,t=s.time,p=s.p,goal=playerDest()
 beginScene(t)
 let x=sin(s.view),z=cos(s.view)
 const from=relative(p,x*18+z*3.8,9.4+s.engine*1.6,z*18-x*3.8);from.y=max(from.y,ground(from.x,from.z)+4)
 let focus=relative(p,-x*15,5.2,-z*15)
 if(s.target)focus.lerp(s.target.pos,.29)
 focus.y=max(focus.y,ground(focus.x,focus.z)+4)
 lens(from,focus,46+s.engine*6,.018*clamp(s.v.x/15,-1,1)+.009*s.flash*sin(67*t))
 chassis(hero,p,s.angle,t,s.v.length(),0)
 let cphase=s.phase>=4?ease(t-s.born,0,5):0
 let cpos=fromGround([-43,252],[14,171],s.phase>0?1:clamp((249-p.z)/76),.16)
 if(s.phase>=4){
  cpos=fromGround([14,171],[97,-110],cphase,3+30*sin(PI*cphase))
  if(s.phase===5)cpos=fromGround([97,-110],[-16,112],ease(s.age,0,6.5),2)
 }
 chassis(cole,cpos,cphase>0?-1.6:-.55,t,s.phase>=4?28:s.phase===0?s.v.length():0,0)
 if(s.phase===4&&s.age<5)setDrone(1,relative(cpos,12,5,-20),-PI/2,t)
 if(s.phase<3)s.mobs.forEach((m,j)=>{if(m.hp>0)setDrone(j,m.pos,face(m.pos,p),t)})
 if([0,3].includes(s.phase)){waypoint(goal,t);flash(relative(goal,0,9,0),cold,6);if(s.scan>0)ring(goal,s.scan*17,0xffdd66,1)}
 if(s.phase===4){
   chassis(rhino,s.boss,face(s.boss,p),t,0)
   let u=s.cycle;rhino.pose(s.boss,face(s.boss,p),'land',2*ease(u,2.1,2.66)+3*ease(u,5.1,5.86))
   if(s.warning){ring(s.warning,12.8,signal,.75);flash(rhino.muzzle('backR'),signal,13,1.7)}
 }
 if(s.phase===5)lightEngines(min(s.burn,7.1))
 for(let e of s.impacts)boom(e.p,t-e.at,e.k)
 for(let v of s.shots)ray(hero.muzzle(),v.p,cold,s.phase===4?2.3:1.03)
 for(let a of s.shells){
  let u=(t-a.start)/a.life,v=cross(a.from,a.to,u);v.y+=sin(PI*u)*(a.heavy?14:2)
  flash(v,hot,a.heavy?17:7,2.9);beam(v,cross(a.from,a.to,max(0,u-.06)).add(V(0,sin(PI*max(0,u-.06))*(a.heavy?14:2),0)),signal,.16)
  ring(a.to,a.heavy?12.8:5.87,hot,.61+.36*sin(24*t))
 }
 present("play");paint(mission.notice,t,false);instruments()
}
function instruments(){
 const s=run,c=ctx,L=620*cam.aspect,R=L-33,t=s.time,mid=L*.5
 const close=L<850
 if(s.flash>0){
  c.strokeStyle='rgba(255,76,41,'+s.flash+')';c.lineWidth=19;c.strokeRect(0,0,L,620)
 }
 const target=s.target?.pos||playerDest()
 const aim=target||site(0,0)
 const distance=Math.round(s.p.distanceTo(aim))
 const xx=relative(aim,0,s.target?0:4,0).project(cam)
 const px=mid*(xx.x+1),py=(1-xx.y)*310
 const x=clamp(px,42,L-42),y=clamp(py,109,410),on=x===px&&y===py
 const color=s.target?amber:ice
 function drawTag(v){c.strokeStyle=color;c.lineWidth=1.8;c.beginPath();c.moveTo(v,-4);c.lineTo(v+6,0);c.lineTo(v,4);c.stroke()}
 function label(str,x,y,h,col=linen,align='left',spacing=.8){
  c.save();c.shadowColor='rgba(2,4,7,.99)';c.shadowBlur=5;c.shadowOffsetY=1;text2(c,str,x,y,h,col,align,680,spacing);c.restore()
 }
 if(target){
  c.save();c.translate(x,y);c.strokeStyle=color;c.lineWidth=2;c.shadowColor='#040612';c.shadowBlur=5
  if(!on){c.rotate(atan2(py-y,px-x));drawTag(0)}
  else if(s.target){
    for(let u=0;u<4;u++){
     c.beginPath();c.moveTo(-10,-20);c.lineTo(-20,-20);c.lineTo(-20,-10);c.stroke();c.rotate(PI*.5)
    }
    if(s.hitGlow>0){c.strokeStyle='#fff';c.beginPath();c.moveTo(-6,-6);c.lineTo(6,6);c.moveTo(6,-6);c.lineTo(-6,6);c.stroke()}
  }else{c.beginPath();c.moveTo(0,-13);c.lineTo(11,0);c.lineTo(0,13);c.lineTo(-11,0);c.closePath();c.stroke()}
  c.restore();label(distance+' M',x,y-27,14,color,'center')
 }
 if(s.warning||s.shells.some(x=>x.heavy))label('BOOST SIDEWAYS',mid,143,18,'#ffd179','center',3)
 let sub=s.phase===0||s.phase===3?(distance<=20?'Stop and hold position  ·  '+Math.round(s.scan*100)+'%':'Move to the blue marker and stop'):s.phase===1?'Keep moving forward':s.phase===2?'Hold to fire  /  '+s.mobs.filter(a=>a.hp>0).length+' drones left':s.phase===4?(s.cycle>=2.25&&s.cycle<=5.58?'Armour open  /  Fire cutter':'Keep moving  /  Wait for the brace'):'Boost back to the ridge'
 c.save()
 let fill=c.createLinearGradient(0,0,0,112);fill.addColorStop(0,'#040916da');fill.addColorStop(1,'#04091600');c.fillStyle=fill;c.fillRect(0,0,L,112)
 label('0'+(s.phase+1)+' / 06     '+recipe.title.toUpperCase(),29,34,12,amber,'left',2)
 label(missions[s.phase],28,62,23,linen,'left',.1)
 label(sub,29,85,15,ice,'left',.1)
 if(s.phase===4){let w=close?146:286;let bx=close?L-w-30:mid-w/2
 label('RHINO   /   '+Math.ceil(100*s.ap/recipe.rhinoArmour)+'%',bx+w/2,68,14,amber,'center')
 c.fillStyle='#12121b';c.fillRect(bx,78,w,4);c.fillStyle='#ff763b';c.fillRect(bx,78,w*s.ap/recipe.rhinoArmour,4)}
 let bar=(name,v,x,y,w,c1)=>{
  label(name,x,y,12,c1,'left',1.5);c.fillStyle='#151925ce';c.fillRect(x,y+7,w,6);c.fillStyle=c1;c.fillRect(x,y+7,w*v,5)
 }
 const tr=touching?165:28
 if(L>900||!touching){
  bar('HULL   '+Math.ceil(s.hp),s.hp/100,tr,558,141,s.hp<35?'#ff673d':linen)
  bar('BOOST',s.boost,tr,588,141,ice)
  bar(s.over>0?'COOLING':'CUTTER',1-s.heat,L-tr-141,588,141,s.over>0?'#ff6944':amber)
  label(Math.round(s.v.length())+' M/S',L-tr,559,15,linen,'right',1)
 }else{
  label('HULL  '+Math.ceil(s.hp)+'    BOOST  '+Math.round(100*s.boost)+'    CUTTER  '+Math.round(100*(1-s.heat)),mid,587,14,linen,'center')
 }
 if(!touching&&L>780)label('WASD   MOVE      SHIFT   BOOST      SPACE   FIRE      ESC   PAUSE',mid,597,12,'#e2e1dd','center',1)
 c.restore()
}
function resetKeys(){keys.clear();fireHeld=false;stickX=stickY=0;pads.clear()}

import {planarRate,resourceMargin} from '../../../world/level/motion.mjs'
import {heightField} from '../../../world/height-field.mjs'
// The browser, Visit and the checks run this exact simulation. It has no renderer or wall clock.
export function createMission(T,grid,relief,recipe) {
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
  const {sin,cos,exp,sqrt,hypot,min,max,abs,floor,atan2,PI,pow}=Math, tau=2*PI,
  clamp=(a,lo=0,hi=1)=>min(hi,max(lo,a)),mix=(a,b,f)=>a+(b-a)*f,smooth=t=>(t=clamp(t),t*t*(3-2*t)),ease=(t,a,b)=>smooth((t-a)/(b-a)),seg=(t,a,b)=>clamp((t-a)/(b-a))
  const base=heightField(grid,{width:385,depth:385,x:-1536,z:-1536,step:8,divisor:32})
  const detail=heightField(relief,{width:257,depth:545,x:-128,z:-224,divisor:256})
  function ground(x,z){
    // Preserve the original east and south clamp on the outer asteroid.
    return detail.contains(x,z)?detail.height(x,z):base.height(min(x,1535.9992),min(z,1535.9992))
  }
  const site=(x,z,a=0)=>V(x,ground(x,z)+a,z),cell=(x,z)=>site(x,z,3.9)
  function patrol(i,t){
   let u=ease(t,30+i*.23,36+i)
   let a=[-36,13,54][i],b=[-13,7,-2][i],z=[38,16,35][i]
   return V(mix(a,b,u)+sin(t*1.17+i*3)*9,21+i*3+sin(t*1.4+i)*2.75-u*9,mix(z,[-5,-34,-51][i],u))
  }
  function face(a,b){return atan2(a.x-b.x,a.z-b.z)}
  function relative(p,x,y,z){return p.clone().add(V(x,y,z))}
  const masts=[[-48,265,20],[35,162,14],[20,-110,26]]
  const obstacles=masts.map(([x,z])=>site(x,z))
  // Fractions of a full generator. The instruments and movement read the
  // same rates. A partially spent generator remains usable until exhausted.
  const generator=Object.freeze({draw:.29,charge:.23,empty:.001,restart:.24})
  let run=null,mode='home',notice=null
  const missions=['Link Cole to the relay','Cross the rim','Break the patrol','Survey the ore body','Clear the anchor pads','Return to cover']
  const delta2=(p,q)=>hypot(p.x-q.x,p.z-q.z)
  const playerDest=()=>[site(24,168),site(11,107),run.enemy,site(12,-98),run.boss,site(-3,110)][run.phase]
  function comm(person,line,seconds=4.4){
   notice=[run.time,run.time+seconds,person,line]
  }
  function newRun(){
   mode='play';notice=null
   run={p:site(-32,251,.12),v:V(),hp:100,heat:0,over:0,phase:0,age:0,time:0,angle:-.36,view:-.26,scan:0,boost:1,roll:0,engine:0,flash:0,
    mobs:[0,1,2].map(i=>({pos:patrol(i,29),hp:recipe.droneHull,ready:2.35+i*.85})),shells:[],impacts:[],shots:[],reload:0,boss:site(1,-161),ap:recipe.rhinoArmour,warning:null,cycle:0,hitTime:0,enemy:null,at:0,returnT:0,relay:0,course:[],ageTalk:false}
   comm('IRON ROSE','Eleven days to impact. Help Cole steer this rock clear of Bloomquarry.',6)
   return run
  }
  function promote(){
   const s=run;s.phase++;s.age=0;s.scan=0;s.ageTalk=false
   s.shots=[];s.shells=[]
   if(s.phase===1){s.relay=s.time;comm('COLE','My daughter just got home from the yard. Let’s keep it quiet.')}
   if(s.phase===2){s.at=s.time;comm('VANGUARD','Movement beyond the ridge.',1.7)}
   if(s.phase===3){s.hp=Math.min(s.hp+25,100);comm('COLE','Bring her to a stop by the amber tower. I need a core reading.');s.enemy=null}
   if(s.phase===4){s.born=s.time;s.hp=Math.min(s.hp+42,100);s.over=s.heat=0;comm('COLE','Platinum. That’ll hold. I’ll draw the escort away. Take the Rhino.')}
   if(s.phase===5){s.burn=0;s.v.set(0,0,0);s.returnP=s.p.clone();comm('IRON ROSE','Candles inbound. Get back behind the ridge.')}
  }
  function visible(a,b){
   for(let i=1;i<20;i++){
    let t=i/20
    if(ground(mix(a.x,b.x,t),mix(a.z,b.z,t))+.42>mix(a.y,b.y,t))return false
   }
   return true
  }
  function damage(n){
   let s=run;s.hp=Math.max(s.hp-n,0);s.hitTime=s.time;s.flash=.84
   if(s.hp===0){mode='lost'}
  }
  function impact(p,k){run.impacts.push({p:p.clone(),k,at:run.time})}
  function hostile(from,to,length,heavy=false){
   let s=run
   s.shells.push({from:from.clone(),to:to.clone(),life:length,start:s.time,heavy})
  }
  function update(dt,i){
   if(mode!=='play')return
   if(!(dt>0&&dt<=.151)||!Number.isFinite(i.x)||!Number.isFinite(i.z))throw Error('Invalid pilot step')
   const s=run,p=s.p,vel=s.v
   s.time+=dt;s.age+=dt;s.reload-=dt;s.flash=max(0,s.flash-dt*1.9)
   s.hitGlow=max(0,(s.hitGlow||0)-dt*4)
   if(s.over>0)s.over-=dt
   const boost=i.boost&&s.boost>0&&(i.x||i.z)&&!s.empty
   s.boost=clamp(s.boost+(boost?-generator.draw:generator.charge)*dt)
   if(s.boost<=generator.empty)s.empty=true
   if(resourceMargin(s.boost,generator.restart,{strict:true}).ready)s.empty=false
   if((s.phase===0||s.phase===1||s.phase===3||s.phase===5)&&i.z<-.4&&abs(i.x)<.12){
     let a=playerDest()
     if((s.phase===5?1:-1)*(a.z-p.z)>0)i={...i,x:clamp((a.x-p.x)/max(11,abs(a.z-p.z)),-1,1)*(s.phase===5?-1:1)}
   }
   const speed=planarRate(i.x,i.z,(s.phase===5?-1:1)*(boost?recipe.boostSpeed:14))
   const r=1-exp(-dt*7.3)
   vel.x=mix(vel.x,speed.x,r);vel.z=mix(vel.z,speed.z,r)
   p.x=clamp(p.x+vel.x*dt,-75,75);p.z=clamp(p.z+vel.z*dt,s.phase<2?58:-125,283)
   // Keep solid survey masts and the heavy out of the player's path.
   for(const anchor of [...obstacles,...(s.phase===4?[s.boss]:[])]){
    let d=delta2(p,anchor),r=anchor===s.boss?13:6.3
    if(d<r){p.x=anchor.x+(p.x-anchor.x)*r/(d||1);p.z=anchor.z+(p.z-anchor.z)*r/(d||1)}
   }
   s.engine=mix(s.engine,boost?1:0,r);p.y=ground(p.x,p.z)+.14+.74*s.engine
   if(notice&&s.time>notice[1])notice=null
   if(s.phase===0||s.phase===3){
    const d=delta2(p,playerDest())
    if(d<19&&vel.length()<9)s.scan+=dt/(s.phase?recipe.coreSeconds:1.28)
    else if(d>24)s.scan=max(0,s.scan-dt)
    if(s.scan>=1)promote()
   }else if(s.phase===1&&p.z<=116&&visible(relative(p,0,6,0),s.mobs[1].pos))promote()
   else if(s.phase===5){
    if(p.z>=106){s.returnT+=dt;if(s.returnT>.33){mode='victory';return}}
   }
   const active=s.phase===2||s.phase===4
   let target=null
   if(s.phase===2){
    if(s.age>1.75&&!s.ageTalk){comm('COLE','Rock Hydra drones. Keep moving when they fire.',3.8);s.ageTalk=true}
    for(let [index,m] of s.mobs.entries()){
     if(m.hp<=0)continue
     let u=s.age+index*2,where=V((index-1)*30+sin(u*1.3)*15,15+sin(u*1.56)*4,clamp(p.z-45,-70,49)+cos(u*.85)*16)
     m.pos.lerp(where,1-exp(-dt*1.1))
     m.pos.y=max(ground(m.pos.x,m.pos.z)+8,m.pos.y)
     if(visible(relative(p,0,4,0),m.pos)&&(!target||p.distanceTo(m.pos)<p.distanceTo(target.pos)))target=m
     if(s.age>m.ready){
       if(visible(m.pos,relative(p,0,3,0)))hostile(m.pos,p.clone().addScaledVector(vel,.115),.92)
       m.ready=s.age+3.04+(index*.39)
     }
    }
    if(s.mobs.every(m=>m.hp<=0))promote()
   }
   if(s.phase===4){
    s.cycle=s.age%6.3
    s.boss=site(1+sin((s.age-s.cycle)*.4)*10*ease(s.cycle,0,1.9)+(s.prevX||0)*(1-ease(s.cycle,0,1.9)),-162+18*ease(s.age,0,2))
    if(s.cycle>4.5)s.prevX=s.boss.x-1
    target={pos:relative(s.boss,0,6,0),boss:true}
    if(s.cycle>2.25&&s.cycle<=4.04&&!s.warning){s.warning=p.clone();if(!s.ageTalk&&s.age>5)comm('COLE','When he braces to fire, hit him with the cutter.');s.ageTalk=true}
    if(s.cycle>4.04&&s.warning){hostile(relative(s.boss,0,10,0),s.warning,.94,true);s.warning=null}
    if(s.cycle>=5.95)s.ageTalk=false
   }
   if(s.phase===2&&target)s.enemy=target.pos
   if(s.phase===5){s.burn=s.age;if(!s.ageTalk&&s.age>6.2){comm('COLE','Back across the ridge. Push forward and boost.');s.ageTalk=true}}
   s.target=target
   if(target&&i.fire&&s.reload<=0&&s.over<=0){
    s.reload=.118;s.heat+=.057;s.hitGlow=1
    const beamTo=target.pos.clone();s.shots.push({p:beamTo,at:s.time})
    if(target.boss){
     s.ap-=s.cycle>=2.25&&s.cycle<5.58?1.89:.18
     if(s.ap<=0){impact(beamTo,2.1);s.target=null;promote()}
    }else{
     target.hp--;if(target.hp<=0)impact(beamTo,1)
    }
    if(s.heat>=1){s.over=1.43;s.heat=1}
   }else if(!i.fire||s.over>0||!active||!target)s.heat=clamp(s.heat-dt*(s.over>0?.64:.39))
   s.shells=s.shells.filter(a=>{
    if(s.time<a.start+a.life)return true
    impact(a.to,a.heavy?1.35:.51)
    if(delta2(p,a.to)<(a.heavy?12.8:5.87))damage(a.heavy?recipe.mortarDamage:14)
    return false
   })
   s.impacts=s.impacts.filter(e=>s.time-e.at<3.6);s.shots=s.shots.filter(e=>s.time-e.at<.09)
   let yaw=target?face(p,target.pos):vel.length()>1.4?atan2(-vel.x,-vel.z):s.phase===5?PI:0
   s.angle+=atan2(sin(yaw-s.angle),cos(yaw-s.angle))*(1-exp(-11*dt))
   let desire=target?clamp(yaw,-1.34,1.34):s.phase===5?-PI:0
   s.view+=atan2(sin(desire-s.view),cos(desire-s.view))*(1-exp(-dt*3.4))
  }

  function capture() {
   if(mode!=='play')throw Error('Start a mission before saving a visit')
   const target=run.mobs.indexOf(run.target)
   const enemy=run.mobs.findIndex(m=>m.pos===run.enemy)
   return JSON.parse(JSON.stringify({clock:run.time,rules:recipe,state:{run,notice,target,enemy}}))
  }
  function restore(visit) {
   const same=visit?.rules&&Object.keys(recipe).every(k=>visit.rules[k]===recipe[k])
   if(!same||!visit?.state?.run||visit.clock!==visit.state.run.time)throw Error('Different Survey recipe or clock')
   const v=JSON.parse(JSON.stringify(visit.state),(k,p)=>
     p&&typeof p==='object'&&Object.keys(p).length===3&&[p.x,p.y,p.z].every(Number.isFinite)?V(p.x,p.y,p.z):p)
   const s=v.run
   if(!(s.p?.isVector3&&s.v?.isVector3&&s.mobs?.length===3&&s.mobs.every(m=>m.pos?.isVector3))||
      !Number.isInteger(s.phase)||s.phase<0||s.phase>=missions.length||!(s.hp>0&&s.hp<=100)||
      ![v.target,v.enemy].every(i=>Number.isInteger(i)&&i>=-1&&i<3))throw Error('Invalid Survey visit')
   if(v.target>=0)s.target=s.mobs[v.target]
   if(v.enemy>=0)s.enemy=s.mobs[v.enemy].pos
   mode='play';notice=v.notice;run=s
   return s
  }
  return {newRun,update,capture,restore,generator,ground,detail,site,cell,masts,missions,patrol,playerDest,visible,
    get run(){return run},get mode(){return mode},get notice(){return notice}}
}

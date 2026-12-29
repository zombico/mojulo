import {step14} from './step.mjs';import {ground12} from './ground.mjs'
// Independent tracks in anatomical millimetres and degrees. Stateless sampling.
export function performance08(cfg){
 const {clip,t}=cfg,S=(a,b,t)=>{let u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
 const pulse=(a,b,c,d,delay=0)=>S(a,b,t-delay)-S(c,d,t-delay)
 const eye=pulse(.19,.42,2.61,2.96),head=pulse(.36,1.48,2.79,4.09)
 const r=pulse(.52,1.96,2.66,4.26),p=pulse(.25,1.58,2.5,4.04)
 const glide=pulse(.32,1.77,2.61,4.13),slower=pulse(.82,2.11,2.83,4.32)
 const blink=x=>pulse(x,x+.062,x+.096,x+.214)
 const breath=(.5-.5*Math.cos(t*Math.PI*2/4.4))*cfg.breath
 let chest=0,pelvis=0,flex=0,lean=0,tilt=0,tip=0,dx=0,dy=0,dip=0,push=0,brace=0,load=0
 const walk=['first','long','diagonal','soft'].includes(clip)?step14(cfg):null
 let action13=null
 let yaw=0,nod=0,roll=0,focus=0,inhale=breath,squash=0
 const study=['twist','bend','spiral'].includes(clip)
 const wave=Math.sin(2*Math.PI*t/4.4)
 const pelvic=['squat','shift','drive'].includes(clip)
 const amp=cfg.depth11??1,gate=cfg.version==='fixed'?0:cfg.pivot??1
 const squat=(.5-.5*Math.cos(t*2*Math.PI/4.4))*amp
 const str=wave*amp
 const legs=[-1,1].map(side=>({side,load:.5,flex:0,abduct:2,yaw:0}))
 if(walk){
  ;({chest,pelvis,tip,tilt,lean,flex,dx,dy,dip}=walk.posture)
  roll=-lean*.46;nod=-flex*.44;inhale=breath*.32
 }else if(['push','calf','roll','cut'].includes(clip)){
  const sign=cfg.mirror?-1:1
  const preload=pulse(.06,.94,1.05,2.26),settle=pulse(2.58,3.42,3.45,4.4)
  const press=pulse(.32,1.38,2.48,3.96),go=pulse(.92,2.36,2.57,4.22)
  const release=pulse(1.02,2.35,2.55,3.64)
  const bend=preload+.68*settle
  action13={load:press,release,sign}
  if(clip==='calf'){
   dip=24*bend;dy=14*press;flex=3*bend;tip=2*bend
  }else if(clip==='cut'){
   dx=sign*(86*go-47*bend);dip=67*bend+49*go
   dy=18*go;tilt=-sign*(4*bend-3*go);lean=sign*(9*go-4*bend)
   tip=6*bend;flex=11*bend+6*go;chest=sign*11*go;pelvis=-sign*9*go
  }else{
   const long=clip==='roll'
   dy=(long?152:116)*go-26*bend;dx=sign*(36*go-18*bend)
   dip=85*bend+49*go;tip=8*bend+3*go;flex=16*bend+10*go
   tilt=sign*3*go;pelvis=sign*(10*go-4*bend);chest=-sign*12*go
   nod=-8*bend-4*go;push=go*.52;brace=.4*preload
  }
  inhale=.22*bend;load=press*.54
 }else if(clip==='rise'){inhale=0}
 else if(pelvic){
  const stance=cfg.stance??1
  if(clip==='squat'){
   tip=12*gate*squat;flex=23*squat;dip=138*squat;dy=-91*squat;inhale=.3*squat;squash=7*squat;nod=-10*squat
   for(const leg of legs){leg.flex=46*squat;leg.abduct=stance*(3+10*squat);leg.yaw=leg.side*10*stance*squat;leg.load=.5+.44*squat}
  }else if(clip==='shift'){
   tilt=-10*gate*str;lean=6*str;dx=62*str;dip=12*str*str;pelvis=5*gate*str;chest=-6*str;roll=-4*str;inhale=0
   for(const leg of legs){leg.abduct=stance*6-9*leg.side*str;leg.flex=11*Math.max(0,-leg.side*str);leg.load=.5+.48*leg.side*str}
  }else{
   pelvis=24*str*gate;chest=-13*str;tip=6*gate*str*str;flex=13*str*str;tilt=-5*str*gate;lean=4*str;dx=32*str;dy=-31*str*str;dip=64*str*str;inhale=0;yaw=-25*str
   for(const leg of legs){leg.flex=17*str*str+21*leg.side*str;leg.abduct=stance*(5+4*str*str);leg.yaw=8*str;leg.load=.5+.42*leg.side*str}
  }
 }else if(study){
  const twist=clip==='bend'?0:wave*(cfg.turnAmount??32)
  const bend=clip==='twist'?0:wave*(cfg.bendAmount??15)
  chest=twist*.68;pelvis=-twist*.32;lean=bend*.75;tilt=-bend*.25
  dx=-1.7*bend;dy=0;squash=.018*bend*bend;inhale=0
  yaw=.85*chest;roll=-lean*.3
 }else if(clip==='sweep'){inhale=0}
 else if(clip==='breath'){
  chest=1.8*r;pelvis=-1.2*p;flex=-1.2*inhale;tip=.8*p;nod=-1.8*inhale;roll=-.8*r;yaw=3*head;focus=4*eye
 }else if(clip==='turn'){
  chest=33*r;pelvis=6*slower;flex=-2*r;lean=4*r;tilt=-2*p;dx=-12*p
  yaw=67*head-4*slower;nod=-5*glide;roll=-3*glide;focus=16*eye-11*head;inhale*=.56
 }else if(clip==='reach'){
  chest=28*r;pelvis=-6*p;flex=10*r;lean=7*r;tilt=-3*p;dx=23*p;dy=-14*p;dip=11*p;squash=6*r
  push=pulse(.54,2.08,2.55,4.17);yaw=39*head;nod=7*glide;roll=4*glide;focus=12*eye-7*head;inhale*=.59
 }else if(clip==='brace'){
  brace=pulse(.32,1.55,2.79,4.16)
  chest=-24*glide;pelvis=10*p;flex=8*r;lean=-6*r;tilt=3*p;dx=-31*p;dy=-16*p;dip=28*p;squash=10*r
  yaw=4*head;nod=7*glide;roll=-3*r;focus=-6*eye;inhale*=.35
 }else{
  load=glide;chest=12*r;pelvis=-9*p;flex=15*r;lean=-8*r;tilt=4*p;tip=7*p;dx=-36*p;dy=-44*p;dip=66*glide;squash=13*r
  yaw=19*head;nod=5*glide;roll=3*r;focus=7*eye;inhale*=.53
 }
 chest+=cfg.ribs;pelvis+=cfg.hips
 if(cfg.lock){pelvis=chest;tilt=lean;tip=flex;squash=0}
 if(!pelvic)for(const leg of legs){
  leg.flex=load*26+brace*(11+leg.side*8)
  leg.abduct=3+load*7+brace*5
  leg.yaw=.66*pelvis
 }
 const body={legs,action13,walk,open:walk?7:action13||pelvic||clip==='rise'?15:study?29:0,chest,pelvis,flex,lean,tip,tilt,dx,dy,dip,push,brace,load,inhale,squash}
 ground12(body,cfg)
 const c=center08(body,0)
 Object.assign(body,{neck:(yaw-chest)*.042,clavicle:chest*.13+8*push-5*brace,reach:c[0],surge:c[1],rise:c[2],expand:4.8*inhale})
 const h={head:[-yaw-.27*cfg.ribs,nod,roll],gaze:[-focus,2*r+2*brace],stage:t<.2?'Start':t<1.94?'Move':t<2.58?'Hold':t<4.15?'Release':'Rest',
 state:{AU45:blink(2.89)+blink(.09)*.65,AU7:.09+.22*load+.25*brace+.09*push,AU4:.3*brace+.19*push+.14*load,AU1:.08*head,AU12R:.04*head,AU25:.05*inhale,AU24:.13*brace}}
 return {body,h}
}
// Integrate a smooth tangent field along the spine. The angular interpolation
// also moves the centre of each section, so bending does not shear the ribs.
export function center08(m,d){
 const r=Math.PI/180,span=265,u=Math.max(0,Math.min(1,(620-d)/span)),high=Math.max(0,355-d),low=Math.min(0,620-d)
 const a=span*(u*u*u-.5*u*u*u*u)+high,b=620-d-a
 const arch=1.12*m.inhale
 return [m.dx+a*Math.sin(m.lean*r)+b*Math.sin(m.tilt*r),m.dy+a*Math.sin(m.flex*r)+b*Math.sin(m.tip*r),
 -m.dip-a*(1-Math.cos(m.lean*r)*Math.cos(m.flex*r))-b*(1-Math.cos(m.tilt*r)*Math.cos(m.tip*r))+u*u*(3-2*u)*(arch*2-m.squash)]
}

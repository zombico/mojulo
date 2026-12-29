// World time is measured in 60 Hz ticks. The renderer observes these decisions.
import {start,step,fence,echo} from 'fight'
import {advance} from 'motion'
export const names=['','The Toll Keeper','Reed in the Mist','The White Kite','Lord of the Red Heron']
export const spots={coil:[15.25,3.58],winch:[10.06,-13.5],kiln:[19.06,-6.46],merchant:[-2.62,8.67],herbalist:[-2.86,4.15],inn:[-6.83,-4],reed:[-13.34,-11.8],tide:[8.04,-6.5],gift:[-13.45,6.7],gate:[2,-17.85],bell:[6.34,-35.9],letter:[-9.85,-5.88]}
const {abs,min,max,hypot,atan2,cos,sin,PI}=Math
const clamp=(n,l,h)=>max(l,min(h,n)),turn=(a,b,n)=>a+clamp(atan2(sin(b-a),cos(b-a)),-n,n)
export const dist=(p,[x,z])=>hypot(p.x-x,p.z-z)
export function chapter(world,fx){
 let g,take
 const near=(id,d)=>dist(g.s.p,spots[id])<d
 function fresh(){
  g={s:start(),mode:'title',yaw:PI,pitch:0,clock:0,age:0,shake:0,flask:2,max:2,hush:0,pulse:0,bridge:0,cool:0,flags:{},foe:0,tip:'',timer:0,stops:0,deaths:0,parries:0,tea:0,dialog:null,streak:[],rank:0,order:[],next:'',dash:0,flash:0}
  g.s.p.z=1.94;g.s.p.roam=true;take=null
 }
 const tip=(msg,n=162)=>{g.tip=msg;g.timer=n}
 const ring=(f=328)=>fx({type:'bell',f})
 const resetBody=(x,z,yaw,hp)=>{
  g.s=start();Object.assign(g.s.p,{x,z,yaw,hp,roam:true});g.yaw=yaw;g.pitch=0;take=null;g.foe=0;g.dash=g.shake=g.flash=g.stops=g.hush=0
 }
 function checkpoint(x,z,yaw){g.check=[x,z,yaw]}
 function begin(){
  fresh();resetBody(0,12.75,PI,100);checkpoint(0,12.75,PI)
  speak('The south road','The last ferry is out in the fog. Without the temple bell, it will run aground. A company of swords has silenced the village.','Find the innkeeper')
 }
 function speak(name,line,action,after=''){g.dialog={name,line,action,after};g.mode='talk'}
 function resume(){
  if(g.mode==='title'||g.mode==='done')return begin()
  if(g.mode==='dead'){
   resetBody(...g.check,100);g.deaths++;g.cool=g.bridge=g.pulse=0;g.flask=g.max;g.timer=0
  }
  if(g.mode==='talk'&&g.dialog.after==='end'){g.mode='done';g.land=g.clock-360;return}
  g.mode='play';g.dialog=null
 }
 function objective(){
  const f=g.flags
  if(g.foe)return names[g.foe]
  if(!f[1])return 'Break through the toll'
  if(!f.inn)return 'Enter the inn and speak to Nao'
  if(g.s.p.x>8.3&&f.tide&&!f.span&&!f.forged)return f.coil?'Choose the winch or the forge':'Find the rope seller to the south'
  if(!f.reed&&!f.tide)return 'Find both chimes in either order'
  if(!f.reed)return 'Take the garden chime'
  if(!f.tide)return 'Cross to the river chime'
  if(!f[3])return 'Defeat the White Kite'
  if(!f.gate)return 'Open the shrine gate'
  if(!f.bell)return 'Wake the bell at the summit'
  if(!f[4])return 'Return and face the Red Heron'
  return 'Return to Nao at the inn'
 }
 function target(){
  const {flags:f,s:{p}}=g
  if(!f[1])return [0,5.3]
  if(!f.inn||f[4])return spots.inn
  if(p.x>8.3&&f.tide&&!f.span&&!f.forged)return !f.coil?spots.coil:dist(p,spots.winch)<dist(p,spots.kiln)?spots.winch:spots.kiln
  if(!f.reed&&!f.tide)return p.x>0?spots.tide:spots.reed
  if(!f.reed)return spots.reed
  if(!f.tide)return spots.tide
  if(!f.gate)return spots.gate
  if(!f.bell)return spots.bell
  return [1,-10]
 }
 function guard(){
  let {flags:f,s:{p},clock:t}=g
  if(!f[1])return [1,.2,5.4,0]
  if(p.x< -8.8&&!f[2]&&f.inn&&!f.reed)return [2,-13.33,-5.7+2.55*sin(t*.014),cos(t*.014)>0?0:PI]
  if(!f[3]&&f.tide&&f.reed)return [3,1.8,-14.9,0]
  if(f.bell&&!f[4])return [4,1.05,-9.4,PI]
  return [0,0,0,0]
 }
 function wall(x,z){
  if(world.blocked(x,z)||hypot(x+7.32,z+4.56)<.48)return true
  if(x< -10.75&&z< -17.9)return true
  if(z< -17.56&&!g.flags.gate)return true
  if(x>5.12&&x<8.26&&abs(z+13.5)<1.35&&!g.flags.span)return true
  if(x>8.26&&!g.flags.tide)return true
  if(x>4.67&&!g.flags.tide&&!g.bridge&&abs(z+6.5)<1.1)return true
  if(!g.flags[1]&&(z<4.3||x< -4.35))return true
  if(g.foe===2)return x> -12.13||z> -1.15||z< -11.1
  if(g.foe)return x< -2.98||x>4.24||z<[-20,2,-12,-16.1,-15.75][g.foe]||z>[0,13,0,-6.46,-3.6][g.foe]
  return false
 }
 function fight(n,x,z){
  const p=g.s.p
  if(n===2){p.x=clamp(p.x,-14.8,-12.15);p.z=clamp(p.z,-10.9,-1.3)}
  else{p.x=clamp(p.x,-2.86,4.08);if(n===3)p.z=clamp(p.z,-15.9,-6.6);if(n===4)p.z=clamp(p.z,-15.64,-3.72)}
  const yaw=atan2(x-p.x,z-p.z)
  resetBody(p.x,p.z,yaw,p.hp)
  g.foe=n;g.s.p.roam=false;g.s.p.ward=n===4&&!!g.flags.forged;g.cool=0;g.timer=0
  let hp=[0,34,51,68,102][n]
  Object.assign(g.s.e,{rank:n,x,z,yaw:yaw+PI,hp,maxHp:hp,rest:58})
  take=advance(g.s,null)
 }
 function finish(){
  const n=g.foe,{p}=g.s
  if(g.s.end==='loss'){g.mode='dead';return}
  g.flags[n]=true
  resetBody(p.x,p.z,n===4?0:PI,min(100,p.hp+24))
  if(n===1){checkpoint(0,3,PI);tip('The inn is on the left, beneath the indigo curtain.',252)}
  if(n===2)tip('The garden chime hangs at the north end of the lane.')
  if(n===3){checkpoint(1.9,-15.45,PI);tip('The path to the bell is clear.')}
  if(n===4){g.land=g.clock;checkpoint(1,-9,0);ring(139);speak('The last crossing','From the river comes the knock of a pole on stone. Someone has found the landing. Nao is waiting at the inn.','Go back to the inn')}
 }
 function interact(){
  const f=g.flags,p=g.s.p
  if(!f[1]&&near('merchant',1.55))return ['merchant','Ask the fruit seller']
  if(f[1]&&!f.herbs&&near('herbalist',1.58))return ['herbalist','Accept a cup of tea']
  if(f.tide&&!f.forged&&!f.span&&!f[4]){
   if(near('coil',1.73)&&!f.coil)return ['coil','Take Mika’s last coil']
   if(near('winch',2.15)&&p.x>8.25)return ['winch',f.coil?'Spend rope  /  Rebuild the crossing':'Talk to Toma']
   if(near('kiln',1.82))return ['kiln',f.coil?'Spend rope  /  Forge a ward':'Talk to Sumi']
  }
  if(near('letter',1.48)&&!f.letter&&p.x< -8)return ['letter','Read the folded note']
  if(near('inn',1.57)&&p.x< -5.18)return ['inn',!f.inn?'Speak to Nao':f[4]?'Tell Nao the news':'Rest at the inn']
  if(near('gift',1.6)&&!f.gift&&p.x< -11)return ['gift','Take the medicine pouch']
  if(near('reed',1.6)&&f.inn&&!f.reed&&p.x< -11)return ['reed','Lift the garden chime']
  if(near('tide',1.43)&&f.inn&&!f.tide)return ['tide','Lift the river chime']
  if(near('gate',2.2)&&f[3]&&!f.gate)return ['gate','Hang both chimes']
  if(near('bell',2.45)&&!f.bell)return ['bell','Listen to the temple bell']
  return null
 }
 function use(id){
  const f=g.flags
  if(id==='merchant')return speak('Ren  /  Fruit seller','He puts his whole weight behind the first blow. Hold your guard. When he falters, cut.','Approach the toll')
  if(id==='herbalist'){
   f.herbs=true;g.flask=g.max;g.s.p.hp=100;ring(445)
   return speak('Aya  /  Herbalist','Tea for the road. Look for the indigo curtain on the left. Nao keeps a tuning fork in the inn.','Health and tea restored')
  }
  if(id==='coil'){
   f.coil=true;ring(310)
   return speak('Mika  /  Rope seller','One coil left. Toma needs it at the northwest winch to get the porters home. Sumi needs it to lift the forge hammer on the east side. Give it to one of them.','Carry the coil')
  }
  if(id==='winch'){
   if(!f.coil)return speak('Toma  /  Boatwright','The porters need a crossing their loads can clear. Get a coil from Mika at the south end of the ward.','Find the rope seller')
   f.span=true;f.coil=false;g.sent=g.clock;g.yaw=-PI/2;g.s.p.yaw=g.yaw;ring(181)
   return speak('Toma  /  Boatwright','The north crossing is open. The porters can get home now. Follow them across for a short road to the shrine gate.','Watch the crossing')
  }
  if(id==='kiln'){
   if(!f.coil)return speak('Sumi  /  Bellfounder','A strike of my forge hammer will seal a ward against the Heron. Bring me rope from the south end of the market.','Find the rope seller')
   f.forged=true;f.coil=false;ring(513)
   return speak('Sumi  /  Bellfounder','I have pressed the bell’s crest into your breastplate. It will take the first hit from the Red Heron. The north crossing will have to wait.','Wear the ward')
  }
  if(id==='inn'){
   if(f[4]){speak('Nao  /  Ferryman’s daughter',f.gift?'Father heard the bell. And you found his medicine. When the sun comes up, he’ll take you across to the island.':'Father heard the bell. He brought every passenger home. At first light he’ll take you to the island.','Watch the river','end');return}
   g.flask=g.max;g.s.p.hp=100;checkpoint(-3.85,-4,PI/2)
   if(!f.inn){f.inn=true;ring();speak('Nao  /  Ferryman’s daughter','The Heron split the bell’s voice. One chime lies beyond the broken bridge. The other is behind the inn. Take my tuning fork. Its echo can hold up the planks and interrupt a sword.','Learn Echo  ·  F')}
   else tip('Tea restored  ·  Health restored')
  }
  if(id==='letter'){f.letter=true;speak('A note to Nao','I left my medicine under the red pine, south of the garden lantern. If I’m late, remember the prayer. River first. Then the garden. The mountain answers last.','Keep the note')}
  if(id==='gift'){f.gift=true;g.flask=++g.max;ring(515);speak('The ferryman’s pouch','Beneath a twist of waxed cloth, you find medicine for the crossing and a third flask of tea.','Carry three flasks')}
  if(id==='tide'||id==='reed'){
   f[id]=true;g.order.push(id);ring(id==='reed'?413:284);g.bridge=0
   if(id==='reed'&&!f[2])g.flags.spared=true
   speak(id==='reed'?'The garden chime':'The river chime',id==='reed'?'An engraving reads “Second, the reeds bow.” A white feather is caught in the cord.':'An engraving reads “First, the river stirs.” The planks hold. Go east for Lantern Ward and its rope seller, or cross back to finish the bell.',f.reed&&f.tide?'Meet the White Kite at the gate':'Seek the other chime')
  }
  if(id==='gate'){f.gate=true;ring(221);g.s.p.hp=100;g.flask=g.max;g.yaw=PI-.30;tip('Climb the fifty steps  ·  Tea restored')}
  if(id==='bell'){g.mode='puzzle';g.streak=[];g.wrong=false}
 }
 function choose(n){
  if(g.mode!=='puzzle')return
  ring([284,413,153][n])
  if(n!==g.streak.length){g.streak=[];g.wrong=true;return}
  g.wrong=false;g.streak.push(n)
  if(g.streak.length===3){
   g.flags.bell=true;g.yaw=-.30;g.s.p.yaw=g.yaw;g.s.p.hp=100;g.flask=g.max
   checkpoint(2,-17,0);speak('The mountain answers','Lanterns rise from the river. Below the gate, the red plumes of the Heron turn towards you. He has heard the bell too.','Descend to the village')
  }
 }
 function tick(i={}){
  if(g.mode!=='play')return
  const {s,flags:f}=g,{p,e}=s
  if(g.stops>0){g.stops--;return}
  g.clock++;g.timer=max(0,g.timer-1);g.flash*=.88;g.shake*=.77
  for(let k of ['pulse','cool','tea','dash'])if(g[k]>0)g[k]--
  if(g.bridge>0&&!--g.bridge&&!f.tide&&p.x>4.69&&abs(p.z+6.5)<1.11){p.x=4.24;p.z=-6.5;tip('The current swept you back. Echo again.')}
  let x=p.x,z=p.z,bx=e.x,bz=e.z
  if(i.heal&&p.hp>0&&p.hp<100&&g.flask&&!g.tea&&!s.end){p.hp=min(100,p.hp+48);g.flask--;g.tea=75;ring(590)}
  if(i.echo&&f.inn&&!g.cool&&!s.end){
   g.pulse=42;g.cool=g.foe?615:104;ring(314)
   if(g.foe){if(hypot(x-e.x,z-e.z)<4.75)echo(s);else tip('Echo fell short',76)}
   else if(!f.tide&&dist(p,[4.9,-6.5])<3){g.bridge=420;tip('Cross before the echo fades.',108)}
   else tip('The chimes answer.',58)
  }
  let dx=i.x||0,dz=i.z||0,m=max(1,hypot(dx,dz)),a=g.yaw
  let mx=(-cos(a)*dx+sin(a)*dz)/m,mz=(sin(a)*dx+cos(a)*dz)/m
  if(g.foe){
   fence(wall)
   if(!s.end)g.yaw=turn(a,atan2(e.x-x,e.z-z),.098)
   step(s,{...i,x:mx,z:mz})
   take=advance(s,take)
   for(const v of s.events){
    fx(v)
    if(['hit','parry','block'].includes(v.type)){g.shake=v.type==='hit'?.093:.053;g.stops=v.type==='hit'?5:3}
    if(v.type==='ward'){tip('The ward absorbed the blow',106);ring(641)}
    if(v.type==='hit'&&v.who==='p')g.flash=.96
    if(v.type==='parry'&&v.who==='p')g.parries++
   }
   if(s.end&&(s.end==='loss'?p:e).age>=69)return finish()
   e.gait=(e.gait||0)+hypot(e.x-bx,e.z-bz)*3.49
  }else{
   g.yaw+=i.turn||0;g.pitch=clamp(g.pitch+(i.pitch||0),-.75,.96)
   if(i.use){const it=interact();if(it)return use(it[0])}
   if(i.dodge&&!g.dash)g.dash=37
   const moving=hypot(mx,mz)>.05,pace=(g.dash>21?6.4:i.slow?1.24:3.12)/60
   if(moving){
    if(!wall(x+mx*pace,z))p.x+=mx*pace
    if(!wall(p.x,z+mz*pace))p.z+=mz*pace
    p.yaw=turn(p.yaw,atan2(mx,mz),.26)
   }
   p.act=hypot(p.x-x,p.z-z)>.003?'run':'idle';p.vx=mx;p.vz=mz;p.chant=g.pulse
   let [n,u,v,h]=guard()
   Object.assign(e,{rank:n,x:u,z:v,yaw:h,act:n===2?'run':'idle',vz:cos(h),gait:g.clock*.12})
   let d=dist(p,[u,v])
   if(n===1&&(p.z<8.97||d<3.7)||n===3&&p.x<4.2&&p.z< -11.1&&p.x> -4||n===4&&p.x<4.2&&p.z> -13.62&&p.x> -4) return fight(n,u,v)
   if(n===2&&p.x< -11.57&&d<3.6){
    g.hush=clamp(g.hush+(!i.slow&&moving?4:d<.88?1:-2),0,72)
    if(g.hush>=72)return fight(n,u,v)
   }else g.hush=0
  }
  const last=p.gait||0
  p.gait=last+3.49*hypot(p.x-x,p.z-z)
  if(Math.floor(last/PI)!==Math.floor(p.gait/PI)&&!i.slow)fx({type:'step'})
 }
 fresh()
 return {get g(){return g},get take(){return take},begin,resume,objective,target,interact,tick,choose,wall,restore(q){g=q;take=g.foe?advance(g.s,null):null}}
}

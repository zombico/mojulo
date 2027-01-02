// Each footprint belongs to the floor, the survey and movement.
// Rectangles use [centre x, centre z, width, depth].
export const halls=[
 ['The Salt Stair',0,22,12,11,'A copper medallion crackles underfoot. Stand on the sun and hold your ward through the bolt. The south stairs go back to the coast.'],
 ['Court of Two Tides',0,5,14,14,'Two cables run from the locked northern grille. Follow the amber cable west and the blue cable east, in either order. The blue font restores health.'],
 ['The Heliograph',-20,5,14,14,'Turn the two mirrors. Follow the beam from the west wall to the shell on the east wall. A narrow stair leads north.'],
 ['Bell Foundry',20,5,14,14,'The guards are bound to the bell. Fight on the bronze plate and catch the lightning to stun them. Once the guards fall, strike the bell with your sword.'],
 ['The Pearl Archive',-20,-13,12,12,'Walk onto the three shell mosaics in order of pearl count. The reliquary is in the northwest corner.'],
 ['The Gaoler’s Walk',0,-13,16,14,'The gaoler wears a coat of storm glass. Lure him near the sun and catch a strike with your ward. Cut while the glass is dark.'],
 ['Eye of the Storm',0,-35,22,22,'Follow the bright chain. Hold the ward on its brass plate when lightning falls. Guard or roll through the wave. When all three chains are dark, strike the amber knot below the drake.']
]
export const passages=[
 [0,14.25,4,4.5],[-10,5,6,4],[10,5,6,4],[-20,-4.5,3.8,5],[0,-4,4,4],[0,-22,5,4],[-11,-13,6,3.8]
]
export const slabs=[...halls.map(h=>h.slice(1,5)),...passages]
export const locks=[[0,15,0],[-20,-4,1],[0,-3.7,2],[0,-21.8,3],[-11,-13,4]]
export const pads=[[0,20],[20,5],[0,-13],[-6,-33],[6,-33],[0,-39]]
export const shells=[[-23,-10],[-17,-15],[-23,-13]]
export const obstacles=[[-20,8,1.13],[-20,2,1.13],[-3.8,7,1.19],[3.8,7,1.02],[-22,-15,1.08],[-16,-11,1.04],[-26,8,.84],[-14,2,.87],[20,0,1.26],[18.47,0,.62],[21.53,0,.62],[-24,-17.7,1.52],[-15,-17.7,1.54]]
export const glass=[[-20,8],[-20,2]]
export const doorOpen=(r,i)=>[r.live,r.west,r.east&&r.west,r.warden,r.pearl&&r.east][i]
export const reefHeight=(x,z)=>z>12?Math.min(1.18,(z-12)*.23):z< -2?Math.min(1.4,(-2-z)*.35)+(z< -20?Math.min(1.05,(-20-z)*.2625):0):0
export const inSlab=([x,z],[a,b,w,h],pad=0)=>Math.abs(x-a)<=w/2+pad&&Math.abs(z-b)<=h/2+pad
export const reefRoom=p=>slabs.slice(0,7).findIndex(a=>inSlab(p,a))
export function reefFloor(p,r){
 const [x,z]=p
 if(obstacles.some(([a,b,r])=>Math.hypot(x-a,z-b)<r))return false
 if(!slabs.some(a=>inSlab(p,a,.005)))return false
 if(locks.some(([a,b,i],n)=>!doorOpen(r,i)&&(n===4?Math.abs(x-a)<.48&&Math.abs(z-b)<2:Math.abs(z-b)<.48&&Math.abs(x-a)<2.1+(i===3?.52:0))))return false
 return true
}
export const reefTargets=[['exit',0,26,'Return to Storm Reef'],['font',-3.8,7,'Drink from the font'],['tablet',3.8,7,'Read the tide ledger'],['glass',-20,8,'Turn south mirror'],['glass',-20,2,'Turn north mirror'],['cache',-22,-15,'Open the reliquary'],['log',-16,-11,'Read the last entry'],['lift',0,-31,'Ride the current ashore']]
export const reefArmory=[['A',17,3,6],['B',23,4,6],['C',0,-16,13]]
const span=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function reefSeed(done=false){
 return {inside:false,live:done,west:done,east:done,warden:done,pearl:false,log:false,steps:0,mirrors:done?[1,1]:[0,0],seen:done?111:0,
  enemies:reefArmory.map(([id,x,z,hp])=>({id,p:[x,z],home:[x,z],hp:done?0:hp,max:hp,down:-200,delay:0,wind:0,run:0,a:0}))}
}
export function packReef(r){
 const {inside,live,west,east,warden,pearl,log,steps,mirrors,seen}=r
 return {inside,live,west,east,warden,pearl,log,steps,mirrors,seen,hp:r.enemies.map(e=>Math.max(0,e.hp))}
}
export function loadReef(data,ward,done,stage){
 const r=reefSeed()
 if(!data||!['inside','live','west','east','warden','pearl','log'].every(k=>typeof data[k]==='boolean')||
 !Number.isInteger(data.steps)||data.steps<0||data.steps>3||data.steps&&!data.west||data.pearl&&data.steps!==3||
 !Number.isInteger(data.seen)||data.seen<0||data.seen>127||!Array.isArray(data.mirrors)||data.mirrors.length!==2||
 !data.mirrors.every(n=>n===0||n===1)||!Array.isArray(data.hp)||data.hp.length!==3||
 !data.hp.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=r.enemies[i].max)||
 (!ward&&(data.inside||data.live))||(!data.live&&(data.west||data.east))||
 data.west!==data.mirrors.every(Boolean)||data.east&&data.hp.slice(0,2).some(Boolean)||
 (data.log||data.pearl)&&!data.west||data.warden!==(data.hp[2]===0)||
 data.warden&&!(data.west&&data.east)||(done||stage)&&!data.warden)throw Error('Invalid reef save')
 for(const k of Object.keys(r))if(k!=='enemies')r[k]=data[k]
 r.enemies.forEach((e,i)=>e.hp=data.hp[i])
 return r
}
export function reefGoal(s){
 const r=s.reef
 return s.has('storm')?'Ride the current home':!r.live?'Wake the sun plate':!r.west&&!r.east?'Light both wings':!r.west?'Find the western mirrors':!r.east?'Ring the eastern bell':!r.warden?'Break the gaoler’s armour':s.stage('storm')<3?'Earth the three chains':'Cut the amber knot'
}
export function reefPulse(s){
 const p=s.hero.p,r=s.reef,room=reefRoom(p)
 const i=room===0&&!r.live?0:room===3&&!r.east?1:room===5&&!r.warden?2:room===6&&s.stage('storm')<3?3+s.stage('storm'):-1
 return i
}
export function reefPrompt(s){
 const r=s.reef,p=s.hero.p
 if(!r.inside){
  if(span(p,[51,36])<3)return s.has('ramba')?['mouth','Descend the Salt Stair']:['sealed','Read the storm seal']
  return null
 }
 if(!s.has('storm')&&s.stage('storm')===3&&span(p,[0,-35])<2.9)return ['cut','J   ·   Sever the amber knot']
 if(!r.east&&span(p,[20,0])<2.7)return r.enemies.slice(0,2).some(e=>e.hp>0)?['bound','Examine the chains']:['cut','J   ·   Sound the bell']
 const n=reefPulse(s)
 if(n===2&&r.brittle>0&&span(p,pads[n])<3)return ['cut','J   ·   Strike the gaoler']
 if(n>=0&&span(p,pads[n])<2.32)return ['hold','K   ·   Hold through the bolt']
 for(const [i,[id,x,z,msg]] of reefTargets.entries()){
  if(id==='glass'&&r.west||id==='cache'&&r.pearl||id==='lift'&&!s.has('storm'))continue
  if(span([x,z],p)<2.42)return [id,id==='cache'&&r.steps<3?'Examine the shell lock':msg,i]
 }
 for(const [x,z,i] of locks)if(!doorOpen(r,i)&&span([x,z],p)<2.35)return ['gate','Read the gate',i]
 return null
}
export function reefTransfer(s,inside){
 const r=s.reef,h=s.hero
 r.inside=inside;h.p=inside?[0,23.25]:[51,39.3];h.a=inside?Math.PI:0
 h.guard=h.run=h.cd=h.roll=h.rollWait=0;h.inv=60
 s.fx=[];s.until=s.t;s.strike=null;r.wave=0;r.pulse=0;r.which=-1
 if(inside)r.seen|=1
}
export function reefUse(s,q,say,notify){
 const r=s.reef,[id,,i]=q
 if(id==='mouth'){reefTransfer(s,true);notify('Stand on the sun. Hold K as the ring closes.',210)}
 if(id==='exit'||id==='lift'){reefTransfer(s,false);notify(s.has('storm')?'The storm has lifted. The high roads are clear.':'Back on Storm Reef.')}
 if(id==='font'){s.hero.hp=20;notify('Health restored   ·   The font remembers you.');r.seen|=2}
 if(id==='tablet')say('Tide ledger',['West sends sunlight. East sends sound. Bind the two and the northern grille will rise.','The gaoler hammered his coat from lightning glass. A bolt returned through the sun plate can crack it.'])
 if(id==='bound')say('Bell Foundry',['Two threads bind the clapper. Both lead to the guards’ hearts.'])
 if(id==='glass'){
  r.mirrors[i-3]^=1
  if(r.mirrors.every(Boolean)){
   r.west=true;notify('Sun cable lit   ·   The archive stair opens to the north.',190)
  }else notify(r.mirrors[0]?'Light reaches the north mirror.':'The beam strikes the south wall.',90)
 }
 if(id==='cache'&&r.steps<3){say('The shell lock',['Three shell prints, one for each pearl. Walk across their centres in rising order.']);return}
 if(id==='cache'){r.pearl=true;s.hero.hp=20;say('A pearl of rain',['A warm pearl fits the hollow in your sword guard. Every bolt caught on a brass plate now heals two health.','A passage east leads towards the gaoler. Its lock still listens for the foundry bell.'])}
 if(id==='log'){r.log=true;say('Keeper’s last entry',['The archivist used to step from one pearl to two, and from two to three. Only then would the little brass chest open.','I cut one chain, and the storm doubled. I should have listened to the thing beneath us.','The drake keeps the tide out. When the last knot breaks, give her a clear path to the sea.'])}
 if(id==='gate')say('Inscription',[['Hold the ward on the bright plate until the flash.','Send the beam into the golden shell.','Sun from the west. Sound from the east.','The gaoler carries this key.','Pearl and bell open the keepers’ passage.'][i]])
}
export function reefAction(s,notify,hit,finish){
 const r=s.reef,h=s.hero,p=h.p,t=s.t
 const room=reefRoom(p)
 if(room>=0)r.seen|=1<<room
 if(room===4&&r.steps<3){
  const tile=shells.findIndex(q=>span(q,p)<1.06)
  if(tile!==r.tile&&tile>=r.steps){
   if(tile===r.steps){r.steps++;notify(r.steps===3?'The reliquary opens.':'Shell print   ·   '+r.steps+' / 3',83)}
   else{r.steps=0;notify('The shell goes dark. Count the pearls.',92)}
  }
  r.tile=tile
 }else r.tile=-1
 if(r.brittle>0)r.brittle--
 if(!r.warden&&r.enemies[2].hp<=0){r.warden=true;h.hp=20;notify('The last gate rises.',85)}
 if(h.cd===15){
  if(!r.east&&span(p,[20,0])<2.8&&r.enemies.slice(0,2).every(e=>e.hp<=0)){
   r.east=true;notify('The bell sounds. The blue cable shines.',155)
  }
  if(!s.has('storm')&&s.stage('storm')===3&&span(p,[0,-35])<3){
   r.wave=0;r.depart=t;finish('storm');return
  }
 }
 const i=reefPulse(s)
 if(i!==r.which){r.which=i;r.pulse=0;r.wave=0}
 if(i<0){r.phase=0;return}
 const period=i===0?126:i===2?134:i===1?145:s.flags.gate?119:155
 r.pulse=(r.pulse+1)%period;r.phase=r.pulse/period
 const at=pads[i],d=span(p,at)
 if(i>=3){
  r.wave=r.pulse<32?0:(r.pulse-32)*.235
  const radius=span(p,[0,-35])
  if(r.wave>0&&Math.abs(radius-r.wave)<.35&&!h.guard&&!h.roll)hit(2)
 }
 if(r.pulse===0){
  s.strike={p:at,t}
  if(d<2.32&&h.guard){
   h.glow=24
   if(r.pearl)h.hp=Math.min(20,h.hp+2)
   if(i===0){r.live=true;notify('The ward carries lightning. Follow the brass inlay north.',185)}
   if(i===1){
    for(const e of r.enemies.slice(0,2)){e.wind=0;e.delay=140}
    notify('Both guards stunned   ·   Strike now',90)
   }
   if(i===2){
    const e=r.enemies[2]
    if(span(e.p,at)<5.2){e.wind=0;e.delay=100;r.brittle=150;notify('Glass cracked   ·   Attack with J',104)}
    else notify('Lure the gaoler closer to the plate.')
   }
   if(i>=3){
    s.cuts.storm=s.stage('storm')+1
    notify(i===5?'Cut the central knot with J':'Chain released   ·   '+(i-2)+' / 3',92)
   }
  }else if(d<3.4&&!h.roll)hit(3)
 }
}

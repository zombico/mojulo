import {reefSeed,reefFloor,reefTransfer,reefAction,reefPrompt,reefUse,packReef,loadReef} from './reef.mjs'
import {read,advance,outer,site} from './ceres.mjs'
import {desk} from './study.mjs'
import {buildBus,buildGameStoreKernel,questView} from './kernel.mjs'
import f from './facts.json' with {type:'json'}
const bus=desk(f,buildBus(),buildGameStoreKernel(),questView)
export const points={cove:[-32,57],harbour:[-40,28],ruins:[-4,39],town:[29,19],reef:[51,36],athlan:[-45,-34],letzo:[0,-64],khabar:[46,-36],city:[0,-20]}
const pt=points
export const spans=[['cove','harbour',4.2],['harbour','ruins',3.2],['cove','ruins',1.8],['ruins','town',4],['town','reef',3.3],['town','khabar',5.7],['harbour','athlan',5],['athlan','letzo',5],['letzo','khabar',5],['athlan','city',4.3],['khabar','city',4.3],['letzo','city',3.8]]
export const geo=Object.entries(pt).map(([id,p],i)=>({id,p,r:[10,14,12,14,13,17,16,18,15][i]}))
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]), bearing=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1])
const limit=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const ways=spans.map(([a,b,r])=>{const [x,z]=pt[a],[u,v]=pt[b],dx=u-x,dz=v-z;return {x,z,dx,dz,r,den:dx*dx+dz*dz}})
export function field(x,z){
 let coast=-100,d=1e4
 for(const a of geo)coast=Math.max(coast,a.r-Math.hypot(x-a.p[0],z-a.p[1]))
 for(const w of ways){
  const a=x-w.x,b=z-w.z,k=limit((a*w.dx+b*w.dz)/w.den)
  const l=Math.hypot(a-k*w.dx,b-k*w.dz)
  coast=Math.max(coast,w.r-l);d=Math.min(d,l)
 }
 const rim=coast+limit((d-1.5)*.65)*(.62*Math.sin(x*1.28+z*.46)+.74*Math.sin(z*.98-x*.29)+1.36*Math.cos(.32*x+.26*z))
 const rise=limit((10-z)/23)*4+limit((-z-35)/19)*4
 const peak=limit((22-Math.hypot(x,z+20))/12)*4
 const soil=limit((rim-1)/4)*(.2+.12*Math.sin(x*.33)+.18*Math.cos(z*.22))
 const h=.19+soil+rise+peak+Math.min(0,rim)*(.67+rise*.2)
 return {h:Math.max(-3,h),d,rim}
}
export const height=(x,z)=>field(x,z).h
export const zone=p=>geo.reduce((a,b)=>distance(a.p,p)<distance(b.p,p)?a:b).id
export const shrines={storm:{where:'reef',title:'Storm',marks:['I','II','III'],key:[0,1,2],color:0x33caf0},athlan:{where:'athlan',title:'Venom',marks:['West','North','East'],key:[2,0,1],color:0x91d658},letzo:{where:'letzo',title:'Rime',marks:['Low','High','Mid'],key:[0,2,1],color:0x7dddf6},khabar:{where:'khabar',title:'Ember',marks:['West','North','East'],key:[1,2,0],color:0xff7737},crown:{where:'city',title:'Hydra',marks:['Lamp','Echo','Vane'],key:[0,1,2],color:0xc279fb}}
export function anchors(id){const [x,z]=pt[shrines[id].where];return [[x-4.8,z+.6],[x,z-3.7],[x+4.8,z+.6]]}
export const assets=[['skiff',-34.8,56],['stone',-29.6,54.6],['Carys',-38,28],['inn',-43,26],['chest',-21,32],['arch',-4,34],['town',27,18],['gate',33,22],['bell',49,43],['letter',-10,-10],['rope',-10,41]]
export const houses=[[-47,24],[-44,23],[-39,21],[-35,23],[-46,31],[21,15],[25,13],[28,12],[36,17],[32,13],[-54,-39],[-51,-43],[7,-72],[11,-69],[54,-42],[56,-39],[-9,-26],[9,-26]]
export const blockers=[...houses.map(([x,z])=>[x,z,1.85]),[-33,27,1.45],[0,-30,4.2],[-34.8,56,1.2],[-29.6,54.6,.45],[-5.7,34,.52],[-2.3,34,.52]]
export const roadX=z=>-32*(20+z)/77
export const onRoad=(x,z)=>z>=-12&&z<=52&&Math.abs(x-roadX(z))<1.58
export const deckHeight=z=>.42+7.5*limit((30-z)/42)
export const footing=(x,z,raised)=>raised&&onRoad(x,z)?Math.max(height(x,z),deckHeight(z)):height(x,z)
export function ground(p,known){
 const [x,z]=p
 if(!known.includes('storm')&&z<5)return false
 if(!known.includes('khabar')||!known.includes('athlan')||!known.includes('letzo')){
  if(distance(p,pt.city)<13.3)return false
 }
 if(blockers.some(([a,b,r])=>Math.hypot(x-a,z-b)<r))return false
 return field(x,z).rim>.38||known.includes("crown")&&onRoad(x,z)
}
const soldiers=[['C',-4,39,9],['A',-6,42,5],['B',-1,41,5],['G',-21,34,5]]
export function expedition(save){
 const hero={p:[...pt.cove],a:Math.PI-.34,hp:20,cd:0,flash:0,inv:0,guard:0,roll:0,combo:0,run:0,rollWait:0}
 const s={hero,t:0,hist:[],flags:{},cuts:{},foes:soldiers.map(([id,x,z,hp])=>({id,p:[x,z],home:[x,z],hp,max:hp,delay:0,wind:0,run:0,a:0})),notice:'',until:0,dialog:null,fx:[],rests:0,checkpoint:'cove'}
 s.reef=reefSeed()
 const story=bus.ruins()
 const has=id=>s.hist.includes(id)
 const stage=id=>s.cuts[id]||0
 const say=(who,lines,end)=>{s.dialog={who,lines,end};hero.run=0;hero.cd=hero.guard=hero.roll=0}
 function notify(text,n=148){s.notice=text;s.until=s.t+n}
 const saveData=()=>JSON.stringify({v:6,reef:packReef(s.reef),p:hero.p,hp:hero.hp,hist:s.hist,flags:s.flags,cuts:s.cuts,foes:s.foes.map(e=>e.hp),checkpoint:s.checkpoint,rests:s.rests})
 function rescue(){
  say('Ramba',f.scene.beats.filter(b=>b.line).map(b=>b.line.say),'ramba')
 }
 if(save){
  const z=JSON.parse(save)
  const valid=(v,n,lo=0)=>Number.isInteger(v)&&v>=lo&&v<=n
  const dict=(obj,list,test)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.entries(obj).every(([key,value])=>list.includes(key)&&test(value))
  if(![5,6].includes(z.v)||!Array.isArray(z.hist)||z.hist.length>6||!Array.isArray(z.p)||z.p.length!==2||!z.p.every(a=>Number.isFinite(a)&&Math.abs(a)<90)||
   !valid(z.hp,20,1)||!valid(z.rests,1e7)||!['cove','harbour','town'].includes(z.checkpoint)||
   !dict(z.flags,['gate','arch','carys','chest','bell','rope','skiff','ferry','home'],v=>v===true)||
   !dict(z.cuts,Object.keys(shrines),v=>valid(v,3))||!Array.isArray(z.foes)||z.foes.length!==4||!z.foes.every((v,i)=>valid(v,s.foes[i].max,-4)))throw Error('Different journey')
  for(const id of z.hist)s.hist=advance(s.hist,id)
  s.reef=z.v===6?loadReef(z.reef,has('ramba'),has('storm'),z.cuts.storm):reefSeed(has('storm'))
  if(z.v===5&&!has('storm'))delete z.cuts.storm
  if(has('ramba')&&z.foes.slice(0,3).some(h=>h>0)||
   Object.keys(shrines).some(k=>has(k)&&z.cuts[k]!==3||z.cuts[k]&&!has(k)&&!read(s.hist).next.includes(k))||
   Object.entries({gate:'ramba',arch:'athlan',skiff:'khabar',bell:'letzo',ferry:'storm',home:'crown'}).some(([k,v])=>z.flags[k]&&!has(v))||
   !(s.reef.inside?reefFloor(z.p,s.reef):ground(z.p,s.hist)))throw Error('Off the map')
  Object.assign(s,{flags:z.flags,cuts:z.cuts,checkpoint:z.checkpoint,rests:z.rests})
  hero.p=z.p;hero.hp=z.hp
  s.foes.forEach((e,i)=>{e.hp=z.foes[i];if(e.hp<=0){story.step(e.id);e.down=-100}})
  if(has('ramba'))story.step('E')
  else if(story.see().speaking)rescue()
 }
 const D=p=>distance(hero.p,p)
 const all=()=>outer.every(has)
 function hit(n,where){
  if(hero.inv||hero.roll)return
  hero.hp=Math.max(0,hero.hp-n);hero.inv=50;hero.flash=14
  s.fx.push({p:[...hero.p],t:s.t,c:0xff6842})
  if(!hero.hp){
   s.rests++;hero.hp=20;hero.p=[...pt[s.checkpoint]];hero.inv=100
   if(s.reef.inside){
    const r=s.reef;hero.p=r.warden?[0,-17]:r.seen&2?[0,6]:[0,24.5]
    r.brittle=r.wave=0;r.which=-1;hero.roll=hero.rollWait=0
    for(const e of r.enemies){e.p=[...e.home];e.wind=e.delay=0}
    say('Ramba',['You are safe. The mechanisms remember what you did.']);return
   }
   for(const o of s.foes){o.p=[...o.home];o.wind=0}
   say('Back on your feet',['You wake at the last refuge. Your discoveries and every broken seal remain.'])
  }
 }
 function finish(id){
  s.hist=advance(s.hist,id);hero.hp=20;s.until=0;hero.cd=0
  const words={storm:['Lightning drains from the last brass chain. The drake unfurls its wings. You take the storm shard. A current rises south of the broken knot.','At Salt Gull Quay a boat puts out. The high roads are open. West for Athlan, east for Khabar, north beyond either for Letzo.'],athlan:['The last sluice clears. Frogs sing again. The venom shard and the fen lamp are yours.','The arch in the drowned ruins bears the very same ink.'],letzo:['A third voice joins the bells. Amara is free. She brings back your magic, and the rime shard.','“There’s a little bell far south under the reef. I can hear it from here.”'],khabar:['Air rises through the empty shafts. One by one the well ropes stir. Take the ember shard and the copper vane.','The hinge is the same size as a wet mark in your old patrol chart.'],crown:['The hydra loosens its coils. The Royal Amber catches the sun. Behind the broken crystal, Casval raises the old guard salute.','“There you are. They said you’d forgotten the road.”','Below the palace the old causeway rises, stone by stone. Follow the wings south. You can walk all the way home.']}
  const lines=words[id].slice()
  if(all()&&id!=='crown')lines.push('The Royal Amber is whole. Go to the Imperial City in the centre of the island.')
  say(id==='crown'?'Casval':shrines[id].title+' freed',lines)
 }
 function close(){
  if(s.dialog.lines.length>1){s.dialog.lines.shift();return}
  if(s.dialog.end==='ramba'){
   if(!story.step('E').ward)throw Error('Guard not restored')
   s.hist=advance(s.hist,'ramba');hero.hp=20;notify('Ward restored  ·  Hold K to guard. Follow the road northeast.')
  }
  s.dialog=null
 }
 const kinds=Object.keys(shrines).filter(k=>k!=='storm')
 const arena=()=>s.reef.inside?null:kinds.find(id=>D(pt[shrines[id].where])<11.5&&!has(id))
 const enemies=()=>s.reef.inside?s.reef.enemies:s.foes
 const inReach=()=>enemies().filter(e=>e.hp>0&&D(e.p)<3.05).sort((a,b)=>D(a.p)-D(b.p))
 function prompt(){
  const special=reefPrompt(s)
  if(special||s.reef.inside)return special
  const a=arena()
  if(a){
   if(a==='storm'&&!has('ramba'))return ['sealed','Read the scorched mooring']
   const i=anchors(a).findIndex(p=>D(p)<2.35)
   if(i!==-1&&stage(a)<3){
    if(a==='storm')return ['hold','Hold K through the flash']
    if(a==='letzo')return ['cut',shrines[a].marks[i]+'  ·  J to sound bell',i]
    if(a==='khabar')return ['hold',shrines[a].marks[i]+'  ·  Hold K through the gust',i]
    return ['seal',shrines[a].marks[i]+'  ·  '+({athlan:'Turn sluice',letzo:'Ring bell',khabar:'Turn vane',crown:'Use relic'})[a],i]
   }
   if(stage(a)===3&&D(pt[shrines[a].where])<3)return ['cut','J  ·  Cut the glowing tether']
  }
  const options=assets.map(o=>[...o])
  if(has('storm')){options.find(o=>o[0]==='Carys').splice(1,2,31,19);options.push(['ferry',-38,28])}
  const q=options.filter(([id,x,z])=>D([x,z])<2.7&&!(id==='rope'&&(has('ramba')||s.flags.rope))&&!(id==='chest'&&s.flags.chest)).sort((x,y)=>D(x.slice(1))-D(y.slice(1)))[0]
  if(!q)return null
  const hints={stone:'Read waystone',skiff:has('khabar')?'Rig the skiff':'Inspect the skiff',ferry:'Ferry to Lagoon Town',Carys:has('storm')?'Sail with Carys to Salt Gull':'Talk to Carys',inn:'Rest at the Salt Gull',chest:'Open sea chest',arch:has('athlan')?'Raise the fen lamp':'Examine the arch',town:'Talk to Morwen',gate:'Inspect the sea gate',bell:has('letzo')?'Call Amara':'Listen',letter:s.flags.skiff?'Sail back to the beach':'Inspect the palace post',rope:'Drop the sail'}
  return [q[0],hints[q[0]]]
 }
 function operate(a,i){
   const k=shrines[a].key
   if(k[stage(a)]!==i){
    if(k.slice(0,stage(a)).includes(i)){notify('Already lit. Look for the next seal.');return}
    notify('The light fades. Try a different order.');s.cuts[a]=0;return
   }
   s.cuts[a]=stage(a)+1
   if(stage(a)===1&&read(s.hist).shortcuts.includes(a)){s.cuts[a]=2;notify('A gift from the road answers the second seal.')}
   else notify(stage(a)===3?'Tether exposed  ·  Cut it at the centre with J':'Seal lit  ·  '+stage(a)+' / 3',90)
   return
  }
 function use(){
  const q=prompt()
  if(!q)return
  const id=q[0],a=arena(),flags=s.flags
  if(s.reef.inside||id==='mouth')return reefUse(s,q,say,notify)
  if(id==='seal')return operate(a,q[2])
  if(id==='hold'||id==='cut')return
  if(id==='rope'){flags.rope=true;for(const e of s.foes)if('AB'.includes(e.id)){e.delay=250;e.wind=0}notify('The sail pins both escorts.');return}
  if(id==='inn'||id==='town'){hero.hp=20;s.checkpoint=id==='inn'?'harbour':'town'}
  if(has('storm')&&(id==='ferry'||id==='Carys')){
   const east=id==='ferry'
   flags.ferry=true;hero.p=east?[31,19]:[-38,28];hero.hp=20;s.checkpoint=east?'town':'harbour'
   say('Carys',[east?'Lagoon Town. Now that the winds have died, we can sail both ways.':'Salt Gull Quay. Look for the pennant here when you want to go back.']);return
  }
  if(id==='Carys'){flags.carys=true;hero.hp=20;s.checkpoint=has('storm')?'town':'harbour'}
  if(id==='chest'){flags.chest=true;notify('Whetstone  ·  Sword damage +1');return}
  if(id==='stone'&&has('crown')){flags.home=true;say('The home road',['From this side of the stone, the compass points to the palace. From the other side, it points home.','The Drowned Road   ·   End of the journey. The island remains open to you.']);return}
  if(id==='skiff'&&has('khabar')){flags.skiff=true;hero.p=[-10,-10];say('The drowned road',['The vane catches a breath of wind. You reach the palace mail stair. A dispatch bears the false prince’s seal.','Its order reads “Close every gate. Keep the commander out.” The handwriting is yours.']);return}
  if(id==='letter'&&flags.skiff){hero.p=[-33,57];notify('Back at the landing.');return}
  if(id==='arch'&&has('athlan')){flags.arch=true;hero.hp=20;say('The watch chart',['Beneath the worn stone, the lamp reveals the imperial watch route. Its secret is a riposte. A guard raised just before impact now strikes back for twice the damage.']);return}
  if(id==='bell'&&has('letzo')){flags.bell=true;hero.hp=20;say('The answering bell',['Amara rings the note beneath the waves. The old beacon answers from the quay. Its light strengthens your ward. Guarding now heals you.']);return}
  const words={
   Carys:has('storm')?['First crossing in weeks. I sailed here myself. My boat’s at the east pier. The old high roads are clear.']:[story.talk().text,has('ramba')?'Cross to Storm Reef and descend the Salt Stair.':'Take the southeast road to the pillars. The sail rope west of the captain can pin his escorts.'],
   stone:['A winged compass. You wore this mark when this was the road home. Now the road runs into the sea.','North to Salt Gull Quay. East across the low ford to the drowned ruins.'],
   skiff:['A patrol skiff with no sail. There is a green copper socket at the foot of the mast.'],
   inn:['A hot meal and a dry bed. You can recover here whenever you return.'],
   arch:['Salt has swallowed the inscription. A trace of luminous ink glimmers beneath the arch.'],
   bell:['A submerged bell rings once. It waits for an answer.'],
   gate:[flags.gate?'The wheel is turning again.':'Hold your ward beside this paddle when the wave reaches it.'],
   letter:['The seal on this dispatch looks like yours. The rest of the message is out at sea.'],
   town:[has('storm')?'The ferry is back. Try the high road north of the town.':'I have a ship, but the gate takes a surge every few seconds. Hold K at the wheel to turn the wave.','Look for a brass arch on the reef. The stair below it leads to the drake.'],
   sealed:['Each post bears the winged seal of your guard. Find the captive blue light in the ruins first.']
  }
  say(({inn:'Salt Gull',town:'Morwen',stone:'Coast road',sealed:'Storm Reef',skiff:'The skiff',gate:'Sea gate',letter:'A dispatch',arch:'Watch arch',bell:'Sea bell'})[id]||id,words[id])
 }
 function walk(o,a,n){
  const [x,z]=o.p,u=n*Math.sin(a),v=n*Math.cos(a)
  for(const p of [[x+u,z+v],[x+u,z],[x,z+v]])if(distance(o.p,p)>.0001&&(s.reef.inside?reefFloor(p,s.reef):ground(p,s.hist))){o.p=p;return n}
  if(!s.reef.inside&&o===hero&&s.t>=s.until){
   if(!has('storm')&&z<6.5)notify('The storm has closed the high roads.',90)
   else if(!all()&&D(pt.city)<15)notify('Four shards will lift the veil.',90)
  }
  return 0
 }
 function tick(i={}){
  if(s.dialog){if(i.use)close();return}
  s.t++
  const h=hero,t=s.t
  if(i.use){use();if(s.dialog)return}
  s.fx=s.fx.filter(x=>t-x.t<26)
  for(const k of ['inv','flash','glow','cd','roll','rollWait'])if(h[k]>0)h[k]--
  const len=Math.hypot(i.x||0,i.z||0),dir=len?Math.atan2(i.x,i.z):h.a
  if(i.roll&&!h.rollWait&&h.cd<10){h.roll=21;h.rollWait=45;h.a=dir;h.cd=0}
  h.guard=i.guard&&has('ramba')&&!h.roll&&!h.cd?h.guard+1:0
  if(i.guard&&!has('ramba')&&t>=s.until)notify('The ward is sealed. Find Ramba in the ruins.',110)
  if(len&&!h.roll)h.a=dir
  if(i.attack&&!h.guard&&!h.cd&&!h.roll){h.combo=t-h.last<53?(h.combo+1)%3:0;h.last=t;h.cd=23}
  if((h.cd||h.guard)&&inReach().length)h.a=bearing(h.p,inReach()[0].p)
  h.run=h.roll?walk(h,h.a,.17):len?walk(h,dir,h.guard?.04:h.cd?.046:.092):0
  const arenaId=arena()
  if(h.cd===15){
   if(arenaId==='letzo'&&stage('letzo')<3){
    const i=anchors('letzo').findIndex(p=>D(p)<2.35)
    if(i>=0){operate('letzo',i);return}
   }
   if(arenaId&&stage(arenaId)===3&&D(pt[shrines[arenaId].where])<3){finish(arenaId);return}
   for(const e of inReach()){
    if(D(e.p)>2.68||Math.cos(bearing(h.p,e.p)-h.a)<-.05)continue
    if(s.reef.inside&&e.id==='C'&&!s.reef.brittle){notify('Storm glass   ·   Catch a bolt on the plate',72);continue}
    e.hp-=2+(s.flags.chest?1:0)+(h.combo===2?1:0);e.flash=11
    s.fx.push({p:[...e.p],t,c:0xffd86d})
    if(e.hp<=0){e.down=t;if(!s.reef.inside&&story.step(e.id).speaking){rescue();return}}
   }
  }
  for(const e of enemies())if(e.hp>0){
   e.run=0;if(e.flash)e.flash--
   if(e.delay){e.delay--;continue}
   if(e.wind){
    if(!--e.wind){
     e.swung=true;e.delay=47
     if(D(e.p)<2.3&&Math.cos(bearing(e.p,h.p)-e.a)>.1&&!h.roll){
      if(h.guard){
       h.glow=15;if(s.flags.bell)h.hp=Math.min(20,h.hp+1)
       if(h.guard<14&&!(s.reef.inside&&e.id==='C'&&!s.reef.brittle)){e.delay=99;e.hp=Math.max(1,e.hp-(s.flags.arch?4:2));notify('Parry  ·  strike now',56)}
      }else hit(e.id==='C'?4:2)
     }
    }
   }else if(D(e.p)<7.3&&distance(e.p,e.home)<9){
    e.a=bearing(e.p,h.p)
    if(D(e.p)<1.62)e.wind=e.id==='C'?26:31
    else e.run=walk(e,e.a,.05)
   }else if(distance(e.p,e.home)>.2){e.a=bearing(e.p,e.home);e.run=walk(e,e.a,.035)}
  }
  if(s.reef.inside){if(!s.dialog)reefAction(s,notify,hit,finish);return}
  if(D([33,22])<3&&h.guard&&!s.flags.gate&&t%100===0){s.flags.gate=true;h.hp=20;notify('The wheel turns. Your ward will charge the reef faster.')}
  if(arenaId&&stage(arenaId)<3){
   if(s.lastArena!==arenaId){s.lastArena=arenaId;s.pulse=0}
   const storm=arenaId==='storm'
   const period=storm&&s.flags.gate?80:145
   s.pulse=(s.pulse+1)%period;s.phase=s.pulse/period
   if(s.pulse===0){
    const p=anchors(arenaId)[stage(arenaId)]
    s.strike={p:storm?p:[...h.p],t}
    if(storm&&h.guard&&D(p)<2.4){
     s.cuts.storm=stage('storm')+1;h.glow=18
     notify(stage('storm')===3?'Cut the glowing tether with J':'Chain grounded  ·  '+stage('storm')+' / 3',82)
    }else if(arenaId==='khabar'&&h.guard&&anchors('khabar').some(p=>D(p)<2.35)){
     h.glow=16;operate('khabar',anchors('khabar').findIndex(p=>D(p)<2.35))
    }else if(!h.guard&&(!storm||D(p)<3.5))hit(2)
    else if(h.guard){h.glow=16;if(s.flags.bell)h.hp=Math.min(20,h.hp+1)}
   }
  }else{s.lastArena=null;s.phase=0}
 }
 return Object.assign(s,{enemies,has,stage,read:()=>read(s.hist),tick,arena,prompt,saveData,all,story})
}

export function reefStart(){
 const save=JSON.parse(expedition().saveData())
 Object.assign(save,{hist:['ramba'],foes:[0,0,0,5],checkpoint:'town'})
 const s=expedition(JSON.stringify(save))
 reefTransfer(s,true)
 return s
}

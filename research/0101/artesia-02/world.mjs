// One shared 60 Hz controller. The author supplies ground, enemies, objects and two walks.
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
const bearing=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1])
function terrain(route){
 const bridges=route.bridges.map(b=>{
  const [a,c]=[b.from,b.to].map(id=>route.islands.find(i=>i.id===id).at)
  return {...b,a,c,n:dist(a,c),angle:bearing(a,c)}
 })
 const land=(p,inset=0)=>route.islands.some(i=>dist(i.at,p)<=i.r-inset)||bridges.some(({a,c,n,width})=>{
  const t=((p[0]-a[0])*(c[0]-a[0])+(p[1]-a[1])*(c[1]-a[1]))/(n*n)
  return t>=0&&t<=1&&dist(p,[a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1])])<=width/2-inset
 })
 return {land,bridges}
}
function expedition(route,game,f,rule='ruins'){
 const story=game.ruins(rule),{land,bridges}=terrain(route)
 const hero={p:[...route.start],a:Math.PI,hp:20,inv:0,run:0,roll:0,cd:0,guard:0,combo:0,power:2}
 const foes=route.foes.map(({id,at})=>{
  const max=id==='C'?10:id[0]==='G'?4:5
  return {id,p:[...at],max,hp:max,a:0,flash:0,wind:0,delay:0,run:0,swung:false}
 })
 const s={route,hero,foes,story,rule,bridges,land,frame:0,time:0,tokens:[],events:[],lines:[],met:false,done:false,lost:false,pathIndex:0,damage:0,blows:0,meters:0,alert:'',until:0,parries:0,blocks:0}
 const note=(key,msg='')=>{s.events.push([s.frame,key]);if(msg){s.alert=msg;s.until=s.frame+92}}
 const near=()=>foes.filter(e=>e.hp>0).sort((a,b)=>dist(hero.p,a.p)-dist(hero.p,b.p))
 const prompt=()=>route.tokens.find(t=>!s.tokens.includes(t.id)&&dist(hero.p,t.at)<2.3)||(dist(hero.p,route.carys)<3?{id:'carys',name:'Speak to Carys'}:null)
 const move=(obj,a,r)=>{
  const [x,z]=obj.p,dx=Math.sin(a)*r,dz=Math.cos(a)*r
  for(const p of [[x+dx,z+dz],[x+dx,z],[x,z+dz]])if(dist(p,obj.p)>.0001&&land(p,.18)&&(obj!==hero||dist(p,route.carys)>.97)){obj.p=p;return true}
  return false
 }
 function talk(){
  if(s.lines.length){
   s.lines.shift()
   if(!s.lines.length){
    if(s.who==='Ramba'){
     story.step('E')
     if(!story.talk().guard||!story.see().quest||!story.see().companion)throw Error('Story handoff failed')
     note('ward','Ramba joined · Hold K to guard')
    }else if(story.see().ward){s.done=true;note('home')}
    else{s.met=true;note('rumour','Find the captain and both escorts')}
   }
   return
  }
  const t=prompt()
  if(!t)return
  if(t.id==='carys'){s.who='Carys';s.lines=[story.talk().text];note('Carys '+story.talk().index)}
  else{
   s.tokens.push(t.id)
   if(t.effect==='power')hero.power++
   if(t.effect==='heal')hero.hp=20
   note(t.id,t.effect==='heal'?'Hearts restored':'Sword sharpened · +1 damage')
  }
 }
 function tick(input={}){
  if(s.done||s.lost)return
  s.frame++
  if(s.lines.length||input.use){if(input.use)talk();return}
  s.time++
  const h=hero,enemy=near()[0],range=enemy?dist(h.p,enemy.p):Infinity
  for(const k of ['inv','roll','cd','flash'])if(h[k]>0)h[k]--
  const len=Math.hypot(input.x||0,input.z||0),dir=len?Math.atan2(input.x,input.z):h.a
  if(input.roll&&!h.roll&&h.cd<10&&(s.time-(h.lastRoll||-100))>53){
   h.roll=21;h.inv=19;h.a=dir;h.lastRoll=s.time;h.cd=0
  }
  const ward=story.see().ward
  if(input.guard&&!ward&&!s.tried){note('sealed','Guard sealed · Free Ramba first');s.tried=true}
  if(!input.guard)s.tried=false
  h.guard=input.guard&&ward&&!h.roll&&!h.cd?h.guard+1:0
  const before=h.p
  if(!h.roll){if(len)h.a=dir;if(range<3.3&&(input.attack||h.cd||input.guard))h.a=bearing(h.p,enemy.p)}
  if(h.roll)move(h,h.a,.158)
  else if(len)move(h,dir,(h.guard?.036:h.cd?.043:.092))
  h.run=dist(h.p,before);s.meters+=h.run
  if(input.attack&&!h.cd&&!h.guard&&!h.roll){
   h.combo=s.time-h.last<48?(h.combo+1)%3:0
   h.last=s.time;h.cd=23;h.swing=h.a;s.blows++
  }
  if(h.cd===15){
   for(const e of near()){
    if(dist(h.p,e.p)>2.5||Math.cos(h.swing-bearing(h.p,e.p))<-.12)continue
    e.hp-=h.power+(h.combo===2?1:0);e.flash=10
    if(e.hp<=0){
     e.down=s.time
     const v=story.step(e.id.startsWith('G')?'X':e.id)
     note('down '+e.id)
     if(v.speaking&&!s.lines.length){
      s.who='Ramba';s.lines=f.scene.beats.filter(b=>b.line).map(b=>b.line.say)
      s.broke=s.frame;s.lantern=[...e.p];note('speaking')
     }
    }
   }
  }
  if(s.lines.length){h.cd=0;h.run=0;h.flash=0;return}
  for(const e of near()){
   const d=dist(e.p,h.p),a=bearing(e.p,h.p);e.run=0
   if(e.flash)e.flash--
   if(e.delay){e.delay--;continue}
   if(e.wind){
    if(--e.wind===0){
     e.swung=true;e.delay=47
     if(d>2.05||h.inv||Math.cos(a-e.a)<.3)continue
     if(h.guard&&Math.cos(h.a-bearing(h.p,e.p))>-.12){
      const parry=h.guard<=10
      s[parry?'parries':'blocks']++;e.delay=parry?90:48
      note(parry?'parry':'block',parry?'Parry · Counter now':'Blocked')
      h.glow=14
     }else{
      const dmg=e.id==='C'?4:2
      h.hp=Math.max(0,h.hp-dmg);h.inv=32;h.flash=15;s.damage+=dmg
      note('hit '+e.id)
      if(!h.hp){s.lost=true;note('lost');return}
     }
    }
   }else if(d<7){
    e.a=a
    if(d<=1.56)e.wind=e.id==='C'?26:31
    else if(move(e,a,e.id==='C'?.051:.059))e.run=1
   }
  }
  if(h.glow)h.glow--
 }
 // The witness issues the same movement, strike, interaction and guard requests as a player.
 function pilot(path){
  if(s.lines.length)return {use:s.frame-s.events.at(-1)[0]>75&&s.frame%70===0}
  const e=near()[0],d=e?dist(e.p,hero.p):Infinity
  if(e&&e.id.startsWith('G')&&!e.swung&&d<1.9)return {guard:true}
  if(d<2.16)return {attack:true}
  let target=path[s.pathIndex]
  if(target&&dist(target,route.carys)<.1)target=[target[0]+(path[s.pathIndex+1]?.[0]<-4||path[s.pathIndex-1]?.[0]<-4?-1.53:1.53),target[1]+.24]
  if(!target)return {}
  if(dist(hero.p,target)<.24){
   s.pathIndex++
   const t=prompt()
   if(t&&(t.id==='carys'?(!s.met||story.see().ward):dist(t.at,target)<.5))return {use:true}
   return {}
  }
  return {x:target[0]-hero.p[0],z:target[1]-hero.p[1]}
 }
 return Object.assign(s,{tick,pilot,prompt,near})
}
export {expedition,terrain,dist,bearing}

// The Last Chord
const chordPi=Math.PI, chordTau=2*Math.PI
function cDist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function cDir(a,b){return Math.atan2(b.y-a.y,b.x-a.x)}
function cDiff(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b))}
function cTurn(a,b,d){return a+Math.max(-d,Math.min(d,cDiff(b,a)))}
function cClear(a,b,P){
 let x=b.x-a.x,y=b.y-a.y
 return !P.some(p=>{
  let t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)))
  return Math.hypot(a.x+x*t-p.x,a.y+y*t-p.y)<p.r
 })
}
function init(seed=1){
 let n=seed|0, rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 let s={t:0,P:[],people:[],links:[],done:false},phase=rand()*chordTau
 for(let i=0;i<3;i++){
  let a=phase+chordTau*i/3
  s.P.push({x:3.6*Math.cos(a),y:3.6*Math.sin(a),r:.85})
 }
 phase=rand()*chordTau
 for(let id=0;id<4;id++){
  let a=phase+id*chordPi/2+rand()*.5,r=5.4+rand()*1.7
  s.people.push({id,x:r*Math.cos(a),y:r*Math.sin(a),torso:a+chordPi,angle:a+chordPi,score:0,cool:0,mem:{style:id},hands:[{},{}]})
 }
 cHands(s)
 return s
}
function cHands(s){
 for(let q of s.people)q.hands.forEach((h,i)=>{
  let a=q.torso+(i?-1:1)*(h.open?.84:1.28),r=h.open?.81:.38
  h.x=q.x+r*Math.cos(a);h.y=q.y+r*Math.sin(a);h.peer=null
 })
 for(let [a,i,b,j] of s.links){
  let h=a.hands[i],k=b.hands[j]
  h.peer=b.id;k.peer=a.id
  h.x=k.x=(a.x+b.x)/2;h.y=k.y=(a.y+b.y)/2
 }
}
function cView(s,q){
 let copy=u=>({id:u.id,x:u.x,y:u.y,angle:u.angle,torso:u.torso,hands:u.hands.map(h=>({x:h.x,y:h.y,peer:u===q?h.peer:undefined,open:!!h.open}))})
 let others=s.people.filter(b=>b!==q&&Math.abs(cDiff(cDir(q,b),q.angle))<=chordPi*5/18&&cClear(q,b,s.P)).map(copy)
 let count=q.hands.filter(h=>h.peer!=null).length, time=(1440-s.t)/60
 let best=Math.max(...s.people.map(u=>u.score)),w=s.people.filter(u=>u.score===best)
 let result=!best?'Silence':w.includes(q)?w.length>1?'Shared victory':'You win':w.length===1?'Player '+(w[0].id+1)+' wins':'Rivals tie'
 return {hero:copy(q),others,pillars:s.P.map(p=>({...p})),done:s.done,time,
 status:s.done?result+' · '+(q.score/60).toFixed(1)+' s':Math.ceil(time)+' s left · '+(q.cool?'Release · spread out':count===2?'Chord ringing':count?'Find a second hand':'Reach for a hand')+' · '+(q.score/60).toFixed(1)+' s scored',
 meters:[{name:'Time left',value:time/24},{name:'Hands',value:count/2},{name:'Chord',value:q.score/1440}],scores:s.done?s.people.map(u=>u.score/60):undefined}
}
function view(s){return cView(s,s.people[0])}
function cPush(a,b,d,f){
 let r=cDist(a,b)||.00001,k=(d-r)*f/r
 let x=(a.x-b.x)*k,y=(a.y-b.y)*k
 a.x+=x;a.y+=y;if(f===.5){b.x-=x;b.y-=y}
}
function tick(s,p={}){
 if(s.done)return
 let inputs=s.people.map((q,i)=>i?demo(cView(s,q),q.mem):p)
 for(let q of s.people){
  let v=inputs[q.id],x=v.lx||0,y=v.ly||0,r=Math.max(1,Math.hypot(x,y))
  if(Math.hypot(v.rx||0,v.ry||0)>.15)q.angle=cTurn(q.angle,Math.atan2(v.ry||0,v.rx||0),.145)
  q.torso=cTurn(q.torso,v.y&&Math.hypot(x,y)>.15?Math.atan2(y,x):q.angle,.094)
  q.x+=x/(15*r);q.y+=y/(15*r)
  if(q.cool)q.cool--
  if(v.x&&!q.cool){
   s.links=s.links.filter(([a,i,b])=>a!==q&&b!==q)
   q.cool=25
  }
  q.hands[0].open=!!v.a&&!q.cool;q.hands[1].open=!!v.b&&!q.cool
 }
 s.links=s.links.filter(([a,i,b])=>cDist(a,b)<1.78&&cClear(a,b,s.P))
 for(let [a,i,b] of s.links)if(cDist(a,b)>1.32){cPush(a,b,1.32,.12);cPush(b,a,1.32,.12)}
 for(let z=0;z<4;z++)for(let a of s.people){
  for(let b of s.people)if(a.id<b.id&&cDist(a,b)<.72)cPush(a,b,.72,.5)
  for(let b of s.P)if(cDist(a,b)<b.r+.36)cPush(a,b,b.r+.36,1)
  let r=Math.hypot(a.x,a.y);if(r>8.64){a.x*=8.64/r;a.y*=8.64/r}
 }
 cHands(s)
 s.links=s.links.filter(([a,i,b])=>cDist(a,b)<=1.78&&cClear(a,b,s.P))
 cHands(s)
 let options=[]
 for(let a of s.people)for(let b of s.people)if(a.id<b.id&&cDist(a,b)<1.61&&cClear(a,b,s.P)){
  a.hands.forEach((h,i)=>b.hands.forEach((k,j)=>{
   if(h.open&&k.open&&cDist(h,k)<.68&&cClear(h,k,s.P))options.push([a,i,b,j,cDist(h,k)])
  }))
 }
 options.sort((a,b)=>a[4]-b[4])
 for(let [a,i,b,j] of options){
  if(a.hands[i].peer!=null||b.hands[j].peer!=null||a.hands.some(h=>h.peer===b.id))continue
  if(a.hands.some(h=>h.peer!=null)&&b.hands.some(h=>h.peer!=null))continue
  s.links.push([a,i,b,j]);cHands(s)
 }
 for(let q of s.people)if(q.hands.every(h=>h.peer!=null))q.score++
 s.done=++s.t>=1440
 if(!s.done&&s.t%240===0){
  s.links=[]
  for(let q of s.people)q.cool=48
  cHands(s)
 }
}
function demo(o,m){
 let q=o.hero,peers=q.hands.map(h=>h.peer).filter(i=>i!=null),style=m.style||0
 if(o.time<24&&o.time%4>3.23||o.time<24&&o.time%4===0){
  let a=q.id*chordPi/2+o.time*.41
  m.seen={}
  return {lx:Math.cos(a),ly:Math.sin(a),rx:-Math.cos(a),ry:-Math.sin(a)}
 }
 m.seen=m.seen||{}
 for(let u of o.others)m.seen[u.id]={...u,time:o.time}
 let targets=Object.values(m.seen).filter(u=>u.time-o.time<1.5&&!peers.includes(u.id))
 let cost=u=>cDist(q,u)+(u.time-o.time)*3+(style===2&&u.id!==0?1.4:0)
 targets.sort((a,b)=>cost(a)-cost(b))
 let u=targets[0],d=u?cDist(q,u):Math.hypot(q.x,q.y),a=u?cDir(q,u):Math.atan2(-q.y,-q.x)
 let speed=u?Math.min(1,Math.max(0,(d-.78)*2)):d>1?1:.18
 let face=u?a:d>3?a:q.angle+(style===3?-.12:.12)
 if(peers.length===1&&u&&d<2)face+=q.hands[0].peer==null?-.55:.55
 if(peers.length===2)speed=0
 for(let p of o.pillars){
  let r=cDist(q,p),da=cDiff(cDir(q,p),a),limit=Math.asin(Math.min(1,(p.r+.44)/r))
  if(r<d+.2&&Math.abs(da)<limit)a=cDir(q,p)+(da>0?-limit:limit)
 }
 m.stuck=peers.length===1?(m.stuck||0)+1:0
 return {lx:speed*Math.cos(a),ly:speed*Math.sin(a),rx:Math.cos(face),ry:Math.sin(face),a:true,b:true,x:m.stuck>[150,210,95,125][style],y:false}
}

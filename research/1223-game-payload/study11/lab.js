const rails=['fallen-angel','fable-of-artesia','ebon-spirits','mech-battle-kai']
function create(id,height=0,swap=''){
 let card=poleCard(id)
 if(swap==='pace')card.ground.run=5
 if(swap==='brakes')card.ground.decel=40
 if(swap==='gait'&&card.gait)card.gait.lurch=0
 let s=newState(card,{strides:[{v:12,travel:3}]},{arena:{half:100,blocks:[],hero:[0,0],dummy:[70,70]},gear:POLES[id].gear})
 if(height){s.hero.grounded=false;s.hero.p[2]=height;s.hero.from=height}
 return s
}
const titles=['Fallen Angel','Fable of Artesia','Ebon Spirits','Mech Battle Kai']
function record(s){
 let h=s.hero
 return {x:h.p[0],y:h.p[1],z:h.p[2],a:h.yaw,lag:h.lag,g:h.grounded,phase:h.stride,v:Math.hypot(h.v[0],h.v[1]),guard:h.act?.kind==='block',event:s.events.find(e=>e.type==='footfall'||e.type==='land')?.type}
}
function sample(id,mode,swap='',height=2,release=60){
 let s=create(id,mode==='fall'?height:0,swap),frames=[record(s)],land,guard,stop,face,travel,top,planted=0
 for(let i=1;i<=150;i++){
 let p=mode==='fall'?[0,land?127:0,0]:i<=release?[0,127,0]:mode==='turn'?[127,0,0]:[0,0,0]
 if(mode==='fall'&&land&&!guard&&step(s,BTN.GUARD).hero.act?.kind==='block')guard=i-land
 s=step(s,p)
 let h=record(s)
 frames.push(h)
 if(h.g&&!land&&mode==='fall')land=i
 if(i>release){
 if(!stop&&h.v<1e-6)stop=i-release
 if(!face&&h.a>=Math.PI/2-1e-6)face=i-release
 if(!travel&&Math.abs(s.hero.v[1])<1e-6)travel=i-release
 }
 if(!top&&h.v>=s.card.ground.run-1e-6)top=i
 if(h.event==='footfall')planted++
 }
 let last=frames.at(-1),m={start:frames[release].y,carry:last.y-frames[release].y,top,stop,face,travel,land,guard,planted}
 if(land){m.first=frames[land+1].y;m.lag=frames[land].lag;m.after=frames[land+12].y}
 return {frames,m}
}

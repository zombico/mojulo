import {footwork} from './footwork.js';
import {knightPose} from './knight.js';
// Fixed-step, metre-scale lock-on combat. No rendering or wall clock in this module.
// Coordinates are X,Z. Yaw zero points along +Z for the opponent and -Z for the knight.
export function encounter(duel) {
 const {body,shield,moves,phases,plan}=duel;
 const {sin,cos,hypot,min,max,abs,PI}=Math;
 const sat=x=>min(1,max(0,x));
 const ease=t=>sat(t)**2*(3-2*sat(t));
 const angle=a=>Math.atan2(sin(a),cos(a));
 const player={x:0,z:4.6,yaw:0,hp:1,energy:1,flasks:2,action:'idle',age:0,duration:0,
   vx:0,vz:0,gait:0,moving:0,side:0,forward:0,guard:0,flash:0,delay:0,combo:0,hit:false,parry:0};
 const boss={x:0,z:-1.5,yaw:0,hp:1,mode:'pursue',age:0,wait:1.3,phase:0,
   move:moves[0],gait:0,moving:0,flash:0,stagger:0,guard:shield?.max??0,delay:0,hit:false};
 const g={soul:duel.hero.soul,player,boss,time:0,status:'playing',events:[],camera:0,shake:0,freeze:0,count:0,buffer:null};
 const p=player,b=boss;
 const dist=()=>hypot(p.x-b.x,p.z-b.z);
 const bearing=()=>Math.atan2(p.x-b.x,p.z-b.z);
 const inside=(who,r)=>{const k=min(1,r/max(.001,hypot(who.x,who.z)));who.x*=k;who.z*=k};
 const event=(name,force=0,point)=>{g.events.push({name,time:g.time,point});g.shake=max(g.shake,force)};
 function action(name,duration,cost=0){
   p.action=name;p.duration=duration;p.age=0;p.hit=false;
   p.energy=max(0,p.energy-cost);if(cost)p.delay=.56;
 }
 function pursue(wait){
   b.mode='pursue';b.age=0;b.wait=wait;b.hit=false;
 }
 function choose(){
   const weights=phases[b.phase].moves;
   const pool=moves.filter(m=>weights[m.id]&&(!g.count||b.move.id!==m.id));
   if(!pool.length)return moves[0];
   if(!g.count)return moves[0];
   if(dist()>5.8){
     const attack=pool.find(m=>m.id==='rampage'||m.id==='shield-drive'||m.id==='adder-thrust');
     if(attack)return attack;
   }
   const total=pool.reduce((n,m)=>n+weights[m.id],0);
   let pick=((g.count*.61803398875+.11)%1)*total;
   for(const move of pool){pick-=weights[move.id];if(pick<0)return move}
   return pool[0];
 }
 function windup(){
   b.move=choose();g.count++;b.mode='attack';b.age=0;b.hit=false;
   b.target=[p.x,p.z];b.parried=false;b.locked=false;b.recoil=null;b.entry=0;
   event('tell');
 }
 function breakGuard(){
   b.mode='broken';b.age=0;b.stagger=shield.break;b.guard=0;
   event('break',.08);g.freeze=.085;
 }
 // Segment versus upright capsule, using a clamped vertical contact band.
 // World units are metres. Return the nearest point on the weapon for FX.
 function touch(points,x,z,r,lo,hi){
   let best=null,error=Infinity;
   for(let j=0;j<points.length;j++){
     const a=points[j],c=points[j+1]||a,dx=c[0]-a[0],dz=c[2]-a[2];
     const t=sat(((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz||1));
     const q=a.map((v,i)=>v+t*(c[i]-v));
     const d=hypot(q[0]-x,q[2]-z,q[1]-max(lo,min(hi,q[1])));
     if(d<=r&&d<error){best=q;error=d}
   }
   return best;
 }
 function strike(){
   const heavy=p.action==='heavy';
   if(dist()>duel.reach+(heavy?.28:0)||abs(angle(bearing()-p.yaw))>1.25)return;
   const front=abs(angle(bearing()-b.yaw))<1.18;
   const matrix=knightPose(g,['sword']);
   const blade=[.16,.16+duel.hero.blade].map(l=>[0,4,8].map(i=>matrix[i+3]*.001+l*matrix[i+1]));
   const guarding=shield&&front&&(b.mode==='pursue'||b.mode==='attack'&&b.age<.42)&&b.guard>0;
   const point=touch(blade,b.x,b.z,guarding?.79:.48,.46,1.86);
   if(!point)return;
   p.hit=true;
   const open=b.mode==='broken'||b.mode==='attack'&&b.age>=b.move.open.at;
   if(guarding){
     b.guard=max(0,b.guard-shield.cost);b.delay=1;
     p.x+=sin(p.yaw)*.18;p.z+=cos(p.yaw)*.18;
     event('clang',.032,point);g.freeze=.046;
     if(!b.guard)breakGuard();
     return;
   }
   // A tired heavy swing keeps its reach but loses follow-through.
   const modifier=open?1.66:front?(shield?.19:.28):1.15;
   b.hp=max(0,b.hp-(heavy?(.054+.038*sat(p.energy/.12)):.051)*modifier*(shield?.79:1));
   b.flash=.14;g.freeze=heavy?.08:.044;event(open?'punish':'steel',heavy?.064:.03,point);
   if(!b.hp){g.status='won';event('won');}
 }
 function contact(h){
   const dx=p.x-b.x,dz=p.z-b.z;
   const along=sin(b.yaw)*dx+cos(b.yaw)*dz;
   const cross=cos(b.yaw)*dx-sin(b.yaw)*dz;
   const u=sat((b.age-h.at)/h.for);
   if(b.move.track){
     const {track,radius}=b.move;
     const k=((b.entry||0)+(1-(b.entry||0))*u)*(track.length-1),i=Math.floor(k),a=track[i],c=track[i+1]||a;
     const v=a.map((x,j)=>(x+(c[j]-x)*(k-i))*.001);
     const points=[];
     for(let j=0;j<v.length;j+=3)points.push([b.x+cos(b.yaw)*v[j]+sin(b.yaw)*v[j+2],v[j+1],b.z-sin(b.yaw)*v[j]+cos(b.yaw)*v[j+2]]);
     const guard=p.action==='guard';
     const shift=guard?.55:0;
     return touch(points,p.x-sin(p.yaw)*shift,p.z-cos(p.yaw)*shift,radius+(guard?.43:.34),.32,1.54);
   }
   if(h.shape==='line'){
     // A travelling ram only hurts on contact with its body.
     if(b.move.charge)return dist()<1.68;
     return along>=-.05&&along<=h.to[0]+.18&&abs(cross)<h.width*.5+.19;
   }
   if(h.shape==='sweep')return dist()<h.reach&&abs(angle(bearing()-b.yaw-h.from-(h.to-h.from)*u))*dist()<h.beam+.35;
   if(h.shape==='ring')return abs(dist()-h.from-(h.to-h.from)*u)<h.band*.5+.18;
   return hypot(p.x-b.target[0],p.z-b.target[1])<h.r+.1;
 }
 function hurt(h,point){
   if(!Array.isArray(point))point=undefined;
   if(p.action==='roll'&&p.age<body.dive.iframes)return;
   b.hit=true;
   if(p.action==='guard'&&h.shape!=='disc'&&h.shape!=='ring'){
     if(b.move.track&&!b.move.charge&&(p.parry>0||p.energy>=.32)){
       b.recoil={time:performance().time,at:b.age};
     }
     if(p.parry>0&&!b.move.charge){
       b.parried=true;event('parry',.045,point);
       p.energy=min(1,p.energy+.3);g.freeze=.09;return;
     }
     const cost=b.move.charge?.62:.32;
     if(p.energy>=cost){
       p.energy-=cost;p.delay=.55;event('block',.035,point);g.freeze=.046;return;
     }
     p.energy=0;event('crack');
   }
   p.hp=max(0,p.hp-h.harm);p.flash=.32;p.delay=.65;
   action('hurt',.42);g.buffer=null;event('wound',.095,point);g.freeze=.075;
   p.x+=sin(p.yaw)*.32;p.z+=cos(p.yaw)*.32;
   if(!p.hp){g.status='lost';event('lost');}
 }
 function tick(dt,input={}){
   if(g.status!=='playing')return;
   if(input.press)g.buffer={id:input.press,ttl:.19};
   if(g.freeze>0){g.freeze-=dt;return;}
   g.time+=dt;p.age+=dt;b.age+=dt;
   for(const k of ['parry','delay','flash'])p[k]=max(0,p[k]-dt);
   for(const k of ['delay','flash'])b[k]=max(0,b[k]-dt);
   g.shake*=Math.exp(-16*dt);
   if(g.buffer&&(g.buffer.ttl-=dt)<0)g.buffer=null;
   const startX=p.x,startZ=p.z;
   const a=bearing(),side=input.side||0,fwd=input.forward||0;
   const length=max(1,hypot(side,fwd)),dx=(side*cos(a)-fwd*sin(a))/length,dz=(-side*sin(a)-fwd*cos(a))/length;
   if(p.duration&&p.age>=p.duration)action('idle',0);
   if(p.action==='guard'&&!input.guard)action('idle',0);
   if(!p.duration){
     p.yaw=a;
     const cmd=g.buffer?.id;
     if(cmd){
       g.buffer=null;
       if(cmd==='roll'&&p.energy>=.25){
         action('roll',body.dive.dur,.25);event('roll');
         const l=hypot(dx,dz);
         p.roll=l>.1?[dx/l,dz/l]:[sin(a),cos(a)];
       }else if(cmd==='heal'&&p.flasks&&p.hp<1){
         action('heal',1.15);event('flask');
       }else if((cmd==='cut'||cmd==='heavy')&&p.energy>=(cmd==='cut'?.22:.38)){
         const heavy=cmd==='heavy';action(cmd,heavy?1.04:.66,heavy?.38:.22);
         p.combo=1-p.combo;event('swing');
       }else event('empty');
     }
     if(!p.duration&&input.guard&&p.action!=='guard'){action('guard',0);p.parry=.16;}
   }
   const canWalk=!p.duration;
   const guard=p.action==='guard';
   p.guard+=(Number(guard)-p.guard)*min(1,dt*19);
   if(!p.delay&&p.action!=='hurt')p.energy=min(1,p.energy+dt*(guard?.12:.39));
   let vx=0,vz=0;
   if(canWalk){
     // Keep full forward pace. A lateral pass is shorter and backpedalling
     // is slower. Braking is quicker than launching in plate armour.
     const speed=body.speed*(guard?.46:1)*(1-.28*abs(side/length)-.32*max(0,-fwd/length));
     const ax=dx*speed-p.vx,az=dz*speed-p.vz;
     const rate=ax*p.vx+az*p.vz<0?52:33;
     const k=min(1,rate*dt/max(.00001,hypot(ax,az)));
     vx=p.vx+=ax*k;vz=p.vz+=az*k;
   }else p.vx=p.vz=0;
   if(p.action==='roll'){
     const speed=body.dive.dist/body.dive.dur*PI*.5*sin(PI*p.age/p.duration);
     vx=p.roll[0]*speed;vz=p.roll[1]*speed;
   }
   if(p.action==='cut'||p.action==='heavy'){
     const impact=p.action==='cut'?.28:.585;
     const step=dist()>1.45?max(0,1-abs(p.age-impact+.09)/.17)*3.3:0;
     vx=-sin(p.yaw)*step;vz=-cos(p.yaw)*step;
     if(!p.hit&&p.age>=impact-.034&&p.age<=impact+.085)strike();
   }
   if(p.action==='heal'&&p.age>.78&&!p.hit){p.hit=true;p.flasks--;p.hp=min(1,p.hp+.43);event('heal');}
   p.x+=vx*dt;p.z+=vz*dt;
   if(g.status!=='playing')return;
   let speed=0;
   if(b.mode==='broken'){
     if(b.age>=b.stagger){b.guard=shield.max;pursue(.55);}
   }else if(b.mode==='pursue'){
     if(!b.phase&&b.hp<=phases[1].below){b.phase=1;event('phase',.06);}
     b.yaw+=angle(a-b.yaw)*min(1,dt*(shield?2.35:4.6));
     if(shield&&!b.delay)b.guard=min(shield.max,b.guard+dt*shield.regen);
     const gap=moves[0].track?(shield?1.75:2.13):(shield?4:2.45);
     const reach=moves[0].track?(shield?1.87:2.41):(shield?Infinity:3.18);
     speed=dist()>gap?(b.phase?2.45:1.8):0;
     if(b.age>=b.wait&&(dist()<reach||b.age>b.wait+1.8))windup();
   }else{
     const h=b.move.hazards[0];
     if(b.age<h.at*.66){
       b.yaw+=angle(a-b.yaw)*min(1,dt*6);b.target=[p.x,p.z];
     }else if(!b.locked){
       b.locked=true;
       const m=b.move;
       if(m.track&&m.start<m.impact){
         const gap=dist()-(p.action==='guard'?.55:0);
         const stretch=m.id==='gravefall'?sat((gap-1.15)/1.12):sat((gap-1.25)/.41);
         b.entry=stretch*(m.impact-m.start)/(m.activeEnd-m.start);
       }
     }
     if(b.move.charge&&b.age>=h.at&&b.age<h.at+h.for)speed=11.5;
     if(b.age>=h.at&&b.age<h.at+dt)event('release',.025);
     if(!b.hit&&b.age>=h.at&&b.age<h.at+h.for){
       const point=contact(h);
       if(point)hurt(h,point);
     }
     if(b.parried&&g.freeze<=0){
       b.age=b.move.open.at;b.parried=false;
       if(b.recoil)b.recoil.at=b.age;
     }
     if(b.hit&&b.move.charge)speed=0;
     if(b.age>=b.move.open.at+b.move.open.for)pursue(phases[b.phase].tempo*.56);
   }
   b.x+=sin(b.yaw)*speed*dt;b.z+=cos(b.yaw)*speed*dt;
   b.gait+=speed*dt*3.28;b.moving+=(min(1,speed)-b.moving)*min(1,dt*12);
   inside(b,plan.radius-1.5);
   const separation=max(0,1.17-dist()),ray=bearing();
   p.x+=sin(ray)*separation;p.z+=cos(ray)*separation;inside(p,plan.radius-.18);
   footwork(p,dt,p.x-startX,p.z-startZ);
   if(p.stride.impact)event(p.stride.impact);
   g.camera+=angle(bearing()-g.camera)*min(1,dt*8);
 }
 function performance(subject=b){
   const m=subject.move,h=m.hazards[0],end=m.open.at+m.open.for;
   const entry=m.track?m.start+(subject.entry||0)*(m.activeEnd-m.start):m.impact;
   const t=subject.mode==='broken'?m.impact+.22:subject.mode!=='attack'?0:subject.age<h.at?
     subject.age*m.impact/h.at+(entry-m.impact)*ease((subject.age/h.at-.66)/.34):m.impact+(subject.age-h.at)*(m.end-m.impact)/(end-h.at);
   const u=sat((subject.age-h.at)/h.for);
   let time=m.track&&subject.mode==='attack'&&subject.age>=h.at?
     entry+(m.activeEnd-entry)*u+(m.end-m.activeEnd)*sat((subject.age-h.at-h.for)/(end-h.at-h.for)):t;
   if(subject.mode==='attack'&&subject.recoil){
     const {time:hit,at}=subject.recoil;
     const dt=subject.age-at;
     time=(hit-.25*ease(dt/.19))*(1-ease((dt-.19)/(end-at-.19)));
   }
   let yaw=subject.yaw;
   if(subject.mode==='attack'&&m.extra){
     if(!m.track&&h.shape==='sweep')yaw+=1.16*(ease(subject.age/h.at)-2*ease(u)+ease((subject.age-h.at-h.for)/.7));
     if(h.shape==='ring')yaw+=2*PI*ease(u);
   }
   return {time,action:m.action,yaw};
 }
 return {g,tick,performance};
}

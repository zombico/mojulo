// Fixed-step animation, after collision resolution. All lengths in metres.
// A planted boot owns a world transform until the next toe-off.
export function footwork(p,dt,dx,dz){
 const {hypot,min,max,abs,cos,sin,PI}=Math;
 const clamp=(x,a,b)=>max(a,min(b,x));
 const wrap=x=>Math.atan2(sin(x),cos(x));
 const ease=t=>t*t*(3-2*t);
 const smooth=(x,y,k)=>x+(y-x)*(1-Math.exp(-k*dt));
 const f=p.stride??={feet:[],next:-1,delay:0,vx:0,vz:0,bank:0,push:0,landing:0,trail:0};
 const c=cos(p.yaw),s=sin(p.yaw);
 const rolling=p.action==='roll',attack=p.action==='cut'||p.action==='heavy';
 const speed=hypot(dx,dz)/dt;
 const drive=!p.duration?min(4.2,speed):0;
 const run=clamp((drive-1.85)/2.35,0,1);
 const side=drive?(dx*c-dz*s)/dt:0,forward=drive?(-dx*s-dz*c)/dt:0;
 const travel=drive>.16;
 const vx=travel?dx/dt:0,vz=travel?dz/dt:0;
 f.bank=smooth(f.bank,clamp((side-(f.vx*c-f.vz*s))*.38,-1,1),14);
 f.push=smooth(f.push,clamp((forward+f.vx*s+f.vz*c)*.38,-1,1),14);
 f.trail=smooth(f.trail,side/4.2,7);
 f.vx=smooth(f.vx,vx,10);f.vz=smooth(f.vz,vz,10);
 f.impact=null;
 p.side=smooth(p.side,side/4.2,16);
 p.forward=smooth(p.forward,forward/4.2,16);
 p.moving=smooth(p.moving,min(1,drive/2.8),17);
 f.landing=smooth(f.landing,0,10);
 const lateral=clamp(abs(side)/2.4,0,1);
 const cadence=clamp(.302-.029*drive-.041*lateral,.165,.30);
 const base=(leg,lead=0)=>{
   const width=.184+.036*p.guard-.057*run+.074*lateral;
   const stagger=(.135+.07*p.guard-.123*run)*(1-.73*lateral);
   const x=leg*width,z=leg*stagger;
   return {x:p.x+c*x+s*z+vx*lead,z:p.z-s*x+c*z+vz*lead,
     yaw:p.yaw-leg*(.19-.13*run)-side*.14};
 };
 if(!f.feet.length||rolling||f.rolling){
   f.feet=[-1,1].map(leg=>({leg,...base(leg),lift:0,pitch:0}));
   if(!rolling&&f.rolling){f.landing=1;f.impact='land';}
   f.rolling=rolling;f.delay=0;f.next=-1;
   if(rolling)return;
 }
 f.delay-=dt;
 const launch=travel&&!f.travel;
 if(launch)f.next=abs(side)>abs(forward)?Math.sign(side):forward>0?1:-1;
 f.travel=travel;
 const error=b=>{const q=base(b.leg);return hypot(q.x-b.x,q.z-b.z)+.08*abs(wrap(q.yaw-b.yaw))};
 const free=f.feet.filter(b=>!b.swing);
 // Release a support early on a sharp turn or when a lunge would
 // carry the hips beyond leg reach.
 const limit=b=>{
   const x=b.x-p.x,z=b.z-p.z;
   const trailing=x*vx+z*vz<=0;
   return (trailing&&hypot(c*x-s*z-b.leg*.11,s*x+c*z)>.305)||b.leg*(c*x-s*z)<.075;
 };
 const release=free.find(limit);
 if((f.delay<=0||release)&&free.length){
   const b=release||(travel?free.find(b=>b.leg===f.next):free.sort((a,b)=>error(b)-error(a))[0]);
   if(b&&(travel||error(b)>.052)){
     const duration=launch?.185:travel?cadence*(.95+.32*run+.24*lateral):attack?.143:.165;
     b.swing={x:b.x,z:b.z,yaw:b.yaw,elapsed:0,duration,run,travel};
     f.next=-b.leg;f.delay=launch?.128:travel?cadence:duration;
   }
 }
 for(const b of f.feet){
   const a=b.swing;
   if(!a)continue;
   const t=min(1,(a.elapsed+=dt)/a.duration);
   const reach=a.travel&&travel?max(0,a.duration*(1-t)+cadence*(.39-.14*lateral)):0;
   const target=base(b.leg,reach);
   const blend=ease(t);
   b.x=a.x+(target.x-a.x)*blend;
   b.z=a.z+(target.z-a.z)*blend;
   // Keep the airborne boot in its own lane, including on a reversal.
   const rx=b.x-p.x,rz=b.z-p.z;
   const across=b.leg*clamp(b.leg*(rx*c-rz*s),.078,.491);
   const along=clamp(rx*s+rz*c,-.419,.419);
   b.x=p.x+c*across+s*along;b.z=p.z-s*across+c*along;
   b.yaw=a.yaw+wrap(target.yaw-a.yaw)*blend;
   const arc=sin(PI*t);
   b.lift=arc*(a.travel?.084+.115*a.run:.055);
   b.pitch=arc*(-.38-.45*a.run+.62*t);
   if(t===1){
     if(a.travel&&hypot(b.x-a.x,b.z-a.z)>.1)f.impact=b.leg<0?'stepL':'stepR';
     b.swing=null;b.pitch=b.lift=0;
   }
 }
 if(travel)p.gait+=PI*dt/cadence;
 // Lower the pelvis when either support leg approaches full extension.
 f.drop=0;f.transfer=0;
 for(const b of f.feet){
   const x=b.x-p.x,z=b.z-p.z;
   b.localX=c*x-s*z;b.localZ=s*x+c*z;
   const reach=hypot(b.localX-b.leg*.108,b.localZ);
   f.drop=max(f.drop,min(.115,max(0,reach-.25)*.46-b.lift));
   f.transfer-=b.leg*b.lift*.22;
 }
}

// Gallery rehearsal uses gameplay commands and the same fixed-step solver.
// The offstage lock target stays out of weapon range. Seek by replaying ticks.
export function rehearse(duel,simulate){
 const labels=['Advance and retreat','Shield steps','Evasion','Blade work'];
 const lengths=[492,534,546,504];
 let run,index=0,frame=0;
 function seek(k,t){
   const end=Math.max(0,Math.min(lengths[k],Math.round(t*120)));
   if(!run||k!==index||end<frame){
     run=simulate(duel);index=k;frame=0;
     run.g.player.z=3;
     run.g.boss.wait=Infinity;
   }
   while(frame<end){
     const i=frame++,between=(a,b)=>Number(i>=a&&i<b);
     const controls=[
       {forward:between(49,184)-between(242,432)},
       {guard:between(38,450),side:between(72,224)-between(263,415)},
       {side:between(42,66)-between(274,298),press:i===54||i===286?'roll':null},
       {press:i===56||i===142?'cut':i===282?'heavy':null}
     ][index];
     run.g.boss.x=0;run.g.boss.z=-6;
     run.tick(1/120,controls);run.g.events.length=0;
   }
   return run.g;
 }
 return {labels,lengths,seek};
}

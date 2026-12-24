// Bell Diver. All gameplay clocks count simulation steps.
function init(seed=1){
  const decks=[[0,0,0,5],[0,2,16,4.6],[-7,4,31,4.5],[2,6,46,5]].map(([x,y,z,r])=>({x,y,z,r}));
  const bells=decks.slice(1).map(({x,y,z},id)=>({x,y:y+3.2,z,id,hp:id+1,wind:0,cd:id?42:50,next:id?'red':'gold'}));
  return {seed,frame:0,hero:{x:0,y:0,z:0,yaw:0,vx:0,vy:0,vz:0,hp:5,air:100,mode:'idle',t:0,ground:true,inv:0},
    decks,bells,shots:[],fx:[],stage:0,target:0,status:'play',hint:'Catch gold near your chest',stop:0,prev:{},q:{a:0,b:0,x:0,y:0},
    catches:0,hits:0,damage:0};
}
function view(s){return s}
function tick(s,p={}){
  if(s.status!=='play')return;
  s.frame++;
  const h=s.hero,b=s.bells[s.target],d=s.decks[s.stage],q=s.q;
  const dist=(m,n,off=0)=>Math.hypot(m.x-n.x,m.z-n.z,m.y-n.y-off);
  const effect=(kind,m)=>s.fx.push({kind,x:m.x,y:m.y,z:m.z,life:24});
  const mode=m=>{h.mode=m;h.t=0};
  for(const k of ['a','b','x','y']){
    if(p[k]&&!s.prev[k])q[k]=8;
    s.prev[k]=!!p[k];
  }
  if(s.stop>0){s.stop--;return}
  s.fx=s.fx.filter(e=>--e.life>0);
  h.t++; if(h.inv>0)h.inv--;
  const damage=()=>{
    h.hp--;s.damage++;h.inv=35;s.stop=5;effect('hurt',h);mode('hurt');
    if(h.hp<=0){s.status='lost';s.hint='Hull breached'}
  };
  const free=()=>mode(h.ground?'idle':'air');
  if(h.mode==='catch'&&h.t>=12)mode('recover');
  const duration={recover:17,hurt:13,jet:8,land:h.lag,strike:17};
  if(h.t>=duration[h.mode])free();
  let x=p.lx||0,z=p.ly||0;
  const norm=Math.max(1,Math.hypot(x,z));x/=norm;z/=norm;
  h.yaw=Math.atan2(b.x-h.x,b.z-h.z);
  if(h.mode==='ride'){
    const u=Math.min(1,h.t/h.rideLen),a=h.start;
    h.x=a.x+(a.tx-a.x)*u;h.z=a.z+(a.tz-a.z)*u;
    h.y=a.y+(b.y-.8-a.y)*u+2.6*4*u*(1-u);
    if(u===1){mode('air');h.vy=1.5;h.grace=11}
  }
  if(['run','idle','air'].includes(h.mode)){
    if(q.b){q.b=0;mode('catch')}
    else if(q.y&&!h.ground){q.y=0;h.vy=-20;h.grace=0;mode('dive')}
    else if(q.a&&(h.ground||h.air>=50)){
      q.a=0;h.grace=0;
      if(h.ground){h.vy=7.8;mode('air')}
      else{h.air-=50;h.vy=10;mode('jet');effect('jet',h)}
      h.ground=false;
    }else if(q.x){q.x=0;mode('strike');h.grace=0}
  }
  for(const k in q)q[k]=Math.max(0,q[k]-1);
  if(h.mode!=='ride'){
    const speed=['dive','land','hurt'].includes(h.mode)?0:h.mode==='strike'?2:5.5;
    const approach=(v,w)=>v+Math.max(-.7,Math.min(.7,w-v));
    h.vx=approach(h.vx,x*speed);h.vz=approach(h.vz,z*speed);
    h.x+=h.vx/60;h.z+=h.vz/60;
    let old=h.y;
    if(h.grace>0)h.grace--;
    else if(h.mode!=='strike'||h.t>=8){h.vy=Math.max(-25,h.vy-25/60);h.y+=h.vy/60}
    h.ground=false;
    for(const deck of s.decks){
      if(old>=deck.y&&h.y<=deck.y&&Math.hypot(h.x-deck.x,h.z-deck.z)<=deck.r){
        h.ground=true;h.y=deck.y;
        if(h.mode==='dive'||h.vy< -12){h.lag=h.mode==='dive'?14:8;mode('land');effect('land',h);h.air=100}
        h.air=Math.min(100,h.air+3);h.vy=0;break;
      }
    }
    if(['idle','air','run'].includes(h.mode)){
      let m=h.ground?(Math.hypot(h.vx,h.vz)>.1?'run':'idle'):'air';
      if(m!==h.mode)mode(m)
    }
    if(h.y<d.y-5){
      damage();Object.assign(h,{x:d.x,y:d.y,z:d.z,vx:0,vy:0,vz:0,ground:true,air:100,grace:0});
      s.shots=[];b.wind=0;b.cd=42;
      if(s.status==='lost')return
    }
  }
  if(h.mode==='strike'&&h.t===5){
    if(dist(b,h,.85)<=2.18){
      b.hp--;s.hits++;s.stop=6;effect(b.hp?'hit':'break',b);
      h.vy=0;h.grace=16;
      if(!b.hp){
        s.stage++;s.target=Math.min(2,s.stage);h.hp=Math.min(5,h.hp+1);
        s.shots=[];s.stop=10;
        if(s.stage===3){s.status='won';s.hint='Dawn restored';return}
      }else{
        b.y+=b.id===2&&b.hp===1?3.15:.72;
        b.wind=0;b.cd=92;b.next='gold'
      }
    }else effect('miss',h);
  }
  if(b.hp&&h.mode!=='ride'){
    if(b.cd>0)b.cd--;
    else if(!b.wind)b.wind=b.next==='red'?40:32;
    else if(--b.wind===0){
      const kind=b.next,v=(kind==='red'?11:8)+s.stage*1.4,k=v/Math.max(.1,dist(b,h,.85));
      s.shots.push({x:b.x,y:b.y,z:b.z,vx:(h.x-b.x)*k,vy:(h.y+.85-b.y)*k,vz:(h.z-b.z)*k,kind,life:240});
      b.next=kind==='gold'&&s.stage?'red':'gold';b.cd=kind==='red'?38:124;
    }
  }
  for(const m of s.shots){
    m.x+=m.vx/60;m.y+=m.vy/60;m.z+=m.vz/60;m.life--;
    const r=dist(m,h,.85);
    if(m.kind==='gold'&&h.mode==='catch'&&r<1.95){
      mode('ride');s.stop=5;s.catches++;effect('catch',m);
      const len=Math.hypot(b.x-h.x,b.z-h.z),k=1.22/Math.max(.01,len);
      h.start={x:h.x,y:h.y,z:h.z,tx:b.x+(h.x-b.x)*k,tz:b.z+(h.z-b.z)*k};
      h.rideLen=Math.max(32,Math.ceil(len*3.4));h.ground=false;h.vx=h.vy=h.vz=h.grace=0;
      b.cd=95;b.wind=0;b.next='gold';s.shots=[];break
    }
    if(r<.77&&!h.inv){damage();m.life=0;if(s.status==='lost')return}
  }
  s.shots=s.shots.filter(m=>m.life>0);
  const incoming=s.shots.find(m=>dist(m,h,.85)<4);
  const here=s.bells[s.target];
  s.hint=h.mode==='ride'?'Strike at the bell':incoming?(incoming.kind==='red'?'Sidestep red':'Catch gold now'):
    dist(here,h,.85)<=2.18?'Strike':here.y>h.y+2.8&&!h.ground&&Math.hypot(here.x-h.x,here.z-h.z)<2?'Jet upward':
    here.next==='red'||s.shots.some(m=>m.kind==='red')?'Sidestep the red note':'Catch gold near your chest';
}
function demo(s,f){
  const h=s.hero,b=s.bells[s.target],p={lx:0,ly:0,rx:0,ry:0,a:false,b:false,x:false,y:false};
  if(s.status!=='play'||s.stop)return p;
  for(const m of s.shots){
    const dx=m.x-h.x,dz=m.z-h.z,r=Math.hypot(dx,dz,m.y-h.y-.85);
    if(m.kind==='red'&&r>4&&r<10&&(dx*m.vx+dz*m.vz)<0){
      const n=Math.hypot(m.vx,m.vz)||1;p.lx=-m.vz/n;p.ly=m.vx/n;
    }
    if(m.kind==='gold'&&r<2.7&&h.mode!=='catch')p.b=true;
  }
  if(['idle','run','air'].includes(h.mode)&&Math.hypot(b.x-h.x,b.z-h.z)<1.7){
    if(b.y-h.y>2.55)p.a=true;
    else p.x=true;
  }
  if(s.stage&&h.mode==='air'&&Math.hypot(b.x-h.x,b.z-h.z)>8)p.y=true;
  return p;
}

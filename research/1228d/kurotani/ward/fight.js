// Kurotani. One step is one 60 Hz tick. All countdowns, buffered input,
// and the swordsman's decisions are in the snapshot. No wall clock or RNG.
const X = 3.65, Z = 5.4, GAP = 1.04;
const clamp = (n,min,max) => Math.max(min, Math.min(n,max));
const distance = (a,b) => Math.hypot(b.x-a.x,b.z-a.z);
const toward = (a,b) => Math.atan2(b.x-a.x,b.z-a.z);
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
function face(a,yaw,speed) {
  a.yaw = wrap(a.yaw + clamp(wrap(yaw-a.yaw),-speed,speed));
}
let wall=()=>false
export function fence(test){wall=test}
function move(a,x,z){
 if(!wall(a.x+x,a.z))a.x+=x
 if(!wall(a.x,a.z+z))a.z+=z
}
export function echo(s){expose(s,1,83)}
function stride(a,d) { move(a,Math.sin(a.yaw)*d,Math.cos(a.yaw)*d); }
function separate(a,b) {
  const d=distance(a,b);
  if (d>=GAP) return;
  const theta = d < .0001 ? a.yaw : toward(a,b);
  const x=Math.sin(theta), z=Math.cos(theta), half=(GAP-d)/2;
  move(a,-x*half,-z*half);
  move(b,x*(GAP-distance(a,b)),z*(GAP-distance(a,b)));
  const rem=GAP-distance(a,b);
  if (rem>0) move(a,-x*rem,-z*rem);
}
function actor(id,z,h) {
  return { id,x:0,z,yaw:h,hp:100,maxHp:100,act:'idle',age:0,duration:0,
    strike:0,spent:false,vx:0,vz:0,locked:false };
}
export function start() {
  return { t:0,end:'',events:[],
    p:{...actor('p',1.94,Math.PI),queue:null,shove:0},
    e:{...actor('e',-1.94,0),rest:33,side:1,round:0,
       shots:0,until:0,drive:0,change:false} };
}
function begin(a,act,duration=0,strike=0) {
  a.act=act; a.duration=duration; a.age=0; a.strike=strike;
  a.spent=false; a.vx=0; a.vz=0; a.locked=false;
}
function event(s,type,a,act=a.act,damage=0) {
  const b=a===s.p ? s.e : s.p;
  const hit=type==='block'||type==='parry';
  s.events.push({type,who:a.id,act,damage,
    x:hit?(a.x+b.x)*.5:a.x, z:hit?(a.z+b.z)*.5:a.z});
}
function attack(s,a,act,strike,duration) {
  begin(a,act,duration,strike);
  event(s,'cue',a);
}
function available(a) {
  return a.act==='idle'||a.act==='run'||a.act==='guard';
}
function walk(a,x,z,speed) {
  const m=Math.hypot(x,z);
  if (m<.02) {
    if (a.act==='run') begin(a,'idle');
    a.vx=a.vz=0;
    return;
  }
  if (a.act==='idle') begin(a,'run');
  a.vx=x/m; a.vz=z/m;
  move(a,x*speed/60,z*speed/60);
}
function player(s,i) {
  const {p,e}=s;
  if (p.shove>0) { stride(p,-.04); p.shove--; }
  if ((p.duration && p.age>=p.duration) ||
      (p.act==='parry' && p.age>=21 && i.guard)) begin(p,'idle');
  let x=i.x||0, z=i.z||0;
  const m=Math.max(1,Math.hypot(x,z)); x/=m; z/=m;
  const yaw=Number.isFinite(i.aim)?i.aim:toward(p,e);
  const key=i.dodge?'dodge':i.parry?'parry':i.attack?'attack':'';
  if (key) p.queue={key,x,z,until:s.t+9};
  if (p.queue && p.queue.until<s.t) p.queue=null;
  if (available(p)) {
    face(p,yaw,.41);
    if (p.queue) {
      const q=p.queue;
      p.queue=null;
      if (q.key==='dodge') {
        begin(p,'dodge',29);
        const mag=Math.hypot(q.x,q.z);
        p.vx=mag>.15?q.x/mag:-Math.sin(p.yaw);
        p.vz=mag>.15?q.z/mag:-Math.cos(p.yaw);
        event(s,'dodge',p);
      } else if (q.key==='parry') begin(p,'parry',28);
      else attack(s,p,'attack',13,37);
    } else {
      if (i.guard && p.act!=='guard') begin(p,'guard');
      if (!i.guard && p.act==='guard') begin(p,'idle');
      walk(p,x,z,p.act==='guard'?1.71:3.55);
      return;
    }
  }
  if (p.act==='dodge') {
    const v=p.age<3?.046:p.age<13?.133:p.age<22?.047:.008;
    move(p,v*p.vx,v*p.vz);
    face(p,yaw,.24);
  } else if (p.act==='attack') {
    if (p.age<=11) face(p,yaw,.44);
    if (p.age>=3 && p.age<=13)
      stride(p,clamp(distance(p,e)-1.23,0,.083));
    if (p.age===6) event(s,'swing',p);
  } else if (p.act==='parry') face(p,yaw,.27);
  else if (p.act==='recoil' || p.act==='hit') {
    if (p.age<=6) stride(p,p.act==='hit'?-.063:-.029);
    face(p,yaw,.16);
  }
}
// A parried cut gives a single opening. On his deepest commitment he
// cannot recover until the second blow. The first hit renews that window.
function expose(s,shots,ticks) {
  const e=s.e;
  e.shots=shots; e.until=s.t+ticks;
  begin(e,'open',ticks);
  event(s,'open',e);
}
function reset(e,delay) {
  begin(e,'idle');
  e.shots=0; e.until=0;
  e.round++; e.side*=-1; e.rest=delay;
}
function choose(s) {
  const {e,p}=s;
  const d=distance(e,p);
  if(e.rank===1&&e.act==='cut')return expose(s,1,68)
  if(e.rank===2&&e.act==='return')return expose(s,1,57)
  if(e.rank===3&&e.act==='guard')return attack(s,e,'thrust',50,70)
  if (e.act==='guard') {
    e.change=false;
    if (d>3) attack(s,e,'thrust',50,70);
    else attack(s,e,'cut',29,48);
  } else if (e.act==='cut' && d<=3.42) {
    attack(s,e,'return',27,45);
  } else if (e.act==='cut' || e.act==='return') {
    if (d>4.9) reset(e,0);
    else attack(s,e,'thrust',50,70);
  } else if (e.act==='thrust') {
    if (e.shots) begin(e,'open',Math.max(1,e.until-s.t));
    else reset(e,38);
  } else if (e.act==='hit' && e.shots && s.t<e.until) {
    begin(e,'open',e.until-s.t);
  } else reset(e, e.act==='hit'?23:16);
}
function stalk(s) {
  const {p,e}=s, d=distance(e,p);
  face(e,toward(e,p),.23);
  if (e.rest<=0 && d<=2.69) {
    // After a cut is turned aside, he changes his opening line once.
    if (e.rank===3||e.rank===4&&e.hp<=51&&e.round%2===0||e.change&&e.rank>=2) attack(s,e,'thrust',50,70);
    else attack(s,e,'cut',37,56);
    e.change=false;
    return;
  }
  // A retreat past sword range draws the point rather than another cut.
  if (e.rest<=0 && d<=4.18 && d>3.23 && e.round>0) {
    e.change=false;
    attack(s,e,'thrust',50,70);
    return;
  }
  const dx=Math.sin(e.yaw), dz=Math.cos(e.yaw);
  let side=e.side;
  if (wall(e.x+dz*side*.74,e.z-dx*side*.74))
    side=e.side=-side;
  const resting=e.rest>0;
  if (resting) e.rest--;
  const f=resting?clamp((d-2.57)*1.65,-1.9,.74):d>3.2?4.1:2.84;
  const across=resting?side*1.04:0;
  walk(e,(dx*f+dz*across)/4.1,(dz*f-dx*across)/4.1,4.1);
}
function opponent(s) {
  const {p,e}=s;
  if (e.duration && e.age>=e.duration) choose(s);
  if (e.act==='idle'||e.act==='run') return stalk(s);
  const d=distance(e,p);
  if (e.act==='guard') {
    face(e,toward(e,p),.32);
    if (e.age<6) stride(e,-.028);
  } else if (e.act==='hit'||e.act==='open') {
    if (e.act==='hit' && e.age<=7) stride(e,-.043);
    if (e.act==='open' && e.age>14) face(e,toward(e,p),.052);
  } else if (e.act==='thrust') {
    if (e.age<=30) {
      face(e,toward(e,p),.19);
      stride(e,clamp((d-2.57)*.08,-.038,.041));
      if (e.age===30) {
        e.locked=true;
        e.drive=clamp(d-.04,1.85,3.35);
      }
    }
    if (e.age===39) event(s,'swing',e);
    if (e.age>=39 && e.age<=50) stride(e,Math.min(e.drive/12,Math.max(0,d-GAP)));
  } else if (e.act==='cut'||e.act==='return') {
    const left=e.strike-e.age;
    if (left>=6) face(e,toward(e,p),.18);
    if (left===8) event(s,'swing',e);
    if (left>=0) stride(e,clamp(d-1.49,0,left>8?.021:.108));
  }
}
function damage(s,a,act,amount) {
  if(a===s.p&&a.ward){
    a.ward=false;event(s,'ward',a,act,0);expose(s,1,72);return;
  }
  a.hp=Math.max(0,a.hp-amount);
  event(s,'hit',a,act,amount);
  if (a.hp<=0) {
    begin(a,'dead',90);
    s.end=a===s.p?'loss':'win';
    event(s,'death',a);
  } else begin(a,'hit',a===s.p?20:18);
}
function inFront(a,b,angle) {
  return Math.abs(wrap(toward(a,b)-a.yaw))<angle;
}
function resolveEnemy(s) {
  const {e,p}=s;
  if (!e.strike||e.spent||e.age<e.strike) return;
  const point=e.act==='thrust', d=distance(e,p);
  const contact=point ? d<2.23 && inFront(e,p,.62) &&
    Math.abs(Math.sin(e.yaw)*(p.z-e.z)-Math.cos(e.yaw)*(p.x-e.x))<.59 :
    d<2.06 && inFront(e,p,1.37);
  if (contact) {
    e.spent=true;
    if (!(p.act==='dodge' && p.age>=4 && p.age<=16)) {
      if (p.act==='parry' && p.age>=1 && p.age<=17 && inFront(p,e,1.66)) {
        event(s,'parry',p,e.act);
        begin(p,'recoil',7);
        e.change=!point;
        expose(s,point?2:1,point?71:62);
      } else if (!point && p.act==='guard' && inFront(p,e,1.5)) {
        event(s,'block',p,e.act);
        p.shove=7;
      } else damage(s,p,e.act,e.rank===1?10:point?26:e.rank===4?18:14);
      return;
    }
  } else if (!point && e.age<e.strike+2) return;
  e.spent=true;
  if (point) {
    // Keep his blade extended during follow-through, but accept a punish
    // as soon as the thrust has missed.
    e.shots=2; e.until=s.t+58;
    event(s,'open',e);
  }
}
function resolvePlayer(s) {
  const {e,p}=s;
  if (p.act!=='attack'||p.spent||p.age<p.strike||p.age>p.strike+2) return;
  if (distance(p,e)>2.02 || !inFront(p,e,1.29)) return;
  p.spent=true;
  const flank=e.act!=='hit' && !inFront(e,p,1.96);
  if ((e.rank===1&&e.round===0&&available(e))||(e.shots && s.t<e.until) || flank) {
    e.shots=Math.max(0,e.shots-1);
    e.until=s.t+49;
    damage(s,e,p.act,17);
  } else {
    event(s,'parry',e,p.act);
    begin(p,'recoil',26);
    if (e.act==='run'||e.act==='idle') begin(e,'guard',14);
  }
}
export function step(s,input={}) {
  s.events=[];
  if (s.end) {
    for (const a of [s.p,s.e]) if (a.age<a.duration) a.age++;
    return s;
  }
  s.t++;
  s.p.age++; s.e.age++;
  player(s,input);
  opponent(s);
  separate(s.p,s.e);
  resolveEnemy(s);
  if (!s.end) resolvePlayer(s);
  return s;
}

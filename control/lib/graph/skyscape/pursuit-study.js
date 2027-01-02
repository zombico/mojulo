import { validFlightTrials } from './flight-limits.js';
// A bounded encounter on the native starfighter desk. A plan issues orders at 10 Hz.
// Both teams decide before any craft moves. Shots already in flight survive their source.
import {buildGroup} from '../worlds/controllable/group.js';
import {pilots} from './pursuit-pilots.js';
import {handlingCraft,rehearsal,rehearsalSource} from './flight-rehearsal.js';

export function buildPursuit(desk,groups){
  const dt=1/30, clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x));
  const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>add(a,b,-1);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=v=>Math.hypot(...v);
  const dist=(a,b)=>norm(sub(a,b)),unit=v=>v.map(n=>n/(norm(v)||1));
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const opposite=(a,b)=>(a<3)!==(b<3);
  let assign;
  groups({TAU:Math.PI*2,registerPreStep:(_,fn)=>{assign=fn;}});
  function intercept(me,e,speed){
    const r=sub(e.p,me.p),k=speed*speed-dot(e.v,e.v),b=dot(r,e.v);
    return add(e.p,e.v,(b+Math.sqrt(b*b+k*dot(r,r)))/k);
  }
  function direct({me,enemies},plan){
    const near=enemies.slice().sort((a,b)=>dist(a.p,me.p)-dist(b.p,me.p))[0];
    const target=plan==='focus'?enemies[0]:plan==='split'?enemies.find(e=>e.id%3===me.id%3)||near:near;
    const d=dist(me.p,target.p);
    return {target:target.id,throttle:plan==='nearest'?.98:d<250?.4:.78,power:me.hit<1?'shields':'even',intent:plan};
  }
  function open(spec,pilots={}){
    const {craft,spacing,shape,offset,red,blue}=spec;
    const world={entities:[],byId:{},time:0,ground:()=>0};
    let tick=0,end=null,bolts=[],orders=[],cofire=0;
    const events=[],tape=[],pilotsInPlay=craft.map((_,i)=>i!==1&&i!==2||spec.wings!=='solo');
    const tracks=craft.map(()=>({next:0,hit:-100,attacker:-1,memo:{},shots:0,hits:0,kills:0,damage:0,assists:0,credits:new Set()}));
    const sims=craft.map((c,i)=>{
      const sign=i<3?1:-1,k=i%3,side=k===0?0:k===1?1:-1;
      const pos=[i<3?490:1540,side*sign*spacing+(i<3?0:offset),side*spacing*.28+(i<3?0:32)];
      const s=desk.open({craft:c,pos,speed:78,lever:78/c.rule.speed,seconds:36,shared:world}),e=s.e;
      e.id='s'+i;e.team=i<3?'blue':'red';e.sfF=[sign,0,0];e.transform.heading=i<3?0:Math.PI;
      e.weapon.energy=e.weapon.energyMax;
      e.rule.mind={aggressiveness:'passive',group:{id:e.team,leader:i<3?'s0':'s3',spacing,travel:shape}};
      world.entities.push(e);world.byId[e.id]=e;
      return s;
    });
    assign(world,null,0);
    for(const [i,{e}] of sims.entries()){
      if(i%3)e.transform.pos.splice(0,2,...e.groupSlot);
      if(!pilotsInPlay[i]){e.gone=true;e.body.hp=0;}
    }
    function observe({e},i){
      const tr=tracks[i];
      return {id:i,p:e.transform.pos.slice(),f:e.sfF.slice(),u:e.sfU.slice(),speed:e.airspeed,top:e.rule.speed,
        v:e.sfF.map(x=>x*e.airspeed),hp:e.body.hp,max:craft[i].body.hp,shield:e.ship.sh.slice(),cap:e.ship.shMax,
        energy:e.weapon.energy,target:orders[i]?.target??-1,hit:world.time-tr.hit,attacker:tr.attacker};
    }
    const snapshot=()=>sims.map(observe);
    function decide(a,i,handoff){
      const me=a[i],enemies=a.filter(e=>e.hp&&opposite(i,e.id)),allies=a.filter(e=>e.hp&&i!==e.id&&!opposite(i,e.id));
      const o={me,enemies,allies,t:world.time,memo:tracks[i].memo,add,sub,dot,norm,unit,dist,intercept:e=>intercept(me,e,craft[i].weapon.projectileSpeed)};
      const plan=i>=3?red:blue;
      const order=pilots[plan]?pilots[plan](o):direct(o,plan);
      const tell=handoff?.command||spec.wings;
      if(i===1||i===2){
        const lead=a[0],mark=enemies.find(e=>e.id===(handoff?.mark??lead.target));
        if(tell==='assist'&&mark&&lead.hp)return {...direct(o,'nearest'),target:mark.id,intent:'On lead target'};
        if(tell==='free')return direct(o,'nearest');
      }
      return order;
    }
    function stick(me,goal,cmd,w,e){
      const aim=goal?intercept(me,goal,w.projectileSpeed):add(me.p,me.f);
      const d=unit(sub(cmd.aim||aim,me.p)),ahead=dot(d,me.f),lat=dot(d,cross(me.u,me.f)),high=dot(d,me.u);
      const k=1-.3*Math.abs(me.speed/(e.topSpeed||me.top)-1/3);
      const power=cmd.power||'even';
      const route=power==='even'||e.ship.pow[power]<4?power:null;
      const targetDir=unit(sub(aim,me.p));
      return {yaw:-14*Math.atan2(lat,ahead)/(e.rule.yawRate*k),pitch:14*Math.atan2(high,Math.max(.01,ahead))/(e.rule.pitchRate*k),
        forward:16*(clamp(cmd.throttle??.6,spec.floor??.42)-e.lever),power:tick%3===0?route:null,
        fire:!!goal&&cmd.fire!==false&&dist(me.p,aim)<(spec.reach??255)&&dot(me.f,targetDir)>Math.cos(.0105+7.9/Math.max(10,dist(me.p,aim)))};
    }
    function fire(i,a){
      const e=sims[i].e,w=e.weapon,r=tracks[i];
      if(tick<r.next||w.energy<w.energyCost)return;
      w.energy-=w.energyCost;r.shots++;r.next=Math.max(tick,r.next)+30/w.rof;
      bolts.push({i,p:a.p.slice(),v:a.f.map(x=>x*w.projectileSpeed),life:Math.round(w.fuse/dt),r:w.projRadius,d:w.damage});
    }
    function resolve(a){
      const pending=[];
      bolts=bolts.filter(b=>{
        const to=add(b.p,b.v,dt);
        let when=2,j=-1;
        for(const e of a){
          if(!e.hp||!opposite(b.i,e.id))continue;
          const m=sims[e.id].e,z=sub(b.p,e.p),v=sub(sub(to,m.transform.pos),z);
          const r=m.body.radius+b.r,A=dot(v,v),B=dot(v,z),C=dot(z,z)-r*r,D=B*B-A*C;
          if(C>0&&(D<0||B>=0||!A))continue;
          const u=C<=0?0:C/(-B+Math.sqrt(D));
          if(u<=1&&u<when){when=u;j=e.id;}
        }
        if(j>=0){pending.push({b,j,when});return false;}
        b.p=to;return --b.life>0;
      });
      for(const {b,j} of pending.sort((x,y)=>x.when-y.when||x.b.i-y.b.i)){
        const e=sims[j].e,tr=tracks[j],src=tracks[b.i];
        if(e.gone)continue;
        const hp=e.body.hp;
        if(!desk.absorb(e,add(e.transform.pos,b.v,-dt),b.d,world))e.body.hp=Math.max(0,hp-b.d);
        tr.hit=world.time;tr.attacker=b.i;tr.credits.add(b.i);src.hits++;src.damage+=hp-e.body.hp;
        events.push({tick,i:b.i,j,kind:e.body.hp===0?'kill':hp>e.body.hp?'hull':'shield',p:e.transform.pos.slice()});
        if(e.body.hp===0){
          e.gone=true;src.kills++;
          for(const id of tr.credits)if(id!==b.i)tracks[id].assists++;
        }
      }
    }
    const count=team=>sims.filter(({e},i)=>!e.gone&&(i<3)===team).length;
    function step({replay,reverse=false,handoff}={}){
      if(end)return;
      const a=snapshot(),ids=a.filter(e=>e.hp).map(e=>e.id);
      if(replay)orders=replay.orders;
      else if(tick%3===0){
        const next=orders.slice();
        for(const i of ids)next[i]=decide(a,i,handoff);
        if(handoff)next[handoff.seat]={target:handoff.mark,intent:"Manual"};
        orders=next;
      }
      const pads=[];
      for(const i of ids){
        const s=sims[i],cmd=orders[i],goal=a.find(e=>e.id===cmd.target&&e.hp&&opposite(i,e.id));
        const c=handoff?.seat===i?handoff.input:stick(a[i],goal,cmd,s.e.weapon,s.e);
        const input=pads[i]=replay?replay.pads[i]:[...s.pad(c),+!!c.fire];
        if(input[5])fire(i,a[i]);
      }
      if(ids.some(i=>i>0&&i<3&&a[0].hp&&orders[i].target===orders[0].target))cofire++;
      tape.push({pads,orders});
      for(const i of reverse?ids.reverse():ids)sims[i].step(pads[i]);
      world.time=++tick*dt;
      resolve(a);
      const b=count(true),r=count(false);
      if(!b||!r)end=b?'win':r?'loss':'draw';
      else if(tick===1080)end='time';
    }
    function grade(){
      const sum=(k,n=3)=>tracks.slice(0,n).reduce((s,r)=>s+r[k],0);
      return {end,seconds:+world.time.toFixed(2),blue:count(true),red:count(false),shots:sum('shots'),hits:sum('hits'),
        hull:+sum('damage').toFixed(2),wingKills:sum('kills')-tracks[0].kills,assists:sum('assists'),shared:+(cofire*dt).toFixed(2)};
    }
    return {step,grade,snapshot,world,tracks,events,tape,sims,get tick(){return tick;},get end(){return end;},get orders(){return orders;},get bolts(){return bolts;}};
  }
  function run(spec,pilots,tape,reverse=false){
    const s=open(spec,pilots);
    while(!s.end)s.step({replay:tape?.[s.tick],reverse});
    return {grade:s.grade(),events:s.events,tape:s.tape,final:s.snapshot()};
  }
  return {open,run,intercept};
}
export const pursuit=buildPursuit(rehearsal,buildGroup);
export const pursuitSource=()=>`(${buildPursuit})(${rehearsalSource()},${buildGroup})`;
export function pursuitCraft(catalog){
  return [1,0,0,1,0,0].map(i=>handlingCraft(catalog[i]));
}

export function rehearsePursuit({flight,trials},catalog){
  if(flight.realm!=='space'||Object.keys(flight).some(k=>k!=='realm'&&k!=='pursuit')||
     !validFlightTrials(trials))throw Error('Expected 1–8 space pursuit trials');
  const craft=pursuitCraft(catalog);
  return {ok:true,saved:false,realm:'space',pursuit:true,trials:trials.map(t=>{
    if(!t||typeof t!=='object'||Array.isArray(t)||
       Object.keys(t).some(k=>!['blue','red','wings','shape','spacing','offset','reach','floor'].includes(k)))
      throw Error('Invalid pursuit trial');
    const {blue='lark',red='split',wings='team',shape='wedge',spacing=86,offset=65,reach=255,floor=.42}=t;
    const basic=['split','nearest','focus'];
    if(![...basic,...Object.keys(pilots)].includes(blue)||!basic.includes(red)||
       !['team','assist','free','solo'].includes(wings)||!['wedge','line'].includes(shape)||
       ![spacing,offset,reach,floor].every(Number.isFinite)||spacing<48||spacing>220||Math.abs(offset)>320||
       reach<100||reach>1800||floor<0||floor>1)throw Error('Check pursuit options against flight-handling');
    return pursuit.run({blue,red,wings,shape,spacing,offset,reach,floor,craft},pilots).grade;
  })};
}

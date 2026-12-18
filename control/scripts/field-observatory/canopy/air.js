import {powerWake} from '../../../lib/graph/effects/power-wake.js';
import {vayoEnvelope} from '../../../lib/graph/rupa/vayo.js';
import {mulberry32} from '../../../lib/graph/vegetation/grow.js';
import {leaves} from './spray.js';
export const duration=8;
const hz=40;
const modes={gust:[4.2,.7],spiral:[0,0],burst:[0,0]};

// Air and attachment response are independent of camera and drawing order.
// One trial tests the weakest petiole on each spray. The mask retains earlier releases.
export function experiment(sites,mode,spin=1,masks=sites.map(()=>0),seed=941){
  const env=vayoEnvelope([0,0,1],{wind:modes[mode],floor:0,reach:10,probes:sites.map(s=>s.slice(0,3))});
  const wake=powerWake({mode,spin,hold:mode==='burst'?.45:1.35,shear:.34});
  const sequence=mulberry32(seed instanceof Array?0:seed);
  const probes=sites.map(([x,y,z],i)=>{
    const d=Math.max(.01,Math.hypot(x,y));
    const gain=env.paths[i]?(.55+.11*z)/(1+.024*d*d):0;
    const h={rx:x,ry:y,dx:x/d,dy:y/d,gain};
    const random=seed instanceof Array?mulberry32(seed[i]):sequence;
    let limit=Infinity,j=0;
    leaves.forEach((_,k)=>{
      const strength=.62+random()*288;
      if(!(masks[i]&(1<<k))&&strength<limit){limit=strength;j=k;}
    });
    return {h,j,limit,delay:mode==='gust'?(x+6)/7:d/9};
  });
  function flow(i,time){
    const {h,delay}=probes[i],t=time-delay;
    if(t<=0||t>3.5)return [0,0];
    if(mode==='gust'){
      const f=Math.sin(Math.PI*Math.min(1,t/1.85))**2*h.gain*.34;
      return [env.wind[0]*f,env.wind[1]*f];
    }
    const v=wake.sample({kind:'branch'},h,t);
    return [v.x,v.y];
  }
  function pose(i,t){
    const [x,y,z,a,b,s,tone]=sites[i], [u,v]=flow(i,t);
    return [x,y,z,a+.44*(v*Math.cos(a)-u*Math.sin(a)),b-.36*(u*Math.cos(a)+v*Math.sin(a)),s,tone,masks[i]];
  }
  const drops=[];
  probes.forEach(({j,limit},i)=>{
    if(limit>3.2*probes[i].h.gain)return;
    for(let step=1;step<=4*hz;step++){
      const start=step/hz,[u,v]=flow(i,start);
      if(Math.hypot(u,v)<limit)continue;
      const [x,y,z,a,b,s]=pose(i,start);
      const l=leaves[j],[px,py]=l.point(0,.5*l.run),lift=.5*l.lift;
      const r=py*Math.cos(b)+lift*Math.sin(b);
      const origin=[x+s*(r*Math.cos(a)-(px-.5)*Math.sin(a)),
        y+s*(r*Math.sin(a)+(px-.5)*Math.cos(a)),z+s*(py*Math.sin(b)-lift*Math.cos(b))];
      drops.push({id:14*i+j,i,j,start,origin,u,v,size:s*l.L,phase:sites[i][7]});
      break;
    }
  });
  drops.sort((a,b)=>a.start-b.start||a.id-b.id);
  // Integrate drag, horizontal impulses, flutter and ground contact once.
  for(const d of drops){
    let [x,y,z]=d.origin,vx=d.u*2.3,vy=d.v*2.3,vz=1.4+Math.hypot(d.u,d.v);
    d.path=[];
    for(let k=0;k<=Math.ceil((duration-d.start)*hz)+1;k++){
      const age=k/hz,phi=d.phase+age*5;
      d.path.push([x,y,z,phi,z===0?0:.76*Math.cos(phi),d.size,d.id,0]);
      if(z===0)break;
      const [u,v]=flow(d.i,d.start+age);
      if(mode==="spiral"){
        const turn=spin*3.2*Math.exp(-age*1.7)/hz;
        [vx,vy]=[vx*Math.cos(turn)-vy*Math.sin(turn),vx*Math.sin(turn)+vy*Math.cos(turn)];
      }
      vx+=(u*4-1.55*vx+.85*Math.cos(phi))/hz;
      vy+=(v*4-1.55*vy+.85*Math.sin(phi))/hz;
      vz+=(-env.g-2.3*vz*Math.abs(vz)+1.3*Math.sin(phi))/hz;
      x+=vx/hz;y+=vy/hz;z=Math.max(0,z+vz/hz);
    }
  }
  function sample(t){
    const attached=sites.map((_,i)=>pose(i,t)),loose=[];
    for(const d of drops){
      if(d.start>t)break;
      attached[d.i][7]|=1<<d.j;
      const f=(t-d.start)*hz,k=Math.min(d.path.length-1,Math.floor(f));
      const p=d.path[k],q=d.path[k+1]||p;
      loose.push(p.map((x,j)=>x+(q[j]-x)*(f-k)));
    }
    return {attached,loose};
  }
  return {sample,drops};
}

export function pack({attached,loose},angle,fraction=1/3){
  const depth=([x,y])=>x*Math.sin(angle)+y*Math.cos(angle);
  const order=attached.map((_,i)=>i).sort((a,b)=>depth(attached[a])-depth(attached[b])||a-b);
  const cut=Math.floor(order.length*fraction);
  return {order,cut,all:new Float32Array(attached.flat()),near:new Float32Array(order.slice(0,cut).flatMap(i=>attached[i])),
    far:new Float32Array(order.slice(cut).flatMap(i=>attached[i])),flight:new Float32Array(loose.flat())};
}

// Reconstruct the IDs suppressed by each drawing input, including reordered
// instances in the hybrid. Checks CPU submissions, not rasterized pixels.
export function audit(packed){
  const {all,order,near,far,cut,flight}=packed;
  function read(data,offset){
    const ids=[];
    for(let i=0;i<data.length/8;i++){
      const layer=data[8*i+7];
      if(!Number.isInteger(layer)||layer<0||layer>=16384)throw Error('Invalid layer');
      for(let j=0;j<14;j++)if(layer&(1<<j))ids.push((offset===null?i:order[offset+i])*14+j);
    }
    return ids;
  }
  const sorted=ids=>ids.sort((a,b)=>a-b).join(',');
  const free=[];
  for(let i=6;i<flight.length;i+=8)free.push(flight[i]);
  const expected=sorted(free);
  const shared=read(all,null),hybrid=read(near,0).concat(read(far,cut));
  if(new Set(free).size!==free.length||sorted(shared)!==expected||sorted(hybrid)!==expected)
    throw Error('Leaf identity mismatch');
  return [shared,shared,shared,hybrid];
}

// Relative game presets. The same terrain hit is used on all four patches.
import {groundField,crater,heightAt} from './ground.js';
import {dirtOf,splashOf} from './debris.js';
import {flow} from './fluid.js';
import {vayoEnvelope,vayoPoints} from './vayo.js';

export function impactPatch(kind){
  const water=kind==='ford',soil=water?'loam':kind;
  const n=81,cell=.05,size=n*cell;
  const field=groundField({soil,origin:[-size/2,-size/2],size:[size,size],cell,soilDepth:.48});
  if(water)field.fluid={matter:'water',d:Array(n*n).fill(.16),q:Array(n*n*4).fill(0)};
  return field;
}

export function terrainImpact(field,at,tier='standard',seed=41){
  const joules=new Map([['light',550000],['standard',2000000],['heavy',3800000]]).get(tier);
  if(!joules)throw RangeError('Unknown game impact');
  if(!Array.isArray(at)||at.length!==2||at.some((v,i)=>!Number.isFinite(v)||v<field.origin[i]||v>=field.origin[i]+field.cell*(i?field.ny:field.nx)))throw RangeError('Impact outside field');
  const z=heightAt(field,...at),hit=crater(field,{at,joules});
  const debris=dirtOf(hit,{soil:field.soil,at,z,joules,seed,packets:82});
  const {nx,cell,origin,fluid}=hit.field;
  const k=Math.floor((at[1]-origin[1])/cell)*nx+Math.floor((at[0]-origin[0])/cell);
  const depth=fluid?.d[k]??0;
  const splash=depth>.01?splashOf({at:[...at,z+depth],speed:hit.radius*6,mass:32*depth,size:.30,seed}):null;
  const envelope=vayoEnvelope([...at,z+depth],{size:hit.radius,wind:[.39,.16],floor:z,reach:3});
  return {hit,debris,splash,envelope,at:[...at],drop:z-heightAt(hit.field,...at)};
}

// The flash and parcels illustrate the launch. The crater solve already
// accounts for the deposited soil, so landing them again would add mass.
export function impactSprites(event,t){
  const {debris,splash,envelope,hit}=event;
  const points=[];
  if(t<0||t>3)return points;
  const r=hit.radius;
  function cloud(flow,count,life,size,tag,gain){
    for(const a of vayoPoints({flow,count,life,size,r,stagger:.06,grow:.84},envelope,t,false)){
      if(a.w>0)points.push([...a.p,a.s,tag,a.w*gain,a.u,points.length]);
    }
  }
  cloud('core',42,.42,r*.66,1,1);
  cloud('smoke',46,1.9,r*.66,2,splash?.12:.36);
  cloud('skirt',60,1.15,r*.55,3,splash?.10:.28);
  if(t<1.6){
    const fan=(parcel,tag,size,copies,drag)=>{
      for(let i=0;i<copies;i++){
        const v=parcel.vel,seed=i*73+v[0]*71+v[2]*13;
        const dt=t-.04*(1+Math.sin(seed));if(dt<0)continue;
        const a=drag?(1-Math.exp(-drag*dt))/drag:dt;
        const g=drag?9.81*(dt-a)/drag:4.905*dt*dt;
        const [x,y,z]=parcel.at.map((x,j)=>x+a*(v[j]*(.91+.17*Math.cos(seed))+.34*Math.sin(seed*3+j))-(j===2?g:0));
        if(Math.abs(x)>2||Math.abs(y)>2||z<heightAt(hit.field,x,y))continue;
        points.push([x,y,z,size*(1+.32*Math.sin(seed)),tag,1,dt,seed]);
      }
    };
    for(const p of debris.clumps)fan(p,4,Math.min(.084,p.size*.54),1,0);
    for(const p of debris.spray.parcels)fan(p,5,.013,5,Math.min(5,debris.spray.drag));
    for(const p of splash?.droplets??[])fan(p,6,.024,5,.55);
  }
  return points.sort((a,b)=>b[1]-a[1]);
}

export function refill(field,seconds){
  if(!field.fluid)return field;
  const next=flow(field,{seconds}).field;
  // Equal exchanges between neighbours damp grid-scale waves without losing water.
  const {d}=next.fluid,delta=new Float64Array(d.length),w=next.nx;
  function exchange(i,j){
    const head=next.h[i]+d[i]-next.h[j]-d[j];
    const share=Math.min(.2*d[i],Math.max(-.2*d[j],.14*head));
    delta[i]-=share;delta[j]+=share;
  }
  for(let i=0;i<d.length;i++){
    if(i%w<w-1)exchange(i,i+1);
    if(i+w<d.length)exchange(i,i+w);
  }
  for(let i=0;i<d.length;i++)d[i]+=delta[i];
  const damping=Math.exp(-seconds*2.2);
  for(let i=0;i<next.fluid.q.length;i++)next.fluid.q[i]*=damping;
  return next;
}

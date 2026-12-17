import {advanceLiquid} from './fluid.js';
import {resolveMatter} from './matter.js';
import {splashOf} from './debris.js';
import {crater,groundField} from './ground.js';
import {surface,launch,travel,displace,waterHeights} from './water-impact.js';

// Sample the same Rupa packet law and crater profile used by offline scenes.
// Rotation at contact keeps repeated events deterministic without a seed table.
export function impactProfiles(cell){
  const packets={};
  for(const [kind,speed,mass,size] of [['step',2.5,4,.095],['stone',8,9,.16],['heavy',14,38,.31]]){
    packets[kind]=splashOf({at:[0,0,0],speed,mass,size,seed:42}).droplets.map(({at,vel,kg})=>
      ({at,vel,r:Math.min(.046,Math.cbrt(kg*.000239))}));
  }
  const n=2*Math.ceil(6/cell)+1,w=n*cell;
  const bed=groundField({size:[w,w],cell,soilDepth:4});
  const {field}=crater(bed,{at:[w/2,w/2],joules:5e7,settle:false});
  const stamp=[];
  field.h.forEach((z,k)=>{if(z)stamp.push([k%n-(n>>1),Math.floor(k/n)-(n>>1),z]);});
  return {packets,stamp,water:resolveMatter('water')};
}

// Metres, north-first grid. The caller owns this patch and its clock.
export function waterField(plan,height,profiles){
  const {nx,ny,cell,west,north,source,drain,level}=plan;
  const N=nx*ny,A=cell*cell;
  if(!Number.isInteger(nx)||!Number.isInteger(ny)||nx<3||ny<3||N>4096||
     !(cell>0)||height.length!==N||!height.every(Number.isFinite))throw RangeError('Invalid water patch');
  const h=Float64Array.from(height),d=new Float64Array(N),q=new Float64Array(4*N);
  const {river}=plan,inlets=[];
  const snow=new Float64Array(N),supply=[],outlets=[];
  for(let k=0;k<N;k++){
    const x=west+k%nx*cell,y=north-Math.floor(k/nx)*cell;
    if(Math.hypot(x-source[0],y-source[1])<=source[2])supply.push(k);
    if(Math.floor(k/nx)===drain[1]&&Math.abs(x-drain[0])<=drain[2])outlets.push(k);
    let stage=level;
    const j=Math.floor(k/nx);
    if(river){
      const [cx,z]=river.rows[j],offset=Math.abs(x-cx);
      const weight=Math.min(1,Math.max(0,(river.half+2*cell-offset)/(2*cell)));
      stage+=weight*(z-level);
      // Leave dry shelves alongside the river alone.
      if(z>level&&offset>river.half&&h[k]>=level)stage=Math.min(stage,h[k]);
      if(j===river.upstream&&offset<=river.half&&z>h[k]){
        const dir=j===0?1:-1;
        const slope=(river.rows[j+dir][0]-cx)/cell;
        const velocity=river.speed/Math.hypot(1,slope);
        inlets.push({k,depth:z-h[k],face:dir===1?2:3,velocity,slope});
      }
    }
    d[k]=Math.max(0,stage-h[k]);
  }
  if(!supply.length||!outlets.length)throw Error('Inlet or outlet outside the water patch');
  const initial=d.reduce((a,b)=>a+b,0)*A;
  return {field:{nx,ny,h,cell,fluid:{matter:'water',d,q}},west,north,supply,outlets,
    snow,profiles,packets:profiles.packets,inlets,level:river?.rows[drain[1]][1]??level,initial,stored:initial,input:0,out:0,time:0};
}

export function stepWater(s,{rain=false,thaw=false,flakes=false,rate=0}={}){
  const f=s.field,{d,q}=f.fluid,A=f.cell**2,dt=.05;
  if(!Number.isFinite(rate)||rate<0||rate>30)throw RangeError('Invalid inlet rate');
  for(const k of s.supply)d[k]+=rate*dt/(A*s.supply.length);
  s.input+=rate*dt;
  for(let k=0;k<d.length;k++){
    if(flakes&&d[k]<.01)s.snow[k]=Math.min(.12,s.snow[k]+dt*.005);
    const melt=thaw?Math.min(s.snow[k],.018*dt):0;
    s.snow[k]-=melt;
    const add=melt+(rain?.003*dt:0);
    d[k]+=add;s.input+=A*add;
  }
  // Upstream reservoir and tributary are independent. Restore only the
  // missing volume and impose downstream momentum along the river tangent.
  for(const {k,depth,face,velocity,slope} of s.inlets){
    const flux=depth*f.cell*velocity;
    q[k*4+face]=Math.max(q[k*4+face],flux);
    const side=k*4+(slope<0?1:0);
    q[side]=Math.max(q[side],flux*Math.abs(slope));
  }
  advanceLiquid(f,s.profiles.water,dt,dt);
  for(const {k,depth} of s.inlets){
    const add=Math.max(0,depth-d[k]);
    d[k]+=add;s.input+=add*A;
  }
  // A downstream spill level permits drainage without emptying the river.
  for(const k of s.outlets){
    const take=Math.max(0,d[k]-Math.max(0,s.level-f.h[k]));
    s.out+=take*A;d[k]-=take;
    if(!d[k])q.fill(0,k*4,k*4+4);
  }
  s.time+=dt;
  s.stored=d.reduce((a,b)=>a+b,0)*A;
}
export function deformBed(s,x,y){
  const {nx,ny,cell,h}=s.field,i=Math.round((x-s.west)/cell),j=Math.round((s.north-y)/cell);
  if(!Number.isFinite(i+j)||i<0||i>=nx||j<0||j>=ny)return false;
  for(const [a,b,z] of s.profiles.stamp)if(i+a>0&&i+a<nx-1&&j+b>0&&j+b<ny-1)h[(j+b)*nx+i+a]+=z;
  return true;
}
export function waterRuntime(cell){
  return '(()=>{'+[advanceLiquid,waterField,stepWater,deformBed,surface,launch,travel,displace,waterHeights].join('\n')+
    ';return {waterField,step:stepWater,deformBed,surface,launch,travel,displace,waterHeights,tick:.05,profiles:'+JSON.stringify(impactProfiles(cell))+'}})()';
}

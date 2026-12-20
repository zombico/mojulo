import {mountRetention,prepareRetention} from './core/rupa/retention.js';
import {resolveMatter,blockMatter} from './core/rupa/matter.js';
// Accelerated comparative coupon test. One equal-area store per sample.
// No catchment volume is inferred from the irregular surface mesh.
export const setup={cycles:12,wet:4,rest:8,dt:.25,capacity:.001,uptake:.00025,evaporation:.000125,
  workPerCycle:600,slip:.008,weakening:3,reach:12,centres:[9,55],offset:[3,8.5],matter:'sandstone'};
export function simulate(points,exposure,variant={}){
 const a={...setup,...variant},n=points.length;
 const mat=resolveMatter(a.matter);
 const coupon=blockMatter({min:[0,0,0],max:[1,1,1]},a.matter);
 const retention=prepareRetention({strips:[{matter:a.matter,capacity:a.capacity}],uptake:a.uptake,evaporation:a.evaporation},1);
 const D=new Float64Array(n),store=mountRetention({nx:n,ny:1,cell:1,retention},D);
 const depth=store.held,peak=new Float64Array(n),excursion=peak.slice(),dose=peak.slice(),first=new Uint16Array(n);
 const barrier=points.map(o=>coupon.frac+coupon.cohesion*a.slip/(1+a.weakening*Math.min(1,Math.max(o.f.bed,o.f.crack))));
 const steps=a.cycles*(a.wet+a.rest)/a.dt;
 const trace=[];
 for(let step=1;step<=steps;step++){
   const time=(step-1)*a.dt;
   const wet=!a.dry&&(a.continuous?time<a.cycles*a.wet:time%(a.wet+a.rest)<a.wet);
   if(wet)for(let i=0;i<n;i++)D[i]=a.uptake*a.dt*exposure[i][1];
   else D.fill(0);
   store.step(a.dt);
   for(let i=0;i<n;i++){
     if(depth[i]>peak[i])peak[i]=depth[i];
     if(!depth[i]&&peak[i]){
       excursion[i]+=(peak[i]/a.capacity)**2;
       peak[i]=0;
       if(!first[i]&&excursion[i]*a.workPerCycle>barrier[i])first[i]=step;
     }
     if(wet)dose[i]+=a.uptake*a.dt*exposure[i][1];
   }
   if(step%16===0)trace.push({step,peakHeld:depth.reduce((m,x)=>Math.max(m,x),0),failed:first.reduce((m,x)=>m+Number(!!x),0)});
 }
 const loss=Array.from(excursion,(e,i)=>Math.max(0,e*a.workPerCycle-barrier[i])/mat.toughness);
 return {loss,barrier,excursion,dose,first,depth,steps,trace,mat:{id:mat.id,cohesion:coupon.cohesion,frac:coupon.frac,toughness:mat.toughness}};
}

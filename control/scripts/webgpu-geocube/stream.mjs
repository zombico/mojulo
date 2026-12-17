import {groundField} from '../../lib/graph/rupa/ground.js';
import {flow,pour,fluidVolume} from '../../lib/graph/rupa/fluid.js';

export const dt=.05;
export function stream(rock=0){
  const bed=groundField({size:[14.4,8.1],cell:.15});
  for(let k=0;k<bed.h.length;k++){
    const x=(k%bed.nx+.5)*bed.cell,y=(Math.floor(k/bed.nx)-26.5)*bed.cell;
    // A broad inclined valley, with no channel mask or preferred forks.
    const z=(14.4-x)*.108+.049*y*y+.042*Math.sin(x*1.7+y)*Math.cos(y*2-x*.6)
      +.016*Math.cos(y*5+x*3)+.11*Math.sin(x*.6)*y*.38;
    bed.h[k]=z;
    bed.rock[k]=z-2;
  }
  const field=pour(bed,{at:[1,4.05],volume:0});
  const state={bed,field,time:0,input:0,out:0,upper:0,lower:0};
  move(state,rock);
  return state;
}
export function move(s,rock){
  s.rock=rock;
  const f=s.field;
  for(let k=0;k<f.h.length;k++){
    const x=(k%f.nx+.5)*f.cell-6.075,y=(Math.floor(k/f.nx)-26.5)*f.cell-rock;
    const r=Math.hypot(x*.87+y*.11,y);
    f.h[k]=s.bed.h[k]+(rock===null?0:Math.max(0,Math.min(1.08-.38*r+.055*Math.sin(x*8+y*3),3.3*(1.03-r))));
  }
}
export function advance(s,rate=.58){
  const f=s.field,{nx,ny,cell}=f;
  // Supply by volume. Count every litre crossing the open downhill edge.
  if(rate>0){
    const amount=rate*dt;
    for(let j=24;j<30;j++)for(let i=3;i<7;i++)f.fluid.d[j*nx+i]+=amount/(24*cell*cell);
    s.input+=amount;
  }
  s.field=flow(f,{seconds:dt}).field;
  const {d,q}=s.field.fluid;
  let upper=0,lower=0;
  for(let j=0;j<ny;j++){
    const k=j*nx+nx-1,at=4*(j*nx+40);
    s.out+=d[k]*cell*cell;
    d[k]=0;
    q.fill(0,4*k,4*k+4);
    const flux=q[at]-q[at+5];
    if(j<ny/2)upper+=flux;else lower+=flux;
  }
  s.upper=upper;
  s.lower=lower;
  s.time+=dt;
  s.stored=fluidVolume(s.field);
}

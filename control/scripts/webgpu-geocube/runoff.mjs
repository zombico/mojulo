import {groundField,crater} from '../../lib/graph/rupa/ground.js';
import {flow,pour,fluidVolume} from '../../lib/graph/rupa/fluid.js';
import terrain from './catchment.json' with {type:'json'};

export function valley(map=terrain){
  const {low,high,samples,cell}=map;
  if(samples.length!==3600||cell!==.5)throw Error('Expected an 80 × 45 half-metre window');
  const bed=groundField({size:[40,22.5],cell});
  bed.h=samples.map(x=>low+x*(high-low)/65535);
  bed.rock=bed.h.map(h=>h-4);
  const field=pour(bed,{at:[0,0],volume:0});
  const snow=bed.h.map(h=>Math.min(.24,Math.max(0,h+.45)*.12));
  return {field,snow,base:bed.h.slice(),time:0,stored:0,out:0,input:0,rain:0,melt:0,supply:0,
    snowLeft:snow.reduce((a,b)=>a+b,0)*.25};
}

export function edit(s,kind,x,y){
  const f=s.field;
  if(kind==='crater'){
    // Do not slump unrelated slopes in the exported bed.
    s.field=crater(f,{at:[x,y],joules:5e7,settle:false}).field;
  }else if(kind==='rock'){
    for(let k=0;k<f.h.length;k++){
      const r=Math.hypot(((k%80+.5)*.5-x)*.82,(Math.floor(k/80)+.5)*.5-y);
      f.h[k]+=Math.max(0,Math.min(2.65-.62*r,3.5*(1.85-r)));
    }
  }else throw Error('Unknown bed edit');
}

export const tick=.05;
export function step(s,{spring=true,rain=false,thaw=false}={}){
  const f=s.field,d=f.fluid.d;
  for(let k=0;k<d.length;k++){
    const x=k%80,y=Math.floor(k/80);
    // Foot of the existing sheet, local coordinates in the north-first crop.
    if(spring&&x>=1&&x<=3&&y>=19&&y<=24){
      const v=6*tick/18;
      d[k]+=v*4;s.supply+=v;
    }
    if(rain){d[k]+=.003*tick;s.rain+=.003*tick*.25;}
    if(thaw&&s.snow[k]>0){
      const h=Math.min(s.snow[k],.018*tick);
      s.snow[k]-=h;d[k]+=h;s.melt+=h*.25;s.snowLeft-=h*.25;
    }
  }
  s.field=flow(f,{seconds:tick}).field;
  const water=s.field.fluid;
  // Open the downstream river at the southern boundary. Other edges are closed.
  for(let k=44*80;k<45*80;k++)if(s.base[k]<-2.45){
    s.out+=water.d[k]*.25;
    water.d[k]=0;
    water.q.fill(0,k*4,k*4+4);
  }
  s.stored=fluidVolume(s.field);
  s.input=s.supply+s.rain+s.melt;
  s.time+=tick;
}

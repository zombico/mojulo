import {vnoise} from '../era/dirt.js';
import {readSnow} from '../era/snow.js';
import {buildSandBed,SOFT_GROUNDS} from '../materials/soft-ground.js';
import {groundField,crater} from './ground.js';

// Bed units are mm of loose powder. Packed columns carry three times
// the mass per mm. The sidewalk and road are immutable lower bounds.
export function snowContact(spec='cover',city=false){
  const {depth}=readSnow(spec),cell=city?.03:.015,cols=480,rows=216;
  const w=cols*cell,h=rows*cell,n=cols*rows;
  const base=new Float64Array(n),initial=new Float64Array(n);
  const curb=2.25;
  for(let i=0;i<n;i++){
    const x=i%cols*cell,y=Math.floor(i/cols)*cell;
    base[i]=city&&y<curb?.14:0;
    const drift=.16*(vnoise(x*1.4,y*1.4,101)-.5)+.09*(vnoise(x*3,y*5,98)-.5);
    const bank=city?.72*Math.exp(-(((y-curb-.24)/.32)**2)):0;
    initial[i]=depth*(1+drift+bank);
  }
  const snow=SOFT_GROUNDS['fresh-snow'];
  const bed=buildSandBed({...snow,cols,rows,cell,base,depth:initial,evenRim:true});
  const {sand,packed,compaction,quantum}=bed;
  function settle(count=8){for(let i=0;i<count&&bed.stats().active;i++)bed.step();}
  function step(x,y,heading=0){
    bed.press({x,y,heading,length:.3,width:.124,sink:snow.sink,rim:.046,push:[.4*Math.cos(heading),.4*Math.sin(heading)]});
  }
  function walk(y){
    for(let i=0,x=.18;x<w;x+=.54,i++){
      const offset=.21*Math.sin(1.2*x);
      step(x,y+offset+(i%2?.105:-.105),Math.atan(.252*Math.cos(1.2*x))+(i%2?.09:-.09));
    }
    settle();
  }
  function drive(y){
    for(let x=0;x<w;x+=cell*2)for(const side of [-1,1]){
      bed.press({x,y:y+side*.78+.11*Math.cos(.36*x+.7),length:.34,width:.216,sink:.1,rim:.055});
    }
    settle();
  }
  function blast(x,y){
    if(!Number.isFinite(x+y)||x<0||y<0||x>=w||y>=h)throw RangeError('Contact outside snow');
    const f=groundField({soil:'snow',origin:[-cell/2,-cell/2],size:[w,h],cell});
    for(let i=0;i<n;i++){f.rock[i]=base[i];f.h[i]=base[i]+(sand[i]+packed[i])*quantum;}
    const hit=crater(f,{at:[x,y],joules:840000,settle:false});
    // Break excavated compact layers back into powder. Apportion whole
    // quanta along the Rupa ejecta profile, including at clipped edges.
    let total=0,weight=0,given=0,cumulative=0;
    for(let i=0;i<n;i++){
      const diff=f.h[i]-hit.field.h[i];
      if(diff<0){weight-=diff;continue;}
      if(!diff)continue;
      // Wind-scoured fringe. Retain some snow in irregular pockets
      // near the edge, before redistributing the actual amount removed.
      const u=i%cols*cell,v=Math.floor(i/cols)*cell;
      const r=Math.hypot(u-x,v-y)/hit.radius;
      const edge=.695+.16*vnoise(u*6,v*6,417)+.075*vnoise(u*21,v*21,105);
      const fraction=Math.max(0,Math.min(1,(edge-r)*6));
      const cut=Math.min(sand[i]+packed[i],Math.round(diff*fraction/quantum));
      const loose=Math.min(sand[i],cut);
      sand[i]-=loose;packed[i]-=cut-loose;
      total+=loose+compaction*(cut-loose);
    }
    for(let i=0;i<n&&weight>0;i++){
      const rise=hit.field.h[i]-f.h[i];
      if(rise<=0)continue;
      cumulative+=rise;
      const next=Math.round(total*cumulative/weight);
      sand[i]+=next-given;given=next;
    }
    bed.wakeAll();settle(24);
    return hit.radius;
  }
  function snowfall(){
    // A 30 mm pass. Bias deposition toward low spots, normalized to
    // the incoming mass. Preserve any packed layer under the new snow.
    const weights=new Float64Array(n);
    let sum=0,added=0,cumulative=0;
    for(let i=0;i<n;i++){
      const hollow=initial[i]-(sand[i]+packed[i])*quantum;
      weights[i]=1+Math.min(1.8,Math.max(-.5,hollow*11));
      sum+=weights[i];
    }
    for(let i=0;i<n;i++){
      cumulative+=weights[i];
      const next=Math.round(n*30*cumulative/sum);
      sand[i]+=next-added;added=next;
      initial[i]+=.03;
    }
    bed.wakeAll();settle();
    return added;
  }
  return {bed,w,h,depth,curb,initial,step,walk,drive,blast,settle,snowfall};
}

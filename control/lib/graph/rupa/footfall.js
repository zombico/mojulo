import {splashOf} from './debris.js';
import {buildSandBed,SOFT_GROUNDS} from '../materials/soft-ground.js';

// Input is Groundfall's solved Z-up joint track in mm. A foot can cross the
// waterline between samples. A plant on an already immersed foot is not entry.
export function waterSteps(track,{depth=.045,hz=30,mass=4,seed=41}={}){
  if(!(depth>0&&hz>0&&mass>0))throw RangeError('Positive depth, cadence and effective foot mass required');
  const events=[];
  for(const side of ['L','R']){
    const foot=p=>['toe','heel'].map(k=>p.target[k+side].map(x=>x/1000));
    for(let i=1;i<track.length;i++){
      const a=foot(track[i-1]),b=foot(track[i]);
      const below=j=>Math.min(...j.map(p=>p[2]))<=depth;
      const down=below(b);
      if(down===below(a))continue;
      const hits=[];
      for(let j=0;j<2;j++){
        const dz=b[j][2]-a[j][2];
        if(!dz)continue;
        const t=(depth-a[j][2])/dz;
        if(t>=0&&t<=1)hits.push({t,j,dz});
      }
      hits.sort((l,r)=>l.t-r.t);
      const {t,j,dz}=down?hits[0]:hits.at(-1);
      const at=a[j].map((v,k)=>v+t*(b[j][k]-v));
      const vel=b[j].map((v,k)=>(v-a[j][k])*hz);
      const speed=Math.min(4.5,Math.abs(dz)*hz);
      const splash=splashOf({at,speed,mass:down?mass:mass*.08,size:.095,seed:seed+i*7+(side==='L'?1:0)});
      const strength=Math.min(1,speed/2.4)*(down?1:.28);
      events.push({at,side,entry:down,time:(i-1+t)/hz,speed,vel,strength,drops:splash.droplets});
    }
  }
  return events.sort((a,b)=>a.time-b.time);
}

// Local dry-land alternative. Stamp once on landing, then place both supports
// on the changing surface and solve the two links with Groundfall's knee solver.
export function claySteps(track,knee){
  const bed=buildSandBed({...SOFT_GROUNDS.mud,depth:.12,cell:.01,cols:151,rows:211,origin:[-.75,-.85],evenRim:true});
  const mass=bed.mass(),out=[];
  for(let i=0;i<track.length;i++){
    const {target,contacts,gameplay}=track[i];
    const p=Object.fromEntries(Object.entries(target).map(([k,v])=>[k,v.slice()]));
    for(const s of gameplay.landed){
      const t=p['toe'+s],h=p['heel'+s];
      const speed=Math.max(0,(track[Math.max(0,i-1)].target['toe'+s][2]-t[2])*30/1000);
      bed.press({x:(t[0]+h[0])/2000,y:(t[1]+h[1])/2000,heading:Math.atan2(t[1]-h[1],t[0]-h[0]),sink:Math.min(.04,.012+.011*speed),rim:.04});
    }
    bed.step();bed.step();
    const support=q=>1000*(bed.heightAt(q[0]/1000,q[1]/1000)-.12);
    const shift=Math.min(0,...['L','R'].map(s=>contacts[s]?support(p['toe'+s]):0));
    for(const v of Object.values(p))v[2]+=shift;
    for(const s of ['L','R']){
      const [hip,joint,ankle,toe]=['hip','knee','ankle','toe'].map(k=>k+s);
      const sub=(a,b)=>a.map((x,k)=>x-b[k]),len=v=>Math.hypot(...v);
      const a=len(sub(p[hip],p[joint])),b=len(sub(p[joint],p[ankle]));
      const t=p[toe],h=p[ankle];
      if(contacts[s]){
        t[2]=support(t);
        h[2]=Math.max(support(h),t[2]+target[ankle][2]-target[toe][2]);
      }else{
        const up=Math.max(0,support(t)-t[2],support(h)-h[2]);t[2]+=up;h[2]+=up;
      }
      p['heel'+s]=h.slice();
      const pole=sub(p[joint],p[hip]);
      p[joint]=knee(p[hip],h,pole,a,b);
    }
    if(bed.mass()!==mass)throw Error('Contact patch lost material');
    out.push({p,height:bed.sand.slice(),contacts});
  }
  return out;
}

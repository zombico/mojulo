import {latitude,hairline} from './hair-mass.mjs';
export {bakeFibres} from '../../lib/graph/face-acting/sand/fibre.js';
// End bundles fan out from the curtain, then curl and taper separately.
export function finishLocks(mode,spec,scalp,point,rand){
 const {sin,cos}=Math;
 const phase=spec.seed*.31,wavy=mode===2;
 if(mode===1||wavy)for(const side of [-1,1])for(let h=0;h<42;h++){
   const base=.93+(h+rand())/42*2.17;
   const curl=(rand()-.5)*(wavy?17:10),drop=rand()*11;
   for(let k=0;k<4;k++){
     const a=base+(rand()-.5)*.061,phi=side*a,fx=sin(phi),fy=cos(phi);
     const reach=drop+rand()*9,spread=(rand()-.5)*6,shine=.59+.63*rand();
     const end=(wavy?-174:-69)+10*cos(13*a)+13*(1.4-a);
     for(let j=0;j<=7;j++){
       const t=j/7,f=(wavy?.72:.58)+(wavy?.28:.42)*t;
       const flow=a*22+phase+f*4;
       const R=scalp(phi,0)+11+2.2*sin(flow)+1.1*cos(2.7*flow);
       const rad=R+(wavy?1:.25)*(8*sin(f*10+a*2)*f+7*f)-1.6+3*t+curl*t*t;
       const x=rad*fx+side*3*f+fy*spread*t*t;
       const y=rad*fy+12*f-fx*spread*t*t;
       const z=10+(end-10)*f-reach*t*t;
       point(j,x,y,z,fx,fy,0,fy,-fx,0,.41*(1-.97*t*t),shine,t);
     }
   }
 }
 // Small, swept-back temple locks. Keep them above the ear.
 for(const side of [-1,1])for(let h=0;h<32;h++){
   const root=side*(.79+rand()*.39),len=6+rand()*11;
   const low=latitude(root,hairline(root,mode,spec)+4+rand()*5,scalp);
   const drift=.05+rand()*.12,shade=.55+rand()*.46;
   for(let j=0;j<=6;j++){
     const t=j/6,b=root+side*drift*t,e=low-t*len*.009;
     const r=scalp(b,e)-.72+2.4*sin(t*2.25)+t;
     const x=sin(b)*cos(e),y=cos(b)*cos(e),z=sin(e);
     point(j,x*r,y*r,10+z*r,x,y,z,cos(b),-sin(b),.12,.26*(1-.98*t*t),shade,t,true);
   }
 }
}

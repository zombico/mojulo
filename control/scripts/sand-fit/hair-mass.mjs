// Height in portrait millimetres, measured in the skull's rest frame.
// Use the same boundary for pigment, mass geometry and root scattering.
export function hairline(a,mode,spec){
 const {abs,sin,cos,exp}=Math;
 const seed=spec.seed*.13,u=abs(a),parted=mode===1||mode===2;
 const recede=spec.hairRecession??Math.max(0,Math.min(1,(spec.age-28)/43))*(parted?.4:1);
 const peak=spec.hairPeak??(mode===0?1.4:2.1);
 const heights=[77,78,81,80,69,49,35,12,18,23,8,-19,-34,-39];
 const angles=[0,.18,.41,.60,.78,.93,1.06,1.18,1.32,1.55,1.88,2.14,2.63,Math.PI];
 let j=1;while(j<angles.length-1&&u>angles[j])j++;
 const t=(u-angles[j-1])/(angles[j]-angles[j-1]);
 const h=heights[j-1]+(heights[j]-heights[j-1])*t;
 const temple=exp(-(((u-.68)/.32)**2));
 return h+(parted?-4:0)*exp(-u*u)+recede*(5*exp(-u*u)+11*temple)
   -peak*exp(-(((a-.033*sin(seed))/.12)**2))
   +1.55*sin(7*a+seed)+.96*sin(17*a-seed)+.53*cos(39*a+seed)+.32*sin(73*a);
}

// Find the latitude where the measured scalp meets a given root height.
export function latitude(a,height,scalp){
 let lo=-1.25,hi=1.53;
 for(let n=0;n<12;n++){
   const e=(lo+hi)/2;
   if(10+scalp(a,e)*Math.sin(e)<height)lo=e;else hi=e;
 }
 return (lo+hi)/2;
}

export function hairVolume(mode,spec,scalp,rand,vertex,triangle,point,finishMass=()=>{}){
 const {sin,cos,abs,PI,exp,sqrt,max,min}=Math;
 const parted=mode===1||mode===2,curly=mode===0||mode===4;
 const phase=spec.seed*.31,part=mode===1?-.17:.035;
 const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
 const line=a=>hairline(a,mode,spec);
 // A continuous shell with raised lobes on either side of the part.
 // Taper into skin at the roots and clear the upper ear.
 function dome(a,e,low){
   const x=sin(a)*cos(e),y=cos(a)*cos(e),z=sin(e);
   const depth=(e-low)*95;
   const rise=smooth(depth/17);
   const split=parted?exp(-(((x-part)/.047)**2))*smooth((y+.68)*2):0;
   const ridge=sin(x*22+z*6+phase)+.58*sin(y*19+x*7+phase);
   const fullness=curly?1.35+9*max(0,z)**3:parted?6+4*z+y:4+5*z+2*y;
   const crown=1.7*sin(x*9+y*3+phase)*cos(z*5);
   const height=max(1,fullness+ridge*(curly?1.45:1)+crown)*(1-.58*split);
   const R=scalp(a,e)-1.15+rise*(height+1.6);
   const g=(.53+.16*rise+.055*ridge)*(1-.34*split);
   return [x*R,y*R,z*R+10,x,y,z,g,rise,1];
 }
 function grid(cols,rows,sample){

   for(let i=0;i<=cols;i++){
     const column=sample(i/cols);
     for(let j=0;j<=rows;j++){
       const h=vertex(...column(j/rows)),stride=rows+1;
       if(i&&j){triangle(h-stride-1,h-stride,h);triangle(h-stride-1,h,h-1)}

     }
   }

 }
 grid(104,19,t=>{
   const a=(t*2-1)*PI,low=latitude(a,line(a)+2,scalp);
   return v=>dome(a,low+(PI/2-low)*v,low);
 });
 // Back and side locks share a wavy sheet underneath the individual strands.
 if(parted)for(const side of [-1,1])grid(38,17,t=>{
   const a=.92+t*(PI-.92),phi=side*a;
   const wave=mode===2?1:.25;
   return v=>{
     const e=max(0,1.1-v*2.6),f=max(0,(v-1.1/2.6)/(1-1.1/2.6));
     const flow=a*22+phase+f*4;
     const R=scalp(phi,e)+11+2.2*sin(flow)+1.1*cos(2.7*flow);
     const radius=R*cos(e)+wave*8*sin(f*10+a*2)*f+wave*7*f;
     const end=(mode===2?-174:-69)+10*cos(13*a)+13*(1.4-a);
     return [radius*sin(phi)+side*3*f,radius*cos(phi)+12*f,10+R*sin(e)+(end-10)*f,
       sin(phi),cos(phi),sin(e),.56+.12*sin(flow),f,2];
   }
 });
 finishMass();
 // Irregular little families of fine hairs bridge the visible leading edge.
 for(let group=0;group<148;group++){
   const root=(rand()*2-1)*1.36;
   const slope=parted?Math.sign(root-part)*.13:.048+.092*sin(root*6+phase);
   for(let strand=0;strand<3;strand++){
     const a=root+.034*(rand()-.5),e=latitude(a,line(a)+rand()*7-2.5,scalp);
     const len=(curly?.055:.115)*(.32+rand()),drift=slope*(.5+rand()*.65);
     const g=.63+.7*rand(),w=.11+.2*rand();
     for(let j=0;j<=5;j++){
       const t=j/5,b=a+drift*t,h=e+len*t;
       const R=scalp(b,h)-.52+sin(2.75*t)*(1.3+t*1.8)+t*3.1;
       const x=sin(b)*cos(h),y=cos(b)*cos(h),z=sin(h);
       point(j,x*R,y*R,z*R+10,x,y,z,cos(b),-sin(b),-.22,w*(.42+.62*sin(PI*t)),g,t,true);
     }
   }
 }
}

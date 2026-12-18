// Shared by the fitted portrait and the skinned WebGPU viewer. Units are mm.
const pi=Math.PI,{sin,cos,abs,sqrt,atan2,hypot,max,min}=Math;
function hairline(a,mode,spec){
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
 return h-(spec.rootOverlap??0)*exp(-u*u*.65)+(parted?-4:0)*exp(-u*u)+recede*(5*exp(-u*u)+11*temple)
   -peak*exp(-(((a-.033*sin(seed))/.12)**2))
   +1.55*sin(7*a+seed)+.96*sin(17*a-seed)+.53*cos(39*a+seed)+.32*sin(73*a);
}
function latitude(a,height,scalp){
 let lo=-1.25,hi=1.53;
 for(let n=0;n<12;n++){
   const e=(lo+hi)/2;
   if(10+scalp(a,e)*Math.sin(e)<height)lo=e;else hi=e;
 }
 return (lo+hi)/2;
}
function hairVolume(mode,spec,scalp,rand,vertex,triangle,point,finishMass=()=>{},drape=false){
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
 if(parted)for(const side of [-1,1])for(const [lo,hi] of drape?[[.92,1.489],[1.49,PI]]:[[.92,PI]])grid(drape?Math.ceil(48*(hi-lo)):38,drape?43:17,t=>{
   const a=lo+t*(hi-lo),phi=side*a;
   const wave=mode===2?1:.25;
   return v=>{
     const e=max(0,1.1-v*2.6),f=max(0,(v-1.1/2.6)/(1-1.1/2.6));
     const flow=a*22+phase+f*4;
     const R=scalp(phi,e)+11+2.2*sin(flow)+1.1*cos(2.7*flow);
     const radius=R*cos(e)+wave*8*sin(f*10+a*2)*f+wave*7*f;
     const end=(mode===2?-174:-69)+10*cos(13*a)+13*(1.4-a);
     return [radius*sin(phi)+side*3*f,radius*cos(phi)+12*f,10+R*sin(e)+(end-10)*f,
       sin(phi),cos(phi),sin(e),.56+.12*sin(flow),f,2,phi];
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
function finishLocks(mode,spec,scalp,point,rand){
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
       point(j,x,y,z,fx,fy,0,fy,-fx,0,.41*(1-.97*t*t),shine,t,false,phi);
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

export function sandHair(mode,spec,radii,tips=true,drape=false){
 let seed=1291+mode*371+spec.seed*55;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function scalp(a,e){
 const x=(a*96/pi+384)%192,y=Math.min(95.999,max(0,e*96/pi+48)),i=x|0,j=y|0,s=x-i,t=y-j,k=j*192+i,l=j*192+(i+1)%192;
 return .5*((1-t)*(radii[k]*(1-s)+radii[l]*s)+t*(radii[k+192]*(1-s)+radii[l+192]*s))
}

 const arr=new Float32Array(1150000),indices=new Uint32Array(350000);
 const line=a=>hairline(a,mode,spec),cheap=true;
 const angles=drape?new Float32Array(arr.length/10):null;
 let strands=0,massCount=0;
 let k=0,idx=0;
 function point(j,x,y,z,nx,ny,nz,dx,dy,dz,w,g,t,root=false,phi=0){
 if(tips)w*=(mode===0||mode===4)?1.12-.87*Math.pow(t,10):1-.93*Math.pow(t,5);if(!j)strands++;let h=k/10;
 if(angles)angles[h]=angles[h+1]=phi;
 for(let m of [-w,w]){arr[k++]=x+m*dx;arr[k++]=y+m*dy;arr[k++]=z+m*dz;arr[k++]=nx;arr[k++]=ny;arr[k++]=nz;arr[k++]=g;arr[k++]=t;arr[k++]=root?-1:0;arr[k++]=4}
 if(j){indices[idx++]=h-2;indices[idx++]=h-1;indices[idx++]=h;indices[idx++]=h;indices[idx++]=h-1;indices[idx++]=h+1}
 }

 function vertex(...data){const h=k/10;if(angles)angles[h]=data[9]||0;arr.set(data.slice(0,9),k);k+=9;arr[k++]=4;return h}
 function triangle(a,b,c){indices[idx++]=a;indices[idx++]=b;indices[idx++]=c}
 if(cheap&&mode!==5)hairVolume(mode,spec,scalp,rand,vertex,triangle,point,()=>{massCount=idx},drape);
 else massCount=0;
 if(mode!=5)for(let h=0;h<(tips?(mode===0?3910:mode===4?3050:1480):(mode===0?5050:3850));h++){
 let a=(rand()*2-1)*pi,e=Math.asin(rand()*1.84-.84),r=scalp(a,e),lim=line(a);
 let dist=r*sin(e)+10-lim;if(dist<rand()*6-2)continue;
 let x=sin(a)*cos(e),y=cos(a)*cos(e),z=sin(e),front=max(0,y),top=max(0,z),back=max(0,-y);
 let vx=.46*front+.17*sin(a*9+e*5)+.25*(rand()-.5),vy=-.96,vz=.58*front-.72*back-.49*abs(x)+.17*rand();
 if(mode==1||mode==2){
 let part=mode==1?-.17:.03;
 let sg=x>part?1:-1;
 vx=sg*.90+.08*sin(5*a);vy=-.58+.08*sin(a);vz=-.64*abs(x)+.37;
 }
 let d=x*vx+y*vy+z*vz;vx-=x*d;vy-=y*d;vz-=z*d;
 let mag=hypot(vx,vy,vz)||1;vx/=mag;vy/=mag;vz/=mag;
 let bx=y*vz-z*vy,by=z*vx-x*vz,bz=x*vy-y*vx;
 let vol=.7+rand()*.5,w=.52+rand()*.49,g=.54+rand()*.81+.14*sin(a*25);
 let phase=rand()*2*pi;
 if(mode==0||mode==4){
 let full=mode==4,fade=max(.08,min(1,dist/32)),length=full?(18+16*top+6*sin(a*6+e*7))*vol:(2+22*top*top+1.7*rand())*vol;
 length*=.13+.87*fade;if(cheap)length=length*1.05+2.2*fade;let curl=(full?5.6:3.2)*min(1,length/12);
 for(let j=0;j<=11;j++){
 let t=j/11,ph=phase+t*10.5,q=curl*sin(ph),b=curl*cos(ph),R=r-1+t*length+1.45*sin(t*5+phase);
 point(j,x*R+q*bx+b*vx,y*R+q*by+b*vy,z*R+q*bz+b*vz+10,x+bx*sin(ph)*.56,y+by*sin(ph)*.56,z+bz*sin(ph)*.56,bx*cos(ph)+vx*sin(ph),by*cos(ph)+vy*sin(ph),bz*cos(ph)+vz*sin(ph),w*(1-.78*t*t),g*(.72+.29*t),t)}
 }else{
 if(cheap&&abs(a)>1.05&&abs(a)<1.8&&dist<6)continue;let len=(.34+.38*front+.16*top+.23*rand()),rise=(6+5*front+5*top+3*rand())*vol;
 for(let j=0;j<=7;j++){
 let t=j/7,v=t*len,c=cos(v),s=sin(v),b=.024*sin(7*t+phase)*t+.057*t*sin(a*7+5*e);
 let X=x*c+vx*s+bx*b,Y=y*c+vy*s+by*b,Z=z*c+vz*s+bz*b,R=scalp(atan2(X,Y),atan2(Z,hypot(X,Y)))+rise*sqrt(sin(t*2.7))-1.3+1.75*t;
 point(j,X*R,Y*R,10+Z*R,X,Y,Z,bx,by,bz,w*(1-.94*t*t)*.76*min(1,.04+3*t),g*(.71+.28*t+.065*sin(7*t+phase)),t)}
 }}
 if(mode==1||mode==2)for(let h=0;h<(tips?285:720);h++){
 let side=rand()<.5?-1:1,a=.84+rand()*2.305,phi=side*a,wavy=mode==2,phase=rand()*6.28;
 let gap=rand(),rise=(wavy?12:8)+gap*13,fx=sin(phi),fy=cos(phi);
 let start=.86+rand()*.56,end=(wavy?-202:-80)+18*(1.45-a)+rand()*(wavy?44:15);
 let wide=.38+rand()*.76,g=.59+.61*rand()+.16*cos(23*a);
 for(let j=0;j<=17;j++){
 let t=j/17,e=max(0,start-t*2.45),fall=max(0,(t-start/2.45)/(1-start/2.45));
 let wave=(wavy?12:3)*sin(fall*11+2.3*a+.43*gap)*min(1,fall*3);
 if(!wavy)wave+=6*sin(fall*pi)-8*fall**4;

 let R=scalp(phi,e)+rise*min(1,t*9)-1.0,rad=R*cos(e)+wave+fall*(wavy?11:-3);
 let xx=rad*fx+side*fall*3,yy=rad*fy+fall*(wavy?14:5)+3*sin(6*t+phase)*t+(wavy?11*sin(fall*10+a*2)*fall:0),zz=10+R*sin(e)+(end-10)*fall;
 point(j,xx,yy,zz,fx*cos(e)+.22*sin(17*t+a*3),fy*cos(e)+.1*sin(8*t+phase),sin(e)+.1*cos(t*12+a),fy,-fx,.07,wide*(1-.94*t**7),g*(.93+.12*cos(t*19+phase)),t,false,phi)}
 }
 if(mode==1||mode==2)for(let h=0;h<(tips?202:520);h++){
 let side=rand()<.5?-1:1,split=mode==1?-.15:.04,m=rand(),phase=rand()*pi*2,part=split+.05*(rand()-.5);
 let gain=.67+.66*rand(),depth=rand(),a0=cheap?.58+m*.76:.28+m*.96+.08*(rand()-.5),flow=mode==1?1:0;
 for(let j=0;j<=14;j++){
 let t=j/14,arc=t*(1.36+.32*depth),x=side*sin(arc)+part*cos(arc),y=cos(a0)*cos(arc)+.29*t,z=sin(a0)*cos(arc)+.16*cos(arc)-.13*sin(arc)*sin(arc)+.073*sin(5*t+phase)*t;
 let length=hypot(x,y,z);x/=length;y/=length;z/=length;
 let e=atan2(z,hypot(x,y)),a=atan2(x,y);
 let r=scalp(a,e)+(cheap?6*min(1,t*10)*(1-t):0)+(10+depth*10)*sin(t*3.08)+max(0,2+t*4-m*3)+.9*sin(t*9+phase);
 let xx=x*r,yy=y*r,zz=z*r+10;
 let w=.45*(1-.97*t**4)*min(1,.12+4*t);
 point(j,xx,yy,zz,x,y,z,0,-z,y,w,gain*(.76+.3*sin(t*pi)+.065*sin(6*t+phase)),t)
 }}
 if(tips&&mode!==5)finishLocks(mode,spec,scalp,point,rand);
 if(k>arr.length||idx>indices.length)throw Error("Geometry capacity");

 return {angles,vertices:arr.subarray(0,k),indices:indices.subarray(0,idx),massCount,strands};
}

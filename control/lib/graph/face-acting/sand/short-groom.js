// Grow the short cut on the bound head in its rest frame. The portable
// viewer expands these curves once. Lighting and skinning stay on the GPU.
export function shortGroom(streams,indices,fit){
 const {xyz,uv,bones}=streams;
 const {sin,cos,abs,max,min,hypot,PI,atan2}=Math;
 let seed=fit.seed>>>0;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const clamp=x=>min(1,max(0,x));
 const smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const unit=v=>{const l=hypot(...v)||1;return v.map(x=>x/l)};
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const sub=(a,b)=>a.map((x,i)=>x-b[i]);
 const mm=fit.k*fit.marks.eyeR.z/.1125,origin=[0,fit.ty,fit.men+fit.k*fit.marks.eyeR.z];
 const at=i=>origin.map((x,j)=>(xyz[3*i+j]-x)*1000/mm);
 // Relative hairline in millimetres from the eyes. Leave the ears clear.
 function line(a){
   const u=abs(a),knots=[[0,63],[.25,69],[.49,74],[.66,71],[.82,51],[1,30],[1.17,13],[1.30,-10],[1.39,-8],[1.49,18],[1.77,20],[1.96,10],[2.18,-13],[2.6,-30],[PI,-34]];
   let i=1;while(i<knots.length-1&&u>knots[i][0])i++;
   const [l,h]=knots[i-1],[r,k]=knots[i];
   return h+(k-h)*(u-l)/(r-l)+1.7*sin(13*a)+.9*sin(29*a)+.55*sin(66*a);
 }
 const base=[],roots=[];
 for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2],flag=uv[3*a+2];
   if(flag===4&&!fit.shell)continue;
   base.push(a,b,c);
   if(fit.shell ? flag!==4 : flag!==1||bones[4*a]!==fit.bone||xyz[3*a+2]<origin[2]-.05*mm)continue;
   const p=at(a),q=at(b),r=at(c);
   if(!fit.shell && p[2]<line(atan2(p[0],p[1]))-18)continue;
   const ab=sub(q,p),ac=sub(r,p),area=hypot(...cross(ab,ac))*.5;
   const count=Math.floor(area*.105+rand());
   for(let j=0;j<count;j++){
     let u=rand(),v=rand();if(u+v>1){u=1-u;v=1-v}
     const root=p.map((x,l)=>x+u*ab[l]+v*ac[l]);
     const [x,y,z]=root,a=atan2(x,y),d=z-line(a);
     if(fit.shell){
       const fn=cross(ab,ac);
       if(fn[0]*x+fn[1]*y+fn[2]*(z-10)<=0)continue;
     }else if(d<rand()*5-3||abs(x)>78||abs(x)>65&&z<16&&y<14&&y>-32)continue;
     roots.push(root);
   }
 }
 if(fit.shell){
   for(let i=2;i<uv.length;i+=3)if(uv[i]===4)uv[i]=0;
   if(roots.length>6000)roots.splice(0,roots.length,...Array.from({length:6000},(_,i)=>roots[floorIndex(i)]));
   function floorIndex(i){return Math.floor(i*roots.length/6000)}
 }
 if(!roots.length)return indices;
 const steps=8,family=4,extra=roots.length*family*(steps+1)*2;
 const out=new Uint32Array(base.length+roots.length*family*steps*6);
 out.set(base);
 let idx=base.length,h=xyz.length/3;
 for(const [key,arr] of Object.entries(streams)){
   const next=new arr.constructor(arr.length+extra*arr.length/h);
   next.set(arr);streams[key]=next;
 }
 const {xyz:P,normal:N,uv:T,color:C,bones:J,weights:W}=streams;
 for(const root of roots){
   const [x,y,z]=root,a=atan2(x,y);
   const n=unit([x/76**2,(y-6)/94**2,(z-9)/103**2]);
   const top=smooth((z-30)/57),front=smooth((y-8)/72),back=smooth((-y-8)/56);
   const wave=sin(x*.115+y*.048+sin(z*.19))*.23;
   const side=smooth((x+47)/14)*2-1;
   const dir=[(.67*side+wave)*top+.18*sin(a*4),-.89+.23*wave,front*.75-1.09*back-.74*abs(n[0])];
   const bin=unit(cross(n,dir)),tangent=cross(bin,n);
   const depth=fit.shell?16:z-line(a);
   const edge=smooth((depth+2)/13);
   const length=fit.shell?min(18,fit.shell.length*680): (14+top*34+front*7)*(1-back*.65*(1-smooth((z+25)/52)))*( .72+rand()*.5);
   const lift=fit.shell?min(5,fit.shell.length*180):(2.1+top*9+front*4)*(.45+.55*edge)*( .65+rand()*.62);
   const curl=(rand()-.5)*5+wave*14;
   const tuft=.73+rand()*.41+.08*sin(y*.38+x*.14);
   for(let f=0;f<family;f++){
     const stray=rand()<.028,offset=(rand()-.5)*3.6;
     const len=length*(.85+rand()*.31);
     const height=lift*(.78+rand()*.38)+(stray?rand()*6:0);
     const bend=fit.shell?(rand()-.5)*3:curl+(rand()-.5)*(stray?14:3);
     const grey=rand()<(fit.shell?.016:.08+.26*(1-top));
     const width=(f===0?.38:.094+rand()*.094)*(stray?.55:1)*(.34+.66*edge);
     const shade=tuft*(grey?1.28:.81+rand()*.27);
     for(let l=0;l<=steps;l++){
       const t=l/steps,s=t*len,arch=sin(t*2.55);
       const rise=-1.1+height*arch-.5*s*s/94;
       const slope=height*2.55*cos(t*2.55)/len-s/94;
       const loop=fit.shell?.coil?2.6:0,angle=t*6.28+offset*3.1;
       const pos=root.map((v,j)=>v+tangent[j]*(s+loop*sin(angle))+n[j]*rise+bin[j]*(offset+bend*t*t+loop*cos(angle)));
       const tan=unit(n.map((v,j)=>v*slope+tangent[j]*(1+loop*6.28*cos(angle)/len)+bin[j]*(2*bend*t-loop*6.28*sin(angle))/len));
       for(const sign of [-1,1]){
         const i=h++;
         for(let j=0;j<3;j++){
           P[3*i+j]=origin[j]+pos[j]*mm*.001;
           N[3*i+j]=tan[j];
           C[4*i+j]=min(255,fit.color[j]*shade*(grey?[.94,1,1.08][j]:1));
         }
         C[4*i+3]=255;J[4*i]=fit.bone;W[4*i]=1;
         T[3*i]=sign*width*(1-.98*t*t)*(.04+.96*smooth(t/.29));T[3*i+1]=t;T[3*i+2]=5;
       }
       if(l){out[idx++]=h-4;out[idx++]=h-3;out[idx++]=h-2;out[idx++]=h-2;out[idx++]=h-3;out[idx++]=h-1}
     }
   }
 }
 return out;
}

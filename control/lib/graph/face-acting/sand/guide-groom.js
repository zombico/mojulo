// The same loft sections drive long, curled, tied, cropped and braided cuts.
// Sample the perimeter through the guide, then interpolate in rest space.
// The four strongest influences travel with every section of a hanging lock.
export function guidedGroom(arrays,indices,fit){
 const {xyz,uv,bones,weights}=arrays;
 let seed=fit.seed>>>0;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const {min,max,abs,cos,sin,sqrt,hypot,PI,floor}=Math;
 const mix=(a,b,t)=>a+(b-a)*t;
 const sum=(a,b)=>a+b;
 const distance=(p,q)=>hypot(...p.map((x,i)=>q[i]-x));
 const position=v=>[xyz[v*3],xyz[v*3+1],xyz[v*3+2]];
 const clamp=x=>min(1,max(0,x));
 const smooth=x=>clamp(x)**2*(3-2*clamp(x));
 // Fit the loose lengths to the dressed torso. Build a smooth envelope
 // in rest space, excluding arms, shoulders outside the fall and hair.
 const fall=fit.fall;
 const front=new Float32Array(50),back=new Float32Array(50);
 if(fall){
   for(let i=0;i<xyz.length;i+=3){
     const z=Math.round((fit.men-xyz[i+2])*100);
     if(uv[i+2]===4||z<0||z>=50||abs(xyz[i])>.12)continue;
     front[z]=max(front[z],xyz[i+1]);back[z]=max(back[z],-xyz[i+1]);
   }
   for(const row of [front,back]){
     for(let j=1;j<50;j++)row[j]=max(row[j],row[j-1]-.004);
     for(let j=48;j>=0;j--)row[j]=max(row[j],row[j+1]-.007);
     for(let n=0;n<5;n++)for(let j=1;j<49;j++)row[j]=.5*row[j]+.25*(row[j-1]+row[j+1]);
   }
 }
 function envelope(row,d){
   const u=clamp(d/.48)*48,i=floor(u);
   return mix(row[i],row[i+1],u-i);
 }
 const locks=fit.locks.map(({ids,ring})=>{
   const rows=[];
   let length=0,radius=0;
   for(let i=0;i<ids.length;i+=ring){
     const section=ids.slice(i,i+ring),points=section.map(position);
     const centre=[0,1,2].map(j=>points.reduce((s,p)=>s+p[j],0)/ring);
     const r=max(...points.map(p=>distance(p,centre)));
     radius+=r;
     if(i)length+=distance(centre,rows.at(-1).centre);
     const blend=new Map();
     for(const v of section)for(let j=v*4;j<v*4+4;j++){
       if(weights[j])blend.set(bones[j],(blend.get(bones[j])||0)+weights[j]/ring);
     }
     rows.push({points,centre,blend});
   }
   radius/=rows.length;
   const tail=rows.at(-1).centre;
   const loose=fall && tail[2]<fit.men+.042 && length>.068;
   const steps=loose?38:min(44,max(6,rows.length-1,Math.ceil(length/.011)));
   const weight=max(.0015,radius)*(.65+.35*min(1,length/.08));
   return {rows,steps,weight,ring,length,radius,loose};
 });
 const cost=locks.map(x=>x.weight*x.steps).reduce(sum,0);
 let extra=0,tri=0;
 for(const lock of locks){
   lock.count=max(8,min(420,Math.round(215000*lock.weight/cost)));
   extra+=lock.count*(lock.steps+1)*2;
   tri+=lock.count*lock.steps*2;
 }
 const base=indices.filter(i=>uv[3*i+2]!==4);
 const out=new Uint32Array(base.length+tri*3);
 out.set(base);
 let cursor=base.length,v=xyz.length/3;
 for(const [key,a] of Object.entries(arrays)){
   const next=new a.constructor(a.length+extra*(a.length/v));
   next.set(a);arrays[key]=next;
 }
 const {xyz:P,normal:N,color:C,uv:T,bones:J,weights:W}=arrays;
 const cubic=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
 for(const {rows,ring,length,radius,steps,count,loose} of locks){
   const last=rows.length-1;
   const tint=.78+.39*random();
   const end=rows[last].centre,mid=rows[floor(last/2)].centre;
   const forward=end[1]+mid[1]>.006 && abs(mid[0])>.058;
   const sign=mid[0]<0?-1:1;
   const phi=mid[0]*35+mid[1]*21+random()*1.4;
   const run=loose?fall.length*(forward?.39:.53)*(1+random()*.17)-.54*max(0,abs(mid[0])-.044):0;
   const groups=[];
   for(let j=0;j<=steps;j++){
     const s=j*last/steps,i=min(last-1,floor(s)),f=s-i;
     const blend=new Map();
     for(const [row,scale] of [[rows[i],1-f],[rows[i+1],f]]){
       for(const [bone,w] of row.blend)blend.set(bone,(blend.get(bone)||0)+scale*w);
     }
     const influences=[...blend].sort((a,b)=>b[1]-a[1]).slice(0,4);
     const norm=influences.reduce((s,p)=>s+p[1],0);
     groups.push(influences.map(([id,w])=>[id,w/norm]));
   }
   for(let f=0;f<count;f++){
     const angle=(f*.61803399+random()*.05)%1,scatter=random(),stray=scatter>.969;
     const depth=stray?1.17+random()*.22:.2+.9*sqrt(scatter);
     const phase=random()*PI*2,drift=(random()-.5)*.09;
     const shade=tint*(.64+random()*.58)*(stray?1.18:1);
     const width=(stray?.082:f%4===0?.46:.125+random()*.13)*min(1.3,max(.5,radius*110));
     const points=rows.map(({centre,points},j)=>{
       const t=j/last;
       const a=ring*(angle+1+t*drift+.013*sin(phase+t*6)),k=floor(a)%ring;
       const r=(fall?.28+.72*smooth(t/.14):1)*depth*(1+.07*sin(phase+t*8));
       return centre.map((x,l)=>mix(x,mix(points[k][l],points[(k+1)%ring][l],a-floor(a)),r));
     });
     const line=[];
     for(let j=0;j<=steps;j++){
       const s=j/steps*last,i=min(last-1,floor(s)),t=s-i;
       line.push(points[i].map((b,k)=>cubic(points[max(0,i-1)][k],b,points[i+1][k],points[min(last,i+2)][k],t)));
     }
     if(loose){
       const drop=run-(random()**3)*.042;
       const diff=points[floor(last*.55)][0]-rows[floor(last*.55)].centre[0];
       const offset=(angle-.5)*.012+diff*.5;
       const layer=.011+radius*.36+(scatter-.5)*.015+.008*cos(phi);
       for(let j=0;j<=steps;j++){
         const t=j/steps,p=line[j];
         const spread=smooth((t-.14)/.44);
         const d=mix(fit.men-p[2],-.096+(drop+.096)*(t-.20)/.80,spread);
         const flow=smooth(t/.22)*smooth((d+.108)/.135);
         const wave=sin(d*(40+3*sin(phi*2))+phi+.26*phase);
         const twist=cos(d*39+phi+.17*phase);
         const amount=fall.wave*(.4+.6*smooth((d+.04)/.21));
         const target=forward?sign*(.092+.017*sin(phi*2)):mid[0]*1.14;
         p[0]=mix(p[0],target+offset+wave*amount,flow);
         const depth=envelope(forward?front:back,d);
         const profile=(forward?1:-1)*(depth+layer+twist*amount*.53);
         p[1]=mix(p[1],profile,smooth(t/.22)*smooth((d+.102)/.112));
         p[2]=fit.men-d;
       }
     }
     for(let j=0;j<=steps;j++){
       const tangent=line[min(steps,j+1)].map((x,k)=>x-line[max(0,j-1)][k]);
       const norm=hypot(...tangent)||1,t=j/steps;
       const w=width*(.05+.95*smooth(t*10))*(1-.985*smooth((t-.68)/.32));
       for(const sign of [-1,1]){
         P.set(line[j],v*3);
         for(let k=0;k<3;k++){
           N[v*3+k]=tangent[k]/norm;
           C[v*4+k]=min(255,fit.color[k]*shade);
         }
         C[v*4+3]=255;
         for(const [k,[id,weight]] of groups[j].entries()){J[v*4+k]=id;W[v*4+k]=weight}
         T.set([sign*w,t,5],v*3);v++;
       }
       if(j){out.set([v-4,v-3,v-2,v-2,v-3,v-1],cursor);cursor+=6}
     }
   }
 }
 return out;
}

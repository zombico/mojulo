// Convert the fitted portrait's millimetre geometry to the joined rest frame.
// Keep the original surface coordinates for fibre lookup through deformation.
export function hybridGroom(arrays,indices,fit,generate) {
 const {xyz,uv,weights,bones}=arrays;
 const {mode,spec,roots}=fit.hybrid;
 const radii=Uint8Array.from(atob(roots),c=>c.charCodeAt(0));
 const eye=fit.k*fit.marks.eyeR.z,origin=fit.men+eye;
 const {atan2,sin,cos,PI,round,hypot,min,max,abs}=Math;
 const clamp=x=>min(1,max(0,x));
 const smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const sum=new Float32Array(radii.length),mass=new Float32Array(radii.length);
 // Transfer the plate's radial scalp to this hero's skin, ignoring ears and face outliers.
 for(let i=0;i<xyz.length;i+=3){
   if(uv[i+2]!==1)continue;
   const x=1000*xyz[i],y=1000*(xyz[i+1]-fit.ty),z=1000*(xyz[i+2]-origin);
   if(z< -63)continue;
   const a=atan2(x,y)*96/PI+192,e=atan2(z,hypot(x,y))*96/PI+48;
   const r=hypot(x,y,z)*2,delta=r-radii[round(e)*192+round(a)%192];
   if(abs(delta)>28)continue;
   for(let j=round(e)-4;j<=min(96,round(e)+4);j++)for(let k=round(a)-5;k<=round(a)+5;k++){
     const w=max(0,1-((j-e)**2+(k-a)**2*.62)/18)**2;
     const h=j*192+k%192;sum[h]+=w*delta;mass[h]+=w;
   }
 }
 for(let i=0;i<radii.length;i++)radii[i]=min(255,round(radii[i]+sum[i]/(.2+mass[i])));
 const hair=generate(mode,{...spec,rootOverlap:mode===2?6:0},radii,true,mode===2);
 const n=xyz.length/3,count=hair.vertices.length/10;
 const base=indices.filter(i=>uv[3*i+2]!==4);
 const out=new Uint32Array(base.length+hair.indices.length);out.set(base);
 hair.indices.forEach((id,i)=>out[base.length+i]=id+n);
 for(const [key,a] of Object.entries(arrays)){
   const next=new a.constructor((n+count)*a.length/n);next.set(a);arrays[key]=next;
 }
 const {xyz:P,normal:N,color:C,uv:T,bones:J,weights:W}=arrays;
 // Pick a nearby authored hanging section for the lower lengths.
 const sections=[];
 for(const {ids,ring} of fit.locks||[])for(let i=0;i<ids.length;i+=ring){
   const id=ids[i],v=3*id;
   sections.push([xyz[v]*1000,(xyz[v+1]-fit.ty)*1000,(xyz[v+2]-origin)*1000,id]);
 }
 // Smooth nearby guide influences so a lock cannot pick up a single
 // shoulder vertex across the middle of its width as the pose changes.
 const cache=new Map();
 function binding(x,y,z){
   if(z>=-46||!sections.length)return [[fit.bone,1]];
   x=round(x/6)*6;y=round(y/6)*6;z=round(z/6)*6;
   const key=x+','+y+','+z;
   if(cache.has(key))return cache.get(key);
   const mix=new Map();
   for(const [u,b,c,id] of sections){
     const d=(x-u)**2+(y-b)**2+(z-c)**2;
     const factor=1/(625+d)**3;
     for(let k=id*4;k<id*4+4;k++)if(weights[k]){
       mix.set(bones[k],(mix.get(bones[k])||0)+factor*weights[k]);
     }
   }
   const top=[...mix].sort((a,b)=>b[1]-a[1]).slice(0,4);
   const total=top.reduce((s,p)=>s+p[1],0);
   const result=top.map(([id,w])=>[id,w/total]);
   cache.set(key,result);
   return result;
 }
 // The jacket depth on either side of the shoulders in 1 cm bins.
 const chest=new Float32Array(51),back=new Float32Array(51);
 for(let i=0;i<xyz.length;i+=3){
   const j=round((fit.men-xyz[i+2])*100);
   if(j<0||j>50||uv[i+2]===4||abs(xyz[i])>.128)continue;
   const y=1000*(xyz[i+1]-fit.ty);
   chest[j]=max(chest[j],y);back[j]=max(back[j],-y);
 }
 for(const row of [chest,back]){
   for(let j=1;j<=50;j++)row[j]=max(row[j],row[j-1]-5);
   for(let j=49;j>=0;j--)row[j]=max(row[j],row[j+1]-7);
   for(let k=0;k<5;k++)for(let j=1;j<50;j++)row[j]=.5*row[j]+.25*(row[j-1]+row[j+1]);
 }
 function profile(row,d){
   const u=clamp(d/490)*49,j=Math.floor(u);
   return row[j]+(row[j+1]-row[j])*(u-j);
 }
 const src=hair.vertices;
 for(let i=0;i<count;i++){
   const h=i*10,v=n+i;
   let x=src[h],y=src[h+1],z=src[h+2]-10;
   const g=src[h+6],t=src[h+7],kind=src[h+8];
   const angle=hair.angles?.[i]||0;
   if(angle&&z<0){
     const a=abs(angle),side=Math.sign(angle),front=a<1.49;
     const drop=-z;
     const d=drop+(front?1.14:1.53)*max(0,drop-28)-eye*1000;
     const f=smooth((drop-15)/68);
     const wave=sin(d*.033+a*3.2+side*.6*clamp((PI-a)*2)),twist=cos(d*.036+a*2.3);
     const ripple=sin(a*22+spec.seed*.31+d*.016);
     const edge=front?(a-1.2)*76:(PI-a)*74-4;
     const layer=kind===2?0:5;
     const offset=x*cos(angle)-y*sin(angle);
     const width=kind===2?0:offset*.36;
     const target=side*(front?91+edge:edge)+wave*(front?13:9)+width;
     const surface=profile(front?chest:back,d)+13+layer+3*ripple+twist*6;
     x+=f*(target-x);
     y+=f*((front?1:-1)*surface-y);
     z=-eye*1000-d;
   }
   P.set([x*.001,fit.ty+y*.001,origin+z*.001],3*v);
   N.set(src.subarray(h+3,h+6),3*v);
   T.set([g,t,7+kind+(kind===2?angle*.1:0)],3*v);
   C.set([...fit.color,255],4*v);
   for(const [j,[id,w]] of binding(x,y,z).entries()){
     J[4*v+j]=id;W[4*v+j]=w;
   }
 }
 return out;
}

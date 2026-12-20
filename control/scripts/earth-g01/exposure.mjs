import {rayQuad} from './core/effects/light-diffusion-3d.js';
// World-space triangle index. Split on the widest axis. Transparent water,
// decoration and distant ridges are excluded as in the source collision scene.
export function project({buf,stats,points},S,R){
 const tris=[];
 const end=21*(stats.walls+stats.ledge+stats.bridge+stats.boulders);
 for(let i=0;i<end;i+=21){
   if(Math.abs(buf[i+2]-S[2])>R+3&&Math.abs(buf[i+9]-S[2])>R+3&&Math.abs(buf[i+16]-S[2])>R+3)continue;
   const t=[0,7,14].map(o=>[buf[i+o],buf[i+o+1],buf[i+o+2]]);
   if([0,1,2].some(j=>t.every(v=>v[j]>S[j]+R)||t.every(v=>v[j]<S[j]-R)))continue;
   tris.push(t);
 }
 function build(a){
   let lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
   for(const tri of a)for(const p of tri)for(let j=0;j<3;j++){
     if(p[j]<lo[j])lo[j]=p[j];if(p[j]>hi[j])hi[j]=p[j];
   }
   if(a.length<=10)return {lo,hi,a};
   const spans=hi.map((x,j)=>x-lo[j]),axis=spans.indexOf(Math.max(...spans));
   a.sort((x,y)=>x[0][axis]-y[0][axis]);
   const m=a.length>>1;
   return {lo,hi,l:build(a.slice(0,m)),r:build(a.slice(m))};
 }
 const root=build(tris);
 function hidden(node,d){
   let near=0,far=.99998;
   for(let j=0;j<3;j++){
     const a=node.lo[j]-S[j],b=node.hi[j]-S[j];
     if(!d[j]){if(a>0||b<0)return false;continue;}
     near=Math.max(near,Math.min(a/d[j],b/d[j]));
     far=Math.min(far,Math.max(a/d[j],b/d[j]));
     if(near>far)return false;
   }
   if(!node.a)return hidden(node.l,d)||hidden(node.r,d);
   return node.a.some(t=>rayQuad(S,d,t)<.99998);
 }
 return points.map(({p})=>{
   const d=p.map((x,i)=>x-S[i]),r=Math.hypot(...d);
   if(r>=R)return [0,0];
   if(hidden(root,d))return [1,0];
   return [2,(1-(r/R)**2)**2];
 });
}

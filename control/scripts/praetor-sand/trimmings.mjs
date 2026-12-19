import {forgeRegalia} from './regalia.mjs';
import {extremities,eye} from './extremities.mjs';
import {forge} from './harness.mjs';
// Analytic adornments use the same 16 byte grain format as the fitted plates.
const {sin,cos,PI,hypot}=Math,tau=2*PI;
const unit=a=>a.map(x=>x/(hypot(...a)||1));
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const add=(a,b,n=1)=>a.map((x,i)=>x+n*b[i]);
// Local to the trunk mount. Roll over the shoulders before hanging free.
export function mantlePoint(a,t){
 const u=Math.min(1,t/.15),angle=u*PI/2,d=Math.max(0,(t-.15)/.85);
 const fold=29*a+sin(t*4+a*5)*.75;
 return [a*(390+60*sin(angle)+266*d)-102*d*d,
   863-86*a*a-140*(1-cos(angle))-1490*d,
   66-(340-71*a*a)*sin(angle)-174*d+67*d*a*a+(18*sin(angle)+20*d)*cos(fold)];
}
function mantleNormal(a,t){
 const across=add(mantlePoint(a+.001,t),mantlePoint(a-.001,t),-1);
 const down=add(mantlePoint(a,t+.001),mantlePoint(a,t-.001),-1);
 return unit(cross(down,across));
}
export function trimmings(tubes={},sheetParts,style){
 const reed=style==="reed";
 let list=[],seed=19;
 function grain(p,n,colour,r,tag){
   const b=Buffer.alloc(16),shade=.82+.34*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   for(let i=0;i<3;i++){
     b.writeInt16LE(Math.round(p[i]*32),i*2);b.writeInt8(Math.round(n[i]*127),12+i);
     b[6+i]=Math.min(255,Math.round(colour[i]*shade));
   }
   b[9]=Math.round(r*8);b[10]=tag;b[11]=(b[6]+b[7]+b[8])/3;list.push(b);
 }
 const flush=()=>{let result=Buffer.concat(list);list=[];return result};
 const silver=[131,137,139],gold=[191,136,55],iron=[65,65,74];
 function tube(p,q,r,t,mat=iron,step=4){
   const d=add(q,p,-1),w=unit(d),u=unit(cross(w,Math.abs(w[1])<.91?[0,1,0]:[1,0,0])),v=cross(w,u);
   const count=Math.ceil(hypot(...d)/step);
   for(let i=0;i<=count;i++){
     const a=i/count,l=r+(t-r)*a,num=Math.max(4,Math.ceil(tau*l/step));
     for(let j=0;j<num;j++){
       const angle=tau*j/num,n=add(v.map(x=>x*cos(angle)),u,sin(angle));
       grain(add(add(p,d,a),n,l),unit(add(n,w,(r-t)/hypot(...d))),mat,step*1.12,mat===gold?1:0);
     }
   }
 }
 function drape(cape){
   const cols=cape?290:88,rows=cape?360:124;
   for(let i=0;i<=cols;i++){
     const a=2*i/cols-1;
     const hem=(cape?1610:493)-(cape?256:175)*a*a-(cape?142:66)*Math.abs(sin(a*14+sin(4*a)))**8-20*sin(a*55);
     for(let j=0;j<=rows;j++){
       const t=j/rows,h=(cape?1620:581)*t;
       if(h>hem)continue;
       const f=(cape?29:16)*a+sin(t*4+a*5)*.75;
       const width=119+10*t;
       const c=.89+.28*cos(f)+.11*sin(2*f);
       const edge=1-Math.abs(a);
       const trim=edge<.019||Math.abs(edge-.055)<.006||(!cape&&Math.abs(h-hem+25)<3)||
         (cape&&Math.abs(edge-.091)<.02*(1+cos(h*.049))&&sin(h*.049)>.1);
       const col=trim?[133,90,47]:(reed?[26,89,82]:cape?[65,32,92]:[54,26,76]).map(x=>x*c);
       const z=35+98*t+17*cos(f);
       grain(cape?mantlePoint(a,t):[a*width,-h,z],cape?mantleNormal(a,t):unit([1.35*sin(f),.08,1]),col,cape?7.8:6.2,trim?1:3);
     }
   }
   return flush();
 }
 const mantle=drape(true),skirt=drape(false);
 // Haft, ferrules, alternating links and spiked iron weight.
 const grip=t=>[eye[0],eye[1],t];
 tube(grip(-192),grip(306),16,16,[74,43,32]);
 for(let i=-186;i<=298;i+=35)tube(grip(i),grip(i+6),18,18,gold);
 tube(grip(-225),grip(-190),27,21,gold);
 tube(grip(270),grip(312),25,31,gold);
 function ring(c,axis,width,radius){
  const link=j=>add(add(c,axis,radius*cos(tau*j/32)),[0,1,0],width*sin(tau*j/32));
  for(let j=0;j<32;j++)tube(link(j),link(j+1),7,7,silver,4.5);
 }
 ring(eye,[0,0,1],24,30);
 if(reed){
  tube(grip(-660),grip(-220),18,18,[119,62,33]);
  tube(grip(309),grip(826),18,16,[119,62,33]);
  for(const z of [-660,-475,-285,362,545,720,816])tube(grip(z),grip(z+15),22,22,gold);
 }
 const haft=flush();
 ring([0,0,0],[1,0,0],18,34);
 const link=flush(),centre=[0,0,0];
 for(let j=0;j<78;j++)for(let i=0;i<154;i++){
   const a=i*tau/154,b=j*PI/77,n=[sin(a)*sin(b),cos(b),cos(a)*sin(b)];
   grain(add(centre,n,103),n,Math.abs(n[1])<.1?gold:iron,5,Math.abs(n[1])<.1?1:0);
 }
 for(let j=0;j<3;j++)for(let i=0;i<7;i++){
   const a=tau*(i+.5*j)/7,n=unit([sin(a),j-1,cos(a)]);
   tube(add(centre,n,91),add(centre,n,124),27,19,gold);
   tube(add(centre,n,124),add(centre,n,186),20,1,silver);
 }
 const weight=flush();
 for(let j=0;j<6;j++)grain([j*3,0,0],[0,1,0],[255,156,46],4.5-j*.45,1);
 const spark=flush();
 for(let i=15;i<spark.length;i+=16)spark[i]=255;
 const out={mantle,skirt,haft,link,weight,spark,...extremities(grain,flush,tube),...forge(grain,flush)};
 for(const [part,sections] of Object.entries(tubes)){
  if(!/^[a-z][a-z0-9_-]{0,48}$/i.test(part)||part in out)throw Error("Invalid tube part");
  for(const [a,b,r,t,color] of sections)tube([0,0,a],[0,0,b],r,t,color);
  out[part]=flush();
 }
 // Each mold owns its finish. Replacing one slot must not reseed its siblings.
 if(sheetParts)Object.assign(out,forgeRegalia(grain,flush,sheetParts,id=>{
  seed=19;
  for(const c of id)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
 },style));
 return out;
}

// The fixed Soft House comparison layout, including its posed accessories.
// Find each connected upholstered component on the original room mesh.
export function cushions(faces){
 const owners=new Map(),pieces=new Set();
 for(const face of faces){
  const [k,pts]=face;if(k!==3&&k!==4)continue;
  const keys=pts.map(p=>k+':'+p.join(','));
  const used=new Set(keys.map(key=>owners.get(key)).filter(Boolean));
  const part=used.values().next().value||{keys:new Set(),faces:[],k};
  pieces.add(part);
  for(const old of used)if(old!==part){
   pieces.delete(old);part.faces.push(...old.faces);
   for(const key of old.keys){owners.set(key,part);part.keys.add(key)}
  }
  for(const key of keys){owners.set(key,part);part.keys.add(key)}
  part.faces.push(face);
 }
 const hidden=new Set(),pads=[];
 for(const part of pieces){
  const points=part.faces.flatMap(f=>f[1]);
  const bounds=[0,1,2].map(i=>{const coords=points.map(p=>p[i]);return [Math.min(...coords),Math.max(...coords)]});
  const [x,y,z]=bounds.map(([a,b])=>(a+b)/2);
  const [w,d,h]=bounds.map(([a,b])=>b-a);
  const seat=z>1&&h<.8,back=z>1.8&&h<1.45;
  if(!seat&&!back)continue;
  for(const f of part.faces)hidden.add(f);
  pads.push({x,y,z,w,d,h,seat,sofa:part.k===3});
 }
 return {hidden,pads};
}
export function softGoods(dst,pads,accessories){
 const unit=v=>{const m=Math.hypot(...v)||1;return v.map(x=>x/m)};
 const sub=(a,b)=>a.map((x,i)=>x-b[i]);
 const cross=(a,b)=>a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3]);
 // Shared smooth normals from the deformed parametric surface.
 function surface(k,U,V,fn){
  const ps=[],grid=[];
  for(let j=0;j<=V;j++)for(let i=0;i<=U;i++)ps.push(fn(i/U,j/V));
  for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
   const a=j*(U+1)+i;
   const n=unit(cross(sub(ps[a+(i<U?1:0)],ps[a-(i?1:0)]),sub(ps[a+(j<V?U+1:0)],ps[a-(j?U+1:0)])));
   grid.push([...ps[a],...n,k]);
   if(i&&j)for(const q of [a-U-2,a-U-1,a,a-U-2,a,a-1])dst.push(...grid[q]);
  }
 }
 const {sin,cos,abs,pow,exp,PI}=Math;
 let seatTop;
 // Local axes run along the cushion, across it, and out through its face.
 for(const {x,y,z,w,d,h,seat,sofa} of pads){
  const a=(sofa?d:w)/2-.012,b=(seat?(sofa?w:d):h)/2,c=(seat?h:sofa?w:d)/2;
  const count=sofa&&!seat?3:1;
  for(let q=0;q<count;q++){
   const A=a/count-.008,mid=-a+(q+.5)*2*a/count;
   function point(u,v,t){
    const l=A*u,r=b*v;
    const puff=pow(Math.max(0,(1-u*u)*(1-v*v)),.66);
    const folds=(sin(l*22+v*4)+.4*sin(l*46-v*2))*pow(abs(v),6)+sin(r*27+3*u)*pow(abs(u),8);
    const pinch=(1-pow(abs(v),6))*(1-pow(abs(u),6));
    const depth=t*(c+(seat?.13:.195)*puff+.024*folds*pinch+.013*sin(3*l+2*r)*puff);

    const L=mid+l*(1-.025*v*v-.029*t*t),R=r*(1-.056*u*u-.048*t*t);
    if(seat)return sofa?[x+R,y+L,z+depth]:[x+L,y+R,z+depth];
    return sofa?[x+depth-.115*R,y+L,z+R+.025]:[x+L,y+Math.sign(-y-6)*(depth-.09*R),z+R+.035];
   }
   if(sofa && seat)seatTop=(px,py)=>point(Math.max(-1,Math.min(1,(py-y)/A)),Math.max(-1,Math.min(1,(px-x)/b)),1)[2];
   const type=sofa?16:17;
   const N=Math.ceil(A*21),M=Math.ceil(b*25);
   function uv(i){return Math.sin((i-.5)*PI)}
   for(let side of [-1,1]){
    surface(type,N,M,(i,j)=>point(uv(i),uv(j),side));
    surface(type,N,8,(i,j)=>point(uv(i),side,uv(j)));
    surface(type,M,8,(i,j)=>point(side,uv(i),uv(j)));
    // The cord follows the actual rim of the fabric.
    for(let edge of [-1,1])for(let axis of [0,1]){
     surface(sofa?18:19,axis?M:N,7,(i,j)=>{
      let f=2*PI*j,k=.015*cos(f),t=side+.015*sin(f)/c;
      return axis?point(edge*(1+k/A),uv(i),t):point(uv(i),edge*(1+k/b),t);
     });
    }
   }
  }
 }
 if(!accessories)return;
 function pillow(x,y,z,scale,angle,twist,k){
  function pos(u,v,t){
   const flat=pow(Math.max(0,(1-u*u)*(1-v*v)),.55);
   const fold=sin(19*u+4*v)*pow(abs(v),4)+sin(20*v+3*u)*pow(abs(u),4);
   const r=t*(.39*flat+.068*fold*flat+.022);
   const a=u*(.67+.063*v*v)-.03*sin(v*3),b=v*(.66+.05*u*u)-.042*exp(-u*u*12)*v;
   const w=a*cos(angle)-b*sin(angle),h=b*cos(angle)+a*sin(angle);
   return [x+scale*(r-.26*h+twist*w),y+scale*w,z+scale*h];
  }
  for(const sign of [-1,1]){
   surface(k,36,36,(i,j)=>pos(2*i-1,2*j-1,sign));
   for(let e of [0,1])surface(22,36,6,(i,j)=>{
    const a=sign*(1+.017*cos(2*PI*j));
    return pos(e?a:2*i-1,e?2*i-1:a,1.14*sin(2*PI*j));
   });
  }
 }
 pillow(9.00,-6.71,2.27,.94,-.19,.09,20);
 pillow(9.61,-6.03,2.096,.79,.23,-.13,21);
 pillow(9.07,-2.49,2.26,.98,.15,-.24,20);
 // A woven runner lying over the seat, gathered at the front and finished with fringe.
 function drape(u,v){
  const ripple=.036*sin(6*PI*u+v*3)+.017*sin(16*PI*u-v*5);
  const y=-3.15+1.53*u+.078*sin(6*v+u)+.055*v;
  const path=[[9.31,1.69],[9.54,1.695],[9.78,1.69],[10.05,1.665],[10.36,1.605],[10.59,1.548],[10.72,1.50],[10.79,1.39],[10.827,1.16],[10.845,.97],[10.87,.76],[10.9,.565]];
  const a=Math.min(10,Math.floor(v*11)),t=v*11-a;
  const [x,z]=path[a].map((n,j)=>n*(1-t)+path[a+1][j]*t);
  const lift=.048+ripple+.024*sin(5*PI*u+v*5);
  const bend=Math.max(0,Math.min(1,(v-.44)*4));
  const contact=seatTop ? Math.min(1,Math.max(0,(.59-v)*10)) : 0;
  const onSeat=(seatTop?.(x,y)??z)+.018+Math.max(0,lift)*.88;
  return [x+bend*lift,y,onSeat*contact+(1-contact)*(z+lift*(1-bend)+.037*sin(9*u)*v+.04*u)];
 }
 surface(23,66,55,drape);
 for(let i=0;i<42;i++)surface(24,1,4,(u,v)=>{let [x,y,z]=drape((i+.45*u)/42,1);return [x+.015*v*sin(i),y+.018*v*sin(i*.9),z-v*(.18+.038*sin(i*3))]});
}

export function geometry(data,mode){
 const normals=new Map();
 if(mode)for(const [k,P,n] of data.faces)if((k===3||k===4)&&n)for(const p of P){
  const key=p.join(),a=normals.get(key)||[0,0,0];
  normals.set(key,a.map((c,i)=>c+n[i]));
 }
 let vertices=[];
 function face(k,pts,n){
  if(!n){
   const a=pts[1].map((v,i)=>v-pts[0][i]),b=pts[2].map((v,i)=>v-pts[0][i]);
   n=a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3]);
   const l=Math.hypot(...n);if(!l)return;n=n.map(v=>v/l);
  }
  for(let i=1;i<pts.length-1;i++)for(const j of [0,i,i+1]){
   const sm=(k===3||k===4)&&normals.get(pts[j].join());
   const l=sm&&Math.hypot(...sm);
   vertices.push(...pts[j],...(l?sm.map(x=>x/l):n),k);
  }
 }
 const pieces=cushions(data.faces);
 for(let f of data.faces){
  if(mode&&pieces.hidden.has(f))continue;
  if(mode&&f[0]===5&&f[1].every(p=>p[2]>.9&&p[2]<1.55&&((p[0]>7.7&&p[0]<10.81&&p[1]<-1.4&&p[1]>-7.52)||(p[0]>11.58&&p[0]<13.39&&p[1]<-7.77)||(p[0]>2.54&&p[0]<4.34&&p[1]>-3.73))))continue;
  face(...f);
 }
 if(mode)softGoods(vertices,pieces.pads,mode===2);
 function box(k,x,y,z,w,d,h){
  for(let j=0;j<3;j++)for(let s of [-1,1]){
   let n=[0,0,0];n[j]=s;
   face(k,[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x,y,z].map((v,i)=>v+[w,d,h][i]*.5*(i===j?s:i===(j+1)%3?a:b))),n);
  }
 }
 // A fixed set of accessories for comparing the same shapes under all cards.
 box(12,18.19,-10.,4.09,.12,3.92,8.18);
 for(let x of [1.46,7.55,10.46,16.54]){
  for(let i=0;i<38;i++){
   function point(j,z){return [x+(j/38-.5)*(z<1?1.09:.9),-.65+.103*Math.cos(j*.86),z]}
   face(13,[point(i,.2),point(i+1,.2),point(i+1,7.45),point(i,7.45)]);
  }
 }
 for(let x of [4.5,13.5])box(8,x,-.6,7.55,7.8,.088,.09);
 for(let x of [9]){
  box(5,x,-.42,5.08,1.84,.12,2.88);box(14,x,-.497,5.08,1.69,.04,2.73)
 }
 for(let z of [2.44,4.14,5.84,7.54]){
  box(5,.92,-11.64,z,1.09,3.2,.12);
  for(let i=0;i<9&&z<7;i++)box([4,6,12,3,5][i%5],1.05,-12.94+i*.178,z+.5,.65,.165,.87+.12*Math.sin(i*9));
 }
 for(let y of [-13.18,-10.1])box(5,.95,y,4.98,1.08,.11,5.25);
 function plant(x,y,z,r){
  const pt=(a,h,w)=>[x+r*Math.cos(a)*w,y+r*Math.sin(a)*w,z+r*h];
  for(let j=0;j<24;j++){
   let a=j*Math.PI/12,b=(j+1)*Math.PI/12;
   face(6,[pt(a,0,.34),pt(b,0,.34),pt(b,.88,.47),pt(a,.88,.47)]);
   face(5,[pt(a,.88,.47),pt(b,.88,.47),[x,y,z+r*.88]]);
  }
  for(let j=0;j<38;j++){
   let a=j*2.4,h=1.17+j*.062,w=.47+.49*Math.sin(j*.11);
   const m=pt(a,h,w*.83),l=pt(a-.27,h-.12,w),q=pt(a+.27,h-.12,w),end=pt(a,h+.18+.3*Math.cos(j*3),w*1.56);
   for(const b of [l,q]){face(15,[pt(a,.84,.045),m,b]);face(15,[m,b,end])}
  }
 }
 plant(2,-10.25,0,1.09);plant(15.34,-1.75,0,.91);plant(13.18,-5.68,1.39,.33);
 return new Float32Array(vertices);
}

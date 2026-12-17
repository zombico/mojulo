export function surface(s,x,y){
  const i=(x-s.west)/s.field.cell,j=(s.north-y)/s.field.cell;
  if(!Number.isFinite(i+j)||i<0||j<0||i>=s.field.nx-1||j>=s.field.ny-1)return null;
  const a=Math.floor(i),b=Math.floor(j),k=b*s.field.nx+a,f=s.field;
  const u=i-a,v=j-b;
  // Match the diagonal used by the rendered triangles.
  const at=h=>u+v<=1?h[k]*(1-u-v)+h[k+1]*u+h[k+s.field.nx]*v:
    h[k+s.field.nx+1]*(u+v-1)+h[k+1]*(1-v)+h[k+s.field.nx]*(1-u);
  const depth=at(f.fluid.d);
  return {depth,z:at(f.h)+depth};
}

export function launch(s,x,y,kind,seed){
  const hit=surface(s,x,y);
  if(!hit||hit.depth<.025)return [];
  const packets=s.packets[kind];
  if(!packets)throw RangeError('Invalid water impact');
  const angle=seed*2.39996323,c=Math.cos(angle),b=Math.sin(angle);
  const rotate=([u,v,z])=>[u*c-v*b,u*b+v*c,z];
  return packets.map(p=>{
    const [a,d]=rotate(p.at);
    return {at:[x+a,y+d,hit.z],vel:rotate(p.vel),r:p.r,age:0};
  });
}
export function travel(s,d,seconds){
  d.age+=seconds;
  const [a,b,c]=d.at,[vx,vy,vz]=d.vel,t=d.age;
  const x=a+vx*t,y=b+vy*t,z=c+vz*t-4.905*t*t;
  const h=surface(s,x,y);
  if(!h||t>2)return null;
  if(z<=h.z&&vz-9.81*t<0)return h.depth>.015?{x,y,z:h.z,landed:true}:null;
  return {x,y,z,vx,vy,vz:vz-9.81*t};
}


// Transfer depth to wet neighbours, leaving dry banks and total volume intact.
export function displace(s,x,y,kind){
  const h=surface(s,x,y);
  if(!h||h.depth<.025)return 0;
  const d=s.field.fluid.d,i=Math.round((x-s.west)/s.field.cell),j=Math.round((s.north-y)/s.field.cell),k=j*s.field.nx+i;
  if(i<=0||i>=s.field.nx-1||j<=0||j>=s.field.ny-1)return 0;
  const rim=[k-1,k+1,k-s.field.nx,k+s.field.nx].filter(a=>d[a]>.025);
  if(!rim.length)return 0;
  const amount=Math.min(.65*d[k],kind==='step'?.045:kind==='stone'?.24:.62);
  d[k]-=amount;
  for(const a of rim)d[a]+=amount/rim.length;
  return amount*s.field.cell**2;
}

// Extend wet elevation beneath the bank. Dry vertices at cliff height would
// pull triangles vertically up the cliff even with a depth discard.
export function waterHeights(f,out){
  const d=f.fluid.d;
  for(let k=0;k<d.length;k++){
    const z=f.h[k]+d[k];
    if(d[k]>.012){out[k]=z;continue;}
    let level=z;
    for(const b of [-f.nx,0,f.nx])for(const a of [-1,0,1]){
      if(k%f.nx+a<0||k%f.nx+a>=f.nx)continue;
      const j=k+b+a;
      if(d[j]>.012)level=Math.min(level,f.h[j]+d[j]);
    }
    out[k]=level;
  }
}

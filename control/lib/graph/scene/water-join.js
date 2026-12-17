// Weld the +X trail streams to the actual GeoCube river ribbon, whose
// painted rows can be half a cell away from the hydrology plan. One shared
// boundary per mouth, no overlapping transparent faces or submerged caps.
const mix=(a,b,t)=>a+(b-a)*t;
const ramp=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
function atY(f,y){
  const [a,b,c,d]=f.corners;
  if(y<a[1]||y>d[1]||d[1]<=a[1])return;
  const t=(y-a[1])/(d[1]-a[1]);
  return [mix(a[0],d[0],t),mix(b[0],c[0],t),mix(a[2],d[2],t)];
}
export function joinWater(payload,field,channels){
  const river=payload.faces.filter(f=>f.water&&f.group==='water'&&!f.ford&&f.corners?.length===4);
  const bank=y=>{for(const f of river){const r=atY(f,y);if(r)return r;}};
  if(!river.length)return;
  const mouths=[],cuts=new Set(),remove=new Set(),surface=[];
  for(const ford of channels){
    const {line,half}=ford;
    const [start,y]=line[0],lo=y-half,hi=y+half,mid=bank(y);
    if(!mid||!bank(lo)||!bank(hi)||start>=mid[0]||line.at(-1)[0]<mid[0])continue;
    const ys=new Set([lo,hi,y]);
    for(const f of river)for(const p of f.corners)if(p[1]>lo&&p[1]<hi)ys.add(p[1]);
    const rows=[...ys].sort((a,b)=>a-b);
    if(rows.some(v=>!bank(v)))continue;
    const left=Math.min(...rows.map(v=>bank(v)[0]));
    const approach=line.filter(p=>p[0]<left-1.3);
    if(!approach.length)continue;
    const [x0,,z0]=approach.at(-1);
    const strips=payload.faces.filter(f=>f.ford&&Math.abs((f.corners[0][1]+f.corners[3][1])/2-y)<1e-5);
    if(!strips.length)continue;
    for(const f of strips)remove.add(f);
    const sample=(v,t)=>{
      const [x,,z]=bank(v);
      return [mix(x0,x,t),v,mix(z0,z,ramp(t))];
    };
    const steps=Math.ceil((Math.max(...rows.map(v=>bank(v)[0]))-x0)/.45);
    const row=v=>[...approach.map(([x,,z])=>[x,v,z]),...Array.from({length:steps},(_,i)=>sample(v,(i+1)/steps))];
    let prev;
    for(const v of rows){
      cuts.add(v);
      const next=row(v);
      if(prev)for(let i=1;i<next.length;i++)surface.push({...river[0],corners:[prev[i-1],prev[i],next[i],next[i-1]]});
      prev=next;
    }
    ford.line=row(y);
    mouths.push([start,mid[0],y,half]);
    // Open only the last metres of the authored crossing in the exported
    // field. The underlying bank would otherwise occlude the joined edge.
    const {nx,ny,dx,x0:ox,y0:oy,z0:min,z1:max,heights}=field;
    for(let j=Math.max(0,Math.floor((lo-oy)/dx));j<ny&&oy+j*dx<=hi;j++){
      const v=oy+j*dx,s=1-ramp((Math.abs(v-y)/half-.54)/.46);
      const [x,,z]=bank(v);
      for(let i=Math.max(0,Math.floor((x0-ox)/dx));i<nx&&ox+i*dx<=x+1.4;i++){
        const u=ox+i*dx,k=i+j*nx,t=(u-x0)/(x-x0);
        const target=mix(z0,z,ramp(t))-.24*s;
        const h=min+heights[k]*(max-min)/65535;
        const blend=s*ramp(t*3)*ramp((x+1.4-u)/1.1);
        if(target<h&&blend>0)heights[k]=Math.max(0,Math.round(65535*(mix(h,target,blend)-min)/(max-min)));
      }
    }
  }
  if(!mouths.length)return;
  for(const f of river){
    remove.add(f);
    const a=f.corners[0][1],b=f.corners[3][1];
    const ys=[a,...[...cuts].filter(v=>v>a&&v<b).sort((x,y)=>x-y),b];
    let prev;
    for(const y of ys){
      const [x,r,z]=atY(f,y);
      const next=[0,.22,.5,1].map(t=>[mix(x,r,t),y,z]);
      if(prev)for(let i=1;i<next.length;i++)surface.push({...f,corners:[prev[i-1],prev[i],next[i],next[i-1]]});
      prev=next;
    }
  }
  payload.faces=payload.faces.filter(f=>!remove.has(f)).concat(surface);
  return mouths;
}

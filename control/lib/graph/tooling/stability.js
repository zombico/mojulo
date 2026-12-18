// Signed tetrahedra about the origin. Assumes uniform density, positive outward shells.
export function solidCentroid(body) {
  const {vertProperties:v,triVerts:t,numProp:n}=body.getMesh();
  const sum=[0,0,0];
  let total=0;
  for(let i=0;i<t.length;i+=3){
    const a=t[i]*n,b=t[i+1]*n,c=t[i+2]*n;
    const weight=v[a]*(v[b+1]*v[c+2]-v[b+2]*v[c+1])
      +v[a+1]*(v[b+2]*v[c]-v[b]*v[c+2])+v[a+2]*(v[b]*v[c+1]-v[b+1]*v[c]);
    total+=weight;
    for(let j=0;j<3;j++)sum[j]+=weight*(v[a+j]+v[b+j]+v[c+j]);
  }
  if(!(total>0))throw Error('Expected a positive solid');
  return sum.map(s=>s/(4*total));
}

// Level surface, rigid assembly, point push horizontal, no anchors.
// Feet are the XY ground contact points in any order. Heights are above the desk.
export function stability(items,feet,{pushN,height,friction}) {
  if(!items.length||!items.every(p=>Number.isFinite(p.grams)&&p.grams>0&&p.at.length===3&&p.at.every(Number.isFinite))
    ||!feet.every(p=>p.length===2&&p.every(Number.isFinite))||![height,friction,pushN].every(Number.isFinite)
    ||height<=0||friction<0||pushN<0)throw Error('Invalid mass, contact or load');
  const grams=items.reduce((s,p)=>s+p.grams,0);
  const centre=[0,1,2].map(i=>items.reduce((s,p)=>s+p.grams*p.at[i],0)/grams);
  const cross=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
  const chain=points=>{
    const h=[];
    for(const p of points){
      while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=0)h.pop();
      h.push(p);
    }
    return h.slice(0,-1);
  };
  const sorted=[...feet].sort(([x,y],[u,v])=>x-u||y-v);
  const hull=chain(sorted).concat(chain(sorted.reverse()));
  const margins=hull.map((p,i)=>{
    const q=hull[(i+1)%hull.length];
    return cross(p,q,centre)/Math.hypot(p[0]-q[0],p[1]-q[1]);
  });
  if(hull.length<3||!margins.every(Number.isFinite))throw Error('Need three non-collinear contacts');
  const margin=Math.min(...margins),weight=grams*.00980665;
  const tipN=weight*Math.max(0,margin)/height,slideN=weight*friction;
  const flags=[];
  if(margin<=0)flags.push('centre_outside_or_on_edge');
  if(pushN>=slideN)flags.push('slide_threshold_reached');
  if(pushN>=tipN)flags.push('tip_threshold_reached');
  return {grams,centre,hull,margin,tipN,slideN,pushN,height,friction,flags};
}

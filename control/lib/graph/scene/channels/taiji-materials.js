// All four adapters are serialized into offline pages. The sampler adds wind
// in world units. No adapter advances the world clock or consumes a wake slot.
export function fireAir(base, sample, units=1) {
  return (x,y,z,t)=>{
    const wind=base?.(x,y,z,t) || [0,0,0];
    const u=[0,0,0];
    sample(u,x/units,y/units,z/units,'fire');
    return u.map((v,i)=>(wind[i]||0)+Math.max(-9,Math.min(9,v*units)));
  };
}

// Sample a tube's centreline. Endpoints remain on the hydraulic solution.
// A bounded lateral offset preserves flight time, apex and impact position.
export function bendJet(out, sample, jetAt, j, at, scale, end) {
  out.fill(0);
  if (!(end>0) || !Number.isFinite(end)) return;
  const n=out.length/2-1, u=[0,0,0];
  for(let i=1;i<n;i++) {
    const f=i/n, tau=f*end, p=jetAt(j,tau).p;
    u.fill(0);
    sample(u,at[0]+p[0]*scale,at[1]+p[1]*scale,at[2]+p[2]*scale,'fountain');
    const k=Math.min(.42*end,.32)*4*f*(1-f)/(1+Math.hypot(u[0],u[1])/(5*scale));
    out[i*2]=u[0]*k;
    out[i*2+1]=u[1]*k;
  }
}

export function carryMist(points,sample,life) {
  const v=[0,0,0];
  for (const q of points) {
    if (!(q?.u>0)) continue;
    v.fill(0);
    sample(v,q.p[0],q.p[1],q.p[2],'fountain');
    const dt=Math.min(.45,q.u*life)/(1+Math.hypot(...v)/6);
    for (let i=0;i<3;i++) q.p[i]+=v[i]*dt;
  }
}

// Sample around the release ring once. The existing solver owns subsequent
// drag, collisions, bounce and rest. Heavy fragments take less of the kick.
export function carryChips(points,sample,kind,density) {
  return (spray,env,t,loop)=>{
    const rays=points(spray,env,t,loop);
    const lift=kind==='lift', gain=Math.min(1,Math.sqrt(1200/density));
    for (const {v} of rays) {
      const d=(lift?1.25:.06)/(Math.hypot(v[0],v[1])||1);
      const wind=[0,0,0];
      sample(wind,env.at[0]+d*v[0],env.at[1]+d*v[1],lift?env.floor+.1:env.at[2]+.76,'debris');
      const k=gain*(lift?3.6:.55)/(1+Math.hypot(...wind)/8);
      v[0]+=k*wind[0];v[1]+=k*wind[1];
      if (!lift) v[2]+=k*wind[2];
    }
    return rays;
  };
}

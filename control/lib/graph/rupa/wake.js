// Scenery only. Positions and types are registered once. Solve the paths at
// emission, then sample from world time so pauses and frame skipping agree.
export function mountWake(envelope,receivers,options={}) {
  let last=-Infinity;
  const waves=[];
  function advance(now) {
    if (now<last) waves.length=0;
    last=now;
    while (waves.length && now-waves[0].born>=2.5) waves.shift();
  }
  function emit(at,strength,now) {
    advance(now);
    if (!(strength>0) || !Number.isFinite(strength)) return;
    const q=Math.min(1.5,strength), reach=2+4*Math.cbrt(q);
    const nearby=receivers.filter(r=>Math.abs(r.pos[1]-at[1])<=reach &&
      Math.abs(r.pos[0]-at[0])<=reach && Math.abs(r.pos[2]-at[2])<=reach+.1);
    if (!nearby.length) return;
    const E=envelope(at,{...options,reach,size:reach/2.5,probes:nearby.map(r=>r.pos)});
    const hits=new Map();
    E.paths.forEach((p,i)=>{
      if (!p) return;
      const r=nearby[i], d=p.distance, u=d/reach;
      const speed=r.kind==='water'?3.6:E.medium==='water'?7:13;
      const delay=d/speed*(.7+.3*u);
      const gain=q*(1-u)**2 / Math.max(.5,r.mass??1);
      const wind=E.wind[1]*.055;
      hits.set(r,{delay,gain,dx:p.dir[0]+E.wind[0]*.055,dy:p.dir[1]+wind});
    });
    if (hits.size) {
      waves.push({hits,born:now});
      if (waves.length>8) waves.shift();
    }
  }
  function sample(r,now) {
    advance(now);
    let x=0,y=0,z=0;
    for (const w of waves) {
      const h=w.hits.get(r);
      if (!h) continue;
      const t=now-w.born-h.delay;
      if (t<=0) continue;
      const k=r.kind, a=h.gain;
      if(k==='dust'||k==='loose') {
        const dust=k==='dust', u=t/(dust ? .82 : .46);
        if (u>=1) continue;
        const lift=dust?Math.sin(u*Math.PI):Math.abs(Math.sin(u*Math.PI*2))*(1-u);
        const drift=a*(dust ? 1.4*u*(2-u) : .26*lift);
        x+=drift*h.dx; y+=drift*h.dy; z+=a*lift*(dust ? .56 : .35);
      } else {
        const water=k==='water', cloth=k==='cloth';
        const phase=water?24:cloth?15:10;
        const swing=a*Math.sin(t*phase)*Math.exp(-t*(water?4:cloth?5:3.8));
        if(water) z+=swing*.24;
        else {x+=swing*h.dx; y+=swing*h.dy;}
      }
    }
    return {x:Math.tanh(x),y:Math.tanh(y),z:Math.tanh(z)};
  }
  return {emit,sample,advance};
}

// Extended from the December Wake Lab. Three-argument emit retains the original pulse.
import {vayoPoints} from "../../../lib/graph/rupa/vayo.js";
const turnSource=vayoPoints.toString().match(/const turn = .*?;/)?.[0];
if(!turnSource?.includes("Math.exp"))throw Error("Check Vayo rotation");
export const kernel=turnSource+"\n"+String.raw`function vayoEnvelope(at, o = {}) {
  const size = o.size > 0 ? o.size : 1.5, reach = o.reach > 0 ? o.reach : 2.5 * size, n = o.n || 32;
  const boxes = Array.isArray(o.colliders) ? o.colliders : [], ground = typeof o.ground === 'function' ? o.ground : null;
  const gAt = (x, y) => { const z = ground ? ground(x, y) : null; return typeof z === 'number' && Number.isFinite(z) ? z : null; };
  const floor = Number.isFinite(o.floor) ? o.floor : (gAt(at[0], at[1]) ?? at[2]);
  const o0 = [at[0], at[1], Math.max(at[2], floor) + 0.1];
  // the boxes near enough to matter (a city's thousands are not all asked)
  const near = boxes.filter((b) => b && b.min && b.max && b.min[0] - reach <= o0[0] && b.max[0] + reach >= o0[0] && b.min[1] - reach <= o0[1] && b.max[1] + reach >= o0[1] && b.min[2] - reach <= o0[2] && b.max[2] + reach >= o0[2]
    && !(o0[0] > b.min[0] && o0[0] < b.max[0] && o0[1] > b.min[1] && o0[1] < b.max[1] && o0[2] > b.min[2] && o0[2] < b.max[2]));
  // a ray against a box: the distance in, and the face's normal
  const slab = (b, d) => {
    let t0 = -Infinity, t1 = Infinity, ax = -1, sg = 0;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(d[k]) < 1e-9) { if (o0[k] < b.min[k] || o0[k] > b.max[k]) return null; continue; }
      const a = (b.min[k] - o0[k]) / d[k], c = (b.max[k] - o0[k]) / d[k], lo = Math.min(a, c);
      if (lo > t0) { t0 = lo; ax = k; sg = d[k] > 0 ? -1 : 1; }
      t1 = Math.min(t1, Math.max(a, c));
    }
    if (!(t1 >= t0 && t0 >= 0)) return null;
    const nn = [0, 0, 0]; if (ax >= 0) nn[ax] = sg;
    return { t: t0, n: nn };
  };
  // the directions, even over the sphere (a Fibonacci lattice, so the same every time)
  const dirs = [], golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const z = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(Math.max(0, 1 - z * z)), a = golden * i, d = [r * Math.cos(a), r * Math.sin(a), z];
    let hit = reach, nrm = null;
    for (const b of near) { const h = slab(b, d); if (h && h.t < hit) { hit = h.t; nrm = h.n; } }
    // the ground along it (a few steps; the floor plane where no ground is asked)
    if (d[2] < 0) {
      if (!ground) { const t = (o0[2] - floor) / -d[2]; if (t < hit) { hit = t; nrm = [0, 0, 1]; } }
      else for (let s = 1; s <= 8; s++) { const t = (hit * s) / 8, z0 = gAt(o0[0] + d[0] * t, o0[1] + d[1] * t) ?? floor; if (o0[2] + d[2] * t <= z0) { hit = t; nrm = [0, 0, 1]; break; } }
    } else if (ground) for (let s = 1; s <= 8; s++) { const t = (hit * s) / 8, z0 = gAt(o0[0] + d[0] * t, o0[1] + d[1] * t); if (z0 !== null && o0[2] + d[2] * t <= z0) { hit = t; nrm = [0, 0, 1]; break; } }
    dirs.push({ d, hit: Math.max(0.05, hit), open: Math.max(0.05, hit) / reach, n: nrm });
  }
  // the faces the rays met, as planes from the cast point (n toward it, P a point on it): what a slide may not pass
  const planes = [];
  for (const x of dirs) {
    if (!x.n) continue;
    const P = [x.d[0] * x.hit, x.d[1] * x.hit, x.d[2] * x.hit], c = x.n[0] * P[0] + x.n[1] * P[1] + x.n[2] * P[2];
    if (!planes.some((q) => q.n[0] === x.n[0] && q.n[1] === x.n[1] && q.n[2] === x.n[2] && Math.abs(q.c - c) < 0.05)) planes.push({ n: x.n, c });
  }
  // how much each direction gets: its openness, squared (a closed way takes little); and the ground's ways alone
  const cdf = (pick) => { let s = 0; const c = dirs.map((x) => (s += pick(x) ? x.open * x.open : 0)); return s > 0 ? c.map((v) => v / s) : dirs.map((_, i) => (i + 1) / dirs.length); };
  const pool = (Array.isArray(o.pools) ? o.pools : []).find((p) => p && p.min && p.max && at[0] >= p.min[0] && at[0] <= p.max[0] && at[1] >= p.min[1] && at[1] <= p.max[1] && at[2] >= p.min[2] && at[2] <= p.max[2]);
  const w = Array.isArray(o.wind) ? o.wind : [0, 0];
  // Exact sight lines for nearby scenery. Keep these out of the particle
  // distribution so registering a prop cannot change an existing spray.
  const paths = o.probes?.map(p => {
    const v = p.map((x,i) => x-o0[i]), distance = Math.hypot(...v);
    if (distance > reach) return null;
    const dir = distance ? v.map(x => x/distance) : [0,0,1];
    for (const box of near) {
      const h = slab(box,dir);
      if (h && h.t < distance-1e-5) return null;
    }
    if (ground) for (let i=1;i<8;i++) {
      const z = gAt(o0[0]+v[0]*i/8,o0[1]+v[1]*i/8);
      if (z !== null && z > o0[2]+v[2]*i/8) return null;
    }
    return {distance,dir};
  });
  return { ...(paths ? {paths} : {}), at: [at[0], at[1], at[2]], o: o0, size, reach, floor, dirs, planes, all: cdf(() => true), up: cdf((x) => x.d[2] > -0.2), flat: cdf((x) => Math.abs(x.d[2]) < 0.45),
    wind: [w[0] || 0, w[1] || 0], medium: pool ? 'water' : 'air', surface: pool ? pool.max[2] : null, density: o.density > 0 ? o.density : 1.2, g: o.g > 0 ? o.g : 9.81 };
}
function mountWake(envelope,receivers,options={}) {
  let last=-Infinity;
  const waves=[];
  function advance(now) {
    if (now<last) waves.length=0;
    last=now;
    for(let j=waves.length-1;j>=0;j--)if(now-waves[j].born>=waves[j].life)waves.splice(j,1);
  }
  function emit(at,strength,now,profile=null) {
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
      hits.set(r,{delay,gain,rx:r.pos[0]-at[0],ry:r.pos[1]-at[1],dx:p.dir[0]+E.wind[0]*.055,dy:p.dir[1]+wind});
    });
    if (hits.size) {
      waves.push({hits,born:now,profile,life:profile?(profile.hold??2.2)+2.5:2.5});
      if (waves.length>8) waves.shift();
    }
  }
    // Sample one event at a receiver's delayed local time. Positive y points into the scene.
  function response(r,h,t,P) {
    const {kind:k,pos:[px,py]}=r, R=Math.hypot(h.rx,h.ry)||.001;
    const {mode,hold=2.2,spin=1}=P;
    const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
    const a=h.gain,s=Math.max(0,t-hold),u=clamp(t/hold);
    const charge=ease(t/.8)*(.4+.6*u),tail=Math.exp(-s*2.5);
    const push=mode==='burst',draw=mode==='gather',twirl=mode==='spiral';
    const dust=k==='dust',rock=k==='loose',cloth=k==='cloth';
    const sign=spin<0?-1:1;
    // In paired mode each side follows a separate, opposite-signed core.
    const pair=twirl&&P.pair, side=h.rx<0?-1:1;
    const offset=pair?side*1.13:0, localX=h.rx-offset;
    const localR=Math.hypot(localX,h.ry);
    const rateSign=sign*(pair?side:1);
    const turnRate=turn(localR,rateSign*(pair?3.6:5),pair?.74:.92,1);
    const travel=.5*hold*u*u+(1-Math.exp(-3*s))/3;
    const phi=twirl?turnRate*travel:0;
    const release=push||draw;
    const tug=draw?ease(u)*Math.exp(-s*6):0;
    const decay=Math.exp(-s*3.6),attack=1-Math.exp(-s*19);
    const shock=release?attack*decay*3.7:0;
    const intensity=twirl?charge*tail:draw?tug:0;
    const f=clamp(a*1.1);
    let x=0,y=0,z=0,rot=0;
    if(dust||rock){
      const flight=rock?.71:1.43,b=clamp(s/flight);
      const out=release?1-(1-b)**(rock?5:3):0;
      const kick=(rock?.58:2.34)*out*a*(.66+.53*(r.k??.5));
      const loft=twirl?charge*(.76+.24*Math.sin(phi+(r.phase||0)))*Math.exp(-s*1.78):draw?.66*tug:0;
      const r0=R*(1-.81*f*tug-.17*f*intensity*(twirl?1:0))+kick;
      rot=phi*f*(rock?.36:1);
      const X=localX*Math.cos(rot)-h.ry*Math.sin(rot),Y=localX*Math.sin(rot)+h.ry*Math.cos(rot);
      x=offset+X*r0/R-h.rx;y=Y*r0/R-h.ry;
      z=(dust?1.42:.53)*a*(loft+(release?4*b*(1-b):0));
      if(rock&&release&&s>flight&&s<flight+.25)z+=.09*a*Math.sin(Math.PI*(s-flight)/.25);
    }else if(k==='water'){
      const wave=release?Math.sin(23*s)*Math.exp(-3*s):0;
      z=.19*a*(wave+intensity*Math.sin(5*R-7*t+(twirl?2*rateSign*Math.atan2(h.ry,h.rx):0)));
      rot=twirl?phi*f*.45:0;
    }else{
      const swing=release?Math.sin(s*(cloth?13:10))*Math.exp(-s*(cloth?4:3.5)):0;
      const radial=(shock*.66+.64*swing-tug*1.32)*a;
      const tangent=twirl?rateSign*intensity*a*1.68*(1+.18*Math.sin(5*t+R)):0;
      const scale=cloth?1.35:1;
      x=scale*Math.tanh(radial*h.dx-tangent*h.ry/Math.max(.1,localR));
      y=scale*Math.tanh(radial*h.dy+tangent*localX/Math.max(.1,localR));
    }
    // Limit loose travel at the near face of an optional screen.
    for(const q of options.colliders||[]){
      if(px<q.min[0]&&px+x>=q.min[0]&&py+y>=q.min[1]&&py+y<=q.max[1]&&r.pos[2]+z<q.max[2])x=q.min[0]-px-.01;
    }
    // A looping illustration returns scattered props to their rest positions between takes.
    const reset=1-ease((t+h.delay-hold-2.26)/.2);
    return {x:x*reset,y:y*reset,z:z*reset,rot:rot*reset};
  }
  function sample(r,now) {
    advance(now);
    let x=0,y=0,z=0,X=0,Y=0,Z=0,rot=0,custom=false;
    for (const w of waves) {
      const h=w.hits.get(r);
      if (!h) continue;
      const t=now-w.born-h.delay;
      if (t<=0) continue;
      if(w.profile){
        const p=response(r,h,t,w.profile);
        X+=p.x;Y+=p.y;Z+=p.z;rot+=p.rot;custom=true;continue;
      }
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
    if(custom)return {x:X+Math.tanh(x),y:Y+Math.tanh(y),z:Z+Math.tanh(z),rot};
    return {x:Math.tanh(x),y:Math.tanh(y),z:Math.tanh(z)};
  }
  return {emit,sample,advance};
}
`;

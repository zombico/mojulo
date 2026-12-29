function measure(snap) {
  "use strict";
  const tau = 2*Math.PI, budget = 16, speed = 0.15, capacity = 120;
  const round = n => Math.round(n*100000)/100000;
  const seen = [], phases = [], missing = [];

  // Fit the outer circular rail to the visible extremes on horizontal
  // and vertical scan lines. Fit again after dropping non-rim points.
  function rail(points) {
    let active = points;
    let x, y, r;
    for (let pass=0; pass<4; pass++) {
      const n=active.length;
      if (n < 100) return null;
      x=0; y=0;
      for (let p of active) { x+=p[0]; y+=p[1]; }
      x/=n; y/=n;
      let xx=0, yy=0, xy=0, xz=0, yz=0;
      for (let p of active) {
        let u=p[0]-x, v=p[1]-y, z=(u*u+v*v)/2;
        xx+=u*u; yy+=v*v; xy+=u*v; xz+=u*z; yz+=v*z;
      }
      let det=xx*yy-xy*xy;
      if (det<0.025*(xx+yy)**2 || det===0) return null;
      let dx=(xz*yy-yz*xy)/det, dy=(yz*xx-xz*xy)/det;
      x+=dx; y+=dy; r=Math.sqrt((xx+yy)/n+dx*dx+dy*dy);
      active=active.filter(p => Math.abs(Math.hypot(p[0]-x,p[1]-y)-r) < [6,2.5,1.25,1.05][pass]);
    }
    if (active.length < Math.max(100,0.55*points.length)) return null;
    return {x,y,r};
  }

  function observe(k) {
    const {width:w,height:h,data}=snap(k);
    seen.push(k);
    const amber=[], pink=[], edges=[];
    const tops=new Array(w).fill(-1), bottoms=new Array(w).fill(-1);
    for (let y=0; y<h; y++) {
      let left=-1, right=-1;
      for (let x=0; x<w; x++) {
        let i=4*(w*y+x), red=data[i], g=data[i+1], b=data[i+2];
        if (red>160 && g>95 && g-b>40 && red-b>90) amber.push([x,y]);
        if (red>160 && b>90 && b-g>35 && red-g>75) pink.push([x,y]);
        if (Math.abs(red-105)<14 && Math.abs(g-137)<14 && Math.abs(b-148)<14) {
          if (left===-1) left=x;
          right=x;
          if (tops[x]===-1) tops[x]=y;
          bottoms[x]=y;
        }
      }
      if (left>0) edges.push([left,y]);
      if (right>=0 && right<w-1) edges.push([right,y]);
    }
    for (let x=0; x<w; x++) {
      if (tops[x]>0) edges.push([x,tops[x]]);
      if (bottoms[x]>=0 && bottoms[x]<h-1) edges.push([x,bottoms[x]]);
    }
    const fail = problem => { missing.push([k,problem,amber.length,pink.length]); return false; };
    if (amber.length<5 || pink.length<5)
      return fail(amber.length<5 ? (pink.length<5 ? "both absent" : "ochre absent") : "pink absent");
    const c=rail(edges);
    if (!c) return fail("no reliable rim fit");

    // Grid centroids of the two compact coloured patches.
    function spot(list,lower,upper) {
      let x=0,y=0;
      for (let p of list) { x+=p[0]; y+=p[1]; }
      x/=list.length; y/=list.length;
      let radius=Math.hypot(y-c.y,x-c.x);
      if (radius<lower*c.r || radius>upper*c.r) return null;
      let size=Math.sqrt(list.length/Math.PI);
      if (size<0.02*c.r || size>0.08*c.r) return null;
      for (let [u,v] of list)
        if (!u || !v || u===w-1 || v===h-1 || Math.hypot(x-u,y-v)>size+1) return null;
      return {angle:Math.atan2(y-c.y,x-c.x)/tau, radius};
    }
    const a=spot(amber,.87,1.04), p=spot(pink,.59,.90);
    if (!a || !p) return fail(!a ? "unclear ochre" : "unclear pink");
    // Screen y increases down, hence positive angles are clockwise.
    const theta=(p.angle-a.angle+2)%1;
    // Allow a pixel of vector error per bearing for raster and fit.
    const eps=(Math.asin(1/a.radius)+Math.asin(1/p.radius))/tau;
    phases.push({k,theta,eps});
    phases.sort((a,b)=>a.k-b.k);
    return true;
  }

  function report(litres,reason,extra) {
    return {litres,reason,evidence:{
      calls:seen.length,
      relativeTurns:phases.map(p=>[p.k,round(p.theta),round(p.eps)]),
      unusable_k_issue_ochrePixels_pinkPixels:missing,
      ...extra
    }};
  }

  // A path records each integer lift and the feasible interval at its tip.
  // Expanding by the speed bound is exact even with arbitrary reversals.
  function lifts() {
    let first=phases[0];
    let paths=[{lo:first.theta-first.eps,hi:first.theta+first.eps,turns:[0]}];
    for(let i=1;i<phases.length;i++) {
      let p=phases[i], d=speed*(p.k-phases[i-1].k), next=[];
      for(let branch of paths) {
        let lo=branch.lo-d, hi=branch.hi+d;
        for(let j=Math.ceil(lo-p.theta-p.eps);j<=Math.floor(hi-p.theta+p.eps);j++) {
          next.push({lo:Math.max(lo,p.theta+j-p.eps),hi:Math.min(hi,p.theta+j+p.eps),
                     turns:branch.turns.concat(j)});
        }
      }
      paths=next;
    }
    return paths;
  }

  // Probe gaps for which the feasible paths differ in local winding.
  // Preserve a three-tick mesh when possible, splitting near the middle.
  function refine(paths) {
    let best=-1, score=-Infinity;
    for(let i=1;i<phases.length;i++) {
      let steps=new Set(paths.map(path=>path.turns[i]-path.turns[i-1]));
      if (steps.size===1) continue;
      let a=phases[i-1].k, b=phases[i].k;
      for(let k=a+1;k<b;k++) {
        if (seen.includes(k)) continue;
        let cost=Math.ceil((k-a)/3)+Math.ceil((b-k)/3);
        let value=100*(b-a)-30*cost-Math.abs(2*k-a-b);
        // Stagger a replacement mesh to avoid repeatedly probing the
        // same phase of a periodic interruption.
        if (missing.some(m=>(k-m[0])%3===0)) value-=36;
        if(value>score) {score=value; best=k;}
      }
    }
    return best;
  }

  let startOK=observe(0), endOK=observe(24);
  if (!startOK || !endOK)
    return report(null,"An endpoint lacks a usable tank-relative bearing. Even half a second of unconstrained motion allows ±18 L.",{});
  for (;;) {
    let paths=lifts(), ends=[...new Set(paths.map(p=>p.turns[p.turns.length-1]))];
    let first=phases[0], last=phases[phases.length-1];
    let error=capacity*(first.eps+last.eps);
    let candidates=ends.map(j=>round(capacity*(last.theta+j-first.theta)));
    if (!paths.length) return report(null,"No tracking path satisfies the speed limit within the estimated image errors.",{});
    if (ends.length===1) {
      if (error>1.99) return report(null,"Endpoint resolution too low for ±2 L.",{errorL:round(error)});
      return report(candidates[0],"Unique net winding of pink relative to ochre under the 0.15 turn per tick limit.",
                    {integerLift:ends[0],estimatedErrorL:round(error)});
    }
    let k=refine(paths);
    if (k<0 || seen.length>=budget) {
      let gaps=[];
      for (let i=1;i<phases.length;i++) {
        const jumps=[...new Set(paths.map(p=>p.turns[i]-p.turns[i-1]))];
        if (jumps.length>1) gaps.push([phases[i-1].k,phases[i].k]);
      }
      return report(null,k<0 ? "No usable interior bearing in the ambiguous gaps. Multiple speed-compatible windings remain."
                              : "The 16 photographs leave multiple speed-compatible windings.",
                    {ambiguousGaps:gaps,possibleLitresApprox:candidates});
    }
    observe(k);
  }
}

function measure(snap) {
  const tau = 2 * Math.PI, limit = 0.15, capacity = 120;
  const observed = [], missing = [], shots = [], tried = new Set();
  const round = x => Math.round(x * 1e6) / 1e6;

  // For a filled circular silhouette, every inside sample must be at
  // least as close to the centre as any outside sample. Each such pair
  // constrains the centre to one side of a perpendicular bisector.
  function fitDisk(mask, w, h, marker) {
    const inner = [], outer = [];
    let xmin = -Infinity, xmax = Infinity, ymin = -Infinity, ymax = Infinity;
    let left = w, right = -1, top = h, bottom = -1;
    for (let y = 0; y < h; ++y) {
      let a = 0, b = w - 1;
      while (a < w && !mask[y*w+a]) ++a;
      if (a === w) continue;
      while (!mask[y*w+b]) --b;
      left = Math.min(left,a); right = Math.max(right,b);
      top = Math.min(top,y); bottom = y;
      if (a > 0 && b < w-1) {
        xmin = Math.max(xmin,(a+b-1)/2);
        xmax = Math.min(xmax,(a+b+1)/2);
      }
      if (a > 0) { inner.push([a,y]); outer.push([a-1,y]); }
      if (b < w-1) { inner.push([b,y]); outer.push([b+1,y]); }
    }
    if (right < 0 || (marker && (!left || !top || right===w-1 || bottom===h-1))) return null;
    for (let x = left; x <= right; ++x) {
      let a = top, b = bottom;
      while (a <= b && !mask[a*w+x]) ++a;
      if (a > b) continue;
      while (!mask[b*w+x]) --b;
      if (a > 0 && b < h-1) {
        ymin = Math.max(ymin,(a+b-1)/2);
        ymax = Math.min(ymax,(a+b+1)/2);
      }
      if (a > 0) { inner.push([x,a]); outer.push([x,a-1]); }
      if (b < h-1) { inner.push([x,b]); outer.push([x,b+1]); }
    }
    if (!Number.isFinite(xmin+ymin) || xmin>=xmax || ymin>=ymax) return null;
    let poly = [[xmin,ymin],[xmin,ymax],[xmax,ymax],[xmax,ymin]];
    // The most restrictive pairs tend to have similar radii. Taking
    // only a subset can enlarge the uncertainty region, never shrink it.
    const dist2 = p => (p[0]-(xmin+xmax)/2)**2 + (p[1]-(ymin+ymax)/2)**2;
    inner.sort((a,b)=>dist2(b)-dist2(a));
    outer.sort((a,b)=>dist2(a)-dist2(b));
    for (const a of inner.slice(0,24)) for (const b of outer.slice(0,24)) {
      const dx = b[0]-a[0], dy = b[1]-a[1];
      const cut = (dx*(a[0]+b[0]) + dy*(a[1]+b[1])) / 2;
      const next = [];
      let p = poly[poly.length-1], u = dx*p[0]+dy*p[1]-cut;
      for (const q of poly) {
        const v = dx*q[0]+dy*q[1]-cut;
        if ((u>0 && v<0) || (u<0 && v>0)) {
          const t = u/(u-v);
          next.push([p[0]+t*(q[0]-p[0]), p[1]+t*(q[1]-p[1])]);
        }
        if (v<=0) next.push(q);
        p = q; u = v;
      }
      if (!next.length) return null;
      poly = next;
    }
    const xs = poly.map(p=>p[0]), ys = poly.map(p=>p[1]);
    const x = (Math.min(...xs)+Math.max(...xs))/2;
    const y = (Math.min(...ys)+Math.max(...ys))/2;
    const err = Math.max(...poly.map(p=>Math.hypot(x-p[0],y-p[1]))) + 0.02;
    const radius = inner.reduce((s,p)=>s+Math.hypot(x-p[0],y-p[1]),0)/inner.length + 0.4;
    return {x,y,err,radius};
  }

  function read(k) {
    tried.add(k); shots.push(k);
    const {width:w,height:h,data:d} = snap(k);
    const tank = new Uint8Array(w*h), ochre = new Uint8Array(w*h), pink = new Uint8Array(w*h);
    // Estimate the field colour from the most frequent border pixel.
    const counts = new Map();
    let back = -1, max = 0;
    const rgb = i => (d[i]<<16) | (d[i+1]<<8) | d[i+2];
    for (let y=0;y<h;++y) for (let x=0;x<w;x+=(y===0 || y===h-1 ? 1 : w-1)) {
      const col = rgb(4*(x+y*w)), n = 1+(counts.get(col)||0);
      counts.set(col,n);
      if (n>max) { back = col; max = n; }
    }
    let o = 0, p = 0;
    for (let j=0;j<w*h;++j) {
      const i=4*j, r=d[i], g=d[i+1], b=d[i+2];
      tank[j] = rgb(i)!==back;
      if (r>145 && r>g+30 && g>b+35) { ochre[j]=1; ++o; }
      if (r>145 && r>g+50 && b>g+35 && r>b+15) { pink[j]=1; ++p; }
    }
    if (p<4 || o<4) {
      missing.push([k,p<4 && o<4 ? 'both' : p<4 ? 'pink' : 'ochre']);
      return;
    }
    const c=fitDisk(tank,w,h,false), a=fitDisk(ochre,w,h,true), b=fitDisk(pink,w,h,true);
    if (!c || !a || !b) { missing.push([k,!c?'outline':!a?'ochre shape':'pink shape']); return; }
    const radius = t => Math.hypot(t.x-c.x,t.y-c.y);
    const ra=radius(a), rb=radius(b);
    if (ra < 0.84*c.radius || ra>1.05*c.radius || rb<0.52*c.radius || rb>0.94*c.radius ||
        a.radius>0.11*c.radius || b.radius>0.11*c.radius || ra<=a.err+c.err || rb<=b.err+c.err) {
      missing.push([k,'geometry']); return;
    }
    const angle = t => Math.atan2(t.y-c.y,t.x-c.x);
    // Positive atan2 follows the clockwise direction when y points down.
    const phase = (1+(angle(b)-angle(a))/tau)%1;
    const err = (Math.asin((a.err+c.err)/ra)+Math.asin((b.err+c.err)/rb))/tau;
    observed.push({k,phase,err});
    observed.sort((a,b)=>a.k-b.k);
  }

  function report(litres,reason,details) {
    return {litres,reason,evidence:{
      shots, missing,
      phaseAndErrorTurns:observed.map(t=>[t.k,round(t.phase),Math.ceil(1e6*t.err)/1e6]),
      ...details
    }};
  }

  read(0); read(24);
  if (missing.length) {
    return report(null,'An endpoint lacks a reliable tank-relative fleck angle. Even half a second permits 18 L either way.',{});
  }
  for (;;) {
    let gap = null, next = null, winding = 0;
    const offsets = [];
    for (let i=1;i<observed.length;++i) {
      const a=observed[i-1], b=observed[i], span=b.k-a.k;
      const d=b.phase-a.phase, bound=limit*span+a.err+b.err;
      const lo=Math.ceil(-bound-d), hi=Math.floor(bound-d);
      if (lo===hi) { winding+=lo; offsets.push(lo); continue; }
      const info = {from:a.k,to:b.k,integerOffsets:[lo,hi],maxTravelTurns:round(limit*span)};
      if (lo>hi) return report(null,'Measured angles conflict with the speed bound.',info);
      let pick=null;
      const mid=(a.k+b.k)/2;
      for (let j=a.k+1;j<b.k;++j) {
        if (!tried.has(j) && (pick===null || Math.abs(j-mid)<Math.abs(pick-mid))) pick=j;
      }
      if (pick===null) return report(null,'Hidden marks allow different lap counts across this gap.',info);
      if (!gap || span>gap.to-gap.from) { gap=info; next=pick; }
    }
    if (!gap) {
      const first=observed[0], last=observed[observed.length-1];
      const turns=last.phase-first.phase+winding;
      const litres=capacity*Math.max(-24*limit,Math.min(24*limit,turns));
      const errorL=capacity*(first.err+last.err);
      const details={offsets,errorLitres:Math.ceil(errorL*1000)/1000};
      if (errorL>1.999) return report(null,'Endpoint localisation is too imprecise.',details);
      return report(round(litres),'Each gap has one speed-compatible whole-turn correction. One net turn carries 120 L.',details);
    }
    if (shots.length>=16) return report(null,'Multiple lap counts remain possible at the exposure limit.',gap);
    read(next);
  }
}

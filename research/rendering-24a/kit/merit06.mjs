function init() {
  return [0,0,0,0,-1,-1,0,0];
}
function revise(b,o) {
  let [dir,speed,run,idle,lo,hi,support,noise] = b;
  const d = Math.sign(o.delta), v = Math.abs(o.delta);
  if (!d) {
    idle = Math.min(20,idle+1);
    speed *= idle===1 ? .78 : .52;
    noise *= .65;
    support *= .9;
    run *= .55;
    if (idle>=5) {dir=0; run=0; lo=hi=-1; support=0;}
  } else {
    if (dir && d!==dir) {
      const old = d>0 ? lo : hi;
      if (old>=0) {
        const error = Math.abs(o.previous-old);
        support = error<=Math.max(1,speed*.6) ? support+.48*(1-support) : support*.36;
      }
      if (d>0) lo=o.previous;
      else hi=o.previous;
      if (lo>=0 && hi>lo) support=Math.max(.32,support);
      run=0;
    }
    noise = dir ? .6*noise+.4*Math.abs(speed-v) : 0;
    speed = dir && !idle ? .42*speed+.58*v : v;
    run=Math.min(8,run+1);
    dir=d;
    idle=0;
    if (lo>=0 && o.x<lo) { lo=-1; support=0; }
    if (hi>=0 && o.x>hi) { hi=-1; support=0; }
  }
  return [dir,speed,run,idle,lo,hi,support,noise];
}
function anticipate(b,o) {
  const [dir,speed,run,idle,lo,hi,support,noise]=b;
  const d=dir||Math.sign(o.delta);
  const pace=dir?speed:Math.abs(o.delta);
  const room=d>0?32-o.x:o.x;
  const limit=Math.max(o.x,32-o.x);
  const span=pace*(3+2*Math.min(1,run/3))+noise;
  const straight=Math.min(room,span);
  const rebound=Math.min(limit,Math.max(0,span-room)*.55);
  let reach=Math.max(straight,rebound);
  if (support && lo>=0 && hi>lo) {
    const first=d>0?hi-o.x:o.x-lo;
    const reverse=Math.max(0,span-2*first);
    const bounded=Math.max(Math.min(first,span),Math.min(hi-lo-first,reverse));
    reach+=support*(bounded-reach);
  }
  const interpretation=!d?'still':idle?'paused':support>.55?'moving between limits':
    room<span?'approaching an edge':run>=3?'steady travel':'starting a run';
  return {reach:Math.min(limit,Math.max(0,reach)+.75*(1-support)),interpretation};
}

export {init,revise,anticipate}

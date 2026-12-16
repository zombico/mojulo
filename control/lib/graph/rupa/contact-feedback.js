// One visual contact, sampled on the world clock. The caller owns the camera,
// displayed rig, light budget and audio bus. No world state is written here.
export function contactFeedback(hit,now,reduced=false) {
  if (!hit) return null;
  const age=now-hit.born;
  if (!(age>=0 && age<.21)) return null;
  const {intensity:q,kind,color}=hit.response;
  const blade=hit.source==='blade', hard=kind==='spark'||kind==='glint';
  const impulse=q*(blade?1:hit.source==='kick' ? .56 : .24);
  const t=Math.min(1,(now-(hit.motionBorn ?? hit.born))/.21);
  const brace=impulse*Math.sin(Math.PI*Math.sqrt(t))*(1-t);
  const shake=reduced ? 0 : Math.max(0,impulse-.27)*.052*Math.cos(t*.21*51)*(1-t)**3;
  const light=hard ? q*(1-Math.min(1,age/.12))**2*(reduced ? .32 : 1) : 0;
  return {brace,blade,dy:shake*hit.ny,dz:shake*hit.nz,
    lamp:light>.008 ? {pos:[hit.x,hit.y+.09*hit.ny,hit.z+.09*hit.nz],
      color:[color>>16,(color>>8)&255,color&255].map(c=>c/255),reach:.68+1.46*q,power:1.5*light}:null};
}

// A short, seeded transient plus two decaying resonances. No free-running
// oscillators. The same mono samples can feed a browser bus or an offline mix.
export function contactSound(r,rate,seed=91) {
  const [hz,second,decay,noise]=({
    spark:[1340,2.37,.048,.55],glint:[2110,1.56,.064,.21],
    chip:[246,2.15,.026,.81],fiber:[418,1.46,.035,.43],
    drop:[666,1.53,.04,.28],grain:[164,1.92,.037,.96]
  })[r.kind] || [320,1.8,.03,.48];
  const out=new Float32Array(Math.ceil(rate*decay*5));
  const f=hz*(.85+.15*r.intensity), amp=.24*r.intensity;
  let state=seed|0,low=0;
  for(let i=0;i<out.length;i++) {
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    const t=i/rate, n=state/2147483648-1;
    low+=Math.min(1,7*f/rate)*(n-low);
    const a=2*Math.PI*f*t*(r.kind==='drop'?1+4*t:1);
    const tone=.6*Math.sin(a)+.4*Math.sin(a*second);
    const grit=r.kind==='spark' ? n-low : low;
    const env=Math.min(1,t*900,(out.length-i)/(rate*.005))*Math.exp(-t/decay);
    out[i]=amp*env*((1-noise)*tone+noise*grit*Math.exp(-t*22));
  }
  return out;
}

export function mountFeedback(world,sample,sound,bus,reduced) {
  let current, last=-Infinity, clock=-Infinity;
  function read(){
    if (world.time<clock || current?.owner!==world.pilotId) { current=null; last=-Infinity; }
    clock=world.time;
    return sample(current,clock,reduced?.matches);
  }
  function accept(hit){
    const active=read();
    if (active && active.brace>hit.response.intensity) return;
    // A sustained scrape can refresh the light without striking twice.
    const continuing=active && hit.source==='blade' && current.source==='blade' &&
      current.move===hit.move && hit.born-current.born<.14;
    current={...hit,owner:world.pilotId,motionBorn:continuing ? current.motionBorn : hit.born};
    if (continuing) return;
    if (world.time-last<.095 || hit.response.intensity<.09) return;
    const dst=bus?.(), ctx=dst?.context;
    if (!ctx || ctx.state!=='running') return;
    last=world.time;
    const pcm=sound(hit.response,ctx.sampleRate,Math.round(world.time*1000));
    const buffer=ctx.createBuffer(1,pcm.length,ctx.sampleRate);
    buffer.copyToChannel(pcm,0);
    const src=ctx.createBufferSource();
    src.buffer=buffer; src.connect(dst); src.start();
  }
  function lights(){const l=read()?.lamp; return l?[l]:[];}
  // Called once after the camera resets its position and orientation.
  function shift(camera){
    const p=read();
    if (p) {camera.position.y+=p.dy; camera.position.z+=p.dz;}
  }
  return {accept,read,lights,shift};
}

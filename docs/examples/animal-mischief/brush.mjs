// Angles in radians, relative to the current body heading. The base is
// driven by the pelvis. The heavier outer half lags, then settles.
export function brushMotion(){
 let base=0,end=0,velocity=0,lift=0,rate=0,gallop=0;
 function reset(){base=end=velocity=lift=rate=gallop=0}
 function step(dt,{turn,phase,pace,rail=false,run=false,time}){
  const sweep=(rail ? -.21 : .105)*pace*Math.sin(phase-.6);
  const rest=(1-pace)*.045*Math.sin(time*1.51);
  // Run small substeps so a slow frame doesn't fling the tip sideways.
  const count=Math.max(1,Math.ceil(dt*120)),h=dt/count;
  const decay=Math.exp(-15*h);
  for(let i=0;i<count;i++){
   const delta=turn/count;
   base=(base-.62*delta)*decay+(sweep+rest)*(1-decay);
   end-=delta;
   velocity+=(148*(base-end)-17*velocity)*h;
   end+=velocity*h;
   const goal=pace*(rail ? .11 : .055)+Math.min(.12,Math.abs(end-base)*.27);
   rate+=(120*(goal-lift)-14*rate)*h;
   lift+=rate*h;
  }
  const yaw=.44*Math.tanh(base/.44);
  const curl=.46*Math.tanh((end-base)/.46);
  // The authored gallop already extends the brush. Uncurl the high
  // walking pose and let the last few rings rise on a direction change.
  gallop=Math.max(0,Math.min(1,gallop+(run?dt:-dt)/.15));
  const pitch=rail ? -.16 : -.135+.07*pace;
  const bend=(rail ? .42 : .36)-lift+.025*pace*Math.sin(phase-1.3);
  return {yaw,curl,pitch:pitch*(1-gallop),bend:bend*(1-gallop)};
 }
 return {step,reset};
}

// Distance down the brush in multiples of the base-to-hinge length.
export function brushWeight(distance){
 const x=Math.max(0,Math.min(1,(distance-.48)/1.16));
 return x*x*(3-2*x);
}

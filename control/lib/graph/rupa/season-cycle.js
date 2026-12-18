// A preview clock, in seconds. Precipitation and melt use metres of
// powder equivalent, not meteorological rates. No global terrain grid.
export function seasonCycle(){
  const phases=['Autumn','Winter','Thaw'];
  let index=0,elapsed=0,snow=0,wet=0,temperature=8,auto=true,paused=false;
  const select=name=>{
    const i=phases.indexOf(name);
    if(i<0)throw RangeError('Unknown season');
    index=i;elapsed=0;auto=false;paused=false;
  };
  function tick(seconds){
    if(!Number.isFinite(seconds)||seconds<0)throw RangeError('Invalid season time');
    if(paused)return;
    // Integrate through phase boundaries even when the viewer skips frames.
    while(seconds>1e-8){
      const dt=Math.min(seconds,.1,20-elapsed);
      const target=[8,-7,11][index];
      temperature+=Math.sign(target-temperature)*Math.min(Math.abs(target-temperature),dt*4);
      const before=snow;
      if(index===1&&temperature<0)snow=Math.min(.15,snow+dt*.013);
      if(temperature>0)snow=Math.max(0,snow-dt*.00155*temperature);
      const melt=Math.max(0,before-snow);
      wet=Math.min(1,Math.max(0,wet+(index===0?.31:temperature<0?0:-.037)*dt+melt*6));
      elapsed+=dt;seconds-=dt;
      if(elapsed>=20-1e-8){elapsed=0;if(auto)index=(index+1)%3;}
    }
  }
  return {tick,select,cycle(){auto=true;paused=false;},pause(){paused=!paused;},
    get state(){return {phase:phases[index],elapsed,temperature,wet,snow,auto,paused,
      rain:index===0&&temperature>0,flakes:index===1&&temperature<0,
      pace:1-.27*snow/.15-.12*wet};}};
}

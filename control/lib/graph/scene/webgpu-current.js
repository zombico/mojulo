import {vayoEnvelope} from '../rupa/vayo.js';
import {mountWake} from '../rupa/wake.js';
import {powerWake,readPowerWake} from '../effects/power-wake.js';
import {riverCurrent,LIVE} from '../era/water-live.js';

// Radial responses on open ground. Pre-sample the actual Vayo wake rather
// than running one solver per blade. Two signed bytes per distance per frame.
export function wakeTable(burst){
  const strength=burst?1.4:.57;
  const reach=2+4*Math.cbrt(strength), bins=32, fps=30;
  const profile=burst?powerWake(readPowerWake({mode:'burst',hold:0,strength})):null;
  const frames=Math.ceil((profile?.life??2.5)*fps)+1;
  const probes=Array.from({length:bins},(_,i)=>['water','grass'].map(kind=>({
    kind,pos:[reach*i/(bins-1),0,.1]
  })));
  const wake=mountWake(vayoEnvelope,probes.flat());
  wake.emit([0,0,0],strength,0,profile);
  const data=Buffer.alloc(frames*bins*2);
  for(let f=0;f<frames;f++)for(let i=0;i<bins;i++){
    const [water,grass]=probes[i], k=2*(f*bins+i);
    data.writeInt8(Math.round(127*wake.sample(water,f/fps).z/.32),k);
    data.writeInt8(Math.round(127*wake.sample(grass,f/fps).x),k+1);
  }
  return {reach,bins,fps,frames,data:data.toString('base64')};
}

export function channelMotion(waters){
  const river=waters.find(w=>w.form==='river');
  const crossings=waters.filter(w=>w.form==='ford').map(({line,half})=>[line[0][0],line.at(-1)[0],line[0][1],half]);
  if(!river&&!crossings.length)return;
  return {line:river?.line, half:river?.half, speed:river?riverCurrent(river.fall,river.length):0,
    brook:LIVE.brook.flow,crossings,step:wakeTable(false),burst:wakeTable(true)};
}

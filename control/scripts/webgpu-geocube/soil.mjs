import {waterContact,spillReach} from '../../lib/graph/rupa/water-contact.js';
import {seasonCycle} from '../../lib/graph/rupa/season-cycle.js';
import {mountStride} from '../../lib/graph/rupa/material-memory.js';
import {DEGREES} from '../../lib/graph/era/wetness.js';
import {taijiRate} from '../../lib/graph/effects/taiji-field.js';

// Preview seconds. The exposure clock stops at saturation. Each impression
// keeps its own drying deadline so rewetting never resurrects an old track.
export function soilMemory(stride,degrees,cycle=null){
  const marks=[],advance=stride();
  let wet=0,raining=false,sole=0;
  function weather(mode){
    raining=mode==='rain';
    if(mode==='wet')wet=degrees.wet.amount;
    if(mode==='dry'){wet=sole=0;marks.length=0;}
  }
  function tick(dt){
    if(cycle){
      const prior=cycle.state;
      cycle.tick(dt);
      const state=cycle.state;
      if(state.paused)dt=0;
      wet=state.wet;raining=state.rain;
      for(const m of marks){
        m.buried=Math.max(0,m.buried+state.snow-prior.snow);
        if(m.powder&&state.snow<.004){m.powder=false;m.strength*=.56;m.life=12;}
      }
      if(state.temperature<0)dt=0;
    }else wet=raining?Math.min(degrees.raining.amount,wet+dt*.48):Math.max(0,wet-dt/24);
    sole=Math.max(0,sole-dt/5);
    for(let i=marks.length-1;i>=0;i--){
      const m=marks[i];
      m.left-=dt/(m.transfer?9:raining?16:m.life);
      if(m.left<=0)marks.splice(i,1);
    }
  }
  function plant(f,ground){
    const {water,soft,clay}=ground(f.x,f.y);
    if(water){sole=1;return;}
    const moisture=Math.max(0,wet-(1-clay)*.26);
    const powder=cycle&&cycle.state.snow>.004;
    const press=powder?.95:soft*moisture, transfer=sole*.7>press;
    const strength=Math.max(press,sole*.7);
    sole*=.8;
    if(strength<.09)return;
    if(marks.length===(cycle?192:32))marks.shift();
    marks.push({...f,strength,transfer,left:1,life:Math.max(.1,24*moisture),powder,buried:0});
  }
  function walk(p,dt,ground){advance(p,dt,.57,.105,f=>plant(f,ground));}
  function nearby(eye){
    if(!cycle)return marks;
    const active=[];
    for(let i=marks.length-1;i>=0&&active.length<32;i--){
      const m=marks[i];
      if(Math.hypot(m.x-eye[0],m.y-eye[1])<22&&m.buried<.095)active.push(m);
    }
    return active;
  }
  return {weather,tick,walk,marks,nearby,get wet(){return wet;},get raining(){return raining;}};
}
export const kitSource=()=>`({reach:${spillReach},contact:${waterContact},cycle:${seasonCycle},soil:(cycle)=>(${soilMemory})(${mountStride},${JSON.stringify(DEGREES)},cycle),rate:${taijiRate}})`;
export const makeSoil=cycle=>soilMemory(mountStride,DEGREES,cycle);

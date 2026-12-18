import {waterMap} from './water-map.mjs';
import {advance,stream,move,dt} from './stream.mjs';
const el=id=>document.getElementById(id);
async function start(){
  let state=stream(),rate=.58,paused=false;
  const {grid,paint}=await waterMap(state.field.h.length);
  function options(id,names,values,choose){
    const bar=el(id);
    names.forEach((name,i)=>{
      const b=document.createElement('button');
      b.textContent=name;
      b.setAttribute('aria-pressed',i===1);
      b.onclick=()=>{
        bar.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));
        choose(values[i]);draw();
      };
      bar.append(b);
    });
  }
  options('stone',['North','Centre','South','Remove'],[-.85,0,.85,null],x=>move(state,x));
  options('tap',['Off','Steady','Surge'],[0,.58,1.1],x=>rate=x);
  el('pause').onclick=()=>{paused=!paused;el('pause').textContent=paused?'Resume':'Pause';};
  el('reset').onclick=()=>{state=stream(state.rock);draw();};
  function draw(){
    const {field:f,time,rock,upper,lower,stored=0,out,input}=state;
    const {d,q}=f.fluid;
    for(let k=0;k<d.length;k++){
      const i=4*k,area=f.cell*Math.max(.015,d[k]);
      grid[i]=f.h[k];grid[i+1]=d[k];
      grid[i+2]=(q[i]-q[i+1])/area;
      grid[i+3]=(q[i+2]-q[i+3])/area;
    }
    paint(time,rock??100);
    el('mass').textContent=time.toFixed(1)+' s  ·  '+stored.toFixed(2)+' m³ in valley  ·  '+out.toFixed(2)+' m³ out';
    el('read').innerHTML='North &nbsp; '+Math.round(upper*1000)+' L/s<br>South &nbsp; '+Math.round(lower*1000)+' L/s';
    window.reading={time,upper,lower,input,stored,out};
  }
  for(let i=0;i<195;i++)advance(state,rate);
  draw();
  let last=performance.now(),acc=0;
  function frame(now){
    if(!paused)acc+=Math.min(.2,(now-last)/1000);
    last=now;
    if(acc>=dt){
      while(acc>=dt){advance(state,rate);acc-=dt;}
      draw();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
start().catch(e=>{el('read').textContent=e.message;console.error(e);});

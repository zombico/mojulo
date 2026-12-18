import {waterMap} from './water-map.mjs';
import {valley,step,edit,tick} from './runoff.mjs';
const el=id=>document.getElementById(id);
async function start(){
  const {canvas,grid,paint}=await waterMap(7200);
  const sources={spring:true,rain:false,thaw:false};
  let s=valley(),tool='rock',paused=false;
  function button(bar,name,fn){
    const b=document.createElement('button');
    b.textContent=name;b.onclick=fn;el(bar).append(b);
    return b;
  }
  for(const [key,name] of Object.entries({spring:'Falls',rain:'Rain',thaw:'Thaw'})){
    const b=button('water',name,()=>{
      sources[key]=!sources[key];
      b.setAttribute('aria-pressed',sources[key]);draw();
    });
    b.setAttribute('aria-pressed',sources[key]);
  }
  for(const key of ['rock','crater']){
    const b=button('edit',key==='rock'?'Rock':'Crater',()=>{
      tool=key;
      for(const t of el('edit').querySelectorAll('button'))t.setAttribute('aria-pressed',t===b);
    });
    b.setAttribute('aria-pressed',key===tool);
  }
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect();
    edit(s,tool,40*(e.clientX-r.left)/r.width,22.5*(e.clientY-r.top)/r.height);
    draw();
  };
  el('pause').onclick=()=>{paused=!paused;el('pause').textContent=paused?'Resume':'Pause';};
  el('reset').onclick=()=>{
    const {h,rock}=s.field;s=valley();s.field.h=h;s.field.rock=rock;draw();
  };
  el('clear').onclick=()=>{s=valley();draw();};
  function draw(){
    const {field:f,time,stored,input,out,rain,melt,supply,snowLeft}=s;
    for(let k=0;k<f.h.length;k++){
      grid[k*4]=f.h[k];grid[k*4+1]=f.fluid.d[k];
      grid[k*4+2]=f.h[k]-s.base[k];grid[k*4+3]=s.snow[k];
      const q=f.fluid.q,i=k*4,area=.5*Math.max(.015,f.fluid.d[k]);
      grid[14400+i]=(q[i]-q[i+1])/area;grid[14401+i]=(q[i+2]-q[i+3])/area;
      grid[14402+i]=Math.min(1,f.fluid.d[k]*110);
    }
    paint(time,Number(sources.thaw||melt>0));
    el('mass').textContent=time.toFixed(1)+' s  ·  '+input.toFixed(1)+' m³ in  ·  '+stored.toFixed(1)+' m³ held  ·  '+out.toFixed(1)+' m³ out';
    el('read').innerHTML='Falls &nbsp; '+supply.toFixed(1)+' m³<br>Rain &nbsp; '+rain.toFixed(1)+' m³<br>Melt &nbsp; '+melt.toFixed(1)+' m³';
    window.reading={time,input,stored,out,snowLeft,rain,melt,supply,centre:f.fluid.d[22*80+28]};
  }
  for(let i=0;i<660;i++)step(s,sources);
  draw();
  let last=performance.now(),acc=0;
  function frame(now){
    if(!paused)acc+=Math.min(.2,(now-last)/1000);
    last=now;
    if(acc>=tick){
      while(acc>=tick){step(s,sources);acc-=tick;}
      draw();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
start().catch(e=>{el('read').textContent=e.message;console.error(e);});

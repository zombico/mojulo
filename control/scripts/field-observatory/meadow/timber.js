import {renderer} from './render.js';
import {woodMaps,timbers} from '../../../lib/graph/vegetation/bark-material.js';
const $=s=>document.querySelector(s),canvas=$('canvas'),main=$('main');
const maps=woodMaps();
const panels=timbers.map((name,i)=>{
  const el=document.createElement('article');
  el.innerHTML='<small>0'+(i+1)+' &nbsp; / &nbsp; '+['Ridges','Plates','Spiral','Smooth'][i]+'</small><h2>'+['Oak','Pine','Sweet chestnut','Beech'][i]+'</h2><div></div>';
  main.insertBefore(el,canvas);
  const vertices=[];
  const side=(j,z)=>{
    const a=j*Math.PI/48,r=.32*(1+.018*Math.cos(7*a)+.009*Math.sin(14*a));
    return [r*Math.sin(a),-r*Math.cos(a),z];
  };
  for(let j=0;j<96;j++){
    for(const [k,z] of [[j,0],[j+1,0],[j+1,1],[j,0],[j+1,1],[j,1]]){
      vertices.push(...side(k,z),k/32,-z/.64,i,0,1.125);
    }
    for(const p of [[0,0,1],side(j,1),side(j+1,1)])vertices.push(...p,.5+p[0]/.64,.5+p[1]/.64,4+i,0,1.125);
  }
  return {el,v:new Float32Array(vertices),a:new Float32Array([0,0,0,1,0,1,0,0])};
});
async function init(){
  const api=await renderer(canvas,panels,maps);
  let mode=0;
  function paint(){
    const box=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio,2);
    const W=canvas.width=Math.round(box.width*d),H=canvas.height=Math.round(box.height*d);
    api.begin();
    panels.forEach(({el,v,a},i)=>{
      const b=el.lastElementChild.getBoundingClientRect();
      const [x,y,w,h]=[b.left-box.left,b.top-box.top,b.width,b.height].map(q=>Math.round(q*d));
      const [distance,z,tilt,fit]=[[3,1.98,-.45,5.35],[2.1,.5,0,5],[3,4,-Math.PI/2,8.25]][mode];
      const zoom=Math.min(fit,fit*w/h*(mode===2?1:1.46));
      api.draw(i,[Math.max(0,x),Math.max(0,y),Math.min(W-Math.max(0,x),w),Math.min(H-Math.max(0,y),h)],new Float32Array([0,zoom*h/w,zoom,0,0,mode===2?0:-distance,z,tilt,+$('#sun').value/50,$('#relief').checked?1.2:0,0,0]),v,a);
    });
    api.end();
    window.stats={backend:api.name,bytes:maps.pixels.byteLength,triangles:panels.reduce((n,p)=>n+p.v.length/24,0)};
    $('#info').textContent=api.name+' / 40 growth steps / '+window.stats.triangles+' triangles total';
  }
  const buttons=[...document.querySelectorAll('nav button')];
  buttons.forEach((b,i)=>b.onclick=()=>{mode=i;buttons.forEach((el,j)=>el.setAttribute('aria-pressed',i===j));paint();});
  $('#sun').oninput=$('#relief').onchange=window.onresize=paint;
  $('#turn').oninput=e=>{for(const {a} of panels){a[4]=e.target.value*Math.PI/180;api.refresh(a);}paint();};
  paint();
}
init().catch(e=>{console.error(e);$('#info').textContent=e.message;});

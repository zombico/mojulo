import {createRenderer} from './backend.js';
import {size,vectorBark} from './vector.js';
import {raster,hybridBark} from './materials.js';
import {trunk,body,blade} from './surface.js';
const $=id=>document.getElementById(id),stage=document.querySelector('main'),canvas=$('view');
let solo=-1,auto=false,busy=false,dirty=true;
const cards=['Current','SVG paths','Growth','Hybrid'].map((title,i)=>{
  const card=document.createElement('article');
  card.innerHTML='<section><div><small>'+('ABCD'[i])+'</small><h2>'+title+'</h2></div><button>Expand</button></section><figure></figure><footer>Preparing…</footer>';
  stage.append(card);
  card.querySelector('button').onclick=()=>{if(!busy)show(solo===i?-1:i);};
  return card;
});
function show(i){
  solo=i;stage.classList.toggle('solo',i!==-1);
  cards.forEach((card,j)=>{card.hidden=i!==-1&&i!==j;card.querySelector('button').textContent=j===i?'All four':'Expand';});
  dirty=true;
}
function spin(b){auto=b;$('sun').setAttribute('aria-pressed',b);}
$('sun').onclick=()=>spin(!auto);
for(const id of ['angle','turn','zoom','depth'])$(id).oninput=()=>{if(id==='angle')spin(false);dirty=true;};
$('reset').onclick=()=>{
  for(const i of document.querySelectorAll('input'))i.value=i.defaultValue;
  spin(false);show(-1);
};
new ResizeObserver(()=>dirty=true).observe(stage);
async function start(){
  const layer=size*size*4,pixels=new Uint8Array(3*layer);
  const data=window.recipeSizes.map(([bytes,gzip],i)=>({bytes,gzip,texture:i?layer:0,build:0,svg:0}));
  for(const [i,fn] of [vectorBark,raster,hybridBark].entries()){
    const start=performance.now(),map=await fn();
    data[i+1].build=performance.now()-start;data[i+1].svg=map.svgBytes||0;
    pixels.set(map.pixels,i*layer);
  }
  const api=await createRenderer(canvas,cards,{pixels,layers:3,size,linear:true},{body,blade});
  const v=trunk(),dummy=new Float32Array(8);
  const title=api.name+'   /   '+(v.length/24).toLocaleString('en-US')+' triangles per trunk   /   Seed 41';
  const fmt=x=>x.toLocaleString('en-US');
  function report(){
    $('status').textContent=title;
    cards.forEach((card,i)=>{
      const d=data[i];
      card.querySelector('footer').innerHTML='<div><strong>'+fmt(d.bytes)+' B</strong><span>Recipe</span></div><div><strong>'+(i?'1 MiB':'0 B')+'</strong><span>Texture</span></div><div style="width:100%">Build '+(i?d.build.toFixed(1)+' ms':'—')+' &nbsp; · &nbsp; Draw '+(d.ms==null?'—':d.ms.toFixed(2)+' ms')+'</div>';
    });
    $('extra').innerHTML=data.map((d,i)=>'<p>'+('ABCD'[i])+' &nbsp; '+fmt(d.gzip)+' B gzipped recipe &nbsp; · &nbsp; '+fmt(d.svg)+' B temporary SVG</p>').join('');
    window.barkStats={backend:api.name,data,triangles:v.length/24};
  }
  function draw(i,rect){
    const z=+$('zoom').value,scale=Math.max(2/1.35,2*rect[2]/rect[3]/1.02)*z;
    api.draw(i,rect,new Float32Array([0,scale*rect[3]/rect[2],scale,0,0,-1.3,0,0,+$('turn').value,+$('angle').value,+$('depth').value,i]),v,dummy);
  }
  $('bench').disabled=false;
  $('bench').onclick=async()=>{
    busy=true;spin(false);
    for(const el of document.querySelectorAll('button,input'))el.disabled=true;
    try{
      const times=data.map(()=>[]);
      canvas.width=256;canvas.height=320;
      await api.complete();
      for(let k=0;k<6;k++)for(let j=0;j<4;j++){
        const i=(k+j)%4;
        $('status').textContent='Timing draw '+(4*k+j+1)+' of 24…';
        await new Promise(r=>requestAnimationFrame(r));
        const start=performance.now();
        api.begin();draw(i,[0,0,256,320]);api.end();await api.complete();
        if(k)times[i].push(performance.now()-start);
      }
      data.forEach((d,i)=>{d.samples=times[i];d.ms=times[i].slice().sort((a,b)=>a-b)[2];});
      report();
    }finally{
      for(const el of document.querySelectorAll('button,input'))el.disabled=false;
      busy=false;dirty=true;
    }
  };
  let prev=0;
  function frame(now){
    if(auto){$('angle').value=((+$('angle').value+Math.min(100,now-prev)*.00091+Math.PI)%(2*Math.PI))-Math.PI;dirty=true;}
    prev=now;
    if(dirty&&!busy){
      const box=stage.getBoundingClientRect(),dpr=Math.min(2,Math.max(1.25,devicePixelRatio));
      const w=Math.round(box.width*dpr),h=Math.round(box.height*dpr);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      api.begin();
      cards.forEach((card,i)=>{
        if(card.hidden)return;
        const r=card.querySelector('figure').getBoundingClientRect();
        const x=Math.round((r.left-box.left)*dpr),y=Math.round((r.top-box.top)*dpr);
        draw(i,[x,y,Math.round((r.right-box.left)*dpr)-x,Math.round((r.bottom-box.top)*dpr)-y]);
      });
      api.end();dirty=false;
    }
    requestAnimationFrame(frame);
  }
  frame(0);report();
}
start().catch(e=>{$('status').textContent=e.message;console.error(e.stack);});

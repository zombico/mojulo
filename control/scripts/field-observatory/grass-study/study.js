import {createRenderer} from '../bark-study/backend.js';
import {ground,field,mesh,atlas,height} from './field.js';
import {walker,pose} from './walker.js';
import {body,blade} from './shader.js';
const $=id=>document.querySelector(id);
async function start(){
  const main=$('main'),canvas=$('canvas'),terrain=ground(),grass=field(),one=new Float32Array(8);
  const names=['Geometry','Single card','Crossed cards','Curved strips'];
  const models=names.map((_,i)=>mesh(i)),actor=walker(0);
  const counts=models.map(v=>v.length/24*grass.length/8);
  let t=3.5,solo=-1,playing=true,busy=false,last=0;
  const cards=names.map((name,i)=>{
    const el=document.createElement('article');
    el.innerHTML='<div><small>'+String.fromCharCode(65+i)+'　 /　 '+[32,2,6,12][i]+' TRI PER TUFT</small><h2>'+name+'</h2></div><section></section><div>'+counts[i].toLocaleString('en-US')+' triangles<b>Draw　—</b></div>';
    el.onclick=()=>{if(!busy)expand(solo===i?-1:i);};main.append(el);return el;
  });
  const api=await createRenderer(canvas,names,await atlas(),{body,blade});
  $('#info').textContent=api.name+'　 /　 4 shared SVG tiles　 /　 1 MiB';
  function expand(i){solo=i;main.classList.toggle('solo',i>=0);cards.forEach((c,j)=>c.hidden=i>=0&&j!==i);paint();}
  function draw(i,rect){
    const [x,y,z]=pose(t),mode=$('#view').selectedIndex;
    const dist=[4.35,2.45,3.8][mode],h=[1.67,.49,5.5][mode],pitch=[.288,-.05,.89][mode];
    const ex=x+.58*Math.sin(t*.82),ey=y-dist,ez=height(ex,ey)+h+.024*Math.sin(11*t);
    const f=mode===1?1.55:1.85;
    const u=new Float32Array([f*rect[3]/rect[2],f,pitch,t,ex,ey,ez,+$('#wind').value,x,y,1,+$('#contact').checked]);
    api.draw(i,rect,u,terrain,one);api.draw(i,rect,u,actor,one);api.draw(i,rect,u,models[i],grass);
  }
  function update(){actor.set(walker(t));api.refresh(actor);}
  function paint(){
    if(busy)return;
    const box=canvas.getBoundingClientRect(),scale=Math.min(devicePixelRatio,1700/box.width);
    const w=Math.ceil(box.width*scale),h=Math.ceil(box.height*scale);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    update();api.begin();
    cards.forEach((c,i)=>{
      if(c.hidden)return;
      const r=c.querySelector('section').getBoundingClientRect();
      draw(i,[Math.round((r.left-box.left)*scale),Math.round((r.top-box.top)*scale),Math.floor(r.width*scale),Math.floor(r.height*scale)]);
    });api.end();
  }
  function play(on){playing=on;$('#play').textContent=on?'Pause':'Play';last=0;}
  $('#play').onclick=()=>play(!playing);
  $('#time').oninput=e=>{play(false);t=+e.target.value;paint();};
  for(const id of ['#wind','#contact','#view'])$(id).oninput=paint;
  $('#reset').onclick=()=>{t=3.5;$('#time').value=t;$('#contact').checked=true;$('#wind').value=1;$('#view').selectedIndex=0;expand(-1);play(true);};
  window.onresize=paint;
  async function tick(now){
    if(playing&&!busy){
      if(last)t=(t+Math.min(.12,(now-last)/1000))%10;
      last=now;$('#time').value=t;paint();await api.complete();
    }
    requestAnimationFrame(tick);
  }
  $('#bench').onclick=async()=>{
    const saved=t;play(false);busy=true;
    const inputs=document.querySelectorAll('nav *');inputs.forEach(e=>e.disabled=true);
    $('#note').textContent='Measuring synchronized frames…';
    const samples=names.map(()=>[]);
    try{
      await api.complete();canvas.style.opacity=0;canvas.width=256;canvas.height=360;
      for(let j=0;j<6;j++){
        t=1+j*1.44;update();await api.complete();
        for(let k=0;k<4;k++){
          const i=(k+j)%4,start=performance.now();
          api.begin();draw(i,[0,0,256,360]);api.end();await api.complete();
          if(j)samples[i].push(performance.now()-start);
        }
      }
      samples.forEach((a,i)=>cards[i].querySelector('b').textContent='Draw　'+[...a].sort((a,b)=>a-b)[2].toFixed(2)+' ms');
      window.study.samples=samples;$('#note').textContent='Median of five synchronized frames at 256 × 360. Press Play to continue.';
    }finally{t=saved;canvas.style.opacity=1;busy=false;inputs.forEach(e=>e.disabled=false);paint();}
  };
  paint();window.study={backend:api.name,counts};requestAnimationFrame(tick);
}
start().catch(e=>{$('#info').textContent=e.message;console.error(e.message);});

import {createRenderer} from './backend.js';
import {ground,field,mesh,height} from '../grass-study/field.js';
import {walker,pose} from '../grass-study/walker.js';
import {grove,textures} from './grove.js';
import {body,blade} from './shader.js';
const $=id=>document.querySelector(id);
async function start(){
  const canvas=$('canvas'),main=$('main'),terrain=ground(),grass=field(),one=new Float32Array(8);
  const [oak,trees]=grove(),tuft=mesh(1),actor=walker(0);
  let t=3.5,solo=-1,playing=!location.search.includes('still'),last=0;
  const cards=['Original','Cast shadows','Translucency','Full light'].map((name,i)=>{
    const el=document.createElement('article');
    el.innerHTML='<div><small>'+String.fromCharCode(65+i)+'　/　17,000 GRASS TRI</small><h2>'+name+'</h2></div><section></section><div>'+['Base colour and contact','Tree shade and grass on soil','Backlit blades and leaves','Mutual shade, walker and sky fill'][i]+'</div>';
    el.onclick=()=>expand(solo===i?-1:i);main.append(el);return el;
  });
  const api=await createRenderer(canvas,Array(7).fill(0),await textures(),{body,blade});
  $('#info').textContent=api.name+' · '+api.resolution+'²　/　12 oaks　/　8,500 tufts';
  function expand(i){solo=i;main.classList.toggle('solo',i>=0);cards.forEach((c,j)=>c.hidden=i>=0&&j!==i);paint();}
  function uniforms(mode,w,h){
    const [x,y]=pose(t),v=$('#view').selectedIndex;
    const dist=[4.95,2.8,3.8][v],pitch=[.135,-.05,.93][v];
    const ex=x+.34*Math.sin(t*.82),ey=y-dist,ez=height(ex,ey)+[1.72,.54,6.5][v]+.024*Math.sin(11*t);
    const f=v===1?1.5:1.66;
    return new Float32Array([f*h/w,f,pitch,t,ex,ey,ez,+$('#wind').value,x,y,1,+$('#contact').checked,
      +$('#az').value*Math.PI/180,+$('#elev').value*Math.PI/180,mode,0,
      +$('#blades').checked,+$('#trees').checked,+$('#person').checked,0]);
  }
  function paint(){
    const box=canvas.getBoundingClientRect(),scale=Math.min(devicePixelRatio,1700/box.width);
    const w=Math.ceil(box.width*scale),h=Math.ceil(box.height*scale);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const objects=[[tuft,grass],[oak,trees],[actor,one]];
    actor.set(walker(t));api.refresh(actor);api.begin();
    const n=api.resolution;
    for(const [i,obj] of objects.entries()){
      api.shadow(i);
      if(solo!==0 && uniforms(-1,1,1)[16+i] && (i!==2||solo<0||solo===3))
        api.draw(i,[0,0,n,n],uniforms(-1,1,1),...obj);
    }
    api.shadow(-1);
    cards.forEach((c,i)=>{
      if(c.hidden)return;
      const r=c.querySelector('section').getBoundingClientRect();
      const rect=[Math.round((r.left-box.left)*scale),Math.round((r.top-box.top)*scale),Math.floor(r.width*scale),Math.floor(r.height*scale)];
      const u=uniforms(i,rect[2],rect[3]);
      for(const obj of [[terrain,one],objects[1],objects[2],objects[0]])api.draw(i+3,rect,u,...obj);
    });api.end();
  }
  function play(on){playing=on;$('#play').textContent=on?'Pause':'Play';last=0;}
  $('#play').onclick=()=>play(!playing);
  $('#time').oninput=e=>{play(false);t=+e.target.value;paint();};
  function sync(){
    for(const id of ['az','elev'])$('#'+id+'Value').textContent=$('#'+id).value+'°';
    paint();
  }
  for(const id of ['wind','view','az','elev','contact','blades','person','trees'])$('#'+id).oninput=sync;
  $('#reset').onclick=()=>{document.querySelectorAll('input').forEach(e=>{e.checked=e.defaultChecked;e.value=e.defaultValue;});t=3.5;$('#view').selectedIndex=0;expand(-1);sync();play(true);};
  window.onresize=paint;
  async function tick(now){
    if(playing){
      if(last)t=(t+Math.min(.12,(now-last)/1000))%10;
      last=now;$('#time').value=t;paint();await api.complete();
    }
    requestAnimationFrame(tick);
  }
  play(playing);sync();window.study={backend:api.name,grass:tuft.length*grass.length/192,trees:oak.length*trees.length/192};requestAnimationFrame(tick);
}
start().catch(e=>{$('#info').textContent=e.message;console.error(e.message);});

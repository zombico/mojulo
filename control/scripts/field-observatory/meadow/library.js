import {leafProfiles,leafKind} from '../../../lib/graph/vegetation/leaf-material.js';
import {renderer} from './render.js';
const $=s=>document.querySelector(s),main=$('main'),canvas=$('canvas');
let solo=-1,back=false;
const leaves=Object.entries(leafProfiles).map(([name,profile],i)=>{
  const card=document.createElement('article');
  card.tabIndex=0;card.setAttribute('role','button');
  card.innerHTML='<div><small>0'+(i+1)+'</small><h2>'+profile.name+'</h2></div><p>'+profile.mark+'</p>';
  main.insertBefore(card,canvas);
  const vertices=[];
  for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
    vertices.push(u*profile.width,0,v,u,v,1.075+.11*v+.04*u,0,leafKind(name));
  }
  return {card,v:new Float32Array(vertices),a:new Float32Array([0,0,0,1,0,1,1,0])};
});
async function init(){
  const api=await renderer(canvas,leaves);
  function paint(){
    const r=canvas.getBoundingClientRect(),d=Math.min(2,devicePixelRatio);
    const W=Math.round(r.width*d),H=Math.round(r.height*d);
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
    api.begin();let count=0;
    leaves.forEach(({card,v,a},i)=>{
      if(card.hidden)return;
      const rect=card.getBoundingClientRect();
      const [x,y,w,h]=[rect.x-r.x,rect.y-r.y,rect.width,rect.height].map(n=>Math.round(n*d));
      const fit=Math.min(.84,w/h*.91),zoom=fit*8;
      const u=new Float32Array([0,zoom*h/w,zoom,0,-.022,-4,.495,0,+$('#age').value/100,back?1.7:-.78,0,0]);
      api.draw(i,[x,y,Math.min(w,W-x),Math.min(h,H-y)],u,v,a);count+=v.length/24;
    });
    api.end();
    window.stats={backend:api.name,triangles:count,bytes:api.bytes()};
    $('#stats').textContent=api.name+'  /  '+count+' triangles  /  2 per leaf';
  }
  function select(i){
    solo=i;main.classList.toggle('solo',i>=0);
    leaves.forEach(({card},j)=>card.hidden=i>=0&&i!==j);paint();
  }
  leaves.forEach(({card},i)=>{
    card.onclick=()=>select(solo===i?-1:i);
    card.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();card.click();}};
  });
  function turn(){
    for(const {a} of leaves){a[4]=+$('#turn').value*Math.PI/180;api.refresh(a);}
    paint();
  }
  function light(value){
    back=value;$('#day').setAttribute('aria-pressed',!back);$('#lit').setAttribute('aria-pressed',back);paint();
  }
  $('#day').onclick=()=>light(false);$('#lit').onclick=()=>light(true);
  $('#turn').oninput=turn;$('#age').oninput=paint;
  $('#reset').onclick=()=>{$('#age').value=$('#turn').value=0;select(-1);turn();light(false);};
  window.onresize=paint;paint();
}
init().catch(e=>{$('#stats').textContent=e.message;console.error(e);});

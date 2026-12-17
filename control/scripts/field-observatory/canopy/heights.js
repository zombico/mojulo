import {profile} from './growth.js';
import {foliageVertex,leafShader} from './shader.js';
import {mesh,texture} from './spray.js';
import {renderer} from './render.js';
import {hiker} from './reference.js';

const $=id=>document.getElementById(id);
const canvas=$('view'),plate=$('plate');
const shaders={body:foliageVertex+`
float cs=cos(controls.x);
float sn=sin(controls.x);
float x=p.x*cs-p.y*sn;
float dep=p.y*cs+p.x*sn;
if(pos.w<-.5){x=p.x;dep=-18.0;}
if(pos.w>.5){
  float sun=.5+.5*cos(base.w+controls.x+2.3);
  float lit=clamp(.065+.44*p.z/eye.z+.26*sun+.22*pos.y+attr.z+.1*sin(base.x*2.1+base.z),.0,1.0);
  color=mix(vec3(.032,.137,.12),vec3(.69,.79,.24),lit*lit);
}
vec4 clip=vec4(x*cam.y+eye.x,p.z*cam.z+eye.y,.51+dep*.024,1.0);
`,blade:leafShader(false)+`else if(uv.w>-.5){
  float grain=sin(world.x*52.0+world.y*23.0+sin(world.z*4.0)*3.0);
  result=c*(.95+.065*grain);
}`};
let solo=-1,angle=2.094,moving=false,dirty=true;
$('angle').value=angle;
const trees=[0,1,2,3].map(i=>{
  const t=profile(i);
  const btn=document.createElement('button');
  btn.innerHTML='<em>'+t.height+' m</em><b>'+t.name+'</b><br>First fork · '+t.fork.toFixed(2)+' m';
  btn.onclick=()=>select(i);
  $('list').append(btn);
  const guide=hiker([1.04,1.32,2.1,3.6][i],0);
  return {...t,guide,btn,instances:new Float32Array(t.sprays.flatMap(p=>[...p.slice(0,7),0]))};
});
function select(i){
  solo=i;dirty=true;
  $('all').setAttribute('aria-pressed',i<0);
  trees.forEach((t,k)=>t.btn.setAttribute('aria-pressed',i===k));
}
$('all').onclick=()=>select(-1);
function orbit(b){moving=b;$('orbit').setAttribute('aria-pressed',b);}
$('orbit').onclick=()=>orbit(!moving);
$('angle').oninput=()=>{orbit(false);angle=+$('angle').value;dirty=true;};
$('guide').onchange=$('canopy').onchange=()=>dirty=true;
let drag;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX;orbit(false);};
canvas.onpointermove=e=>{
  if(drag===undefined)return;
  angle=(angle+(e.clientX-drag)*.009+6.284)%6.284;drag=e.clientX;$('angle').value=angle;dirty=true;
};
canvas.onlostpointercapture=()=>drag=undefined;
new ResizeObserver(()=>dirty=true).observe(plate);
async function start(){
  const api=await renderer(canvas,trees,await texture(),shaders);
  const dummy=new Float32Array(8),card=mesh(2);
  let prev=0;
  function frame(now){
    if(moving){angle=(angle+Math.min(100,now-prev)*.00031)%6.284;$('angle').value=angle;}
    prev=now;
    if(dirty||moving){
      const ratio=Math.min(2,Math.max(1.35,devicePixelRatio));
      const w=Math.round(plate.clientWidth*ratio),h=Math.round(plate.clientHeight*ratio);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      const H=solo<0?28:trees[solo].height;
      const px=Math.min(w/(solo<0?67:Math.max(3,trees[solo].radius*2.55)),h*.84/H);
      const base=(h+px*H)/2;
      const centre=i=>solo<0?w/2+([-29,-22,-8,16][i])*px:w/2;
      const subset=trees.map((_,i)=>i).filter(i=>solo<0||i===solo);
      if(dirty){
        let grid='';
        const step=H<4?.5:H<10?2:5;
        for(let m=0;m<H;m+=step)if(m===0||step*px/ratio>=15)
          grid+='<div class=line style="top:'+100*(base-m*px)/h+'%">'+m+' m</div>';
        grid+='<div class=line style="top:'+100*(base-H*px)/h+'%">'+H+' m</div>';
        for(const i of subset)grid+='<div class=shade style="top:'+100*base/h+'%;left:'+100*centre(i)/w+'%;width:'+100*px*(trees[i].radius+1)*1.7/w+'%"></div>';
        $('grid').innerHTML=grid;
      }
      dirty=false;api.begin();
      for(const i of subset){
        const t=trees[i],u=new Float32Array([0,2*px/w,2*px/h,0,2*centre(i)/w-1,1-2*base/h,t.height,0,angle,0,0,0]);
        const rect=[0,0,w,h];
        api.draw(i,rect,u,t.wood,dummy);
        if($('canopy').checked)api.draw(i,rect,u,card,t.instances);
        if($('guide').checked)api.draw(i,rect,u,t.guide,dummy);
      }
      api.end();
      $('status').textContent=api.name+'  /  '+(solo<0?'Shared scale':trees[solo].name+' · '+H+' m');
      window.heightStats={solo,angle,backend:api.name,px,base};
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
start().catch(e=>{$('status').textContent=e.message;console.error(e.stack);});

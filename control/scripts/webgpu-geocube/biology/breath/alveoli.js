import * as T from '../../../../public/vendor/three/three.module.min.js';
import {makeSacs} from './sacs.js';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas');
if(!canvas.getContext('webgl2'))$('hint').textContent='WebGL 2 is required for the 3D view. Next study opens the 2D diagram.';
else render();
function render(){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
 const {scene,cam,group,cluster,cut}=makeSacs(),pi=Math.PI;
 let open=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,angle=0,drag,clock=0,last=0,dirty=true;
 function change(value){
  open=value;angle=open?-.58:0;dirty=true;cluster.visible=!open;cut.visible=open;
  $('cluster').setAttribute('aria-pressed',!open);$('cut').setAttribute('aria-pressed',open);
  $('tissue').textContent=open?'Cut rim':'Airway';
  $('hint').textContent=open?'The dots mark air inside. Blood stays in vessels outside the wall.':'Drag to rotate. Open the central sac to see inside.';
 }
 $('cluster').onclick=()=>change(false);$('cut').onclick=()=>change(true);
 $('turn').onclick=()=>{angle+=pi/6;dirty=true};
 $('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Play':'Pause'};
 $('pause').textContent=paused?'Play':'Pause';
 canvas.onpointerdown=e=>{drag=[e.clientX,angle];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(drag){angle=drag[1]+(e.clientX-drag[0])*5/canvas.clientWidth;dirty=true}};
 canvas.onlostpointercapture=()=>drag=null;
 change(false);
 window.onresize=()=>dirty=true;
 renderer.setAnimationLoop(now=>{
  if(!paused&&!drag){clock+=Math.min(100,now-last)*.001;dirty=true}
  last=now;if(!dirty)return;dirty=false;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  const extent=Math.max(open?1.56:3.86,(open?1.22:3.05)*h/w);
  cam.left=-extent*w/h;cam.right=-cam.left;cam.top=extent;cam.bottom=-extent;cam.updateProjectionMatrix();
  group.rotation.y=angle+.19*Math.sin(clock*.48);
  group.scale.setScalar(1+.018*Math.sin(1.4*clock));
  renderer.render(scene,cam);
 });
}

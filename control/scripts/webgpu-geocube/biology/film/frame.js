import {macro} from './macro.js';
import * as T from '../../../../public/vendor/three/three.module.min.js';
import {makeSacs} from '../breath/sacs.js';
import cut from './cut.json';
const canvas=document.createElement('canvas'),w=canvas.width=1280,h=canvas.height=720,c=canvas.getContext('2d');
const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
renderer.setSize(w,h);
let sacs;
const mix=([a,b],u)=>a+(b-a)*u;
window.frame=t=>{
 const k=cut.shots.findLastIndex(a=>a.at<=t),shot=cut.shots[k],u=(t-shot.at)/((cut.shots[k+1]?.at??cut.seconds)-shot.at);
 c.clearRect(0,0,w,h);
 const g=c.createRadialGradient(850,310,15,820,340,890);g.addColorStop(0,'#813042');g.addColorStop(.56,'#27152a');g.addColorStop(1,'#080e20');c.fillStyle=g;c.fillRect(0,0,w,h);
 if(shot.scene==='lung'){
  const {scene,cam,group,cluster,cut:open}=sacs??=makeSacs();
  open.visible=shot.move==='cutaway';cluster.visible=!open.visible;
  const e=mix(shot.extent,u),x=e*(.61-.15*u);
  Object.assign(cam,{left:-e*w/h-x,right:e*w/h-x,top:e,bottom:-e});cam.updateProjectionMatrix();
  group.rotation.y=mix(shot.angle,u);
  group.scale.setScalar(1+.018*Math.sin(1.4*t));
  renderer.render(scene,cam);c.drawImage(renderer.domElement,0,0);
 }
 if(shot.scene!=="lung")macro(c,renderer,shot.scene,t,u);
 return canvas.toDataURL('image/jpeg',.96);
};

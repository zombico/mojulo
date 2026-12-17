import * as T from '../../../public/vendor/three/three.module.min.js';
import {expandRBrush} from '../../../lib/graph/polygonizer/rbrush-generator.js';
import {sweepToFaces} from '../../../lib/graph/polygonizer/sweep-faces.js';
import {readWorldTaiji,makeWorldTaiji} from '../../../lib/graph/effects/world-taiji.js';
const $=id=>document.getElementById(id);
const canvas=$('stage'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
const scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,4,-4,.01,100);
camera.up.set(0,0,1);
scene.add(new T.HemisphereLight(0xe5f0ff,0x725744,1.6));
for(const [x,y,z,col,n] of [[5,-6,10,0xffe0b9,2.3],[-7,-1,5,0xcbeaff,1.3],[1,5,6,0xffffff,3.1]]){
  const l=new T.DirectionalLight(col,n);l.position.set(x,y,z);scene.add(l);
}
const original=__RECIPE__;
let previousView,recipe,seed=17,yaw=.13,elevation=.23,zoom=1,drag=null,last=0;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
$('spin').checked=!reduced;
const stands=original.spec.taijiFields.map((f,i)=>{
  const group=new T.Group();group.position.x=f.at[0];scene.add(group);
  const tint=original.spec.rbrush[i].tint;
  for(const [r,h,z,color] of [[1.91,.21,-.25,0x172332],[1.895,.027,-.137,tint],[1.81,.13,-.067,0x243342]]){
    const base=new T.Mesh(new T.CylinderGeometry(r,r,h,96),new T.MeshStandardMaterial({color,metalness:.42,roughness:.34}));
    base.rotation.x=Math.PI/2;base.position.z=z;group.add(base);
  }
  const solid=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:tint,side:T.DoubleSide,metalness:.48,roughness:.34}));
  const flow=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:tint,size:.043,transparent:true,opacity:.76,depthWrite:false}));
  flow.frustumCulled=false;group.add(solid,flow);
  return {group,solid,flow};
});
function rebuild(){
  timer=null;previousView=null;
  recipe=structuredClone(original);
  const {rbrush,taijiFields}=recipe.spec;
  const hand=$('hand').value;
  for(const f of taijiFields){
    f.chirality=hand;f.seed=seed;f.shear=+$('shear').value/100;
    if(hand==='left')for(const b of f.branches||[])b.chirality=b.chirality==='right'?'left':'right';
  }
  if(!$('relief').checked)for(const g of rbrush)g.brush={pressure:0};
  const {sweeps}=expandRBrush(recipe.spec);
  let faces=0;
  readWorldTaiji(taijiFields).forEach((f,i)=>{
    const obj=stands[i],geo=new T.BufferGeometry(),xyz=[],normal=[];
    for(const part of sweeps.filter(s=>s.group===rbrush[i].id)){
      for(const {corners,outNormal} of sweepToFaces(part)){
        faces++;
        for(let j=2;j<corners.length;j++)for(const k of [0,j-1,j]){
          const [x,y,z]=corners[k];xyz.push(x-f.at[0],y,z);normal.push(...outNormal);
        }
      }
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
    obj.solid.geometry.dispose();obj.solid.geometry=geo;
    obj.current=makeWorldTaiji({...f,at:[0,0,0]});
    obj.flow.geometry.dispose();obj.flow.geometry=new T.BufferGeometry();
    obj.flow.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(3*f.dust),3));
  });
  $('stats').textContent='Seed '+seed+'   ·   '+sweeps.length+' sweeps   ·   '+faces.toLocaleString('en')+' faces';
}
let timer;
function schedule(){clearTimeout(timer);$('amount').value=$('shear').value+'%';timer=setTimeout(rebuild,85)}
for(const id of ['hand','shear','relief'])$(id).oninput=schedule;
$('seed').onclick=()=>{seed=(seed+101)>>>0;schedule()};
$('save').onclick=()=>{
  if(timer){clearTimeout(timer);timer=null;rebuild()}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(recipe,null,2)],{type:'application/json'}));
  a.download='RBrush-Generators.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('reset').onclick=()=>{
  seed=17;yaw=.13;elevation=.23;zoom=1;$('spin').checked=!reduced;$('relief').checked=true;$('flow').checked=false;
  $('hand').value='right';$('shear').value=48;schedule();
};
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);$('spin').checked=false};
canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.012;elevation=Math.max(-.15,Math.min(1.53,elevation+(e.clientY-drag[1])*.01));drag=[e.clientX,e.clientY]};
canvas.onlostpointercapture=()=>{drag=null};
canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.75,Math.min(2.6,zoom*Math.exp(-e.deltaY*.001)))};
function frame(ms){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(Math.abs(canvas.width-width*renderer.getPixelRatio())>=1||Math.abs(canvas.height-height*renderer.getPixelRatio())>=1)renderer.setSize(width,height,false);
  const key=[width,height,yaw,elevation,zoom,$('flow').checked].join(',');
  if (!$('spin').checked && !$('flow').checked && key===previousView){
    last=ms;requestAnimationFrame(frame);return;
  }
  previousView=key;
  const h=Math.max(3.82,8.1*height/width)/zoom;
  camera.left=-h*width/height;camera.right=-camera.left;camera.top=h;camera.bottom=-h;
  camera.position.set(0,-25*Math.cos(elevation),2.87+25*Math.sin(elevation));camera.lookAt(0,0,2.87);camera.updateProjectionMatrix();
  if($('spin').checked)yaw+=Math.min(80,ms-last)*.00028;
  last=ms;
  for(const {group,flow,current} of stands){
    group.rotation.z=yaw;
    flow.visible=$('flow').checked;
    if(flow.visible){const pos=flow.geometry.attributes.position;current.write(ms/1000,null,pos.array);pos.needsUpdate=true}
  }
  renderer.render(scene,camera);requestAnimationFrame(frame);
}
rebuild();requestAnimationFrame(frame);

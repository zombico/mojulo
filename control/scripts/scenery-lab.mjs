// Run from control with node scripts/scenery-lab.mjs > Tide-Station.html
import {readFileSync} from 'node:fs';
import {terrainWindScript} from '../lib/graph/scene/channels/terrain-wind.js';
import {stageSwayScript} from '../lib/graph/scene/channels/stage-sway.js';
import {sceneryWakeScript} from '../lib/graph/scene/channels/scenery-wake.js';
import {aquaPatchScript} from '../lib/graph/scene/channels/aqua-glsl.js';
import {resolveTerrainWind,windPageChannel} from '../lib/graph/vegetation/wind.js';
import {resolveAquaLook} from '../lib/graph/materials/aqua-look.js';
const vendor=name=>readFileSync(new URL('../public/vendor/three/'+name,import.meta.url),'utf8');
const W=windPageChannel(resolveTerrainWind({speed:0,debris:false}),{grassKinds:['meadow']});
const {speed,dir,gust,scale,evolve,veer,seed,z0}=W;
const cloth={wind:{speed,dir,gust,scale,evolve,veer,seed,z0},groups:{flags:{pin:'top',phi:1,reach:1.28,flutter:0}}};
const look=resolveAquaLook({kind:'lake',nAmp:.028,nSpeed:0},{sky:null});
console.log(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mojulo · Tide station</title>
<!--${vendor('LICENSE')}-->
<style>
*{box-sizing:border-box}body{margin:0;background:#061823;color:#eefaff;font:15px system-ui}
main{max-width:1220px;width:94%;margin:4vh auto}header,section,nav{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
small,output{color:#85ead3;font:13px monospace;letter-spacing:.09em}h1{font-size:clamp(28px,4vw,46px);margin:3px 0 12px;letter-spacing:-.05em}canvas{width:100%;display:block;border-radius:12px;cursor:crosshair;touch-action:pan-y}
button{background:#173544;color:white;border:1px solid #406776;padding:12px 17px;border-radius:7px;font-weight:600;cursor:pointer}#pulse{background:#8deed7;color:#071c29}button[aria-pressed=true]{color:#ffce91;border-color:#e6a35a}section{gap:36px;margin:22px 0}label{flex:1;min-width:170px}input{width:100%;accent-color:#80e9ce;margin:12px 0}output{float:right}p{color:#b5cad5;line-height:1.5;margin:4px 0 16px}@media(max-width:720px){section{gap:8px}nav{gap:6px}main{margin:16px auto}button{padding:11px}}
</style>
<main><header><div><small>MOJULO  /  RUPA 05</small><h1>Tide station</h1></div><nav><button id=run aria-pressed=true>Fly across</button><button id=shield aria-pressed=false>Raise barrier</button><button id=play>Pause</button><button id=pulse>Send pulse</button></nav></header>
<p>Follow the scout through grass, under the banners and out over water. Tap anywhere to switch to an impact.</p>
<canvas width=1200 height=570></canvas>
<section><label><span id=mode>Speed</span> <output></output><input type=range id=power min=5 max=20 value=13></label>
<label>Time <output></output><input type=range id=time min=0 max=2400 value=180></label></section>
<small>STILL AIR &nbsp; / &nbsp; <span id=rate>REAL TIME</span> &nbsp; / &nbsp; WEBGL 2</small></main>
<script type=module>
const url=s=>URL.createObjectURL(new Blob([s],{type:'text/javascript'}));
const core=url(atob('${Buffer.from(vendor('three.core.min.js')).toString('base64')}'));
const THREE=await import(url(atob('${Buffer.from(vendor('three.module.min.js')).toString('base64')}').replaceAll('./three.core.min.js',core)));
const $=s=>document.querySelector(s),canvas=$('canvas'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1200/570,.1,100);
camera.up.set(0,0,1);camera.position.set(4,-10,5.1);camera.lookAt(0,0,.55);
scene.background=new THREE.Color(0x91cada);scene.fog=new THREE.FogExp2(0x9bcbd8,.033);
window.__mojTerrain={kernel:{groundAt:()=>0}};window.__mojClock=0;
${sceneryWakeScript({plant:true,cloth:true,water:true,wind:[0,0]})}
${terrainWindScript(W)}
${aquaPatchScript()}
let rng=77;function rand(){rng=rng*16807%2147483647;return rng/2147483647}
scene.add(new THREE.HemisphereLight(0xe2f5ff,0x957769,1.8));
const sun=new THREE.DirectionalLight(0xffe4be,2.1);sun.position.set(-6,1,9);scene.add(sun);
function solid(geo,col,x,y,z){const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:col,flatShading:true}));mesh.position.set(x,y,z);scene.add(mesh);return mesh}
function box(x,y,z,w,d,h,col){return solid(new THREE.BoxGeometry(w,d,h),col,x,y,z)}
function rock(x,y,z,w,d,h,col){const m=solid(new THREE.DodecahedronGeometry(1),col,x,y,z);m.scale.set(w,d,h);m.rotation.z=rand();return m}
for(let i=0;i<40;i++){const x=rand()*65-40;rock(x,14+rand()*12,-1,4+rand()*4,6,2+rand()*9,0x315978)}
box(0,0,-1.05,80,80,.4,0x195969);
box(-6,0,-.41,12,25,.85,0x636350);
box(-6,0,.01,12,25,.12,0x4f805d);
for(let i=0;i<190;i++){let y=rand()*18-8;rock(-.4+rand()*.85,y,.02,.14+rand()*.34,.1+rand()*.3,.1+rand()*.23,[0x526373,0x879299,0x424e58][i%3])}
for(let i=0;i<42;i++){let x=rand()*18-8,y=4.5+rand()*4;rock(x,y,.03,.35+rand()*1.3,.7,.4+rand()*.65,0x466372)}
for(let i=0;i<11;i++){
 const x=-2.1+Math.sin(i*.7)*.42,y=1.1-i*.42;
 box(x,y,.11,1.05,.38,.11,0xb9a179).rotation.z=.08*Math.sin(i);
}
const aq=new THREE.MeshBasicMaterial({color:0x45a7b6,transparent:true,depthWrite:false,side:THREE.DoubleSide});
__aqPatch(aq,${JSON.stringify(look)},{sun:[-.45,.72,.55],up:true});
const lake=new THREE.Mesh(new THREE.PlaneGeometry(30,35),aq);
lake.position.set(14.9,0,-.035);lake.renderOrder=1;scene.add(lake);__aqShared.meshes.push(lake);
const blades=new THREE.BufferGeometry(),v=[];
for(let i=0;i<6;i++){const x=rand()*.23,y=rand()*.22,d=rand()*.38-.19;
 v.push(x,y,0,x+.064,y,0,x+d,y+.14,.68+rand()*.32)}
blades.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
const wind=window.__mojTerrain.wind;
const mat=wind.material(new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),wind.cfg.grass[0],1);
const grass=new THREE.InstancedMesh(blades,mat,2400);let count=0;
for(let i=0;i<2400;i++){
 const x=-rand()*7-.14,y=rand()*11-4.9;
 if(y<1.6 && Math.abs(x+2.1-Math.sin((1.1-y)/.42*.7)*.42)<.66)continue;
 const obj=new THREE.Object3D();obj.position.set(x,y,.07);obj.rotation.z=rand()*6.28;obj.scale.set(1,1,.35+rand()*.62);obj.updateMatrix();
 grass.setMatrixAt(count,obj.matrix);grass.setColorAt(count++,new THREE.Color([0x4a9960,0x88bc66,0xa3ce69,0x377962,0x439277][i%5]));
}
grass.count=count;scene.add(grass);
function banner(x,y,tint){
 box(x,y,1.42,.064,.064,2.84,0x263748);
 box(x+.45,y,2.62,1.14,.075,.065,0xd4c6a4);
 box(x,y,2.84,.14,.14,.11,0xffbf54);
 const geo=new THREE.PlaneGeometry(.79,1.47,12,24);geo.rotateX(Math.PI/2);geo.translate(x+.48,y,1.87);
 const cols=[];
 for(let i=0;i<geo.attributes.uv.count;i++){
  const u=geo.attributes.uv.getX(i),v=geo.attributes.uv.getY(i);
  const mark=Math.abs(u-.5)*.6+Math.abs(v-.55);
  const color=(v>.12&&v<.18||v>.21&&v<.24||mark<.19&&mark>.10)?0xffebbd:tint;
  cols.push(...new THREE.Color(color).multiplyScalar(.81+.16*Math.sin(u*15)).toArray());
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
 const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true}));m.userData.g='banner';scene.add(m);
}
banner(-3.45,.48,0xea563d);banner(-1.27,1.42,0xff8f36);
${stageSwayScript({...cloth,groups:{banner:cloth.groups.flags}})}
const wall=box(-1.85,.29,1.22,3.8,.18,2.6,0x3d5868),trim=box(-1.85,.29,2.52,3.85,.2,.085,0xffb858);
const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.125),new THREE.MeshBasicMaterial({color:0xffec80}));scene.add(marker);
const wake=window.__mojWake,gate=$('#shield'),time=$('#time'),power=$('#power'),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
// A small survey drone follows the same position contract as the game pilot.
const drone=new THREE.Group();scene.add(drone);
function shell(x,y,z,w,d,h,color){
 const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshStandardMaterial({color,roughness:.35}));
 m.position.set(x,y,z);m.scale.set(w,d,h);drone.add(m);return m;
}
shell(0,0,0,.38,.34,.31,0xff922b);
shell(.1,-.06,.04,.32,.33,.21,0x092233);
for(const side of [-1,1]){
 shell(.2+side*.093,-.361+side*.04,.06,.031,.034,.068,0x87ffff);
 shell(-.07,.36*side,-.08,.25,.13,.14,0xffedcb);
 shell(-.27,.36*side,-.08,.08,.105,.091,0x00ccd9);
}
shell(0,0,-.27,.26,.25,.085,0x124060);
shell(0,0,-.33,.18,.19,.047,0x67ffff);
const pilot={transform:{pos:[0,0,0]},grounded:true};
const world={pilotId:'scout',byId:{scout:pilot}};
function visit(t){
 const speed=+power.value/10;
 const x=-5.7+Math.min(10.2,Math.max(0,t-.1)*4*speed);
 const y=.76+.32*Math.sin(x*1.8)-.95*Math.tanh(x+.1);
 const z=.12-.14*Math.tanh(4*x);
 pilot.transform.pos=[x,y,z];
 drone.position.set(x,y,z+.78+.06*Math.sin(t*10));
 drone.rotation.z=.23*Math.cos(x*1.8)-.2;
 drone.rotation.y=.12*Math.sin(t*7);
 wake.tick(t,world);
}
let flying=true;
let at=[-.52,-.64,.32],closed=false,playing=!still,ms=still?690:0;
function solve(){
 limits();drone.visible=flying;marker.visible=!flying;
 gate.hidden=flying;
 wall.visible=trim.visible=closed&&!flying;
 $('#mode').textContent=flying?'Speed':'Strength';
 $('#run').setAttribute('aria-pressed',String(flying));
 $('#rate').textContent=flying?'REAL TIME':'⅓ SPEED';
 time.max=flying?Math.ceil(25500/+power.value+900):2500;
 ms=Math.min(ms,+time.max);
 if(flying){
   wake.tick(-1);
   for(let i=Math.max(0,Math.floor(ms/50)-19);i*50<ms;i++)visit(i*.05);
   return;
 }
 marker.position.set(at[0],at[1],at[0]<0?1.16:.42);
 const W={colliders:closed?[{min:[-3.75,.2,-.1],max:[.05,.38,2.52]}]:[]};
 wake.tick(-1,W);wake.emit(at,+power.value/10);wake.tick(0,W);
}
function draw(){
 time.value=Math.min(+time.max,ms);
 time.previousElementSibling.value=time.value+' ms';
 power.previousElementSibling.value=(power.value/10).toFixed(1)+'×';
 $('#play').textContent=playing?'Pause':'Play';
 marker.scale.setScalar(1+1.2*Math.max(0,1-ms/180));
 if(flying)visit(ms/1000);else wake.tick(ms/1000);renderer.render(scene,camera);
}
$('#run').onclick=()=>{flying=true;ms=still?690:0;playing=!still;solve();draw()};
function go(){flying=false;ms=still?180:0;playing=!still;solve();draw()}
$('#pulse').onclick=go;
function limits(){
 power.min=flying?5:1;power.max=flying?20:15;
}
gate.onclick=()=>{closed=!closed;gate.setAttribute('aria-pressed',String(closed));gate.textContent=closed?'Lower barrier':'Raise barrier';solve();draw()};
time.oninput=()=>{playing=false;ms=+time.value;solve();draw()};
power.oninput=()=>{solve();draw()};
$('#play').onclick=()=>{playing=!playing;draw()};
canvas.onclick=e=>{
 const b=canvas.getBoundingClientRect(),ray=new THREE.Raycaster(),p=new THREE.Vector3();
 ray.setFromCamera(new THREE.Vector2((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height),camera);
 if(ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),0),p)){
   at=[p.x,p.y,p.x<0 ? .36 : .04];go();
 }
};
solve();draw();let last=performance.now();
function frame(t){if(playing){ms+=Math.min(t-last,120)/(flying?1:3);if(ms>=+time.max){ms=0;solve()}draw()}last=t;requestAnimationFrame(frame)}
requestAnimationFrame(frame);
</script></html>`);

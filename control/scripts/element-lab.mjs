// node scripts/element-lab.mjs > Elemental.html
import {readFileSync} from 'node:fs';
import {momentScript} from '../lib/graph/scene/channels/moment-channel.js';
import {readJuice} from '../lib/graph/playscape/rpg/juice.js';
const vendor=name=>readFileSync(new URL('../public/vendor/three/'+name,import.meta.url),'utf8');
const names=['fire','ice','thunder','light','dark'],juice=readJuice();
const current=names.map(k=>juice.on['element:'+k].filter(s=>s.puff).at(-1).puff);
const old=['flash','splash','strike','flash','smoke'];
console.log(`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Elemental · Mojulo</title>
<!--${vendor('LICENSE')}-->
<style>
*{box-sizing:border-box}body{margin:0;background:#090d19;color:#eef3ff;font:15px system-ui}main{max-width:1350px;padding:3vw;margin:auto}h1{font-size:clamp(27px,4vw,46px);letter-spacing:-.05em;margin:5px 0 18px}
header,section,nav{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
small,output,b{font:13px monospace;letter-spacing:.09em;color:#94bdf6}
button{color:#f1f5ff;background:#1e293f;border:1px solid #344764;border-radius:6px;padding:10px 16px;font-weight:600;cursor:pointer}
#play{background:#b3d7ff;color:#081327}article{margin:12px 0;border:1px solid #263550;border-radius:9px;overflow:hidden;position:relative}
canvas{display:block;width:100%}section{margin:18px 0}input{flex:1;accent-color:#93c6ff}
aside{display:grid;grid-template-columns:repeat(5,1fr);text-align:center;letter-spacing:.09em;font-weight:700;font-size:clamp(10px,1.4vw,16px);margin-top:12px}
b{position:absolute;left:1.4%;font-size:clamp(9px,1.1vw,13px)}b:first-child{top:2.6%}b:last-child{top:52.6%}
</style>
<main><header><div><small>MOJULO &nbsp; / &nbsp; JUICE</small><h1>Elemental impacts</h1></div><nav><button id=slow>Half speed</button><button id=replay>Replay</button><button id=play>Play</button></nav></header>
<aside><span style="color:#ff9653">FIRE</span><span style="color:#64deff">ICE</span><span style="color:#9aafff">THUNDER</span><span style="color:#ffdb74">LIGHT</span><span style="color:#cc9bff">DARK</span></aside>
<article><b>BEFORE</b><canvas width=1400 height=560></canvas><b>AFTER</b></article>
<section><small>IMPACT</small><input aria-label="Impact time" type=range min=0 max=1400 value=225><output></output></section><section><label for=wind><small>FIRE CROSSWIND</small></label><input id=wind type=range min=-5 max=5 step=.5 value=0><output id=windVal>0 m/s</output></section></main>
<script type=module>
const url=s=>URL.createObjectURL(new Blob([s],{type:'text/javascript'}));
const core=url(atob('${Buffer.from(vendor('three.core.min.js')).toString('base64')}'));
const THREE=await import(url(atob('${Buffer.from(vendor('three.module.min.js')).toString('base64')}').replaceAll('./three.core.min.js',core)));
const $=s=>document.querySelector(s),canvas=$('canvas'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
const wind=$("#wind");window.__mojTerrain={wind:{field:{at:()=>[Number(wind.value),0,0]}}};
function stage(kinds,colors){
const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-11,11,2.2,-2.2,.1,60);
camera.up.set(0,0,1);camera.position.set(0,-15,4.6);camera.lookAt(0,0,1.3);
scene.background=new THREE.Color(0x0d1527);
scene.add(new THREE.HemisphereLight(0xc2d7ff,0x334161,1.65));
const floor=new THREE.GridHelper(36,36,0x344562,0x202d46);floor.rotation.x=Math.PI/2;floor.position.z=-.15;scene.add(floor);

for(let i=0;i<5;i++){
 const plinth=new THREE.Mesh(new THREE.CylinderGeometry(1.36,1.44,.18,8),new THREE.MeshStandardMaterial({color:0x334564,flatShading:true}));
 plinth.rotation.x=Math.PI/2;plinth.position.set(4.4*(i-2),0,-.095);scene.add(plinth);
}
const world={time:0,moments:[]};window.__mojCtrl={world};
${momentScript([...new Set([...old,...current])])}
renderer.setScissorTest(true);
world.moments=kinds.map((is,j)=>({is,t0:0,at:[(j-2)*4.4,0,0],color:colors?.[j]}));
return (t,y)=>{
  renderer.setViewport(0,y,1400,280);renderer.setScissor(0,y,1400,280);
  window.__mojCtrl.world=world;world.time=t/1000;
  __stepMoments();renderer.render(scene,camera);
};
}
const oldRow=stage(${JSON.stringify(old)},['#ff7a2a','#bfe8ff',null,'#fff3b0','#4a3a6a']);
const newRow=stage(${JSON.stringify(current)});
renderer.setScissorTest(true);
const slider=$('input'),play=$('#play');
let ms=225,playing=false,rate=1;
function draw(t){
 ms=t;slider.value=ms;$('output').value=Math.round(ms)+' ms';
 oldRow(t,280);newRow(t,0);
}
function run(on){playing=on;play.textContent=on?'Pause':'Play'}
play.onclick=()=>run(!playing);$('#replay').onclick=()=>{draw(0);run(true)};
$('#slow').onclick=e=>{rate=rate===1 ? .5:1;e.target.textContent=rate===1?'Half speed':'Full speed'};
slider.oninput=()=>{run(false);draw(+slider.value)};
wind.oninput=()=>{$("#windVal").value=wind.value+" m/s";draw(ms)};
let last=performance.now();
function frame(t){if(playing)draw((ms+Math.min(110,t-last)*rate)%1400);last=t;requestAnimationFrame(frame)}
draw(ms);requestAnimationFrame(frame);
</script></html>`);

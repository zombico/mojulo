// node scripts/memory-lab.mjs > Meltwater.html
// Add --crossing to compare four simultaneous contacts.
import {sceneryWakeScript} from '../lib/graph/scene/channels/scenery-wake.js';
const crossing=process.argv.includes('--crossing');
import {readFileSync} from 'node:fs';
import {SOFT_GROUNDS} from '../lib/graph/materials/soft-ground.js';
import {b64 as encode} from '../lib/graph/scene/emit-util.js';
import {memoryScript} from '../lib/graph/scene/channels/material-memory.js';
import {snowPrintsScript} from '../lib/graph/scene/channels/snow-prints.js';
import {aquaPatchScript} from '../lib/graph/scene/channels/aqua-glsl.js';
import {resolveAquaLook} from '../lib/graph/materials/aqua-look.js';
const vendor=name=>readFileSync(new URL('../public/vendor/three/'+name,import.meta.url),'utf8');
const b64=a=>({__b64:encode(a),t:a.constructor.name});
const snow={cols:236,rows:crossing?220:128,cell:.035,quantum:.002,depth:.14,ground:SOFT_GROUNDS['fresh-snow'],sink:.063,
 stride:.46,foot:{offset:.115,length:.32,width:.14,rim:.034},pull:.22,sun:[-.6,.45,.68],lit:[.86,.92,.98],shade:[.33,.48,.66],
 grid:{x0:-6,y0:-3,nx:9,ny:13,cell:.5,z:b64(new Float32Array(117)),m:b64(new Uint8Array(96).fill(3))}};
const html=`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Meltwater • Mojulo</title>
<!--${vendor('LICENSE')}-->
<style>
*{box-sizing:border-box}body{margin:0;background:#081722;color:#eaf6fa;font:16px system-ui}main{max-width:1190px;margin:5vh auto;padding:0 4vw}header,section,footer{display:flex;gap:15px;align-items:center;justify-content:space-between}small,output{color:#78ebd5;font:13px monospace;letter-spacing:.07em}h1{letter-spacing:-.04em;font-size:clamp(28px,4vw,48px);margin:3px 0 18px}canvas{display:block;width:100%;border-radius:12px}button{border:1px solid #3b5969;background:#163043;color:white;border-radius:8px;padding:11px 18px;font-weight:bold;cursor:pointer}#play{background:#87f1d8;color:#081722}input{flex:1;min-width:40px;accent-color:#83f5d7}section{margin:18px 0}footer{align-items:start;color:#a8c1ce;font-size:14px}footer div{width:33%}strong{display:block;color:#f4fbff;margin-bottom:5px}@media(max-width:600px){header{flex-wrap:wrap;margin-bottom:12px}footer{font-size:12px}}
</style>
<main><header><div><small>MOJULO &nbsp; / &nbsp; RUPA 06</small><h1>Meltwater</h1></div><div><button id=reset>Start over</button> <button id=play>Play</button></div></header>
<canvas width=1280 height=480></canvas>
<section><small>TIME</small><input type=range min=0 max=18 step=.025 value=4.6><output></output></section>
<footer><div><strong>01 &nbsp; Powder</strong>Packed snow holds each step.</div><div><strong>02 &nbsp; Shallows</strong>Silt settles as the water clears.</div><div><strong>03 &nbsp; Stone</strong>Wet soles dry out. Scorch marks linger.</div></footer></main>
<script type=module>
const url=s=>URL.createObjectURL(new Blob([s],{type:'text/javascript'}));
const core=url(atob('${Buffer.from(vendor('three.core.min.js')).toString('base64')}'));
const THREE=await import(url(atob('${Buffer.from(vendor('three.module.min.js')).toString('base64')}').replaceAll('./three.core.min.js',core)));
const $=s=>document.querySelector(s),canvas=$('canvas'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-6,6,2.25,-2.25,.1,80);
camera.up.set(0,0,1);camera.position.set(0,-8,12);camera.lookAt(0,0,0);
scene.background=new THREE.Color(0x23445d);
scene.add(new THREE.HemisphereLight(0xebfaff,0x526876,1.62));
const sun=new THREE.DirectionalLight(0xfff4d7,2);sun.position.set(-6,4,7);scene.add(sun);
function solid(geo,color,x,y,z){const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,flatShading:true}));m.position.set(x,y,z);scene.add(m);return m}
function box(x,y,z,w,h,d,c){return solid(new THREE.BoxGeometry(w,h,d),c,x,y,z)}
box(-4,0,-.15,4,8,.3,0xaac1d7).material=new THREE.MeshBasicMaterial({color:0xdbebfa});
box(0,0,-.4,14,8,.35,0x235760);
for(let i=0;i<6;i++)for(let j=-4;j<=4;j++) box(1.25+i,j,-.13,.986,.986,.26,[0x788a96,0x82939b,0x778998][(i+j+6)%3]);
let seed=77;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
for(let i=0;i<135;i++){
 const x=-6+rnd()*12,y=(rnd()>.5?1:-1)*(1.88+rnd()*1.25),r=.09+rnd()*.48;
 const stone=solid(new THREE.DodecahedronGeometry(r),x< -2?0xc6dbed:0x41586a,x,y,-.08);stone.scale.set(1.34,.91,.79);stone.rotation.z=6*rnd();
}
for(let i=0;i<72;i++)solid(new THREE.DodecahedronGeometry(.04+rnd()*.11),0x467575,-2+rnd()*2.75,rnd()*5-2.5,-.16);
window.__mojClock=0;
${aquaPatchScript()}
const mat=new THREE.MeshBasicMaterial({color:0x299aa7,transparent:true,opacity:.73,depthWrite:false});
__aqPatch(mat,${JSON.stringify(resolveAquaLook({kind:'lake',nAmp:.08,nSpeed:0},{sky:null}))},{sun:[-.5,.6,.62],up:true});
const lake=new THREE.Mesh(new THREE.PlaneGeometry(2.75,7),mat);lake.position.set(-.625,0,.04);lake.renderOrder=1;scene.add(lake);
${crossing?sceneryWakeScript({water:true}):''}
${snowPrintsScript(snow)}
${memoryScript()}
const m=window.__mojMemory,body={grounded:true,transform:{pos:[0,0,0]}};
const world={pilotId:1,byId:{1:body},rupa:{pools:[{min:[-2,-4,-.3],max:[.75,4,.04]}]}};
${crossing?`
const pet={body:{type:'animal'},grounded:true,transform:{pos:[0,0,0]}};
const cab={carHull:[.31,.66],transform:{pos:[0,0,0]}};
const crate={half:[.24,.18,.18],pos:[0,0,.18]};
world.entities=[body,pet,cab];world.rupa.bodies=[crate];world.breakFloor=0;
const wake=window.__mojWake;
let intersect=false;
$('#route').onclick=()=>{
 intersect=!intersect;
 $('#route').textContent=intersect?'Parallel':'Intersect';
 m.tick(-1);wake.tick(-1);prev=-1;draw(+slider.value);
};
function cross(t){
 const x=Math.min(5.52,-5.84+t*2.54);
 body.transform.pos=[x,1.54+.11*Math.sin(1.7*x),0];
 const q=Math.min(5.5,-5.66+t*2.48);
 pet.transform.pos=[q,.55+.17*Math.sin(1.35*q),0];
 const u=Math.min(5.6,-5.8+t*2.66);
 cab.transform.pos=[u,-.53+.11*Math.cos(u*.99),0];
 const v=Math.min(5.46,-5.78+t*2.46);
 crate.pos=[v,-1.57+.11*Math.sin(v*.8),.18];
 if(intersect){
   const factor=x=>Math.cos(Math.PI*Math.min(1,Math.max(0,(x-.8)/4.6)));
   body.transform.pos[1]*=factor(x);
   pet.transform.pos[1]*=factor(q);
   cab.transform.pos[1]*=factor(u);
   crate.pos[1]*=factor(v);
 }
 wake.tick(t,world);
}
`:''}
const slider=$('input'),play=$('#play');
let prev=-1,playing=false;
function step(i){
 const t=i/40,x=Math.min(5.45,-5.9+t*2.5);
 ${crossing?'cross(t);':`body.transform.pos=[x,.62*Math.sin(x*.89),x>=-2&&x<.75?-.14:0];
 if(i===68)m.scorch([3.4,-1,0],.81);`}
 m.tick(t,world);stepSnowPrints(1000*t);
}
function draw(t){
 const end=Math.round(t*40);
 if(end<prev){m.tick(-1);window.__mojWake?.tick(-1);prev=-1;}
 while(prev<end)step(++prev);
 slider.value=t;$('output').value=t.toFixed(2)+' s';
 renderer.render(scene,camera);
}
function run(on){clock=+slider.value;playing=on;play.textContent=on?'Pause':'Play'}
play.onclick=()=>{if(+slider.value>=18)draw(0);run(!playing)};
$('#reset').onclick=()=>{draw(0);run(true)};
slider.oninput=()=>{run(false);draw(+slider.value)};
let last=performance.now(),clock=4.6;
function frame(now){if(playing){clock=Math.min(18,clock+Math.min(.1,(now-last)/1000));draw(clock);if(clock>=18)run(false)}last=now;requestAnimationFrame(frame)}
draw(4.6);requestAnimationFrame(frame);
</script></html>`;

console.log(crossing ? html.replaceAll('Meltwater','Crossing').replace('RUPA 06','RUPA 07')
 .replace('(1.88+rnd()*1.25)','(2.35+rnd()*1.25)')
 .replace(/<footer>.*<\/footer>/,'<footer><div><strong>01 &nbsp; Walker</strong>Alternating soles</div><div><strong>02 &nbsp; Animal</strong>Short paw prints</div><div><strong>03 &nbsp; Vehicle</strong>Paired tire tracks</div><div><strong>04 &nbsp; Cargo</strong>Sliding contact</div></footer>')
 .replace('<button id=reset>', '<button id=route>Intersect</button> <button id=reset>').replace('Start over','Replay') : html);

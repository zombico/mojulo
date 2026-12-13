// node scripts/element-world.mjs > Causeway.html
import {cutStudy} from './cut-study.mjs';
import {clashPoint} from '../lib/graph/scene/channels/energy.js';
import {mountWake} from '../lib/graph/rupa/wake.js';
import {vayoEnvelope} from '../lib/graph/rupa/vayo.js';
import {contactsSource} from '../lib/graph/scene/channels/contact-3d.js';
import {readFileSync} from 'node:fs';
import {fireChannelScript} from '../lib/graph/scene/channels/fire.js';
import {resolveFire,firePageChannel} from '../lib/graph/fire/fire.js';
import {BEAMS,readBeam} from '../lib/graph/playscape/elements/beams.js';
import {LOOKS} from '../lib/graph/playscape/elements/elements.js';
import {beamScript} from '../lib/graph/scene/channels/beam-channel.js';
import {statusScript} from '../lib/graph/scene/channels/status-channel.js';
const vendor=name=>readFileSync(new URL('../public/vendor/three/'+name,import.meta.url),'utf8');
const from=[-1.76,-.31,1.35],to=[2.22,0,1.23];
const fire=resolveFire({light:.018,sources:[
 {kind:'fireball',size:1.35,path:{from,to,speed:7.83,arc:.22,delay:.6,every:8}},
 {kind:'torch',at:from,size:1.55,life:{start:.06,kindle:.46,out:.59,die:.16}},
 {kind:'campfire',at:to,size:2.8,color:'strontium',soot:.32,life:{start:1.08,kindle:.18,out:1.84,die:.87}}
]});
fire.sources[1].at=from;fire.sources[2].at=[2.18,-.17,.13];
const beams=[null,readBeam({color:[.18,.85,1],charge:{time:.6,size:.37},strands:[
 {form:'ray',speed:7.83,width:.089,hold:.38,edge:'glow'},
 {form:'ray',speed:7.83,width:.022,hold:.38,count:3,twist:.3,wave:[.14,.25],edge:'glow'}]} ,'ice'),
 {...BEAMS.lightning,charge:{time:.6,size:.3},strands:[{...BEAMS.lightning.strands[0],hold:1.03,width:.069}]}];
// Same palette and scale for both comparison modes.
const orb={...BEAMS.orb,color:[.035,.58,1],strands:[{...BEAMS.orb.strands[0],width:.35,length:1.85,speed:6}]};
const ray={...BEAMS.ray,color:orb.color,strands:[{...BEAMS.ray.strands[0],width:.31}]};
beams.push(orb,ray,ray);
const shelf=['power-up','spiral','converge','burst','shock','ward','rise','fall','orbit','twinkle'];
const compareLooks={};
for(const name of shelf){
  const {filaments,debris,refraction,...original}=LOOKS[name];
  compareLooks["previous_"+name]={...original,filaments};
  if(name==='ward') {
    original.shield={...original.shield,fit:false};
    compareLooks['previous_'+name]={...LOOKS[name],shield:original.shield};
  }
  compareLooks[name]=LOOKS[name];compareLooks['legacy_'+name]=original;
}
console.log(`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>The Causeway · Mojulo</title>
<!--${vendor('LICENSE')}-->
<style>
*{box-sizing:border-box}body{margin:0;background:#09101b;color:#edf5ff;font:15px system-ui}main{max-width:1480px;margin:auto;padding:2.2vw 3vw}
header,nav,footer,section{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
small,output{font:12px monospace;letter-spacing:.12em;color:#a0bdd0}h1{font-size:clamp(24px,3vw,42px);margin:3px 0;letter-spacing:-.045em}
button{font:600 14px system-ui;border:1px solid #30405a;border-radius:6px;padding:10px 17px;background:#142030;color:inherit;cursor:pointer}button[aria-pressed=true]{background:var(--c);color:#071327}
canvas{width:100%;aspect-ratio:2;display:block;touch-action:none;cursor:grab;margin:16px 0;border-radius:8px}input{flex:1;accent-color:#acd6fe;min-width:80px}p{color:#a4b9cd;margin:10px 0;font-size:14px}
@media(max-width:650px){canvas{aspect-ratio:1.1}button{padding:8px 11px}}
section{margin-top:14px;color:#b9cede}section button,select{font:600 13px system-ui;padding:7px 13px;background:#142030;color:#dbeafa;border:1px solid #364960;border-radius:5px;--c:#bcf2ec}input[type=checkbox]{min-width:auto;vertical-align:middle}#slow{--c:#bcf2ec}
</style><main><header><div><small>MOJULO &nbsp; / &nbsp; CUTS</small><h1>The Causeway</h1></div>
<nav><button style="--c:#ffae72">Fire</button><button style="--c:#89eeff">Ice</button><button style="--c:#c1b2ff">Lightning</button><button style="--c:#56d7ff">Orb</button><button style="--c:#78caff">Ray</button><button style="--c:#ffe572">Clash</button><button style="--c:#ff7884">Kokusen</button></nav></header>
<nav style="margin:12px 0;justify-content:flex-start">${['Power up','Charge','Accumulate','Hit','Shock','Ward','Heal','Drain','Enchant','Sparkle','Slash','Rising cut','Cross cut'].map((n,i)=>'<button style="--c:'+['#ffc158','#93c8ff','#d995ff','#ff8555','#80daff','#7cf5fe','#ffde99','#94dc62','#6cffc9','#fff1aa','#ffb566','#7cefff','#85cfff'][i]+'">'+n+'</button>').join('')}</nav>
<section><div><button id=original>Original</button> <button id=before>Before</button> <button id=after>After</button></div>
<label>Surface <select id=matter><option value=steel>Steel</option><option value=stone>Stone</option><option value=water>Water</option><option value=glass>Glass</option></select></label>
<label><input type=checkbox id=worn checked> Damaged armour</label><button id=peak>Key frame</button></section>
<canvas></canvas><footer><button id=play>Play</button><button id=slow>½ speed</button><input aria-label="Cast time" type=range min=0 max=3800 value=1460><output></output><button id=reset>Reset view</button></footer>
<p>Drag to orbit · Scroll to zoom · Choose an effect · Slash compares a fixed arc · Rising and Cross follow the blade · Original shows the earliest version.</p></main>
<script type=module>
const url=s=>URL.createObjectURL(new Blob([s],{type:'text/javascript'}));
const core=url(atob('${Buffer.from(vendor('three.core.min.js')).toString('base64')}'));
const THREE=await import(url(atob('${Buffer.from(vendor('three.module.min.js')).toString('base64')}').replaceAll('./three.core.min.js',core)));
const T=THREE,$=s=>document.querySelector(s),canvas=$('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,2,.05,90);
camera.up.set(0,0,1);scene.background=new T.Color(0x476683);scene.fog=new T.FogExp2(0x51769c,.049);
const group=(parent,x,y,z)=>{let o=new T.Group();parent.add(o);o.position.set(x,y,z);return o};
function mesh(parent,geo,color,x,y,z,metal=.25){
 const m=typeof color==='object'?color:new T.MeshStandardMaterial({color,metalness:metal,roughness:.42,flatShading:true});
 const o=new T.Mesh(geo,m);parent.add(o);o.position.set(x,y,z);return o;
}
const lit=color=>new T.MeshBasicMaterial({color});
const box=(p,c,x,y,z,a,b,h)=>mesh(p,new T.BoxGeometry(a,b,h),c,x,y,z);
function cyl(p,c,x,y,z,top,base,h,n=12){
 const o=mesh(p,new T.CylinderGeometry(top,base,h,n),c,x,y,z);o.rotation.x=Math.PI/2;return o;
}
function oval(p,c,x,y,z,a,b,h){
 const o=mesh(p,new T.SphereGeometry(1,16,12),c,x,y,z);o.scale.set(a,b,h);return o;
}
const V=(...a)=>new T.Vector3(...a);
function link(p,c,a,b,r,R=r){
 const d=V(...b).sub(V(...a)),o=cyl(p,c,...V(...a).addScaledVector(d,.5).toArray(),R,r,d.length(),9);
 o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;
}
const cyan=lit(0x86faff),gold=lit(0xffbf6e),steel=0x243349,black=0x101723;
scene.add(new T.HemisphereLight(0xd2e9ff,0x7081ae,1.55));
function sun(x,y,z,c,k){let l=new T.DirectionalLight(c,k);l.position.set(x,y,z);scene.add(l);if(y<0){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.normalBias=.018}}
sun(-4,-6,7,0xffe1bc,2.2);sun(2,5,4,0x85dfff,4);
const key=new T.PointLight(0xff8024,6,6);scene.add(key);
let seed=37;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const water=mesh(scene,new T.PlaneGeometry(95,95,128,128),0x0d3858,0,0,-.32,.48);
const verts=water.geometry.attributes.position;
for(let i=0;i<verts.count;i++)verts.setZ(i,rnd()*.085);
water.geometry.computeVertexNormals();
// Batch the two tones of water highlights in one draw.
const glints=new T.InstancedMesh(new T.BoxGeometry(1,1,1),lit(0xffffff),540);
scene.add(glints);
for(let i=0;i<540;i++){
 const x=rnd()*32-16,y=rnd()*27-12;
 glints.setMatrixAt(i,new T.Matrix4().makeScale(.06+rnd()*.65,.012,.003).setPosition(x,y,-.23));
 glints.setColorAt(i,new T.Color(i%5?0x284f6b:0x679bb7))
}
for(let i=0;i<130;i++){
 const a=rnd()*6.28,r=10+rnd()*20,h=1+rnd()*10;
 const o=cyl(scene,0x1c3244,r*Math.cos(a),r*Math.sin(a),h/2-1,rnd()*1.3,1+rnd()*2,h,6);
 o.rotation.y=a;o.rotation.x+=.14*rnd();
}
for(let i=0;i<16;i++){
 const a=i*Math.PI/8,r=7.6,h=1.4+4*rnd(),p=group(scene,r*Math.cos(a),r*Math.sin(a),-.55);
 p.rotation.z=a;
 cyl(p,steel,0,0,h/2,.39,.61,h,6);cyl(p,black,0,0,h,.46,.43,.16,6);
 cyl(p,cyan,0,0,h-.18,.402,.41,.046,6);box(p,cyan,-.39,0,h-.7,.035,.05,.83);
}
for(let i=-5;i<=5;i++)for(let j=-1;j<=1;j++){
 box(scene,(i+j)%2?0x38495b:0x455669,i*.85,j*.91,-.22,.835,.894,.42);
}
for(const s of [-1,1]){
 box(scene,steel,0,s*1.4,-.14,9.5,.16,.31);
 for(let i=-5;i<=5;i++)box(scene,cyan,i*.85,s*1.4,.02,.64,.034,.014);
}
function knight(x,side,armor,trim,glow){
 const base=group(scene,x,0,0),p=group(base,0,0,0);p.rotation.z=side===1?-.24:Math.PI+.31;
 cyl(scene,steel,x,0,.012,1,1.06,.064,12);
 cyl(scene,black,x,0,.048,.91,.96,.024);
 cyl(scene,glow,x,0,.062,.85,.86,.012);
 cyl(scene,steel,x,0,.078,.825,.83,.03);
 for(const s of [-1,1]){
  const foot=[-.27*s,s*.245,.23],knee=[.12-.16*s,s*.22,.58],hip=[0,s*.16,.94];
  oval(p,black,foot[0]+.05,foot[1],.174,.26,.146,.098);
  oval(p,armor,...foot,.2,.14,.125);link(p,armor,foot,knee,.12,.155);oval(p,trim,...knee,.15,.144,.15);
  link(p,steel,knee,hip,.11,.14);link(p,armor,hip,[.08-.1*s,s*.19,.737],.158,.139);
 }
 const torso=group(p,0,0,1);
 oval(torso,black,0,0,.06,.19,.24,.245);
 cyl(torso,trim,0,0,.014,.233,.245,.09);
 oval(torso,armor,0,0,.31,.254,.359,.317);
 oval(torso,trim,.187,0,.35,.089,.285,.166);
 oval(torso,glow,.267,0,.35,.025,.081,.085);
 for(const s of [-1,1]){
  const sh=[0,s*.345,.42],el=side===1&&s<0?[.34,-.377,.37]:[-.08,s*.485,.107],hand=side===1&&s<0?[.74,-.145,.35]:[.19,s*.46,-.04];
  link(torso,black,sh,el,.102);link(torso,armor,el,hand,.14,.11);oval(torso,steel,...hand,.12,.105,.113);
  oval(torso,armor,...sh,.194,.183,.18);oval(torso,trim,0,s*.36,.477,.19,.185,.13);
 }
 cyl(torso,black,0,0,.615,.112,.137,.22);
 oval(torso,black,.05,0,.785,.235,.21,.212);
 oval(torso,armor,-.022,0,.851,.234,.234,.217);
 oval(torso,glow,.242,0,.793,.055,.175,.037);
 for(const s of [-1,1]){
  oval(torso,trim,0,s*.208,.78,.087,.044,.121);
  link(torso,armor,[0,s*.19,.826],[-.17,s*.26,1.102],.077,.008);
 }
 cyl(torso,trim,0,0,.587,.275,.235,.098);
 for(let i=0;i<3;i++)link(torso,trim,[-.14,.09,.56],[-.62-i*.103,.2+i*.09,.32-i*.23],.105,.022);
 return {base,torso}
}
const hero=knight(-2.5,1,0xe8f1f2,0x087b91,cyan),foe=knight(2.34,-1,0x963f32,0xe39743,gold);
scene.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){o.receiveShadow=true;o.castShadow=o.position.length()<5}});
group(foe.torso,.28,.11,.32).name='contactSocket';
const target={hpMax:100,id:'warden',transform:{pos:[2.34,0,0]},statuses:{}};
const world={time:0,entities:[target],byId:{warden:target},moments:[]};
window.__mojCtrl={world,bodies:{warden:foe.base}};
${fireChannelScript(firePageChannel(fire,{day:.83}))}
__fireProps.visible=false;
for(const f of __fireFlames)f.U.uGain.value*=.35;
${statusScript({...compareLooks,frost:LOOKS.frost,ice:LOOKS.ice,shock:LOOKS.shock,kokusen:LOOKS.kokusen,previous_kokusen:{...LOOKS.kokusen,debris:undefined},oldFlash:{...LOOKS.kokusen,debris:undefined,bolts:{width:.02}}})}
${beamScript(beams.slice(1))}
const contacts=${contactsSource()};
${cutStudy}
const specs=${JSON.stringify(beams)},from=${JSON.stringify(from)},to=${JSON.stringify(to)};
const meet=${clashPoint.toString()};
const receivers=Array.from({length:38},(_,i)=>({kind:'dust',pos:[-2+4*rnd(),(i%2?-1:1)*(.23+rnd()),.11],mass:.34}));
const dust=new T.InstancedMesh(new T.IcosahedronGeometry(.02,0),lit(0x9eb8c7),receivers.length);
dust.frustumCulled=false;scene.add(dust);
const wake=(${mountWake.toString()})(${vayoEnvelope.toString()},receivers);
const joint=[0,0,1.3];
const tabs=[...document.querySelectorAll('nav button')],slider=$('input[type=range]'),play=$('#play');
let enhanced=true,glowing=true;
let originalView=false;
let restart=true,mode=0,t=1.46,playing=false,speed=1,yaw=.18,pitch=.239,zoom=1;
function draw(){
 const aspect=canvas.clientWidth/canvas.clientHeight;
 camera.aspect=aspect;camera.updateProjectionMatrix();
 const dark=mode>=6,focus=mode>=17?1.27:dark?2.34:0;
 const d=zoom*(dark?Math.max(6.45,9.4/aspect):Math.max(7.0,13.6/aspect));
 camera.position.set(focus+d*Math.sin(yaw)*Math.cos(pitch),-d*Math.cos(yaw)*Math.cos(pitch),1.12+d*Math.sin(pitch));
 camera.lookAt(focus,0,1.12);camera.updateMatrixWorld();
 const ki=mode>=3&&mode<6,clash=mode===5,release=specs[mode]?.charge?.time??.6;
 const hit=ki?release+V(...from).distanceTo(V(...to))/(clash?2:1)/specs[mode].strands[0].speed:mode===2?.634:1.1,age=t-hit;
 if(clash)joint.splice(0,3,...meet(from,to,age));
 const shock=Math.max(0,Math.sin(Math.min(1,Math.max(0,age)*2)*Math.PI));
 hero.torso.rotation.y=.12*Math.sin(Math.min(1,t/1.2)*Math.PI);
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const recoil=enhanced&&!reduced&&age>0&&age<.24?.19*Math.sin(Math.PI*Math.sqrt(age/.24))*(1-age/.24):0;
 foe.torso.rotation.y=clash?-.12*Math.sin(t*3):-.32*shock-recoil;
 if(ki&&enhanced&&!reduced){
   const u=t-release;
   hero.torso.rotation.y+=u<0?-.19*Math.sin(Math.PI*t/release):.22*Math.exp(-u*6)*Math.sin(u*21);
 }
 target.hp=$('#worn').checked?24:100;
 target.matter=$('#matter').value;
 scene.updateMatrixWorld();
 world.time=t;
 world.moments=mode?[{is:'beam',by:'caster',t0:0,from,to,spec:specs[mode],target:'warden',hit,element:mode===1?'ice':'lightning',closing:11}]:
   [{is:'ignite',at:to,t0:hit,normal:[-1,-.08,.03],matter:target.matter,target:'warden',scale:1.35}];
 target.statuses={};
 if(ki){
  const spec={...specs[mode],energy:enhanced,energyGlow:glowing};
  world.moments=[{is:'beam',by:'caster',t0:0,from,to:clash?joint:to,spec,hit,element:'ki',matter:target.matter,target:clash?null:'warden',closing:11}];
  if(clash)world.moments.push({is:'beam',by:'warden',t0:0,from:to,to:joint,spec,color:[1,.16,.035],hit,element:'ki',matter:'steel',closing:11});
 }
 if(dark&&mode<17){
   world.moments=[];
   hero.torso.rotation.y=0;foe.torso.rotation.y=0;
   const name=${JSON.stringify(shelf)}[mode-7];
   const prior=[6,7,10,12].includes(mode)&&!originalView;
   const look=enhanced?(name||'kokusen'):prior?'previous_'+(name||'kokusen'):name?'legacy_'+name:'oldFlash';
   if(t>=.36&&t<2.98)target.statuses[look]={t0:.36,until:2.98};
 }
 if(!dark && !ki && mode && age>=0 && age<2.55){
  const st={t0:hit,until:hit+2.55};
  if(mode===2)target.statuses.shock=st;
  else {target.statuses.frost=st;if(age>.32)target.statuses.ice={...st,t0:hit+.32}}
 }
 cutFrame(mode,t,enhanced,reduced);
 // Remove detached effects immediately on rewind or element changes.
 for(const k in __elLive)if(!target.statuses[k.split('|')[1]]){__elDrop(__elLive[k]);delete __elLive[k]}
 for(const k in __bmDone)delete __bmDone[k];
 __stepBeams();__stepStatus();
 // Reconstruct the status channel's thaw from the playhead for random access.
 if(mode===1 && age>1.35 && age<2.55){
  const melt=(age-1.35)/1.2;
  for(const D of Object.values(__elLive))__elDraw(D,target,D.K,t-D.t0,1-melt,true,melt);
 }
 stepFire(mode?0:t*1000);
 const u=Math.min(1,Math.max(0,(t-release)/(hit-release)));
 key.position.lerpVectors(V(...from),V(...(clash?joint:to)),u);key.position.y-=.53;
 key.color.set([0xff651a,0x29dcff,0x807aff][mode]??0x38bcff);
 key.intensity=(mode?4:1.3)*Math.min(1,t*1.8)*Math.max(0,1-Math.max(0,age-.22)*.7);
 if(dark)key.intensity=0;
 dust.visible=ki&&enhanced&&!reduced&&age>=0&&age<1;
 if(dust.visible){
   wake.advance(-1);wake.emit(clash?meet(from,to,0):to,1.4,hit);
   receivers.forEach((r,i)=>{
     const q=wake.sample(r,t),p=V(...r.pos).add(V(q.x,q.y,q.z));
     const k=Math.min(1,Math.max(0,q.z*10))*(1-age);
     dust.setMatrixAt(i,new T.Matrix4().makeScale(k,k,k).setPosition(p));
   });
   dust.instanceMatrix.needsUpdate=true;
 }
 contacts.draw(world,window.__mojCtrl.bodies,mode>=17||enhanced,reduced);
 renderer.render(scene,camera);
 slider.value=Math.round(t*1000);$('output').textContent=t.toFixed(2)+' s';
}
function run(v){playing=v;play.textContent=v?'Pause':'Play'}
function clearBeams(){
 for(const k in __bmLive){__bmDrop(__bmLive[k]);delete __bmLive[k]}
}
function select(i){
 clearBeams();originalView=false;mode=i;enhanced=true;glowing=true;labels();tabs.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
 restart=true;t=[1.22,1.22,.754,.72,1.49,1.78,.68,1.27,1.37,1.62,.64,.69,1.22,1.79,1.53,1.37,1.62,.748,.678,.74][i];run(false);draw()
}
function labels(){
 const ki=mode>=3&&mode<6;
 const physics=[6,7,10,12].includes(mode);
 $('#original').hidden=!ki&&!physics;
 document.querySelectorAll('section label').forEach(o=>o.hidden=mode>=6&&!(o.querySelector('#matter')&&([6,10].includes(mode)||mode>=17)));
 $('#original').setAttribute('aria-pressed',originalView);
 $('#before').textContent=ki?'Glow off':'Before';
 $('#after').textContent=ki?'Glow on':'After';
 $('#before').setAttribute('aria-pressed',ki?enhanced&&!glowing:!enhanced&&!originalView);
 $('#after').setAttribute('aria-pressed',ki?enhanced&&glowing:enhanced);
}
function compare(on,original=false){
 clearBeams();originalView=original;enhanced=mode>=3&&mode<6?!original:on;glowing=on;run(false);labels();draw()
}
$('#original').onclick=()=>compare(false,true);
$('#after').onclick=()=>compare(true);$('#before').onclick=()=>compare(false);
$('#worn').onchange=$('#matter').onchange=()=>{
 for(const k in __elLive){__elDrop(__elLive[k]);delete __elLive[k]}
 run(false);draw()
};
$('#peak').onclick=()=>select(mode);
tabs.forEach((b,i)=>b.onclick=()=>select(i));
play.onclick=()=>{if(restart)t=0;restart=false;run(!playing)};
$('#slow').onclick=e=>{speed=speed===1?.5:1;e.target.setAttribute('aria-pressed',speed===.5);e.target.textContent=speed===1?'½ speed':'1× speed'};
slider.oninput=()=>{restart=false;run(false);t=+slider.value/1000;draw()};
$('#reset').onclick=()=>{yaw=.18;pitch=.239;zoom=1;draw()};
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){yaw-=e.movementX*.008;pitch=Math.max(.035,Math.min(1.44,pitch+e.movementY*.006));draw()}};
canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.42,Math.min(1.52,zoom*Math.exp(e.deltaY*.001)));draw()};
function resize(){renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);draw()}
window.onresize=resize;resize();select(17);compare(true);
let last=performance.now();
function frame(now){if(playing){t=(t+Math.min(.12,(now-last)/1000)*speed)%3.8;draw()}last=now;requestAnimationFrame(frame)}
requestAnimationFrame(frame);
</script></html>`);

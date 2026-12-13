// node scripts/wake-lab.mjs > Wake-Lab.html
import {vayoEnvelope} from '../lib/graph/rupa/vayo.js';
import {mountWake} from '../lib/graph/rupa/wake.js';

console.log(`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Mojulo · Wake lab</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#07131e;color:#edf6fa;font:16px system-ui}main{width:min(1180px,93%);margin:5vh auto}header,section,nav{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}
small,output,aside{font:13px ui-monospace,monospace;color:#82edce;letter-spacing:.06em}h1{font-size:clamp(30px,4vw,52px);margin:6px 0;letter-spacing:-.05em}p{margin:4px 0 19px;color:#b1c7d6}button{cursor:pointer;border:1px solid #355065;background:#152b3d;color:white;font:bold 14px system-ui;padding:12px 19px;border-radius:7px}button[aria-pressed=true]{border-color:#f8ae65;color:#ffd29c}#replay{background:#82edce;color:#0a2532}canvas{display:block;width:100%;border-radius:12px;cursor:crosshair;margin:12px 0 25px}label{flex:1;min-width:190px}output{float:right}input{width:100%;margin:14px 0;accent-color:#82edce}section{gap:32px}aside{display:flex;gap:18px;border-top:1px solid #214159;margin-top:18px;padding:18px 0;font-size:12px;flex-wrap:wrap}aside span{color:#c0d6e0}nav{gap:8px}@media(max-width:690px){section{gap:8px}main{margin:18px auto}p{font-size:14px}button{padding:10px}}
</style>
<main><header><div><small>MOJULO &nbsp; / &nbsp; RUPA &nbsp; 03</small><h1>Wake lab</h1></div>
<nav><button id=gate aria-pressed=false>Barrier off</button><button id=pause>Pause</button><button id=replay>Replay</button></nav></header>
<p>Tap the shore to move the impact. Toggle the barrier to compare both sides at the same instant.</p>
<canvas width=1440 height=492 aria-label="Coastal test range with loose stones, grass, fabric markers and a tidal pool"></canvas>
<section>
<label>Strength <output></output><input type=range min=10 max=150 value=115 id=strength></label>
<label>Impact position <output></output><input type=range min=1 max=10.9 value=5.3 step=.1 id=locationX></label>
<label>Elapsed time <output></output><input type=range min=0 max=2400 value=270 id=elapsed></label></section>
<aside>LIVE RESPONSE <span id=counts></span><span>Half speed · Visual effects only</span></aside></main>
<script>
${vayoEnvelope}
${mountWake}
const $=s=>document.querySelector(s),canvas=$('canvas'),c=canvas.getContext('2d'),gate=$('#gate'),clock=$('#elapsed'),pos=$('#locationX'),strength=$('#strength');
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let playing=!still,ms=270,closed=false,field,x0,scale=1.2;
c.scale(scale,scale);
function gradient(y,end,a,b){let g=c.createLinearGradient(0,y,0,end);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function poly(color,...pts){c.fillStyle=color;c.beginPath();for(const p of pts)c.lineTo(...p);c.closePath();c.fill()}
function line(color,w,...pts){c.strokeStyle=color;c.lineWidth=w;c.beginPath();for(const p of pts)c.lineTo(...p);c.stroke()}
function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
let seed=32;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const items=[];
function add(kind,x,height,mass){const r={kind,x,height,mass,pos:[0,x/100,height/100],a:rand()};items.push(r);return r}
for(const x of [38,111,208,247,416,464,717,1097,1162])for(let i=0;i<14;i++)add('plant',x+rand()*32,23+rand()*52,.48+rand()*.28);
for(const x of [333,766,1056])add('cloth',x,123,.52);
for(let i=0;i<88;i++){const x=90+rand()*670;add(i%5?'dust':'loose',x,5,.53+rand()*.37)}
for(let x=790;x<=1040;x+=3)add('water',x,1,.5);
function solve(){
 x0=+pos.value*100;
 if(closed && x0>=634 && x0<=657){x0=x0<646?630:660;pos.value=x0/100;}
 field=mountWake(vayoEnvelope,items,{floor:0,colliders:closed?[{min:[-1,6.34,0],max:[1,6.57,2.18]}]:[]});
 field.emit([0,x0/100,.1],+strength.value/100,0);
}
function draw(){
 const t=ms/1000;
 clock.value=Math.min(ms,2400);
 for(const [e,value] of [[strength,(strength.value/100).toFixed(2)+'×'],[clock,clock.value+' ms'],[pos,Number(pos.value).toFixed(1)+' m']])e.previousElementSibling.value=value;
 $('#pause').textContent=playing?'Pause':'Play';
 seed=77;
 box(0,0,1200,410,gradient(0,286,'#092337','#437699'));
 for(let i=0;i<80;i++)dot(rand()*1200,rand()*140,rand()+.22,'#b7ecfa80');
 dot(947,78,36,'#f7e3bd');dot(960,67,32,'#1d4059');
 for(let j=0;j<3;j++){
  const base=195+36*j;
  for(let i=-100;i<1200;i+=115){
    const h=rand()*78;
    poly(['#295470','#21445d','#14334b'][j],[i-100,base+60],[i+24,base-h*.8],[i+62,base-h],[i+205,base+60]);
  }
 }
 for(let i=0;i<75;i++){
  const x=rand()*1200,h=rand()*52;
  box(x,294-h,32,h+20,'#102e43');box(x+3,300-h,rand()*19,2,'#41a9bb');
 }
 for(const x of [58,189,875,1130]){
  line('#16394c',3,[x,282],[x+16,137],[x+32,282]);box(x+14,104,4,41,'#16394c');dot(x+16,102,3,'#ffab63');
  for(let j=0;j<4;j++)line('#16394c',2,[x+12-j*3,162+j*29],[x+23+j*3,190+j*29],[x+9-j*3,190+j*29]);
 }
 box(0,303,1200,107,'#0a1c2a');box(0,302,1200,6,'#4d7888');
 for(let i=0;i<1200;i+=50){box(i,311,2,7,'#7293a1');box(i,331,46,1,'#1d394b')}
 const pool=[],moving=new Set();
 for(const r of items){
  const p=field.sample(r,t),x=r.x,h=r.height,a=r.a;
  if(closed && x>=634 && x<=657)continue;
  if(closed && x<634)p.y=Math.min(p.y,(633-x)/100);
  if(closed && x>657)p.y=Math.max(p.y,(658-x)/100);
  const dy=p.y*100,dz=p.z*100;
  if(Math.abs(dy)+Math.abs(dz)>.7)moving.add(r.kind);
  if(r.kind==='plant'){
    const lean=(a-.45)*28+dy*.62;
    const tip=302-h+Math.min(h*.7,lean*lean*.007);
    poly(a>.5?'#4bc1ad':'#279689',[x-3,303],[x+lean*.28-3,302-h*.52],[x+lean,tip],[x+lean*.28+3,302-h*.52],[x+3,303]);
  } else if(r.kind==='cloth'){
    box(x-2,302-h,4,h,'#a6c1cd');dot(x,302-h,4,'#f8c784');
    for(let i=0;i<12;i++){
      const node=j=>{const u=j/12;return [x-6*u-dy*.14*u+dy*.8*u*u,307-h+u*(72-Math.abs(dy)*.45)]};
      const [l,b]=node(i),[m,d]=node(i+1);
      poly(i%5===2?'#ffdfa4':'#f97548',[l,b],[l+19-i*.42,b],[m+19-(i+1)*.42,d],[m,d]);
    }
  } else if(r.kind==='water')pool.push([x,304-dz]);
  else if(r.kind==='dust'){
    if(dz>.25) dot(x+dy,299-dz,Math.min(dz,1+a*3),'#ffe0afac');
  } else {
    const Y=x+dy,Z=301-dz,s=3+a*5;
    poly('#98b8c5',[Y-s,Z],[Y-s*.4,Z-s],[Y+s*.5,Z-s*.7],[Y+s,Z]);
  }
 }
 poly(gradient(295,376,'#25adc0','#13465b'),[790,377],...pool,[1040,377]);line('#7ff8ef',3,...pool);
 for(let j=0;j<3;j++)line('#4aaabd77',1,...pool.map(([x,y])=>[x,318+14*j+(y-304)*.48]));
 if(closed){box(634,84,23,220,'#0a1a28');box(634,84,4,220,'#ffa851');for(let i=95;i<302;i+=17)box(643,i,10,4,'#f59a53')}
 else box(634,298,23,6,'#ffa851');
 const fade=Math.max(0,1-t/.35);
 if(fade){const g=c.createRadialGradient(x0,301,0,x0,301,88);g.addColorStop(0,'#f9b355');g.addColorStop(1,'#fca55b00');c.globalAlpha=fade;box(x0-88,210,176,180,g);c.globalAlpha=1}
 poly('#ffbb65',[x0-9,275],[x0+9,275],[x0,290]);
 c.font='bold 13px monospace';c.textAlign='center';c.fillStyle='#fac581';c.fillText('IMPACT',x0,260);
 c.fillStyle='#a8c7d8';c.font='14px monospace';
 for(const [x,s] of [[185,'REEDS'],[340,'FABRIC'],[510,'GRIT + STONES'],[915,'TIDAL POOL']])c.fillText(s,x,395);
 $('#counts').textContent=moving.size+' / 5 groups moving';
}
gate.onclick=()=>{closed=!closed;gate.textContent='Barrier '+(closed?'on':'off');gate.setAttribute('aria-pressed',String(closed));solve();draw()};
$('#pause').onclick=()=>{playing=!playing;draw()};
$('#replay').onclick=()=>{ms=0;playing=true;solve();draw()};
clock.oninput=()=>{ms=+clock.value;playing=false;solve();draw()};
pos.oninput=strength.oninput=()=>{solve();draw()};
canvas.onclick=e=>{const b=canvas.getBoundingClientRect();pos.value=(e.clientX-b.left)/b.width*12;solve();ms=still?270:0;playing=!still;draw()};
solve();draw();let last=performance.now();
function step(now){if(playing){ms+=Math.min(80,now-last)*.5;if(ms>2500){ms=0;solve()}draw()}last=now;requestAnimationFrame(step)}requestAnimationFrame(step);
</script></html>`);

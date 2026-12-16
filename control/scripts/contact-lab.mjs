// Run with node scripts/contact-lab.mjs > Contact-Lab.html
import {contactMatter, contactResponse, sampleContact} from '../lib/graph/rupa/contact.js';
import {contactFeedback,contactSound} from '../lib/graph/rupa/contact-feedback.js';
console.log(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mojulo · Contact lab</title>
<style>
*{box-sizing:border-box}body{background:#090e16;color:#eff5fa;font:15px system-ui;margin:0 auto;max-width:1240px;padding:4vw}header,nav,section,footer{display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap}
small,output,footer,b{font:12px ui-monospace,monospace;letter-spacing:.06em;color:#9aaec4}small{color:#7defca}h1{font-size:clamp(30px,4vw,48px);letter-spacing:-.045em;margin:8px 0}p{color:#aab9ca;margin:0 0 16px}button{background:#84efcd;border:0;color:#091716;font-weight:bold;font-size:14px;padding:12px 20px;border-radius:7px;cursor:pointer}button+button{background:#243348;color:white;margin-left:8px}nav{margin:14px 0 18px;padding:18px 0;border-block:1px solid #273542}label{flex:1;min-width:180px}input{width:100%;accent-color:#76e5c4;cursor:pointer;margin:10px 0 0}output{float:right;color:#cde9ff}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px}article{background:#101c2b;border-radius:10px;border:1px solid #26374b;overflow:hidden}section{padding:14px 17px;font-weight:600;font-size:17px}canvas{display:block;width:100%}footer{padding:12px 16px;letter-spacing:0}#note{margin-top:18px;font-size:13px}b{text-transform:uppercase;color:#afc4de}
section button{padding:7px 10px;font-size:12px;background:#213c4d;color:#91ffdf}section button:disabled{opacity:.4;cursor:default}section{gap:7px}section b{margin-right:auto}
</style>
<header><div><small>MOJULO &nbsp; / &nbsp; RUPA &nbsp; 02</small><h1>Contact lab</h1><p>Choose Listen to replay a single surface with sound.</p></div>
<div><button id="play">Pause</button><button id="reseed">New seed</button></div></header>
<nav><label>Closing speed<output></output><input id="normal" type="range" min="0" max="14" step=".5" value="9"></label>
<label>Surface slip<output></output><input id="slip" type="range" min="-12" max="12" value="3"></label>
<label>Time after contact<output></output><input id="clock" type="range" min="0" max="400" value="92"></label></nav>
<main></main><p id="note">Relative mass 1 kg · ¼ speed · Drag time to pause and inspect. Energy includes an estimated contribution from sliding. Counts describe the visual spray.</p>
<script>
const table=${JSON.stringify(contactMatter)};
${contactResponse}
${sampleContact}
${contactSound}
${contactFeedback}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let audio,source;
const get=id=>document.getElementById(id), controls=[...document.querySelectorAll('input')];
let seed=91, playing=!matchMedia('(prefers-reduced-motion: reduce)').matches, time=92;
const cards=['steel','glass','concrete','timber','sand','water'].map(id=>{
 const card=document.createElement('article');
 card.innerHTML='<section>'+id[0].toUpperCase()+id.slice(1)+'<b></b><button>▷ Listen</button></section><canvas width="720" height="358"></canvas><footer></footer>';
 const listen=card.querySelector('button');
 listen.setAttribute('aria-label','Listen to '+id);
 listen.onclick=async()=>{
   const r=contactResponse(table[id],{closing:+get('normal').value,slip:+get('slip').value});
   if(!r)return;
   audio ||= new AudioContext();
   await audio.resume();
   source?.stop();
   const pcm=contactSound(r,audio.sampleRate,seed);
   const buf=audio.createBuffer(1,pcm.length,audio.sampleRate);
   buf.copyToChannel(pcm,0);
   source=audio.createBufferSource();source.buffer=buf;
   source.connect(audio.destination);source.start();
   time=0;playing=true;draw();
 };
 document.querySelector('main').append(card);
 return {id,card,c:card.querySelector('canvas').getContext('2d')};
});
const hex=n=>'#'+n.toString(16).padStart(6,'0');
function draw(){
 get('clock').value=Math.min(time,400);
 controls.forEach((el,i)=>el.previousElementSibling.value=el.value+(i===2?' ms':' m/s'));
 get('play').textContent=playing?'Pause':'Play';
 for(const {id,c,card} of cards){
 const r=contactResponse(table[id],{closing:+get('normal').value,slip:+get('slip').value});
 card.querySelector('button').disabled=!r;
 const fx=r && contactFeedback({born:0,source:'blade',x:0,y:0,z:0,ny:0,nz:1,response:r},time/1000,reduced.matches);
 const color=hex(r?.color??0x526878);
 card.querySelector('b').textContent=r?.kind??'Still';
 card.querySelector('footer').innerHTML='<span>'+(r?.energy??0).toFixed(1)+' J</span><span>'+(r?.count??0)+' particles</span><span>Seed '+seed+'</span>';
 const bg=c.createRadialGradient(360,305,0,360,305,400);bg.addColorStop(0,'#223248');bg.addColorStop(1,'#0b1320');c.fillStyle=bg;c.fillRect(0,0,720,358);
 c.save();c.translate(0,170*(fx?.dz||0));
 c.fillStyle='#d1edff0d';for(let i=0;i<720;i+=60)c.fillRect(i,0,1,308);
 for(let i=8;i<308;i+=60)c.fillRect(0,i,720,1);
 c.fillStyle=color+'30';c.fillRect(0,309,720,49);c.fillStyle=color;c.fillRect(0,307,720,3);
 for(let i=0;i<720;i+=30)c.fillRect(i,310,1,9);
 if(fx?.lamp){
   const glow=c.createRadialGradient(360,307,0,360,307,210);
   glow.addColorStop(0,color);glow.addColorStop(1,color+'00');
   c.globalAlpha=Math.min(.8,fx.lamp.power);c.fillStyle=glow;c.fillRect(145,95,430,280);c.globalAlpha=1;
 }
 c.translate(360,307);c.scale(255,-255);
 sampleContact(r,time/1000,seed,(x,y,dx,dy,w,tint)=>{
 const k=w/(Math.hypot(dx,dy)||1), u=-dy*k,v=dx*k;
 c.fillStyle=hex(tint);c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*.34+u,y+dy*.34+v);c.lineTo(x+dx,y+dy);c.lineTo(x+dx*.34-u,y+dy*.34-v);c.closePath();c.fill();
 });
 c.restore();
 }
}
get('clock').oninput=()=>{playing=false;time=+get('clock').value;draw()};
get('slip').oninput=get('normal').oninput=draw;
get('play').onclick=()=>{playing=!playing;draw()};
get('reseed').onclick=()=>{seed++;draw()};
let last=performance.now();
function frame(now){if(playing){time=(time+Math.min(now-last,80)/4)%460;draw()}last=now;requestAnimationFrame(frame)}
draw();requestAnimationFrame(frame);
</script></html>`);

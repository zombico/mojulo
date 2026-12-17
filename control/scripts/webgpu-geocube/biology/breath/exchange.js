import {oxygen} from '../../../../lib/graph/views/bio/exchange.mjs';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
let m,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,t=0,last=0;
for(const key of ['air','area','thickness'])if(window.lessonState?.[key]!==undefined)$(key).value=window.lessonState[key];
const num=v=>Number(v.toFixed(3));
function update(){
 m=oxygen({area:+$('area').value,thickness:+$('thickness').value,air:+$('air').value});
 if(parent!==window)parent.postMessage({study:'exchange',state:{air:m.air,area:m.area,thickness:m.thickness}},'*');
 $('a').value=m.area+'×';$('h').value=m.thickness+'×';$('p').value=m.air+' kPa';
 const direction=m.rate===0?'no net transfer':m.rate>0?'air → blood':'blood → air';
 $('rate').textContent=(m.rate>0?'+':'')+num(m.rate)+'×';
 $('direction').textContent=direction;
 $('summary').textContent='Net transfer relative to start. Per unit area '+num(m.flux)+'×. Pressure difference '+m.delta+' kPa.';
 $('reading').textContent='Area '+m.area+'× · Thickness '+m.thickness+'× · Air O₂ '+m.air+' kPa · Blood O₂ '+m.blood+' kPa · Rate '+num(m.rate)+'× ('+direction+') · Per area '+num(m.flux)+'×. Reference ΔP 6 kPa.';
 $('play').textContent=paused?'Play':'Pause';draw();
}
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight,dp=Math.min(devicePixelRatio,2);
 if(canvas.width!==Math.round(w*dp)||canvas.height!==Math.round(h*dp)){
  canvas.width=Math.round(w*dp);canvas.height=Math.round(h*dp);
 }
 c.setTransform(dp,0,0,dp,0,0);
 const mid=h*.49,half=h*.048*m.thickness,span=w*.43*m.area,x=(w-span)/2;
 const bg=c.createLinearGradient(0,0,0,h);
 for(const [offset,color] of [[0,'#0b243d'],[.45,'#195474'],[.53,'#8b303f'],[1,'#350d27']])bg.addColorStop(offset,color);
 c.fillStyle=bg;c.fillRect(0,0,w,h);
 for(let i=0;i<60;i++){
  const px=(i*.618%1)*w+3*Math.sin(t+i),py=h*(.08+(i*.352%1)*.24)+4*Math.cos(i+t);
  c.fillStyle='rgba(135,230,254,.3)';c.beginPath();c.arc(px,py,1+i%3,0,7);c.fill();
 }
 for(let i=0;i<6;i++){
  c.save();c.translate(((t*.055+i/6)%1)*(w+100)-50,h*(.78+.052*Math.sin(i*5.1+t)));
  c.rotate(.4*Math.cos(i+t));c.scale(Math.min(w/640,1.25),h/350);
  const g=c.createRadialGradient(0,0,2,0,0,43);
  g.addColorStop(0,'#9b1d33');g.addColorStop(.63,'#f24c43');g.addColorStop(1,'#760d27');
  c.scale(1,.46);c.fillStyle=g;c.beginPath();c.arc(0,0,43,0,7);c.fill();c.restore();
 }
 const wall=c.createLinearGradient(0,mid-half,0,mid+half);
 wall.addColorStop(0,'#ffd8b5');wall.addColorStop(.5,'#cb7e7c');wall.addColorStop(1,'#feae94');
 c.fillStyle=wall;c.fillRect(0,mid-half,w,half*2);
 c.fillStyle='#21142599';for(const l of [0,x+span])c.fillRect(l,mid-half,x,half*2);
 c.fillStyle='#92f8ec';c.fillRect(x,mid-half-2,span,2);
 const dir=Math.sign(m.rate);
 if(dir){
  const count=Math.round(4*m.area),range=half+h*.125;
  for(let j=0;j<count;j++){
   const e=x+span*(j+.5)/count,end=mid+dir*range;
   c.strokeStyle='#b2ffef';c.lineWidth=2;c.setLineDash([4,4]);c.beginPath();c.moveTo(e,mid-dir*range);c.lineTo(e,end);c.stroke();
   c.setLineDash([]);c.beginPath();c.moveTo(e-5,end-7*dir);c.lineTo(e,end);c.lineTo(e+5,end-7*dir);c.stroke();
   const y=mid+dir*range*(2*((t*.54*Math.abs(m.flux)+.32*j+.25)%1)-1);
   c.shadowBlur=10;c.shadowColor='#5ff';c.fillStyle='#deffff';c.beginPath();c.arc(e,y,4.5,0,7);c.fill();c.shadowBlur=0;
  }
 }
 c.fillStyle='#fff';c.font='600 '+(w<460?12:14)+'px system-ui';
 c.fillStyle='#290f23';c.fillRect(0,mid-11,Math.min(70,w*.14),22);
 c.fillStyle='#fff';c.font='600 '+(w<470?10:12)+'px system-ui';c.fillText('Barrier',5,mid+4);
 c.font='600 '+(w<460?12:14)+'px system-ui';
 c.fillText('Air space   ·   O₂  '+m.air+' kPa',15,23);c.fillText('Blood   ·   O₂  '+m.blood+' kPa',15,h-13);
}
for(const el of document.querySelectorAll('input'))el.oninput=update;
$('play').onclick=()=>{paused=!paused;update()};
$('reset').onclick=()=>{for(const el of document.querySelectorAll('input'))el.value=el.defaultValue;update()};
function animate(now){if(!paused){t+=Math.min(80,now-last)*.001;draw()}last=now;requestAnimationFrame(animate)}
window.onresize=draw;update();requestAnimationFrame(animate);

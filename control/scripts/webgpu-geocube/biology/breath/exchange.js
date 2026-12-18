import {drawExchange} from './draw-exchange.js';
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
function draw(){drawExchange(canvas,c,m,t)}
for(const el of document.querySelectorAll('input'))el.oninput=update;
$('play').onclick=()=>{paused=!paused;update()};
$('reset').onclick=()=>{for(const el of document.querySelectorAll('input'))el.value=el.defaultValue;update()};
function animate(now){if(!paused){t+=Math.min(80,now-last)*.001;draw()}last=now;requestAnimationFrame(animate)}
window.onresize=draw;update();requestAnimationFrame(animate);

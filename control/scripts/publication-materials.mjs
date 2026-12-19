// Build a self-contained two-up sample book with the same solvers as the press.
import { writeFileSync } from 'node:fs';
import { w, h, grey } from './publication-mark.mjs';
import { fontFaceCss } from '../lib/graph/image-outcomes/fonts/font-shelf.js';
import { mulberry32 } from '../lib/graph/city/plan/dice.js';
import { STOCKS, MEDIA } from '../lib/graph/publication/materials.js';
import { paperGrain } from '../lib/graph/publication/parchment.js';
import { wickInk } from '../lib/graph/publication/capillary.js';
import { readInk, settleInk } from '../lib/graph/publication/ink.js';

const pairs = [
  ['Indigo on paper', 'laid', 'indigo', 'mulberry', 'indigo'],
  ['Drawing sticks', 'coldpress', 'graphite', 'coldpress', 'charcoal'],
  ['Night lettering', 'blue', 'chalk', 'blue', 'gold'],
  ['Field notes', 'parchment', 'gall', 'kraft', 'gall'],
  ['Paint & ink', 'laid', 'vermilion', 'laid', 'carbon'],
];
const options = profiles => Object.entries(profiles).map(([key,p])=>`<option value="${key}">${p.name}</option>`).join('');
const panel = side => `<article>
<div class="pick"><label>Paper ${side}<select aria-label="Paper ${side}">${options(STOCKS)}</select></label>
<label>Medium ${side}<select aria-label="Medium ${side}">${options(MEDIA)}</select></label></div>
<canvas width="${w}" height="${h}" aria-label="Printed sample ${side}"></canvas>
<div class="numbers"><span>Beyond edge<b></b></span><span>Absorbed<b></b></span><span>Remaining<b></b></span></div>
<p role="status"></p><details><summary>Book recipe</summary><pre></pre></details></article>`;
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Paper &amp; pigment · The Drowned Bell</title>
<style>${fontFaceCss('im-fell',['regular'])}
*{box-sizing:border-box}body{max-width:1190px;margin:auto;padding:4vh 4vw;background:#201c19;color:#f5e9d5;font:17px/1.4 Georgia,serif}
header,nav,.pick,.numbers,.tune,main{display:flex;align-items:center;gap:16px;justify-content:space-between}
h1,b{font:normal 48px 'IM Fell English',Georgia,serif;margin:5px 0}
small,label,.numbers,button,summary,output{font:12px/1.45 monospace;text-transform:uppercase;letter-spacing:.06em;color:#e7b881}
button,select{padding:9px 12px;border:1px solid #856d57;color:#ecdfc9;background:#292320;cursor:pointer;border-radius:4px}
button:hover,button[aria-pressed=true]{background:#e9c99d;color:#271e18}
nav{justify-content:flex-start;gap:7px;flex-wrap:wrap;margin:12px 0 23px}
main{gap:26px;align-items:flex-start}article,label{flex:1;min-width:0}select,input{display:block;width:100%;margin-top:6px}
select{font:17px Georgia,serif}canvas{width:100%;display:block;margin:16px 0;box-shadow:0 6px 12px #0004}
b{display:block;font-size:26px;color:#f5e9d5}.numbers{gap:7px}
p{font-size:15px;color:#dbcab4;min-height:42px;margin:8px 0}summary{cursor:pointer}pre{font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere}
.tune{padding:18px 0;margin:18px 0 12px;border-block:1px solid #594a3f;gap:30px}input{accent-color:#e6b981}output{float:right}
footer{font:15px/1.45 Georgia,serif;color:#cbbba5}header div:last-child{display:flex;gap:6px}
@media(max-width:760px){main{display:block}article+article{margin-top:24px;padding-top:20px;border-top:1px solid #594a3f}
body{padding:16px}header{display:block}h1{font-size:37px}button,select{padding:7px}button,.numbers{font-size:11px}select{font-size:15px}p{min-height:0}.pick{gap:8px}.tune{gap:12px}}
</style>
<header><div><small>The Drowned Bell &nbsp; / &nbsp; Print study III</small><h1>Paper &amp; pigment</h1></div>
<div><button id="zoom" aria-pressed="false">2× detail</button><button id="reset">Reset</button></div></header>
<nav>${pairs.map(([title])=>`<button aria-pressed="false">${title}</button>`).join('')}</nav>
<main>${panel('A')}${panel('B')}</main>
<div class="tune"><label>Exposure<output></output><input type="range" value="35" aria-label="Exposure"></label>
<label>Paper wear<output></output><input type="range" value="45" aria-label="Paper wear"></label></div>
<footer>Both samples use seed 38. Beyond edge measures pigment on previously blank paper. Absorbed and remaining show the fractions of the applied load inside the sheet before fading and still visible or embedded after exposure. Dry marks and surface paint stay on top. Values come from a simulated print.</footer>
<script>
const STOCKS=${JSON.stringify(STOCKS)}, MEDIA=${JSON.stringify(MEDIA)}, pairs=${JSON.stringify(pairs)};
${[mulberry32,paperGrain,readInk,wickInk,settleInk].map(f=>f.toString()).join('\n')}
const w=${w},h=${h},coverage=Float32Array.from(atob('${grey.toString('base64')}'),c=>1-c.charCodeAt(0)/255);
const panels=[...document.querySelectorAll('article')], picks=[...document.querySelectorAll('select')];
const buttons=[...document.querySelectorAll('nav button')], controls=[...document.querySelectorAll('input')];
const zoom=document.getElementById('zoom'), cache=new Map();
function paper(stock,wear){
  const key=stock+wear;
  if(cache.has(key)) return cache.get(key);
  const full=paperGrain({stock,wear,seed:38},{fibres:true});
  const sheet={w,h};
  for(const k of ['rgb','capacity','damage','relief','alongX','alongY']){
    const count=k==='rgb'?3:1, a=full[k];
    const crop=sheet[k]=new a.constructor(w*h*count);
    for(let y=0;y<h;y++){
      const i=((192+y)*full.w+24)*count;
      crop.set(a.subarray(i,i+w*count),y*w*count);
    }
  }
  if(cache.size>=6) cache.delete(cache.keys().next().value);
  cache.set(key,sheet);
  return sheet;
}
const sum=a=>a.reduce((s,v)=>s+v,0);
const pct=x=>(100*x).toFixed(1)+'%';
function draw(){
  const [exposure,wear]=controls.map(c=>{c.previousElementSibling.value=c.value+'%';return c.value/100});
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(picks.every((p,j)=>pairs[i][j+1]===p.value))));
  panels.forEach((panel,index)=>{
    const stock=picks[index*2].value, medium=picks[index*2+1].value;
    const sheet=paper(stock,wear), profile=MEDIA[medium], ink=readInk({medium,exposure});
    const wet=wickInk(sheet,coverage,ink,{wetness:profile.wetness,steps:profile.wetness?32:0});
    const dry=settleInk(sheet,ink,wet.mass);
    const color=profile.color.slice(1).match(/../g).map(x=>parseInt(x,16));
    const ctx=panel.querySelector('canvas').getContext('2d'), frame=ctx.createImageData(w,h);
    for(let j=0;j<w*h;j++){
      const i=zoom.getAttribute('aria-pressed')==='true'?(Math.floor(j/w/2)+47)*w+Math.floor(j%w/2)+104:j;
      const a=dry.opacity[i];
      for(let c=0;c<3;c++)frame.data[j*4+c]=sheet.rgb[i*3+c]*(1-a)+color[c]*a;
      frame.data[j*4+3]=255;
    }
    ctx.putImageData(frame,0,0);
    const results=[wet.outside,sum(dry.absorbed),sum(dry.surviving)];
    panel.querySelectorAll('b').forEach((b,i)=>b.textContent=pct(results[i]/wet.initial));
    const messages={liquid:'Liquid enters the pores and follows the fibres.',dry:'Dry particles catch on raised grain.',paint:'Bound paint covers the grain with little flow.',metal:'A fixed light picks up changes in surface slope.'};
    const low=Math.abs(sum(sheet.rgb)/sheet.rgb.length-sum(color)/3)<80;
    panel.querySelector('p').textContent=(low?'Low contrast. ':'')+messages[profile.kind];
    panel.querySelector('pre').textContent=JSON.stringify({parchment:{stock,wear,seed:38},ink:{medium,exposure}},null,2);
  });
}
function choose(i){picks.forEach((p,j)=>p.value=pairs[i][j+1]);draw()}
buttons.forEach((b,i)=>b.onclick=()=>choose(i));
picks.forEach(p=>p.onchange=draw);
let frame;
controls.forEach(c=>c.oninput=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)});
zoom.onclick=()=>{zoom.setAttribute('aria-pressed',String(zoom.getAttribute('aria-pressed')!=='true'));draw()};
document.getElementById('reset').onclick=()=>{controls.forEach(c=>c.value=c.defaultValue);zoom.setAttribute('aria-pressed','false');choose(0)};
choose(0);
</script></html>`;
writeFileSync(process.argv[2] || 'Paper-and-Pigment.html',html);

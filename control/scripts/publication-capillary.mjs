// Run from control with the optional sharp and opentype.js workers installed.
// The plate uses the actual outlines and compass from the existing ink study.
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { loadFace, fontFaceCss } from '../lib/graph/image-outcomes/fonts/font-shelf.js';
import { paperField } from '../lib/graph/publication/parchment.js';
import { settleInk } from '../lib/graph/publication/ink.js';
import { wickInk } from '../lib/graph/publication/capillary.js';
import { tideBook } from '../lib/graph/publication/tide-book.js';

const w = 400, h = 224;
const face = loadFace('im-fell');
function lettering(text, x, y, size) {
  return `<path fill="black" stroke="none" d="${face.getPath(text,x,y,size).toPathData(3)}"/>`;
}
const dial = tideBook.chapters[0].blocks[1].figure
  .replace('<svg ', '<svg x="133" y="6" width="320" height="164" ')
  .replace(/<text x="(\d+)" y="(\d+)">(.)<\/text>/g, (_, x, y, c) => lettering(c, +x - 8, +y, 21))
  .replace(/#fff\w{3}/g, 'white').replace(/#[a-f0-9]{6}/gi, 'black');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
<rect width="100%" height="100%" fill="white"/>${dial}
${lettering('Bell', 17, 126, 89)}
<path d="M21 178H379" stroke="black" stroke-width="2"/>
${lettering('Leave room for the return passage.', 22, 207, 20)}</svg>`;
const grey = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer();
const sheet = paperField({ ...tideBook.parchment, sizing: 0 }, { fibres: true });
const bytes = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
function crop(key, channels = 1) {
  const data = sheet[key], out = channels === 3 ? new Uint8Array(w * h * channels) : new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const start = ((y + 192) * sheet.w + 24) * channels;
    out.set(data.subarray(start, start + w * channels), y * w * channels);
  }
  return bytes(out);
}
const controls = [['Wetness',80],['Sizing',25],['Binder',18],['Exposure',45]];
const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Capillary action · The Drowned Bell</title>
<style>
${fontFaceCss('im-fell',['regular'])}
*{box-sizing:border-box}
body{max-width:1180px;margin:auto;padding:4vh 4vw;background:#201b18;color:#f2e4c9;font:17px/1.4 Georgia,serif}
header,section,nav,footer,.grid{display:flex;justify-content:space-between;align-items:center;gap:18px}
h1,strong{font:400 clamp(32px,4vw,54px) 'IM Fell English',Georgia,serif;margin:6px 0}
small,button,figcaption,output{font:12px/1.5 monospace;letter-spacing:.08em;color:#eabd89;text-transform:uppercase}
button{border:1px solid #8e6a4c;background:none;padding:8px 12px;border-radius:3px;cursor:pointer}
button:hover,button[aria-pressed=true]{background:#eabd89;color:#201b18}
figure{margin:0;min-width:0;flex:1}figcaption{margin:12px 0 8px}
canvas{display:block;width:100%;box-shadow:0 4px 13px #0005;background:#efdfbf}
.grid{margin-top:20px;flex-wrap:wrap}.grid>*{width:22%}output{float:right;font-size:15px}
input{display:block;width:100%;margin:9px 0 0;accent-color:#dca46e}
.results{border-block:1px solid #594638;padding:16px 0}strong{font-size:30px;display:block;margin:0}
footer{margin-top:16px}p{margin:0;max-width:76ch;color:#e1d2b9}
@media(max-width:720px){body{padding:16px}header,section,footer{flex-direction:column;align-items:stretch;gap:8px}
nav{justify-content:start;gap:6px;flex-wrap:wrap}button{padding:6px}.grid>*{width:45%}small,button{font-size:11px}strong{font-size:24px}}
</style>
<header><div><small>The Drowned Bell &nbsp; / &nbsp; Ink study II</small><h1>Capillary action</h1></div>
<nav><button id="uniform" aria-pressed="false">Uniform flow</button><button id="zoom" aria-pressed="false">2× detail</button><button id="show" aria-pressed="false">Show spread</button><button id="reset">Reset</button></nav></header>
<section><figure><figcaption id="left">I &nbsp; Absorption only</figcaption><canvas width="400" height="224"></canvas></figure>
<figure><figcaption id="caption">II &nbsp; Flow through the grain</figcaption><canvas width="400" height="224"></canvas></figure></section>
<div class="grid">${controls.map(([name,value])=>`<label>${name}<output></output><input type="range" aria-label="${name}" value="${value}"></label>`).join('')}</div>
<div class="grid results">${['Outside strokes','Absorbed','After exposure','Mass balance'].map(name=>`<div><small>${name}</small><strong></strong></div>`).join('')}</div>
<footer><p id="help"></p><small>Seed 38 · Load 0.85</small></footer>
<script>
${wickInk.toString()}
${settleInk.toString()}
const w=400,h=224;
const decode = s => Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const floats = s => new Float32Array(decode(s).buffer);
const paper=decode('${crop('rgb',3)}');
const pores=floats('${crop('capacity')}'), damage=floats('${crop('damage')}');
const alongX=floats('${crop('alongX')}'), alongY=floats('${crop('alongY')}');
const coverage=Float32Array.from(decode('${bytes(grey)}'), v => (255-v)/255);
const fields=[...document.querySelectorAll('input')], panels=[...document.querySelectorAll('canvas')];
const el=id=>document.getElementById(id);
const active=id=>el(id).getAttribute('aria-pressed')==='true';
const sum=a=>a.reduce((s,x)=>s+x,0);
const percent=x=>(100*x).toFixed(2)+'%';
function paint(panel,opacity,spread){
  const ctx=panel.getContext('2d'), pixels=ctx.createImageData(w,h);
  for(let j=0;j<w*h;j++){
    const x=j%w,y=Math.floor(j/w);
    const i=active('zoom')?(Math.floor(y/2)+47)*w+Math.floor(x/2)+104:j;
    const escaped=spread && coverage[i]===0;
    const color=escaped?[179,39,7]:[45,25,14];
    const a=escaped?Math.min(1,opacity[i]*4):opacity[i]*(spread ? .36 : 1);
    for(let c=0;c<3;c++) pixels.data[4*j+c]=paper[i*3+c]*(1-a)+color[c]*a;
    pixels.data[4*j+3]=255;
  }
  ctx.putImageData(pixels,0,0);
}
function draw(){
  const [wetness,sizing,binder,exposure]=fields.map(f=>{
    f.previousElementSibling.value=(f.value/100).toFixed(2);
    return f.value/100;
  });
  const sheet={w,h,damage,alongX,alongY,capacity:pores.map(v=>v*(1-sizing))};
  const ink={load:.85,binder,exposure};
  const base=active('uniform')?wickInk(sheet,coverage,ink,{wetness,uniform:true}):null;
  const control=settleInk(sheet,ink,base?base.mass:coverage.map(v=>v*ink.load));
  const wet=wickInk(sheet,coverage,ink,{wetness});
  const dried=settleInk(sheet,ink,wet.mass);
  paint(panels[0],control.opacity,base && active('show'));
  el('left').textContent=base?'I   Uniform flow · '+percent(base.outside/base.initial)+' outside':'I   Absorption only';
  paint(panels[1],dried.opacity,active('show'));
  el('caption').textContent=active('show')?'II   Outside the original marks · 4× contrast':'II   Flow through the grain';
  el('help').textContent=active('show')?
    'Red marks show pigment on previously blank paper. Contrast is amplified for inspection. Measurements use the unaltered deposit.':
    base?'The left plate uses the mean transfer rate in every direction. Both plates keep the original grain for absorption and fading. Figures below the plates measure the right sample.':
    'Raise wetness to let pigment travel. Sizing seals pores and binder slows flow. Outside strokes and absorbed are fractions of the initial deposit before fading. Mass balance checks conservation during flow.';
  if(base){
    // Half the L1 distance is the minimum fraction of the load that
    // would have to change cells to turn one distribution into the other.
    const moved=wet.mass.reduce((s,v,i)=>s+Math.abs(v-base.mass[i]),0)/(2*wet.initial);
    el('help').textContent+=' Matching the two deposits would require moving '+percent(moved)+' of the load between cells.';
  }
  const numbers=[wet.outside,sum(dried.absorbed),sum(dried.surviving),wet.total];
  document.querySelectorAll('strong').forEach((node,i)=>node.textContent=percent(numbers[i]/wet.initial));
}
let frame;
fields.forEach(f=>f.oninput=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)});
for(const id of ['zoom','show','uniform']) el(id).onclick=()=>{el(id).setAttribute('aria-pressed',String(!active(id)));draw()};
el('reset').onclick=()=>{
  fields.forEach(f=>f.value=f.defaultValue);
  for(const id of ['zoom','show','uniform']) el(id).setAttribute('aria-pressed','false');
  draw();
};
draw();
</script></html>`;
writeFileSync(process.argv[2] || 'Capillary-Study.html', html);

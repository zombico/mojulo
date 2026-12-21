// From control: node scripts/publication-ink.mjs Ink-Study.html
// Only the study recalculates the mask at runtime. Books carry the finished bake.
import { writeFileSync } from 'node:fs';
import { paperField } from '../lib/graph/publication/parchment.js';
import { settleInk } from '../lib/graph/publication/ink.js';
import { tideBook } from '../lib/graph/publication/tide-book.js';
import { pressCss } from '../lib/graph/book/book-press.js';
import { readBookStyle } from '../lib/graph/book/book-style.js';

const sheet = paperField({ ...tideBook.parchment, sizing: 0 });
const bytes = a => Buffer.from(a.buffer).toString('base64');
const controls = [['Exposure', 67], ['Sizing', 25], ['Binder', 35], ['Load', 85]];
const mark = `<div class="marks"><h1>Bell</h1>${tideBook.chapters[0].blocks[1].figure}
<div class="line"></div><i>Leave room for the return passage.</i></div>`;
const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ink on parchment · The Drowned Bell</title>
<style>${pressCss(readBookStyle('tome'), 'The Drowned Bell')}
html{background:#201c19;color-scheme:dark;--rust:#edb686;--stock:${sheet.url}}
body{max-width:1100px;margin:0 auto;color:#f2e7d0;padding:4vh 4vw;font:17px/1.35 var(--text)}
header,footer,.proofs,.controls,.metrics{display:flex;justify-content:space-between;gap:16px}
header{align-items:center;margin:0 0 18px}small,figcaption,button,.metrics span{font:12px var(--mono);letter-spacing:.09em;text-transform:uppercase;color:var(--rust)}
header h1{color:inherit;font-size:clamp(32px,4vw,52px);margin-top:6px}
button{cursor:pointer;background:none;border:1px solid #937456;border-radius:3px;padding:10px}
figure{margin:0;flex:1;min-width:0}figcaption{margin:0 0 9px;text-align:left}
.sheet{background:var(--stock) center/200% 380%;overflow:hidden;container-type:inline-size;aspect-ratio:224/160;box-shadow:0 5px 12px #0004}
.marks{width:100%;height:100%;color:#321b0e;position:relative;overflow:hidden;mix-blend-mode:multiply}
.marks h1{position:absolute;font:normal 26cqw/1 var(--display);top:17%;left:5%;color:#321b0e}
.marks svg{position:absolute;height:62%;width:auto;top:4%;left:30%;max-width:none}
.line{position:absolute;top:71%;left:6%;right:6%;height:1.5%;background:#863821;border-top:1px solid #41200d}
.marks i{position:absolute;bottom:8%;left:6%;font-size:5.5cqw}
.controls,.metrics{margin:22px 0;flex-wrap:wrap}
label,.metrics div{width:22%}output{float:right;color:var(--rust);font:16px var(--mono)}
input{display:block;width:100%;accent-color:#d79c6a;margin:10px 0 0}
.metrics{padding:18px 0;border-block:1px solid #57483a}
.metrics b{display:block;font:normal 30px var(--display);margin-top:4px}
p{text-align:left;max-width:70ch;margin:0}footer small{white-space:nowrap}
@media(max-width:650px){.proofs,footer{flex-direction:column}label,.metrics div{width:46%}body{padding:18px}header small{letter-spacing:0}button{padding:6px}}
</style>
<header><div><small>The Drowned Bell &nbsp; / &nbsp; Printer’s proof</small><h1>Ink on parchment</h1></div><button type="button">Reset</button></header>
<div class="proofs">${['I &nbsp; Uniform fade · matched mean','II &nbsp; Pigment in the grain'].map(label => `<figure><figcaption>${label}</figcaption><div class="sheet">${mark}</div></figure>`).join('')}</div>
<form class="controls">${controls.map(([name,value])=>`<label>${name}<output></output><input aria-label="${name}" type="range" min="${name==='Load'?1:0}" max="100" value="${value}"></label>`).join('')}</form>
<div class="metrics">${['Absorbed at first','Pigment remaining','Mean opacity','Opacity · P10–90'].map(name=>`<div><span>${name}</span><b></b></div>`).join('')}</div>
<footer><p>Raise exposure to see where the grain holds ink. Sizing seals the paper. Binder slows absorption and protects surface pigment. Load sets the initial amount. Both proofs use the same paper and marks. The figures describe a full wash over the sheet, before letter shapes are applied.</p><small>Seed 38 · Wear 0.80</small></footer>
<script>
${settleInk.toString()}
const unpack = s => new Float32Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
const pores = unpack('${bytes(sheet.capacity)}'), damage = unpack('${bytes(sheet.damage)}');
const form = document.querySelector('form'), fields = [...form.querySelectorAll('input')];
const [flat, grain] = document.querySelectorAll('.marks');
const canvas = document.createElement('canvas');
canvas.width = 224; canvas.height = 160;
const ctx = canvas.getContext('2d'), pixels = ctx.createImageData(224,160);
const mean = a => a.reduce((x,y)=>x+y,0)/a.length;
const percent = v => (100*v).toFixed(1)+'%';
function draw(){
  const [exposure,sizing,binder,load] = fields.map(field => {
    field.previousElementSibling.value = (field.value/100).toFixed(2);
    return field.value/100;
  });
  const capacity = pores.map(v => v*(1-sizing));
  const { absorbed, surviving, opacity } = settleInk({capacity,damage},{load,binder,exposure});
  let total = 0;
  for(let y=0;y<160;y++) for(let x=0;x<224;x++){
    const a = opacity[(y+224)*448+x+112];
    pixels.data[4*(224*y+x)+3] = Math.round(255*a);
    total += a;
  }
  flat.style.opacity = total/(224*160);
  ctx.putImageData(pixels,0,0);
  grain.style.mask = 'url('+canvas.toDataURL()+') center / 100% 100%';
  opacity.sort();
  const values = [percent(mean(absorbed)/load),percent(mean(surviving)/load),percent(mean(opacity)),
    percent(opacity[Math.floor(opacity.length*.1)])+' – '+percent(opacity[Math.floor(opacity.length*.9)])];
  document.querySelectorAll('.metrics b').forEach((b,i)=>b.textContent=values[i]);
}
let frame;
form.oninput = () => { cancelAnimationFrame(frame); frame=requestAnimationFrame(draw); };
document.querySelector('button').onclick = () => { form.reset(); draw(); };
draw();
</script></html>`;
writeFileSync(process.argv[2] || 'Ink-Study.html', html);

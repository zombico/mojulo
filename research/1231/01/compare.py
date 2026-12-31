"""Build the standalone evidence viewer from unmodified browser captures."""
from pathlib import Path
import sys, json, base64
here=Path(__file__).resolve().parent
frames=Path(sys.argv[1])
stats=json.loads((here/'clock.json').read_text())
images=['data:image/png;base64,'+base64.b64encode((frames/f'{x}.png').read_bytes()).decode()
        for x in ['amber','blue','later','repeat']]
template="""<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>1231 · The Return to Form</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#111618;color:#efeee6;font:16px/1.5 system-ui,sans-serif}
main{max-width:1240px;margin:auto;padding:4vw}header{display:flex;justify-content:space-between;gap:1em;color:#efbd7f;font-size:12px;letter-spacing:.15em;text-transform:uppercase}
h1{font:400 clamp(36px,5vw,68px)/1.04 Georgia,serif;margin:24px 0 12px}p{margin:0 0 22px;color:#bec7c8;max-width:70ch}
article{display:grid;gap:26px;grid-template-columns:minmax(0,840px) minmax(220px,1fr);align-items:start}
canvas{width:100%;height:auto;display:block;background:#252a2d}aside{border-top:1px solid #625f53;padding-top:12px}button{color:inherit;border:1px solid #505757;border-radius:6px;background:transparent;text-align:left;width:100%;padding:.75em;margin:4px 0;font:inherit;cursor:pointer}
button[aria-pressed=true]{color:#111618;background:#efbd7f;border-color:#efbd7f}strong{display:block;color:#efbd7f;font-size:32px;font-weight:500;font-variant-numeric:tabular-nums}label{display:flex;gap:.6em;align-items:center;flex-wrap:wrap}
input{accent-color:#efbd7f;min-width:0}input[type=range]{flex:1}footer{padding-top:20px;border-top:1px solid #424849;margin-top:24px;color:#bac7c8;font-size:14px}section label{margin-top:12px}aside p{font-size:14px;margin-top:6px}
@media(max-width:800px){article{grid-template-columns:1fr}aside{padding-top:6px}header{letter-spacing:.06em}}
</style>
<main><header><b>Mojulo 4.0 / 1231</b><span>01 of 09 · F07C control</span></header>
<h1>The Return to Form</h1>
<p>Does changing the torch change the room? Move the divider over the flame and the surrounding stone. Each view comes from the same saved chamber.</p>
<article><section><canvas id="canvas" width="840" height="585" aria-label="Workshop render comparison"></canvas>
<label>Amber<input id="split" aria-label="Comparison divider" type="range" min="0" max="840" value="225"><span id="right">Blue</span></label>
<label><input type="checkbox" id="mask"> Highlight every pixel that crossed the threshold</label></section>
<aside><button aria-pressed="true">Amber vs blue</button><button aria-pressed="false">Same lamp, one second later</button><button aria-pressed="false">Same lamp, same instant</button>
<strong id="count"></strong><p id="detail"></p><p id="caption"></p></aside></article>
<footer>Original workshop operator control · 840 × 585 · A change counts when any red, green or blue channel differs by more than 12 of 255. The edit and repeat use a shader time of 500 ms. The two lamp colors produced the same neutral lighting coefficients. These controls are separate from the ten original creator visits, where two saw a first image and none saw a revision.</footer>
</main>
<script>
const imgs=IMAGES.map(src=>{const im=new Image(); im.src=src;return im});
const expected=STATS;
const el=id=>document.getElementById(id), ctx=el('canvas').getContext('2d',{willReadFrequently:true});
let mode=0, diff, ready=false;
function draw(){
 if(!ready)return;
 const x=Number(el('split').value);
 if(el('mask').checked){ctx.putImageData(diff,0,0);return}
 ctx.drawImage(imgs[mode+1],0,0);
 if(x)ctx.drawImage(imgs[0],0,0,x,585,0,0,x,585);
 if(x&&x<840){ctx.fillStyle='#f5c27b';ctx.fillRect(x,0,2,585)}
}
function change(n){
 mode=n;
 document.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
 el('right').textContent=['Blue','Later','Repeat'][mode];
 el('caption').textContent=['The flame changes color. Look at the stone beside it. The room solver kept the same neutral key.','The flame moves even when the recipe stays the same. Measuring at different times can make an edit look more consequential.','Reopening the same export at the same shader time gives a control for capture noise.'][mode];
 if(!ready)return;
 const pixels=i=>{ctx.drawImage(imgs[i],0,0);return ctx.getImageData(0,0,840,585)};
 diff=pixels(0);const a=diff.data,b=pixels(mode+1).data;let total=0;
 for(let i=0;i<a.length;i+=4){
 const hot=Math.max(...[0,1,2].map(j=>Math.abs(a[i+j]-b[i+j])))>12;
 if(hot){total++;a[i]=255;a[i+1]=182;a[i+2]=57}
 else{a[i]*=.21;a[i+1]*=.23;a[i+2]*=.25}
 }
 el('count').textContent=total.toLocaleString('en')+' px';
 el('detail').textContent=(total*100/(840*585)).toFixed(2)+'% of the frame changed.'+(total!==expected[n]?' Your browser decoded different pixel values.':'');
 draw()
}
el('split').oninput=draw;el('mask').onchange=()=>{el('split').disabled=el('mask').checked;draw()};
document.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>change(i));
Promise.all(imgs.map(i=>i.decode())).then(()=>{ready=true;change(mode)});
</script></html>"""
Path(sys.argv[2]).write_text(template.replace('IMAGES',json.dumps(images)).replace('STATS',json.dumps(
    [stats[k]['over12'] for k in ['edit','oneSecondLater','repeat']])))

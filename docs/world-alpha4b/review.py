from pathlib import Path
import base64,json
frames={p.stem:'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode()
        for v in ('first','final','tight','flat','free') for p in Path('.').glob(v+'-*-?.webp')}
assert len(frames)==45
Path('Bellwater-Vigil.html').write_text('''<!doctype html><html lang=en><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1"><title>Bellwater · A light left on</title>
<style>
*{box-sizing:border-box}body{background:#101724;color:#ece3d4;font:15px/1.5 system-ui;margin:3vh auto;padding:0 4%;max-width:1320px}
header,nav,footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
small{font:12px monospace;letter-spacing:2px;color:#e9ba82}h1{font:normal clamp(29px,4vw,52px) Georgia;margin:5px 0}
p{color:#b6c3d7;margin:8px 0 15px}button,select{background:#1b2638;color:inherit;border:1px solid #38435a;padding:8px 11px;border-radius:5px;font:inherit;cursor:pointer}
button[aria-pressed=true],button:hover,select:hover{border-color:#f7ca90;color:#f7ca90}
article{display:grid;grid-template-columns:repeat(3,1fr);gap:1%;margin:12px 0}
article button{padding:0 0 6px;overflow:hidden;font:18px Georgia}img{display:block;width:100%;aspect-ratio:16/9}
article img{margin-bottom:8px}main{overflow:hidden;cursor:zoom-in;max-width:960px;margin:auto}
main.zoom img{transform:scale(2.5);cursor:zoom-out}footer{margin:12px auto;max-width:960px;color:#b6c3d7}
@media(max-width:660px){body{font-size:13px}article button{font-size:14px}select{max-width:95vw}}
</style>
<header><div><small>MOJULO　 /　 BELLWATER　 04B</small><h1>A light left on</h1></div>
<select aria-label="Treatment" id=treatment><option value=final>Refined · 8 units</option><option value=first>First proposal</option><option value=tight>Refined · 5 units</option><option value=flat>Without added grain</option><option value=free>Without coarse guidance</option></select></header>
<p>A boat is missing. The market refuses to close. The town falls silent at the signal. The water carries the answer home.</p>
<nav><div id=views></div><button id=compare>Hold for first proposal</button></nav>
<article></article><main tabindex=0 aria-label="Zoom image"><img id=hero alt=""></main>
<footer><span id=caption></span><span>← → Step through time · Click to magnify</span></footer>
<script>
const frames='''+json.dumps(frames)+''';
const $=q=>document.querySelector(q), names=['The vigil','The signal','The answer'],cams=['market','span','cut'];
let moment=0,view=0,held=false;
function buttons(el,labels,fn){
 return labels.map((x,i)=>{let b=document.createElement('button');b.innerHTML=x;b.onclick=()=>{fn(i);show()};$(el).append(b);return b})
}
const views=buttons('#views',['Story','Market','Span','Cut'],i=>view=i)
const strip=buttons('article',names.map(x=>'<img alt="">'+x),i=>moment=i)
function show(){
 const v=held?'first':$('#treatment').value,cam=i=>cams[view?view-1:i]
 views.forEach((b,i)=>b.setAttribute('aria-pressed',view===i))
 strip.forEach((b,i)=>{b.setAttribute('aria-pressed',i===moment);b.firstChild.src=frames[v+'-'+cam(i)+'-'+i]})
 $('#hero').src=strip[moment].firstChild.src
 $('#caption').textContent=$('#hero').alt=names[moment]+' · '+cam(moment)+' · '+(held?'First proposal':$('#treatment').selectedOptions[0].text)
}
$('#treatment').onchange=show
const compare=$('#compare')
compare.style.touchAction='none'
compare.onpointerdown=e=>{compare.setPointerCapture(e.pointerId);held=true;show()}
compare.onlostpointercapture=()=>{held=false;show()}
onkeydown=e=>{if(e.target.tagName==='SELECT')return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){moment=(moment+(e.key==='ArrowLeft'?2:1))%3;show()}
 if(e.key===' '&&e.target===compare){held=true;show()}
 if(e.key==='Enter'&&e.target===$('main'))$('main').classList.toggle('zoom')
}
onkeyup=()=>{if(held){held=false;show()}}
$('main').onclick=e=>{let r=e.currentTarget.getBoundingClientRect();$('#hero').style.transformOrigin=(e.clientX-r.left)+'px '+(e.clientY-r.top)+'px';e.currentTarget.classList.toggle('zoom')}
show()
</script></html>''')

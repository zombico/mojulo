"""Assemble actual full-size captures. No engine, network or generated images."""
import base64,json,sys
from pathlib import Path
root=Path(sys.argv[1])
def read(k):
    return json.loads((root/(k+'.json')).read_text())
o=read('offline')
frames={k:'data:image/png;base64,'+base64.b64encode((root/(k+'.png')).read_bytes()).decode()
        for k in ['initial','moved','studio','original','finished','blue','second','reopened']}
html="""<!doctype html><html lang=en><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1">
<title>The Inhabited Workshop · Mojulo</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#161716;color:#f4e9d8;font:16px/1.52 system-ui,sans-serif}main{max-width:1200px;margin:auto;padding:3vw}
small,h2,.meta{font:12px/1.5 ui-monospace,monospace;letter-spacing:.13em;text-transform:uppercase;color:#ffba78}
header{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #57534d;padding-bottom:12px}
h1{font:normal clamp(35px,5vw,70px)/1.1 Georgia,serif;letter-spacing:-.035em;margin:25px 0 10px}
p{max-width:720px;color:#c6c2ba;margin:6px 0 23px}nav{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:14px}
button{background:transparent;border:1px solid #595850;color:#f1e9d8;border-radius:6px;padding:10px 13px;font:inherit;cursor:pointer}
button:hover{border-color:#ffba78}button[aria-pressed=true]{background:#ffbf80;border-color:transparent;color:#271c10}
section{display:grid;grid-template-columns:minmax(0,840px) minmax(210px,1fr);gap:24px}
figure{margin:0;position:relative;aspect-ratio:840/585}img{width:100%;display:block}aside{border-top:1px solid #888075}
h3{margin:10px 0;font:normal 29px Georgia,serif}b{color:#fff7ea;font-weight:540}
aside div{border-top:1px solid #4c4d46;padding:13px 0;font-variant-numeric:tabular-nums}
aside p{font-size:15px}#pin{position:absolute;width:17px;height:17px;box-shadow:0 0 0 1px black;border:2px solid white;border-radius:50%;transform:translate(-50%,-50%)}
.swatch{display:inline-block;height:13px;width:13px;margin-right:7px;outline:1px solid #ccc9}
footer{margin-top:25px;border-top:1px solid #57534d;padding:16px 0;color:#a6a49b;font-size:14px}
@media(max-width:850px){main{padding:20px 14px}section{display:block}aside{margin-top:20px}button{font-size:14px}header small{font-size:10px}}
</style>
<main><header><small>Mojulo 4.0 &nbsp; / &nbsp; 1231 × 10</small><small>World Tree &nbsp; · &nbsp; Pixelizer</small></header>
<h1>The Inhabited Workshop</h1>
<p>Does the bench keep its identity when someone walks past it and the light changes? Follow one spot on its front edge through the exported world.</p>
<nav aria-label="Captured views"></nav><section><figure><img alt="Workshop captured from the installed player"><span id=pin></span></figure>
<aside aria-live=polite><h2 id=count></h2><h3 id=title></h3><p id=caption></p><div id=detail></div>
<div><small>Room fit</small><br><b>25 mm</b> from press to wall<br><b>985 mm</b> from press to bench</div>
<div><small>Playback</small><br>2 residents · 3 lighting choices<br>1 shared room · 0 AI calls</div></aside></section>
<footer>Offline Chromium · 840 × 585 · software WebGL 2. These are fixed-time captures. The separate player lets you inspect any visible surface and advance the turn. The camera widens when the residents enter.</footer>
</main><script>
const frames=FRAMES, data=OBS
const rows=[
 ['studio','Studio','The original room','The saved workshop from 09. The names oak and steel were already there. Both objects wore the same stone finish.'],
 ['original','Resident','The same recipe','The original placement, lamp settings and camera are preserved. The three objects can now report their separate identities.'],
 ['finished','Finishes','An explicit edit','Oak grain on the bench, steel on the press. The chest keeps the kit finish. The room, lamp positions and camera stay fixed.'],
 ['initial','Inhabited','Two residents','Ira and Tavi stand on either side of the workbench. The white ring marks the pixel being followed.'],
 ['moved','One turn','The wheel turns','Both residents advance six pose samples. The bench stays put.'],
 ['blue','Blue key','Light changes','The same triangle catches a new colour. The actors keep their pose without another upload of their geometry.'],
 ['second','Cool fill','The second lamp','The warm key returns. The second lamp now uses an explicit cyan cast. Compare this view with One turn.'],
 ['reopened','Reopened','From the saved file','The blue version was saved and opened in a fresh offline page. Compare this view with Blue key.']]
const $=s=>document.querySelector(s)
function show(i){
 const [k,label,title,caption]=rows[i]
 $('img').src=frames[k]
 $('#title').textContent=title
 $('#caption').textContent=caption
 $('#count').textContent='0'+(i+1)+' / 08    ·    '+label
 document.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 const hit=({initial:data.pixels.oak,moved:data.bench[0],blue:data.bench[1],reopened:data.bench[2]})[k]
 $('#pin').hidden=!hit
 if(hit){
   $('#pin').style.left=(hit.x+.5)/8.4+'%'
   $('#pin').style.top=(hit.y+.5)/5.85+'%'
   const rgb=hit.rgba.slice(0,3).join(', ')
   $('#detail').innerHTML='<small>Pixel '+hit.x+', '+hit.y+'</small><br>Quay / workshop / oak<br>Face '+hit.face+' · '+hit.cca.prop.kind+'<br><i class=swatch style="background:rgb('+rgb+')"></i>RGB '+rgb+
    (k==='reopened'?'<br>'+data.restored.changed+' pixels differ from Blue key':'')
 }else{
   const d=({original:data.preservation,finished:data.finishes,second:data.fill})[k]
   $('#detail').textContent=d?d.changed.toLocaleString('en')+' pixels changed vs '+({original:'Studio',finished:'Resident',second:'One turn'})[k]+'. Largest channel change '+d.maxChannel+'/255.':'Workshop · 6 × 6 m · 3.5 m high'
 }
}
rows.forEach((row,i)=>{const b=document.createElement('button');b.textContent=row[1];b.onclick=()=>show(i);$('nav').append(b)})
show(3)
</script></html>"""
Path(sys.argv[2]).write_text(html.replace('OBS',json.dumps(o)).replace('FRAMES',json.dumps(frames)))

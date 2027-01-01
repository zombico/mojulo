"""Package six actual browser captures with their measured results. No external assets."""
from pathlib import Path
from PIL import Image
import base64,sys,json,hashlib
root,out=map(Path,sys.argv[1:])
read=lambda f:json.loads((root/(f+'.json')).read_text())
hits=read('hits')
browser=read('browser')
frames=['ready','coil','raise','strike','reopened','continued']
def picture(k):return (root/(k+'.png')).read_bytes()
def rgb(k):return Image.open(root/(k+'.png')).convert('RGB')
assert rgb('ready').size==(840,585)
assert rgb('probe').tobytes()==rgb('ready').tobytes()
for h in hits:assert list(rgb('ready').getpixel((h['x'],h['y'])))==h['rgba'][:3]
for a,b in [('coil','reopened'),('raise','continued')]:
    assert rgb(a).tobytes()==rgb(b).tobytes()
assert not browser['errors']
assert browser['comparisons']['turn']['changed']==21723
assert (root/'player.html').stat().st_size==read('native')['bytes']==8026636
digest=lambda data:hashlib.sha256(data).hexdigest()
print('player',digest((root/'player.html').read_bytes()))
data=dict(images=['data:image/png;base64,'+base64.b64encode(picture(k)).decode() for k in frames],
          hashes=[digest(picture(k)) for k in frames],hits=hits)
out.write_text('''<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>The Inheritance of Life · Mojulo 1231 / 17</title>
<style>
*{box-sizing:border-box}body{background:#121619;color:#f2eee5;font:16px/1.52 system-ui;margin:0}main{max-width:1230px;margin:auto;padding:28px 4vw 54px}
header,.bar,nav,.chips{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
header,small,.bar,code{font:12px/1.5 ui-monospace,monospace;letter-spacing:.055em}
header,small{color:#efc483;text-transform:uppercase}header,footer{border-bottom:1px solid #404749;padding-bottom:16px}
h1,h2{font:normal clamp(36px,5.1vw,72px)/1.05 Georgia,serif;letter-spacing:-.03em;margin:26px 0 12px}h2{font-size:32px;margin:7px 0 14px}
p{color:#bec6c8;margin:0 0 20px}article{display:grid;grid-template-columns:minmax(0,2fr) minmax(280px,1fr);gap:32px;margin:25px 0}
section{min-width:0}figure{position:relative;margin:0}img{display:block;width:100%;aspect-ratio:840/585}
button{background:#242c31;border:1px solid #49545b;border-radius:5px;color:inherit;padding:10px 13px;font:inherit;cursor:pointer}
button:hover{border-color:#ecc58f}button[aria-pressed=true]{color:#121619;background:#efcc98;border-color:transparent}nav{margin-top:10px;gap:5px}
nav button{flex:1;font-size:14px;padding:10px 4px}.bar{padding:11px 0;color:#a5bbb9}
.mark{position:absolute;border:2px solid white;border-radius:50%;width:23px;height:23px;transform:translate(-50%,-50%);padding:0;background:#12161977;box-shadow:0 0 0 2px #1119}
.mark[aria-pressed=true]{background:transparent;border:3px solid #ffc46a;outline:2px solid #141414}
.chips{justify-content:start;margin:12px 0}.chips button{font-size:14px}
#trace{background:#20282c;border-left:3px solid #dfb57d;padding:14px;line-height:1.7;min-height:113px}
code{display:block;overflow-wrap:anywhere;color:#cbd7d9}i{display:inline-block;height:13px;width:13px;margin-right:5px;border:1px solid white}
footer{border-top:1px solid #404749;padding:22px 0 0;display:grid;grid-template-columns:1fr 1fr;gap:26px;font-size:15px}
strong{color:#fff}#replay{font-size:14px;margin-top:6px}#replay:disabled{opacity:.48;cursor:default}
@media(max-width:790px){article,footer{grid-template-columns:1fr;gap:18px}main{padding-top:18px}.bar{font-size:11px}}
</style>
<main><header><span>Mojulo &nbsp; / &nbsp; 1231 × 17</span><span>Quay &nbsp; · &nbsp; Offline replay</span></header>
<h1>The Inheritance of Life</h1>
<p>Two creators made a workshop and a mage separately. Can the same person carry a skill through a save?</p>
<article><section>
<figure><img alt="Iva with a sword in the workshop" id=shot><div id=marks></div></figure>
<nav aria-label="Recorded turns"><button>Ready</button><button>Coil</button><button>Raise</button><button>Strike</button></nav>
<div class=bar><span id=clock></span><span id=mode></span></div>
<button id=replay>Show reopened capture</button><div class=bar id=hash></div></section>
<section><small id=turn></small><h2 id=title></h2><p id=story></p>
<small>Trace a pixel · Turn 0</small><div class=chips><button>Face</button><button>Robe</button><button>Sword</button></div>
<div id=trace aria-live=polite></div>
<p style="margin-top:14px">Each sampled color matched the screenshot and led back to Iva’s saved character. The three parts occupy different triangles.</p>
</section></article>
<footer><section><small>What survived</small><p><strong>21,723 pixels changed</strong> on the teaching turn. Of 491,400 pixels, zero differed on reopening and zero differed one turn later. Compare Coil and Raise above. The camera and lamp clock were held fixed in offline Chromium.</p>
<p>All 97 rig samples kept both feet planted. The sword stayed on the right hand. The listening expression used 21 facial controls.</p></section>
<section><small>What it took</small><p>I assigned the mage to Iva, moved and resized the press, fitted the robe and connected the drill to signals. The body uses its own face. Matching the separate portrait remains unverified.</p>
<p>The playable file is 8.03 MB. The 24-turn run needs no AI calls. The rig still updates on the CPU. This study measures continuity, with no speed claim.</p></section></footer></main>
<script>
const {images,hits,hashes}=DATA
const el=id=>document.getElementById(id),nav=[...document.querySelectorAll('nav button')],chips=[...document.querySelectorAll('.chips button')]
let index=0,again=false,part=0
const titles=['On the workshop floor','Ren teaches signals','The blade rises','The drill follows through']
const stories=['Without the skill, waiting leaves Iva at rest. Choose a part below to inspect one of three recorded clicks.',
'Iva now knows signals and can walk to the Tower. The browser saved this moment. Switch captures to compare the reopened page.',
'Waiting once advances the drill. The saved run reaches this same pose on its next turn. Switch captures to check the result.',
'A second wait carries the sword forward. The capability unlocks a timed drill. There is no opponent or damage calculation.']
function select(i,r=false){
 index=i;again=r;const k=r?i+3:i
 el('shot').src=images[k];el('turn').textContent='Turn 0'+i+'   /   '+(24-i)+' gas left'
 el('title').textContent=titles[i];el('story').textContent=stories[i]
 el('clock').textContent='840 × 585   /   Sample '+4*i
 el('mode').textContent=r?'Reopened run':'Uninterrupted run'
 el('hash').textContent='PNG SHA-256   '+hashes[k].slice(0,18)+'…'
 el('replay').disabled=i===0||i===3
 el('replay').textContent=el('replay').disabled?'Replay available on Coil and Raise':r?'Show uninterrupted capture':'Show reopened capture'
 nav.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 el('marks').hidden=i!==0
 show(part)
}
function show(i){
 part=i;const h=hits[i],rgb=h.rgba.slice(0,3).join(', ')
 chips.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 document.querySelectorAll('.mark').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 el('trace').innerHTML='<strong>Iva · '+h.material+'</strong><code>'+h.owner.key.join(' / ')+'</code><code><i style="background:rgb('+rgb+')"></i>('+h.x+', '+h.y+') · RGB '+rgb+'</code><code>CCA '+h.cca.address+' · Triangle '+h.face+'</code>'
}
hits.forEach((h,j)=>{
 const b=document.createElement('button');b.className='mark';b.setAttribute('aria-label','Probe '+h.material)
 b.style.left=h.x/8.4+'%';b.style.top=h.y/5.85+'%';el('marks').append(b)
 chips[j].onclick=b.onclick=()=>{part=j;select(0)}
})
nav.forEach((b,i)=>b.onclick=()=>select(i))
el('replay').onclick=()=>select(index,!again)
select(0)
</script></html>'''.replace('=DATA','= '+json.dumps(data)))

import json
from pathlib import Path
rows=json.loads(Path('results.json').read_text())
for r in rows:
 if r['i'] in 'edij':
  t='mnop'['edij'.index(r['i'])]
  r['ticket']=json.loads(Path(t,'ticket.json').read_text())
  assert r['ticket']['owner']==('Iva' if r['k']=='A' else None)
  for key,n in [('basis',40),('action',25)]:assert len(r['ticket'][key].split())<=n
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Gravity 23 · The midnight desk</title><style>
*{box-sizing:border-box}body{margin:0;background:#101b27;color:#f7ecd8;font:15px/1.48 system-ui}main{max-width:1170px;margin:auto;padding:25px}header,.line,.pair{display:flex;align-items:center;justify-content:space-between;gap:12px}
header{position:relative;background:#0b1725;overflow:hidden;padding:28px;border-radius:8px;min-height:185px}canvas{position:absolute;width:61%;right:0;top:0;height:100%;object-fit:cover;object-position:50% 53%;mask-image:linear-gradient(90deg,transparent,black 29%)}header div{position:relative;width:47%}
h1,h2{font:normal 42px Georgia;margin:8px 0}h2{font-size:24px}small{color:#ffcc88;font:bold 11px system-ui;text-transform:uppercase;letter-spacing:1.6px}p{margin:5px 0 12px;color:#c8d6e0}header p{margin:0}nav{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin:17px 0}
button{font:inherit;font-size:14px;cursor:pointer;color:#c3d7e6;background:#1d2d3f;border:1px solid #35495b;border-radius:6px;padding:9px 6px}button:hover{border-color:#e0ad68}button[aria-pressed=true]{color:#101a27;background:#f7ca87}.pair{gap:5px}.pair button{padding:5px 12px}.cols{display:grid;grid-template-columns:1fr 1.1fr;gap:30px}#paper{white-space:pre-line;background:#f2e8d4;color:#353530;padding:17px 19px;font:17px/1.52 Georgia;border-radius:4px;margin:10px 0 18px}#grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0}#grid div{padding:10px;background:#1d2c3c;border-radius:5px;font-weight:550}span,footer{color:#a8bdcd;font:13px/1.45 system-ui;display:block}#grid .yes{color:#8de0c7}#grid .no{color:#c0c7d0}#shot{font:21px/1.42 Georgia;color:#fff0d9;margin:12px 0}#dawn{padding:14px 0;border-top:1px solid #3a5060}#dawn p{color:#f0debf}footer{border-top:1px solid #344658;margin-top:15px;padding-top:11px}
@media(max-width:780px){main{padding:14px}.cols{grid-template-columns:1fr;gap:14px}nav{grid-template-columns:repeat(3,1fr)}header{padding:15px;align-items:start;min-height:240px}header div{width:100%}canvas{width:100%;height:130px;top:auto;bottom:0;mask-image:linear-gradient(transparent,black 32%)}h1{font-size:31px}header p{font-size:13px}#grid div{font-size:13px;padding:7px}.line{flex-wrap:wrap}}
</style><main><header><canvas width=1200 height=720></canvas><div><small>Mojulo　/　Gravity 23 × INDRA × Skandha</small><h1>The midnight desk</h1><p>Six ways to inherit a harbour. Which parts of Iva’s life can the next shift recover?</p></div></header>
<nav></nav><div class=cols><section><small>Inherited packet</small><div id=paper></div>
<small>Midnight decisions</small><div id=grid></div><p id=why></p></section>
<section><div class=line><small>Closing shot</small><div class=pair></div></div><p id=shot></p><small>Shift log</small><p id=log></p><div id=dawn></div></section></div>
<footer>12 midnight readers · 4 additional dawn readers · 24 December 2026<br>
The clock takes the difference between signed readings. Filing also requires an assignment and the keeper’s physical seal. The dawn readers received only a dusk register and the preceding closing shot. The shared header is an illustration outside the trial.</footer></main><script>
"""+Path('../gravity-15/plate.js').read_text()+"\nconst rows="+json.dumps(rows,ensure_ascii=False)+"""
draw(document.querySelector('canvas'),{boatX:480,boatY:510,homeX:900,reach:170,drop:75,moonX:681,moonY:254,houses:0,tower:0,ridge:70,birds:0,sky:'#0b1725',sea:'#1b3953',horizon:'#6a7a92',light:'#ffd492',texture:.3})
let j=4,b=0
const $=id=>document.getElementById(id)
const opts=['Full page','Relational seed','Signed slip','Objects only','Distributed','No records']
const why=['The phrase “her saffron scarf” settles a question the dawn shift will ask. The private promise is still unknown.','An offset recovers the second reading. The clock can run even though the private ritual is missing.','The imprint on paper cannot supply the brass seal. The slip also leaves the assignment open.','The two objects are visible. The register gives neither the keeper’s name nor the meaning of the scarf.','The rota connects the duty, both measurements and the seal. The notebook explains supper but never names the scarf’s owner.','The clock goes back unset. Both readers found a new action for the fisherman while leaving the past unresolved.']
opts.forEach((x,i)=>{let a=document.createElement('button');a.textContent=x;a.onclick=()=>{j=i;b=0;show()};document.querySelector('nav').append(a)})
function show(){
 const r=rows[j*2+b]
 document.querySelectorAll('nav button').forEach((a,i)=>a.setAttribute('aria-pressed',i===j))
 $('paper').textContent=r.packet;$('why').textContent=why[j]
 $('grid').innerHTML=[['Keeper',r.keeper],['West / east',r.west?r.west+' / '+r.east:null],['Dial',r.dial?r.dial+' marks':null],['Filing',r.file?'Filed':null],['Scarf',r.sign?'Supper':null],['Promise',r.promise]].map(([a,v])=>'<div class="'+(v?'yes':'no')+'"><span>'+a+'</span>'+(v||(a==='Filing'?'Withheld':'Unknown'))+'</div>').join('')
 const pair=document.querySelector('.pair');pair.replaceChildren()
 for(let n=0;n<2;n++){let btn=document.createElement('button');btn.textContent='Reader '+rows[j*2+n].i.toUpperCase();btn.setAttribute('aria-pressed',n===b);btn.onclick=()=>{b=n;show()};pair.append(btn)}
 $('shot').textContent=r.shot;$('log').textContent=r.log
 $('dawn').innerHTML=r.ticket?'<small>Dawn　/　Return the scarf</small><h2>'+(r.ticket.owner?'Owner recorded · Iva':'Owner unresolved')+'</h2><p>'+r.ticket.action+'</p><span>'+r.ticket.basis+'</span>':'<small>At dawn</small><p>The return ticket was tested on Full page and Distributed only.</p>'
}
show()</script></html>"""
Path('Gravity-23.html').write_text(html)

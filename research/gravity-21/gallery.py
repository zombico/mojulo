from pathlib import Path
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Gravity 21 · The last few strokes</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#101a22;color:#f7eee0;font:15px/1.5 system-ui}main{max-width:1160px;margin:auto;padding:3vw}header,.spread,.bar,.row{display:flex;gap:12px;align-items:center}header,.bar{justify-content:space-between}header{border-bottom:1px solid #40515a;padding-bottom:14px}small,b{color:#efbf81;letter-spacing:.12em;font-size:11px;text-transform:uppercase}h1,h2{font:normal 36px/1.1 Georgia;margin:10px 0}h2{font-size:25px}p{margin:9px 0 16px;color:#c3d1d8}.spread{align-items:start;gap:26px;margin-top:22px}aside{width:34%}article{flex:1;min-width:0}canvas{width:100%;display:block;margin:12px 0;border-radius:6px}button{cursor:pointer;background:#20313d;color:#e6edf1;border:1px solid #334753;padding:10px;border-radius:5px;font:inherit}button:hover{border-color:#f3cb94}button[aria-pressed=true]{background:#f4cf99;color:#17212b}#grid{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin:14px 0}#grid button{font-size:13px;padding:13px 1px}span{font-size:12px;color:#acc3d0}.gas{display:flex;gap:4px;margin:10px 0}.gas i{height:14px;flex:1;background:#394751;border-radius:2px}.gas .held{background:#efb676}.gas .used{background:#77beb7}footer{border-top:1px solid #40515a;padding-top:13px;margin-top:16px;color:#abc0c9;font-size:13px}#note{font:19px/1.45 Georgia;color:#eee5d7}#patch{overflow-wrap:anywhere} @media(max-width:760px){.spread{flex-direction:column}article,aside{width:100%}h1{font-size:28px}#grid button{padding:6px 1px}.spread{gap:8px}header{flex-wrap:wrap}.bar{flex-wrap:wrap}}
</style><main><header><small>Mojulo &nbsp; / &nbsp; Gravity 21 × INDRA × Zawarudo</small><span>Harbour studies &nbsp;·&nbsp; 24 December 2026</span></header>
<h1>The last few strokes</h1><p>Nine builders, eight gas each. At tick 2 a new reading settles what will reach the pier at tick 8.</p>
<div class=spread><aside><b>First forecast → revised forecast</b><div id=grid></div>
<span>Rows give the first forecast. Columns give the second. Loop needs a hand, load needs a clear deck, and still means neither reaches the pier.</span>
<h2 id=title></h2><div id=order></div><div class=gas id=gas></div><div id=counts></div>
<p id=detail></p></aside>
<article><div class=bar><div class=row><button id=first>First proof</button><button id=last>Delivery</button></div><span id=bits></span></div>
<canvas width=1200 height=720></canvas><small id=label></small><p id=note></p><span id=patch></span></article></div>
<footer>Gold reserves a service. Teal records permanent finish charges. Grey stays available. The picture shows the original instant with each order applied. Rail position and the mechanism are recorded separately from the artwork. Notes are the builders’ own. No builder bought the optional reading.</footer></main><script>
"""+Path('../gravity-15/plate.js').read_text()+"""
const data="""+Path('results.json').read_text()+"""
const el=id=>document.getElementById(id),nameOf={K:'Load',M:'Loop',N:'Still'},svc=o=>o.book[0]||'none',cost=o=>Object.keys(o.finish).length
let current='MN',phase=1
for(const a of 'KMN')for(const b of 'KMN'){
 const btn=document.createElement('button');btn.textContent=nameOf[a]+' → '+nameOf[b];btn.id=a+b;btn.onclick=()=>{current=a+b;show()};el('grid').append(btn)
}
function show(){
 const r=data.find(x=>x.k===current),v=phase?r.b:r.a,held=v.book.length*3,spent=cost(r.a)+(phase?cost(r.b):0),free=8-held-spent
 for(const x of data)el(x.k).setAttribute('aria-pressed',x.k===current)
 el('first').setAttribute('aria-pressed',!phase);el('last').setAttribute('aria-pressed',!!phase)
 el('title').textContent=({MN:'The hand goes home',KN:'The boards are free',NK:'A greeter steps aside',NM:'A hand is needed',KM:'From boards to hands',MK:'From hands to boards',KK:'Keep the deck clear',MM:'The catcher stays',NN:'The dog keeps watch'})[current]
 el('order').textContent='Booking · '+svc(r.a)+' → '+svc(r.b)
 el('gas').innerHTML=Array.from({length:8},(_,i)=>'<i class="'+(i<held?'held':i<held+spent?'used':'')+'"></i>').join('')
 el('counts').textContent=held+' held · '+spent+' spent · '+free+' free'
 el('detail').textContent=({MN:'One gas was free. Three new edits required at least two from the canceled booking.',KN:'One gas was free. Two new edits required at least one from the canceled booking.',NK:'The first crew member was there to greet the rower. That booking now pays for clear boards.',NM:'Four gas remained free. Three now pay for a catcher.',NN:'The builder left four gas unused after seeing the proof.'})[current]|| (current[0]===current[1]?'The booking held. One more finish adjustment followed the proof.':'Three gas moved between services. The finish stayed as filed.')
 const k=current[phase]
 el('bits').textContent='Tick '+phase*2+' · shunt '+Number(k!='K')+' · belt '+Number(k!='N')
 draw(document.querySelector('canvas'),phase?r.q:r.p)
 el('label').textContent='Builder '+r.id+' / '+(phase?'delivery':'first order')
 el('note').textContent=v.note;el('patch').textContent='Finish '+(phase?'patch':'order')+' · '+(Object.entries(v.finish).map(([k,v])=>k+' '+v).join(' · ')||'unchanged')
}
el('first').onclick=()=>{phase=0;show()};el('last').onclick=()=>{phase=1;show()};show()
</script></html>"""
Path('Gravity-21.html').write_text(html)

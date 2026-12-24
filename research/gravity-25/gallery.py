from pathlib import Path
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Gravity 25 · What earns the last 80 characters?</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0c1923;color:#f6ebd9;font:15px/1.47 system-ui}main{max-width:1180px;margin:auto;padding:25px}header{position:relative;background:#112534;overflow:hidden;padding:25px;border-radius:10px}canvas{position:absolute;right:0;top:0;width:54%;height:100%;object-fit:cover;object-position:50% 53%;mask-image:linear-gradient(90deg,transparent,black 42%)}header div{position:relative;width:60%}h1,h2{font:normal 37px/1.1 Georgia;margin:7px 0}h2{font-size:25px}p{margin:7px 0 10px;color:#c7d6e1}small{font:600 11px system-ui;letter-spacing:1.5px;text-transform:uppercase;color:#fac282}span,footer{font-size:13px;color:#abc0cf}.bar,nav,.pair,.tab{display:flex;align-items:center;justify-content:space-between;gap:7px}.bar{margin:15px 0 10px;flex-wrap:wrap}button{cursor:pointer;font:14px system-ui;color:#dce5ee;background:#1a2e40;border:1px solid #334e63;border-radius:6px;padding:9px}button:hover{border-color:#efbd81}button[aria-pressed=true]{background:#f4c17f;color:#142231}nav{margin:16px 0;flex-wrap:wrap}nav button{flex:1;min-width:105px}#order button{min-width:38px}.pair{align-items:stretch;gap:17px}.pane{flex:1;min-width:0;background:#152633;border-radius:9px;padding:18px}.pane h2{font-size:24px}.paper{background:#f3e9d4;color:#27333a;border-radius:6px;padding:15px;font:20px/1.4 Georgia;min-height:106px;margin:12px 0;overflow-wrap:anywhere}.read{min-height:57px}.pane details{border-top:1px solid #355060;margin-top:11px;padding-top:9px}summary{cursor:pointer;color:#f4c17f;font-size:14px}.source{white-space:pre-line;color:#c8d8dc}#matrix{display:grid;grid-template-columns:1.6fr repeat(4,1fr);gap:5px}#matrix div{text-align:center;align-content:center;font-size:13px;border-radius:4px;background:#203745;padding:5px}#matrix .c4{background:#87d5bc;color:#0d3031}#matrix .c3{background:#417b79}#matrix .c2{background:#345864}#matrix .c0{background:#152532;color:#a9bccc}#matrix .name{text-align:left;background:none;padding-left:0}#matrix .mark{outline:2px solid #f1ba77;outline-offset:-2px}footer{margin-top:18px;border-top:1px solid #345060;padding-top:11px}
@media(max-width:760px){main{padding:12px}header{padding:14px 14px 116px}header div{width:100%}h1{font-size:29px}canvas{top:auto;bottom:0;width:100%;height:122px;mask-image:linear-gradient(transparent,black 30%)}.pair{display:block}.pane{margin-bottom:12px}.paper,.read{min-height:0}#matrix div{font-size:11px;padding:2px}#matrix{gap:3px;grid-template-columns:1.6fr repeat(4,1fr)}#matrix .mark{outline-width:1px}nav button{font-size:13px;padding:7px}}
</style><main><header><canvas width=1200 height=720></canvas><div><small>Mojulo　/　Gravity 25 × INDRA × World Seed DNA</small><h1>What earns the last 80 characters?</h1><p>Twenty-four writers inherited Bellwater. Each knew one world.<br>Four readers saw only the records that survived.</p></div></header>
<nav></nav><div class=bar><h2 id=question></h2><div class=tab id=order><span>Source order</span></div></div>
<span id=sequence></span><p id=insight></p><div class=pair></div>
<div class=bar><h2>Which threads survived?</h2><span>Mentions per four writers　·　Gold marks the open thread</span></div><div id=matrix></div>
<footer>Counts include settled facts. A trip can survive without a problem. In the open worlds, 15 of 16 seeds preserved the core relationship under the preselected criteria. One fish delivery lost its deadline. Each reader saw six handoffs together and was asked to identify unfinished business. The header was outside the trial.</footer></main><script>
"""+Path('../gravity-15/plate.js').read_text()+"\nconst rows="+Path('results.json').read_text()+"""
draw(document.querySelector('canvas'),{boatX:485,boatY:502,homeX:895,reach:170,drop:75,moonX:681,moonY:258,houses:0,tower:0,ridge:70,birds:0,sky:'#132139',sea:'#1c3651',horizon:'#957879',light:'#ffdfad',texture:.5})
const $=s=>document.querySelector(s),keys='ABCDEF',labels=['Known trip','Mistaken belief','Broken ferry','Signed mismatch','Baker’s order','Settled harbour'],titles=['A settled plan can still matter','Ren thinks she is leaving','The only crossing is blocked','The east readings disagree','The fish are still aboard','What remains when nothing is wrong?'],why=[
'All four kept Iva’s departure and Ren’s knowledge, even with transport arranged.',
'All four kept the difference between Iva’s plan and Ren’s belief. Three settled counterparts mentioned her stay.',
'Both groups kept the ferry in every order. All four here connected the snapped pin to Iva’s only route north.',
'All four carried the conflicting readings. None kept Iva’s travel plans. Only one settled counterpart carried the readings.',
'All four kept the baker’s fish. Three kept the deadline. No settled counterpart mentioned the fish.',
'All four kept the repaired ferry. No reader flagged a problem in this world. Compare with the known departure.']
let idx=3,rot=0
function pane(n,side){
 const r=rows[n*4+rot],el=document.createElement('section');el.className='pane'
 el.innerHTML='<small>'+side+'　/　'+r.k+'　·　'+labels[n]+'</small><div class=paper></div><div class=tab><small>Reader '+r.reader.slice(-1)+'</small><span>'+Array.from(r.seed).length+' / 80 characters</span></div><p class=read></p><details><summary>Read the writer’s source</summary><p class=source></p></details>'
 el.querySelector('.paper').textContent=r.seed;el.querySelector('.read').textContent=r.action;el.querySelector('.source').textContent=r.source;return el
}
function show(){
 $('nav').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',idx===i))
 $('#order').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',rot===i))
 $('#question').textContent=titles[idx];$('#insight').textContent=why[idx]
 let a=['Iva’s plans','ferry','soundings','fish']
 $('#sequence').textContent='After the common opening　·　'+a.slice(rot).concat(a.slice(0,rot)).join(' → ')
 $('.pair').replaceChildren(pane(idx,'Selected'),pane(idx===2||idx===5?0:5,'Comparison'))
}
labels.forEach((s,i)=>{let b=document.createElement('button');b.textContent=s;b.onclick=()=>{idx=i;show()};$('nav').append(b)})
for(let i=0;i<4;i++){let b=document.createElement('button');b.textContent=i+1;b.onclick=()=>{rot=i;show()};$('#order').append(b)}
$('#matrix').innerHTML=['World','Iva’s plans','Ferry','Readings','Fish'].map(t=>'<div>'+t+'</div>').join('')+labels.map((s,i)=>'<div class=name>'+keys[i]+' · '+s+'</div>'+[0,1,2,3].map(j=>{let v=rows.filter(r=>r.k===keys[i]&&r.mention[j]==='1').length;return '<div class="c'+v+(i===j+1?' mark':'')+'">'+v+' / 4</div>'}).join('')).join('')
show()</script></html>"""
Path('Gravity-25.html').write_text(html)

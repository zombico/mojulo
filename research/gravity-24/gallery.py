from pathlib import Path
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>Gravity 24 · What survives?</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0c1822;color:#f4eede;font:15px/1.5 system-ui}main{max-width:1170px;margin:auto;padding:26px}header{position:relative;isolation:isolate;overflow:hidden;border-radius:10px;padding:22px 27px;background:#102234}canvas{position:absolute;z-index:-1;right:0;top:0;width:61%;height:100%;object-fit:cover;object-position:center 53%;mask-image:linear-gradient(90deg,transparent,#000 42%)}small{font-weight:650;letter-spacing:1.4px;text-transform:uppercase;color:#ffc583;font-size:11px}h1,h2{font:normal 42px Georgia;margin:7px 0}header p{max-width:46%;margin:6px 0}p,footer{color:#bcd0dc}h2{font-size:25px}button{cursor:pointer;background:#182c3c;border:1px solid #32495b;color:#e3edf1;padding:8px;border-radius:5px;font:14px system-ui}button:hover{border-color:#ffc582}button[aria-pressed=true]{background:#ffd099;color:#14212b}.row,nav{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}nav{margin:16px 0}nav button{flex:1;min-width:95px}
#mat{display:grid;grid-template-columns:1.45fr repeat(9,1fr);gap:5px;align-items:stretch;margin:13px 0}#mat div,#mat strong{font-size:13px;text-align:center;align-content:center;padding:5px 0;color:#c9dbe5;border-radius:4px}#mat strong{text-align:left}#mat .q0{background:#1a2a37;color:#92a6b5}#mat .q1{background:#294b52}#mat .q2{background:#366d71}#mat .q3{background:#80d5bd;color:#0b2828}#mat .partial{box-shadow:inset 0 -3px #e6b175}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:25px;border-top:1px solid #294256;margin-top:17px;padding-top:15px}section{min-width:0}#paper{border-radius:5px;color:#243340;background:#f3e8d0;font:17px/1.48 Georgia;padding:15px;margin:12px 0;white-space:pre-wrap;overflow-wrap:anywhere}#beat{font:21px/1.42 Georgia;color:#ffeccc;margin:10px 0 16px}#list{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:11px 0}#list div{border-radius:4px;padding:5px;font-size:13px;background:#192b39;color:#98abbb}#list .good{background:#204842;color:#b9f7dd}#list .part{background:#533f2c;color:#ffd29d}span,footer{font-size:13px;color:#a5bac8}footer{border-top:1px solid #354958;margin-top:15px;padding:12px 0}#details{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.5 system-ui}summary{cursor:pointer;color:#f5c58d}
@media(max-width:780px){main{padding:12px}header{padding:15px 15px 125px}canvas{width:100%;height:125px;top:auto;bottom:0;mask-image:linear-gradient(transparent,black 27%)}header p{max-width:100%}h1{font-size:31px}.cols{grid-template-columns:1fr}#mat{grid-template-columns:repeat(5,1fr);gap:4px}#mat strong{grid-column:1/-1}#mat div:first-child,#mat div.key{display:none}#mat div[data-key]::before{content:attr(data-key);display:block;font-size:10px}#mat div[data-key]{font-size:12px}}
</style>
<main><header><canvas width=1200 height=720></canvas><small>MOJULO　/　Gravity 24 × INDRA × World Seed DNA</small>
<h1>What survives?</h1><p>Twelve writers chose what the next shift would inherit. None knew what that shift would have to do.</p></header>
<div class=row><h2>What a fresh reader recovered</h2><span>Complete answers per three seeds</span></div>
<div id=mat></div><span>Station requires a destination more specific than north. The gold line marks two partial supper answers. “Ren unaware” tracks who knows about the departure.</span>
<nav></nav><div class=row><small id=tag></small><div id=choice></div></div>
<div class=cols><section><small>What the writer kept</small><div id=paper></div><span id=len></span><div id=list></div><span id=small></span></section>
<section><small>The reader continues the scene</small><p id=beat></p><small>Reader’s explanation</small><p id=basis></p><details><summary>Show submitted answers</summary><div id=details></div></details></section></div>
<footer>Try C and E at 80 characters. Both introduce a boot and a wobbling table. The readers of A, L and G each introduce two heels of bread. The header illustration was outside the trial. All readers saw the same five commissions. None supplied a missing line of dialogue as history.</footer></main>
<script>"""+Path('../gravity-15/plate.js').read_text()+"\nconst data="+Path('results.json').read_text()+"""
draw(document.querySelector('canvas'),{boatX:485,boatY:510,homeX:900,reach:170,drop:75,moonX:681,moonY:265,houses:0,tower:0,ridge:70,birds:0,sky:'#132139',sea:'#1c3651',horizon:'#957879',light:'#ffdfad',texture:.5})
const $=id=>document.getElementById(id),labs=['Clock','Filing','Owner','Ritual','Error','Correction','Uneaten','Station','Ren unaware'],caps=[640,320,160,80,1462,0]
const group=n=>data.filter(r=>r.budget===n).sort((a,b)=>a.i.localeCompare(b.i))
$('mat').innerHTML='<div>Characters</div>'+labs.map(x=>'<div class=key>'+x+'</div>').join('')+caps.slice(0,4).map(n=>'<strong>'+n+'</strong>'+labs.map((x,i)=>{const v=group(n).filter(r=>r.grade[i]==='+').length;return '<div data-key="'+x+'" class="q'+v+(i===3&&n===640?' partial':'')+'">'+v+' / 3</div>'}).join('')).join('')
let cap=80,pick=0
caps.forEach(n=>{let b=document.createElement('button');b.textContent=n===1462?'Full story':n===0?'Empty':n+' chars';b.onclick=()=>{cap=n;pick=0;show()};document.querySelector('nav').append(b)})
function show(){
 document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',caps[j]===cap))
 let g=group(cap),r=g[pick],a=r.a
 $('choice').replaceChildren();g.forEach((v,i)=>{let b=document.createElement('button');b.textContent=cap&&cap<1462?'Seed '+v.i.toUpperCase():'Reader '+v.j;b.setAttribute('aria-pressed',pick===i);b.onclick=()=>{pick=i;show()};$('choice').append(b)})
 $('tag').textContent='Reader '+r.j+'　/　'+[...r.grade].filter(x=>x==='+').length+' of 9 fully recovered'
 $('paper').textContent=r.seed||'No inherited text.';$('len').textContent=Array.from(r.seed).length+' characters'
 $('list').innerHTML=labs.map((x,i)=>'<div class="'+(r.grade[i]==='+'?'good':r.grade[i]==='~'?'part':'')+'">'+({'+':'✓ ','~':'≈ ','.':'○ ','-':'– '}[r.grade[i]])+x+'</div>').join('')
 $('small').textContent=({1:'Supper is identified. The shared ritual is left implicit.',2:'The reader withheld the meaning of “supper scarf.”',12:'“Supper is ready” adds readiness and omits the shared arrangement.',7:'The figures survive. Their signed status does not.'})[r.j]||'A dash means the full relationship was unavailable.'
 $('beat').textContent=a.beat;$('basis').textContent=a.basis
 $('details').textContent=JSON.stringify({...a,beat:undefined,basis:undefined},null,2)
}
show()</script></html>"""
Path('Gravity-24.html').write_text(html)

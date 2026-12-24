from pathlib import Path
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Gravity 26 · Two minutes at Bellwater</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0a1822;color:#f5eddb;font:15px/1.48 system-ui}main{max-width:1140px;margin:auto;padding:25px}header,.bar,.line{display:flex;justify-content:space-between;align-items:center;gap:7px;flex-wrap:wrap}header{border-bottom:1px solid #314756;padding-bottom:10px}small{font:600 11px system-ui;letter-spacing:1.25px;color:#f6c481;text-transform:uppercase}span,footer{font-size:13px;color:#a5bfcc}h1,h2{font:normal 39px Georgia;margin:14px 0 4px}h2{font-size:24px}p{color:#c8d8df;margin:5px 0 12px}button{font:14px system-ui;color:#dce6ee;background:#1b3040;border:1px solid #385365;cursor:pointer;border-radius:5px;padding:9px 12px}button:hover{border-color:#ffcf91}button[aria-pressed=true]{background:#f8c885;color:#102032}nav,.pair{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}nav{margin:15px 0 10px}.pair{grid-template-columns:1fr 1fr;gap:15px}.pane{background:#132734;border-radius:9px;padding:17px;min-width:0}.paper{font:20px/1.4 Georgia;color:#162731;background:#f3e9d3;border-radius:5px;min-height:102px;padding:13px;margin:12px 0;overflow-wrap:anywhere}.bar{margin:13px 0}#order button{margin-left:4px}svg{display:block;width:100%;background:#112532;border-radius:9px}svg text{fill:#e9e4d3;font:17px system-ui}.fine{font:14px system-ui;fill:#bad0dc}summary{cursor:pointer;color:#f3cc94}details{margin:14px 0}#source{white-space:pre-line}footer{border-top:1px solid #35505c;padding-top:12px;margin-top:13px}.result{font-size:17px;color:#86dfc6}.unknown{color:#ffcd83}.red{color:#ffa892}#mobile{display:none}
@media(max-width:760px){main{padding:13px}h1{font-size:31px}nav{grid-template-columns:1fr 1fr}.pair{display:block}.pane{margin-bottom:10px}.paper{min-height:0}svg{display:none}#mobile{display:block;padding:12px;background:#163040;border-radius:6px}button{padding:9px 6px}#order button{min-width:34px}}
</style><main><header><small>Mojulo　/　Gravity 26 × INDRA × World Seed DNA</small><span>Bellwater　·　16 handoffs　·　80 characters each</span></header>
<h1>Two minutes at Bellwater</h1><p>Iva must finish her watch and walk to her booked ferry. Boarding includes 06:30. Both ferries sail at 06:35.</p>
<nav></nav><svg viewBox="0 0 1040 181" role=img aria-label="Walking times from tower through arch to the two piers"></svg><div id=mobile></div>
<div class=bar><div class=line><button id=ticket>Swap ticket</button><button id=berth>Swap berths</button></div><span id=match></span><div id=order><span>Source order</span></div></div>
<div class=pair><section class=pane id=before></section><section class=pane id=after></section></div>
<details><summary>Read the original world and the writer’s later answer</summary><p id=source></p><small>Prompted after the seed was sealed</small><p id=probe></p></details>
<footer>First pass　·　Readers recovered 7 of 8 missed crossings and 2 of 8 successful ones. They withheld judgment on the other seven.<br>Follow-up　·　New readers recovered 2 of 7 unchanged handoffs and 7 of 7 edited handoffs. Edits clarify the booking within the same budget. Readers worked in batches. Each version received one follow-up reading.</footer></main><script>
const rows="""+Path('results.json').read_text()+"""
const $=s=>document.querySelector(s)
let w=3,n=0
function controls(parent,label,fn){let b=document.createElement('button');b.textContent=label;b.onclick=fn;$(parent).append(b)}
for(let i=0;i<4;i++){
 const v=rows[i*4]
 controls('nav',v.k+'　'+v.ship+' at '+v.pier,()=>{w=i;show()})
 controls('#order',i+1,()=>{n=i;show()})
}
$('#ticket').onclick=()=>{w=w^2;show()};$('#berth').onclick=()=>{w=w^1;show()}
function verdict(v){return '<div class="result '+(v.eligible===null?'unknown':v.eligible?'':'red')+'">'+(v.eligible===null?'Booking unresolved':v.earliest+(v.eligible?'　Boards':'　Misses boarding'))+'</div><p>'+v.why+'</p>'}
function card(s,v,label){return '<div class=line><small>'+label+'</small><span>'+Array.from(s).length+' / 80</span></div><div class=paper>'+s+'</div>'+verdict(v)}
function show(){
 let r=rows[w*4+n],reed=w%2?'Tern':'Lark',stone=w%2?'Lark':'Tern'
 document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',i===w))
 document.querySelectorAll('#order button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n))
 let svg='<path d="M75 94 H350" stroke="#ffce8e" stroke-width="4"/><circle cx="75" cy="94" r="7" fill="#ffce8e"/><text x="39" y="67">Tower</text><text class="fine" x="39" y="126">06:10</text><text x="169" y="78">8 min</text><text x="323" y="67">Arch</text><text class="fine" x="323" y="126">06:18</text>'
 for(let [y,place,boat,t,duration,colour] of [[43,'Reed',reed,'06:30',12,'#82dfc8'],[143,'Stone',stone,'06:32',14,'#ffa489']]){
  let active=r.pier===place
  svg+='<g opacity="'+(active?1:.54)+'"><path d="M350 94 L515 '+y+' H630" stroke="'+colour+'" stroke-width="4" fill="none"/><circle cx="631" cy="'+y+'" r="7" fill="'+colour+'"/><text x="527" y="'+(y-10)+'">'+duration+' min</text><text x="652" y="'+(y+6)+'">'+place+'　·　'+boat+'　·　'+t+'</text><text x="886" y="'+(y+6)+'" style="fill:'+colour+'">'+(active?(r.ok?'On time':'2 min late'):'Other sailing')+'</text></g>'
 }
 $('svg').innerHTML=svg+'<circle cx="350" cy="94" r="7" fill="#ffce8e"/>'
 $('#mobile').textContent='Tower 06:10 → Arch 06:18 → '+r.pier+' '+r.time+' · '+(r.ok?'On time':'2 min late')+'. Reed hosts '+reed+'. Stone hosts '+stone+'.'
 $('#match').textContent='World '+r.k+' · Seed '+r.id.toUpperCase()+' · '+['Watch','Letter','Map','Slate'][n]+' first'
 $('#before').innerHTML=card(r.s,r.reader,'Original handoff')+(r.repeat?'<small>Unchanged reread</small>'+verdict(r.repeat.response):'')
 $('#after').innerHTML=r.edit?card(r.edit.s,r.edit.response,'Edited handoff')+'<span>Same time values. The editor linked the walk to the booked ferry.</span>':'<small>Source check</small><h2>'+r.ship+' at '+r.pier+'</h2><p>The first reader recovered both the time and boarding decision. Only the seven unresolved handoffs entered the follow-up.</p><small>Writer after prompting</small><p>'+r.writer.why+'</p>'
 $('#source').textContent=r.source;$('#probe').textContent=r.writer.why
}
show()</script></html>"""
Path('Gravity-26.html').write_text(html)

from pathlib import Path
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Gravity 27 · The cost of forgetting the route</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0b1923;color:#f6ecd9;font:15px/1.48 system-ui}main{max-width:1180px;margin:auto;padding:25px}header,.bar,.pair,nav{display:flex;gap:9px;align-items:center;justify-content:space-between;flex-wrap:wrap}header{border-bottom:1px solid #324958;padding-bottom:10px}h1,h2{font:normal 38px Georgia;margin:14px 0 6px}h2{font-size:23px;margin:5px 0 9px}small{font:650 11px system-ui;color:#ffc882;text-transform:uppercase;letter-spacing:1.4px}span,footer{font-size:13px;color:#adbfcb}p{margin:5px 0 12px;color:#c7d6dc}button,select{font:14px system-ui;background:#1b3040;color:#e3edf3;padding:9px;border:1px solid #345063;border-radius:5px;cursor:pointer}button:hover{border-color:#ffcf83}button[aria-pressed=true]{background:#ffd092;color:#142737}nav{margin:15px 0}nav button{flex:1;min-width:110px}.bar{margin:14px 0}.pair{align-items:stretch;display:grid;grid-template-columns:1fr 1fr;gap:14px}.pane{border-radius:9px;background:#152938;padding:17px;min-width:0}.seed{font:19px/1.4 Georgia;padding:13px;background:#f2e7d0;color:#182c38;min-height:95px;border-radius:6px;margin:12px 0;white-space:pre-line;overflow-wrap:anywhere}.exact{color:#8ae3c4}.error{color:#ffa18a}.open{color:#fbd18b}#route{background:#102330;border-radius:7px;padding:6px}svg{display:block;width:100%}svg text{font:16px system-ui;fill:#f5efe0}#mat{display:grid;grid-template-columns:1.7fr repeat(5,1fr);gap:5px;margin:10px 0 16px}#mat div{font-size:14px;padding:5px;text-align:center;border-radius:4px;background:#203544;align-content:center}#mat .head{background:none;color:#aabfcb;font-size:13px}#mat .name{text-align:left;background:none}#mat .high{background:#77cfb6;color:#10232e}#mat .mid{background:#2a695d}#mat .low{background:#3e4240}footer{border-top:1px solid #355568;padding-top:9px;margin-top:14px}summary{cursor:pointer;color:#ffcb83}#mobile{display:none}
@media(max-width:780px){main{padding:13px}.pair{grid-template-columns:1fr}h1{font-size:30px}#mat{gap:3px;grid-template-columns:1.2fr repeat(5,1fr)}#mat div,#mat .head{font-size:11px;padding:3px 1px;overflow-wrap:anywhere}#mobile{display:block;padding:10px}svg{display:none}.pane{padding:12px}.seed{min-height:0}nav button{min-width:95px}}
</style><main><header><small>Mojulo　/　Gravity 27 × INDRA × World Seed DNA</small><span>Bellwater　·　24 independent readers</span></header>
<h1>The cost of forgetting the route</h1><p>One change at a time. Each score requires the earliest arrival and the correct boarding decision.</p>
<div id=mat></div>
<span>Eight of sixteen original handoffs also gave a correct answer before any changes. The compact controls were designed after the five changes were known.</span>
<nav></nav><div id=route><svg viewBox="0 0 1050 144"></svg><div id=mobile></div></div>
<div class=bar><label>Original seed　<select id=pick></select></label><span id=truth></span><label>Compare　<select id=compare><option value=compact>80-character control</option><option value=full>Full story</option></select></label></div>
<div class=pair><section class=pane id=left></section><section class=pane id=right></section></div>
<footer>The map shows the full world, including relationships the reader may have lost. Dashes indicate a withheld answer. The two columns are separate readers in the same world. Select P for the original seed that sustained all five changes. Select K to see where the old travel time became stale.</footer>
</main><script>const rows="""+Path('results.json').read_text()+"""
const $=s=>document.querySelector(s), names=['Original','Swap piers','Later cutoff','Shorter path','Longer watch','New bridge'], notices=['Original schedule','Exchange the ferry berths','Board through 06:32','Arch to Stone now takes 11 minutes','Watch ends at 06:11','One minute between piers']
const groups=[['Original seeds',rows.slice(0,16)],['Baseline correct',rows.slice(0,16).filter(r=>r.tests[0].grade==='exact')],['80-char control',rows.slice(20)],['Full world',rows.slice(16,20)]]
$('#mat').innerHTML=['Correct pairs','Swap','Cutoff','Path','Watch','Bridge'].map(t=>'<div class=head>'+t+'</div>').join('')+groups.map(([name,rs])=>'<div class=name>'+name+'</div>'+[1,2,3,4,5].map(i=>{let v=rs.filter(r=>r.tests[i].grade==='exact').length;return '<div class="'+(v===rs.length?'high':v*2>=rs.length?'mid':'low')+'">'+v+' / '+rs.length+'</div>'}).join('')).join('')
let n=3
for(let r of rows.slice(0,16))$('#pick').add(new Option(r.id.toUpperCase()+' · '+r.tests.slice(1).filter(t=>t.grade==='exact').length+' of 5',r.id))
$('#pick').value='k'
$('#pick').onchange=$('#compare').onchange=()=>show()
names.forEach((name,i)=>{let b=document.createElement('button');b.textContent=name;b.onclick=()=>{n=i;show()};$('nav').append(b)})
function render(id,r){
 const t=r.tests[n],a=t.answer,body=r.tag==='full'?'<details><summary>Read complete source</summary><div class=seed></div></details>':'<div class=seed></div>'
 $(id).innerHTML='<small>'+({original:'Original handoff',compact:'Designed control',full:'Full source'})[r.tag]+'　·　'+Array.from(r.seed).length+' characters</small>'+body+'<h2 class='+t.grade+'>'+(a.arrival||'—')+'　'+(a.board===null?'Unresolved':a.board?'Boards':'Misses')+'</h2><p>'+a.reason+'</p><span>'+({exact:'Both answers match',open:'Incomplete evidence',error:'Disagrees with the full world'})[t.grade]+'</span>'
 $(id+' .seed').textContent=r.seed
}
function show(){
 const r=rows.find(x=>x.id===$('#pick').value),v=r.tests[n].truth
 document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n))
 render('#left',r);render('#right',rows.find(x=>x.world===r.world&&x.tag===$('#compare').value))
 const ship='AB'.includes(r.world)?'Lark':'Tern',reed=('AC'.includes(r.world)!==(n===1))?'Lark':'Tern',stone=reed==='Lark'?'Tern':'Lark',start=n===4?'06:11':'06:10',cut=n===2?'06:32':'06:30'
 $('#truth').textContent=ship+' · '+v.arrival+' · '+(v.board?'boards':'misses')+' · cutoff '+cut
 $('#mobile').textContent=notices[n]+'. Tower '+start+' → arch 8 min → Reed 12 min ('+reed+') or Stone '+(n===3?11:14)+' min ('+stone+').'
 let path='<text x="28" y="36">'+notices[n]+'</text><path stroke="#f6c181" stroke-width="3" d="M56 88H340" /><text x="34" y="119">Tower '+start+'</text><text x="184" y="75">8 min</text><text x="312" y="119">Arch</text>'
 for(let [y,p,t,s] of [[35,'Reed',12,reed],[109,'Stone',n===3?11:14,stone]]){
 let color=ship===s?'#86debe':'#648496'
 path+='<path stroke="'+color+'" stroke-width="4" fill="none" d="M340 88L525 '+y+'H680"/><text x="554" y="'+(y-9)+'">'+t+' min</text><text x="700" y="'+(y+6)+'">'+p+'　·　'+s+'</text>'
 if(ship===s)path+='<text style="fill:#86debe" x="865" y="'+(y+6)+'">Iva’s ticket</text>'
 }
 if(n===5)path+='<path d="M670 35V109" stroke="#ffca86" stroke-width="3"/><text x="684" y="77">1 min</text>'
 $('svg').innerHTML=path
}
show()</script></html>"""
Path('Gravity-27.html').write_text(html)

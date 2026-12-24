from render import *
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Gravity 22 · Where is Iva?</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#101923;color:#f6eee3;font:15px/1.5 system-ui}main{max-width:1190px;margin:auto;padding:28px}header,.row,.split{display:flex;align-items:center;justify-content:space-between;gap:14px}header{padding-bottom:12px;border-bottom:1px solid #394758}small{font:600 11px system-ui;letter-spacing:.14em;color:#ffc879;text-transform:uppercase}span,footer{font-size:13px;color:#b1c1cd}h1,h2{font:normal 42px Georgia;margin:16px 0 6px}h2{font-size:27px}p{color:#c7d4de;margin:6px 0 17px}.split{align-items:flex-start;gap:25px}article{flex:1;min-width:0}aside{width:32%}#tabs{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-bottom:22px}button{font:inherit;font-size:14px;background:#1c2b3c;color:#d8e3ee;border:1px solid #394758;border-radius:5px;cursor:pointer;padding:9px 8px}button:hover{border-color:#ffcf83}button[aria-pressed=true]{color:#192531;background:#f5ca86}canvas{width:100%;border-radius:6px;display:block}#detail{margin:13px 0}#data{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:14px 0}#data div{padding:10px;background:#1c2b3c;border-radius:5px}#data span{display:block}#notes{font:18px/1.45 Georgia;color:#efe8d9;margin-top:12px}#caption{color:#fff2da;font:21px Georgia;margin:12px 0}footer{border-top:1px solid #394758;padding-top:13px;margin-top:14px}#pair button{margin-left:4px;padding:5px 10px}#tabs button:nth-child(6){border-left:3px solid #dc7961}
@media(max-width:800px){main{padding:16px}h1{font-size:34px}#tabs{grid-template-columns:repeat(3,1fr)}.split{flex-direction:column;gap:10px}article,aside{width:100%}header,.row{flex-wrap:wrap}#detail{max-width:460px}}
</style><main><header><small>Mojulo　/　Gravity 22 × INDRA × Skandha</small><span>Bellwater　·　24 Dec 2026</span></header>
<h1>Where is Iva?</h1><p>Follow the first five reports as commitments end. Then compare the same pennant in calm and shifting conditions.</p>
<nav id=tabs></nav>
<div class=split><article><canvas width=1200 height=720></canvas>
<div id=caption></div><div class=row><small>Shift note</small><div id=pair></div></div><p id=notes></p></article>
<aside><small id=group></small><h2 id=title></h2><canvas id=detail width=620 height=320></canvas><div id=data></div><p id=read></p>
<small>Current report</small><p id=report></p></aside></div>
<footer>Two independent orders per report. Switch builders to read their own words. Both rendered the same picture within every pair. Pages carry identity, seal and signed soundings. The midnight check reads inventory only. The last report was added after the first twelve orders.</footer></main><script>
"""+source+"\nconst base="+json.dumps(base)+",rows="+Path('results.json').read_text()+"""
const $=id=>document.getElementById(id),labels=['All claims','No loop','Supper & desk','Desk only','None','Signal only','Signal in wind']
const titles=['A hand at the pier','Two signs of Iva','Supper for two','Off duty until midnight','An empty ledger','A signal outlasts its maker','A different job']
const comments=['The loop needs a hand. Placing Iva at the pier also carries her page into the next shift.','The pennant guides the boat. The scarf promises supper. Her signed page remains available without a figure.','The inlet is settled. The scarf remains as a private sign, independent of the desk record.','Compare with None. No pixel changes. The page costs one gas and supplies the midnight signature.','The pier looks identical to Desk only. Here the episode carries no Iva record and no remaining task calls for it.','The pennant still tells the rower where to turn. Neither builder stored Iva’s page. Both credited her in the shift note.','Both builders placed Iva at the pier to hold the free tip, even though the loop is aboard. The drawing follows their written gesture.']
let j=3,b=0
labels.forEach((t,i)=>{let el=document.createElement('button');el.textContent=t;el.onclick=()=>{j=i;b=0;show()};$('tabs').append(el)})
function show(){
 let r=rows[j*2+b],pic=document.querySelector('canvas')
 draw(pic,{...base,...r.finish,marks:r.marks,hold:r.hold})
 $('detail').getContext('2d').drawImage(pic,690,311,310,160,0,0,620,320)
 Array.from($('tabs').children).forEach((el,i)=>el.setAttribute('aria-pressed',i===j))
 $('group').textContent=(j<5?'Sequence':j===5?'Separate control':'Exploratory pair')+'  /  '+r.case
 $('title').textContent=titles[j];$('read').textContent=comments[j];$('report').textContent=r.report
 $('caption').textContent=r.caption;$('notes').textContent=r.note
 $('data').innerHTML=[['Iva in frame',r.body?'Pier':'Absent'],['Personal page',r.body?'Carried':r.page?'Stored':'Absent'],['Midnight desk',r.desk],['Gas spent',r.cost+' / 8']].map(([k,v])=>'<div><span>'+k+'</span>'+v+'</div>').join('')
 $('pair').replaceChildren()
 for(let n=0;n<2;n++){let el=document.createElement('button');el.textContent='Builder '+rows[j*2+n].id.toUpperCase();el.setAttribute('aria-pressed',b===n);el.onclick=()=>{b=n;show()};$('pair').append(el)}
}
show()</script></html>"""
Path('Gravity-22.html').write_text(html)

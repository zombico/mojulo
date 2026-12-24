from pathlib import Path
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Gravity 28 · A harbour returns</title>
<style>
*{box-sizing:border-box}body{background:#0c1823;color:#f7eedc;margin:0;font:15px/1.45 system-ui}main{max-width:1160px;margin:auto;padding:26px}header{position:relative;background:#122535;border-radius:10px;overflow:hidden;padding:22px 26px}header div{position:relative;width:55%}canvas{position:absolute;width:53%;right:0;top:0;height:100%;object-fit:cover;object-position:50% 52%;mask-image:linear-gradient(90deg,transparent,black 38%)}small{color:#ffc785;letter-spacing:1.45px;font:bold 11px system-ui;text-transform:uppercase}h1,h2{font:normal 38px Georgia;margin:7px 0}h2{font-size:23px}p{color:#c4d4df;margin:6px 0 10px}header p{margin-bottom:0}span,footer{color:#acbfce;font-size:13px}.bar,.tabs{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}.bar{margin:13px 0 8px}button,select{border:1px solid #395068;border-radius:6px;background:#1b3142;color:#d2e3ea;font:14px system-ui;padding:8px 12px;cursor:pointer}button:hover{border-color:#ecbc78}button[aria-pressed=true]{background:#ffcf90;color:#132430}#table{display:grid;grid-template-columns:1.12fr repeat(5,1fr);gap:5px;margin-bottom:9px}#table div,#table button{border-radius:5px;padding:7px 4px;text-align:center;font-size:14px;align-content:center}#table .left{text-align:left;color:#bdcdd9}#table .score{font-size:16px;color:#ffcf90}#table button{background:#2c565c;border-color:transparent;color:#cbe8eb}#table .v5{background:#85d6bd;color:#132733}#table .v4{background:#387576}#table .v2{background:#293847}#table button[aria-pressed=true],#table button:hover{outline:2px solid #ffbf75;outline-offset:-2px}#table .head{background:#142937;color:#d6e6ed}#table .gas{font-size:13px;color:#a3baca;padding:0}#table .head span{display:block;font-size:12px}#table .v3{background:#2a5159}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:14px}.pane{padding:16px;background:#142836;border-radius:8px;min-width:0}.paper{border-radius:5px;background:#f5e9d3;color:#1d303c;padding:13px;min-height:88px;font:19px/1.4 Georgia;margin:10px 0;overflow-wrap:anywhere}.exact{color:#8ae0c4}.error{color:#ffac93}.open{color:#ffd68e}details{margin-top:12px}summary{color:#efc080;cursor:pointer}footer{border-top:1px solid #364c5b;padding-top:11px;margin-top:14px}#insight{margin:10px 0}#cases{max-width:100%}
@media(max-width:760px){main{padding:12px}header{padding:14px 14px 115px}header div{width:100%}h1{font-size:30px}canvas{height:117px;bottom:0;top:auto;width:100%;mask-image:linear-gradient(transparent,black 30%)}.pair{grid-template-columns:1fr}#table{gap:3px;grid-template-columns:1fr repeat(5,1fr)}#table div,#table button,#table .score,#table .gas,#table .head span{font-size:11px;padding:5px 0;overflow-wrap:anywhere}.paper{min-height:0}.tabs button{padding:8px}select{font-size:13px}}
</style><main><header><canvas width=1200 height=720></canvas><div><small>Mojulo　/　Gravity 28 × INDRA × World Seed DNA</small><h1>A harbour returns</h1><p>Four shifts bring Bellwater back to its starting state. Each writer has 80 characters to tell the next shift what matters.</p></div></header>
<div class=bar><h2>Revisions solved from the seed alone</h2><span>Select a score to compare it with the original.</span></div>
<div id=table></div>
<span>Five unseen revisions per handoff. Gas counts paid lookups during the live shift. Test readers could buy none.</span>
<div class=bar><div class=tabs id=lines></div><select id=cases aria-label="Test change"></select></div>
<p id=insight></p><div class=pair><div id=left class=pane></div><div id=right class=pane></div></div>
<details><summary>Inspect this shift’s purchases and live decision</summary><div id=history></div></details>
<footer>Sixteen shift writers and twenty separate test readers. Each reader evaluated one snapshot. Scores require both the earliest arrival and correct boarding decision. The first and last worlds match. The middle stages have different routes or assignments.</footer></main><script>
"""+Path('../gravity-15/plate.js').read_text()+"\nconst rows="+Path('results.json').read_text()+"""
draw(document.querySelector('canvas'),{boatX:457,boatY:500,homeX:892,reach:170,drop:75,moonX:680,moonY:250,houses:0,tower:0,ridge:70,birds:0,sky:'#1a3346',sea:'#1d4052',horizon:'#ce926c',light:'#ffe3a9',texture:.45})
const $=id=>document.getElementById(id),g=gen=>rows.filter(x=>x.g===gen),points=r=>r.tests.slice(1).filter(t=>t.grade==='+').length
let line=0,gen=4,task=4
const heads=['Original','Swap piers','Stone 11m','Swap back','Stone 14m'],ids='DEJP',insights=['D acquired both walking routes during the first swap. The second vessel’s berth and cutoff remain implicit or missing.','E kept two travel totals until the Stone path changed. Its second shift bought the map and berth list, then passed both branches forward.','J kept a two-minute delay in its original schedule but left the booking ambiguous. The first writer bought both routes and the berth list.','P preserved both branches throughout. It spent no gas and returned to exactly the same text.']
const labels=['Original conditions','Watch ends at 06:09','Boarding closes at 06:31','Tower to arch takes 9 minutes','Add a 1-minute footbridge','Switch to the other ferry']
labels.forEach((x,i)=>$('cases').add(new Option(x,i)))
$('cases').value=task;$('cases').onchange=()=>{task=+$('cases').value;show()}
const cells=[]
function cell(txt,cls=''){let d=document.createElement('div');d.className=cls;d.innerHTML=txt;$('table').append(d)}
cell('Lineage','left')
heads.forEach((s,j)=>cell('G'+j+'<span>'+s+'</span>','head'))
for(let i=0;i<4;i++){
 let btn=document.createElement('button');btn.textContent='Line '+ids[i];btn.onclick=()=>{line=i;show()};$('lines').append(btn)
 cell('Seed '+ids[i],'left')
 for(let j=0;j<=4;j++){
  const r=rows[4*j+i],q=points(r),b=document.createElement('button')
  b.textContent=q+' / 5';b.className='v'+q;b.setAttribute('aria-label','Line '+ids[i]+' generation '+j+', '+q+' of 5');b.onclick=()=>{gen=j;line=i;show()};$('table').append(b);cells.push(b)
 }
}
cell('Recovered','left');heads.forEach((s,j)=>cell(g(j).reduce((a,b)=>a+points(b),0)+' / 20','score'))
cell('Gas spent','left');heads.forEach((s,j)=>cell(j?g(j).reduce((a,b)=>a+b.gas,0)+' / 12':'—','gas'))
function panel(id,r){
 let t=r.tests[task],a=t.a
 $(id).innerHTML='<div class=tabs><small>Seed '+r.id+'　/　G'+r.g+' · '+heads[r.g]+'</small><span>'+Array.from(r.seed).length+' characters</span></div><div class=paper>'+r.seed+'</div><small>Reader decision</small><h2 class="'+({'+':'exact','X':'error','?':'open'})[t.grade]+'">'+(a.arrival||'—')+'　'+(a.board===null?'Unresolved':a.board?'Boards':'Misses')+'</h2><p>'+a.why+'</p><span>Full world　·　'+t.gt[0]+'　·　'+(t.gt[1]?'Boards':'Misses')+'</span>'
}
function show(){
 const r=rows[4*gen+line]
 cells.forEach((b,j)=>b.setAttribute('aria-pressed',j===line*5+gen))
 Array.from($('lines').children).forEach((b,j)=>b.setAttribute('aria-pressed',j===line))
 $('insight').textContent=insights[line]
 panel('left',rows[line]);panel('right',r)
 $('history').innerHTML=gen?'<p>'+r.notice+'</p><small>'+r.gas+' gas spent</small><p>'+r.log.map(a=>a[1]).join(' ')+'</p><p>'+r.live.reason+'</p>':'<p>The original text comes from Gravity 26.</p>'
}
show()</script></html>"""
Path('Gravity-28.html').write_text(html)

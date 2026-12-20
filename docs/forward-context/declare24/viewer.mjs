import fs from 'node:fs';
const load=p=>JSON.parse(fs.readFileSync(p));
const r=load('results.json'),d=Object.values(load('declarations.json')),cases=load('cases.json');
const h=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const html=`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>Quiet Watch / Four techniques</title>
<style>
*{box-sizing:border-box}body{background:#101720;color:#f1f6fa;font:16px/1.5 system-ui;margin:32px auto;padding:0 20px;max-width:1120px}small{font:13px monospace;letter-spacing:1.3px;color:#ffbb83}h1{font:600 clamp(24px,4vw,39px) system-ui;letter-spacing:-1px;margin:8px 0 15px}select,button{font:inherit;color:inherit;background:#233341;border:1px solid #44586b;padding:9px;border-radius:6px;cursor:pointer;max-width:100%}section[hidden]{display:none}section{display:grid;grid-template-columns:1fr 1fr;gap:14px}article{background:#192532;border:1px solid #334455;border-radius:12px;padding:19px}h2{font-size:21px;margin:0}header{grid-column:1/-1;background:#111e25;border-left:3px solid #6bd9b4;padding:12px 15px;margin:16px 0 0}p,details{color:#b9c9d7}strong{color:#6fe1be}b{color:#ffbb83}span{float:right;font:15px monospace;color:#acc4d4}summary{cursor:pointer;font-size:14px}footer{font-size:14px;color:#b5c1cd;margin-top:20px} @media(max-width:720px){section{grid-template-columns:1fr}span{float:none;display:block}}</style>
<small>MOJULO　 /　FORWARD CONTEXT　 /　24</small><h1>One history, four techniques</h1>
<p>Choose a recorded session to compare what each Skill read, rejected and reported. Each operator learned only its own Skill and the common API.</p>
<select aria-label="Session" onchange="show(this.selectedIndex)">${cases.map(([id,k,i,v],j)=>'<option '+(j===3?'selected':'')+'>'+id+' · '+({both:'Both routes',lie:'Misleading summary',lieOnly:'Misleading summary alone',none:'No route',summary:'Summary',records:'Records',clock:'Wrong clock'})[k]+' · '+(v===null?'gap':'value '+v)+'</option>').join('')}</select> <button onclick="const s=document.querySelector('select');s.selectedIndex=(s.selectedIndex+1)%18;show(s.selectedIndex)">Next →</button>
${cases.map(([id,k,i,v,cut,prefer],j)=>{
 const x=r.skill0.rows[j];
 return '<section '+(j===3?'':'hidden')+'><header>Cutoff <strong>'+cut+'</strong>　Preferred <strong>'+prefer+'</strong>　'+Object.entries(x.quote).map(([n,b])=>n+' '+b+' B').join('　')+'<br>120 samples · '+(k==='clock'?25:50)+' ms intervals · '+(v===null?'missing sample':'reading '+v)+' at index '+i+' · all others 97</header>'+d.map((a,z)=>{
 const q=r['skill'+z].rows[j],t=q.answer;
 return '<article><span>'+q.total+' B</span><h2>'+['Window alarm','One-shot minimum','Route audit','Automatic recovery'][z]+'</h2><p>'+ (q.log.slice(1).map(e=>e.name+' '+(e.verified?'<strong>'+e.min+' ✓</strong>':'<b>'+(e.min??'gap')+' ×</b>')).join(' → ')||'No reads')+'</p><p><strong>'+t.state.toUpperCase()+'</strong> '+(t.min??'')+(t.contradicted.length?' · contradicted '+t.contradicted.join(', '):'')+(t.incomplete.length?' · incomplete '+t.incomplete.join(', '):'')+'</p><details><summary>Author’s declaration</summary>'+h(a)+'</details></article>';
 }).join('')+'</section>';
}).join('')}
<footer>Recorded ISA trials · ✓ independently verified · × rejected or incomplete · charges include simulated delivery overhead. The history is reconstructed from five prior Quiet Watch receipts.</footer>
<script>function show(j){document.querySelectorAll('section').forEach((s,i)=>s.hidden=i!==j)}</script></html>`;
fs.writeFileSync('Four-Techniques-24.html',html);

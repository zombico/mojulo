import fs from 'node:fs';
import {rows} from './run.mjs';
const traces=['results','probe'].flatMap(k=>JSON.parse(fs.readFileSync(k+'.json')));
fs.writeFileSync('Mojulo-Composition-25.html',`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Quiet Watch · Study 25</title>
<style>
*{box-sizing:border-box}body{background:#11191e;color:#edf3fa;font:16px/1.5 system-ui;margin:5vh auto;padding:0 5%;max-width:980px}
small,label{color:#acc2cf;font:13px monospace}h1{font-size:clamp(32px,6vw,56px);letter-spacing:-.05em;margin:10px 0}section,header{display:flex;gap:16px;flex-wrap:wrap;align-items:center}
select{font:16px system-ui;color:inherit;background:#1b2932;border:1px solid #405560;padding:10px;display:block;margin-top:6px;width:100%}label{flex:auto}
article{padding:22px;background:#1b2932;margin:24px 0;border-radius:12px}strong{color:#ffd28c}b{color:#84e3cd}h2{margin:0;font-weight:500}
div{border-top:1px solid #35444e;padding:13px 0;display:flex;flex-wrap:wrap;gap:12px}div span:first-child{width:115px}em{margin-left:auto;font-style:normal;color:#acc2cf}p{max-width:70ch}summary{cursor:pointer}pre{overflow:auto}
</style><small>MOJULO &nbsp; / &nbsp; FORWARD CONTEXT &nbsp; / &nbsp; 25</small><h1>Quiet Watch</h1>
<p>Follow four Skills through one observation window. Try changing the read limit on window 17, then switch to best effort.</p>
<section><label>Window<select id=w></select></label><label>Composer<select id=o></select></label><label>Policy<select id=m><option value=strict>Strict</option><option value=best>Best effort</option></select></label><label>Read limit<select id=c><option>2</option><option>1</option></select></label></section>
<main></main><script>
const rows=${JSON.stringify(rows)},data=${JSON.stringify(traces).replaceAll('<','\\u003c')};
const [w,o,m,c]=document.querySelectorAll('select');
for(const [id,kind] of rows)w.add(new Option(id+' · '+kind,id));
w.value='17';for(let i=1;i<=6;i++)o.add(new Option(i+' · '+(i<4?'Explicit':'Short'),i));
function render(){
const r=data.find(a=>a.id===w.value&&a.mode===m.value&&a.cap==c.value&&a.operator==o.value),a=r.answer;
const cutoff=rows.find(x=>x[0]===r.id)[4];
document.querySelector('main').innerHTML='<article><small>ALERT BELOW '+cutoff+' &nbsp; / &nbsp; '+(r.pass?'FULL MATCH':'DIFFERS FROM REFERENCE')+'</small><h2>'+(a?a.state.toUpperCase()+' · minimum '+(a.min??'unverified')+' · audit '+a.audit:'No result')+'</h2><p>'+r.physical.length+' physical reads · '+r.bytes+' / 2,048 B charged · '+r.logicalBytes+' B if billed on every access</p>'+
r.receipts.map(x=>x.name+' returned '+(x.min??'no value')+' ('+(x.verified?'verified':'unverified')+')').join(' · ')+
(!r.physical.length?(a?.state==='conflict'?'The limit cannot guarantee a full investigation.':'No evidence read.'):'')+'</article><p><strong>New read</strong> &nbsp; <b>Reused receipt</b></p>'+
r.calls.map(x=>'<div><span>'+x.name+'</span>'+x.reads.map(t=>{let k=t.hit?'b':'strong';return '<'+k+'>'+t.route+' +'+(t.hit?0:t.bytes)+' B</'+k+'>'}).join('')+'<em>'+(x.result?.state??'stopped')+'</em></div>').join('')+
'<details><summary>Inspect result and reference</summary><pre></pre></details>';
document.querySelector('pre').textContent=JSON.stringify({result:a,reference:r.want,violations:r.violations},null,2);
}
document.onchange=render;render()</script></html>`);

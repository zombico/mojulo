"""Export the study's aggregate learning curves as a standalone HTML viewer."""
import csv,json,sys
from pathlib import Path
data={}
for row in csv.DictReader(open('curves.csv')):
    data.setdefault(row['family'],{}).setdefault(row['method'],[]).append(
        [round(100*float(row[k]),2) if row[k] else None for k in
         'mean p10 p90 signed_axis canyon interior festival shore'.split()])
doc="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Authority 09 · Learning taste</title>
<style>
*{box-sizing:border-box}body{margin:auto;background:#f7f4ea;color:#192e37;max-width:1100px;padding:26px 4%;font:16px system-ui}
header,nav,.row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
header,small,label{font:bold 12px monospace;text-transform:uppercase;letter-spacing:1px}header{border-bottom:1px solid;padding-bottom:14px}
h1{font:normal clamp(32px,5vw,56px) Georgia;letter-spacing:-1.5px;margin:22px 0 6px}p{line-height:1.55;margin:8px 0 16px}
select{font:600 16px system-ui;background:transparent;border:1px solid #75827d;padding:8px;color:inherit;max-width:100%}
svg{display:block;width:100%;overflow:visible;margin:14px 0}input{width:100%;accent-color:#166960}strong{font:normal 32px Georgia}
.row>div{flex:1;border-top:3px solid;padding-top:8px}h2{font:normal 27px Georgia;margin:18px 0 8px}footer{border-top:1px solid #999;margin-top:24px;padding-top:12px;font-size:14px}#range{font-size:15px}
@media(max-width:630px){.row>div{min-width:90px}strong{font-size:24px}small{font-size:10px}.row{gap:7px}body{padding:18px 4%}}
</style>
<header><span>MOJULO / Authority 09</span><span>Simulated patrons</span></header>
<h1>How quickly can a studio learn taste?</h1>
<p>Each patron compared pairs from four commissions. The editor then predicted 384 choices on four unfamiliar commissions. Use the slider to change the comparison budget.</p>
<nav><select id="group" aria-label="Patron group"></select><label for="budget" id="label"></label></nav>
<input id="budget" type="range" min="0" max="40" value="7">
<div class="row" id="metrics"></div>
<svg viewBox="0 0 800 305" role="img" aria-label="Prediction accuracy from zero through forty comparisons" id="chart"></svg>
<p id="range"></p>
<h2>Active selection on new commissions</h2><div class="row" id="briefs"></div><p id="note"></p>
<footer><b>Reading the curves</b><p>Active selection asks about uncertain tradeoffs. Random selection uses the same editor. The context method keeps separate preferences for quiet and urgent scenes. All curves are group averages. The shaded band covers the 10th to 90th percentile of active scores across patrons.</p>
<p>Stable families contain 40 patrons each. The contextual cohort reverses its ranking under urgency. The noisy cohort flips 15% of answers in expectation. Random patrons flip a fair coin. Indifferent patrons always choose neither. These are synthetic attributes and choices. No human ratings or images were used.</p></footer>
<script>
const data=DATA, names=['Active','Random','Context'], colors=['#13675c','#b24520','#5b579b'], el=id=>document.getElementById(id), pct=x=>x.toFixed(1)+'%';
const pretty={stable:'All stable patrons · 240',contextual:'Changes by context',random:'Random answers',noisy:'Inconsistent answers',indifferent:'Always indifferent'};
el('group').innerHTML=Object.keys(data).map(k=>'<option value="'+k+'">'+(pretty[k]||k[0].toUpperCase()+k.slice(1))+'</option>').join('');
function draw(){
const k=el('group').value,b=+el('budget').value, s=data[k], curves=[s.active,s.random,s.context], r=s.active[b];
el('label').textContent=b+' comparisons';
el('metrics').innerHTML=curves.map((v,i)=>'<div style="color:'+colors[i]+'"><small>'+names[i]+'</small><br><strong>'+pct(v[b][0])+'</strong></div>').join('');
const x=i=>57+i*18,y=p=>266-p*2.48;
const path=(a,k)=>a.map((v,i)=>x(i)+','+y(v[k]));
let g='';
for(let p of [0,25,50,80,90,100])g+='<path d="M57 '+y(p)+'H777" stroke="#c8c7bf"/><text x="48" text-anchor="end" y="'+(y(p)+5)+'">'+p+'%</text>';
for(let i=0;i<=40;i+=5)g+='<text x="'+x(i)+'" y="291" text-anchor="middle">'+i+'</text>';
g+='<polygon points="'+path(s.active,1).concat(path(s.active,2).reverse()).join(' ')+'" fill="#13675c" opacity=".11"/>';
for(let i of [2,1,0])g+='<polyline fill="none" stroke="'+colors[i]+'" stroke-width="3" stroke-dasharray="'+['none','10 5','3 4'][i]+'" points="'+path(curves[i],0).join(' ')+'"/>';
g+='<path d="M'+x(b)+' 10V267" stroke="#192e37"/>';
curves.forEach((a,i)=>g+='<circle r="5" cx="'+x(b)+'" cy="'+y(a[b][0])+'" fill="'+colors[i]+'"/>');
el('chart').innerHTML=g;
el('range').textContent='The middle 80% of active scores range from '+pct(r[1])+' to '+pct(r[2])+'.'+(r[3]===null?'':' Strongest signed preference recovered for '+pct(r[3])+' of patrons.');
el('briefs').innerHTML=['Canyon','Interior','Festival','Shore'].map((v,i)=>'<div><small>'+v+'</small><br><strong>'+pct(r[i+4])+'</strong></div>').join('');
el('note').textContent=k==='stable'?'The active group mean stays above 80% from comparison 7 and 90% from comparison 15. These thresholds were measured after the run.':'Each group contains 40 simulated patrons. All 41 budget settings use the same unseen cases per patron.';
}
el('group').onchange=draw;el('budget').oninput=draw;draw()
</script></html>"""
Path(sys.argv[1]).write_text(doc.replace('DATA',json.dumps(data,separators=(',',':'))))

"""Render a local, dependency-free visit report using only checked results."""
from pathlib import Path
import sys, json
from score import check
data=json.loads(Path(__file__).with_name('results.json').read_text())
check(data)
doc="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Inheritance of Knowledge · 1231 × 11</title>
<style>
*{box-sizing:border-box}body{background:#101b23;color:#ecede8;margin:0;font:16px/1.5 system-ui,sans-serif}main{max-width:1030px;padding:38px 4%;margin:auto}
header,section{border-top:1px solid #45545e;padding:22px 0}h1,h2,p{margin:0 0 12px}h1{font:normal clamp(38px,6vw,66px)/1.05 Georgia;letter-spacing:-.04em;max-width:750px}h2{font-size:23px}small,.sub,dt{color:#adc0cb}b,strong{color:#91e5cd}.tag,dt{font:13px/1.5 ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase}.tag{color:#efbb86;margin-bottom:16px}
.grid,.cols{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.cols{grid-template-columns:1fr 1fr}.panel{padding:18px;background:#192a35;border-radius:7px;min-width:0}.grid strong{font:38px/1.3 Georgia;display:block}
button{background:transparent;color:#c5d8e0;border:1px solid #4b616f;border-radius:5px;padding:9px 12px;font:inherit;cursor:pointer}button[aria-pressed=true]{background:#91e5cd;color:#15232b}nav{display:flex;gap:7px;flex-wrap:wrap;margin:15px 0}
#story{font:23px/1.4 Georgia;color:#f3c892}ol{padding-left:25px}li{padding:3px 0}li span{float:right;color:#a2b8c4;font-variant-numeric:tabular-nums}summary{cursor:pointer;color:#9ae6cf}summary+div{margin-top:9px;font:14px/1.6 monospace;overflow-wrap:anywhere}i{height:9px;border-radius:3px;display:block;background:#83caba;margin:6px 0 14px}i:first-of-type{background:#e5b586}.bar{margin:18px 0 24px}.bar span{float:right}footer{color:#b2c0c8;font-size:14px}p{max-width:75ch}@media(max-width:640px){.cols,.grid{grid-template-columns:1fr}.grid{gap:5px}.grid .panel{display:flex;align-items:center;padding:10px 14px;gap:14px}.grid strong{font-size:26px;min-width:74px}main{padding-top:18px}button{font-size:14px}}
</style><main>
<div class="tag">Mojulo 4.0 &nbsp; / &nbsp; 1231 × 11 &nbsp; / &nbsp; 31 Dec 2026</div>
<header><h1>The Inheritance of Knowledge</h1>
<p>Could someone arriving with no development history change a game in progress and preserve what the player earned?</p>
<div class="grid"><div class="panel"><strong>10 / 10</strong>Original visits passed</div><div class="panel"><strong>2 / 2</strong>Extra visits without IDs</div><div class="panel"><strong>0</strong>Gameplay turns spent</div></div></header>
<section><h2>One save, six different requests</h2><p class="sub">Each operator received a fresh copy. Select a request to compare the two routes and see what happened when we played on disposable copies.</p>
<nav aria-label="Requests"></nav><p id="story" aria-live="polite"></p><div id="visits" class="cols"></div></section>
<section><div class="tag">What the player kept</div><h2>Bay · Trail · Turn 14 · 10 gas · Gems 1 and 2</h2>
<p>We reopened each save and checked 13 conditions, including the 12-step motion history, other studio designs, expected rules and the result of a new action. The final states matched across interfaces for each pair.</p>
<p class="sub">The visits used six calls each after free startup. Each call had 150 seconds, including errors and help. Replies were capped at 12,000 characters. Every final receipt was cut off. The agents could see the commit and motion proof. The separate audit checked the full state.</p></section>
<section><div class="tag">The missing view</div><h2>Six edits returned the same picture</h2>
<p>The Gem Trail updates returned identical PNGs of the interface design sheet. The player’s pickup locations and reach changed in play. A view of the affected part of the trail would let the operator see that change, too.</p></section>
<section><h2>Where the work disappeared</h2><p>A probe is one trial compilation to learn which parts of a design can affect the world. These four runs replay the same 20 previews.</p>
<div class="bar">Rebuild every manual <span>618</span><i></i>Reuse identical sources <span>244</span><i style="width:39.48%"></i>Also follow dependencies <span>195</span><i style="width:31.55%"></i>Repeat with every answer saved <span>0</span><i style="width:0"></i></div>
<p><b>374 probes saved</b> by reusing exact matches. <b>49 more</b> by testing only related fields where supported. All 20 manuals matched full discovery. The two extra live visits together used 14 of 116 probes.</p>
<p class="sub">Only the local manual followed a handoff. No conversations or edited saves followed it. These figures measure discovery work. Reading the save, checking validity, drawing and writing still cost time. The two interfaces received different cache histories, so their times cannot rank them.</p></section>
<footer>Three invalid setups were replaced before scoring. Operators used candidate .3. The final .4 shortened MCP text and updated a workshop note. Startup and compiler comparisons were repeated separately. This tests local editing on one prepared world with three types of changes. It leaves open new creation, full PCB coverage and rendering speed.</footer>
</main><script>
const rows=DATA.visits,labels=['Gem 3 · position','Pendulum · length','Cottage · kitchen','Pendulum · gravity','Gem 3 · radius','Gem 4 · no IDs'];
const stories=['Moving gem 3 under Bay awarded nothing. His next landing at the old coordinate missed it. Returning to x = 21 collected it.',
'Shortening the pendulum to 2 m cut the period from 7.232 to 2.952 seconds. At turn 14 the crossing to Far closed.',
'Narrowing the kitchen to 15 ft opened a one-foot gap. The walk from Washroom to Kitchen stopped working. Other connections survived.',
'Lowering gravity to 1.62 m/s² stretched the period to 17.7856 seconds. The gate changed phase every five turns instead of two.',
'At x = 26 the old radius missed gem 3. The new 3 m radius collected it and opened Finish on the next move.',
'Both operators found the save and source by name. Finish stayed locked until a new landing at y = 53 collected gem 4.'];
const nav=document.querySelector('nav');
function show(i){
 for(const [j,b] of [...nav.children].entries())b.setAttribute('aria-pressed',j===i);
 document.querySelector('#story').textContent=stories[i];
 document.querySelector('#visits').innerHTML=rows.slice(2*i,2*i+2).map(r=>'<div class="panel"><div class="tag">'+r.port+' · 13/13 checks</div><b>'+r.probes+' / '+r.full+' probes</b> · '+r.previews.map(x=>x[0]).join(' → ')+'<ol>'+r.route.map((op,k)=>'<li><span>'+r.seconds[k].toFixed(1)+' s</span>'+op+'</li>').join('')+'</ol><details><summary>Inspect receipt</summary><div>Clipped calls '+r.clipped.join(', ')+'<br>State '+r.after+'<br>INDRA retarget calls '+r.trace.retarget+'<br>Bifrost updates '+r.trace.update+'<br>'+Object.keys(r.checks).map(k=>'✓ '+k).join(' · ')+'</div></details></div>').join('')
}
labels.forEach((label,i)=>{let b=document.createElement('button');b.textContent=label;b.onclick=()=>show(i);nav.appendChild(b)});show(0)
</script></html>"""
Path(sys.argv[1]).write_text(doc.replace('DATA.visits',json.dumps(data['visits'])))

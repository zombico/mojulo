<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1">
<title>Midgard 01 · The night shift</title>
<style>
*{box-sizing:border-box}body{background:#101922;color:#f8eed6;font:15px/1.46 system-ui;margin:0 auto;width:min(1190px,94%);padding:22px 0 60px}header,nav,.row,footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap}header,footer{justify-content:space-between}h1,h2,h3,p{margin:0}h1,h2,h3{font:normal 36px/1.2 Georgia}h2{font-size:25px;margin-bottom:8px}h3{font-size:22px;margin:6px 0}small{font:600 11px/1.5 system-ui;text-transform:uppercase;letter-spacing:.15em;color:#ddbc8e}.quiet,p,summary{color:#bccee0}button,select{border:1px solid #384853;background:#1b2936;color:inherit;font:inherit;padding:7px 13px;border-radius:7px;cursor:pointer}button:hover,select:hover{border-color:#efc18e}button[aria-pressed=true],#play{background:#ffd198;border-color:transparent;color:#1b2631}button:disabled{opacity:.4;cursor:default}button:focus-visible,summary:focus-visible{outline:2px solid #78d8cd}figure{margin:16px 0 0;position:relative;overflow:hidden;border-radius:12px 12px 0 0}canvas{width:100%;display:block}figure span{position:absolute;top:12px;left:12px;background:#0d1524d9;border-radius:20px;padding:6px 13px;color:#ffe6b4;font-size:13px}input{accent-color:#ffcc88}#bar{flex:1;min-width:105px}#counter{font-variant-numeric:tabular-nums;font-size:13px}.transport{background:#1b2936;padding:10px 14px;border-radius:0 0 12px 12px}.transport button{padding:5px 11px}#play{min-width:88px}.cards{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin:14px 0 25px}.cards article{border-top:2px solid var(--a);padding:12px 8px;min-height:132px}.cards small{color:var(--a)}.cards p{font-size:14px}.box{background:#16232f;padding:18px;border-radius:10px;margin:14px 0}.grid{display:grid;grid-template-columns:1fr 1.18fr;gap:20px}.row{padding:5px 0;justify-content:space-between}label{cursor:pointer}table{width:100%;border-collapse:collapse;font-size:14px}td,th{text-align:left;border-bottom:1px solid #34414b;padding:9px 3px}th{color:#9bb7c8;font-weight:500}td:first-child{color:#ffc890}summary{cursor:pointer;margin:11px 0}details{border-top:1px solid #31434e;margin-top:15px}details p{margin:10px 0}#ledger{max-height:340px;overflow:auto}#ledger button{width:100%;text-align:left;font-size:14px;margin-bottom:4px}strong{color:#80d8c4}#shift{margin-top:15px}#preset{margin:10px 0}.scene{margin-left:auto}#survey{color:#99dfcb}#survey button{padding:5px 9px;font-size:13px}#survey button[aria-pressed=false]{color:#d3dfed}
@media(max-width:800px){.cards,.grid{grid-template-columns:1fr;gap:6px}.cards article{min-height:0;padding:7px 2px}.cards{margin-bottom:10px}h1{font-size:30px}button,select{font-size:13px;padding:6px 9px}.scene{margin:0}figure span{font-size:10px;top:4px;left:4px}#counter{order:5}.box{padding:12px}body{font-size:14px}.transport{padding:8px}#play{min-width:66px}}
</style>
<header><div><small>Midgard　01　 /　 The Annex, Toronto</small><h1>The night shift</h1></div>
<nav><button id=day0>First evening</button><button id=day1>Next evening</button></nav></header>
<figure><canvas id=stage width=1984 height=793 aria-label="A resident and a raccoon encounter a bin in a Toronto lane"></canvas><span id=badge>Locked lid · Exposed fold</span></figure>
<nav class=transport><button id=play>Play</button><button id=prev aria-label="Previous turn">‹</button><button id=next aria-label="Next turn">›</button><input id=bar type=range min=0 value=0 aria-label=Turn><span id=counter></span><select id=speed aria-label="Playback speed"><option value=1>1×</option><option value=2>2×</option><option value=.5>½×</option></select></nav>
<section class=cards>
<article style="--a:#ffb778"><small>01　/　Resident</small><h3 id=ha></h3><p id=hw></p></article>
<article style="--a:#99deca"><small>02　/　Raccoon</small><h3 id=ra></h3><p id=rw></p></article>
<article style="--a:#b7b6ee"><small>03　/　Shared lane</small><h3 id=ea></h3><p id=ew></p></article>
</section>
<div class=grid>
<section class=box><h2>Change one condition</h2><p>Both choose from the same moment. Each sees only the evidence available to them.</p>
<nav id=preset><button id=both>Both</button><button id=aloneR>Raccoon alone</button><button id=aloneH>Resident alone</button></nav>
<div class=row><label for=delay>Extra turns at the stove</label><span><input id=delay type=range min=0 max=6 value=0><b id=dnum>0</b></span></div>
<div class=row><label><input type=checkbox id=windowOpen checked> Kitchen window open</label><label><input type=checkbox id=fold checked> Liner caught</label></div>
<div class=row><label><input type=checkbox id=rememberH checked> Resident remembers</label><label><input type=checkbox id=rememberR checked> Raccoon remembers</label></div>
<div class=row><button id=reset>Reset</button><button id=download>Save trace ↓</button></div>
</section>
<section class=box><h2>Who gets the scrap?</h2><p>Each evening starts with fresh refuse. The comparison holds the other settings fixed.</p>
<table><thead><tr><th>Who is present</th><th>First</th><th>Next</th></tr></thead><tbody id=results></tbody></table>
<div id=shift></div><nav id=survey></nav><p id=insight></p>
</section></div>
<details><summary>Inspect the decisions · select any turn to replay</summary><div id=ledger></div></details>
<details><summary>What the model assumes</summary>
<p><strong>One object, two interests.</strong> A locked bin contains refuse. A separate food-stained fold can protrude outside the seal. Only that scrap can be claimed. The resident values a clean lane and avoiding a repeat spill. The raccoon values reachable food and cover. Their captions express model decisions, not observed mental states.</p>
<p><strong>Separate evidence.</strong> A latch test produces a knock for one turn and resistance for the paw. An open window passes the knock. The resident can see movement from outside but cannot inspect the rim from the house. The animal detects scent, resistance, light and proximity. It never reads the resident’s plans. A bright doorway outweighs feeding at the default appetite. A first pull loosens the strip, a second frees it.</p>
<p><strong>Timing.</strong> Both choose the highest scoring available action using a frozen snapshot. The world applies both before the next observation. If a door opens during the final pull, it is too late to affect that pull. Positions are discrete sites, not measured metres. The picture interpolates between decisions. The lid stays locked by construction.</p>
<p><strong>Memory.</strong> Feeling resistance can teach the raccoon to skip the noisy latch next time. Finding the exposed strip can teach the resident to tuck in the next liner. Scuffs alone do not teach that remedy. The memory switches control carryover between evenings only. These are authored hypotheses. The runs test their consequences, not real wildlife behavior or general differences between species.</p>
<p>The simulation reuses the World Tree 02 revision and relation helpers. The lane, score rules and two inhabitants are specific to this study. The artwork is illustrative. The downloadable trace includes the observations behind each action.</p></details>
<footer><small>Midgard　 /　 One bin, two evenings</small><span class=quiet>Space to pause　 ·　 Arrows to step</span></footer>
<script>/*ENGINE*/
/*ART*/
const $=id=>document.getElementById(id),bg=new Image(),g=$('stage').getContext('2d')
const names={read:'Stay inside',follow:'Follow the scent',test:'Try the lid',check:'Open the door',wait:'Give it room',walk:'Approach the bin',clean:'Remove the strip',inspect:'Check the rim',return:'Go inside',finish:'Attend to the stove',hide:'Seek cover',leave:'Move on',pull:'Pull the strip',probe:'Feel along the rim',end:'Evening ends',absent:'Absent',gone:'Out of sight'}
const owners={raccoon:'Raccoon',kitchen:'Resident',inside:'Sealed inside',rim:'Still on rim'}
let cast='both',day=0,study,log,pos=0,playing=false,last=0,index=-1,ready=false
function config(which=cast){return {human:which!=='aloneR',animal:which!=='aloneH',window:$('windowOpen').checked,fold:$('fold').checked,rememberH:$('rememberH').checked,rememberR:$('rememberR').checked,delay:+$('delay').value}}
function active(id,v){$(id).setAttribute('aria-pressed',v)}
function ending(l){return l.at(-1).w.owner}
function compare(){
 let c=config();$('results').innerHTML=['both','aloneR','aloneH'].map(id=>'<tr><td>'+$(id).textContent+'</td>'+run(config(id)).nights.map(l=>'<td>'+owners[ending(l)]+'</td>').join('')+'</tr>').join('')
 $('survey').replaceChildren();let trial=[]
 for(let delay=0;delay<=6;delay++){
 let s=run({...config('both'),delay}),result=ending(s.nights[0]);trial.push(result)
 let b=document.createElement('button');b.textContent=delay+' · '+({kitchen:'H',raccoon:'R',inside:'–',rim:'–'})[result];b.setAttribute('aria-pressed',delay===c.delay&&cast==='both');b.onclick=()=>{cast='both';day=0;$('delay').value=delay;refresh()};$('survey').append(b)}
 $('shift').textContent='First evening together · H resident / R raccoon'
 $('insight').textContent=!c.fold?'No exposed food draws a visit.':!c.window?'The window blocks the knock at every delay.':'At two turns the door opens during the last pull. The raccoon notices it one turn later.'
}
function refresh(){
 study=run(config());$('dnum').textContent=$('delay').value
 for(let id of ['both','aloneH','aloneR'])active(id,id===cast)
 compare();select(day,true)
}
function select(d,start){
 day=d;log=study.nights[d];active('day0',!d);active('day1',d);$('bar').max=log.length-1
 $('ledger').replaceChildren();log.forEach((a,i)=>{let btn=document.createElement('button');btn.textContent=i+'　'+names[a.h.id]+' / '+names[a.r.id]+'　'+a.e.join(' ');btn.onclick=()=>seek(i);$('ledger').append(btn)})
 index=-1;seek(0);play(start)
}
function display(i){
 let a=log[i],w=a.w;index=i;$('counter').textContent='Turn '+i+' / '+(log.length-1);$('bar').value=i
 $('ha').textContent=names[a.h.id];$('hw').textContent=a.h.why;$('ra').textContent=names[a.r.id];$('rw').textContent=a.r.why
 if(!study.settings.animal){$('ra').textContent='Absent';$('rw').textContent='No visitor tonight.'}
 if(!study.settings.human){$('ha').textContent='Absent';$('hw').textContent='Nobody is home.'}
 $('badge').textContent='Locked lid　·　'+(w.food?'Exposed fold':owners[w.owner])
 $('ea').textContent=i===log.length-1?owners[w.owner]:w.noise?'A knock travels':w.x>=0?'Doorway lit':'Door closed'
 $('ew').textContent=a.e.join(' ')||(i===log.length-1?(w.prevent?'The resident has learned to tuck the liner.':w.knows?'The hard latch is a known dead end.':'No new evidence was gathered.'):!i&&day?(w.prevent?'The resident tucked in the fresh liner.':w.knows?'The raccoon remembers the rigid edge.':'Fresh refuse. No memory carried over.'):w.food?'An exposed strip carries a food scent. The contents remain sealed.':'No food scent remains outside the seal.')
 $('prev').disabled=i===0;$('next').disabled=i===log.length-1
}
function play(v){playing=v;last=performance.now();$('play').textContent=v?'Pause':pos>=log.length-1?'Replay':'Play'}
function seek(v){pos=Math.max(0,Math.min(log.length-1,v));display(Math.floor(pos));play(false);paint(last)}
function paint(t){if(ready)scene(g,bg,log[index],log[Math.min(log.length-1,index+1)],pos-index,t)}
function tick(t){if(playing&&ready){pos=Math.min(log.length-1,pos+Math.max(0,Math.min(100,t-last))*Number($('speed').value)/1210);if(Math.floor(pos)!==index)display(Math.floor(pos));if(pos===log.length-1)play(false);paint(t)}last=t;requestAnimationFrame(tick)}
for(let id of ['both','aloneR','aloneH'])$(id).onclick=()=>{cast=id;refresh()}
for(let id of ['windowOpen','rememberH','rememberR','fold','delay'])$(id).oninput=refresh
$('day0').onclick=()=>select(0,true);$('day1').onclick=()=>select(1,true)
$('reset').onclick=()=>{for(let id of ['windowOpen','rememberH','rememberR','fold'])$(id).checked=true;$('delay').value=0;day=0;cast='both';refresh()}
$('play').onclick=()=>{if(pos>=log.length-1)seek(0);play(!playing)}
$('prev').onclick=()=>seek(index-1);$('next').onclick=()=>seek(index+1)
$('bar').oninput=e=>seek(+e.target.value)
$('download').onclick=()=>{let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(study,null,2)],{type:'application/json'}));link.download='Midgard-01-trace.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)}
addEventListener('keydown',e=>{if(['INPUT','SELECT','BUTTON'].includes(e.target.tagName))return;if(['ArrowLeft','ArrowRight',' '].includes(e.key)){e.preventDefault();$(e.key===' '?'play':e.key==='ArrowLeft'?'prev':'next').click()}})
refresh();bg.onload=()=>{ready=true;paint(performance.now());requestAnimationFrame(tick)};bg.src="data:image/png;base64,PLATE"
</script></html>

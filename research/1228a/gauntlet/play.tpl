<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Lantern Crossing · Kurotani</title>
<style>
:root{color-scheme:dark;--gold:#f3c483;--ink:#0b151e;--soft:#afc3c9;--line:#cedfe128}
*{box-sizing:border-box}
body{background:#09131c;color:#f9f1dc;font:15px/1.5 system-ui,sans-serif;margin:0}
main{max-width:1250px;margin:auto;padding:0 clamp(16px,4vw,52px) 48px}
header,.actions,.brand,.tools,.controls,.bar,.versions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
header,.bar,.controls{justify-content:space-between}
header{padding:17px 0;border-bottom:1px solid var(--line)}
.brand{font:18px Georgia,serif;letter-spacing:.25em;gap:13px}
.brand svg{background:#b84e31;border-radius:3px;padding:2px;width:31px;height:34px}
button,select{font:550 13px/1.2 system-ui;color:inherit;background:#152631;border:1px solid var(--line);min-height:40px;padding:10px 14px;cursor:pointer;border-radius:6px;transition:background .2s}
button:hover,select:hover{background:#29424f}
button:focus-visible,summary:focus-visible,select:focus-visible{outline:2px solid #e7a457;outline-offset:3px}
button:disabled{cursor:default;opacity:.65}
#go{background:var(--gold);color:#2a1e10;font-weight:700;min-width:175px;font-size:15px;padding:12px 18px}
#go:hover{background:#ffdc9f}
#handoff{color:#f5d7a6;background:transparent;border-color:#a88658a6}
#handoff:hover{background:#452f24}
#edition,.tag{font:650 10px/1.5 system-ui;letter-spacing:.18em;text-transform:uppercase;color:var(--gold)}
#edition{color:var(--soft);margin-right:9px}
h1,h2{font:normal clamp(29px,3.9vw,46px)/1.12 Georgia,serif;letter-spacing:-.025em;margin:0}
h2{font-size:24px}
p{color:var(--soft);margin:.36em 0 0}
.bar{margin:21px 0 16px;gap:12px}
.bar p{font-size:clamp(14px,1.4vw,16px)}
#picture{position:relative;overflow:hidden;background:#132430;border-radius:8px;box-shadow:0 0 0 1px var(--line)}
canvas{display:block;width:100%;height:clamp(248px,min(51vh,48vw),625px)}
#picture:after{content:"";display:block;position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 45px #01071255}
#view{position:absolute;right:14px;top:14px;background:#09131ce3;z-index:1;font-size:12px;min-height:31px;padding:7px 11px}
.controls{padding:16px 0 19px;border-bottom:1px solid var(--line)}
#status{font:21px Georgia,serif}#hint{font-size:13px;color:var(--soft);margin-top:4px}
#status[data-result=safe]{color:#8ddbc6}
#status[data-result=exposed],#status[data-result=blocked]{color:#f1a479}
summary{font-size:14px;font-weight:550;color:#d8e0dd;cursor:pointer;padding:15px 0}
summary::marker{color:var(--gold)}
details[open]{padding-bottom:16px}
.versions{align-items:end;gap:12px 16px;margin:2px 0 10px}
label{font-size:13px;display:grid;gap:6px;color:var(--soft)}
select{color:#fff0d9}
.note,.data{font-size:14px;color:var(--soft);max-width:72ch}
.study{display:grid;grid-template-columns:1fr 1fr;gap:30px;border-top:1px solid var(--line);margin-top:20px;padding:21px 0}
.study h2{margin:6px 0 12px}
table{width:100%;border-collapse:collapse;font-size:14px;margin:12px 0}
td,th{border-bottom:1px solid var(--line);text-align:left;padding:6px 6px 6px 0}
th{font-size:12px;color:#b1c4ca}
tr[data-chosen=yes]{color:var(--gold)}
#apply{color:var(--gold)}
@media(max-width:720px){
 header{padding:12px 0}.brand{font-size:15px}.brand svg{width:27px;height:29px}
 #edition{display:none}.bar{margin:14px 0}.study{grid-template-columns:1fr;gap:16px}.actions{gap:6px}
 .controls{padding:13px 0}.actions{width:100%}.actions button{padding:9px;min-height:44px}
 #go{min-width:0;padding:10px;font-size:14px;flex:1}#view{top:9px;right:9px}
 #status{font-size:19px}.versions{gap:10px}.versions select{padding:9px}
}
</style>
</head><body>
<main>
<header>
<div class="brand"><svg viewBox="0 0 30 30" aria-hidden="true" stroke="#ffe9c9" stroke-width="1.35" fill="none"><path d="M6 6h18M8 23h14M15 2v4M15 23v5M10 6q-9 7 0 17m10-17q9 7 0 17M13 6q-4 7 0 17m4-17q4 7 0 17M5 15h20"/></svg>KUROTANI</div>
<div class="tools"><span id="edition"></span><button id="handoff" title="Download a paused, playable copy of this moment">Save visit ↓</button></div>
</header>
<section class="bar"><div>
<h1>The Lantern Crossing</h1>
<p>You’re the courier in teal. Watch the keeper light the inn lamp. Pull the cord to put it out and cross before it’s lit again.</p>
</div></section>
<div id="picture"><canvas id="scene" aria-label="A courier waits on the right. A keeper with a hand lantern tends the street lamp to the left."></canvas><button id="view" title="Switch the picture without changing the patrol">Ink view</button></div>
<section class="controls">
<div role="status"><div id="status"></div><div id="hint"></div></div>
<div class="actions"><button id="go">Start watch</button><button id="pause">Pause</button><button id="reset">Restart</button></div>
</section>
<details id="bench">
<summary>Change the crossing &amp; inspect the evidence</summary>
<div class="versions">
<label>Courier · restarts the watch<select id="body"><option value="Walker">Walker · 3 s</option><option value="Runner">Runner · ⅔ s</option><option value="Laden">Laden · 6 s</option></select></label>
<label>Next inspection<select id="delay"><option value="0.6">0.6 seconds</option><option value="1.2">1.2 seconds</option></select></label>
<button id="step">Step one tick</button><span class="data" id="clock"></span>
</div>
<p class="note">The keeper commits to an inspection when the flame catches. Editing its length afterwards changes the next inspection. Restart to apply the new length from the beginning.</p>
<div class="study"><section>
<div class="tag">01 &nbsp; Kurotani</div>
<h2>What should the player be able to do?</h2>
<label>Intention for a fresh watch<select id="brief"><option value="original">Make timing matter</option><option value="alternate">Let me leave at either moment</option></select></label>
<table><thead><tr><th>Body</th><th>After lighting</th><th>After turning</th></tr></thead><tbody id="evidence"></tbody></table>
<p class="note" id="why"></p>
<div class="versions"><button id="apply">Start with this choice</button></div>
</section><section>
<div class="tag">02 &nbsp; Tandem</div><h2>When does trust matter?</h2>
<p class="note">Two workers, one delivery. Ren has seven units of effort. Keep their abilities fixed and change Ren’s trust in Iva. Check the job at turn ten.</p>
<table><thead><tr><th>Load</th><th>Trust −1</th><th>Trust 0</th></tr></thead><tbody id="cargo"></tbody></table>
<p class="note">At the middle weight, a change in trust can make the lift possible. Give Ren watch duty and the lift stays unfinished in both trials.</p>
</section></div>
<p class="note">The tables show runs made when this file was built. Try a different departure. There may be more than one opening. Save a visit during a crossing and open the downloaded HTML to continue it.</p>
</details>
</main>
<!--__LICENSES__-->
<script type="importmap">__IMPORTS__</script>
<script type="module">
import * as T from 'three'
import {build} from 'village'
import {machine} from 'machine'
import {keeper} from 'keeper'
import {patrol,ward} from 'watch'
import {simulation} from 'simulation'
import {posts} from 'posts'
import {crossing} from 'crossing'
import {projection} from 'projection'
const seed=__SEED__,study=__STUDY__
const el=id=>document.getElementById(id)
const scene=new T.Scene(),world=build(T,scene,machine),actor=keeper(T,scene,world)
const street=ward(world),fixtures=posts(T,scene,street.lamps)
const c=crossing(simulation(seed.village,actor,street,patrol),street,seed.village)
const paint=projection(T,scene,world,fixtures,street,el('scene'))
let ink=location.hash==='#ink',running=false,previous=0,frame=0,debt=0,fresh=true
const done=s=>!['ready','crossing'].includes(s.phase)
el('edition').textContent=seed.village+'  ·  Night watch'
function hud(s){
 const p=s.phase,end=done(s),st=el('status')
 st.dataset.result=p
 st.textContent=({ready:fresh?'Wait for the keeper to turn away.':running?'Choose your moment.':'The street is still.',
  crossing:running?'Crossing the street…':'Paused in the street.',safe:'Across in darkness.',
  exposed:'The lamp caught you.',blocked:'The path was blocked.'})[p]
 el('hint').textContent=({ready:fresh?s.body+'  ·  Start the watch, then press Space to cross.':'Pull once to douse the lamp and move.',
  crossing:'The cord is spent. The lamp must stay dark.',safe:'The courier cleared the lane before the lamp returned.',
  exposed:'Try another moment. Watch the keeper’s shoulders.',blocked:'Let the keeper pass, then try again.'})[p]
 el('go').textContent=end?'Try again':fresh?'Start watch':p==='ready'?'Pull cord & cross':running?'Crossing…':'Resume crossing'
 el('go').disabled=p==='crossing'&&running
 el('pause').textContent=running?'Pause':'Resume'
 el('pause').disabled=fresh||end
 el('step').disabled=end
 el('clock').textContent='Tick '+s.tick+(s.depart===null?'':'  ·  Left at '+s.depart)
 el('body').value=s.body;el('delay').value=s.delay
}
function render(){
 const s=c.inspect()
 if(!paint(s,ink)){ink=true;el('view').disabled=true}
 el('view').textContent=el('view').disabled?'Ink view':ink?'3D view':'Ink view'
 hud(s)
}
function pause(){
 running=false;cancelAnimationFrame(frame);hud(c.inspect())
}
function loop(now){
 if(!running)return
 debt+=Math.max(0,Math.min(150,now-previous))*.06;previous=now
 const n=Math.floor(debt);debt-=n
 if(n){c.advance(n);if(done(c.inspect()))pause();render()}
 if(running)frame=requestAnimationFrame(loop)
}
function play(){
 if(running||done(c.inspect()))return
 fresh=false;running=true;previous=performance.now();debt=0
 hud(c.inspect());frame=requestAnimationFrame(loop)
}
function restart(options={...seed.options,body:el('body').value,inspection:+el('delay').value}){
 pause();c.start(options);c.advance(150);fresh=true;render()
}
function act(){
 const s=c.inspect()
 if(done(s)){restart();play();return}
 if(fresh||s.phase==='crossing'){play();return}
 c.cross();render();play()
}
function table(id,rows,chosen,key){
 el(id).replaceChildren(...rows.map(x=>{
  const tr=document.createElement('tr')
  tr.dataset.chosen=key(x.proposal)===key(chosen)?'yes':'no'
  for(const t of [key(x.proposal),...x.observations.runs.map(v=>v.outcome)]){
   const td=document.createElement('td');td.textContent=t;tr.append(td)
  }
  return tr
 }))
}
const condition=()=>study.conditions.find(row=>row.delay===+el('delay').value)
function evidence(){
 const row=condition(),pick=row[el('brief').value].seed,obs=row.original.decisions[0].observations
 table('evidence',row.original.decisions,pick,x=>x.body)
 table('cargo',study.cargo.decisions,study.cargo.seed,x=>x.kg+' kg')
 el('why').textContent=pick.body+' fits this intention. With a fresh '+row.delay+' s inspection, pull 0.3 s after lighting or after a 30° turn. These trials began at ticks '+obs.runs.map(r=>r.depart).join(' and ')+' of a 60 Hz clock.'
}
el('go').onclick=act
el('pause').onclick=()=>running?pause():play()
el('reset').onclick=()=>restart()
el('view').onclick=()=>{ink=!ink;render()}
el('step').onclick=()=>{pause();fresh=false;c.advance(1);render()}
el('body').onchange=()=>restart()
el('delay').onchange=()=>{c.revise(+el('delay').value);render();evidence()}
el('brief').onchange=evidence
el('apply').onclick=()=>{restart(condition()[el('brief').value].seed);el('bench').open=false;el('go').focus()}
addEventListener('keydown',e=>{
 if(e.code!=='Space'||/SELECT|SUMMARY|INPUT/.test(e.target.tagName))return
 if(e.target.tagName==='BUTTON'&&e.target!==el('go'))return
 e.preventDefault();if(!e.repeat)act()
})
addEventListener('resize',render)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause()})
const inherited=MojuloVisit.register({id:'kurotani-crossing-'+seed.village.toLowerCase(),version:1,pause,capture:c.save,restore:c.load})
if(inherited){fresh=false;render()}else restart(seed.options)
evidence()
window.trial={c,render,pause,play,playing:()=>running}
</script>
</body></html>

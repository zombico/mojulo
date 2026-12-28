<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Keeper at the Inn · Kurotani</title>
<style>
:root{color-scheme:dark;--gold:#f6ca83;--line:#ffffff24;--soft:#b9c6cd;--ink:#0a121c}
*{box-sizing:border-box}body{margin:0;background:#070e16;color:#f9f2e3;font:15px/1.4 system-ui,sans-serif}
main{max-width:1550px;margin:auto;padding:0 clamp(16px,3.5vw,60px) 25px}
header,.row,nav,.transport,.tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
header{justify-content:space-between;padding:17px 0}
.word{font:17px Georgia,serif;letter-spacing:.27em;display:flex;gap:13px;align-items:center}
.seal{display:grid;place-items:center;background:#b04530;width:30px;height:32px;border-radius:3px}
.seal svg{width:25px}.eyebrow,.label,.stamp,.count{font:600 10px/1.45 system-ui;letter-spacing:.17em;text-transform:uppercase;color:var(--gold)}
.stamp{font-size:11px;color:var(--soft);letter-spacing:.12em}button,select{font:500 13px/1.2 system-ui;border:1px solid var(--line);color:inherit;border-radius:6px;padding:10px 13px;cursor:pointer;background:#172430;min-height:38px}
button:hover,select:hover{background:#2d4050;border-color:#89949a}button:focus-visible,select:focus-visible{outline:2px solid #fad087;outline-offset:2px}
button[aria-pressed=true],.primary{background:var(--gold);color:#20170c;border-color:var(--gold);font-weight:650}
.primary:hover{background:#ffe1ad}button:disabled{cursor:default;opacity:.5}
#handoff{border-color:#a8895b;color:#ffda99;background:#121922}
#stage{position:relative;background:#091321;overflow:hidden;border-radius:11px;box-shadow:0 0 0 1px var(--line);height:clamp(350px,54vh,840px)}
canvas{display:block;width:100%;height:100%;touch-action:none}
#lens,.caption,.corner{position:absolute;pointer-events:none}
#lens{inset:0;background:linear-gradient(180deg,#060d16a1,transparent 23%,transparent 54%,#050d18c9)}
#stage.directed #lens{background:radial-gradient(ellipse at var(--x,50%) var(--y,52%),#ffc25b0b,transparent 28%,#030a18aa 100%),linear-gradient(transparent 59%,#050b14c2)}
.caption{left:clamp(16px,2.5vw,42px);bottom:22px;text-shadow:0 2px 9px #000}
h1{font:400 clamp(27px,3vw,48px)/1.1 Georgia,serif;letter-spacing:-.03em;margin:5px 0}
.corner{top:18px;left:21px;right:21px;display:flex;justify-content:space-between;gap:8px;text-shadow:0 1px 3px #000}
#clock,#progress{font:12px/1.4 ui-monospace,monospace;color:#fff8e6}
#clock,#status{background:#07101cbe;padding:7px 11px;border-radius:5px;backdrop-filter:blur(9px)}
#status{font-size:13px;color:#ffe1a8}
.transport{padding:14px 0;border-bottom:1px solid var(--line);justify-content:space-between}
#play{min-width:102px}
nav select{max-width:154px}
.grid{display:grid;grid-template-columns:1.25fr 1fr .96fr;gap:3vw;padding:21px 0 10px}
.label{display:block;margin:0 0 10px}
h2{font:400 23px/1.18 Georgia,serif;margin:0 0 7px}p{font-size:14px;color:var(--soft);margin:6px 0 11px;max-width:54ch}
#lights{display:grid;grid-template-columns:1fr 1fr;gap:7px}#lights button{text-align:left;padding:11px 9px}
#lights button:before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;margin:0 9px 1px 0;background:#67798a}
#lights button.lit:before{background:#faca7d;box-shadow:0 0 8px #e1973b}#lights button.out{border-color:#cd825b}
#log{padding:0;margin:0;list-style:none;font-size:13px}
#log li{padding:3px 0;display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #ffffff12}
#log time{font:12px/1.5 monospace;color:var(--soft)}#log li:last-child{color:var(--gold)}
summary{font-size:13px;color:var(--soft);cursor:pointer}details{padding-top:14px;border-top:1px solid var(--line)}details p{max-width:96ch}
#error{background:#673322;padding:12px;color:white}.quiet{background:transparent}
@media(max-width:960px){.grid{grid-template-columns:1fr 1fr}.grid section:last-child{grid-column:1/-1}#stage{height:clamp(320px,48vh,555px)}}
@media(max-width:630px){header{padding:12px 0}.word{font-size:14px}.stamp{display:none}#stage{height:43vh;min-height:290px}.grid{grid-template-columns:1fr;gap:17px}.corner{top:10px;left:10px;right:10px}button,select{padding:9px 10px;font-size:12px}.caption{bottom:14px}.row,nav,.tools{gap:5px}.transport{gap:8px}.grid section:last-child{grid-column:auto}#play{min-width:84px}#clock,#status{font-size:11px}.grid{padding-top:15px}nav select{max-width:130px}}
</style></head><body>
<main>
<header><div class="word"><span class="seal"><svg viewBox="0 0 28 28" fill="none" stroke="#ffe7ba" stroke-width="1.5"><path d="M5 7h18M8 22h12M14 3v4M10 7q-8 7 0 15m8-15q8 7 0 15M12 7q-4 7 0 15m4-15q4 7 0 15M14 22v4"/></svg></span>KUROTANI</div><div class="row"><span class="stamp" id="edition">VILLAGE · NIGHT WATCH</span><button id="handoff">Save visit ↓</button></div></header>
<div id="error" role="alert" hidden></div>
<div id="stage">
<canvas id="screen" aria-label="Kurotani night watch. Drag to turn the view and scroll to change distance."></canvas>
<div id="lens"></div>
<div class="corner"><span id="status">Lighting the street…</span><span id="clock"></span></div>
<div class="caption"><div class="eyebrow" id="camera">VILLAGE &nbsp; / &nbsp; INN STREET</div><h1>The Keeper at the Inn</h1></div>
</div>
<div class="transport">
<div class="row"><button class="primary" id="play">▶︎ Resume</button><button id="step" title="Advance one tick">Step</button><button id="skip">+1 sec</button><button id="replay" class="quiet">↻ Replay</button></div>
<nav aria-label="Camera controls">
<select id="view" aria-label="View"><option value="inn">Inn street</option><option value="follow">Follow keeper</option><option value="dual">Street + map</option><option value="map">Overhead map</option><option value="bridge">Bridge</option><option value="shrine">Shrine road</option><option value="reed">Reed · portrait</option><option value="flint">Flint · portrait</option></select>
<button id="near" aria-pressed="false">Closer</button><button id="director" aria-pressed="false">Directed</button><button class="quiet" id="clear" title="Rebuild the view from this moment">Reset view</button>
</nav>
</div>
<div class="grid">
<section><span class="label">01 &nbsp; / &nbsp; The watch</span><h2 id="mission">The inn lamp has gone out.</h2><p id="hint">Resume to watch the keeper approach. Or light the lamp first and see what the keeper does.</p><div class="tools"><button id="healthy" class="quiet">Quiet patrol</button><button id="inspect">Jump to check</button></div></section>
<section><span class="label">02 &nbsp; / &nbsp; Intervene</span><div id="lights"><button></button><button></button><button></button><button></button></div><p id="sight"></p></section>
<section><span class="label">03 &nbsp; / &nbsp; Keeper’s record</span><ol id="log"></ol><p><label>Next check &nbsp;<select id="rule"><option value="0.6">0.6 seconds</option><option value="1.2">1.2 seconds</option></select></label></p><p id="pending"></p></section>
</div>
<details><summary>How to play, revise and pass on a visit</summary>
<p>Restore all three lamps and see the keeper return to patrol. The glow dots in the controls show the current light states. Your view can see farther than the keeper. Moving the camera never sends a signal.</p>
<p>Press Space to pause or resume. Step advances one tick at 60 ticks per second. Drag the street to look around, scroll to change distance or select a different camera. Directed adds emphasis to the current subject. Reset view rebuilds the display. The map also works without WebGL.</p>
<p>Jump to check starts a fresh incident and stops midway through the first inspection. Change Next check, then save. Open the downloaded page, resume and watch when the keeper returns. After the keeper verifies the lamp, douse it again to try the new delay. Replay and Quiet patrol start fresh runs with the original delay.</p>
<p>The downloaded HTML contains the editable game and current moment. Open visits from trusted sources only. No browser storage or network is needed. This experimental file is separate from a private Studio backup.</p>
</details>
</main>
<!--LICENSES-->
<script type="importmap">MODULES</script>
<script type="module">
import * as T from 'three'
import {build} from 'village'
import {machine} from 'machine'
import {keeper} from 'keeper'
import {patrol,ward} from 'watch'
import {simulation} from 'simulation'
import {display} from 'display'
import {posts} from 'posts'
const $=s=>document.querySelector(s),name='VILLAGE'
const scene=new T.Scene(),world=build(T,scene,machine),actor=keeper(T,scene,world)
const street=ward(world),fixtures=posts(T,scene,street.lamps)
const game=simulation(name,actor,street,patrol)
let running=false,previous=0,debt=0,frame=0
const test=location.hash==='#meter'
const ui=test?null:display(T,scene,world,actor,street,fixtures,game)
function render(){ui?.paint(running)}
function pause(){running=false;cancelAnimationFrame(frame);render()}
function loop(now){
 if(!running)return
 debt+=Math.max(0,Math.min(250,now-previous))*.06;previous=now
 const n=Math.floor(debt);debt-=n
 if(n>0){game.advance(n);render()}
 frame=requestAnimationFrame(loop)
}
function play(){
 if(running)return pause()
 running=true;previous=performance.now();debt=0;frame=requestAnimationFrame(loop);render()
}
function seek(incident,n,go=false){
 running=false;cancelAnimationFrame(frame)
 game.start(incident);game.advance(n);ui?.reset(false);render()
 if(go)play()
}
$('#play').onclick=play
$('#step').onclick=()=>{pause();game.advance(1);render()}
$('#skip').onclick=()=>{pause();game.advance(60);render()}
$('#replay').onclick=()=>seek(true,0,true)
$('#healthy').onclick=()=>seek(false,0,true)
$('#inspect').onclick=()=>seek(true,240)
$('#rule').onchange=e=>{game.act('delay',Number(e.target.value));render()}
Array.from($('#lights').children).forEach((button,i)=>button.onclick=()=>{
 const s=game.read()
 game.act(i===3?'fuel':i,i===3?!s.fuel:!s.lamps[i]);render()
})
addEventListener('keydown',e=>{
 if(e.code==='Space'&&!e.repeat&&!/SELECT|BUTTON|INPUT|SUMMARY/.test(e.target.tagName)){e.preventDefault();play()}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause()})
if(!MojuloVisit.register({id:'kurotani-'+name.toLowerCase(),version:1,
 pause,capture:game.capture,restore:game.restore}))game.advance(90)
render()
window.study={...game,play,pause,render,ui,playing:()=>running}
</script>
</body></html>

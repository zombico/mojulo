// Generate one offline viewer from the recorded PNGs, without external scripts.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const dir=process.argv[2]
if(!dir)throw Error('Pass the output directory from replay.mjs')
const images=Object.fromEntries(['light','blocked','turned','sun','approach','reopened'].map(name=>
  [name,'data:image/png;base64,'+readFileSync(join(dir,name+'.png')).toString('base64')]))
writeFileSync(join(dir,'Shrine-Harbour-24A.html'),`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Prime World · Shrine harbour</title>
<style>
*{box-sizing:border-box}body{background:#10191f;color:#f4eedf;font:16px/1.5 system-ui;margin:0}
main{max-width:1150px;margin:auto;padding:clamp(14px,3vw,40px)}
header,nav,footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
small,footer{font:12px monospace;letter-spacing:1px;color:#9bc5be}h1{font:normal clamp(30px,5vw,58px) Georgia;margin:14px 0 20px}
nav{justify-content:start;margin-bottom:16px}button{font:inherit;cursor:pointer;border:1px solid #50636a;background:none;color:inherit;padding:7px 16px;border-radius:22px}
button[aria-pressed=true]{color:#14191b;background:#ffc28d;border-color:#ffc28d}
#view{position:relative;aspect-ratio:1200/620;overflow:hidden;border-radius:9px}
img{position:absolute;width:100%;height:100%}#a{clip-path:inset(0 calc(100% - var(--cut)) 0 0)}
i{position:absolute;top:0;bottom:0;left:var(--cut);width:2px;background:white;box-shadow:0 0 3px black}
input{width:100%;margin:12px 0;accent-color:#ffc28d;cursor:ew-resize}
footer{color:#ffce9c}p{max-width:75ch;color:#c9d8dc}
</style>
<main><header><small>MOJULO / PRIME WORLD</small><small>24A &nbsp;·&nbsp; CPU REPLAY &nbsp;·&nbsp; 1200 × 620</small></header>
<h1>From Iva’s side of the crossing</h1>
<nav><button>Material</button><button>Sunlight</button><button>Joint push</button></nav>
<div id="view"><img id="b"><img id="a"><i></i></div>
<input id="cut" aria-label="Comparison divider" type="range" min="0" max="100" value="50">
<footer><span id="left"></span><span id="right"></span></footer>
<p id="note"></p><small>Drag the divider to compare recorded frames. No live simulation.</small></main>
<script>
const images=${JSON.stringify(images)}
const pairs=[
 ['light','blocked','Light only','Stillwater + Rill','The same camera and faces, with fitted surface detail and the archived 47-pour season applied. The deposits change colour only.'],
 ['turned','sun','Pale sunlight','Amber sunlight','Iva looks 25 degrees to the side. The sun colour changes while the camera, geometry and material history stay fixed.'],
 ['approach','reopened','Before help','After the joint push','Ren declines while on duty and then while thirsty. After water arrives he helps Iva move the crate east. Reopening the save reproduces the right frame.']
]
const el=id=>document.getElementById(id),buttons=document.querySelectorAll('button')
function draw(){el('view').style.setProperty('--cut',el('cut').value+'%')}
buttons.forEach((btn,index)=>btn.onclick=()=>{
 const [a,b,l,r,n]=pairs[index]
 buttons.forEach(t=>t.setAttribute('aria-pressed',String(t===btn)))
 el('a').src=images[a];el('b').src=images[b];el('a').alt=l;el('b').alt=r
 el('left').textContent=l;el('right').textContent=r;el('note').textContent=n
 el('cut').value=50;draw()
})
el('cut').oninput=draw;buttons[0].click()
</script></html>`,{flag:'wx'})

import fs from 'node:fs'
const {rain,roof,trace,calls,hits,tickMs}=JSON.parse(fs.readFileSync('take.json'))
if(trace.length!==720||[...rain].some((x,i)=>Number(x===roof[i])!=trace[i]))throw Error('Unexpected take')
fs.writeFileSync('Rain-Pavilion.html',`<!doctype html>
<html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Rain Pavilion</title>
<style>
*{box-sizing:border-box}body{margin:auto;background:#f7f4e6;color:#103b3c;max-width:1120px;padding:3vh 4vw;font:16px Arial,sans-serif}
header,.row,footer{display:flex;align-items:center;justify-content:space-between;gap:10px}
h1{font:normal clamp(42px,8vw,96px)/1 Georgia;letter-spacing:-.065em;margin:10px 0 16px}
small,button,select,footer,.row{font:bold 12px monospace;letter-spacing:.04em}
strong{font:normal clamp(26px,4vw,46px) Georgia;display:block}
canvas{display:block;width:100%}#scene{background:#103b3c}
.row{padding:12px 0;flex-wrap:wrap}
#status{padding:5px 10px;background:#c5e7c7}
.track{position:relative;margin:5px 0 12px}#bar{height:48px}input{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:ew-resize}
.track:focus-within{outline:2px solid teal}
button,select{background:transparent;color:inherit;padding:10px;border:1px solid #78918a;cursor:pointer}
button:hover,button.active,#play{background:#103b3c;color:#fffbe9}
#play{min-width:83px}
#turns{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}
#turns button{text-align:left;line-height:1.65}
#turns b{display:block;font:normal 22px Georgia}
footer{border-top:1px solid;padding-top:12px;margin-top:18px;flex-wrap:wrap}
p{margin:9px 0;line-height:1.4;font-size:15px}
@media(max-width:600px){small,.row,button,footer,select{font-size:10px}#turns b{font-size:17px}button,select{padding:7px}#scene{height:56vw}h1{font-size:10vw}.row{gap:5px}p{font-size:14px}}
</style>
<small>MANDALA &nbsp; / &nbsp; FIELD RECORDING &nbsp; 01</small>
<header><h1>Rain Pavilion</h1><small><strong>${(hits/7.2).toFixed(1)}%</strong>PROTECTED</small></header>
<canvas id=scene width=1800 height=640 aria-label="Moving yellow shelter between coast and inland"></canvas>
<div class=row><span id=status></span><span id=rule></span><span id=time></span></div>
<div class=track><canvas id=bar width=2160 height=96></canvas><input type=range id=scrub min=0 max=719 value=0 aria-label="Scrub recording"></div>
<div class=row><div><button id=play>Ⅱ Pause</button> <select id=speed aria-label="Replay speed"><option value=".125">⅛×</option><option selected value=".25">¼×</option><option value=".5">½×</option><option value="1">1×</option></select></div><span>${hits} PROTECTED &nbsp; <span style="color:#b74228">■ ${720-hits} MISSED</span></span></div>
<p>One roof, two pads. The shelter follows the last rain or predicts the opposite side. Six misses in eight ticks trigger a rethink.</p>
<small>JUMP TO A STRATEGY CHANGE ↓</small><div id=turns></div>
<footer><span>36 SECONDS &nbsp; / &nbsp; 20 TICKS PER SECOND</span><span>720 TICKS &nbsp; · &nbsp; ${calls.length} CHANGES</span></footer>
<script>
const {rain,roof,trace,calls,tickMs}=${JSON.stringify({rain,roof,trace,calls,tickMs})}
const $=id=>document.getElementById(id), c=$('scene').getContext('2d'), b=$('bar').getContext('2d')
c.scale(2,2)
const ink='#103b3c',gold='#ffd65f',red='#ff7753',mint='#acf0d8'
function line(x,y,X,Y,color,w=1){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
function disk(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function poly(points,col){c.fillStyle=col;c.beginPath();for(let p of points)c.lineTo(...p);c.closePath();c.fill()}
function draw(t){
let i=Math.floor(t),x=roof[i]=='C'?225:675,r=rain[i]=='C'?225:675,hit=x==r
let g=c.createLinearGradient(0,0,0,320);g.addColorStop(0,'#082832');g.addColorStop(1,'#397e76');c.fillStyle=g;c.fillRect(0,0,900,320)
disk(450,85,43,'#ffb279')
for(let j=0;j<3;j++){
let pts=[[0,320]]
for(let a=0;a<=900;a+=2)pts.push([a,166+31*j+26*Math.sin(a/88+j*1.3)+9*Math.cos(a/44+j)-Math.max(0,a-460)*.13])
poly([...pts,[900,320]],['#387872','#245b57','#124444'][j])
}
c.fillStyle=ink;c.fillRect(0,236,900,84)
for(let j=0;j<230;j++){let a=j*177.71%900,y=238+j*37.2%80;line(a,y,a+5+j%26,y,'#28625e')}
for(let a of [225,675]){
c.fillStyle=a==r&&!hit?red:'#f4efd7';c.fillRect(a-104,232,208,6)
for(let k of [-90,90])line(a+k,238,a+k,260,'#091f27',6)
c.textAlign='center';c.font='bold '+(innerWidth<600?26:18)+'px monospace';c.fillText(a==225?'C O A S T':'I N L A N D',a,291)
}
for(let j=0;j<115;j++){
let a=r-99+j*73.4%198,y=(j*41+t*19)%270-30,end=hit?130+Math.abs(a-x)*.34:231
if(y<end)line(a+3,y,a,Math.min(y+10+j%14,end),mint,1.6)
if(j%3==0){let u=(t*.22+j*.135)%1;disk(a+u*7,end-18*u*(1-u)*4,2.4*(1-u),hit?mint:red)}
}
for(let k of [-82,82])line(x+k,165,x+k,232,gold,4)
poly([[x-122,170],[x,124],[x+122,170]],gold)
poly([[x,124],[x+122,170],[x+43,170]],'#ee9e45')
poly([[x,124],[x-122,170],[x-43,170]],'#fff2af')
line(x-122,171,x+122,171,'#ffe995',4)
disk(x,122,5,gold)
let idx=calls.filter(a=>a.t<=i).length
$('status').textContent=(hit?'PROTECTED':'MISSED')+' · '+(r==225?'COAST':'INLAND')
$('status').style.background=hit?mint:red
$('rule').textContent=(idx?calls[idx-1].response:'S')=='F'?'PREDICT OPPOSITE':'FOLLOW LAST'
$('time').textContent=(i*tickMs/1000).toFixed(2)+'s / #'+i
$('scrub').value=i
b.clearRect(0,0,2160,96)
for(let j=0;j<720;j++){let ok=trace[j]=='1';b.fillStyle=ok?'#6ba799':'#ec5937';b.fillRect(j*3,ok?38:19,3,ok?32:60)}
for(let [k,a] of calls.entries()){b.fillStyle=ink;b.fillRect(a.t*3,0,4,94);$('turns').children[k].classList.toggle('active',idx==k+1)}
b.fillStyle=ink;b.fillRect(3*i-6,0,15,96);b.fillStyle=gold;b.fillRect(3*i-2,0,7,96)
}
let t=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,last=performance.now()
function toggle(v){playing=v;$('play').textContent=v?'Ⅱ Pause':'▶ Play'}
function jump(v){toggle(false);draw(t=+v)}
calls.forEach((a,k)=>{let el=document.createElement('button')
el.innerHTML='0'+(k+1)+' / '+(a.t*.05).toFixed(2)+'s<b>'+(a.response=='F'?'Follow → Flip':'Flip → Follow')+'</b>'+(+a.packet[3]+ +a.packet[4])+' flips in 8 ticks'
el.onclick=()=>jump(a.t);$('turns').append(el)})
$('scrub').oninput=e=>jump(e.target.value)
$('play').onclick=()=>toggle(!playing)
toggle(playing);draw(0)
function frame(now){if(playing){t=(t+Math.min(now-last,100)*$('speed').value/tickMs)%720;draw(t)}last=now;requestAnimationFrame(frame)}requestAnimationFrame(frame)
</script></html>`)

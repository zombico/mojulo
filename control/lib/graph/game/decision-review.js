// An offline edition of the measured flight. It never drives the game or writes a save.
export function decisionReview(report,recipe) {
  const data=JSON.stringify({report,recipe}).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Crossing review · Mojulo</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:960px;padding:5vw 4vw;background:#111723;color:#fcf6ea;font:16px/1.5 system-ui}
header,section,footer{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
small,footer{color:#b1bfd0}header{letter-spacing:.13em;font-size:.78rem}h1{font-size:clamp(26px,4vw,44px);letter-spacing:-.04em;line-height:1.15;margin:.6em 0 .25em}
canvas{display:block;width:100%;margin:16px 0 4px;background:#192433;border-radius:14px}input{width:100%;accent-color:#ffdb89}
button,a{font:inherit;color:inherit;border:1px solid #617188;background:none;border-radius:9px;padding:7px 15px;text-decoration:none;cursor:pointer}
button:first-child{background:#ffdb89;color:#151b28;border-color:transparent;min-width:105px}
section{justify-content:start;margin:12px 0}output{margin-left:auto;font-variant-numeric:tabular-nums}
p{color:#c9d3df}footer{border-top:1px solid #465264;padding:18px 0;font-size:.85em}
</style><header>MOJULO / CROSSING REVIEW <small id="edition"></small></header>
<h1></h1><p id="caption"></p><section id="outcomes"></section>
<canvas width="1440" height="600" aria-label="Height versus displacement along the crossing, in metres"></canvas>
<input aria-label="Replay tick" type="range" min="0" value="0">
<section><button id="play">Replay</button><button id="choice">At the press</button><output></output></section>
<p id="scope"></p><footer><span id="source"></span><a download="decision.json">Save replay recipe</a></footer>
<script type="application/json" id="data">${data}</script>
<script>
const $=s=>document.querySelector(s),{report:r,recipe}=JSON.parse($('#data').textContent);
const {recording:t}=recipe.rehearse.decision,cut=t.fork-t.takeoff,lines=r.traces;
$('h1').textContent='Floor '+t.route.at(-2)+' → '+t.route.at(-1);
$('#edition').textContent=r.replayed?'REPLAY':'FIRST RUN';
$('#caption').textContent='From spawn via '+t.route.join(' → ')+'. Same steering and hold. Only the '+(cut?'second ':'')+'jump press changes at tick '+cut+'.';
$('#source').textContent='Built level '+r.source+(r.levelChanged?' · inputs from '+t.source:'');
$('#scope').textContent=r.scope+' The chart shows height along the crossing in metres. Each dot is a recorded position.';
$('a').href=URL.createObjectURL(new Blob([JSON.stringify(recipe,null,2)],{type:'application/json'}));
const arrival=r.withPress.landing;
if(arrival){
  const m=arrival.material;
  const detail=m.status==='observed'?'New marks on this tick '+m.added+' · '+(m.contact?'on':'off')+' the patch':
    m.status==='absent'?'No field attached':'No contact reading';
  $('#scope').textContent+=' First arrival on floor '+arrival.floor+' at tick '+arrival.tick+'. '+detail+'.';
}
const colors=['#69ebca','#ff9b79'];
[r.withPress,r.withoutPress].forEach((o,i)=>{
  const tag=document.createElement('strong');tag.style.color=colors[i];
  tag.textContent=(i?'Without press':'With press')+' · '+(o.landed?'landed':'missed');$('#outcomes').append(tag);
});
const canvas=$('canvas'),c=canvas.getContext('2d'),slider=$('input');
const origin=lines[0][0],delta=lines[0].at(-1).map((v,i)=>v-origin[i]);
const length=Math.hypot(...delta.slice(0,2))||1,along=p=>((p[0]-origin[0])*delta[0]+(p[1]-origin[1])*delta[1])/length;
const all=lines.flat(),low=Math.min(-.6,...all.map(p=>p[2]))-.45,high=Math.max(1,...all.map(p=>p[2]))+.45;
const X=v=>150+v*1140/Math.max(.5,...all.map(along)),Y=z=>540-495*(z-low)/(high-low);
slider.max=lines[0].length-1;
function draw(n){
  slider.value=n;$('output').textContent='Tick '+n+' / '+slider.max+' · '+(n/60).toFixed(2)+' s';
  c.clearRect(0,0,1440,600);c.font='23px system-ui';
  for(let i=Math.ceil(low);i<=high;i++){
    c.fillStyle='#304156';c.fillRect(75,Y(i),1325,2);c.fillStyle='#afc2d9';c.fillText(i+' m',10,Y(i)+8);
  }
  const cx=X(along(r.opening.position));c.fillStyle='#ffdb89';c.fillRect(cx,53,2,493);
  c.fillText('Press',Math.min(1330,cx+10),38);
  lines.forEach((line,i)=>{
    c.strokeStyle=c.fillStyle=colors[i];c.lineWidth=6;c.setLineDash(i?[12,13]:[]);
    c.beginPath();line.forEach((p,k)=>{if(k<=n)c.lineTo(X(along(p)),Y(p[2]))});c.stroke();
    const p=line[n];c.beginPath();c.arc(X(along(p)),Y(p[2]),i?8:14,0,7);c.fill();
  });
}
let timer;
function pause(){clearInterval(timer);timer=null;$('#play').textContent='Replay'}
$('#play').onclick=()=>{if(timer)return pause();if(slider.value===slider.max)draw(0);
  $('#play').textContent='Pause';timer=setInterval(()=>{draw(+slider.value+1);if(slider.value===slider.max)pause()},40)};
slider.oninput=()=>{pause();draw(+slider.value)};
$('#choice').onclick=()=>{pause();draw(cut)};
draw(+slider.max);
</script></html>`;
}

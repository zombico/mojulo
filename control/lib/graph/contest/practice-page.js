import { reviewStage, mountReview } from './practice-review.js';
// The monitor only reads frames. Switching the light never runs the contest.
export function practicePage(config, code) {
  const stage=reviewStage();
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Battle City · Track desk</title><style>
*{box-sizing:border-box}body{--bg:#0e1517;--ink:#f3f6ed;--minor:#a6b7b7;--panel:#182326;--rule:#354347;--accent:#d6fb58;--track:#20383b;--fast:#83e1df;margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,sans-serif}
body.day{--bg:#e5e6dc;--ink:#182522;--minor:#485b57;--panel:#f9f8ef;--rule:#aebbb3;--accent:#376713;--track:#f4d8b9;--fast:#006f79}
main{max-width:1160px;margin:auto;padding:24px}header,nav,.row,.top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
header{padding-bottom:17px;border-bottom:1px solid var(--rule)}.brand{font-size:16px;font-weight:900;letter-spacing:.11em}.brand b{display:inline-block;width:26px;height:13px;margin-right:12px;transform:skew(-24deg);border-inline:7px solid var(--accent);background:linear-gradient(90deg,transparent 25%,var(--accent) 25% 75%,transparent 75%)}
small,.eyebrow,output,th,.num{font:600 12px/1.5 ui-monospace,monospace;letter-spacing:.07em;text-transform:uppercase}small,.eyebrow,th{color:var(--minor)}
nav{gap:6px}button{cursor:pointer;background:transparent;color:inherit;border:1px solid var(--rule);border-radius:5px;padding:9px 14px;font:inherit;font-weight:600;font-size:13px}
button:hover,button:focus-visible{border-color:var(--accent)}button[aria-pressed=true],button.go{background:var(--accent);border-color:var(--accent);color:var(--bg)}
h1{font-size:clamp(30px,4.6vw,57px);letter-spacing:-.05em;line-height:1;margin:8px 0}h2{font-size:21px;margin:0 0 14px;letter-spacing:-.025em}
.top{margin:28px 0 20px}.mode{color:var(--accent);font-weight:bold}.desk{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:15px}
article,aside{background:var(--panel);border:1px solid var(--rule);border-radius:10px;padding:20px;min-width:0}
canvas{width:100%;display:block;margin:8px 0 14px}input{accent-color:var(--accent);cursor:pointer}input[type=range]{width:100%;margin:10px 0;display:block}
.row input[type=range]{flex:1;min-width:75px}.row output{color:var(--fast)}
p{margin:10px 0;color:var(--minor);font-size:14px}label{display:block;margin:18px 0}label span{display:flex;align-items:center;justify-content:space-between;gap:6px}label output{color:var(--accent)}
aside .go{width:100%;margin-top:8px;padding:12px}.board{margin-top:15px}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{padding:8px 10px;text-align:right;border-top:1px solid var(--rule)}td:first-child,th:first-child{text-align:left}tr.lead{color:var(--accent);font-weight:bold}
#note{border-left:2px solid var(--fast);padding:0 0 0 10px;color:var(--ink)}#change{color:var(--fast)}
footer{margin-top:18px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
[hidden]{display:none!important}@media(max-width:800px){main{padding:12px}.desk{grid-template-columns:1fr}article,aside{padding:14px}.top{margin:18px 0}.row{gap:6px}button{padding:8px 10px}table{font-size:13px}th,td{padding:7px 3px}}
body.reviewing{overflow:hidden}
#review{background:radial-gradient(ellipse at top,#25464d,transparent 63%),repeating-linear-gradient(115deg,transparent 0 38px,#ffffff04 38px 41px),#0a151b;position:fixed;inset:0;z-index:10}
#reviewCanvas{--track:#162e38;--minor:#c8dade;--ink:#f3f6ed;--accent:#d6fb58;--fast:#83e1df;position:absolute;top:48%;left:5%;transform:translateY(-50%);width:90%;margin:0}
#reviewHost{outline:none}
#reviewHost .mana-screen[data-key=tape]::after{display:none}
@media(max-width:570px), (max-height:640px){
  #reviewHost .mana-banner{font-size:clamp(23px,7vw,36px)}
  #reviewHost .mana-banner>*{max-width:90vw}
  #reviewHost .mana-screen[data-key=results]>.mana-stack{gap:8px}
  #reviewHost .mana-screen[data-key=results] .mana-row{font-size:18px}
}
@media(max-height:540px) and (min-aspect-ratio: 4/3){
  #reviewHost .mana-screen[data-key=results]>.mana-stack{display:grid;grid-template-columns:auto auto;gap:6px 18px}
  #reviewHost .mana-banner{grid-column:1/-1}
  #reviewHost .mana-table td{padding-block:1px}
}
#openReview{background:var(--accent);color:var(--bg);border-color:var(--accent)}
${stage.css}
</style>
<main><header><div class="brand"><b></b>BATTLE CITY</div><nav><button id="sprint">Sprint</button><button id="hurdles">Hurdles</button><button id="longJump">Long jump</button></nav><div class="row"><button id="openReview">Review race</button><button id="light">Day view</button></div></header>
<section class="top"><div><div class="eyebrow" id="race"></div><h1 id="title"></h1></div><span class="mode" id="mode"></span></section>
<div class="desk"><div><article><div class="row"><small>Track view</small><output id="stamp"></output></div>
<canvas id="track" aria-label="Lane positions at the selected replay frame"></canvas>
<div class="row"><button id="play">Replay</button><input aria-label="Replay frame" id="seek" type="range" min="0"><button id="decide">Finish</button></div>
<p id="note" aria-live="polite"></p></article>
<article class="board"><h2>Official results</h2><table><thead><tr><th>Place</th><th>Lane</th><th id="unit">Time</th><th>Gap</th><th id="metric">Start</th></tr></thead><tbody id="rows"></tbody></table></article></div>
<aside><h2>Coach lane 1</h2><p id="help"></p>
<label><span>Start delay <output id="delayV"></output></span><input id="delay" type="range" min="0" max="36"></label>
<label id="rhythm"><input type="checkbox" id="stride"> Press on footfalls</label>
<div id="flight"><label><span>Running rhythm <output id="cadenceV"></output></span><input id="cadence" type="range" min="5" max="14"></label>
<label><span>Takeoff <output id="takeoffV"></output></span><input id="takeoff" type="range" min="-40" max="260" step="1"></label></div>
<label><input type="checkbox" id="early"> Test a false start</label>
<button class="go" id="try">Run this plan</button><p id="change" aria-live="polite"></p>
<button id="reset">Restore exhibition</button>
</aside></div>
<footer><small id="verify"></small><button id="save">Save replay data</button></footer></main>
<section id="review" hidden><canvas id="reviewCanvas" aria-label="Replay"></canvas><div id="reviewHost" tabindex="-1"></div></section>
<script>${code}
(${desk.toString()})(${JSON.stringify(config).replaceAll('<','\\u003c')},${stage.source},${mountReview.toString()})
</script></html>`;
}

function desk(cfg,mount,review) {
  const $=id=>document.getElementById(id);
  const titles={sprint:'100 m sprint',hurdles:'110 m hurdles',longJump:'Long jump'};
  let key, data, plan, heat, frames, decision, raf, runOn=false, zoom=false;
  const track=$('track');
  const openReview=review(mount,$('openReview'),$('reviewCanvas'),$('reviewHost'));
  const text=(id,s)=>$(id).textContent=s;
  function light(day){
    document.body.classList.toggle('day',day);
    text('light',day?'Night view':'Day view');
    if(heat) draw();
  }
  function draw(){ drawFrame(track,+$('seek').value,zoom); }
  function drawFrame(track,at,zoom,fr=false){
    const ctx=track.getContext('2d'), positions=frames[at], jump=key==='longJump';
    const wide=track.id==='reviewCanvas';
    const w=track.clientWidth, h=wide?Math.floor(innerHeight*.51):positions.length*(w<500?37:48)+38;
    const dpr=Math.min(2,devicePixelRatio);
    if(track.width!==Math.round(w*dpr)||track.height!==Math.round(h*dpr)){
      track.width=Math.round(w*dpr);track.height=Math.round(h*dpr);track.style.height=h+'px';
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const color=v=>getComputedStyle(wide?track:document.body).getPropertyValue('--'+v);
    const sides=wide && getComputedStyle($('reviewHost').querySelector('.mana-root'));
    const dist=data.event.distance, end=jump?dist+8:dist, left=32,right=w-18;
    const from=zoom ? dist-2 : 0;
    const x=d=>left+Math.min(1,Math.max(0,(d-from)/(end-from)))*(right-left);
    const lane=(h-32)/positions.length;
    ctx.clearRect(0,0,w,h);
    ctx.font='bold '+(wide?Math.max(11,Math.min(20,Math.floor(h/positions.length*.34),Math.floor(w/35))):12)+'px monospace';ctx.textAlign='center';
    ctx.fillStyle=color('minor');
    if(zoom){
      for(const d of [2,1.5,1,.5])ctx.fillText('−'+d+' m',x(dist-d),16);
    }else for(let i=0;i<=dist;i+=w<500?40:20)if(i<dist-8)ctx.fillText(i+' m',x(i),16);
    ctx.fillStyle=color('ink');ctx.textAlign='right';ctx.fillText(jump?(fr?'PLANCHE':'BOARD'):dist+' m',x(dist)+3,16);
    positions.forEach(([d,air,dq,done],i)=>{
      const y=27+lane*i, mid=y+lane*.5;
      ctx.fillStyle=color('track');ctx.fillRect(left,y,right-left,lane-2);
      ctx.fillStyle=color('minor');ctx.fillText(i+1,20,mid+4);
      for(const hurdle of data.event.hurdles)if(hurdle>=from)ctx.fillRect(x(hurdle),y+3,2,lane-8);
      if(zoom&&d<from){ctx.textAlign='left';ctx.fillText(dq?(fr?'DSQ':'DQ'):'← '+(dist-d).toFixed(2)+(fr?' m restants':' m left'),left+8,mid+4);ctx.textAlign='right';return;}
      const mark=heat.placings.find(p=>p.lane===i+1);
      const px=x(done && jump && mark.value!==null?dist+mark.value:d);
      const ink=wide?sides.getPropertyValue('--mana-side-'+i):(i===0?color('accent'):color('fast'));
      ctx.fillStyle=ink;ctx.globalAlpha=wide ? .42 : .22;ctx.fillRect(left,mid-2,px-left,4);ctx.globalAlpha=1;
      if(dq){ctx.textAlign='left';ctx.fillText(fr?'DSQ':'DQ',left+8,mid+4);ctx.textAlign='right';return;}
      ctx.beginPath();ctx.arc(px,mid-(air?7:0),wide?Math.min(11,lane*.2):air?8:6,0,Math.PI*2);ctx.fill();
      if(air){ctx.strokeStyle=ink;ctx.stroke();}
      if(done && !jump)ctx.fillText(mark.value.toFixed(3).replace('.',fr?',':'.'),right-13,mid+4);
    });
    ctx.fillStyle=color('ink');ctx.fillRect(x(dist)-1,24,2,h-24);
    if(wide && !jump)for(let y=26;y<h-6;y+=6)ctx.fillRect(x(dist)+3+(y%12>6?5:0),y,5,6);
    if(!wide)text('stamp',(zoom?'Last 2 m · ':'')+'Frame '+at+' / '+heat.frames);
  }
  function stop(){
    cancelAnimationFrame(raf);runOn=false;text('play','Replay');
  }
  function animate(){
    if(runOn)return stop();
    zoom=false;
    if(+$('seek').value===heat.frames)$('seek').value=0;
    const from=+$('seek').value, zero=performance.now();
    runOn=true;text('play','Pause');
    function tick(t){
      $('seek').value=from+Math.floor((t-zero)*.06);draw();
      if(+$('seek').value<heat.frames)raf=requestAnimationFrame(tick);else stop();
    }
    raf=requestAnimationFrame(tick);
  }
  function run(next){
    stop();zoom=false;
    const jump=key==='longJump';
    const old=plan && heat?.placings.find(p=>p.lane===1);
    plan=next;
    frames=[Array.from({length:data.C.event.lanes},()=>[0,0,false,false])];
    heat=runHeat(data,plan,null,frames);
    const replay=runHeat(data,plan,heat.pads);
    const verified=JSON.stringify(replay)===JSON.stringify(heat);
    text('verify',(verified?'Replay verified':'Replay mismatch')+'   /   60 Hz   /   Seed '+data.seed);
    text('title',heat.summary);
    text('mode',plan?'Your plan · lane 1':'Computer exhibition');
    text('note',heat.reason);
    const mine=heat.placings.find(p=>p.lane===1);
    const delta=old?.value!=null && mine.value!=null ? Math.round((mine.value-old.value)*(jump?1000:-1000)) : null;
    text('change',!plan?'Change lane 1 and run a trial. The other lanes keep their original controls.':delta===null?'Adjust one setting and run again to compare.':delta===0?'Same mark as your last trial.':Math.abs(delta)+(jump?' mm ':' ms ')+(delta>0?'better':'worse')+' than your last trial.');
    const top=heat.placings[0].value;
    text('unit',jump?'Mark':'Time');text('metric',jump?'Board':key==='hurdles'?'Clips':'Finish frame');
    $('rows').replaceChildren();
    for(const p of heat.placings){
      const tr=document.createElement('tr');if(p.place===1)tr.className='lead';
      const calls=heat.calls.filter(c=>c.who===p.who);
      const metric=jump?(calls.find(c=>c.kind==='takeoff')?.foul?'Foul':p.value==null?'—':'Clean'):key==='hurdles'?calls.filter(c=>c.kind==='clip').length:calls.find(c=>c.kind==='finish')?.f;
      for(const value of [p.place??'—',p.lane,p.dq?'DQ':p.value==null?'No mark':p.value.toFixed(3)+(jump?' m':' s'),
          p.value==null||p.place===1?'—':'+'+Math.round(Math.abs(p.value-top)*1000)+(jump?' mm':' ms'),metric??'—']){
        const td=document.createElement('td');td.textContent=value;tr.append(td);
      }
      $('rows').append(tr);
    }
    const moment=heat.calls.find(c=>c.who==='r1' && ['clip','takeoff','false-start'].includes(c.kind))||heat.calls.find(c=>c.kind==='finish');
    decision=moment?.f??heat.frames;
    $('openReview').onclick=()=>{
      stop();
      openReview({heat,event:key,decision,kind:moment?.kind,draw:drawFrame});
    };
    text('decide',({takeoff:'Takeoff',clip:'Contact','false-start':'Early press'})[moment?.kind]||'Finish');
    $('seek').max=heat.frames;$('seek').value=heat.frames;draw();
  }
  function labels(){
    text('delayV',Math.round(+$('delay').value*1000/60)+' ms');
    text('cadenceV',(60/+$('cadence').value).toFixed(1)+'/s');
    const cm=+$('takeoff').value;
    text('takeoffV',Math.abs(cm)+' cm '+(cm<0?'past':'before'));
  }
  function select(event,settings,custom){
    key=event;data=cfg.events[key];plan=null;
    for(const id in titles)$(id).setAttribute('aria-pressed',String(id===key));
    text('race',titles[key]+'   /   '+data.C.event.lanes+' lanes');
    text('help',key==='sprint'?'Hold to run after the gun. A timed release and press near each footfall can lift your speed.':key==='hurdles'?'Choose a rhythm and how far ahead to jump. The takeoff window is 90–240 cm before each hurdle.':'One attempt. Jump as close as you can to the board. A foot beyond the line costs the mark.');
    $('flight').hidden=key==='sprint';$('rhythm').hidden=key!=='sprint';
    $('delay').value=settings?.delay??8;$('early').checked=!!settings?.early;
    $('cadence').value=settings?.cadence??8;$('takeoff').value=settings?.takeoff??(key==='hurdles'?160:40);
    $('stride').checked=!!settings?.stride;labels();run(custom?settings:null);
  }
  for(const id in titles)$(id).onclick=()=>select(id);
  for(const id of ['delay','cadence','takeoff'])$(id).oninput=labels;
  $('try').onclick=()=>run({delay:+$('delay').value,early:$('early').checked,...(key==='sprint'?{stride:$('stride').checked}:{cadence:+$('cadence').value,takeoff:+$('takeoff').value})});
  $('reset').onclick=()=>select(key);
  $('play').onclick=animate;
  $('seek').oninput=()=>{stop();zoom=false;draw();};
  $('decide').onclick=()=>{stop();zoom=$('decide').textContent==='Finish';$('seek').value=decision;draw();};
  $('light').onclick=()=>light(!document.body.classList.contains('day'));
  $('save').onclick=()=>{
    const replay={version:1,competition:{event:key,seed:data.seed,lanes:data.C.event.lanes,...(plan?{plan}:{})},pads:heat.pads,calls:heat.calls,placings:heat.placings};
    const a=document.createElement('a');
    a.download=key+'-'+data.seed+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(replay)],{type:'application/json'}));a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  light(cfg.look==='day');select(cfg.event,cfg.settings,cfg.custom);
  addEventListener('resize',draw);
}

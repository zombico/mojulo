import { performIntent } from '../shoot/performance.js';

// A cue review uses explicit seconds. Keep interactive conditions in the sheet
// without pretending to know when the player will advance them.
export function cueSheet(scenes) {
  const cues=[];
  let clock=0;
  for (const scene of scenes) {
    const start=clock;
    if (!Array.isArray(scene.beats)) throw Error('A rehearsal scene needs beats');
    for(const beat of scene.beats){
      const kind=Object.keys(beat)[0];
      const seconds=beat.for ?? beat.wait ?? 0;
      if (!Number.isFinite(seconds)||seconds<0) throw Error('Invalid beat duration');
      cues.push({time:clock,scene:scene.id,kind:beat.shot?'shot':kind,
        label:beat.shot?.frame || (beat.do||[]).map(op=>Object.keys(op)[0]).join(' · ') || kind,
        data:beat});
      clock+=seconds;
    }
    if (scene.cinematic) for(const who of scene.who){
      const read=performIntent(scene.cinematic,scene.who,who,{seconds:clock-start,lines:[],beats:[{at:0}],body:[]});
      for(const cue of read.body) cues.push({time:start+cue.t,scene:scene.id,kind:'gesture',label:who+' · '+cue.gesture,data:cue});
      for(const b of read.beats) if(b.face) cues.push({time:start+b.at,scene:scene.id,kind:'face',label:who+' · '+b.face,data:b});
    }
  }
  if (!cues.length) throw Error('There are no cues to rehearse');
  return {seconds:clock,cues:cues.sort((a,b)=>a.time-b.time)};
}

function mount({seconds,cues}) {
  const get=id=>document.getElementById(id);
  const slider=get('time'), play=get('play'), list=get('cues');
  let t=0, selected=-1, running=false, last=0;
  slider.max=seconds;
  function seek(time,index){
    t=Math.min(seconds,time);
    slider.value=t;
    get('clock').textContent=t.toFixed(2)+' / '+seconds.toFixed(2)+' s';
    const i=index??Math.max(0,cues.findLastIndex(c=>c.time<=t));
    if(i===selected)return;
    selected=i;
    const c=cues[i];
    get('scene').textContent=c.scene+'  /  '+c.kind;
    get('label').textContent=c.label;
    get('detail').textContent=JSON.stringify(c.data,null,2);
    for(const [j,b] of Array.from(list.children).entries())b.classList.toggle('on',j===i);
    if(running)list.children[i].scrollIntoView({block:'nearest'});
  }
  function stop(){running=false;play.textContent='Play'}
  for(const [i,c] of cues.entries()){
    const b=document.createElement('button');
    b.textContent=c.time.toFixed(2)+'s　'+c.label;
    b.onclick=()=>{stop();seek(c.time,i)};
    list.append(b);
  }
  function tick(now){
    if(!running)return;
    seek(t+(now-last)/1000);last=now;
    if(t>=seconds)stop();else requestAnimationFrame(tick);
  }
  slider.oninput=()=>{stop();seek(+slider.value)};
  play.disabled=!seconds;
  play.onclick=()=>{
    if(running)return stop();
    if(t>=seconds)seek(0);
    running=true;last=performance.now();play.textContent='Pause';requestAnimationFrame(tick);
  };
  seek(0,0);
}

export function timeline(scenes, study){
  const data=JSON.stringify(cueSheet(scenes)).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mojulo · Cue rehearsal</title><style>
body{background:#0b171e;color:#cfe2e4;font:15px/1.5 system-ui;margin:5vh auto;width:min(92vw,980px)}
header,nav{display:flex;gap:1em;align-items:center}header{font:600 14px monospace;letter-spacing:2px;color:#88d7c9}
main{display:grid;grid-template-columns:2fr 3fr;gap:24px;margin:2rem 0}section{background:#122731;padding:1.5rem;min-width:0}
button{font:14px monospace;background:#17323e;color:inherit;padding:14px;cursor:pointer;border:1px solid #294b58;text-align:left}
#cues{max-height:60vh;overflow:auto}#cues button{width:100%}button:hover{border-color:#85dfcf}.on,#play{background:#ffbe71;color:#10212b}
pre{overflow:auto;max-height:38vh}input{flex:1;min-width:0;accent-color:#ffbe71}output{font:14px monospace}
@media(max-width:640px){main{grid-template-columns:1fr}#cues{max-height:25vh}}
</style><header>MOJULO　 /　 ${study==='performance'?'PERFORMANCE':'CUTSCENE'}</header>
<main><div id="cues"></div><section><small id="scene"></small><h1 id="label"></h1><pre id="detail"></pre></section></main>
<nav><button id="play">Play</button><input type="range" id="time" aria-label="Cue time" min="0" step="0.001"><output id="clock"></output></nav>
<p>Only timed beats advance the clock. Select any cue to inspect it.</p>
<script>(${mount.toString()})(${data})</script></html>`;
}

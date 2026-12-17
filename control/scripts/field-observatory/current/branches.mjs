// From control run node scripts/field-observatory/current/branches.mjs [output-prefix]
import { writeFileSync } from 'node:fs';
import { makeWorldTaiji,readWorldTaiji } from '../../../lib/graph/effects/world-taiji.js';
import { taijiOrbit,taijiRate } from '../../../lib/graph/effects/taiji-field.js';

const base={at:[0,0,0],dust:260,height:2.4,radius:.78,lift:1.28,turns:.46,shear:0,seed:44};
const arms=[-1,1].map(x=>({axis:[.47*x,0,1],height:3.6,radius:.61}));
const fields=[
  {...base,id:'single',at:[-6,0,0],height:6},
  {...base,id:'fork',branches:arms},
  {...base,id:'shear',at:[6,0,0],branches:arms.map((a,i)=>({...a,chirality:i?'left':'right',shear:.8,band:.54,width:.24}))},
];
const prefix=process.argv[2]||'Taiji-Branches';
writeFileSync(prefix+'.json',JSON.stringify({overrides:{taijiFields:fields}},null,2));

function compare(spec,compile,rate,orbit){
  const get=id=>document.getElementById(id);
  const canvases=[...document.querySelectorAll('canvas')];
  const hands=get('hands'),shear=get('shear'),view=get('view'),pause=get('pause');
  let t=9,previous=performance.now(),running=!matchMedia('(prefers-reduced-motion:reduce)').matches;
  const layers=canvases.map((canvas,i)=>{
    const f=spec[i], n=f.dust;
    return {canvas,f,n,ctx:canvas.getContext('2d'),field:compile(f,rate,orbit),
      frames:Array.from({length:22},()=>new Float32Array(3*n)),last:null};
  });
  function adjust(){
    const layer=layers[2];
    for(const arm of layer.f.branches) arm.shear=Number(shear.value);
    layer.f.branches[1].chirality=hands.checked?'left':'right';
    layer.field=compile(layer.f,rate,orbit);
    layer.last=null;
    get('value').textContent=Math.round(100*shear.value)+'%';
    get('state').textContent=hands.checked?'Opposite turns':'Same turns';
  }
  shear.oninput=hands.onchange=adjust;
  const caption=()=>pause.textContent=running?'Pause':'Play';
  pause.onclick=()=>{running=!running;caption()};
  caption();
  get('reset').onclick=()=>{shear.value=.8;hands.checked=true;view.value=14;t=9;adjust();for(const l of layers)l.last=null};
  function draw({canvas,ctx:c,frames,field,f,n},index){
    const layer=layers[index], w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    const tick=Math.floor(t*40);
    if(layer.last==null || tick-layer.last>=frames.length){
      for(let i=0;i<frames.length;i++)field.write((tick-i)/40,null,frames[i]);
    }else for(let i=layer.last+1;i<=tick;i++){
      const data=frames.pop();field.write(i/40,null,data);frames.unshift(data);
    }
    layer.last=tick;
    const tilt=view.value*Math.PI/180,ct=Math.cos(tilt),st=Math.sin(tilt);
    const scale=Math.min(w/5.45,h/(6.9*ct+2.8*st));
    c.setTransform(dpr,0,0,dpr,w*dpr/2,h*dpr/2);c.clearRect(-w/2,-h/2,w,h);
    const foot=scale*2.94*ct;
    c.lineWidth=1;
    for(const r of [.8,1.22,1.7,2.25]){
      c.beginPath();c.ellipse(0,foot,r*scale,r*scale*st,0,0,2*Math.PI);
      c.strokeStyle=r===.8?'#55727b':'#23323e';c.stroke();
    }
    const focus=foot-scale*2.4*ct;
    c.setLineDash([2,6]);c.strokeStyle='#344552';c.beginPath();
    c.moveTo(-w/2+12,focus);c.lineTo(w/2-12,focus);c.stroke();c.setLineDash([]);
    const ink=['#64e5d1','#ffad6a'];
    c.globalCompositeOperation='lighter';
    for(let j=frames.length-1;j>0;j--){
      const a=frames[j],b=frames[j-1],q=1-j/frames.length;
      c.lineWidth=.55+1.05*q;c.globalAlpha=.035+.47*q*q;
      for(let side=0;side<2;side++){
        c.beginPath();
        for(let i=side*3;i<n*3;i+=6){
          if(b[i+2]<a[i+2]-1)continue;
          c.moveTo((a[i]-f.at[0])*scale,foot-(a[i+2]*ct+a[i+1]*st)*scale);
          c.lineTo((b[i]-f.at[0])*scale,foot-(b[i+2]*ct+b[i+1]*st)*scale);
        }
        c.strokeStyle=ink[side];c.stroke();
      }
    }
    c.globalAlpha=.86;
    const a=frames[0];
    for(let i=0;i<3*n;i+=3){
      const x=(a[i]-f.at[0])*scale, y=foot-(a[i+2]*ct+a[i+1]*st)*scale;
      c.fillStyle=ink[i%2];c.beginPath();c.arc(x,y,1.22-.37*a[i+1],0,Math.PI*2);c.fill();
    }
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
  }
  function next(now){
    if(running)t+=Math.min(.1,(now-previous)/1000);
    previous=now;layers.forEach(draw);requestAnimationFrame(next);
  }
  requestAnimationFrame(next);
}

const cards=[['01','One current','All particles turn together.'],['02','Two branches','Both arms turn the same way.'],['03','Split & shear','<span id="state">Opposite turns</span> · adjustable shear']];
writeFileSync(prefix+'.html',`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Taiji · Branching currents</title>
<style>
*{box-sizing:border-box}body{background:#080e15;color:#eef4f5;margin:0 auto;padding:clamp(12px,3vw,36px);max-width:1450px;font:15px system-ui,sans-serif}header,footer,nav,label{display:flex;align-items:center;gap:18px;flex-wrap:wrap}header,footer{justify-content:space-between}h1{font:normal clamp(28px,4vw,50px) Georgia;margin:8px 0 10px}small,b{font:12px monospace;letter-spacing:.12em;color:#6cd9ca}p{color:#a2b5c6;margin:0}main{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0}section{background:radial-gradient(ellipse at 50% 65%,#132630,#0e1620 70%);border:1px solid #263644;border-radius:14px;overflow:hidden}section:last-child{border-color:#477570}h2{margin:16px 16px 6px;font:500 clamp(16px,1.7vw,23px) system-ui}section p{margin-left:16px;font-size:14px}canvas{width:100%;height:clamp(270px,49vh,590px);display:block}button{background:#172430;border:1px solid #364854;border-radius:24px;color:#e8f8fc;padding:9px 18px;font:inherit;cursor:pointer}button:hover{background:#22454a}input{accent-color:#7fd7c6;cursor:pointer}label{gap:7px}footer{padding:14px 0}output{min-width:42px;color:#ffbf8e}nav{gap:8px}.note{font-size:13px;line-height:1.6;margin-top:12px} @media(max-width:720px){main{grid-template-columns:1fr}canvas{height:340px}footer{position:sticky;bottom:0;background:#080e15f7;font-size:13px;gap:9px}input[type=range]{max-width:100px}}
</style>
<header><div><small>MOJULO &nbsp; / &nbsp; FIELD OBSERVATORY &nbsp; 03</small><h1>Branching currents</h1>
<p>Follow the same 260 particles through each field.</p></div><nav><button id="pause">Pause</button><button id="reset">Reset</button></nav></header>
<main>${cards.map(([n,title,text])=>`<section><h2><b>${n}</b> &nbsp; ${title}</h2><p>${text}</p><canvas aria-label="${title}"></canvas></section>`).join('')}</main>
<footer><label>03 &nbsp; Shear <input id="shear" type="range" min="0" max="1" step=".01" value=".8"><output id="value">80%</output></label>
<label><input type="checkbox" id="hands" checked> Reverse orange branch</label>
<label>View from above <input id="view" type="range" min="0" max="90" value="14"></label></footer>
<p class="note">Try zero shear and uncheck reverse. Panels 02 and 03 should match. Look down from above to see the direction of rotation. Longer trails indicate faster motion.</p>
<script>(${compare})(${JSON.stringify(readWorldTaiji(fields))},${makeWorldTaiji},${taijiRate},${taijiOrbit})</script></html>`);

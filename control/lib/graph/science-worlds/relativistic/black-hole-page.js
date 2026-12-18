import { comparisonPage } from './sky-comparison.js';
// Self-contained light-world exporter. Keep the solved recipe separate from
// the display controls: the numerical map is also the source for inspections.
import { planRelativisticWorld } from './world.js';
import { planBlackHoleScene } from '../../views/science/black-hole-view.js';
import { rays, light, finish } from './black-hole-wgsl.js';

export function lightSettings(manifest) {
  if (manifest.kind === 'black-hole-view') {
    const {stats,raymarch}=planBlackHoleScene(manifest);
    return {distance:Math.hypot(...raymarch.cameraStart), inclination:90-stats.inclination,
      inner:stats.diskIn,outer:stats.diskOut,beta:stats.beta,hottest:7800,exposure:1.5,sky:'stars',hud:true};
  }
  const {solved,dress}=planRelativisticWorld(manifest);
  if (solved.system!=='light') throw Error('This WebGPU exhibit requires a relativistic light world.');
  const m=solved.model;
  return {...(solved.observed.imageSeparation ? { pair: solved.observed.imageSeparation } : {}),distance:m.distance, inclination:dress.camera==='face-on'?0:dress.camera==='edge-on'?89:m.inclination*180/Math.PI,
    inner:m.disk?.inner??0,outer:m.disk?.outer??0,beta:0,rs:m.rs,sky:dress.sky,hud:dress.hud,
    hottest:dress.hottest,exposure:dress.exposure,gates:solved.gates.map(({id,ok})=>({id,ok}))};
}

export function blackHolePage(sketch) {
  const opts=lightSettings(sketch.manifest);
  if (sketch.manifest.kind === "relativistic-view" && sketch.manifest.dress?.compareSky) return comparisonPage(sketch, opts);
  const embed=x=>JSON.stringify(x).replaceAll('<','\\u003c');
  const title=sketch.title||sketch.manifest.title||'Black hole';
  const html=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Black hole · Mojulo</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#02040a;color:#f6f2e9;font:14px system-ui;overflow:hidden}
canvas{display:block;width:100vw;height:100dvh;touch-action:none;cursor:crosshair}
header,footer,#probe,#hide{position:fixed;z-index:1}header{top:5%;left:4%;pointer-events:none}
small,output,.mono{font:11px ui-monospace,monospace;letter-spacing:.09em;color:#bcc5d2}small{color:#ffbf7a;letter-spacing:.2em}
h1{font:400 clamp(24px,3.2vw,48px)/1.1 Georgia,serif;margin:9px 0;max-width:75vw}
footer{bottom:4%;left:4%;right:4%;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
nav,label{display:flex;align-items:center;gap:8px;flex-wrap:wrap}button,dialog{color:inherit;background:#0a0c12e8;border:1px solid #ffffff38;border-radius:20px;padding:9px 15px;cursor:pointer;font:inherit}
button:hover,button[aria-pressed=true]{background:#ffe3be;color:#24180f}button:disabled{opacity:.38;cursor:default}
input{accent-color:#ffba69;width:116px}#hide{right:4%;top:5%}#probe{right:4%;bottom:16%;max-width:90%;padding:12px;background:#080b12ed;border-left:2px solid #f1b26a;line-height:1.6;pointer-events:none}
dialog{width:min(430px,92vw);line-height:1.55;padding:24px;cursor:auto}dialog::backdrop{background:#0009}
body.clean header,body.clean footer,body.clean #probe,body.clean #hide{display:none}
#status{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;background:#06080cdd;padding:12px;pointer-events:none}
@media(max-width:700px){button{padding:7px 10px;font-size:12px}footer{bottom:2%}#probe{bottom:25%}header{top:3%}small{font-size:9px}#hide{top:3%}.mono{font-size:10px}nav{gap:5px}}
</style>
<canvas aria-label="Black hole. Drag to orbit, scroll to zoom and click to sample a ray."></canvas>
<header><small>MOJULO　/　RELATIVITY　01</small><h1></h1><div class="mono" id="reading"></div></header>
<button id="hide" title="H to restore controls">Hide</button>
<div id="status">Tracing light…</div><output hidden id="probe"></output>
<footer><nav><button id="motion">Play</button><button id="sky">Grid</button><button id="shift">Shift</button><button id="fine">Detail</button><button id="home">Reset</button><button id="about">Guide</button></nav>
<label>Inclination <input type="range" min="0" max="180" step=".1" id="angle"><output id="degrees"></output></label></footer>
<dialog><small>READ THE LIGHT</small><h2>What reaches your eye?</h2>
<p>Click a point to trace its ray. Drag to change your viewing direction. Scroll to magnify the image at the same observer distance. Press H or double-click for a clear view.</p>
<p>The dark shadow marks directions that lead into the hole. Its apparent edge differs from the event horizon. A light ray can bend around the hole and bring the far side of a thin disk into view above or below the shadow.</p>
<p id="model"></p><p>Grid lines are 15° apart on the distant sky. Shift applies the frequency ratio g to disk colour and brightness. Values above one indicate a blueshift. Inclination is measured from the disk axis.</p>
<p>Detail adds illustrative filaments, edge fading and bloom. Play moves only the pattern. The stars and stretched colours are illustrative. Turn Detail off for the smooth emission profile.</p>
<button id="close">Return</button></dialog>
<script type="module">
const fail=e=>{document.querySelector('#status').hidden=false;document.querySelector('#status').textContent=e.message||String(e);window.gpuError=String(e)};
(${run.toString()})(${embed(opts)},${embed(title)},${embed({rays,light,finish})},fail).catch(fail);
</script></html>`;
  return {kind:sketch.manifest.kind,bytes:Buffer.from(html),stats:{system:'light',...opts}};
}

async function run(o,title,src,fail){
  const $=id=>document.getElementById(id), canvas=document.querySelector('canvas');
  const params=new URLSearchParams(location.search);
  document.querySelector('h1').textContent=title;
  document.title=title+' · Mojulo';
  document.body.classList.toggle('clean',params.has('hud')?params.get('hud')==='0':!o.hud);
  $('model').textContent=(o.beta?'Legacy study with an approximate orbital speed control.':'Schwarzschild model · one radius is '+(o.rs/1000).toLocaleString('en',{maximumSignificantDigits:5})+' km.')+
    (o.outer?' Disk spans '+o.inner.toFixed(2)+' to '+o.outer.toFixed(2)+' Schwarzschild radii. Only the first disk crossing is shown.':' This recipe has no disk.');
  const adapter=await navigator.gpu?.requestAdapter();
  if(!adapter)throw Error('WebGPU is unavailable. Open this file in a WebGPU browser or serve it on localhost.');
  const device=await adapter.requestDevice();
  device.addEventListener('uncapturederror',e=>fail(e.error));
  device.lost.then(info=>fail(info.message||'Graphics device lost'));
  const ctx=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({device,format,alphaMode:'opaque'});
  const module=code=>device.createShaderModule({code});
  const compute=await device.createComputePipelineAsync({layout:'auto',compute:{module:module(src.rays),entryPoint:'main'}});
  const layout=device.createBindGroupLayout({entries:[
    {binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{}},
    {binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'unfilterable-float'}}]});
  function pipeline(code,format,layout='auto'){
    const shader=module(code);
    return device.createRenderPipelineAsync({layout,vertex:{module:shader,entryPoint:'vertex'},
      fragment:{module:shader,entryPoint:'fragment',targets:[{format}]}});
  }
  const shade=await pipeline(src.light,'rgba16float',device.createPipelineLayout({bindGroupLayouts:[layout]}));
  const post=await pipeline(src.finish,format);
  const uniform=()=>device.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  const camera=uniform(),dress=uniform(),glow=uniform();
  const sampler=device.createSampler({magFilter:'linear',minFilter:'linear'});
  const group=(pipe,...resources)=>device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:resources.map((resource,binding)=>({binding,resource}))});
  let map,hdr,g0,g1,g2,dirty=true,queued=false,playing=false,time=0,last=0,drag,quick=false,timer;
  let tilt=o.inclination,az=0,zoom=1,grid=o.sky==='grid',shift=true,detail=true;
  const rad=Math.PI/180,D=o.distance;
  const shadow=Math.asin(1.5*Math.sqrt(3)*Math.sqrt(1-1/D)/D);
  function allocate(w,h){
    map?.destroy();hdr?.destroy();canvas.width=w;canvas.height=h;
    const U=GPUTextureUsage,size=[w,h];
    map=device.createTexture({size,format:'rgba32float',usage:U.STORAGE_BINDING|U.TEXTURE_BINDING|U.COPY_SRC});
    hdr=device.createTexture({size,format:'rgba16float',usage:U.RENDER_ATTACHMENT|U.TEXTURE_BINDING});
    g0=group(compute,{buffer:camera},map.createView());
    g1=group(shade,{buffer:dress},map.createView());
    g2=group(post,hdr.createView(),sampler,{buffer:glow});
    dirty=true;
  }
  function draw(now){
    queued=false;
    const scale=Math.min(devicePixelRatio||1,Math.sqrt((quick?170000:2200000)/(innerWidth*innerHeight)),device.limits.maxTextureDimension2D/Math.max(innerWidth,innerHeight));
    const w=Math.max(1,Math.round(innerWidth*scale)),h=Math.max(1,Math.round(innerHeight*scale));
    if(!map||w!==canvas.width||h!==canvas.height)allocate(w,h);
    const enc=device.createCommandEncoder();
    if(dirty){
      const slope=Math.tan(shadow)*2.42*Math.max(1,1.42*h/w)/zoom;
      const values=[w,h,D,slope,tilt*rad,az,o.inner,o.outer,o.beta];
      window.rayCamera=values;
      device.queue.writeBuffer(camera,0,new Float32Array([w,h,D,slope,Math.sin(tilt*rad),Math.cos(tilt*rad),o.inner,o.outer,o.beta,Math.sin(az),Math.cos(az)]));
      const pass=enc.beginComputePass();pass.setPipeline(compute);pass.setBindGroup(0,g0);
      pass.dispatchWorkgroups(Math.ceil(w/8),Math.ceil(h/8));pass.end();dirty=false;
    }
    if(playing)time+=Math.min(.06,(now-last)/1000);
    last=now;
    device.queue.writeBuffer(dress,0,new Float32Array([time,o.exposure,o.hottest,+grid,o.inner,o.outer,+shift,+detail]));
    device.queue.writeBuffer(glow,0,new Float32Array([+detail]));
    for(const [pipe,bg,tex] of [[shade,g1,hdr],[post,g2,ctx.getCurrentTexture()]]){
      const pass=enc.beginRenderPass({colorAttachments:[{view:tex.createView(),loadOp:'clear',storeOp:'store'}]});
      pass.setPipeline(pipe);pass.setBindGroup(0,bg);pass.draw(3);pass.end();
    }
    device.queue.submit([enc.finish()]);
    if(!window.rayReady)device.queue.onSubmittedWorkDone().then(()=>{if(!window.gpuError){$('status').hidden=true;window.rayReady=true;}});
    if(playing)schedule();
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(draw);}}
  function refresh(change=true){
    dirty||=change;
    $('angle').value=tilt;$('degrees').textContent=tilt.toFixed(1)+'°';
    $('reading').textContent='STATIC OBSERVER　'+Number(D.toPrecision(5))+' Rₛ　·　'+zoom.toFixed(2)+'×';
    $('motion').textContent=playing?'Pause':'Play';
    for(const [id,on] of [['sky',grid],['shift',shift],['fine',detail]])$(id).setAttribute('aria-pressed',String(on));
    $('probe').hidden=true;schedule();
  }
  function move(){quick=true;clearTimeout(timer);timer=setTimeout(()=>{quick=false;refresh();},180);refresh();}
  window.sampleRay=async(x,y)=>{
    const buf=device.createBuffer({size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});
    const enc=device.createCommandEncoder();
    enc.copyTextureToBuffer({texture:map,origin:[x,y]},{buffer:buf},[1,1]);
    device.queue.submit([enc.finish()]);
    try {await buf.mapAsync(GPUMapMode.READ);return Array.from(new Float32Array(buf.getMappedRange()));}
    finally {buf.destroy();}
  };
  canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,az,tilt];canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{
    if(!drag)return;
    const dx=e.clientX-drag[0],dy=e.clientY-drag[1];
    if(Math.hypot(dx,dy)<3)return;
    az=drag[2]-dx*.007;tilt=Math.max(0,Math.min(180,drag[3]+dy*.22));move();
  };
  canvas.onpointercancel=()=>{drag=null;};
  canvas.onpointerup=async e=>{
    const start=drag;drag=null;
    if(!start||!map||Math.hypot(e.clientX-start[0],e.clientY-start[1])>=3)return;
    const [r,,g,fate]=await window.sampleRay(Math.floor(e.clientX*canvas.width/innerWidth),Math.floor(e.clientY*canvas.height/innerHeight));
    $('probe').textContent=['Escaped to the distant sky','Disk · '+r.toFixed(3)+' Rₛ · g '+g.toFixed(3)+(g>1?' · blueshift':' · redshift'),'Captured · inside the shadow','Integration limit'][fate];
    $('probe').hidden=false;
  };
  canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.28,Math.min(5,zoom*Math.exp(-e.deltaY*.001)));move();};
  $('angle').oninput=e=>{tilt=+e.target.value;move();};
  $('sky').onclick=()=>{grid=!grid;refresh(false);};
  $('motion').onclick=()=>{playing=!playing;refresh(false);};
  $('shift').onclick=()=>{shift=!shift;refresh(false);};
  $('fine').onclick=()=>{detail=!detail;refresh(false);};
  for(const id of ['motion','shift'])$(id).disabled=!o.outer;
  $('home').onclick=()=>{az=time=0;zoom=1;tilt=o.inclination;playing=false;detail=shift=true;grid=o.sky==='grid';refresh();};
  $('about').onclick=()=>document.querySelector('dialog').showModal();
  $('close').onclick=()=>document.querySelector('dialog').close();
  canvas.ondblclick=$('hide').onclick=()=>document.body.classList.toggle('clean');
  window.onkeydown=e=>{if(e.key.toLowerCase()==='h')$('hide').click();};
  window.onresize=()=>refresh();
  refresh();
}

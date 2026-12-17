// Export the saved recipe and keep the standard comparisons available offline.
import { planGalaxyScene, GALAXY_SCENARIOS } from '../../views/science/galaxy-view.js';
import { planStarBirthScene, STAR_BIRTH_SCENARIOS } from '../../views/science/star-birth-view.js';
import { planPlasmaGlobeScene, PLASMA_GLOBE_SCENARIOS } from '../../views/science/plasma-globe-view.js';
import { alignment, instrument, panel } from './pulse.js';
import { spiral, birth, globe } from './shaders.js';

import { planSaturnScene, SATURN_SCENARIOS } from '../../views/science/saturn-view.js';
import { planPulsarScene, PULSAR_SCENARIOS } from '../../views/science/pulsar-view.js';
import { planLightningStormScene, LIGHTNING_STORM_SCENARIOS } from '../../views/science/lightning-storm-view.js';
import { planAtmosphereScene, ATMOSPHERE_SCENARIOS } from '../../landscape/atmosphere-view.js';
import { rings, pulsar, storm, air } from './sky.js';

const studies = {
  'saturn-view': {
    plan:planSaturnScene, scenarios:SATURN_SCENARIOS, shader:rings,
    fields:['uSunDir','uOblate','uRingIn','uRingOut','uBacklit'],
    name:'Saturn', layer:'Rings', label:'04   /   PLANETARY RINGS',
    guide:'Switch off the rings to see their shadow disappear from the cloud tops. Compare backlit and polar views. Playback rotates the camera. The bands and individual ringlets are illustrative.'
  },
  'pulsar-view': {
    plan:planPulsarScene, scenarios:PULSAR_SCENARIOS, shader:pulsar, fields:['uObliquity','uSpin'],
    name:'Pulsar', layer:'Beams', label:'05   /   NEUTRON STARS',
    guide:'Play or scrub one rotation. The cyan curve tracks the absolute cosine of the angle to the magnetic axis. One means a pole points straight at you. Gold shows a second inclination for the same star. Swap angles to isolate the observer. Pin current saves only the angle. Changing presets changes the star for both curves. The core glow uses alignment raised to the sixth power with beams enabled. This is a geometric model, not measured radio flux.'
  },
  'lightning-storm-view': {
    plan:planLightningStormScene, scenarios:LIGHTNING_STORM_SCENARIOS, shader:storm, fields:['uMode'],
    name:'Lightning', layer:'Branches', label:'06   /   STORM CELLS',
    guide:'Compare a channel reaching the ground with one spanning two cloud cells. Hide secondary branches to isolate the main path. Playback repeats a stylized flash. The discharge paths are procedural.'
  },
  'atmosphere-view': {
    plan:planAtmosphereScene, scenarios:ATMOSPHERE_SCENARIOS, shader:air, fields:['uSunDir','uSunI'],
    name:'Atmospheric scattering', layer:'Air', label:'07   /   SCATTERING',
    guide:'Compare the bare surface with the atmosphere. Try the limb view to see sunlight traveling through a longer path in the gas. Playback orbits the planet. Single scattering uses scaled coefficients.'
  },
  'galaxy-view': {
    plan: planGalaxyScene, scenarios: GALAXY_SCENARIOS, shader: spiral,
    fields: ['uRd','uHz','uArms','uPitchT','uBarLen','uBulge'],
    name: 'Spiral galaxy', layer: 'Dust lanes', label: '01   /   GALACTIC STRUCTURE',
    guide: 'Compare the same two-arm spiral face-on and edge-on. Switch off dust absorption to reveal the stellar light behind the dark lanes. The arms and central bar follow a prescribed density field. The rotation is illustrative.'
  },
  'star-birth-view': {
    plan: planStarBirthScene, scenarios: STAR_BIRTH_SCENARIOS, shader: birth,
    fields: ['uCore','uDisk','uOutflow','uCavity'],
    name: 'Star birth', layer: 'Polar jets', label: '02   /   STELLAR FORMATION',
    guide: 'Compare the three stages. Look for the dark disk across the core and the two cavities opening along its axis. Hide the narrow jets to isolate the illuminated walls. Each stage is a separate model of the gas and dust. Playback animates the texture within that stage.'
  },
  'plasma-globe-view': {
    plan: planPlasmaGlobeScene, scenarios: PLASMA_GLOBE_SCENARIOS, shader: globe,
    fields: ['uGas'], name: 'Plasma globe', layer: 'Branches', label: '03   /   ELECTRIC DISCHARGE',
    guide: 'Follow a streamer from the central electrode to the glass. Hide branches to count the 15 primary paths. Switch gas presets to compare illustrative colours. The paths are animated curves and the colours are not measured spectra.'
  }
};

export function stellarPage({manifest, title}) {
  const study = studies[manifest.kind];
  function resolve(recipe) {
    const {raymarch,stats} = study.plan(recipe);
    const u = raymarch.customUniforms;
    const target=raymarch.target??[0,0,0];
    const [x,y,z]=raymarch.cameraStart.map((v,i)=>v-target[i]);
    const distance=Math.hypot(x,y,z);
    return {scenario:stats.scenario, inclination:study.shader===rings || stats.inclination===undefined
      ? Math.acos(y/distance)*180/Math.PI : stats.inclination,
      exposure:stats.exposure??1, distance, target, azimuth:study.shader===pulsar ? 0 : Math.atan2(x,z),
      orbit:study.shader===rings||study.shader===air, radius:u.uRmax??u.uRg??1, top:u.uRt??0,
      fov:study.shader===air ? 54 : study.shader===globe ? 60 : study.shader===spiral ? raymarch.fov + 12 : raymarch.fov,
      fields:study.fields.flatMap(key=>u[key])};
  }
  const initial = resolve(manifest);
  const presets = study.scenarios.map(scenario=>resolve({scenario,ringOut:manifest.ringOut}));
  const options = {initial,presets,channels:study.shader===storm,title:title||manifest.title||study.name,shader:study.shader};
  const pulse=study.shader===pulsar;
  const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${study.name} · Mojulo</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#030510;color:#f6f5ed;font:14px system-ui;overflow:hidden}
canvas{width:100vw;height:100dvh;display:block;touch-action:none;cursor:grab}canvas:active{cursor:grabbing}
header,footer,#hide,#status{position:fixed}header{left:4%;top:5%;pointer-events:none;text-shadow:0 2px 14px #000}
h1{font:normal clamp(28px,4vw,56px) Georgia;margin:8px 0}small,output{font:11px monospace;letter-spacing:.12em;color:#ffd295}
footer{bottom:max(4%,28px);left:4%;width:92%;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
nav,label{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
select,button,dialog,label{background:#080d19e8;color:inherit;border:1px solid #ffffff38;padding:10px 15px;border-radius:28px;font:inherit}
button,select{cursor:pointer}button:hover,select:hover{border-color:white}button[aria-pressed=true]{background:#ffdfb2;color:#261906}
input{accent-color:#ffd295;width:102px}output{width:52px}dialog{max-width:min(90%,440px);line-height:1.65;padding:28px}dialog::backdrop{background:#0009}
#hide{top:5%;right:4%}#status{top:46%;left:10%;width:80%;text-align:center}
.credit{position:fixed;right:4%;bottom:6px;font:11px system-ui;letter-spacing:.02em;color:#cdd7ebbc;text-shadow:0 1px 4px #030510;pointer-events:none}
.clean header,.clean footer,.clean #hide{display:none}
@media(max-width:740px){button,select,label{font-size:12px;padding:8px 10px}footer{bottom:26px;gap:7px}small{font-size:9px}nav{gap:4px}}
</style><body><canvas></canvas><header><h1></h1></header>
<button id="hide">Hide</button><div id="status">Preparing the view…</div>
<footer><nav><select aria-label="Scenario" id="scenario"></select><button id="play">Play</button>
<button id="layer">${study.layer}</button><button id="reset">Reset</button><button id="guide">Guide</button></nav>
<nav><label>Inclination <input type="range" min="0" max="${study.shader===storm?112:study.shader===spiral||initial.orbit?90:88}" step=".1" id="angle"><output id="degrees"></output></label>
<label>Exposure <input type="range" min=".4" max="4" step=".01" id="gain"><output id="value"></output></label></nav><span class="credit">Made with Mojulo</span></footer>
${pulse?panel:''}<dialog><small>${study.label}</small><h2>${study.name}</h2><p>${study.guide}</p>
<p>Drag to orbit. Scroll to zoom. Press H or double-click to hide or restore controls. Reset returns to the saved recipe.</p>
<form method="dialog"><button>Close</button></form></dialog>
<script type="module">
const fail=e=>{const status=document.getElementById('status');status.hidden=false;status.textContent=window.gpuError=String(e.message||e)};
(${run.toString()})(${JSON.stringify(options).replaceAll('<','\\u003c')},fail,${pulse?'('+instrument.toString()+'),('+alignment.toString()+')':'null,null'}).catch(fail);
</script></body></html>`;
  return {kind:manifest.kind,bytes:Buffer.from(html),stats:{...study.plan(manifest).stats,
    render:'webgpu',scenarios:study.scenarios,layer:study.layer}};
}

async function run(options,fail,makePlot,signal) {
  const $=id=>document.getElementById(id);
  const canvas=document.querySelector('canvas');
  document.querySelector('h1').textContent=options.title;
  document.body.classList.toggle('clean',new URLSearchParams(location.search).get('hud')==='0');
  const adapter=await navigator.gpu?.requestAdapter();
  if(!adapter)throw Error('Open in a WebGPU browser or serve this file on localhost.');
  const device=await adapter.requestDevice();
  device.addEventListener('uncapturederror',e=>fail(e.error));
  device.lost.then(info=>fail(info.message||'Graphics device lost'));
  const ctx=canvas.getContext('webgpu'), format=navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({device,format,alphaMode:'opaque'});
  const shader=device.createShaderModule({code:options.shader});
  const pipeline=await device.createRenderPipelineAsync({layout:'auto',
    vertex:{module:shader,entryPoint:'vertex'},fragment:{module:shader,entryPoint:'main',targets:[{format}]}});
  const frame=device.createBuffer({size:112,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  const uniforms={binding:0,resource:{buffer:frame}};
  const entries=[uniforms];
  let build,vertices;
  if(options.channels){
    const buffer=device.createBuffer({size:7*57*16,usage:GPUBufferUsage.STORAGE});
    build=await device.createComputePipelineAsync({layout:'auto',compute:{module:shader,entryPoint:'build'}});
    vertices=device.createBindGroup({layout:build.getBindGroupLayout(0),entries:[uniforms,{binding:1,resource:{buffer}}]});
    entries.push({binding:2,resource:{buffer}});
  }
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries});
  let model, az, zoom, time, playing, layer, drag, timer, quick=false, busy=false, pending=false, last=0;
  const rad=Math.PI/180;
  let plot;
  function initPlot(){
    if(makePlot)plot=makePlot($,signal,phase=>{
      playing=false;time=phase/model.fields[1];refresh();
    },angle=>{playing=false;model.inclination=angle;refresh();});
  }
  function draw(now){
    pending=false;
    const budget=quick?150000:playing?560000:2100000;
    const scale=Math.min(devicePixelRatio,Math.sqrt(budget/(innerWidth*innerHeight)),
      device.limits.maxTextureDimension2D/Math.max(innerWidth,innerHeight));
    const w=Math.max(1,Math.round(innerWidth*scale)),h=Math.max(1,Math.round(innerHeight*scale));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const yaw=az+model.azimuth+(model.orbit?time*.15:0);
    const i=model.inclination*rad, x=Math.sin(yaw), z=Math.cos(yaw), s=Math.sin(i), c=Math.cos(i);
    const fov=2*Math.atan(Math.tan(model.fov*rad/2)*Math.max(1,h/w)/zoom);
    if(playing)time+=Math.min(.1,(now-last)/1000);
    last=now;
    const D=model.distance;
    const values=new Float32Array(28);
    const [tx,ty,tz]=model.target;
    values.set([tx+D*x*s,ty+D*c,tz+D*z*s,fov, z,0,-x,time, -x*c,s,-z*c,model.exposure,
      -x*s,-c,-z*s,+layer,w,h,model.radius,model.top,...model.fields]);
    if(plot){
      const phase=time*model.fields[1];
      values[22]=plot(model.inclination,model.fields[0],yaw,phase<=2*Math.PI?phase:phase%(2*Math.PI));
    }
    device.queue.writeBuffer(frame,0,values);
    const encoder=device.createCommandEncoder();
    if(build){
      const compute=encoder.beginComputePass();
      compute.setPipeline(build);compute.setBindGroup(0,vertices);compute.dispatchWorkgroups(1,7);compute.end();
    }
    const pass=encoder.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),
      loadOp:'clear',storeOp:'store'}]});
    pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.draw(3);pass.end();
    device.queue.submit([encoder.finish()]);
    device.queue.onSubmittedWorkDone().then(()=>{
      busy=false;
      if(window.gpuError)return;
      $('status').hidden=true;
      window.stellarFrame=(window.stellarFrame||0)+1;
      if(playing||pending)schedule();
    }).catch(fail);
  }
  function schedule(){
    if(busy){pending=true;return;}
    busy=true;requestAnimationFrame(draw);
  }
  function refresh(){
    $('scenario').value=model.scenario;
    $('angle').value=model.inclination;$('degrees').value=model.inclination.toFixed(1)+'°';
    $('gain').value=model.exposure;$('value').value=model.exposure.toFixed(2)+'×';
    $('play').textContent=playing?'Pause':'Play';
    $('layer').setAttribute('aria-pressed',String(layer));
    schedule();
  }
  function reset(){initPlot();model={...options.initial};az=time=0;zoom=1;playing=false;layer=true;refresh();}
  function move(){quick=true;clearTimeout(timer);timer=setTimeout(()=>{quick=false;schedule();},180);refresh();}
  for(const p of options.presets)$('scenario').add(new Option(p.scenario.replaceAll('-',' '),p.scenario));
  $('scenario').onchange=e=>{model={...options.presets.find(p=>p.scenario===e.target.value)};refresh();};
  $('angle').oninput=e=>{model.inclination=+e.target.value;move();};
  $('gain').oninput=e=>{model.exposure=+e.target.value;move();};
  $('play').onclick=()=>{playing=!playing;refresh();};
  $('layer').onclick=()=>{layer=!layer;refresh();};
  $('reset').onclick=reset;
  $('guide').onclick=()=>document.querySelector('dialog').showModal();
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,az,model.inclination];};
  canvas.onpointermove=e=>{
    if(!drag)return;
    az=drag[2]-(e.clientX-drag[0])*.007;
    model.inclination=Math.max(0,Math.min(+$('angle').max,drag[3]+(e.clientY-drag[1])*.22));move();
  };
  canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
  canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.45,Math.min(4,zoom*Math.exp(-e.deltaY*.001)));move();};
  canvas.ondblclick=$('hide').onclick=()=>document.body.classList.toggle('clean');
  window.onkeydown=e=>{if(e.key.toLowerCase()==='h')$('hide').click();};
  window.onresize=move;
  reset();
}

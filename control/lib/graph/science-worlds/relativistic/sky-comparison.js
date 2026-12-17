// Both panes use the same angular texture. Only the right pane samples the
// existing Schwarzschild compute pass. Inspection reads that exact texture.
import { rays, triangle } from './black-hole-wgsl.js';

export function projection(w,h,slope,tilt){
  const {sin,cos,hypot,atan2,acos,PI}=Math;
  const degrees=180/PI;
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const forward=[-sin(tilt),0,-cos(tilt)], up=[-cos(tilt),0,sin(tilt)];
  function direction(x,y){
    const u=(2*x+1-w)*slope/h,v=(h-2*y-1)*slope/h;
    const n=hypot(1,u,v);
    return [(forward[0]+up[0]*v)/n,u/n,(forward[2]+up[2]*v)/n];
  }
  function project(d){
    const z=dot(d,forward);
    if(z<=0)return null;
    const x=.5+d[1]*h/(2*slope*z*w),y=.5-dot(d,up)/(2*slope*z);
    return x>=0&&x<=1&&y>=0&&y<=1?[x,y]:null;
  }
  function inspect(x,y,hit){
    const fate=['escaped','disk','captured','unfinished'][hit[3]];
    const initial=direction(x,y);
    const sample={x,y,fate,initial,offset:degrees*acos(Math.max(-1,Math.min(1,dot(initial,forward))))};
    if(fate!=='escaped')return sample;
    const n=hypot(hit[0],hit[1],hit[2]);
    const source=[hit[0]/n,hit[1]/n,hit[2]/n];
    const [a,b,c]=source;
    return {...sample,source,point:project(source),
      lon:hypot(a,b)<1e-10?null:(degrees*atan2(b,a)+360)%360,
      lat:degrees*atan2(c,hypot(a,b)),
      separation:degrees*acos(Math.max(-1,Math.min(1,dot(initial,source))))};
  }
  return {direction,project,inspect,forward};
}

const shader=triangle+/* wgsl */ `
struct Sky {forward:vec4f,up:vec4f,beacon:vec4f,settings:vec4f}
@group(0) @binding(0) var<uniform> sky:Sky;
@group(0) @binding(1) var paths:texture_2d<f32>;
@group(0) @binding(2) var panorama:texture_2d<f32>;
@group(0) @binding(3) var skySampler:sampler;
fn hash(q:vec3f)->f32{
  var p=fract(q*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
fn noise(p:vec3f)->f32{
  let i=floor(p);let f=fract(p);let a=f*f*(3.-2.*f);
  let x=vec3f(1,0,0);let y=x.zxy;let z=x.yzx;
  return mix(mix(mix(hash(i),hash(i+x),a.x),mix(hash(i+y),hash(i+y+x),a.x),a.y),
             mix(mix(hash(i+z),hash(i+z+x),a.x),mix(hash(i+z+y),hash(i+1.),a.x),a.y),a.z);
}
// Triplanar stars stay continuous across the longitude seam and poles.
fn stars(p:vec2f,k:f32)->vec3f{
  let cell=floor(p);let s=hash(vec3f(cell,k));
  let a=fract(p)-.27-.46*vec2f(hash(vec3f(cell,k+1.)),hash(vec3f(cell,k+2.)));
  let r=dot(a,a);let power=pow(s,18.);
  return mix(vec3f(.32,.65,1.),vec3f(1.,.62,.29),hash(vec3f(cell,k+3.)))*
    power*(3.*exp(-r*360.)+.09*exp(-r*38.));
}
fn field(v:vec3f,k:f32)->vec3f{
  return stars(v.xy*k,1.)*v.z*v.z+stars(v.yz*k,7.)*v.x*v.x+stars(v.xz*k,12.)*v.y*v.y;
}
fn sampleSky(v:vec3f)->vec3f{
  let q=v*7.;
  let wisps=.52*noise(q)+.24*noise(2.31*q)+.14*noise(5.7*q)+.07*noise(15.*q)+.03*noise(37.*q);
  let band=abs(v.z-.38*v.y+.12+.32*(wisps-.5));
  let dust=exp(-band*8.)*pow(wisps,3.);
  let colour=mix(vec3f(.16,.44,.86),vec3f(1.,.32,.09),smoothstep(.38,.82,wisps));
  var c=vec3f(.001,.002,.007)+dust*colour*1.85+
      field(v,83.)*(.23+4.*dust)+field(v,221.)*.36;
  if(sky.settings.z>.5){
    let lon=atan2(v.y,v.x)/6.283185307;
    let lat=asin(clamp(v.z,-1.,1.))/3.141592654;
    let uv=vec2f(fract(lon),.5-lat);
    // Fade only the boundary of an imperfect panorama to a common dark sky.
    let edge=smoothstep(0.,.025,min(uv.x,1.-uv.x))*smoothstep(0.,.04,min(uv.y,1.-uv.y));
    c=mix(vec3f(.0006,.001,.002),textureSampleLevel(panorama,skySampler,uv,0.).rgb*.36,edge);
  }
  if(sky.up.w>.5){
    let a=vec2f(atan2(v.y,v.x),asin(clamp(v.z,-1.,1.)))*5.72957795;
    let g=abs(fract(a+.5)-.5);
    let line=1.-smoothstep(.002,.010,min(g.x,g.y));
    c+=vec3f(.026,.15,.21)*line;
  }
  let r=length(v-sky.beacon.xyz)/sky.settings.x;
  c+=sky.beacon.w*vec3f(1.,.57,.13)*(14.*exp(-r*r*1.6)+2.1*exp(-r*.68));
  return pow(c/(1.+c),vec3f(.4545));
}
@fragment fn main(@builtin(position) p:vec4f)->@location(0) vec4f{
  let size=vec2f(textureDimensions(paths));
  let stacked=sky.settings.y>.5;
  let right=select(p.x>=size.x,p.y>=size.y,stacked);
  let local=p.xy-select(vec2f(0.),select(vec2f(size.x,0.),vec2f(0.,size.y),stacked),right);
  let uv=(2.*local-size)*vec2f(1.,-1.)*sky.forward.w/size.y;
  var dir=normalize(sky.forward.xyz+vec3f(0.,uv.x,0.)+sky.up.xyz*uv.y);
  if(right){
    let hit=textureLoad(paths,vec2i(local),0);
    if(hit.w!=0.){return vec4f(0.,0.,0.,1.);}
    dir=normalize(hit.xyz);
  }
  return vec4f(sampleSky(dir),1.);
}`;

export function comparisonPage(sketch,opts){
  const data=JSON.stringify({opts,rays,shader,title:sketch.title||'One sky, two paths'}).replaceAll('<','\\u003c');
  const html=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>One sky, two paths · Mojulo</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#070e17;color:#eff2f3;font:14px/1.5 system-ui}
main{margin:auto;width:min(1480px,94vw);padding:3vh 0 32px}
header,nav,.row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:space-between}
h1{font:normal clamp(30px,3.1vw,49px) Georgia;margin:5px 0 12px}
small,.tag,.kicker{font:11px/1.4 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.15em;color:#8fd8d6}
p{color:#b4c7d6;margin:8px 0}button,label{padding:9px 14px;border:1px solid #314254;border-radius:22px;background:#0c1926;color:#e1ebf2;font:inherit;cursor:pointer}
button:hover{border-color:#85d6cd}button[aria-pressed=true]{background:#174343;border-color:#4d938f}
#stage{position:relative;height:clamp(310px,52vh,680px);overflow:hidden;border-radius:12px;border:1px solid #293c51;background:black}
canvas{width:100%;height:100%;display:block;cursor:crosshair;touch-action:manipulation}
.pane{position:absolute;top:0;left:0;width:50%;height:100%;pointer-events:none;overflow:hidden}
#lens{left:50%;border-left:1px solid #587082}
.tag{position:absolute;top:15px;left:15px;background:#061321da;padding:7px 10px;border-radius:4px}
#lens .tag{color:#ffd293}
.marker{position:absolute;width:25px;height:25px;border:1px solid #ffce7f;box-shadow:0 0 3px black;border-radius:50%;transform:translate(-50%,-50%)}
.marker:after{content:attr(data-label);font:11px monospace;background:#091521d9;color:#ffdb9b;position:absolute;top:-16px;left:21px;padding:2px 5px}
#second{border-style:dashed;width:20px;height:20px}#ghost{border:1px dashed #c0eae6;width:18px;height:18px}#ghost:after{color:#a6f2ec}
#state{position:absolute;top:41%;left:10%;width:80%;text-align:center;background:#0a1726ef;padding:14px}
.row{margin:14px 0}nav{justify-content:flex-start}label{display:flex;align-items:center;gap:10px}
input{accent-color:#edc687;width:104px}output{font:13px monospace;color:#f8d19a}
#metrics{display:grid;grid-template-columns:1.1fr 1fr 1.35fr 1.3fr;background:#101e2c;border:1px solid #25394a;border-radius:12px}
#metrics div{padding:16px 18px}b{display:block;font:normal clamp(17px,1.65vw,26px) Georgia;margin-top:5px}
#sep{color:#ffce7f}#note{min-height:22px}dialog{max-width:min(520px,94vw);color:inherit;background:#101e2c;border:1px solid #476375;border-radius:15px;padding:26px}dialog::backdrop{background:#0009}
@media(max-width:760px){main{padding-top:15px}#stage{height:clamp(430px,63vh,740px)}.pane{width:100%;height:50%}#lens{top:50%;left:0;border:0;border-top:1px solid #587082}.tag{top:6px;left:6px;font-size:9px}#metrics{grid-template-columns:1fr 1fr}#metrics div{padding:10px}button,label{font-size:12px;padding:7px 10px}nav{gap:6px}header p{display:none}#masses{display:grid;grid-template-columns:repeat(3,1fr);width:100%}#masses button{padding:6px}#metrics b{overflow-wrap:anywhere}#metrics div{min-width:0}}
</style>
<main>
<header><div><h1></h1></div><div><p id="observer"></p><nav><button hidden id="art">Artwork</button><button id="grid">10° grid</button><button id="reset">Reset</button><button id="help">Guide</button></nav></div></header>
<div class="row" id="experiment" hidden style="display:none"><nav id="masses"></nav><output id="pairValue"></output></div>
<div id="stage"><canvas aria-label="Matched geometric and lensed views of one synthetic sky"></canvas>
<div class="pane" id="ref"><span class="tag">01　Straight reference</span><i hidden class="marker" id="source" data-label="Source"></i><i hidden class="marker" id="ghost" data-label="Aim"></i></div>
<div class="pane" id="lens"><span class="tag">02　Gravitational lens</span><i hidden class="marker" id="image" data-label="Image"></i><i hidden class="marker" id="second" data-label="Other"></i></div>
<div id="state">Tracing light…</div></div>
<div class="row"><nav><button id="pair">Twin images</button><button id="other">Other image</button><button id="align">Align source</button><button id="shadow">Shadow</button></nav>
<label>Zoom <input type="range" id="zoom" min="0.7" max="2.2" step="0.1" value="1"><output>1.0×</output></label></div>
<section id="metrics" aria-live="polite">
<div><small>Ray outcome</small><b id="fate">—</b></div><div><small>Off center</small><b id="offset">—</b></div>
<div><small>Sky separation</small><b id="sep">—</b></div><div><small>Source lon / lat</small><b id="coords">—</b></div>
</section>
<p id="note">Select a source in the reference or inspect a ray in the lens.</p>
<div style="text-align:right;font-size:11px;color:#8298a9">Made with Mojulo</div></main>
<dialog><small>One sky, two paths</small><h2>Can one source appear twice?</h2>
<p>Pick the gold beacon in the straight view or place it elsewhere. The lens samples the same synthetic sky along bent paths. Try Other image to inspect another ray reaching the beacon. Align the source behind the center to form a ring.</p>
<p>Image separation measures the angular gap between the two direct images of a single distant beacon. The dashed aim marks the same pixel in both views. The gold source marker shows where that ray came from in the reference. Select any point in the lens to measure it. A captured ray has no sky coordinate.</p>
<p>Off center measures the viewing angle from the hole. Sky separation is the smaller angle between the initial direction and the outgoing direction in common Cartesian axes. It does not count full turns. Longitude wraps at 360°. The grid spacing is 10°.</p>
<p>Static Schwarzschild observer, no disk. The sky, colors and finite beacon size are illustrative. Optional panorama artwork changes only the background sampled by both views. The straight view is a geometric control. A marker selects the closest sampled direction within the beacon. Very thin images can fall between pixels.</p>
<form method="dialog"><button>Close</button></form></dialog>
<script type="application/json" id="panorama">null</script>
<script type="module">
const fail=e=>{const status=document.querySelector('#state');status.hidden=false;status.textContent=window.gpuError=String(e.message||e)};
(${run.toString()})(${data},${projection.toString()},fail).catch(fail);
</script></html>`;
  return {kind:sketch.manifest.kind,bytes:Buffer.from(html),stats:{...opts,system:'light',compareSky:true}};
}

async function run({opts,rays,shader,title},geometry,fail){
  const $=id=>document.getElementById(id);
  const canvas=document.querySelector('canvas');
  document.querySelector('h1').textContent=title;
  $('observer').textContent='Static observer　·　'+Number(opts.distance.toPrecision(5))+' Rₛ　·　Disk off';
  $('help').onclick=()=>document.querySelector('dialog').showModal();
  const adapter=await navigator.gpu?.requestAdapter();
  if(!adapter)throw Error('WebGPU is unavailable. Open this file in a WebGPU browser or serve it on localhost.');
  const device=await adapter.requestDevice();
  device.addEventListener('uncapturederror',e=>fail(e.error));
  device.lost.then(info=>fail(info.message||'Graphics device lost'));
  const context=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat();
  context.configure({device,format,alphaMode:'opaque'});
  const trace=await device.createComputePipelineAsync({layout:'auto',compute:{module:device.createShaderModule({code:rays}),entryPoint:'main'}});
  const asset=JSON.parse($('panorama').textContent);
  const panorama=device.createTexture({size:asset?[asset.width,asset.height]:[1,1],format:'rgba8unorm-srgb',
    usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});
  const sampler=device.createSampler({addressModeU:'repeat',magFilter:'linear',minFilter:'linear'});
  let artwork=false;
  if(asset){
    const image=new Image();image.src=asset.url;await image.decode();
    device.queue.copyExternalImageToTexture({source:image},{texture:panorama},[asset.width,asset.height]);
    artwork=true;$('art').hidden=false;
  }
  const layout=device.createBindGroupLayout({entries:[
    {binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{}},
    {binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'unfilterable-float'}},
    {binding:2,visibility:GPUShaderStage.FRAGMENT,texture:{}},
    {binding:3,visibility:GPUShaderStage.FRAGMENT,sampler:{}}]});
  const module=device.createShaderModule({code:shader});
  const paint=await device.createRenderPipelineAsync({layout:device.createPipelineLayout({bindGroupLayouts:[layout]}),
    vertex:{module,entryPoint:'vertex'},fragment:{module,entryPoint:'main',targets:[{format}]}});
  const uniform=()=>device.createBuffer({size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  const camera=uniform(),sky=uniform();
  let D=opts.distance;
  const tilt=opts.inclination*Math.PI/180;
  const base=opts.pair ? .61 : Math.min(1.5,.51*Math.sqrt(30/D));
  const radius=base*.012;
  let w,h,stacked,slope,project,map,texture,group,beacon,selected,alternate;
  let selection=null;
  let grid=opts.sky==='grid',mode='pair',busy=false,pending=false;
  const runs=opts.runs||[];
  function setRun(i){
    if(busy)return;
    const row=runs[i];
    D=row.distance;opts.pair=row.pair;mode='pair';
    $('observer').textContent='Fixed radius 900 km  ·  Source 6° off axis  ·  No disk';
    Array.from($('masses').children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  }
  if(opts.pair){
    $('experiment').hidden=false;$('experiment').style.display='flex';
    runs.forEach((row,i)=>{
      const button=document.createElement('button');
      button.textContent=row.mass+' M☉';
      button.onclick=()=>{if(!busy){setRun(i);update();}};
      $('masses').append(button);
    });
    if(runs.length)setRun(0);
  }
  function marker(id,point){
    $(id).hidden=!point;
    if(point){$(id).style.left=100*point[0]+'%';$(id).style.top=100*point[1]+'%';}
  }
  const degrees=x=>x==null?'—':x.toFixed(2)+'°';
  function sample(x,y){
    const i=(y*w+x)*4;
    return project.inspect(x,y,map.subarray(i,i+4));
  }
  function show(){
    const e=device.createCommandEncoder();
    device.queue.writeBuffer(sky,0,new Float32Array([...project.forward,slope,-Math.cos(tilt),0,Math.sin(tilt),+grid,
      ...(beacon||project.forward),+!!beacon,radius,+stacked,+artwork,0]));
    const pass=e.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store'}]});
    pass.setPipeline(paint);pass.setBindGroup(0,group);pass.draw(3);pass.end();device.queue.submit([e.finish()]);
    const s=selected,aim=s?[(s.x+.5)/w,(s.y+.5)/h]:null;
    marker('image',aim);marker('ghost',aim);marker('source',beacon&&project.project(beacon));
    marker('second',alternate&&mode!=='align'?[(alternate.x+.5)/w,(alternate.y+.5)/h]:null);
    $('image').dataset.label=s?.source?'Image':'Ray';
    $('fate').textContent=({escaped:'Escaped',captured:'Captured',unfinished:'Step limit'})[s?.fate]||'No match';
    $('offset').textContent=degrees(s?.offset);$('sep').textContent=degrees(s?.separation);
    $('coords').textContent=s?.source?degrees(s.lon)+' / '+degrees(s.lat):'—';
    $('other').disabled=!selected||!alternate;
    $('art').setAttribute('aria-pressed',String(artwork));
    $('grid').setAttribute('aria-pressed',String(grid));
    $('note').textContent=!s?'No sampled image within the beacon. Zoom out or place the source closer to the center.':
      !s.source?(s.fate==='captured'?'This ray enters the hole. There is no source on the sky.':'The integration ended before the ray reached the sky.'):
      !s.point?'The ray escapes to a source outside the reference frame.':
      mode==='align'?'Aligned source. The bright ring shows multiple directions toward the same beacon.':
      'Select a source in the straight view or inspect a ray in the lens. The dashed circle marks the same aim.';
    if(opts.pair){
      $('pairValue').textContent=mode==='pair'?'Image separation  '+opts.pair.value.toFixed(2)+'°':'Free inspection · Twin images restores the experiment';
      if(mode==='pair'&&(!alternate||!selected)) $('note').textContent='Zoom out to see both images.';
      else if(mode==='pair') $('note').textContent='The two gold circles mark one beacon. Image separation measures the angle between them. Sky separation below the lens compares one ray to its straight path.';
    }
    window.comparison={w,h,slope,tilt,D,selected,alternate,beacon,grid,radius,stacked,artwork};
  }
  // Scan the cached map only on selection. Use opposite projected half-planes
  // to pick distinct images, never a neighboring pixel on the same image.
  function locate(source,preferred=null){
    beacon=source;selected=preferred;alternate=null;
    if(!source){show();return;}
    const [a,b,c]=source;
    const dx=preferred?preferred.x+.5-w/2:b,dy=preferred?preferred.y+.5-h/2:a*Math.cos(tilt)-c*Math.sin(tilt);
    const best=[radius*radius,radius*radius],index=[-1,-1];
    for(let i=0;i<map.length;i+=4){
      if(map[i+3]!==0)continue;
      const err=(a-map[i])**2+(b-map[i+1])**2+(c-map[i+2])**2;
      if(err>=radius*radius)continue;
      const j=i/4;
      const side=+(((j%w+.5-w/2)*(Math.hypot(dx,dy)<1e-9?1:dx)+(Math.floor(j/w)+.5-h/2)*dy)<0);
      if(err<best[side]){best[side]=err;index[side]=j;}
    }
    const at=j=>j<0?null:sample(j%w,Math.floor(j/w));
    selected=preferred||at(index[0])||at(index[1]);
    if(preferred||index[0]>=0)alternate=at(index[1]);
    show();
  }
  function choose(name){
    selection=null;mode=name;
    if(name==='shadow')locate(null,sample(Math.floor(w/2),Math.floor(h/2)));
    else if(name==='align')locate(project.forward);
    else if(opts.pair){
      const a=opts.pair.sourceDeg*Math.PI/180;
      const source=project.forward.map((v,i)=>i===1?Math.sin(a):v*Math.cos(a));
      const at=angle=>{
        const x=Math.round((w-1+h*Math.tan(angle*Math.PI/180)/slope)/2);
        return x>=0&&x<w?sample(x,Math.floor(h/2)):null;
      };
      beacon=source;selected=at(opts.pair.primary);alternate=at(opts.pair.secondary);show();
    }
    else locate(geometry(w,h,base,tilt).direction(w*.59-.5,h*.44-.5));
  }
  async function rebuild(){
    if(busy){pending=true;return;}
    busy=true;window.rayReady=false;
    try{
      stacked=matchMedia('(max-width:760px)').matches;
      const width=canvas.clientWidth/(stacked?1:2),height=canvas.clientHeight/(stacked?2:1);
      const scale=Math.min(Math.max(1.5,devicePixelRatio),Math.sqrt(1250000/(width*height)),device.limits.maxTextureDimension2D/(2*Math.max(width,height)));
      w=Math.max(16,16*Math.floor(width*scale/16));h=Math.max(2,Math.round(height*scale));
      canvas.width=w*(stacked?1:2);canvas.height=h*(stacked?2:1);
      slope=base*Math.max(1,h/w)/+$('zoom').value;
      project=geometry(w,h,slope,tilt);
      texture?.destroy();
      const usage=GPUTextureUsage;
      texture=device.createTexture({size:[w,h],format:'rgba32float',usage:usage.STORAGE_BINDING|usage.TEXTURE_BINDING|usage.COPY_SRC});
      const bind=(pipeline,buffer)=>device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
        {binding:0,resource:{buffer}},{binding:1,resource:texture.createView()},
        ...(pipeline===paint?[{binding:2,resource:panorama.createView()},{binding:3,resource:sampler}]:[])]});
      const compute=bind(trace,camera);group=bind(paint,sky);
      device.queue.writeBuffer(camera,0,new Float32Array([w,h,D,slope,Math.sin(tilt),Math.cos(tilt),0,0,0,0,1]));
      const read=device.createBuffer({size:w*h*16,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
      try{
        const enc=device.createCommandEncoder(),pass=enc.beginComputePass();
        pass.setPipeline(trace);pass.setBindGroup(0,compute);pass.dispatchWorkgroups(Math.ceil(w/8),Math.ceil(h/8));pass.end();
        enc.copyTextureToBuffer({texture},{buffer:read,bytesPerRow:w*16},[w,h]);
        device.queue.submit([enc.finish()]);await read.mapAsync(GPUMapMode.READ);
        map=new Float32Array(read.getMappedRange()).slice();
      }finally{read.destroy();}
      if(mode==='pick'&&selection){
        const s=sample(Math.floor(selection[0]*w),Math.floor(selection[1]*h));
        locate(s.source||null,s);
      }else if(mode==='pick'&&beacon)locate(beacon);
      else choose(mode);
      await device.queue.onSubmittedWorkDone();
      if(!window.gpuError&&!pending){$('state').hidden=true;window.rayReady=true;}
    }finally{busy=false;if(pending){pending=false;rebuild().catch(fail);}}
  }
  for(const id of ['pair','align','shadow'])$(id).onclick=()=>{if(!busy)choose(id);};
  $('other').onclick=()=>{if(!busy&&selected&&alternate){[alternate,selected]=[selected,alternate];selection=null;show();}};
  $('art').onclick=()=>{if(asset){artwork=!artwork;if(!busy)show();}};
  $('grid').onclick=()=>{grid=!grid;if(!busy)show();};
  canvas.onclick=e=>{
    if(busy)return;
    const box=canvas.getBoundingClientRect();
    const i=Math.floor((e.clientX-box.left)*canvas.width/box.width),j=Math.floor((e.clientY-box.top)*canvas.height/box.height);
    const x=i%w,y=j%h;
    selection=i<w&&j<h?null:[(x+.5)/w,(y+.5)/h];
    mode='pick';
    if(i<w&&j<h)locate(project.direction(x,y));
    else {const s=sample(x,y);locate(s.source||null,s);}
  };
  function update(){document.querySelector('label output').value=(+$('zoom').value).toFixed(1)+'×';rebuild().catch(fail);}
  $('zoom').oninput=update;
  $('reset').onclick=()=>{if(runs.length)setRun(0);mode='pair';artwork=!!asset;grid=opts.sky==='grid';$('zoom').value=1;update();};
  window.onresize=update;
  window.readRay=sample;
  await rebuild();
}

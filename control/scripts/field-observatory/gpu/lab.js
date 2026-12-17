import { createTaijiGPU, packTaiji } from '../../../lib/graph/effects/taiji-webgpu.js';

const el = id => document.getElementById(id);
const status = el('status'), run = el('run'), preset = el('preset');
let reverse = false, paused = false, busy = false, seconds = 0, previous = 0;
let device, context, pipeline, current, reference, xyz;
const left = el('cpu').getContext('2d');

function recipe(kind) {
  const hand = reverse ? 'left' : 'right', other = reverse ? 'right' : 'left';
  const base = { id:'spring', at:[0,0,0], dust:512, leaves:80, height:5.6,
    radius:1.55, lift:1.26, shear:.72, turns:.38, seed:92, chirality:hand };
  if (kind === 'one') return [base];
  if (kind === 'eight') return Array.from({length:8}, (_,i) => ({
    ...base, id:'spire'+i, seed:i+12, at:[(i-3.5)*.94,0,0], radius:.44,
    height:3.3+2*Math.sin(Math.PI*i/7), chirality:i%2 ? hand : other,
  }));
  if (kind === 'small') return [{ ...base, dust:128, leaves:0 }];
  return [{ ...base, height:2.1, radius:.72, branches:[-1,1].map(sign => ({
    axis:[sign*.71,0,1], height:4, radius:1.28, chirality: sign<0 ? hand : other,
  })) }];
}

function cpuStep(pack, t, dst) {
  for (const root of pack.roots) root.write(t, null, dst.subarray(root.offset*3));
}

function drawCPU(ctx) {
  ctx.clearRect(0,0,840,600);
  for (const root of reference.roots) {
    for (let i=0; i<root.count; i++) {
      const k = (i+root.offset)*3, leaf = i>=512, size = leaf ? 6 : 4;
      ctx.fillStyle = leaf ? '#76e0cd' : '#f7c581';
      ctx.fillRect(420+87*xyz[k]-size/2,552-87*xyz[k+2]+20*xyz[k+1]-size/2,size,size);
    }
  }
}

async function initGPU() {
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) throw Error('WebGPU unavailable. Open in a WebGPU-enabled browser.');
  const gpu = await adapter.requestDevice();
  const format = navigator.gpu.getPreferredCanvasFormat();
  const module = gpu.createShaderModule({code:`
    struct Out { @builtin(position) pos: vec4f, @location(0) color: vec4f }
    @vertex fn point(@builtin(vertex_index) i:u32, @location(0) p:vec4f) -> Out {
      let corners = array(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(1,1));
      let leaf = p.w > 1.5;
      let xy = vec2f(87.*p.x, 87.*p.z-20.*p.y-252.) + corners[i]*select(2.,3.,leaf);
      var out: Out;
      out.pos = vec4f(xy/vec2f(420,300),0.,1.);
      out.color = select(vec4f(247,197,129,255),vec4f(118,224,205,255),leaf)/255.;
      if (p.w == 0.) { out.pos.x = 4.; }
      return out;
    }
    @fragment fn tint(in:Out) -> @location(0) vec4f { return in.color; }`});
  pipeline = await gpu.createRenderPipelineAsync({layout:'auto', vertex:{module, entryPoint:'point',
    buffers:[{arrayStride:16,stepMode:'instance',attributes:[{shaderLocation:0,offset:0,format:'float32x4'}]}]},
    fragment:{module,entryPoint:'tint',targets:[{format}]},primitive:{topology:'triangle-strip'}});
  context = el('gpu').getContext('webgpu');
  context.configure({device:gpu,format,alphaMode:'premultiplied'});
  device = gpu;
  const info = adapter.info;
  status.textContent = [info?.vendor,info?.architecture,info?.description].filter(Boolean).join(' · ') || 'WebGPU ready';
  device.lost.then(info => fallback('WebGPU device lost. '+info.message));
}
function fallback(reason) {
  device = null;
  current?.destroy();
  current = null;
  el('label').textContent = 'CPU mirror · GPU offline';
  el('gpu').replaceWith(Object.assign(document.createElement('canvas'), {id:'gpu',width:840,height:600}));
  run.disabled = true;
  status.textContent = reason+' Showing the CPU reference in both panels.';
}
function draw() {
  cpuStep(reference,seconds,xyz);
  drawCPU(left);
  if (!current) return drawCPU(el('gpu').getContext('2d'));
  const encoder = device.createCommandEncoder();
  current.encode(encoder,seconds);
  const pass = encoder.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),
    clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}]});
  pass.setPipeline(pipeline);
  pass.setVertexBuffer(0,current.positions);
  pass.draw(4,current.count);
  pass.end();
  device.queue.submit([encoder.finish()]);
}
function lock(value) {
  busy = value;
  for (const id of ['preset','flip','pause']) el(id).disabled = value;
  run.disabled = value || !device;
}
async function reset() {
  lock(true);
  const spec = recipe(preset.value);
  reference = packTaiji(spec);
  xyz = new Float32Array(reference.count*3);
  current?.destroy();
  try { if (device) current = await createTaijiGPU(device,spec); }
  catch (e) { fallback(e.message); }
  lock(false);
  draw();
}
function tick(ms) {
  if (!busy && !paused) {
    seconds += Math.min(.05,(ms-previous)/1000);
    draw();
  }
  previous = ms;
  requestAnimationFrame(tick);
}

async function measure(spec) {
  const pack = packTaiji(spec), gpu = await createTaijiGPU(device,spec);
  const dst = new Float32Array(pack.count*3);
  const upload = device.createBuffer({size:dst.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});
  const check = device.createBuffer({size:gpu.positions.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
  const queue = device.queue;
  function dispatch(t, read) {
    const encoder = device.createCommandEncoder();
    gpu.encode(encoder,t);
    if (read) encoder.copyBufferToBuffer(gpu.positions,0,check,0,check.size);
    queue.submit([encoder.finish()]);
  }
  try {
    let error = 0;
    for (const t of [0,.4,2.75,8.25,15]) {
      cpuStep(pack,t,dst);
      dispatch(t,true);
      await check.mapAsync(GPUMapMode.READ);
      const result = new Float32Array(check.getMappedRange());
      for (let i=0; i<pack.count; i++) for (let k=0;k<3;k++)
        error = Math.max(error,Math.abs(dst[3*i+k]-result[4*i+k]));
      check.unmap();
    }
    const times = [[],[],[]];
    // Rotate the order, discard a warm-up batch and drain the queue between paths.
    for (let round=0;round<=5;round++) for (let j=0;j<3;j++) {
      const path = (j+round)%3, n = 48;
      const start = performance.now();
      for (let i=0;i<n;i++) {
        const t = round+i/60;
        if (path===2) dispatch(t,false);
        else {
          cpuStep(pack,t,dst);
          if (path===1) queue.writeBuffer(upload,0,dst);
        }
      }
      if (path!==0) await queue.onSubmittedWorkDone();
      if (round) times[path].push((performance.now()-start)/n);
    }
    return [...times.map(data=>data.sort((a,b)=>a-b)[2]),error];
  } finally {
    check.destroy();
    upload.destroy();
    gpu.destroy();
  }
}
run.onclick = async () => {
  lock(true);
  const adapter = status.textContent.split(' — ')[0];
  el('rows').replaceChildren();
  let peak = 0;
  try {
    await device.queue.onSubmittedWorkDone();
    for (const [kind,name] of [['small','128'],['one','592'],['fork','592 · fork'],['eight','4,736']]) {
      status.textContent = adapter+' — Measuring '+name+'…';
      const values = await measure(recipe(kind));
      const row = el('rows').insertRow();
      row.insertCell().textContent = name;
      values.forEach((x,i)=>row.insertCell().textContent=i===3 ? x.toExponential(2) : x.toFixed(3));
      peak = Math.max(peak,values[3]);
    }
    status.textContent = adapter+' — '+(peak<.001 ? 'All samples agree within 0.001 world units.' : 'Check position differences above tolerance.');
  } catch (error) { status.textContent = error.message; }
  finally { lock(false); }
};
el('pause').onclick = () => { paused = !paused; el('pause').textContent = paused ? 'Play' : 'Pause'; };
el('flip').onclick = () => { reverse = !reverse; reset(); };
preset.onchange = reset;
async function start() {
  lock(true);
  try { await initGPU(); } catch (error) { fallback(error.message); }
  await reset();
  requestAnimationFrame(tick);
}
start();

import { taijiStamp } from '../effects/taiji-presets.js';
import { makeWorldTaiji, readWorldTaiji } from '../effects/world-taiji.js';
import { taijiRate, taijiOrbit } from '../effects/taiji-field.js';
import { packCompiledTaiji, createPackedTaijiGPU, taijiCompute } from '../effects/taiji-webgpu.js';

// Use the viewer's Z-up camera, multisample target and scene depth. The first
// six vec4s of uniB hold the projection-view matrix and right/up camera axes.
const drawShader = `
@group(0) @binding(1) var sprites: texture_2d_array<f32>;
struct Camera { vp: mat4x4f, right: vec4f, up: vec4f }
@group(0) @binding(0) var<uniform> camera: Camera;
struct Vertex {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(1) tint: vec4f,
  @location(2) @interpolate(flat) layer: i32,
}
@vertex fn tracer(@builtin(vertex_index) i:u32, @location(0) point:vec4f, @location(1) style:vec3f) -> Vertex {
  let corners = array(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(1,1));
  let uv = corners[i];
  let leaf = point.w > 1.5;
  let radius = select(vec2f(.0375),vec2f(.07,.039),leaf);
  let delta = uv * select(radius,vec2f(style.x*.5),style.x>0.);
  var v:Vertex;
  v.pos = camera.vp * vec4f(point.xyz + camera.right.xyz*delta.x + camera.up.xyz*delta.y,1.);
  if (point.w == 0.) { v.pos = vec4f(2.,2.,2.,1.); }
  v.uv = uv;
  v.tint = select(vec4f(1.,.77,.38,.7),vec4f(.63,.36,.09,.88),leaf);
  v.layer = i32(style.z);
  if (style.x > 0.) { v.tint = vec4f(1.,1.,1.,style.y); }
  return v;
}
@fragment fn soften(v:Vertex) -> @location(0) vec4f {
  if (v.layer >= 0) {
    let xy = vec2i(clamp(vec2f(v.uv.x,-v.uv.y)*32.+32.,vec2f(0),vec2f(63)));
    return textureLoad(sprites,xy,v.layer,0)*v.tint;
  }
  let fade = 1.-smoothstep(.25,1.,dot(v.uv,v.uv));
  return vec4f(v.tint.rgb,v.tint.a*fade);
}`;

// Serialized into the offline viewer. All dependencies are parameters so
// build-time renaming of module bindings cannot change the embedded program.
async function mount(device, camera, target, samples, depth, blend, fields,
  compile, rate, orbit, pack, create, compute, draw, stamp) {
  const data = pack(fields.map(field => ({field,compiled:compile(field,rate,orbit)})));
  const gpu = await create(device,data,1,compute);
  // Immutable appearance data. No per-frame texture or position uploads.
  const atlas = device.createTexture({size:[64,64,fields.length],format:'rgba8unorm',
    usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});
  const styles = device.createBuffer({size:data.count*12,usage:GPUBufferUsage.VERTEX,mappedAtCreation:true});
  const values = new Float32Array(styles.getMappedRange());
  fields.forEach((field,i)=>{
    const {count,offset} = data.roots[i];
    const sprite = field.appearance && stamp(field.appearance);
    if (sprite) device.queue.writeTexture({texture:atlas,origin:[0,0,i]},sprite.pixels,{bytesPerRow:256},[64,64,1]);
    const attr = sprite ? [sprite.size,field.appearance.opacity,i] : [0,0,-1];
    for(let j=offset;j<offset+count;j++) values.set(attr,3*j);
  });
  styles.unmap();
  const module = device.createShaderModule({code:draw});
  const pipeline = await device.createRenderPipelineAsync({
    layout:'auto',
    vertex:{module,entryPoint:'tracer',buffers:[{arrayStride:16,stepMode:'instance',
      attributes:[{shaderLocation:0,offset:0,format:'float32x4'}]},
      {arrayStride:12,stepMode:'instance',attributes:[{shaderLocation:1,offset:0,format:'float32x3'}]}]},
    fragment:{module,entryPoint:'soften',targets:[{format:target,blend}]},
    primitive:{topology:'triangle-strip'},depthStencil:depth,multisample:{count:samples},
  });
  const group = device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
    entries:[{binding:0,resource:{buffer:camera}},{binding:1,resource:atlas.createView({dimension:'2d-array'})}]});
  let start;
  return {
    compute(encoder,now) {
      start ??= now;
      gpu.encode(encoder,(now-start)/1000);
    },
    draw(pass) {
      pass.setPipeline(pipeline);
      pass.setBindGroup(0,group);
      pass.setVertexBuffer(0,gpu.positions);
      pass.setVertexBuffer(1,styles);
      pass.draw(4,gpu.count);
    },
  };
}

export function taijiViewer(spec) {
  const fields = readWorldTaiji(spec);
  if (!fields.length) return {};
  const live = fields.filter(f=>!f.follow && f.dust+f.leaves>0);
  const report = {
    currents:live.length,
    tracers:live.reduce((total,f)=>total+f.dust+f.leaves,0),
    skippedFollowers:fields.filter(f=>f.follow).map(f=>f.id),
    skippedMaterialResponses:fields.filter(f=>Object.values(f.influence??{}).some(Boolean)).map(f=>f.id),
  };
  if (!live.length) return {report};
  const args = [live,makeWorldTaiji,taijiRate,taijiOrbit,packCompiledTaiji,createPackedTaijiGPU,taijiCompute,drawShader,taijiStamp]
    .map(x=>typeof x==='function' ? x.toString() : JSON.stringify(x).replaceAll('<','\\u003c')).join(',');
  return {report,hooks:{
    init:`const taiji = await (${mount})(device,uniB,TARGET,SAMPLES,DEPTH(false),BLEND,${args});`,
    compute:'  taiji.compute(e,now);',
    draw:'  taiji.draw(p);',
  }};
}

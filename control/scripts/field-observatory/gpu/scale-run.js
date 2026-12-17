import { createPackedTaijiGPU } from '../../../lib/graph/effects/taiji-webgpu.js';
import { scenario, paths } from './scale-core.js';

const width=960, height=320;
export async function setup(canvas) {
  const adapter=await navigator.gpu?.requestAdapter();
  if (!adapter) throw Error('WebGPU unavailable. Open the downloaded file in a WebGPU-enabled browser.');
  const device=await adapter.requestDevice(), queue=device.queue;
  const format=navigator.gpu.getPreferredCanvasFormat();
  const surface=canvas.getContext('webgpu');
  surface.configure({device, format, usage:GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT});
  const target=device.createTexture({size:[width,height],format,
    usage:GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC});
  const view=target.createView();
  const shader=device.createShaderModule({code:`
    struct Vertex { @builtin(position) p:vec4f, @location(0) color:vec4f }
    override stride:u32;
    @group(0) @binding(0) var<storage,read> positions:array<f32>;
    @vertex fn point(@builtin(vertex_index) vertex:u32) -> Vertex {
      let base = (vertex / 4u) * stride;
      let xyz = vec3f(positions[base],positions[base+1u],positions[base+2u]);
      let i = vertex % 4u;
      let corner = array(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(1,1));
      let center = vec2f(xyz.x * 39.,(xyz.z-3.)*46. + xyz.y*11.);
      let tint = mix(vec3f(.19,.88,.84),vec3f(1.,.65,.22),clamp(xyz.z/6.,0.,1.));
      var out:Vertex;
      out.p=vec4f((center+1.2*corner[i])/vec2f(480,160),0,1);
      out.color=vec4f(tint,.48);
      return out;
    }
    @fragment fn color(in:Vertex)->@location(0) vec4f {return in.color;}
  `});
  const pipeline = stride => device.createRenderPipelineAsync({ layout:'auto',
    vertex:{module:shader,entryPoint:'point',constants:{stride:stride/4}},
    fragment:{module:shader,entryPoint:'color',targets:[{format,blend:{
      color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},
      alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}}]},
    primitive:{topology:'triangle-list'} });
  const cpuPipe=await pipeline(12), gpuPipe=await pipeline(16);
  // One indexed stream avoids a separate tiny instance for every quad.
  const indices=device.createBuffer({size:131072*6*4,usage:GPUBufferUsage.INDEX,mappedAtCreation:true});
  const values=new Uint32Array(indices.getMappedRange());
  for(let i=0;i<131072;i++) {
    const n=4*i;
    values.set([n,n+1,n+2,n+2,n+1,n+3],6*i);
  }
  indices.unmap();
  const bind=(pipe,buffer)=>device.createBindGroup({layout:pipe.getBindGroupLayout(0),
    entries:[{binding:0,resource:{buffer}}]});
  const info=adapter.info;
  const name=[info?.vendor,info?.architecture,info?.description].filter(Boolean).join(' · ') || 'WebGPU';
  let trouble;
  device.lost.then(e=>{trouble=Error('Device lost. Reload the page. '+e.message);});
  device.onuncapturederror=e=>{trouble=e.error;};

  async function measure(count,depth,signal,preview=false) {
    const pack=scenario(count,depth);
    const gpu=await createPackedTaijiGPU(device,pack,8);
    const xyz=new Float32Array(count*3);
    const slices=pack.roots.map(root=>xyz.subarray(3*root.offset,3*(root.offset+root.count)));
    const upload=device.createBuffer({size:xyz.byteLength,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.STORAGE});
    const cpuGroup=bind(cpuPipe,upload),gpuGroup=bind(gpuPipe,gpu.positions);
    const read=device.createBuffer({size:count*16,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
    function cpu(t) {
      for (let i=0;i<8;i++) pack.roots[i].write(t,null,slices[i]);
    }
    function step(path,t,copy=false,show=false) {
      const onCPU=path===0 || path===3;
      if (onCPU) {
        cpu(t);
        queue.writeBuffer(upload,0,xyz);
        if (path===0) return;
      }
      const encoder=device.createCommandEncoder();
      if (!onCPU) gpu.encode(encoder,t,null,path===1);
      if (path>=3) {
        const pass=encoder.beginRenderPass({colorAttachments:[{view,loadOp:'clear',storeOp:'store',
          clearValue:[.025,.06,.09,1]}]});
        pass.setPipeline(onCPU ? cpuPipe : gpuPipe);
        pass.setBindGroup(0,onCPU ? cpuGroup : gpuGroup);
        pass.setIndexBuffer(indices,'uint32');
        pass.drawIndexed(count*6);
        pass.end();
        if (show) encoder.copyTextureToTexture({texture:target},{texture:surface.getCurrentTexture()},[width,height]);
      }
      if (copy) encoder.copyBufferToBuffer(gpu.positions,0,read,0,read.size);
      queue.submit([encoder.finish()]);
    }
    try {
      step(4,1.25,false,true);
      await queue.onSubmittedWorkDone();
      if (trouble) throw trouble;
      if (preview) return;
      let maxError=0, mismatches=0;
      // Both dispatch layouts must agree with the same reference at both times.
      for (const t of [.375,2.25]) {
        cpu(t);
        for (const path of [1,2]) {
          step(path,t,true);
          await read.mapAsync(GPUMapMode.READ);
          const pos=new Float32Array(read.getMappedRange());
          for (let i=0;i<count;i++) {
            const error=Math.max(Math.abs(pos[4*i]-xyz[3*i]),Math.abs(pos[4*i+1]-xyz[3*i+1]),
              Math.abs(pos[4*i+2]-xyz[3*i+2]));
            if (!(error<.001) || pos[4*i+3]!==1) mismatches++;
            maxError=Math.max(maxError,error);
          }
          read.unmap();
        }
      }
      const samples=paths.map(()=>[]);
      const iterations=/swiftshader|llvmpipe/i.test(name)
        ? Math.min(8,Math.max(1,8192/count))
        : Math.min(48,Math.max(2,65536/count));
      for (let round=0;round<6;round++) {
        for (let j=0;j<paths.length;j++) {
          signal.throwIfAborted();
          const path=(j+round)%paths.length;
          const start=performance.now();
          for(let i=0;i<iterations;i++) step(path,round+i/60);
          await queue.onSubmittedWorkDone();
          if (trouble) throw trouble;
          if (round) samples[path].push((performance.now()-start)/iterations);
        }
      }
      const ms=samples.map(series=>[...series].sort((a,b)=>a-b)[2]);
      return {count,depth,ms,iterations,samples,maxError,mismatches,valid:!mismatches && ms.every(x=>x>0)};
    } finally {
      read.destroy();
      upload.destroy();
      gpu.destroy();
    }
  }
  return {name,measure};
}

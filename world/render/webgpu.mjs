import {packFrame,identical} from './frame.mjs'

export const shader=`
struct Lens {
  eye: vec4f,
  right: vec4f,
  up: vec4f,
  forward: vec4f,
}
@group(0) @binding(0) var<uniform> lens: Lens;
@group(0) @binding(1) var grains: texture_2d<f32>;
@group(0) @binding(2) var deposits: texture_2d<f32>;
struct Varying {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(1) @interpolate(flat) tint: vec4f,
}
@vertex fn vertexMain(@location(0) point: vec3f, @location(1) uv: vec2f,
                      @location(2) tint: vec4f) -> Varying {
  let p = point - lens.eye.xyz;
  let z = dot(p,lens.forward.xyz);
  let clip = vec4f(dot(p,lens.right.xyz)*lens.right.w,
                   dot(p,lens.up.xyz)*lens.up.w,
                   (z-0.1)*(8000.0/7999.9), z);
  return Varying(clip,uv,tint);
}
@fragment fn fragmentMain(input: Varying) -> @location(0) vec4f {
  if (input.tint.w < 0.5) { return vec4f(input.tint.rgb,1.0); }
  let uv = fract(input.uv*0.5);
  let grain = textureLoad(grains,vec2i(uv*vec2f(textureDimensions(grains,0))),0);
  let stone = input.tint.w < 1.5;
  let detail = select(grain.b,grain.r,stone)-0.5;
  let rock = textureLoad(deposits,vec2i(uv*vec2f(textureDimensions(deposits,0))),0);
  let weather = select(0.0,0.22*(rock.g-rock.r)-0.32*rock.b,stone);
  let footprint = 1.0/(input.pos.w*lens.eye.w);
  let fade = clamp(1.0-footprint*85.0,0.0,1.0);
  let w = footprint*3.0;
  let d = fract(input.uv.y*3.0+0.5)-0.5;
  let joint = clamp((min(d+0.5*w,0.012)-max(d-0.5*w,-0.012))/w,0.0,1.0);
  let scale = 1.0+fade*(detail*0.85+weather)-0.24*joint;
  return vec4f(input.tint.rgb*scale,1.0);
}`

// One device per viewer. The caller owns CPU fallback and may retry with a new device.
export async function openGPU(canvas,materials,onLoss,gpu=globalThis.navigator?.gpu){
  const adapter=await gpu?.requestAdapter()
  if(!adapter)throw Error('No WebGPU adapter')
  const device=await adapter.requestDevice()
  let closed=false,depth,buffer,size=0,context
  const close=()=>{
    if(closed)return
    closed=true
    context?.unconfigure()
    device.destroy()
  }
  device.lost.then(info=>{
    if(!closed){close();onLoss?.(info.message||'Device lost')}
  })
  try{
    const format=gpu.getPreferredCanvasFormat()
    context=canvas.getContext('webgpu')
    if(!context)throw Error('WebGPU canvas unavailable')
    device.pushErrorScope('validation')
    context.configure({device,format,alphaMode:'opaque',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})
    const module=device.createShaderModule({code:shader})
    const pipeline=await device.createRenderPipelineAsync({
      layout:'auto',
      vertex:{module,entryPoint:'vertexMain',buffers:[{arrayStride:36,attributes:[
        {shaderLocation:0,offset:0,format:'float32x3'},
        {shaderLocation:1,offset:12,format:'float32x2'},
        {shaderLocation:2,offset:20,format:'float32x4'}]}]},
      fragment:{module,entryPoint:'fragmentMain',targets:[{format}]},
      primitive:{topology:'triangle-list',cullMode:'none'},
      depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'less'}
    })
    const uniform=device.createBuffer({size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
    const textures=[]
    function texture(width,height,data){
      const tex=device.createTexture({size:[width,height],format:'rgba8unorm',
        usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
      device.queue.writeTexture({texture:tex},data,{bytesPerRow:width*4},[width,height])
      textures.push({tex,width,height,bytes:new Uint8Array(data)})
      return tex.createView()
    }
    const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
      {binding:0,resource:{buffer:uniform}},
      {binding:1,resource:texture(512,512,materials.field)},
      {binding:2,resource:texture(1024,192,materials.rill.bytes())}
    ]})
    const issue=await device.popErrorScope()
    if(issue||closed)throw Error(issue?.message||'Device lost')
    // Retain the last committed vertex bytes per device. Always submit the
    // full draw because presentation textures and depth are transient.
    let uploaded,lens
    async function draw(frame,readback=false){
      if(closed)throw Error('Renderer closed')
      const {width,height,camera,vertices,clear}=packFrame(frame)
      device.pushErrorScope('validation')
      const old=uploaded,priorLens=lens
      uploaded=lens=undefined // any failure forces a cold upload
      const words=new Uint32Array(vertices.buffer)
      const view=new Uint32Array(camera.buffer)
      let copy,error,vertexBytes=0,cameraBytes=0,textureBytes=0
      const stride=Math.ceil(width*4/256)*256
      try{
        const fields=[materials.field,materials.rill.bytes()]
        for(const [i,t] of textures.entries()){
          const data=fields[i]
          if(!identical(t.bytes,data)){
            device.queue.writeTexture({texture:t.tex},data,{bytesPerRow:t.width*4},[t.width,t.height])
            t.bytes=new Uint8Array(data)
            textureBytes+=data.byteLength
          }
        }
        if(!depth||canvas.width!==width||canvas.height!==height){
          canvas.width=width;canvas.height=height
          depth?.destroy()
          depth=device.createTexture({size:[width,height],format:'depth32float',usage:GPUTextureUsage.RENDER_ATTACHMENT})
        }
        if(!buffer||vertices.byteLength>size){
          buffer?.destroy()
          size=Math.max(36,vertices.byteLength)
          buffer=device.createBuffer({size,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST})
        }
        if(!priorLens||view.some((x,i)=>x!==priorLens[i])){
          device.queue.writeBuffer(uniform,0,camera)
          cameraBytes=camera.byteLength
        }
        // Coalesce adjacent changed quads. Compare actual packed data so
        // skipped views, reordered geometry and transient helpers are safe.
        const strideWords=54
        let start=-1
        for(let i=0;i<=words.length;i+=strideWords){
          let dirty=i<words.length&&(!old||old.length!==words.length)
          if(!dirty&&i<words.length){
            for(let k=i;k<i+strideWords;k++)if(old[k]!==words[k]){dirty=true;break}
          }
          if(dirty&&start<0)start=i
          if(!dirty&&start>=0){
            device.queue.writeBuffer(buffer,start*4,vertices.subarray(start,i))
            vertexBytes+=(i-start)*4
            start=-1
          }
        }
        const target=context.getCurrentTexture()
        const encoder=device.createCommandEncoder()
        const pass=encoder.beginRenderPass({
          colorAttachments:[{view:target.createView(),clearValue:clear,loadOp:'clear',storeOp:'store'}],
          depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}
        })
        pass.setPipeline(pipeline)
        pass.setBindGroup(0,group)
        pass.setVertexBuffer(0,buffer)
        pass.draw(vertices.length/9)
        pass.end()
        if(readback){
          copy=device.createBuffer({size:stride*height,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
          encoder.copyTextureToBuffer({texture:target},{buffer:copy,bytesPerRow:stride},[width,height])
        }
        device.queue.submit([encoder.finish()])
      }finally{error=await device.popErrorScope()}
      if(error||closed){for(const t of textures)t.bytes=null;copy?.destroy();throw Error(error?.message||'Device lost')}
      uploaded=words
      lens=view
      if(!copy)return {vertexBytes,cameraBytes,textureBytes}
      try{
        await copy.mapAsync(GPUMapMode.READ)
        const src=new Uint8Array(copy.getMappedRange()),rgb=new Uint8Array(height*(3*width+1))
        const r=format==='bgra8unorm'?2:0
        for(let y=0,i=0;y<height;y++){
          i++
          for(let x=0;x<width;x++){
            const j=y*stride+x*4
            rgb[i++]=src[j+r];rgb[i++]=src[j+1];rgb[i++]=src[j+2-r]
          }
        }
        return {w:width,h:height,rgb}
      }finally{copy.destroy()}
    }
    return {draw,close}
  }catch(e){close();throw e}
}

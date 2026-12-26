import {bounds,changes,snapshot} from './changes.mjs'
import {packLens,packFace,identical,validateFrame} from './frame.mjs'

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
@group(0) @binding(3) var<storage,read> evidence: array<f32>;
fn lighting(face: u32, uv: vec2f, lit: vec3f) -> vec3f {
  let base = face*5u;
  var p = u32(evidence[base]);
  let count = u32(evidence[base+1u]);
  for (var j=0u; j<count; j++) {
    let n = u32(evidence[p+4u]);
    var hit = uv.x>=evidence[p] && uv.y>=evidence[p+1u] &&
              uv.x<=evidence[p+2u] && uv.y<=evidence[p+3u];
    p += 5u;
    for (var k=0u; k<n && hit; k+=3u) {
      hit = uv.x*evidence[p+k]+uv.y*evidence[p+k+1u]+evidence[p+k+2u]>=0.0;
    }
    if (hit) { return vec3f(evidence[base+2u],evidence[base+3u],evidence[base+4u]); }
    p += n;
  }
  return lit;
}
struct Varying {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(2) @interpolate(flat) face: u32,
  @location(1) @interpolate(flat) tint: vec4f,
}
@vertex fn vertexMain(@builtin(vertex_index) idx: u32, @location(0) point: vec3f, @location(1) uv: vec2f,
                      @location(2) tint: vec4f) -> Varying {
  let p = point - lens.eye.xyz;
  let z = dot(p,lens.forward.xyz);
  let clip = vec4f(dot(p,lens.right.xyz)*lens.right.w,
                   dot(p,lens.up.xyz)*lens.up.w,
                   (z-0.1)*(8000.0/7999.9), z);
  return Varying(clip,uv,idx/6u,tint);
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
  return vec4f(lighting(input.face,input.uv,input.tint.rgb)*scale,1.0);
}`

// Retain face order (including equal-depth ties). Never cull a near-plane
// crossing merely because its unclipped corners are outside the scissor.
function ranges(n,include){
  const runs=[]
  let first=-1
  for(let i=0;i<=n;i++){
    if(i<n&&include(i)){
      if(first<0)first=i
    }else if(first>=0){
      runs.push([first,i-first])
      first=-1
    }
  }
  return runs
}
function intersects(a,[x,y,r,b]){
  return !a||a[0]<r&&a[2]>x&&a[1]<b&&a[3]>y
}
function sameVertex(a,b){
  if(!a||a.fill!==b.fill||!!a.surface!==!!b.surface||a.group!==b.group)return false
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)
    if(a.corners[i][j]!==b.corners[i][j])return false
  return true
}

// The same selection is available for inspection on machines without
// an adapter. Only the device path retains projected bounds between calls.
function selectFaces(packet,delta,boxes){
  const n=packet.faces.length
  if(!delta.redraw||!n)return []
  if(!delta.box||!delta.reuse)return [[0,n]]
  return ranges(n,i=>intersects(boxes?boxes[i]:bounds(packet,packet.faces[i],true),delta.box))
}
const count=runs=>runs.reduce((sum,[,length])=>sum+length,0)
export function previewGPU(previous,frame,invalid){
  const delta=changes(previous,frame,invalid,true)
  const submitted=count(selectFaces(frame.packet,delta))
  return {submitted,faces:frame.packet.faces.length,redraw:delta.redraw,reuse:delta.reuse}
}

// A render pass clear ignores the scissor. For local repair reset both
// attachments with one clipped triangle, then replay opaque faces in order.
const resetShader=`
@group(0) @binding(0) var<uniform> background: vec4f;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let p = array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3));
  return vec4f(p[i],1.0,1.0);
}
@fragment fn fs() -> @location(0) vec4f { return background; }
`


// One device per viewer. The caller owns CPU fallback and may retry with a new device.
export async function openGPU(canvas,materials,onLoss,gpu=globalThis.navigator?.gpu){
  const adapter=await gpu?.requestAdapter()
  if(!adapter)throw Error('No WebGPU adapter')
  const device=await adapter.requestDevice()
  let closed=false,colour,depth,buffer,size=0,context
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
    context.configure({device,format,alphaMode:'opaque',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_DST})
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
    // Stable rows keep one growing receiver from relocating its neighbours.
    // Reclaim abandoned spans by compacting when the arena fills.
    const capacity=4*1024*1024
    const evidence=device.createBuffer({size:capacity,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
    let rows=[],tailOffset=4096*5
    function plan(faces,compact){
      const writes=[]
      if(compact){rows=[];tailOffset=4096*5}
      rows.length=faces.length
      for(const [i,f] of faces.entries()){
        const list=f.shadows??[],key=list.length?JSON.stringify([f.ambient,list]):''
        let row=rows[i]
        if(row?.key===key)continue
        const data=[]
        for(const s of list)data.push(...s.bounds,s.edges.length,...s.edges)
        if(!row||row.size<data.length){
          row={offset:tailOffset,size:data.length}
          tailOffset+=data.length
          if(tailOffset*4>capacity){
            if(compact)throw Error('Shadow storage exhausted')
            return plan(faces,true)
          }
        }
        rows[i]={...row,key}
        const ambient=list.length?[1,3,5].map(j=>parseInt(f.ambient.slice(j,j+2),16)/255):[0,0,0]
        writes.push([5*i,new Float32Array([row.offset,list.length,...ambient])])
        if(data.length)writes.push([row.offset,new Float32Array(data)])
      }
      if(!compact)return writes
      // A cold load needs just one contiguous write for each section.
      const headers=new Float32Array(5*faces.length),payload=new Float32Array(tailOffset-4096*5)
      for(const [offset,data] of writes){
        if(offset<4096*5)headers.set(data,offset)
        else payload.set(data,offset-4096*5)
      }
      return [[0,headers],[4096*5,payload]].filter(([,data])=>data.length)
    }
    const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
      {binding:0,resource:{buffer:uniform}},
      {binding:1,resource:texture(512,512,materials.field)},
      {binding:2,resource:texture(1024,192,materials.rill.bytes())},
      {binding:3,resource:{buffer:evidence}}
    ]})
    const reset=device.createShaderModule({code:resetShader})
    const erase=await device.createRenderPipelineAsync({
      layout:'auto',vertex:{module:reset,entryPoint:'vs'},
      fragment:{module:reset,entryPoint:'fs',targets:[{format}]},
      depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'always'}
    })
    const bg=device.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
    const resetGroup=device.createBindGroup({layout:erase.getBindGroupLayout(0),
      entries:[{binding:0,resource:{buffer:bg}}]})
    const issue=await device.popErrorScope()
    if(issue||closed)throw Error(issue?.message||'Device lost')

    const setupBytes=textures.reduce((n,t)=>n+t.bytes.byteLength,0)
    let prior,vertices,indexBuffer,selection,indexCapacity=0,boxes=[],epoch=0,applied=0,tail=Promise.resolve()
    function invalidate(){epoch++}
    async function execute(frame,readback,generation){
      if(closed)throw Error('Renderer closed')
      const {width,height,camera,clear}=packLens(frame)
      const {packet}=frame,{faces}=packet,n=faces.length
      const old=prior?.packet
      const resize=!colour||canvas.width!==width||canvas.height!==height||
        (old&&(old.viewBox.width!==width||old.viewBox.height!==height))
      const fields=[materials.field,materials.rill.bytes()]
      const uploads=textures.map((t,i)=>!identical(t.bytes,fields[i]))
      const reason=!old?'cold':applied!==generation?'invalidated':resize?'resize':
        uploads.some(Boolean)?'materials':undefined
      const delta=changes(prior,frame,reason,true)
      const area=width*height
      const partial=!!delta.box&&delta.redraw<area
      const mode=!delta.redraw?'skip':partial?'repair':'full'
      const cameraDirty=!old||JSON.stringify(old.cameras)!==JSON.stringify(packet.cameras)||
        old.viewBox.width!==width||old.viewBox.height!==height
      const grow=!buffer||n*216>size
      if(grow)vertices=new Float32Array(Math.max(54,n*54))
      const dirty=ranges(n,i=>{
        const changed=grow||!sameVertex(old?.faces[i],faces[i])
        if(changed)packFace(vertices,54*i,faces[i])
        if(changed||cameraDirty)boxes[i]=bounds(packet,faces[i],true)
        return changed
      })
      boxes.length=n
      const draws=selectFaces(packet,delta,boxes)
      const packed=count(dirty),submitted=count(draws)
      // 4096 quads × 6 vertices fits uint16. Each run occupies a multiple
      // of four bytes. Preserve source order and reuse an identical list.
      let indices
      if(draws.length>1){
        indices=new Uint16Array(submitted*6)
        let i=0
        for(const [start,length] of draws)
          for(let j=start*6;j<(start+length)*6;j++)indices[i++]=j
      }
      const stride=Math.ceil(width*4/256)*256
      const stats={mode,reason:delta.reason,parts:delta.parts,scissor:partial?delta.box:null,
        faces:n,packed,submitted,skipped:n-submitted,drawCalls:Number(submitted>0)+Number(partial),indexBytes:0,
        sceneTriangles:2*submitted,resetTriangles:Number(partial),
        redraw:delta.redraw,reuse:delta.reuse,vertexBytes:packed*216,vertexWrites:dirty.length,
        cameraBytes:cameraDirty?64:0,backgroundBytes:!old||old.bg!==packet.bg?16:0,
        textureBytes:0,setupBytes,presentBytes:delta.redraw?area*4:0,
        readbackBytes:readback?stride*height:0,submissions:0,
        targetBytes:area*8,vertexCapacity:vertices.byteLength}
      let copy
      device.pushErrorScope('validation')
      try{
        let error
        try{
          for(const [i,t] of textures.entries()){
            if(!uploads[i])continue
            const data=fields[i]
            device.queue.writeTexture({texture:t.tex},data,{bytesPerRow:t.width*4},[t.width,t.height])
            stats.textureBytes+=data.byteLength
            t.bytes=new Uint8Array(data)
          }
          if(resize){
            canvas.width=width;canvas.height=height
            colour?.destroy();depth?.destroy()
            colour=device.createTexture({size:[width,height],format,
              usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})
            depth=device.createTexture({size:[width,height],format:'depth32float',usage:GPUTextureUsage.RENDER_ATTACHMENT})
          }
          if(grow){
            buffer?.destroy()
            size=vertices.byteLength
            buffer=device.createBuffer({size,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST})
          }
          if(cameraDirty)device.queue.writeBuffer(uniform,0,camera)
          if(stats.backgroundBytes)device.queue.writeBuffer(bg,0,new Float32Array(clear))
          for(const [start,length] of dirty)
            device.queue.writeBuffer(buffer,start*216,vertices.subarray(start*54,(start+length)*54))
          if(indices&&!identical(selection,indices)){
            if(indexCapacity<indices.byteLength){
              indexBuffer?.destroy()
              indexCapacity=n*12
              indexBuffer=device.createBuffer({size:indexCapacity,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST})
            }
            device.queue.writeBuffer(indexBuffer,0,indices)
            stats.indexBytes=indices.byteLength
            selection=indices
          }
          stats.indexCapacity=indexCapacity
          stats.shadowCapacity=capacity
          stats.shadowBytes=0
          for(const [offset,data] of plan(faces,!old)){
            device.queue.writeBuffer(evidence,offset*4,data)
            stats.shadowBytes+=data.byteLength
          }
          if(delta.redraw||readback){
            const encoder=device.createCommandEncoder()
            if(delta.redraw){
              const load=partial?'load':'clear'
              const pass=encoder.beginRenderPass({
                colorAttachments:[{view:colour.createView(),clearValue:clear,loadOp:load,storeOp:'store'}],
                depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:load,depthStoreOp:'store'}
              })
              if(partial){
                const [x,y,r,b]=delta.box
                pass.setScissorRect(x,y,r-x,b-y)
                pass.setPipeline(erase)
                pass.setBindGroup(0,resetGroup)
                pass.draw(3)
              }
              pass.setPipeline(pipeline)
              pass.setBindGroup(0,group)
              pass.setVertexBuffer(0,buffer)
              if(indices){
                pass.setIndexBuffer(indexBuffer,'uint16')
                pass.drawIndexed(indices.length)
              }else if(submitted)pass.draw(submitted*6,1,draws[0][0]*6)
              pass.end()
              encoder.copyTextureToTexture({texture:colour},{texture:context.getCurrentTexture()},[width,height])
            }
            if(readback){
              copy=device.createBuffer({size:stride*height,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
              encoder.copyTextureToBuffer({texture:colour},{buffer:copy,bytesPerRow:stride},[width,height])
            }
            device.queue.submit([encoder.finish()])
            stats.submissions++
          }
        }finally{error=await device.popErrorScope()}
        if(error||closed)throw Error(error?.message||'Device lost')
        prior=frame
        applied=generation
        if(!copy)return stats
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
        return {w:width,h:height,rgb,stats}
      }catch(e){
        prior=undefined
        for(const t of textures)t.bytes=null
        colour?.destroy();depth?.destroy();buffer?.destroy()
        indexBuffer?.destroy()
        indexCapacity=0
        selection=indexBuffer=colour=depth=buffer=undefined
        throw e
      }finally{copy?.destroy()}
    }
    async function draw(frame,readback=false){
      if(closed)throw Error('Renderer closed')
      validateFrame(frame)
      const saved={...snapshot(frame),version:frame.version},generation=epoch
      const job=tail.then(()=>execute(saved,readback,generation))
      tail=job.catch(()=>{})
      return job
    }
    return {draw,close,invalidate}
  }catch(e){close();throw e}
}

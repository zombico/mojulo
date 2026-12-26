import {alpineShader} from './ember-light.mjs'
import {shadowDrift} from './shadow-knowledge.mjs'
import {idleLimit,checkIdleBudget,residentMerit,admission} from './resident-merit.mjs'
import {checkGas,adaptiveGas} from './merit.mjs'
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
// Atomic tags make collisions replacements, never false matches. The face
// owns 1024 slots. Two low bits encode clear, blocked or unresolved.
@group(0) @binding(4) var<storage,read_write> cells: array<atomic<u32>>;
@group(0) @binding(5) var<storage,read_write> responses: array<atomic<u32>>;
fn lighting(face: u32, uv: vec2f, lit: vec3f) -> vec3f {
  let base = face*5u;
  let count = u32(evidence[base+1u]);
  if (count==0u) { return lit; }
  let sky = vec3f(evidence[base+2u],evidence[base+3u],evidence[base+4u]);
  let q = floor(uv*32.0);
  let valid = all(q>=vec2f(0.0)) && all(q<vec2f(32768.0));
  let code = vec2u(clamp(q,vec2f(0.0),vec2f(32767.0)));
  let tag = (code.x+32768u*code.y)*4u;
  let slot = face*1024u+((code.x*73u+code.y*151u)%1024u);
  // The direct path binds a single dummy word. Never read or write it.
  let cacheable = valid && arrayLength(&cells)>1u && slot<arrayLength(&cells);
  var saved = 0u;
  if(cacheable){saved=atomicLoad(&cells[slot]);}
  if (valid && saved==tag+1u) { return lit; }
  if (valid && saved==tag+2u) { return sky; }
  let lo = q/32.0;
  let hi = lo+vec2f(0.03125);
  var p = u32(evidence[base]);
  var clearCell = valid;
  for (var j=0u; j<count; j++) {
    let n = u32(evidence[p+4u]);
    let low = vec2f(evidence[p],evidence[p+1u]);
    let high = vec2f(evidence[p+2u],evidence[p+3u]);
    p += 5u;
    if (any(hi<low) || any(lo>high)) { p+=n; continue; }
    var hit = all(uv>=low) && all(uv<=high);
    var inside = valid && all(lo>=low) && all(hi<=high);
    var outside = false;
    for (var k=0u; k<n; k+=3u) {
      let a = evidence[p+k];
      let b = evidence[p+k+1u];
      let c = evidence[p+k+2u];
      let guard = 0.000002*(abs(a)*max(abs(lo.x),abs(hi.x))+abs(b)*max(abs(lo.y),abs(hi.y))+abs(c)+1.0);
      hit = hit && uv.x*a+uv.y*b+c>=0.0;
      if (max(lo.x*a,hi.x*a)+max(lo.y*b,hi.y*b)+c < -guard) {
        outside=true;
        hit=false;
        break;
      }
      inside = inside && min(lo.x*a,hi.x*a)+min(lo.y*b,hi.y*b)+c>guard;
    }
    if (hit) {
      if (cacheable && inside) { atomicStore(&cells[slot],tag+2u); }
      return sky;
    }
    clearCell = clearCell && outside;
    p += n;
  }
  if (cacheable && clearCell) { atomicStore(&cells[slot],tag+1u); }
  return lit;
}
${admission}
fn materialResponse(uv: vec2f, stone: bool) -> f32 {
  let g = vec2u(uv*vec2f(512.0));
  let r = vec2u(uv*vec2f(1024.0,192.0));
  let key = select(1048576u+g.x+512u*g.y,r.x+1024u*g.y+524288u*(r.y%2u),stone);
  let prior = atomicLoad(&responses[key]);
  if (prior!=0u) { return bitcast<f32>(prior); }
  let grain = textureLoad(grains,vec2i(g),0);
  let detail = select(grain.b,grain.r,stone)-0.5;
  var weather = 0.0;
  if (stone) {
    let rock = textureLoad(deposits,vec2i(r),0);
    weather = 0.22*(rock.g-rock.r)-0.32*rock.b;
  }
  let response = detail*0.85+weather;
  atomicStore(&responses[key],bitcast<u32>(response));
  return response;
}
// The unused fourth component of forward carries 8 * tap count + channel mask.
fn surfaceIntegral(uv: vec2f, stone: bool, code: u32) -> f32 {
  let g = vec2i(uv*512.0);
  let channel = select(2u,0u,stone);
  let h = textureLoad(grains,g,0)[channel]*255.0;
  let count = i32(code>>3u);
  let size = select(8,16,count>64);
  let wide = select(size,32,count==512);
  let bits = select(select(3u,4u,wide==16),5u,wide==32);
  var paint = 0.0;
  var shade = 0.0;
  var fibre = 0.0;
  for(var i=0; i<count; i++){
    let u = (i*5+(i>>bits)*2)&(wide-1);
    let v = (i*3+(i>>bits))&(size-1);
    let a = 2*u+1-wide;
    let b = 2*v+1-size;
    if ((code&1u)!=0u){
      let xy = (g+vec2i(2*a,b>>1u))&vec2i(511);
      paint += textureLoad(grains,xy,0)[channel]*255.0-128.0;
    }
    if ((code&2u)!=0u){
      let xy = (g+vec2i(a,b))&vec2i(511);
      let rise = textureLoad(grains,xy,0)[channel]*255.0-h;
      shade += max(0.0,rise-f32(3*(abs(a)+abs(b))));
    }
    if ((code&4u)!=0u){
      let p = f32(g.x*8)+f32(u*8)/f32(wide);
      let q = f32(g.y*8)+f32(v*8)/f32(size);
      let warp = abs(p%256.0-128.0)*0.25;
      let phase = (i32(q+warp)+((i32(p)>>5u)&3))&63;
      fibre += select(1.0,-7.0,phase<8);
    }
  }
  return (paint*0.002-shade*0.006+fibre*0.04)/f32(count);
}
// Negative lens code enables a retained local integral. A zero result is
// stored as negative zero so a cleared slot unambiguously means "unknown".
// Concurrent misses compute identical values. No locks or waiting.
fn localIntegral(uv: vec2f, stone: bool, work: f32) -> f32 {
  if (work>0.0) { return surfaceIntegral(uv,stone,u32(work)); }
  let g = vec2u(uv*512.0);
  let key = 1310720u + select(262144u,0u,stone) + g.x + 512u*g.y;
  let bits = atomicLoad(&responses[key]);
  if (bits!=0u) { return bitcast<f32>(bits); }
  let value = surfaceIntegral(uv,stone,u32(-work));
  atomicStore(&responses[key],select(bitcast<u32>(value),0x80000000u,value==0.0));
  return value;
}
struct Varying {
  @builtin(position) pos: vec4f,
  @location(3) world: vec3f,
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
  return Varying(clip,point,uv,idx/6u,tint);
}
${alpineShader}
@fragment fn fragmentMain(input: Varying) -> @location(0) vec4f {
  let lit=visibleColour(input);
  if (input.tint.w < 0.5) { return vec4f(lit,1.0); }
  let stone=input.tint.w<1.5;

  return shadeVisible(input.uv,input.pos.w,lit,stone,admitted(input.uv,input.face,stone));
}
@group(0) @binding(7) var requestIDs: texture_2d<u32>;
@group(0) @binding(8) var surfaces: texture_2d<u32>;
@vertex fn resolveVertex(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32((i<<1u)&2u)*2.0-1.0,f32(i&2u)*2.0-1.0,0.0,1.0);
}
@fragment fn resolveSurface(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let pixel=vec2i(pos.xy);
  return resolveInput(textureLoad(surfaces,pixel,0),textureLoad(requestIDs,pixel,0).r);
}
@group(0) @binding(10) var<storage,read_write> backlog:array<atomic<u32>>;
@fragment fn resolvePacked(@builtin(position) pos:vec4f)->@location(0) vec4f {
  let pixel=vec2i(pos.xy);
  let raw=textureLoad(surfaces,pixel,0);
  let id=textureLoad(requestIDs,pixel,0).r;
  // Match the allocation ledger even if another fragment just warmed this UV.
  if(id!=0u && id!=0xff000000u && grants[16388u+(id&0xffffffu)-1u]!=32u){
    let j=1u+6u*atomicAdd(&backlog[0],1u);
    if(j+5u<arrayLength(&backlog)){
      atomicStore(&backlog[j],u32(pixel.y)*grants[2]+u32(pixel.x));
      atomicStore(&backlog[j+1u],id);
      for(var c=0u;c<4u;c++){atomicStore(&backlog[j+2u+c],raw[c]);}
    }
  }
  return resolveInput(raw,id);
}
fn resolveInput(raw:vec4u,id:u32)->vec4f {
  let kind=raw.w>>24u;
  let lit=vec3f(vec3u(raw.w,raw.w>>8u,raw.w>>16u)&vec3u(255u))/255.0;
  if(kind==0u){return vec4f(lit,1.0);}
  let uv=bitcast<vec2f>(raw.xy);
  let stone=kind==1u;
  var funded=id==0xff000000u;
  if(!funded && id!=0u){
    funded=grants[16388u+(id&0xffffffu)-1u]==32u || known(uv,stone);
  }
  return shadeVisible(uv,bitcast<f32>(raw.z),lit,stone,funded);
}
@group(0) @binding(9) var<storage,read> pending: array<u32>;
struct PointInput {
  @builtin(position) pos:vec4f,
  @location(0) @interpolate(flat) id:u32,
  @location(1) @interpolate(flat) raw:vec4u,
}
@vertex fn pendingVertex(@builtin(vertex_index) i:u32)->PointInput {
  let j=1u+i*6u;
  let k=pending[j];
  let size=vec2f(f32(grants[2]),f32(grants[3]));
  let pixel=vec2f(vec2u(k%grants[2],k/grants[2]))+vec2f(0.5);
  let ndc=(pixel/size)*vec2f(2.0,-2.0)+vec2f(-1.0,1.0);
  return PointInput(vec4f(ndc,0.0,1.0),pending[j+1u],
    vec4u(pending[j+2u],pending[j+3u],pending[j+4u],pending[j+5u]));
}
@fragment fn pendingFragment(input:PointInput)->@location(0) vec4f {
  let id=input.id;
  let raw=input.raw;
  if(id!=0xff000000u && grants[16388u+(id&0xffffffu)-1u]!=32u){discard;}
  let lit=vec3f(vec3u(raw.w,raw.w>>8u,raw.w>>16u)&vec3u(255u))/255.0;
  return shadeVisible(bitcast<vec2f>(raw.xy),bitcast<f32>(raw.z),lit,(raw.w>>24u)==1u,true);
}

fn shadeVisible(coords: vec2f, invW: f32, lit: vec3f, stone: bool, funded: bool) -> vec4f {
  let uv = min(fract(coords*0.5),vec2f(0.99999994));
  var response = 0.0;
  let footprint = 1.0/(invW*lens.eye.w);
  if (footprint*85.0<1.0 && funded) {
    response = materialResponse(uv,stone);
    if(lens.forward.w!=0.0){
      response += localIntegral(uv,stone,lens.forward.w);
    }
  }
  let fade = clamp(1.0-footprint*85.0,0.0,1.0);
  let w = footprint*3.0;
  let d = fract(coords.y*3.0+0.5)-0.5;
  let joint = clamp((min(d+0.5*w,0.012)-max(d-0.5*w,-0.012))/w,0.0,1.0);
  let scale = 1.0+fade*response-0.24*joint;
  return vec4f(lit*scale,1.0);
}`

// Byte-equivalent forecast, not a timestamp. A polygon bound requires at
// least four floats. Discount overlaps, mixed cells and uncertain coverage
// by 31/32. Limit extrapolation for large and heavily occluded receivers.
export function shadowBenefit(faces,boxes,area){
  let tests=0
  for(let i=0;i<faces.length;i++){
    const count=faces[i].shadows?.length
    if(!count)continue
    const b=boxes[i]
    const pixels=b?Math.max(0,b[2]-b[0])*Math.max(0,b[3]-b[1]):area/32
    tests+=Math.min(pixels,area/4)*Math.min(16,count)
  }
  return Math.round(.5*Math.min(tests,area*24))
}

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
  if(!a||a.ember!==b.ember||a.fill!==b.fill||!!a.surface!==!!b.surface||a.group!==b.group)return false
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
export async function openGPU(canvas,materials,onLoss,gpu=globalThis.navigator?.gpu,measureShadow=false,clockMs=()=>performance.now()){
  const adapter=await gpu?.requestAdapter()
  if(!adapter)throw Error('No WebGPU adapter')
  let timed=adapter.features?.has('timestamp-query')??false
  let device
  if(timed){
    try{device=await adapter.requestDevice({requiredFeatures:['timestamp-query']})}
    catch{timed=false}
  }
  device??=await adapter.requestDevice()
  let calibration,clock,profile,monitor
  // These timestamp resources belong to isolated replay. Live drift
  // sampling uses asynchronous queue completion without an image copy.
  function clockWrites(){
    return clock?{timestampWrites:{querySet:clock.query,beginningOfPassWriteIndex:0,endOfPassWriteIndex:1}}:{}
  }
  async function shadowTime(){
    if(!clock)return null
    await clock.read.mapAsync(GPUMapMode.READ)
    try{
      const [a,b]=new BigUint64Array(clock.read.getMappedRange())
      return b>a?Number(b-a)/1e6:null
    }finally{clock.read.unmap()}
  }
  let budget,closed=false,colour,depth,buffer,size=0,context
  const close=()=>{
    if(closed)return
    closed=true
    budget?.clean(true)
    context?.unconfigure()
    clock?.query.destroy()
    clock?.resolve.destroy()
    clock?.read.destroy()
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
    if(timed&&measureShadow){
      clock={query:device.createQuerySet({type:'timestamp',count:2}),
        resolve:device.createBuffer({size:16,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC}),
        read:device.createBuffer({size:16,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})}
    }
    context.configure({device,format,alphaMode:'opaque',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_DST})
    const module=device.createShaderModule({code:shader})
    const geometry={
      layout:'auto',
      vertex:{module,entryPoint:'vertexMain',buffers:[{arrayStride:36,attributes:[
        {shaderLocation:0,offset:0,format:'float32x3'},
        {shaderLocation:1,offset:12,format:'float32x2'},
        {shaderLocation:2,offset:20,format:'float32x4'}]}]},
      fragment:{module,entryPoint:'fragmentMain',targets:[{format}]},
      primitive:{topology:'triangle-list',cullMode:'none'},
      depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'less'}
    }
    const pipeline=await device.createRenderPipelineAsync(geometry)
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
    const storage=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST
    let cells=device.createBuffer({size:4,usage:storage}),lastBenefit=0
    const baseBytes=1310720*4,integralBytes=2*512*512*4
    let expanded=false,responses=device.createBuffer({size:baseBytes,usage:storage})
    const pending=new Set()
    budget=residentMerit(device,module,geometry,uniform)
    let grants=budget.buffer()
    const grainView=texture(512,512,materials.field),rockView=texture(1024,192,materials.rill.bytes())
    const bind=()=>device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
      {binding:0,resource:{buffer:uniform}},
      {binding:1,resource:grainView},
      {binding:2,resource:rockView},
      {binding:3,resource:{buffer:evidence}},
      {binding:4,resource:{buffer:cells}},
      {binding:5,resource:{buffer:responses}},
      {binding:6,resource:{buffer:grants}}
    ]})
    let group=bind()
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
    let previousMerit,previousWork=0,prior,vertices,indexBuffer,selection,indexCapacity=0,boxes=[],epoch=0,applied=0,queued=0,tail=Promise.resolve()
    function invalidate(){epoch++}
    async function execute(start,frame,readback,generation,request,diagnostic,cacheAware,fused,sparse,packResolve,adaptiveStorage,pooling,residency,idleBudget,unified){
      if(closed)throw Error('Renderer closed')
      const watch=monitor
      let sample
      const {width,height,camera,clear}=packLens(frame)
      const {packet}=frame,{faces}=packet,n=faces.length
      const old=prior?.packet
      const resize=!colour||canvas.width!==width||canvas.height!==height||
        (old&&(old.viewBox.width!==width||old.viewBox.height!==height))
      const work=materials.work?.code??0
      camera[15]=work
      const changedWork=previousWork!==work
      const fields=[materials.field,materials.rill.bytes()]
      const uploads=textures.map((t,i)=>!identical(t.bytes,fields[i]))
      const reason=!old?'cold':applied!==generation?'invalidated':resize?'resize':
        (changedWork||uploads.some(Boolean))?'materials':undefined
      const change=changes(prior,frame,reason,true)
      const automatic=request==='auto'
      if(changedWork)calibration=undefined
      // The second draw of a paired timestamp probe would inherit the first
      // draw's results. Use cached full detail in auto until independently timed.
      const probe=work>=0&&timed&&n>0&&change.reason!=='unchanged'&&
        (diagnostic||automatic&&!calibration)
      const area=width*height
      const cold=!old||reason==='invalidated'||changedWork||uploads.some(Boolean)||
        prior.scope!==frame.scope||prior.region!==frame.region
      const adaptive=request==='adaptive'
      const gas=adaptive?adaptiveGas(materials.work,change,cold,previousMerit,area,packet.cameras[0].worldFraming):
        automatic?(probe||calibration?.keep?1024:Infinity):request
      const {delta,merit,still}=budget.plan(change,gas,width,height,cold,cacheAware&&work<0&&gas!==Infinity,fused,sparse&&!probe,packResolve,adaptiveStorage,pooling,residency,idleBudget)
      const partial=!!delta.box&&delta.redraw<area
      const mode=!delta.redraw?'skip':partial?'repair':'full'
      const cameraDirty=changedWork||!old||JSON.stringify(old.cameras)!==JSON.stringify(packet.cameras)||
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
      const stats={geometryPasses:Number(delta.redraw>0&&submitted>0),prepasses:0,pendingBytes:budget.pendingBytes(),resolveVisits:0,...(merit?{merit}:{}),meritBytes:0,mode,reason:delta.reason,parts:delta.parts,scissor:partial?delta.box:null,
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
          // Invalidation follows applied frames. Keep offscreen changes
          // pending until a command buffer actually consumes the history.
          const flush=!old||reason==='invalidated'||(changedWork||uploads.some(Boolean))||
            prior.scope!==frame.scope||prior.region!==frame.region
          if(!flush)for(let i=0;i<n;i++){
            const a=old.faces[i],b=faces[i]
            if(!a||a.address!==b.address||JSON.stringify(a.corners)!==JSON.stringify(b.corners)||
              JSON.stringify(a.shadows)!==JSON.stringify(b.shadows))pending.add(i)
          }
          if(work<0&&!expanded){
            const previous=responses
            responses=device.createBuffer({size:baseBytes+integralBytes,usage:storage})
            previous.destroy()
            expanded=true
            group=bind()
          }
          stats.integralBytes=expanded?integralBytes:0
          // Each face has 1024 certified shadow cells. Group the rows in
          // 64-face blocks so small topology edits need no reallocation.
          const evaluating=delta.redraw&&(!still||!fused)
          const needed=Math.ceil(n/64)*64*4096
          if(cold)lastBenefit=0
          if(unified&&evaluating)lastBenefit=shadowBenefit(faces,boxes,area)
          const want=evaluating?needed:cells.size>4?cells.size:0
          const price=want*(!flush&&cells.size===want ? .125 : .375)
          const rule=profile?.rules[gas===Infinity?'full':String(gas)]
          const operation=!flush&&cells.size===want?'retain':'build'
          const compatible=unified&&evaluating&&rule&&work===profile.work&&width===profile.width&&
            height===profile.height&&n===profile.faces&&want===profile.bytes&&
            (gas===Infinity||fused&&cacheAware&&sparse)
          const now=compatible&&profile.persistent?Date.now():0
          const fits=estimate=>profile.persistent?
            estimate.at<=now&&now<estimate.expires&&lastBenefit>=estimate.min&&lastBenefit<=estimate.max:
            lastBenefit>=rule.min&&lastBenefit<=rule.max
          // A negative warm result vetoes construction only while it is current.
          const veto=compatible&&rule.retain.factor===0&&fits(rule.retain)
          const factor=veto?0:compatible&&fits(rule[operation])?rule[operation].factor:1
          const choice=unified?budget.decide(want,lastBenefit*factor,price,idleBudget):
            {keep:true,requested:4096*4096}
          // Compare only the learned arm actually taken. A warm veto of
          // construction or a memory denial cannot test the build estimate.
          if(watch&&start!==undefined&&compatible&&factor!==1&&(!veto||operation==='retain')&&
            choice.keep===(factor>0)&&!cold&&!probe&&!readback&&!diagnostic&&
            change.reason==='camera'&&mode==='full'&&!packed&&fits(rule[operation])){
            const name=(gas===Infinity?'full':gas)+'.'+operation
            const estimate=rule[operation],baseline=estimate.timing?.[choice.keep?0:1]
            if(baseline&&(watch.count[name]=(watch.count[name]??0)+1)%8===1){
              sample={name,estimate,baseline}
            }
          }
          const bytes=choice.keep?choice.requested:4
          const replaced=bytes!==cells.size
          if(replaced){
            const previous=cells
            cells=device.createBuffer({size:bytes,usage:storage})
            previous.destroy()
            budget.rebind()
            group=bind()
          }
          stats.shadowMerit={...choice,forecast:lastBenefit,factor,learned:factor!==1,bytes:bytes===4?0:bytes,
            allocated:replaced?bytes:0,action:choice.keep?(replaced||flush?'build':'retain'):evaluating?'recompute':'release'}
          stats.observationCapacity=bytes+baseBytes+stats.integralBytes
          stats.observationClearBytes=0
          if(delta.redraw||readback){
            const encoder=device.createCommandEncoder()
            if(delta.redraw){
              if(flush){
                if(bytes>4)encoder.clearBuffer(cells)
                const clearBytes=baseBytes+(work<0?integralBytes:0)
                encoder.clearBuffer(responses,0,clearBytes)
                stats.observationClearBytes=(bytes>4?bytes:0)+clearBytes
              }else if(replaced&&bytes>4){
                encoder.clearBuffer(cells)
                stats.observationClearBytes=bytes
              }else for(const i of pending){
                if(i*4096>=bytes||bytes===4)continue
                encoder.clearBuffer(cells,i*4096,4096)
                stats.observationClearBytes+=4096
              }
              pending.clear()
              budget.encode(encoder,frame,depth,buffer,gas,still,stats,probe,format,responses,{
                clock:clockWrites(),light:[{binding:3,resource:{buffer:evidence}},{binding:4,resource:{buffer:cells}}],
                material:[{binding:1,resource:grainView},{binding:2,resource:rockView}]})
              if(grants!==budget.buffer()){grants=budget.buffer();group=bind()}
              function render(target,index){
                const load=partial?'load':'clear'
                const pass=encoder.beginRenderPass({...budget.timestamps(index),...(gas===Infinity?clockWrites():{}),
                  colorAttachments:[{view:target.createView(),clearValue:clear,loadOp:load,storeOp:'store'}],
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
              }
              if(fused&&gas!==Infinity)budget.resolveSurface(encoder,colour)
              else render(colour,2)
              budget.finish(encoder,render)
              if(clock&&(gas===Infinity||!still)){
                encoder.resolveQuerySet(clock.query,0,2,clock.resolve,0)
                encoder.copyBufferToBuffer(clock.resolve,0,clock.read,0,16)
              }
              if(probe){
                stats.drawCalls+=Number(n>0)
                stats.geometryPasses+=Number(n>0)
              }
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
        if(delta.redraw&&gas!==Infinity){
          const {report,timing}=await budget.read(gas)
          stats.merit=report
          await budget.retain(stats)
          if(timing){
            if(diagnostic)stats.probe=timing
            else calibration=timing
          }
        }
        stats.pool=budget.poolStats()
        if(automatic)stats.control={timed,probe,calibration,policy:gas===Infinity?'bypass':'resident'}
        if(adaptive)stats.control={policy:gas===Infinity?'bypass':'misses',adaptive:true,timed:false}
        if(!adaptive||cold)previousMerit=undefined
        if(adaptive&&stats.merit)previousMerit={...stats.merit,camera:packet.cameras[0].worldFraming}
        else if(previousMerit&&change.reason==='camera')previousMerit={camera:previousMerit.camera}
        previousWork=work
        prior=frame
        applied=generation
        if(watch)stats.shadowWatch={samples:watch.samples,drift:[...watch.drift]}
        if(sample&&stats.submissions===1&&monitor===watch&&!globalThis.document?.hidden)try{
          watch.pending=true
          sample.done=device.queue.onSubmittedWorkDone().then(
            ()=>globalThis.document?.hidden?null:clockMs()-start,()=>null)
        }catch{watch.pending=false}
        if(sample?.done)sample.done.then(ms=>{
          watch.pending=false
          if(closed||watch!==monitor||epoch!==generation||!Number.isFinite(ms)||ms<=0)return
          const {name,estimate,baseline}=sample
          if(Date.now()>=estimate.expires)return
          watch.samples++
          if(watch.observe(name,baseline,ms)){
            estimate.factor=1
            watch.drift.push(name)
            watch.flag?.(name,estimate.at)
          }
        }).catch(()=>{watch.pending=false})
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
        budget.clean(true)
        prior=undefined
        for(const t of textures)t.bytes=null
        colour?.destroy();depth?.destroy();buffer?.destroy()
        indexBuffer?.destroy()
        indexCapacity=0
        selection=indexBuffer=colour=depth=buffer=undefined
        throw e
      }finally{copy?.destroy()}
    }
    async function draw(frame,readback=false,{gas=Infinity,probe=false,cacheAware=true,fused=true,sparse=true,packResolve=true,adaptiveStorage=true,pooling=true,residency=true,idleBudget=idleLimit,unified=true}={}){
      checkIdleBudget(idleBudget)
      if(probe&&materials.work?.reuse)throw Error('Paired probe would share surface cache')
      if(probe&&(!timed||gas==='auto'||gas==='adaptive'||gas===Infinity))throw Error('Probe requires timestamps and a numeric budget')
      if(gas!=='auto'&&gas!=='adaptive')checkGas(gas)
      if(closed)throw Error('Renderer closed')
      const start=monitor&&!monitor.pending&&!queued&&!globalThis.document?.hidden?clockMs():undefined
      validateFrame(frame)
      const saved={...snapshot(frame),version:frame.version},generation=epoch
      queued++
      const job=tail.then(()=>execute(start,saved,readback,generation,gas,probe,cacheAware,fused,sparse,packResolve,adaptiveStorage,pooling,residency,idleBudget,unified))
      tail=job.then(()=>{queued--},()=>{queued--})
      return job
    }
    const info=adapter.info??{}
    const adapterInfo={vendor:info.vendor,architecture:info.architecture,device:info.device,
      description:info.description,isFallbackAdapter:info.isFallbackAdapter??adapter.isFallbackAdapter}
    function setShadowProfile(next,flag){
      if(!next){monitor=undefined;profile=undefined;return true}
      if(closed||measureShadow||!next.adapter||!next.rules||adapterInfo.isFallbackAdapter!==false||
        (next.persistent&&next.timestampQueries!==timed)||
        !Object.values(next.rules).every(r=>[r?.build?.factor,r?.retain?.factor].every(
          n=>Number.isFinite(n)&&n>=0&&n<=2))||
        ['vendor','architecture','device','description','isFallbackAdapter'].some(k=>next.adapter[k]!==adapterInfo[k]))return false
      profile=structuredClone(next)
      monitor=profile.persistent?{observe:shadowDrift(),count:{},samples:0,drift:[],flag}:undefined
      return true
    }
    return {draw,close,invalidate,shadowTime,setShadowProfile,trimPool:budget.trimPool,timed,adapterInfo,async drain(){
      await device.queue.onSubmittedWorkDone()
      if(closed)throw Error('Device lost during measurement')
    }}
  }catch(e){close();throw e}
}

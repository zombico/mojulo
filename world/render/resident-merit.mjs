// GPU ownership. Four uniform words, 4096 face charts, one state word per
// physical patch. State 0..31 is wait time, 32 is a paid patch.
const start=4+4096*4,limit=4194304
export function layoutFor(faces){
  let total=0
  const rows=faces.map(f=>{
    const [a,b,,d]=f.corners
    const span=p=>Math.max(1,Math.ceil(8*Math.hypot(...p.map((x,i)=>x-a[i]))))
    const width=f.surface?span(b):0,height=f.surface?span(d):0
    const row={base:total,width,height,key:JSON.stringify([f.address,f.surface,f.group,f.corners])}
    total+=width*height
    return row
  })
  if(!Number.isSafeInteger(total)||total>limit)throw Error('Use CPU for oversized merit field')
  return {rows,total}
}

export const admission=`
@group(0) @binding(6) var<storage,read> grants: array<u32>;
fn patchID(face: u32, uv: vec2f) -> u32 {
  let i=4u+4u*face;
  let dims=vec2u(grants[i+1u],grants[i+2u]);
  let xy=min(vec2u(max(uv,vec2f(0.0))*8.0),dims-vec2u(1u));
  return grants[i]+xy.x+xy.y*dims.x;
}
// Read the identical chart address used by localIntegral. Never infer a hit
// from last frame's patch grant. A single patch can contain both cases.
fn known(uv: vec2f, stone: bool) -> bool {
  if(grants[0]!=2u){return false;}
  let g=vec2u(min(fract(uv*0.5),vec2f(0.99999994))*512.0);
  let key=1310720u+select(262144u,0u,stone)+g.x+512u*g.y;
  return atomicLoad(&responses[key])!=0u;
}
fn admitted(uv: vec2f, face: u32, stone: bool) -> bool {
  if (grants[0]==0u) { return true; }
  return grants[16388u+patchID(face,uv)]==32u || known(uv,stone);
}
// Write identity and peak priority through the normal depth test. The
// nearest untextured blocker writes zero, hiding demand behind it.
fn requestID(input: Varying) -> u32 {
  let fade=1.0-85.0/(input.pos.w*lens.eye.w);
  if (input.tint.w<0.5 || fade<=0.0) { return 0u; }
  if(known(input.uv,input.tint.w<1.5)){return 0xff000000u;}
  let xy=input.pos.xy*2.0/vec2f(f32(grants[2]),f32(grants[3]))-vec2f(1.0);
  let gaze=max(0.0,1.0-dot(xy,xy));
  let score=u32(8.0*gaze+4.0*fade)+grants[7u+input.face*4u];
  return (patchID(input.face,input.uv)+1u) | (score<<24u);
}
@fragment fn demand(input: Varying) -> @location(0) u32 {
  return requestID(input);
}
// One depth test selects both the local shading inputs and the demand ID.
// Preserve UV and reciprocal depth bits. Lighting uses byte-derived colours.
struct Visible {
  @location(0) id: u32,
  @location(1) surface: vec4u,
}
@fragment fn captureSurface(input: Varying) -> Visible {
  var lit=input.tint.rgb;
  if(input.tint.w>=0.5){lit=lighting(input.face,input.uv,lit);}
  let rgba=pack4x8unorm(vec4f(lit,0.0)) | (u32(input.tint.w)<<24u);
  return Visible(requestID(input),vec4u(bitcast<vec2u>(input.uv),bitcast<u32>(input.pos.w),rgba));
}
`

// Work buffer starts with four totals, then 32 histogram and 32 tie counters.
// Live IDs, coverage counts and peak scores follow in separate columns.
function gatherShader(reader){
  return `
@group(0) @binding(0) var<storage,read_write> state: array<u32>;
@group(0) @binding(1) var<storage,read_write> jobs: array<atomic<u32>>;
@group(0) @binding(2) var ids: texture_2d<u32>;
${reader}
fn observe(value: u32, n: u32) {
  if (value==0u) { return; }
  if(state[0]==2u){
    let end=arrayLength(&jobs);
    if(value==0xff000000u){atomicAdd(&jobs[end-2u],n);return;}
    atomicAdd(&jobs[end-1u],n);
  }
  let id=(value & 0xffffffu)-1u;
  let cap=(arrayLength(&jobs)-68u)/3u;
  if (atomicAdd(&jobs[68u+cap+id],n)==0u) {
    let j=atomicAdd(&jobs[0],1u);
    atomicStore(&jobs[68u+j],id);
  }
  atomicMax(&jobs[68u+2u*cap+id],value>>24u);
}
@compute @workgroup_size(8,8) fn gather(@builtin(global_invocation_id) p: vec3u){
  let size=vec2u(state[2],state[3]);
  let x=p.x*8u;
  if (x>=size.x || p.y>=size.y) { return; }
  var last=0u;
  var n=0u;
  for(var k=0u;k<8u && x+k<size.x;k++){
    let v=readID(vec2i(vec2u(x+k,p.y)));
    if(v!=last){observe(last,n);last=v;n=0u;}
    n++;
  }
  observe(last,n);
}
fn priority(id: u32,cap: u32) -> u32 {
  let coverage=atomicLoad(&jobs[68u+cap+id]);
  let peak=atomicLoad(&jobs[68u+2u*cap+id]);
  return min(31u,peak+min(6u,firstLeadingBit(coverage)*2u/3u)+state[16388u+id]);
}
@compute @workgroup_size(64) fn histogram(@builtin(global_invocation_id) p: vec3u){
  let cap=(arrayLength(&jobs)-68u)/3u;
  for(var i=p.x;i<atomicLoad(&jobs[0]);i+=8192u){
    let id=atomicLoad(&jobs[68u+i]);
    if(state[0]==2u && state[16388u+id]==32u){state[16388u+id]=0u;}
    if(state[16388u+id]==32u){atomicAdd(&jobs[2],1u);}
    else{atomicAdd(&jobs[4u+priority(id,cap)],1u);}
  }
}
@compute @workgroup_size(64) fn allocate(@builtin(global_invocation_id) p: vec3u){
  let cap=(arrayLength(&jobs)-68u)/3u;
  for(var i=p.x;i<atomicLoad(&jobs[0]);i+=8192u){
    let id=atomicLoad(&jobs[68u+i]);
    if(state[16388u+id]==32u){continue;}
    let score=priority(id,cap);
    var rank=atomicAdd(&jobs[36u+score],1u);
    for(var b=score+1u;b<32u;b++){rank+=atomicLoad(&jobs[4u+b]);}
    if(rank<state[1]){
      state[16388u+id]=32u;
      atomicAdd(&jobs[1],1u);
    }else{
      state[16388u+id]=min(31u,state[16388u+id]+1u);
      atomicAdd(&jobs[3],atomicLoad(&jobs[68u+cap+id]));
    }
  }
}
`
}

export const compute=gatherShader('fn readID(pixel: vec2i) -> u32 {return textureLoad(ids,pixel,0).r;}')
const revisitCompute=gatherShader(`
@group(0) @binding(3) var surfaces: texture_2d<u32>;
@group(0) @binding(4) var<storage,read> retained: array<u32>;
fn readID(pixel: vec2i) -> u32 {
  let id=textureLoad(ids,pixel,0).r;
  if(id==0u || id==0xff000000u){return id;}
  let raw=textureLoad(surfaces,pixel,0);
  let uv=bitcast<vec2f>(raw.xy);
  let g=vec2u(min(fract(uv*0.5),vec2f(0.99999994))*512.0);
  let key=1310720u+select(262144u,0u,(raw.w>>24u)==1u)+g.x+512u*g.y;
  return select(id,0xff000000u,retained[key]!=0u);
}
`)

// Store a pixel index, demand word and four exact payload words. The
// aggregate grant readback gives the destination size without a pixel read.
const compactShader=`
@group(0) @binding(0) var<storage,read> grants: array<u32>;
@group(0) @binding(1) var<storage,read_write> dest: array<atomic<u32>>;
@group(0) @binding(2) var ids: texture_2d<u32>;
@group(0) @binding(3) var payload: texture_2d<u32>;
@group(0) @binding(4) var<storage,read> src: array<u32>;
fn waiting(id:u32)->bool {
  if(id==0u || id==0xff000000u){return false;}
  return grants[16388u+(id&0xffffffu)-1u]!=32u;
}
fn savePixel(k:u32,id:u32,raw:vec4u){
  let j=1u+6u*atomicAdd(&dest[0],1u);
  atomicStore(&dest[j],k);
  atomicStore(&dest[j+1u],id);
  for(var c=0u;c<4u;c++){atomicStore(&dest[j+2u+c],raw[c]);}
}
@compute @workgroup_size(128) fn collect(@builtin(global_invocation_id) p:vec3u){
  for(var k=p.x;k<grants[2]*grants[3];k+=16384u){
    let xy=vec2i(vec2u(k%grants[2],k/grants[2]));
    let id=textureLoad(ids,xy,0).r;
    if(waiting(id)){savePixel(k,id,textureLoad(payload,xy,0));}
  }
}
@compute @workgroup_size(128) fn compact(@builtin(global_invocation_id) p:vec3u){
  for(var i=p.x;i<src[0];i+=16384u){
    let j=1u+6u*i;
    let id=src[j+1u];
    if(waiting(id)){savePixel(src[j],id,vec4u(src[j+2u],src[j+3u],src[j+4u],src[j+5u]));}
  }
}
`

// One thread per remaining record, including hits produced by a different
// patch since the last grant. A freed record is shaded once, then dropped.
const sparseCompute=gatherShader(`
@group(0) @binding(3) var<storage,read_write> pending: array<u32>;
@group(0) @binding(4) var<storage,read> retained: array<u32>;
fn readID(pixel:vec2i)->u32{return 0u;}
@compute @workgroup_size(128) fn gatherPending(@builtin(global_invocation_id) p:vec3u){
  for(var i=p.x;i<pending[0];i+=16384u){
    let j=1u+6u*i;
    let uv=bitcast<vec2f>(vec2u(pending[j+2u],pending[j+3u]));
    let g=vec2u(min(fract(uv*0.5),vec2f(0.99999994))*512.0);
    let key=1310720u+select(262144u,0u,(pending[j+5u]>>24u)==1u)+g.x+512u*g.y;
    if(retained[key]!=0u){pending[j+1u]=0xff000000u;}
    observe(pending[j+1u],1u);
  }
}
`)


// The control is one matched full-quality draw. Include visibility and
// ranking in the trial and require headroom. No recursive monitoring.
export function assess(times){
  const [a,b,c,d,e,f]=Array.from(times,Number)
  const decision=c-a,render=d-c,full=f-e,saved=full-render
  const keep=[a,b,c,d,e,f].every(Number.isFinite)&&a<b&&b<c&&c<d&&d<=e&&e<f&&
    decision+render<full*.8
  return {decision,render,full,saved,keep}
}

// Reuse the identity attachment and the compact visible list while still.
// Only aggregate counts cross back to the host. No CPU projection or pixel mask.
// Learn only from validated first resolves. Refining a still image must
// not teach the next moving frame that an empty work list is typical.
export function reservationPolicy(){
  let prior
  function reset(){prior=undefined}
  function predict(area,limit,camera,gas){
    const cap=Math.min(Math.floor(area/3),Math.max(0,Math.floor((limit-4)/24)))
    const full=reason=>({slots:cap,cap,reason})
    if(!prior||prior.area!==area)return full('cold')
    if(prior.overflow)return full('overflow recovery')
    const delta=(a,b)=>a.map((x,i)=>x-b[i])
    const last=prior.camera
    const travel=Math.hypot(...delta(camera.cameraPosition,last.cameraPosition))
    const a=delta(camera.lookAt,camera.cameraPosition),b=delta(last.lookAt,last.cameraPosition)
    const cosine=a.reduce((sum,x,i)=>sum+x*b[i],0)/(Math.hypot(...a)*Math.hypot(...b))
    const angle=Math.acos(Math.max(-1,Math.min(1,cosine)))
    const motion=travel/2+angle*360/(Math.PI*camera.horizontalFov)
    if(!Number.isFinite(motion)||motion>=1||camera.horizontalFov!==last.horizontalFov)
      return full('camera cut')
    // Carry the moving average, leave room for change, and increase cover
    // when the new cap cannot buy as many patches as we actually purchased.
    const pressure=prior.spent?Math.max(0,1-gas/prior.spent):0
    const estimate=Math.max(prior.count,prior.mean)*1.125+cap*(.4*motion+pressure)
    const slots=Math.min(cap,Math.max(1024,Math.ceil(estimate/1024)*1024))
    return {slots,cap,reason:'history',motion,pressure,previous:prior.count}
  }
  function observe(area,camera,spent,count,slots){
    const mean=prior?.area===area ? .75*count+.25*prior.mean : count
    prior={area,camera:structuredClone(camera),spent,count,mean,overflow:count>slots}
  }
  return {reset,predict,observe}
}

// Draws are serialized on one WebGPU queue. Only released resources are
// candidates. Render attachments are cleared on capture and every list
// append starts with a cleared counter. No CPU fence or pixel copy is needed.
export const idleLimit=32*1024*1024
export function checkIdleBudget(bytes){
  if(!Number.isSafeInteger(bytes)||bytes<0||bytes>idleLimit)throw Error('Invalid idle GPU budget')
}

export function demandPool(device){
  const live=new Map(),idle=new Map()
  let ceiling=idleLimit,adaptive=true
  const history=[]
  // Value compatible requests, even if a previous eviction forced a miss.
  // The creation premium is a heuristic in bytes, not measured latency.
  function value(item){
    let weight=0
    for(const request of history){
      if(request.kind!==item.kind||request.bytes>item.bytes||item.bytes>2*request.bytes)continue
      weight+=(request.bytes+262144)*Math.pow(.7,frame-request.frame)
    }
    return weight
  }
  function evict(object,reason){
    const item=live.get(object)
    log.evictions.push({kind:item.kind,bytes:item.bytes,reason})
    drop(object)
  }
  // Compare predicted avoided work with the value displaced from the same
  // byte budget. Include the option of retaining no idle resources.
  function opportunity(limit){
    const items=Array.from(idle.values(),object=>live.get(object))
    // Count the last compatible texture request even after eviction.
    // Otherwise the first cache choice can permanently hide its own cost.
    // Lists are only candidates when idle, never while holding live work.
    for(let i=history.length-1;i>=0&&items.length<3;i--){
      const r=history[i]
      if(frame-r.frame>2||r.kind==='list'||items.some(t=>t.kind===r.kind))continue
      items.push(r)
    }
    let best=0
    for(let mask=1;mask<2**items.length;mask++){
      let bytes=0,score=0
      for(let i=0;i<items.length;i++)if(mask&(1<<i)){
        bytes+=items[i].bytes
        score+=value(items[i])
      }
      if(bytes<=limit)best=Math.max(best,score)
    }
    return best
  }
  function decide(bytes,benefit,price,limit){
    const displaced=bytes<=limit?opportunity(limit)-opportunity(limit-bytes):0
    const keep=bytes>0&&bytes<=limit&&benefit>price+displaced
    if(keep){
      ceiling=Math.min(ceiling,limit-bytes)
      log.ceiling=ceiling
      balance()
    }
    return {keep,benefit,price,displaced,limit,requested:bytes}
  }
  function balance(){
    if(free<=ceiling)return
    if(!adaptive){
      while(free>ceiling)evict(idle.values().next().value,'fifo')
      return
    }
    // One list and two matching attachments in normal use. Select the
    // subset with greatest expected replacement cost within the idle cap.
    const candidates=Array.from(idle.values(),object=>{
      const item=live.get(object)
      return {object,bytes:item.bytes,score:value(item)}
    })
    let best=0,score=-1
    for(let mask=0;mask<2**candidates.length;mask++){
      let cost=0,gain=0
      for(let i=0;i<candidates.length;i++)if(mask&(1<<i)){
        cost+=candidates[i].bytes
        gain+=candidates[i].score
      }
      if(cost<=ceiling&&gain>score){best=mask;score=gain}
    }
    candidates.forEach(({object},i)=>{if(!(best&(1<<i)))evict(object,'merit')})
  }
  let enabled=false,total=0,free=0,frame=0,log={}
  function drop(object){
    const item=live.get(object)
    if(!item)return
    if(idle.get(item.kind)===object){idle.delete(item.kind);free-=item.bytes}
    live.delete(object)
    object.destroy()
    total-=item.bytes
    log.destroyed++
  }
  function clear(){history.length=0;for(const object of live.keys())drop(object)}
  function trim(){
    const released=free
    for(const object of idle.values())drop(object)
    return released
  }
  function begin(use,policy=true,budget=idleLimit){
    checkIdleBudget(budget)
    enabled=use
    adaptive=policy
    ceiling=use?budget:0
    frame++
    log={enabled,adaptive,ceiling,evictions:[],created:0,reused:0,destroyed:0,allocatedBytes:0,peakBytes:total}
    while(history.length&&frame-history[0].frame>=6)history.shift()
    if(!use||!adaptive)history.length=0
    for(const object of idle.values()){
      const item=live.get(object)
      const age=frame-item.released
      // Unproven resources have one chance to earn a longer stay.
      const lifetime=adaptive&&value(item)<item.bytes+262144?1:2
      if(!use||age>lifetime)evict(object,use?'expired':'disabled')
    }
    balance()
  }
  function take(kind,bytes,make){
    if(enabled&&adaptive){
      if(history.length===18)history.shift()
      history.push({kind,bytes,frame})
    }
    const cached=idle.get(kind)
    if(cached){
      const item=live.get(cached)
      if(item.bytes>=bytes&&item.bytes<=2*bytes){
        idle.delete(kind)
        free-=item.bytes
        item.bound=bytes
        log.reused++
        return cached
      }
      drop(cached)
    }
    const object=make()
    live.set(object,{kind,bytes,bound:bytes})
    total+=bytes
    log.created++
    log.allocatedBytes+=bytes
    log.peakBytes=Math.max(log.peakBytes,total)
    return object
  }
  function release(object,nextBytes){
    if(!object)return
    const item=live.get(object)
    if(!item)return
    if(!enabled)return drop(object)
    if(item.bytes>ceiling)return evict(object,'oversize')
    if(adaptive&&nextBytes&&(item.bytes<nextBytes||item.bytes>2*nextBytes))
      return evict(object,'incompatible')
    drop(idle.get(item.kind))
    // Keep the decision bounded even if a caller supplies multiple extents.
    if(idle.size>=3)evict(idle.values().next().value,'extent')
    item.released=frame
    free+=item.bytes
    idle.set(item.kind,object)
    balance()
  }
  function texture(format,width,height){
    const bytes=width*height*(format==='r32uint'?4:16)
    return take(format+'/'+width+'/'+height,bytes,()=>device.createTexture({
      size:[width,height],format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}))
  }
  function buffer(size){
    return take('list',size,()=>device.createBuffer({size,
      usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}))
  }
  // Bind the logical range so arrayLength cannot consume spare capacity.
  const size=object=>live.get(object)?.bound
  const stats=()=>({...log,idleBytes:free,liveBytes:total-free,totalBytes:total,
    residents:Array.from(idle.keys())})
  return {begin,clear,trim,drop,release,texture,buffer,size,stats,decide}
}

export function residentMerit(device,module,geometry,uniform){
  const usage=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST
  const storage=size=>device.createBuffer({size,usage})
  let state=storage(16),jobs,ids,layout,programs,groups,capacity=0
  const pool=demandPool(device)
  const reservations=reservationPolicy()
  let adaptiveStorage=false,view
  let pack=false,staging,packedCount
  let sparse=false,records,fused=false,payload,aware=false,source,lastMeta,report,active=false,query,resolve,control,download
  const group=(pipeline,entries)=>device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries})
  const resource=(binding,buffer)=>({binding,resource:{buffer,size:pool.size(buffer)}})
  function prepare(format){
    if(programs)return
    const code=device.createShaderModule({code:compute})
    const make=entryPoint=>device.createComputePipeline({layout:'auto',compute:{module:code,entryPoint}})
    const visibility=device.createRenderPipeline({...geometry,
      fragment:{module,entryPoint:'demand',targets:[{format:'r32uint'}]}})
    programs={visibility,gather:make('gather'),histogram:make('histogram'),allocate:make('allocate')}
    // The second gather variant rechecks shared cache addresses without
    // re-running vertex processing or rasterization while Iva stands still.
    const revisit=device.createShaderModule({code:revisitCompute})
    programs.revisit=device.createComputePipeline({layout:'auto',compute:{module:revisit,entryPoint:'gather'}})
    programs.capture=device.createRenderPipeline({...geometry,fragment:{module,entryPoint:'captureSurface',
      targets:[{format:'r32uint'},{format:'rgba32uint'}]}})
    programs.resolve=device.createRenderPipeline({layout:'auto',vertex:{module,entryPoint:'resolveVertex'},
      fragment:{module,entryPoint:'resolveSurface',targets:[{format}]}})
    programs.packed=device.createRenderPipeline({layout:'auto',vertex:{module,entryPoint:'resolveVertex'},
      fragment:{module,entryPoint:'resolvePacked',targets:[{format}]}})
    const packing=device.createShaderModule({code:compactShader})
    for(const entryPoint of ['collect','compact'])
      programs[entryPoint]=device.createComputePipeline({layout:'auto',compute:{module:packing,entryPoint}})
    programs.remaining=device.createComputePipeline({layout:'auto',
      compute:{module:device.createShaderModule({code:sparseCompute}),entryPoint:'gatherPending'}})
    programs.points=device.createRenderPipeline({layout:'auto',vertex:{module,entryPoint:'pendingVertex'},
      fragment:{module,entryPoint:'pendingFragment',targets:[{format}]},primitive:{topology:'point-list'}})
    download=device.createBuffer({size:64,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  }
  function plan(change,gas,width,height,reset,useCache=false,inline=true,compact=true,packResolve=true,autoStorage=true,pooling=true,residency=true,idleBudget=idleLimit){
    pool.begin(pooling,residency,idleBudget)
    if(reset||change.reason==='resize'){
      pool.clear()
      records=staging=ids=payload=groups=undefined
    }
    const enabled=gas!==Infinity
    const useList=inline&&compact&&enabled
    const nextPack=useList&&packResolve
    const storageChange=adaptiveStorage!==autoStorage
    if(reset||storageChange||change.reason==='resize'||!inline||!compact)reservations.reset()
    adaptiveStorage=autoStorage
    const transition=(storageChange&&nextPack)||pack!==nextPack||enabled!==active||aware!==useCache||fused!==inline||sparse!==useList
    pack=nextPack
    sparse=useList
    fused=inline
    aware=useCache
    if(reset||transition)report=layout=undefined
    active=enabled
    const still=change.reason==='unchanged'&&!!report
    const skip=still&&(!report.deferred||!gas)
    if(!enabled&&!transition)return {delta:change}
    if(skip)return {delta:change,merit:{...report,spent:0,gas,remaining:gas,retained:report.retained+report.spent,
      ...(aware&&!report.deferred?{hitSamples:report.hitSamples+report.missSamples,missSamples:0}:{})}}
    const reason=transition&&!reset?'quality':still?'refine':change.reason
    return {delta:{...change,reason,box:undefined,redraw:width*height,reuse:0},still}
  }
  function encode(encoder,frame,depth,vertices,gas,still,stats,probe,format,responses,bindings){
    const {faces,viewBox:{width,height}}=frame.packet
    if(pack&&!still){
      const limit=Math.min(device.limits?.maxStorageBufferBindingSize??134217728,
        device.limits?.maxBufferSize??268435456)
      view=frame.packet.cameras[0].worldFraming
      const cap=Math.min(Math.floor(width*height/3),Math.floor((limit-4)/24))
      stats.reservation=adaptiveStorage?reservations.predict(width*height,limit,view,gas):
        {slots:cap,cap,reason:'fixed'}
    }
    if(!still&&records){
      pool.release(records,stats.reservation?4+24*stats.reservation.slots:undefined)
      records=groups=undefined
    }
    if(!active&&ids)releaseTargets()
    stats.pendingBytes=pendingBytes()
    if(source!==responses){groups=undefined;source=responses}
    // Rebuild the miss list after each grant. Other faces may now share it.
    if(aware&&!fused)still=false
    const revisit=aware&&still
    if(!active){
      encoder.clearBuffer(state,0,4)
      return
    }
    prepare(format)
    const next=still?layout:layoutFor(faces)
    if(!jobs||next.total>capacity){
      state.destroy();jobs?.destroy()
      capacity=Math.max(1,next.total)
      state=storage((start+capacity)*4)
      jobs=device.createBuffer({size:(70+capacity*3)*4,usage:usage|GPUBufferUsage.COPY_SRC})
      layout=groups=undefined
    }
    if(!records&&(!ids||ids.width!==width||ids.height!==height)){
      releaseTargets()
      ids=pool.texture('r32uint',width,height)
      groups=undefined
    }
    if(fused&&!payload&&!records){
      payload=pool.texture('rgba32uint',width,height)
      groups=undefined
    }
    if(stats.reservation){
      const {slots}=stats.reservation
      if(slots>0){
        staging=pool.buffer(4+24*slots)
        encoder.clearBuffer(staging,0,4)
        groups=undefined
      }
    }
    if(!groups){
      const common=[resource(0,state),resource(1,jobs)]
      groups={histogram:group(programs.histogram,common),allocate:group(programs.allocate,common)}
      if(records){
        groups.remaining=group(programs.remaining,[...common,resource(3,records),resource(4,responses)])
        groups.points=group(programs.points,[resource(0,uniform),...bindings.material,resource(5,responses),
          resource(6,state),resource(9,records)])
      }else{
        groups.visibility=group(programs.visibility,[resource(0,uniform),resource(5,responses),resource(6,state)])
        groups.gather=group(programs.gather,[...common,{binding:2,resource:ids.createView()}])
      }
      if(payload){
        const target=payload.createView()
        groups.capture=group(programs.capture,[resource(0,uniform),...bindings.light,resource(5,responses),resource(6,state)])
        groups.resolve=group(programs.resolve,[resource(0,uniform),...bindings.material,
          resource(5,responses),resource(6,state),{binding:7,resource:ids.createView()},{binding:8,resource:target}])
        if(staging)groups.packed=group(programs.packed,[resource(0,uniform),...bindings.material,
          resource(5,responses),resource(6,state),{binding:7,resource:ids.createView()},
          {binding:8,resource:target},resource(10,staging)])
        groups.revisit=group(programs.revisit,[...common,{binding:2,resource:ids.createView()},
          {binding:3,resource:target},resource(4,responses)])
      }
    }
    if(!layout)encoder.clearBuffer(state,start*4)
    const moved=new Set(stats.parts.filter(p=>p.reasons.includes('pose')).map(p=>p.part))
    const sameChart=layout&&layout.rows.length===next.rows.length&&
      next.rows.every((row,i)=>layout.rows[i].key===row.key)
    const update=!still&&(!sameChart||lastMeta||moved.size)
    const header=new Uint32Array(4+(update?4*faces.length:0))
    header.set([aware?2:1,Math.min(limit,gas),width,height])
    if(update){
      lastMeta=moved.size>0
      next.rows.forEach((row,i)=>{
        const old=layout?.rows[i]
        if(layout&&row.width&&(!old||old.base!==row.base||old.key!==row.key))
          encoder.clearBuffer(state,(start+row.base)*4,row.width*row.height*4)
        header.set([row.base,row.width,row.height,moved.has(faces[i].part)?6:0],4+4*i)
      })
    }
    layout=next
    device.queue.writeBuffer(state,0,header)
    stats.meritBytes=header.byteLength
    stats.meritReadBytes=probe?64:(aware?24:16)+(staging?4:0)
    stats.meritDispatches=still&&!revisit?2:3
    stats.visibilityFaces=still?0:faces.length
    stats.pendingBytes=stats.pendingPeakBytes=pendingBytes()
    stats.resolveVisits=records?report.deferredSamples:width*height
    stats.meritCapacity=state.size+jobs.size+(ids?width*height*4:0)+stats.pendingBytes
    stats.prepasses=Number(!fused&&!still)
    stats.geometryPasses=Number(!still)+Number(!fused)
    if(fused){
      stats.submitted=stats.visibilityFaces
      stats.skipped=faces.length-stats.submitted
      stats.sceneTriangles=stats.submitted*2
      stats.drawCalls=1
      stats.resolveTriangles=records?0:1
    }
    if(probe){
      query=device.createQuerySet({type:'timestamp',count:6})
      resolve=device.createBuffer({size:48,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC})
      control=device.createTexture({size:[width,height],format,usage:GPUTextureUsage.RENDER_ATTACHMENT})
    }
    if(revisit)encoder.clearBuffer(jobs)
    else if(still)encoder.clearBuffer(jobs,4,67*4)
    else{
      const colorAttachments=[{view:ids.createView(),clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}]
      if(fused){
        const sky=[1,3,5].reduce((n,j,i)=>n+(parseInt(frame.packet.bg.slice(j,j+2),16)<<(8*i)),0)
        colorAttachments.push({view:payload.createView(),clearValue:[0,0,0,sky],loadOp:'clear',storeOp:'store'})
      }
      const pass=encoder.beginRenderPass({...timestamps(0),...bindings.clock,colorAttachments,
        depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}})
      pass.setPipeline(fused?programs.capture:programs.visibility)
      pass.setBindGroup(0,fused?groups.capture:groups.visibility)
      pass.setVertexBuffer(0,vertices)
      if(faces.length)pass.draw(faces.length*6)
      pass.end()
      encoder.clearBuffer(jobs)
      stats.drawCalls+=Number(faces.length>0)
    }
    const pass=encoder.beginComputePass()
    function dispatch(key,x,y=1){
      pass.setPipeline(programs[key])
      pass.setBindGroup(0,groups[key])
      pass.dispatchWorkgroups(x,y)
    }
    if(revisit&&records)dispatch('remaining',128)
    else if(revisit)dispatch('revisit',Math.ceil(width/64),Math.ceil(height/8))
    else if(!still)dispatch('gather',Math.ceil(width/64),Math.ceil(height/8))
    dispatch('histogram',128)
    dispatch('allocate',128)
    pass.end()
  }
  function resolveSurface(encoder,target){
    const pass=encoder.beginRenderPass({...timestamps(2),colorAttachments:[
      {view:target.createView(),loadOp:records?'load':'clear',storeOp:'store'}]})
    pass.setPipeline(records?programs.points:staging?programs.packed:programs.resolve)
    pass.setBindGroup(0,records?groups.points:staging?groups.packed:groups.resolve)
    pass.draw(records?report.deferredSamples:3)
    pass.end()
  }
  function timestamps(i){
    return query?{timestampWrites:{querySet:query,beginningOfPassWriteIndex:i,endOfPassWriteIndex:i+1}}:{}
  }
  function finish(encoder,draw){
    if(!active)return
    if(query){
      encoder.clearBuffer(state,0,4)
      draw(control,4)
      encoder.resolveQuerySet(query,0,6,resolve,0)
      encoder.copyBufferToBuffer(resolve,0,download,16,48)
    }
    if(staging)encoder.copyBufferToBuffer(staging,0,download,24,4)
    encoder.copyBufferToBuffer(jobs,0,download,0,16)
    if(aware)encoder.copyBufferToBuffer(jobs,jobs.size-8,download,16,8)
  }
  function clean(abort=false){
    if(abort)reservations.reset()
    if(abort){
      pool.clear()
      staging=records=ids=payload=groups=undefined
    }
    query?.destroy();resolve?.destroy();control?.destroy()
    query=resolve=control=undefined
  }
  async function read(gas){
    await download.mapAsync(GPUMapMode.READ)
    try{
      const data=download.getMappedRange()
      if(staging)packedCount=new Uint32Array(data,24,1)[0]
      const previous=report
      const [total,spent,retained,deferredSamples]=new Uint32Array(data,0,4)
      const deferred=total-spent-retained
      if(deferred<0||spent!==Math.min(gas,total-retained))throw Error('Invalid GPU merit totals')
      report={gas,spent,retained,deferred,deferredSamples,remaining:gas-spent,awards:[],resident:true}
      if(aware){
        const [hitSamples,missSamples]=new Uint32Array(data,16,2)
        Object.assign(report,{cacheAware:true,missSamples,
          hitSamples:records?previous.hitSamples+previous.missSamples-missSamples:hitSamples})
      }
      return {report,timing:query?assess(new BigUint64Array(data,16,6)):undefined}
    }finally{download.unmap();clean()}
  }
  // The counter already read for the merit report determines exact capacity.
  // Queue ordering keeps the old resources alive through compaction.
  async function retain(stats){
    if(!sparse)return
    const count=report.deferredSamples
    const bytes=count?4+24*count:0
    const dense=payload?payload.width*payload.height*16:0
    const old=pool.size(records)??dense
    stats.pendingPeakBytes=old
    stats.pendingBytes=old
    if(!Number.isSafeInteger(count)||count<0||count>stats.resolveVisits)
      throw Error('Invalid outstanding pixel count')
    if(staging){
      const list=staging
      staging=groups=undefined
      stats.pendingPeakBytes=old+pool.size(list)
      stats.resolveCapacity=(pool.size(list)-4)/24
      if(packedCount!==count){
        pool.drop(list)
        throw Error('Resolve count disagrees with merit totals')
      }
      if(adaptiveStorage)reservations.observe(stats.resolveVisits,view,report.spent,count,stats.resolveCapacity)
      if(bytes>pool.size(list)){
        // Partial lists are never consumed. Revisit the complete attachments.
        pool.release(list)
        stats.collection='overflow'
        return
      }
      stats.collection='resolve'
      if(count)records=list
      else pool.release(list)
      releaseTargets()
      stats.pendingBytes=pendingBytes()
      stats.meritCapacity=state.size+jobs.size+stats.pendingBytes
      return
    }
    // A dense revisit may classify new shared hits while its ID texture
    // still contains the original misses. Never collect from those stale IDs.
    if(pack&&dense&&count){
      stats.collection='dense'
      return
    }
    if(bytes&&count===stats.resolveVisits&&records)return
    if(dense&&bytes>=dense)return // The index would cost more than the attachment.
    if(bytes>(device.limits?.maxStorageBufferBindingSize??134217728))return
    let next
    if(count){
      device.pushErrorScope('validation')
      let error
      try{
        next=pool.buffer(bytes)
        const encoder=device.createCommandEncoder()
        encoder.clearBuffer(next,0,4)
        const pass=encoder.beginComputePass()
        const kernel=records?programs.compact:programs.collect
        const inputs=records?[resource(4,records)]:[
          {binding:2,resource:ids.createView()},{binding:3,resource:payload.createView()}]
        pass.setPipeline(kernel)
        pass.setBindGroup(0,group(kernel,[resource(0,state),resource(1,next),...inputs]))
        pass.dispatchWorkgroups(128,1)
        pass.end()
        device.queue.submit([encoder.finish()])
        stats.submissions++
        stats.meritDispatches++
        stats.collection=records?'compact':'collect'
        stats.compactionVisits=stats.resolveVisits
        stats.pendingPeakBytes=old+bytes
      }finally{error=await device.popErrorScope()}
      if(error){pool.drop(next);throw Error(error.message)}
    }
    pool.release(records)
    records=next
    releaseTargets()
    stats.pendingBytes=bytes
    stats.meritCapacity=state.size+jobs.size+bytes
  }
  function releaseTargets(){
    pool.release(ids)
    pool.release(payload)
    ids=payload=groups=undefined
  }
  function pendingBytes(){
    return pool.size(records)??(payload?payload.width*payload.height*16:0)
  }

  return {decide:pool.decide,rebind:()=>{groups=undefined},poolStats:pool.stats,trimPool:pool.trim,plan,encode,resolveSurface,retain,pendingBytes,finish,timestamps,read,clean,buffer:()=>state}
}

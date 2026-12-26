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
@fragment fn demand(input: Varying) -> @location(0) u32 {
  let fade=1.0-85.0/(input.pos.w*lens.eye.w);
  if (input.tint.w<0.5 || fade<=0.0) { return 0u; }
  if(known(input.uv,input.tint.w<1.5)){return 0xff000000u;}
  let xy=input.pos.xy*2.0/vec2f(f32(grants[2]),f32(grants[3]))-vec2f(1.0);
  let gaze=max(0.0,1.0-dot(xy,xy));
  let score=u32(8.0*gaze+4.0*fade)+grants[7u+input.face*4u];
  return (patchID(input.face,input.uv)+1u) | (score<<24u);
}
`

// Work buffer starts with four totals, then 32 histogram and 32 tie counters.
// Live IDs, coverage counts and peak scores follow in separate columns.
export const compute=`
@group(0) @binding(0) var<storage,read_write> state: array<u32>;
@group(0) @binding(1) var<storage,read_write> jobs: array<atomic<u32>>;
@group(0) @binding(2) var ids: texture_2d<u32>;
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
    let v=textureLoad(ids,vec2i(vec2u(x+k,p.y)),0).r;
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
// Only four totals cross back to the host. No CPU projection or pixel mask.
export function residentMerit(device,module,geometry,uniform){
  const usage=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST
  const storage=size=>device.createBuffer({size,usage})
  let state=storage(16),jobs,ids,layout,programs,groups,capacity=0
  let aware=false,source,lastMeta,report,active=false,query,resolve,control,download
  const group=(pipeline,entries)=>device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries})
  const resource=(binding,buffer)=>({binding,resource:{buffer}})
  function prepare(){
    if(programs)return
    const code=device.createShaderModule({code:compute})
    const make=entryPoint=>device.createComputePipeline({layout:'auto',compute:{module:code,entryPoint}})
    const visibility=device.createRenderPipeline({...geometry,
      fragment:{module,entryPoint:'demand',targets:[{format:'r32uint'}]}})
    programs={visibility,gather:make('gather'),histogram:make('histogram'),allocate:make('allocate')}
    download=device.createBuffer({size:64,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  }
  function plan(change,gas,width,height,reset,useCache=false){
    const enabled=gas!==Infinity
    const transition=enabled!==active||aware!==useCache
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
  function encode(encoder,frame,depth,vertices,gas,still,stats,probe,format,responses){
    if(source!==responses){groups=undefined;source=responses}
    // Rebuild the miss list after each grant. Other faces may now share it.
    if(aware)still=false
    if(!active){
      encoder.clearBuffer(state,0,4)
      return
    }
    prepare()
    const {faces,viewBox:{width,height}}=frame.packet
    const next=still?layout:layoutFor(faces)
    if(!jobs||next.total>capacity){
      state.destroy();jobs?.destroy()
      capacity=Math.max(1,next.total)
      state=storage((start+capacity)*4)
      jobs=device.createBuffer({size:(70+capacity*3)*4,usage:usage|GPUBufferUsage.COPY_SRC})
      layout=groups=undefined
    }
    if(!ids||ids.width!==width||ids.height!==height){
      ids?.destroy()
      ids=device.createTexture({size:[width,height],format:'r32uint',
        usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
      groups=undefined
    }
    if(!groups){
      const common=[resource(0,state),resource(1,jobs)]
      groups={visibility:group(programs.visibility,[resource(0,uniform),resource(5,responses),resource(6,state)]),
        gather:group(programs.gather,[...common,{binding:2,resource:ids.createView()}]),
        histogram:group(programs.histogram,common),allocate:group(programs.allocate,common)}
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
    stats.meritReadBytes=probe?64:aware?24:16
    stats.meritDispatches=still?2:3
    stats.visibilityFaces=still?0:faces.length
    stats.meritCapacity=state.size+jobs.size+width*height*4
    if(probe){
      query=device.createQuerySet({type:'timestamp',count:6})
      resolve=device.createBuffer({size:48,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC})
      control=device.createTexture({size:[width,height],format,usage:GPUTextureUsage.RENDER_ATTACHMENT})
    }
    if(still)encoder.clearBuffer(jobs,4,67*4)
    else{
      const pass=encoder.beginRenderPass({...timestamps(0),
        colorAttachments:[{view:ids.createView(),clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}],
        depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}})
      pass.setPipeline(programs.visibility)
      pass.setBindGroup(0,groups.visibility)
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
    if(!still)dispatch('gather',Math.ceil(width/64),Math.ceil(height/8))
    dispatch('histogram',128)
    dispatch('allocate',128)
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
    encoder.copyBufferToBuffer(jobs,0,download,0,16)
    if(aware)encoder.copyBufferToBuffer(jobs,jobs.size-8,download,16,8)
  }
  function clean(){
    query?.destroy();resolve?.destroy();control?.destroy()
    query=resolve=control=undefined
  }
  async function read(gas){
    await download.mapAsync(GPUMapMode.READ)
    try{
      const data=download.getMappedRange()
      const [total,spent,retained,deferredSamples]=new Uint32Array(data,0,4)
      const deferred=total-spent-retained
      if(deferred<0||spent!==Math.min(gas,total-retained))throw Error('Invalid GPU merit totals')
      report={gas,spent,retained,deferred,deferredSamples,remaining:gas-spent,awards:[],resident:true}
      if(aware){
        const [hitSamples,missSamples]=new Uint32Array(data,16,2)
        Object.assign(report,{cacheAware:true,hitSamples,missSamples})
      }
      return {report,timing:query?assess(new BigUint64Array(data,16,6)):undefined}
    }finally{download.unmap();clean()}
  }
  return {plan,encode,finish,timestamps,read,clean,buffer:()=>state}
}

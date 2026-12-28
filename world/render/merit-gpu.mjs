// Module 08 fixture executor. RGB8 source and an eight-frame coarse ring
// stay resident. The host chooses refinements before this module runs.
export const meritShader=`
@group(0) @binding(0) var<storage,read> atlas:array<u32>;
@group(0) @binding(1) var<storage,read> args:array<f32>;
@group(0) @binding(2) var<storage,read_write> ring:array<u32>;
@group(0) @binding(3) var<storage,read_write> image:array<u32>;
fn mapPoint(u:vec2f,k:u32)->vec2f {
  let p=vec3f(u,1.);
  return vec2f(dot(p,vec3f(args[k],args[k+1],args[k+2])),
    dot(p,vec3f(args[k+3],args[k+4],args[k+5])))/dot(p,vec3f(args[k+6],args[k+7],args[k+8]));
}
fn rgba(v:u32)->vec4f{return vec4f(vec4u(v,v>>8u,v>>16u,v>>24u)&vec4u(255u));}
fn pack(v:vec4f)->u32{
  let c=vec4u(round(clamp(v,vec4f(0.),vec4f(255.))));
  return c.x|(c.y<<8u)|(c.z<<16u)|(c.w<<24u);
}
fn material(p:vec2f)->vec4f {
  let uv=mapPoint(p-vec2f(256.,144.),4u)+vec2f(799.5,449.5);
  let ij=vec2u(floor(uv));let a=fract(uv);
  let k=ij.x+1600u*ij.y;
  let top=mix(rgba(atlas[k]),rgba(atlas[k+1]),a.x);
  let bottom=mix(rgba(atlas[k+1600]),rgba(atlas[k+1601]),a.x);
  return floor(mix(top,bottom,a.y)+.5);
}
fn shadow(p:vec2f)->vec4f{
  let depth=p.y-54.;let x=(p.x-256.)/(65.+.65*depth);
  if((args[0]!=1.&&args[0]!=4.)||depth<=0.||abs(x)>=1.){return vec4f(0.);}
  let s=1900./(depth+84.)+x*1.3+args[1]*4.;
  let d=abs(fract(s)-.5);
  return vec4f(0.,0.,0.,floor(.5+167.*clamp((.19-d)*35.,0.,1.)));
}
fn sword(p:vec2f,k:u32,len:f32,side:f32)->u32{
  let a=args[k];let b=args[k+1];
  let u=p.x*a+p.y*b;let v=p.x*b-p.y*a;
  if(v< -70.||v>len||abs(u)>36.){return 0u;}
  if(abs(v)<5.&&abs(u)<34.){return select(0x643426u,0xeab05cu,abs(v)<3.);}
  if(v<0.&&abs(u)<8.){return select(0x271a24u,0x582522u,(i32(floor(v/5.))&1)==1);}
  let w=10.*(1.-.38*v/len)*min(1.,(len-v)/27.);
  if(v<=0.||abs(u)>w){return 0u;}
  if(w-abs(u)<1.2){return 0xfff7c8u;}
  if(abs(u)<1.3){return 0x445568u;}
  return select(0x7492adu,0xd6edf1u,u*side>0.);
}
fn foreground(p:vec2f)->vec4f{
  if(args[0]<3.){return vec4f(0.);}
  let a=args[17];
  var v=sword(p-vec2f(117.+41.*a,278.-36.*a),13u,266.,1.);
  if(v==0u){v=sword(p-vec2f(395.-40.*a,272.-29.*a),15u,247.,-1.);}
  if(v==0u){return vec4f(0.);}
  return vec4f(rgba(v).zyx,255.);
}
fn over(b:vec4f,l:vec4f,f:vec4f)->u32{
  return pack(vec4f(f.xyz+(1.-f.w/255.)*(l.xyz+(1.-l.w/255.)*b.xyz),255.));
}
@compute @workgroup_size(8,8)
fn coarse(@builtin(global_invocation_id) id:vec3u){
  let p=vec2f(id.xy)*2.+1.;let k=id.y*256u+id.x;
  ring[u32(args[3])*36864u+k]=pack(material(p));
  ring[294912u+k]=pack(shadow(p));
  ring[331776u+k]=pack(foreground(p));
}
fn fetch(p:vec2i,base:u32)->vec4f{
  let q=vec2u(clamp(p,vec2i(0),vec2i(255,143)));
  return rgba(ring[base+q.y*256u+q.x]);
}
fn linear(p:vec2f,base:u32)->vec4f{
  let q=p*.5-.5;let a=fract(q);let i=vec2i(floor(q));
  return mix(mix(fetch(i,base),fetch(i+vec2i(1,0),base),a.x),
    mix(fetch(i+vec2i(0,1),base),fetch(i+vec2i(1),base),a.x),a.y);
}
fn temporal(p:vec2f)->vec4f{
  let slot=u32(args[3]);
  let fallback=floor(linear(p,slot*36864u)+.5);
  if(args[2]<=1.){return fallback;}
  var sum=vec4f(0.);var weight=0.;
  let d=p-vec2f(256.,144.);
  for(var j=0u;j<u32(args[2]);j++){
    let k=18u+18u*j;
    let q=mapPoint(d,k)+vec2f(127.5,71.5);
    let start=vec2i(floor(q));
    for(var r=0;r<4;r++){
      let ij=start+vec2i(r&1,r>>1);
      if(any(ij<vec2i(0))||any(ij>=vec2i(256,144))){continue;}
      let v=mapPoint(vec2f(ij)-vec2f(127.5,71.5),k+9u);
      let a=max(vec2f(0.),vec2f(1.)-abs(d-v));
      let b=a.x*a.y;let w=b*b;
      sum+=w*fetch(ij,((slot+8u-j)%8u)*36864u);
      weight+=w;
    }
  }
  return floor(mix(fallback,sum/max(weight,.000001),min(1.,weight*2.))+.5);
}
@compute @workgroup_size(8,8)
fn resolve(@builtin(global_invocation_id) id:vec3u,@builtin(workgroup_id) tile:vec3u){
  let t=tile.x+tile.y*64u;
  let mask=(u32(args[164u+t/4u])>>(3u*(t%4u)))&7u;
  let p=vec2f(id.xy)+.5;
  var b:vec4f;var l:vec4f;var f:vec4f;
  if((mask&1u)!=0u){b=material(p);}else{b=temporal(p);}
  if((mask&2u)!=0u){l=shadow(p);}else{l=linear(p,294912u);}
  if((mask&4u)!=0u){f=foreground(p);}else{f=linear(p,331776u);}
  image[id.y*512u+id.x]=over(b,l,f);
}
@compute @workgroup_size(8,8)
fn full(@builtin(global_invocation_id) id:vec3u){
  let p=vec2f(id.xy)+.5;
  image[id.y*512u+id.x]=over(material(p),shadow(p),foreground(p));
}
`
export async function openMeritGPU(device,source,code=meritShader){
  const S=GPUBufferUsage,bytes=512*288*4
  if(source.byteLength!==4801*900)throw Error('Invalid Shrine capture')
  const buffers=[]
  function alloc(size,usage){
    const b=device.createBuffer({size,usage})
    buffers.push(b)
    return b
  }
  const params=new Float32Array(164+576)
  const atlas=alloc(1600*900*4,S.STORAGE|S.COPY_DST)
  const args=alloc(params.byteLength,S.STORAGE|S.COPY_DST)
  const ring=alloc(10*256*144*4,S.STORAGE)
  const image=alloc(bytes,S.STORAGE|S.COPY_SRC)
  const timing=device.features.has('timestamp-query')
  const queries=timing?device.createQuerySet({type:'timestamp',count:2}):null
  const ticks=timing?alloc(16,S.QUERY_RESOLVE|S.COPY_SRC):null
  const staging=alloc(bytes+16,S.MAP_READ|S.COPY_DST)
  const pixels=new Uint8Array(atlas.size)
  for(let i=0;i<1600*900;i++){
    const k=i*3+1+Math.floor(i/1600)
    pixels[4*i]=source[k];pixels[4*i+1]=source[k+1];pixels[4*i+2]=source[k+2];pixels[4*i+3]=255
  }
  device.queue.writeBuffer(atlas,0,pixels)
  const module=device.createShaderModule({code})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(m=>m.lineNum+' '+m.message).join('\n'))
  const entries=[atlas,args,ring,image].map((buffer,binding)=>({binding,resource:{buffer}}))
  const layout=device.createBindGroupLayout({entries:entries.map(({binding})=>({
    binding,visibility:GPUShaderStage.COMPUTE,buffer:{type:binding<2?'read-only-storage':'storage'}
  }))})
  const group=device.createBindGroup({layout,entries})
  const pipelines={}
  for(const name of ['coarse','resolve','full']){
    pipelines[name]=await device.createComputePipelineAsync({
      layout:device.createPipelineLayout({bindGroupLayouts:[layout]}),compute:{module,entryPoint:name}
    })
  }
  await device.queue.onSubmittedWorkDone()
  // Sequential calls only. Start a new motion segment with one observation.
  async function draw(record,{full=false,read=false,measure=false}={}){
    params.fill(0)
    params.set(record.data)
    if(!full)for(const code of record.tiles){
      const t=code%2304
      params[164+(t>>2)]|=1<<((t%4)*3+Math.floor(code/2304))
    }
    const size=full?(record.data.length>162?164:18)*4:params.byteLength
    device.queue.writeBuffer(args,0,params.buffer,0,size)
    const enc=device.createCommandEncoder()
    const timed=measure&&timing
    function dispatch(name,x,y,first,last){
      const ts={querySet:queries}
      if(first)ts.beginningOfPassWriteIndex=0
      if(last)ts.endOfPassWriteIndex=1
      const pass=enc.beginComputePass(timed?{timestampWrites:ts}:{})
      pass.setPipeline(pipelines[name]);pass.setBindGroup(0,group)
      pass.dispatchWorkgroups(x,y);pass.end()
    }
    if(full)dispatch('full',64,36,true,true)
    else{dispatch('coarse',32,18,true,false);dispatch('resolve',64,36,false,true)}
    if(timed){
      enc.resolveQuerySet(queries,0,2,ticks,0)
      enc.copyBufferToBuffer(ticks,0,staging,0,16)
    }
    if(read)enc.copyBufferToBuffer(image,0,staging,16,bytes)
    device.queue.submit([enc.finish()])
    const result={uploaded:size}
    if(read||timed){
      await staging.mapAsync(GPUMapMode.READ,0,read?bytes+16:16)
      const data=staging.getMappedRange(0,read?bytes+16:16)
      if(timed){
        const times=new BigUint64Array(data,0,2)
        result.ms=Number(times[1]-times[0])/1e6
      }
      if(read)result.rgba=new Uint8Array(data,16,bytes).slice()
      staging.unmap()
    }else await device.queue.onSubmittedWorkDone()
    return result
  }
  return {draw,image,timing,allocated:buffers.reduce((a,b)=>a+b.size,0),
    destroy(){for(const b of buffers)b.destroy();queries?.destroy()}}
}

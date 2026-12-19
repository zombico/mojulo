// A live, depth-tested portrait layer. The existing Sand shaders retain
// their facial, hair and eyelid deformation. The body uses the same camera
// and 24 Hz palette as the reference player, with skinning on WebGPU.
export async function fittedGpu({gl,canvas,rig,raw,actor,positions,colors,weights,joints,triangles}){
  if(!navigator.gpu || location.search.includes('reference'))return null;
  const adapter=await navigator.gpu.requestAdapter();
  if(!adapter)return null;
  const device=await adapter.requestDevice();
  const W=canvas.width,H=canvas.height;
  const page=document.createElement('canvas');
  page.width=W;page.height=H;
  const ctx=page.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({device,format,alphaMode:'opaque'});
  const error=e=>document.getElementById('credit').textContent=String(e);
  device.onuncapturederror=e=>error(e.error.message);
  const tex=(width,height,format,usage)=>device.createTexture({size:[width,height],format,usage});
  const U=GPUTextureUsage,B=GPUBufferUsage;
  const depth=tex(W,H,'depth24plus',U.RENDER_ATTACHMENT);
  const layer=tex(W,2*H,'rgba8unorm',U.TEXTURE_BINDING|U.COPY_DST|U.RENDER_ATTACHMENT);
  const skin=tex(rig.page,rig.pageH,'rg8unorm',U.TEXTURE_BINDING|U.COPY_DST);
  const gain=await raw('map',Uint8Array),rough=rig.rough?await raw('rough',Uint8Array):null;
  const atlas=new Uint8Array(gain.length*2);
  for(let i=0;i<gain.length;i++){atlas[2*i]=gain[i];atlas[2*i+1]=rough?.[i]??148}
  device.queue.writeTexture({texture:skin},atlas,{bytesPerRow:2*rig.page},[rig.page,rig.pageH]);
  const buffer=(a,usage)=>{
    const b=device.createBuffer({size:(a.byteLength+3)&~3,usage:usage|B.COPY_DST});
    device.queue.writeBuffer(b,0,a);
    return b;
  };
  const indices=buffer(triangles,B.INDEX);
  const normals=new Float32Array(positions.length);
  for(let i=0;i<triangles.length;i+=3){
    const a=3*triangles[i],b=3*triangles[i+1],c=3*triangles[i+2],p=positions;
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
    const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
    for(const k of [a,b,c]){
      normals[k]+=y*w-z*v;normals[k+1]+=z*u-x*w;normals[k+2]+=x*v-y*u;
    }
  }
  const streams=[positions,normals,colors,weights,joints].map(a=>buffer(a,B.VERTEX));
  const state=buffer(new Float32Array(16),B.UNIFORM);
  const palette=buffer(new Float32Array(12*rig.bones),B.STORAGE);
  const shader=device.createShaderModule({code:`
struct Camera { frame:vec4f, turn:vec4f, complexion:vec4f, lamp:vec4f }
@group(0) @binding(0) var<uniform> cam:Camera;
@group(0) @binding(1) var<storage,read> bones:array<vec4f>;
@group(0) @binding(2) var chart:texture_2d<f32>;
@group(0) @binding(3) var linearSampler:sampler;
@group(0) @binding(4) var portrait:texture_2d<f32>;
struct Vertex { @builtin(position) p:vec4f, @location(0) n:vec3f, @location(1) pigment:vec3f, @location(2) rest:vec3f }
fn orbit(v:vec3f)->vec3f{
  return vec3f(dot(cam.turn.xy,v.xy),v.z,cam.turn.x*v.y-cam.turn.y*v.x);
}
@vertex fn body(@location(0)p:vec3f,@location(1)n:vec3f,@location(2)c:vec3f,
  @location(3) weights:vec4f,@location(4) joints:vec4u)->Vertex{
  var a=vec4f(0);var b=a;var d=a;
  for(var j=0u;j<4u;j++){
    let k=joints[j]*3u;
    a+=bones[k]*weights[j];b+=bones[k+1]*weights[j];d+=bones[k+2]*weights[j];
  }
  let q=vec4f(p,1);
  let world=orbit(vec3f(dot(a,q),dot(b,q),dot(d,q)));
  let normal=orbit(vec3f(dot(a.xyz,n),dot(b.xyz,n),dot(d.xyz,n)));
  let xy=(world.xy+cam.frame.xy)*cam.frame.z*vec2f(690./960.,1.);
  return Vertex(vec4f(xy,.5-world.z*.275,1.),normal/max(length(normal),1e-12),c,p);
}
@fragment fn shade(v:Vertex)->@location(0) vec4f{
  var n=normalize(v.n);
  if(n.z<0.){n=-n;}
  let nd=max(dot(n,cam.lamp.xyz),0.);
  let detail=textureSample(chart,linearSampler,v.pigment.yz).rg;
  let neck=v.pigment.r< -1.5;
  let gain=select(detail.r*255./128.,.87,neck);
  var tint=select(v.pigment/255.,cam.complexion.rgb*gain,v.pigment.r<0.);
  // Stable object-space jacket grain and broad leather highlights.
  let isSkin=v.pigment.r<0.;
  let leather=!isSkin && v.pigment.r>v.pigment.g*1.34;
  let halfVector=normalize(cam.lamp.xyz+vec3f(0,0,1));
  let spec=max(0.,dot(halfVector,n));
  let f=fract(v.rest*vec3f(1287.,1353.,1397.));
  let noise=fract(dot(f,f.yzx+33.33)*17.63)-.5;
  let fade=1.-smoothstep(.0007,.003,length(fwidth(v.rest)));
  tint*=1.+noise*fade*select(.052,.12,leather);
  if(leather){tint+=vec3f(.12,.102,.09)*pow(spec,16.);}
  if(isSkin){
    let gloss=select(1.-detail.g,.3,neck);
    tint+=vec3f(.085,.071,.064)*pow(spec,32.)*gloss;
    tint*=1.-.24*smoothstep(1.47,1.54,v.rest.z);
  }
  if(cam.turn.z>.5){tint=vec3f(.78,.72,.65);}
  return vec4f(tint*(.49+.62*nd)+.045*pow(1.-abs(n.z),3.),1.);
}
@vertex fn quad(@builtin(vertex_index)i:u32)->@builtin(position) vec4f{
  return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.);
}
struct Surface { @builtin(frag_depth) z:f32, @location(0) c:vec4f }
@fragment fn backdrop(@builtin(position) pos:vec4f)->Surface{
  let pixel=vec2i(pos.xy);
  let range=textureLoad(portrait,pixel+vec2i(0,690),0).rg;
  let z=range.x+range.y/255.;
  if(z<1.){return Surface(z,textureLoad(portrait,pixel,0));}
  let st=vec2f(pos.x/960.,1.-pos.y/690.);
  let w=(st*2.-1.)*vec2f(960./690.,1.)/cam.frame.z-cam.frame.xy;
  let fall=st-vec2f(.23,.75);
  let light=exp(-dot(fall,fall)*3.);
  var col=mix(vec3f(.054,.076,.108),vec3f(.33,.39,.42),light);
  if(w.y<.055){
    col=vec3f(.17,.19,.205)+.05*st.x;
    col*=1.-.72*exp(-w.x*w.x*8.-w.y*w.y*280.);
  }
  return Surface(1.,vec4f(col,1.));
}`});
  const pipe=async (vertex,fragment,buffers=[])=>device.createRenderPipelineAsync({
    layout:'auto',vertex:{module:shader,entryPoint:vertex,buffers},
    fragment:{module:shader,entryPoint:fragment,targets:[{format}]},
    depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less-equal'}
  });
  const body=await pipe('body','shade',['float32x3','float32x3','float32x3','float32x4','uint16x4']
    .map((format,i)=>({arrayStride:[12,12,12,16,8][i],attributes:[{shaderLocation:i,offset:0,format}]})));
  const bg=await pipe('quad','backdrop');
  const bind=(pipe,entries)=>device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:entries.map(([binding,resource])=>({binding,resource}))});
  const bodyGroup=bind(body,[[0,{buffer:state}],[1,{buffer:palette}],[2,skin.createView()],[3,device.createSampler({magFilter:'linear',minFilter:'linear'})]]);
  const bgGroup=bind(bg,[[0,{buffer:state}],[4,layer.createView()]]);
  // Pack colour and 16-bit depth into two halves of a single GPU copy.
  const fb=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  const attach=(slot,fmt)=>{
    const r=gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER,r);
    gl.renderbufferStorage(gl.RENDERBUFFER,fmt,W,H);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,slot,gl.RENDERBUFFER,r);
  };
  attach(gl.COLOR_ATTACHMENT0,gl.RGBA8);
  attach(gl.COLOR_ATTACHMENT1,gl.RGBA8);
  attach(gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Portrait depth target incomplete');
  const canvasGl=gl.canvas;
  canvasGl.height=2*H;
  canvas.replaceWith(page);
  document.getElementById('credit').textContent='WEBGPU BODY  /  SAND FACE · GL2';
  const complexion=actor.stats.tone.map((v,k)=>actor.tone[k]/255*.42+v*.58);
  return {page,begin(){
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.clearColor(1,1,1,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  },draw(matrix,frame,angle,light,clay){
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);
    for(let i=0;i<2;i++){
      gl.readBuffer(gl.COLOR_ATTACHMENT0+i);
      gl.blitFramebuffer(0,0,W,H,0,(1-i)*H,W,(2-i)*H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    device.queue.copyExternalImageToTexture({source:canvasGl},{texture:layer},[W,2*H]);
    const k=1/Math.hypot(1,.57);
    device.queue.writeBuffer(state,0,new Float32Array([...frame,Math.cos(angle),Math.sin(angle),+clay,0,...complexion,1,k*Math.sin(light),k*.57,k*Math.cos(light),0]));
    device.queue.writeBuffer(palette,0,matrix);
    const enc=device.createCommandEncoder();
    const pass=enc.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store'}],
      depthStencilAttachment:{view:depth.createView(),depthLoadOp:'clear',depthClearValue:1,depthStoreOp:'discard'}});
    pass.setPipeline(bg);pass.setBindGroup(0,bgGroup);pass.draw(3);
    pass.setPipeline(body);pass.setBindGroup(0,bodyGroup);
    streams.forEach((v,i)=>pass.setVertexBuffer(i,v));
    pass.setIndexBuffer(indices,'uint32');pass.drawIndexed(triangles.length);
    pass.end();device.queue.submit([enc.finish()]);
    window.presented=device.queue.onSubmittedWorkDone();
  }};
}

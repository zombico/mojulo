// WebGPU translation of the fixed S02C clay passes. No loss or source
// channel is bound to either program. The shared collider supplies positions.
let dirty=true,cam=[0,7,0],yaw=0,pitch=.05,mode=0,fly=false;
let device,context,uniform,vertex,norm,depth,geo,post,sceneGroup,postGroup;
const gpuErrors=[];
async function startGPU(){
 if(!navigator.gpu)throw Error('Open locally in a WebGPU browser.');
 const adapter=await navigator.gpu.requestAdapter();
 if(!adapter)throw Error('A WebGPU adapter is required.');
 device=await adapter.requestDevice();
 device.onuncapturederror=e=>{gpuErrors.push(e.error.message);console.error(e.error.message)};
 context=canvas.getContext('webgpu');
 const format=navigator.gpu.getPreferredCanvasFormat();
 context.configure({device,format,alphaMode:'opaque'});
 vertex=device.createBuffer({size:buf.byteLength,usage:GPUBufferUsage.VERTEX,mappedAtCreation:true});
 new Float32Array(vertex.getMappedRange()).set(buf);vertex.unmap();
 uniform=device.createBuffer({size:80,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
 const module=device.createShaderModule({code:`
 struct Params{eye:vec4f,rot:mat3x3f,scale:vec2f,mode:f32}
 @group(0) @binding(0) var<uniform> u:Params;
 struct V{@builtin(position) p:vec4f,@location(0) n:vec3f,@location(1) v:vec3f,@location(2) k:f32}
 @vertex fn mesh(@location(0)p:vec3f,@location(1)n:vec3f,@location(2)k:f32)->V {
  let v=u.rot*(p-u.eye.xyz);
  return V(vec4f(v.xy*u.scale,v.z*1.0002-.05001,v.z),u.rot*n,v,k);
 }
 @fragment fn surface(i:V)->@location(0) vec4f {
  let n=normalize(i.n);
  return vec4f(select(n,-n,dot(n,i.v)>0.)*.5+.5,i.k);
 }
 @group(0) @binding(1) var normals:texture_2d<f32>;
 @group(0) @binding(2) var depths:texture_depth_2d;
 @vertex fn screen(@builtin(vertex_index)i:u32)->@builtin(position) vec4f{
  return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.);
 }
 fn pos(p:vec2f)->vec3f{
  let size=vec2i(textureDimensions(depths));
  let xy=clamp(vec2i(vec2f(p.x,1.-p.y)*vec2f(size)),vec2i(0),size-1);
  let z=.10002/(1.0004-(textureLoad(depths,xy,0)*2.-1.));
  return vec3f((2.*p-1.)/u.scale,1.)*z;
 }
 @fragment fn clay(@builtin(position) pixel:vec4f)->@location(0) vec4f {
  let q=pixel.xy/vec2f(textureDimensions(normals));
  let uv=vec2f(q.x,1.-q.y);
  let d=textureLoad(normals,vec2i(pixel.xy),0);
  let p=pos(uv);
  if(p.z>235.){return vec4f(1.);}
  let n=normalize(d.rgb*2.-1.);
  if(u.mode==2.){return vec4f(n*.5+.5,1.);}
  var occ=0.;var w=0.;var dir=vec2f(1.,0.);
  if(u.mode==0.){
   for(var j=0;j<32;j++){
    let t=(f32(j)+1.)/32.;
    dir=mat2x2f(-.737,.675,-.675,-.737)*dir;
    let st=uv+dir*(.003+t*t*.095)*vec2f(u.scale.x/u.scale.y,1.);
    if(any(st<vec2f(0.))||any(st>vec2f(1.))){continue;}
    let delta=pos(st)-p;let len=length(delta);
    let r=clamp(p.z*.085,.6,5.);
    occ+=max(0.,dot(n,delta)/max(.001,len)-.035)*max(0.,1.-len/r);w+=1.;
   }
  }
  let ao=1.-min(.57,occ*2.55/max(1.,w));
  var val=(.825+.118*dot(n,normalize(vec3f(.36,.86,-.36)))+.025*(-n.z))*ao;
  if(u.mode==1.){val=.89;}
  if(d.a<.6){val=.605*pow(ao,.75);}else{val*=d.a;}
  val=mix(val,.995,smoothstep(56.,180.,p.z)*.84);
  return vec4f(vec3f(.998,.994,.99)*val,1.);
 }`});
 const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error');
 if(errors.length)throw Error(errors.map(m=>m.lineNum+' '+m.message).join('\n'));
 geo=device.createRenderPipeline({layout:'auto',vertex:{module,entryPoint:'mesh',buffers:[{arrayStride:28,attributes:['float32x3','float32x3','float32'].map((format,i)=>({format,shaderLocation:i,offset:i*12}))}]},
 fragment:{module,entryPoint:'surface',targets:[{format:'rgba8unorm'}]},depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'}});
 post=device.createRenderPipeline({layout:'auto',vertex:{module,entryPoint:'screen'},fragment:{module,entryPoint:'clay',targets:[{format}]}});
 sceneGroup=device.createBindGroup({layout:geo.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:uniform}}]});
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight,p=min(devicePixelRatio,1700/w,1000/h);
 canvas.width=Math.round(w*p);canvas.height=Math.round(h*p);
 if(!post)return;
 norm?.destroy();depth?.destroy();
 const texture=format=>device.createTexture({size:[canvas.width,canvas.height],format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});
 norm=texture('rgba8unorm');depth=texture('depth24plus');
 postGroup=device.createBindGroup({layout:post.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:uniform}},{binding:1,resource:norm.createView()},{binding:2,resource:depth.createView()}]});
 dirty=true;
}
function draw(){
 const cx=cos(yaw),sx=sin(yaw),cy=cos(pitch),sy=sin(pitch);
 device.queue.writeBuffer(uniform,0,new Float32Array([...cam,0,cx,-sy*sx,cy*sx,0,0,cy,sy,0,-sx,-sy*cx,cy*cx,0,2.76*canvas.height/canvas.width,2.76,mode,0]));
 const enc=device.createCommandEncoder(),target=t=>({view:t.createView(),loadOp:'clear',clearValue:[0,0,0,1],storeOp:'store'});
 const a=enc.beginRenderPass({colorAttachments:[target(norm)],depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store'}});
 a.setPipeline(geo);a.setBindGroup(0,sceneGroup);a.setVertexBuffer(0,vertex);for(let i=0;i<buf.length/7;i+=60000)a.draw(min(60000,buf.length/7-i),1,i);a.end();
 const b=enc.beginRenderPass({colorAttachments:[target(context.getCurrentTexture())]});
 b.setPipeline(post);b.setBindGroup(0,postGroup);b.draw(3);b.end();
 device.queue.submit([enc.finish()]);
 dirty=false;$('distance').textContent=(fly?'Fly':'Walk')+'   /   '+Math.round(cam[2])+' m';$('progress').style.width=clamp((cam[2]+33)/140*100,0,100)+'%';
}

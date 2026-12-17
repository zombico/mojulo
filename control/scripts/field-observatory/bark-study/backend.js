const convert=src=>src.replace(/(float|vec[234]) (\w+)=/g,'var $2=').replace(/vec([234])\(/g,'vec$1f(')
 .replaceAll('uint(','u32(').replaceAll('float(','f32(')
 .replaceAll('dFdx','dpdx').replaceAll('dFdy','dpdy');
function program(body,blade){return `
struct Data {cam:vec4f,eye:vec4f,controls:vec4f}
@group(0) @binding(0) var<uniform> u:Data;
@group(0) @binding(1) var sprays:texture_2d_array<f32>;
@group(0) @binding(2) var filtering:sampler;
fn sampleSpray(q:vec2f,layer:f32)->vec4f{return textureSampleLevel(sprays,filtering,q,i32(round(layer)),0.0);}
struct Out {@builtin(position) p:vec4f,@location(0) c:vec3f,@location(1) uv:vec4f,@location(2) world:vec3f}
@vertex fn vs(@location(0) pos:vec4f,@location(1) mat:vec4f,@location(2) base:vec4f,@location(3) attr:vec4f)->Out{
let cam=u.cam; let eye=u.eye; let controls=u.controls;
${convert(body)}
return Out(clip,color,leafUV,p);}
@fragment fn fs(in:Out)->@location(0) vec4f{
  let controls=u.controls;let eye=u.eye;let world=in.world;let uv=in.uv;let c=in.c;var result=c;
  ${convert(blade)}
  return vec4f(result,1.0);}`;}
export async function createRenderer(canvas,passes,maps,{body,blade}){
  const buffers=new Map(),bytes=()=>[...buffers.keys()].reduce((a,v)=>a+v.byteLength,0);
  const cache=(a,make)=>{if(!buffers.has(a))buffers.set(a,make(a));return buffers.get(a);};
  let device;
  if(!location.search.includes('gl=1')){
    try{device=await (await navigator.gpu?.requestAdapter())?.requestDevice();}catch(e){console.warn(e);}
  }
  let begin,draw,end,update,complete;
  if(device){
    complete=()=>device.queue.onSubmittedWorkDone();
    update=(b,x)=>device.queue.writeBuffer(b,0,x);
    const module=device.createShaderModule({code:program(body,blade)});
    const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error');
    if(errors.length)throw Error(errors.map(m=>m.lineNum+' '+m.message).join(' '));
    const ctx=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat();
    ctx.configure({device,format,alphaMode:'premultiplied'});
    const pipeline=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vs',
      buffers:['vertex','instance'].map((stepMode,i)=>({stepMode,arrayStride:32,attributes:[0,1].map(j=>({shaderLocation:i*2+j,offset:j*16,format:'float32x4'}))}))},
      fragment:{module,entryPoint:'fs',targets:[{format}]},depthStencil:{format:'depth24plus',depthCompare:'less',depthWriteEnabled:true}});
    const {size,layers,pixels}=maps;
    const atlas=device.createTexture({size:[size,size,layers],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});
    device.queue.writeTexture({texture:atlas},pixels,{bytesPerRow:size*4,rowsPerImage:size},[size,size,layers]);
    const texture=atlas.createView({dimension:'2d-array'});
    const sampler=device.createSampler({addressModeU:'repeat',addressModeV:'repeat',magFilter:maps.linear?'linear':'nearest',minFilter:maps.linear?'linear':'nearest'});
    const groups=passes.map(()=>{
      const buffer=device.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
      return {buffer,group:device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer}},{binding:1,resource:texture},{binding:2,resource:sampler}]})};
    });
    let enc,pass,depth;
    begin=()=>{
      if(depth?.width!==canvas.width||depth.height!==canvas.height){
        depth?.destroy();depth=device.createTexture({size:[canvas.width,canvas.height],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT});
      }
      enc=device.createCommandEncoder();
      pass=enc.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}],
        depthStencilAttachment:{view:depth.createView(),depthLoadOp:'clear',depthClearValue:1,depthStoreOp:'discard'}});
      pass.setPipeline(pipeline);
    };
    draw=(i,rect,u,v,a,count=a.length/8)=>{
      pass.setViewport(...rect,0,1);pass.setScissorRect(...rect);
      device.queue.writeBuffer(groups[i].buffer,0,u);pass.setBindGroup(0,groups[i].group);
      [v,a].forEach((arr,j)=>pass.setVertexBuffer(j,cache(arr,x=>{
        const b=device.createBuffer({size:x.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,mappedAtCreation:true});
        new Float32Array(b.getMappedRange()).set(x);b.unmap();return b;
      })));
      pass.draw(v.length/8,count);
    };
    end=()=>{pass.end();device.queue.submit([enc.finish()]);};
  }else{
    const g=canvas.getContext('webgl2',{alpha:true,antialias:false});
    if(!g)throw Error('Please enable WebGPU or WebGL 2 to view the oak.');
    const readback=new Uint8Array(4);
    complete=()=>g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,readback);
    update=(b,x)=>{g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferSubData(g.ARRAY_BUFFER,0,x);};
    g.bindTexture(g.TEXTURE_2D_ARRAY,g.createTexture());
    g.texImage3D(g.TEXTURE_2D_ARRAY,0,g.RGBA8,maps.size,maps.size,maps.layers,0,g.RGBA,g.UNSIGNED_BYTE,maps.pixels);
    g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MIN_FILTER,maps.linear?g.LINEAR:g.NEAREST);
    g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MAG_FILTER,maps.linear?g.LINEAR:g.NEAREST);
    const program=g.createProgram();
    for(const [type,src] of [[g.VERTEX_SHADER,`layout(location=0) in vec4 pos;layout(location=1) in vec4 mat;
      layout(location=2) in vec4 base;layout(location=3) in vec4 attr;
      uniform vec4 cam,eye,controls;out vec3 c,world;out vec4 uv;void main(){${body} gl_Position=clip;c=color;uv=leafUV;world=p;}`],
      [g.FRAGMENT_SHADER,`in vec3 c,world;in vec4 uv;uniform vec4 eye,controls;uniform highp sampler2DArray sprays;
      vec4 sampleSpray(vec2 q,float layer){return textureLod(sprays,vec3(q,layer),0.0);}
      out vec4 outColor;void main(){vec3 result=c;${blade.replaceAll("atan2(","atan(")}outColor=vec4(result,1.0);}`]]){
      const s=g.createShader(type);g.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src);g.compileShader(s);
      if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
      g.attachShader(program,s);
    }
    g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
    g.useProgram(program);g.enable(g.DEPTH_TEST);
    begin=()=>{g.disable(g.SCISSOR_TEST);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);};
    draw=(i,[x,y,w,h],u,v,a,count=a.length/8)=>{
      g.enable(g.SCISSOR_TEST);g.scissor(x,canvas.height-y-h,w,h);
      g.viewport(x,canvas.height-y-h,w,h);
      g.uniform4fv(g.getUniformLocation(program,'cam'),u.subarray(0,4));
      g.uniform4fv(g.getUniformLocation(program,'eye'),u.subarray(4,8));
      g.uniform4fv(g.getUniformLocation(program,'controls'),u.subarray(8));
      [v,a].forEach((arr,j)=>{
        g.bindBuffer(g.ARRAY_BUFFER,cache(arr,x=>{
          const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,x,g.STATIC_DRAW);return b;
        }));
        for(let k=0;k<2;k++){
          const l=j*2+k;g.enableVertexAttribArray(l);g.vertexAttribPointer(l,4,g.FLOAT,false,32,k*16);g.vertexAttribDivisor(l,j);
        }
      });
      g.drawArraysInstanced(g.TRIANGLES,0,v.length/8,count);
    };
    end=()=>{};
  }
  return {begin,end,draw,bytes,complete,refresh:(x,data=x)=>{if(data.length&&buffers.has(x))update(buffers.get(x),data);},name:device?'WebGPU':'WebGL 2'};
}

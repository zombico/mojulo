import {blade} from '../../../lib/graph/vegetation/leaf-material.js';
// Shared vertex operations. The two backends use the same 8-float vertex and instance records.
const body=`
float angle=attr.x;
float mode=cam.w;
vec2 xy=vec2(cos(angle)*pos.x-sin(angle)*pos.y,sin(angle)*pos.x+cos(angle)*pos.y);
vec3 p=base.xyz+vec3(xy,pos.z)*base.w;
float kind=mat.w;
float f=sin(1.1*p.x+.47*p.y)+.42*sin(1.7*p.y-.7*p.x);
float light=attr.y;
vec3 col=vec3(pos.w,mat.xy)/255.0;
vec4 leafUV=vec4(0.0);
if(kind>1.2 && kind<1.49){
  leafUV=vec4(pos.w,mat.x,mat.y,(kind-1.25)*32.0);
  float age=clamp(1.4*(mat.y-.82)+.06*f,.0,1.0);
  col=mix(vec3(.119,.293,.122),vec3(.49,.655,.154),age)*(.76+.071*pos.z);
}
if(kind==1.125){
  leafUV=vec4(pos.w,mat.x,-1.0,mat.y);
  col=vec3(1.0);
}
if(mode>1.5 && kind>0.5){
  if(kind>1.5){p.x+=mat.z*base.w*f*.65;}
  col*=vec3(1.0+.12*f,1.0+.04*f,1.0-.04*f);
}
if(mode>2.5){
  float gust=sin(cam.x*1.8-.7*p.x-.44*p.y)+.3*sin(cam.x*4.1-p.y);
  if(kind>0.5){
    p.x+=mat.z*base.w*gust;
    p.y+=.33*mat.z*base.w*gust;
    if(kind>1.2 && kind<1.49){
      p.z+=base.w*mat.x*(.05*sin(5.8*cam.x+17.0*mat.y+angle)+.044*gust*pos.w);
    }
    light*=mix(attr.z,1.0,clamp((p.z-base.z)*.32,0.0,1.0));
  }else{light*=mat.z;}
  float sun=clamp(light+.14*f+.09*gust,0.0,1.0);
  col*=mix(vec3(.53,.72,.96),vec3(1.26,1.15,.94),sun);
  col+=vec3(.048,.036,.012)*sun*sun;
}
float dz=p.z-eye.z;
float dy=p.y-eye.y;
float depth=dy*cos(eye.w)+dz*sin(eye.w);
float vert=dz*cos(eye.w)-dy*sin(eye.w);
vec4 clip=vec4((p.x-eye.x)*cam.y,vert*cam.z,depth*1.001-.12,depth);
float mist=1.0-exp(-.0011*max(depth-5.0,0.0)*max(depth-5.0,0.0));
vec3 color=mix(col*light,vec3(.93,.91,.79),mist);
`;
const convert=src=>src.replace(/(float|vec[234]) (\w+)=/g,'var $2=').replace(/vec([234])\(/g,'vec$1f(')
 .replaceAll('dFdx','dpdx').replaceAll('dFdy','dpdy');
const barkShader=`
if(uv.z<0.0){
  vec2 q=uv.xy+controls.zw;
  if(uv.w<3.5){
    q.x+=.009*sin(q.y*16.0+q.x*6.28)+.004*cos(q.y*46.0+q.x*23.0);
    q.y+=.025*sin(q.x*11.0+q.y*5.0);
  }
  vec4 wood=sampleWood(q,uv.w);
  float gx=sampleWood(q+vec2(.004,0.0),uv.w).w-sampleWood(q-vec2(.004,0.0),uv.w).w;
  float gy=sampleWood(q+vec2(0.0,.004),uv.w).w-sampleWood(q-vec2(0.0,.004),uv.w).w;
  vec3 normal=normalize(cross(dx,dy));
  normal*=sign(dot(normal,eye.xyz-world));
  vec3 key=normalize(vec3(controls.x,-.65,.84));
  float diffuse=max(.0,dot(key,normal));
  float farFade=smoothstep(3.0,15.0,distance(world,eye.xyz));
  float relief=clamp(.81+.41*wood.w+controls.y*.54*(gx*controls.x+gy*.74),.33,1.55);
  result=mix(wood.rgb*mix(.63,1.21,diffuse)*relief*c,vec3(.42,.34,.24)*c,farFade);
}
`;
const wgsl=`
struct Data {cam:vec4f,eye:vec4f,controls:vec4f}
@group(0) @binding(0) var<uniform> u:Data;
@group(0) @binding(1) var timber:texture_2d_array<f32>;
@group(0) @binding(2) var filtering:sampler;
fn sampleWood(q:vec2f,layer:f32)->vec4f{return textureSampleLevel(timber,filtering,q,i32(round(layer)),0.0);}
struct Out {@builtin(position) p:vec4f,@location(0) c:vec3f,@location(1) uv:vec4f,@location(2) world:vec3f}
@vertex fn vs(@location(0) pos:vec4f,@location(1) mat:vec4f,@location(2) base:vec4f,@location(3) attr:vec4f)->Out{
let cam=u.cam; let eye=u.eye;
${convert(body)}
return Out(clip,color,leafUV,p);}
@fragment fn fs(in:Out)->@location(0) vec4f{
  let controls=u.controls;let eye=u.eye;let world=in.world;let uv=in.uv;let c=in.c;var result=c;
  ${convert(blade+barkShader)}
  return vec4f(result,1.0);}`;
export async function renderer(canvas,passes,maps={size:1,layers:1,pixels:new Uint8Array(4)}){
  const buffers=new Map(),bytes=()=>[...buffers.keys()].reduce((a,v)=>a+v.byteLength,0);
  const cache=(a,make)=>{if(!buffers.has(a))buffers.set(a,make(a));return buffers.get(a);};
  let device;
  if(!location.search.includes('gl=1')){
    try{device=await (await navigator.gpu?.requestAdapter())?.requestDevice();}catch(e){console.warn(e);}
  }
  let begin,draw,end,update;
  if(device){
    update=(b,x)=>device.queue.writeBuffer(b,0,x);
    const module=device.createShaderModule({code:wgsl});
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
    const sampler=device.createSampler({addressModeU:'repeat',addressModeV:'repeat',magFilter:'linear',minFilter:'linear'});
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
    draw=(i,rect,u,v,a)=>{
      pass.setViewport(...rect,0,1);pass.setScissorRect(...rect);
      device.queue.writeBuffer(groups[i].buffer,0,u);pass.setBindGroup(0,groups[i].group);
      [v,a].forEach((arr,j)=>pass.setVertexBuffer(j,cache(arr,x=>{
        const b=device.createBuffer({size:x.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,mappedAtCreation:true});
        new Float32Array(b.getMappedRange()).set(x);b.unmap();return b;
      })));
      pass.draw(v.length/8,a.length/8);
    };
    end=()=>{pass.end();device.queue.submit([enc.finish()]);};
  }else{
    const g=canvas.getContext('webgl2',{alpha:true,antialias:false});
    if(!g)throw Error('Please enable WebGPU or WebGL 2 to view the meadow.');
    update=(b,x)=>{g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferSubData(g.ARRAY_BUFFER,0,x);};
    g.bindTexture(g.TEXTURE_2D_ARRAY,g.createTexture());
    g.texImage3D(g.TEXTURE_2D_ARRAY,0,g.RGBA8,maps.size,maps.size,maps.layers,0,g.RGBA,g.UNSIGNED_BYTE,maps.pixels);
    g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MIN_FILTER,g.LINEAR);
    const program=g.createProgram();
    for(const [type,src] of [[g.VERTEX_SHADER,`layout(location=0) in vec4 pos;layout(location=1) in vec4 mat;
      layout(location=2) in vec4 base;layout(location=3) in vec4 attr;
      uniform vec4 cam,eye;out vec3 c,world;out vec4 uv;void main(){${body} gl_Position=clip;c=color;uv=leafUV;world=p;}`],
      [g.FRAGMENT_SHADER,`in vec3 c,world;in vec4 uv;uniform vec4 eye,controls;uniform highp sampler2DArray timber;
      vec4 sampleWood(vec2 q,float layer){return textureLod(timber,vec3(q,layer),0.0);}
      out vec4 outColor;void main(){vec3 result=c;${blade.replaceAll("atan2(","atan(")}${barkShader}outColor=vec4(result,1.0);}`]]){
      const s=g.createShader(type);g.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src);g.compileShader(s);
      if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
      g.attachShader(program,s);
    }
    g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
    g.useProgram(program);g.enable(g.DEPTH_TEST);
    begin=()=>g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
    draw=(i,[x,y,w,h],u,v,a)=>{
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
      g.drawArraysInstanced(g.TRIANGLES,0,v.length/8,a.length/8);
    };
    end=()=>{};
  }
  return {begin,end,draw,bytes,refresh:x=>{if(buffers.has(x))update(buffers.get(x),x);},name:device?'WebGPU':'WebGL 2'};
}

import {crossing,crossingGem} from '../crossing.mjs'

// One device and working set per active view. The offline study uses these
// same kernels and adds controls and readback checks outside normal play.
export async function crossingView(canvas,gems,lost){
 const expected=crossingGem()
 const saved=gems?.find(g=>g?.identity===expected.identity)
 const gem=JSON.stringify(saved)===JSON.stringify(expected)?saved:expected
 const {homeSpan,staging,manifest,bifrost,math:{unit,sub,cross,dot,add,mul,PI,
   sin,cos,ceil,max,mix,clamp,river,clock}}=crossing(gem)
 let closed=false
 function fail(error){if(!closed)lost(error)}
// Begin GPU source
const shader=`struct Frame {vp:mat4x4f,shadow:mat4x4f,eye:vec4f,right:vec4f,up:vec4f,look:vec4f,t:vec4f,opt:vec4f,dims:vec4f}
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var<storage,read> field:array<u32>;
@group(0) @binding(2) var<storage,read> fires:array<vec4f>;
@group(0) @binding(3) var sm:texture_depth_2d;
@group(0) @binding(4) var sc:sampler_comparison;
@group(1) @binding(0) var mirror:texture_2d<f32>;
@group(1) @binding(1) var lin:sampler;
const sun=vec3f(-.3487,.4184,-.8387);
const amber=vec3f(1.,.475,.135);
fn hash(p0:vec2f)->f32{
 var p=fract(vec3f(p0.xyx)*vec3f(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
fn noise(p:vec2f)->f32{
 let i=floor(p);let f0=fract(p);let u=f0*f0*(3.-2.*f0);
 return mix(mix(hash(i),hash(i+vec2f(1,0)),u.x),mix(hash(i+vec2f(0,1)),hash(i+vec2f(1)),u.x),u.y);
}
fn fb(p:vec2f)->f32{return .53*noise(p)+.26*noise(p*2.07)+.14*noise(p*4.03)+.07*noise(p*8.14);}
fn mist(v:vec3f)->vec3f{
 return vec3f(.112,.264,.338)+vec3f(.24,.366,.394)*pow(max(0.,dot(v,sun)),5.);
}
fn skyColor(v:vec3f)->vec3f{
 let dc=distance(v,sun);
 let l=1.-smoothstep(0.,.84,v.y);
 let s=v.xz/max(.08,v.y+.07);
 var c=mix(vec3f(.018,.053,.145),vec3f(.47,.71,.746),l);
 c+=vec3f(.24,.23,.14)*(fb(s*vec2f(1.,3.)+.01*f.t.x)-.35);
 c+=vec3f(.68,.53,.26)*exp(-dc*5.4)+vec3f(2.,1.7,.92)*(1.-smoothstep(.084,.086,dc));
 return mix(c,mist(v),.69*(1.-smoothstep(-.1,.21,v.y)));
}
struct V{@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:vec3f,@location(3) @interpolate(flat) k:u32}
struct I{@location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:vec3f,@location(3) k:f32}
@vertex fn shadowVS(o:I)->@builtin(position) vec4f{return f.shadow*vec4f(o.p,1);}
@vertex fn vert(o:I)->V{
 var p=o.p;
 if o.k==6.&&p.y>.9 {p.x+=.043*sin(f.t.x*1.7+p.z*1.29+p.x*2.);p.y+=.029*cos(f.t.x+p.x*1.45);}
 if o.k==11.{
  p+=vec3f(.46*sin(o.p.y+f.t.x*.42),.63*sin(o.p.x+f.t.x*.6),.35*cos(o.p.z+f.t.x*.6));
 }
 if o.k==11.||o.n.z>1.2 {
  p+=(f.right.xyz*o.n.x+f.up.xyz*o.n.y)*o.n.z;
  if o.k>=20.{p-=f.look.xyz*.36;}
 }
 return V(f.vp*vec4f(p,1.),p,o.n,o.c,u32(o.k));
}
@vertex fn full(@builtin(vertex_index)i:u32)->@builtin(position) vec4f {
 return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,1.,1.);
}
@fragment fn horizon(@builtin(position) p:vec4f)->@location(0) vec4f{
 let st=p.xy/f.dims.xy*2.-1.;
 let dir=normalize(f.look.xyz+st.x*f.right.xyz*f.right.w-st.y*f.up.xyz*f.up.w);
 return vec4f(skyColor(dir),1);
}
fn cell(p:vec3f)->u32{
 let v=vec3i(floor((p+vec3f(16,3,24))*4.));
 if any(v<vec3i(0))||any(v>=vec3i(128,64,160)){return 0u;}
 return field[v.x+128*v.y+8192*v.z];
}
fn enabled(i:u32)->f32{return select(1.,0.,i/2u==u32(f.opt.x)&&i<u32(f.opt.y));}
fn power(i:u32)->f32{
 let d=distance(fires[i].xyz,vec3f(0,3.45,f.opt.z));
 let u=(d-f.t.z*6.)*.5;let flash=exp(-u*u*4.);
 return enabled(i)*(1.+.024*sin(f.t.x*2.75+f32(i)*6.7)+flash*1.86);
}
fn illum(p:vec3f,n:vec3f,v:vec3f,bits:u32,wet:f32)->vec3f{
 var reach=bits>>8u;var c=vec3f(0.);
 for(var i=0u;i<19u;i++){if (reach&(1u<<i))==0u{continue;}
  let lamp=fires[i];let u=lamp.xyz-p;let d=max(.03,length(u));let l=u/d;
  let g=max(0.,1.-d/4.8);let flux=g*g/(d*d+.34);
  let nl=max(0.,dot(n,l));
  let gloss=pow(max(0.,dot(normalize(l+v),n)),38.);
  c+=power(i)*lamp.w*flux*(.12+.88*nl+gloss*wet*2.)*amber;
 }
 return c;
}
fn shade(p:vec3f,n:vec3f)->f32{
 let u=f.shadow*vec4f(p+n*.021,1.);let t=u.xy*vec2f(.5,-.5)+.5;
 let k=.00038;
 let d=u.z-.00036;
 return .25*(textureSampleCompareLevel(sm,sc,t+vec2f(k,k),d)+textureSampleCompareLevel(sm,sc,t+vec2f(-k,k),d)+textureSampleCompareLevel(sm,sc,t+vec2f(k,-k),d)+textureSampleCompareLevel(sm,sc,t-vec2f(k),d));
}
@fragment fn scene(o:V)->@location(0) vec4f{
 let p=o.p;let v=normalize(f.eye.xyz-p);let d=distance(f.eye.xyz,p);
 let n=select(o.n,-o.n,dot(o.n,v)<0.);
 let b=cell(p);
 let grid=abs(fract(p*4.+.5)-.5)/max(fwidth(p*4.),vec3f(.0001));
 if f.eye.w<0.&&p.y< -1.35{discard;}
 let sunvis=shade(p,n);
 let mat=o.k;let leaf=mat==6u||mat==5u;
 let tex=p.xz+p.y*vec2f(.84,.54);
 let grain=noise(tex*12.4)*.58+noise(tex*48.3)*.23+.19*noise(tex*146.);
 let facing=max(dot(n,sun),0.);
 let edge=pow(1.-abs(dot(n,v)),3.);
 let spec=pow(max(0.,dot(n,normalize(v+sun))),28.);
 let polished=select(.34,1.,mat==3u||mat==2u);
 let local=illum(p,n,v,b,polished);
 var base=o.c*(.7+.55*grain);
 if mat==1u||mat==2u{base*=.73+.42*noise(tex*vec2f(4.,98.)+noise(tex*8.)*2.);}
 if mat==4u{base*=.45+.89*fb(tex*2.45);}
 var c=base*vec3f(.33,.5,.64)*(.62+.48*n.y);
 c+=base*(facing*.91+.15)*sunvis*vec3f(1.02,1.15,1.11);
 c+=sunvis*(.53*spec*polished+.18*edge)*vec3f(.78,.91,1.);
 c+=local*(base*2.18+.19);
 if mat==6u&&p.y>.68{c+=base*vec3f(.6,.42,.18);}
 if leaf {c+=base*vec3f(.65,.47,.27)*(.16+sunvis)*(.56+edge);}
 if mat==3u{c+=base*(.14+.26*edge)+vec3f(.32,.54,.62)*edge*.27;}
 if mat>=20u{let i=mat-20u;c=base*(vec3f(.16)+power(i)*vec3f(1.93,1.01,.64)*(.85+grain*.35));}
 if mat==7u{c=vec3f(.31,.64,.73)*(.63+noise(vec2f(p.x*18.,p.y*3.+f.t.x*6.))*.67);}
 let ripple=distance(p,vec3f(0.,3.45,f.opt.z))-f.t.z*6.; c+=amber*.52*exp(-ripple*ripple*3.5)*(.22+edge);
 let mistLow=exp(-max(0.,p.y+1.35)*1.18);
 let fog=1.-exp(-d*(.008+d*.00044+mistLow*.029));
 c=mix(c,mist(-v)*(.74+.37*mistLow),fog);
 let beam=pow(max(0.,dot(-v,sun)),10.)*(.1+.47*sunvis);
 c+=vec3f(.76,.67,.41)*beam*min(1.,d*.052);
 if f.t.y>.5{
  let g=1.-smoothstep(.3,1.1,min(grid.x,min(grid.y,grid.z)));
  var tone=select(vec3f(.081,.26,.31),vec3f(.13,.72,.67),(b&1u)!=0u);
  if (b&8u)!=0u{tone=vec3f(.27,.52,.41);}
  c=tone*(.34+.32*n.y+.46*g)+min(local,vec3f(.97))*1.4;
  if mat>=20u{c=vec3f(.97,.68,.23)*enabled(mat-20u);}
  if (b&1u)!=0u&&abs(p.x)<.74&&abs(p.z)<f.opt.w&&n.y>.6{
   let q=vec3f(p.x,(f.opt.w-abs(p.z))*.07073684,p.z);
   var reach=b>>8u;var score=0.;
   for(var i=0u;i<19u;i++){if (reach&(1u<<i))==0u{continue;}
    if i>=u32(f.opt.y){continue;}
    let u=fires[i].xyz-q;let l=length(u);let g=max(0.,1.-l/4.8);
    score+=enabled(i)*g*g/(l*l+.34)*u.y/l;
   }
   c=select(vec3f(1.,.16,.1),vec3f(.066,.73,.58),score>=f.dims.w)*(.74+.34*g);
  }
  c=mix(c,vec3f(.02,.107,.165),smoothstep(8.,37.,d));
 }
 return vec4f(c,1.);
}
@fragment fn water(o:V)->@location(0) vec4f{
 let p=o.p;let t=f.t.x;let v=normalize(f.eye.xyz-p);let d=distance(p,f.eye.xyz);
 let u=p.xz;let a=noise(u*vec2f(1.4,9.8)+vec2f(.49,-.38)*t);
 let b=noise(u*vec2f(2.22,26.)+vec2f(-.3,.92)*t);
 let w=(a-.5)*.79+(b-.5)*.31;
 let uv=o.pos.xy/f.dims.xy;let dv=vec2f(w*.038,w*.083+sin(p.z*15.+t)*.004);
 let echoColour=textureSampleLevel(mirror,lin,vec2f(uv.x,1.-uv.y)+dv,0.).rgb;
 let fz=pow(1.-abs(v.y),3.);
 var c=mix(vec3f(.008,.103,.126),echoColour*vec3f(.83,.94,.97),.57+.37*fz);
 c+=vec3f(.46,.79,.84)*smoothstep(.29,.54,w)*.38;
 let flash=exp(-abs(distance(p.xz,vec2f(0,f.opt.z))-f.t.z*6.)*2.2);
 c+=amber*flash*.41;
 if f.t.y>.5{let line=abs(fract(u*4.+.5)-.5)/max(fwidth(u*4.),vec2f(.001));c+=vec3f(.024,.23,.31)*(1.-smoothstep(.05,.85,min(line.x,line.y)));}
 return vec4f(c,1.);
}
@fragment fn sparkle(o:V)->@location(0) vec4f{
 let d=length(o.n.xy);
 if o.k==11u{return vec4f(vec3f(1.,.61,.16)*max(0.,1.-d)*(.5+.45*sin(o.p.z*24.+f.t.x*1.51)),0);}
 let q=max(0.,1.-d);
 return vec4f(amber*enabled(o.k-20u)*.32*q*q*q,0.);
}
`
const post=`@group(0) @binding(0) var scene:texture_2d<f32>;
@group(0) @binding(1) var lin:sampler;
@vertex fn full(@builtin(vertex_index)i:u32)->@builtin(position) vec4f{return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,1.,1.);}
@fragment fn main(@builtin(position)p:vec4f)->@location(0) vec4f{
 let inv=1./vec2f(textureDimensions(scene));let uv=p.xy*inv;
 let c=textureSampleLevel(scene,lin,uv,0.).rgb;var bloom=vec3f(0.);
 for(var i=0;i<8;i++){
  let a=f32(i)*2.39996;let h=vec2f(cos(a),sin(a))*(1.+f32(i)*1.15);
  let s=textureSampleLevel(scene,lin,uv+h*inv,0.).rgb;
  bloom+=max(vec3f(0.),s-.74);
 }
 let d=uv-.5;let x=(c+bloom*.043)*(1.09-.85*dot(d,d));
 return vec4f(pow(clamp((x-.021)*1.11,vec3f(0.),vec3f(1.)),vec3f(1.02,.99,.97)),1.);
}
`

const state={span:homeSpan,mode:0,t:0,mute:false,ring:60,view:2,travel:false,speed:1,yaw:0,pitch:0,zoom:1,walk:0};
let D,Q,ctx,fmt,soft,im,world,worldLayout,refLayout,pipes={},sam,cmp,shadow,shadowVP,worldGroup,mirrorGroup,width=1440,ready=false;
const vbuf=[{arrayStride:40,attributes:[0,1,2,3].map(i=>({shaderLocation:i,offset:i*12,format:i===3?'float32':'float32x3'}))}];

function buf(v,use){let b=D.createBuffer({size:v.byteLength||v,usage:use|GPUBufferUsage.COPY_DST});if(v.byteLength)Q.writeBuffer(b,0,v);return b}
function bind(layout,...resources){return D.createBindGroup({layout,entries:resources.map((resource,binding)=>({binding,resource}))})}
function tex(w,h,depth=false){return D.createTexture({size:[w,h],format:depth?'depth24plus':'rgba8unorm',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})}
function perspective(eye,look,fov,ratio,ortho=false){
 const f=unit(sub(look,eye)),r=unit(cross(f,[0,1,0])),u=cross(r,f),a=ortho?fov:Math.tan(fov*PI/360),b=a*ratio,m=new Float32Array(16);
 for(let i=0;i<3;i++){m[4*i]=r[i]/b;m[4*i+1]=u[i]/a;m[4*i+2]=f[i]*(ortho?1/100:110/109.92);m[4*i+3]=ortho?0:f[i]}
 m[12]=-dot(r,eye)/b;m[13]=-dot(u,eye)/a;m[14]=ortho?-dot(f,eye)/100:-(dot(f,eye)+.08)*110/109.92;m[15]=ortho?1:-dot(f,eye);
 return {eye,f,r,u,m,a,b}
}
async function init(){
 if(!navigator.gpu)throw Error('Open this offline file in Chrome with WebGPU and graphics acceleration enabled.');
 const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
 if(!adapter)throw Error('Enable graphics acceleration in Chrome to enter Bellwater.');
 const inf=adapter.info||{};soft=/swiftshader|software|llvmpipe/i.test([inf.architecture,inf.description].join(' '))||inf.isFallbackAdapter;
 D=await adapter.requestDevice();Q=D.queue;ctx=canvas.getContext('webgpu');fmt=navigator.gpu.getPreferredCanvasFormat();
 D.addEventListener('uncapturederror',e=>fail(e.error));D.lost.then(()=>fail(Error('GPU interrupted. Reload to rebuild the crossing.')));
 ctx.configure({device:D,format:fmt,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC,alphaMode:'opaque'});
 sam=D.createSampler({minFilter:'linear',magFilter:'linear'});cmp=D.createSampler({minFilter:'linear',magFilter:'linear',compare:'less-equal'});
 D.pushErrorScope('validation');
 const sh=D.createShaderModule({code:shader}),ps=D.createShaderModule({code:post});
 for(const m of [sh,ps])for(const q of (await m.getCompilationInfo()).messages)if(q.type==='error')throw Error(q.lineNum+' '+q.message);
 const U={buffer:{}},R={buffer:{type:'read-only-storage'}};
 const layout=(...list)=>D.createBindGroupLayout({entries:list.map((v,binding)=>({visibility:3,binding,...v}))});
 worldLayout=layout(U,R,R,{texture:{sampleType:'depth'}},{sampler:{type:'comparison'}});
 refLayout=layout({texture:{}},{sampler:{}});
 const dep=layout(U),shadowU=buf(240,GPUBufferUsage.UNIFORM);

 const c=[0,2,-4];shadowVP=perspective(add(c,mul([-.3487,.4184,-.8387],42)),c,20,1,true).m;
 Q.writeBuffer(shadowU,64,shadowVP);worldGroup=bind(dep,{buffer:shadowU});
 const blend={operation:'add',srcFactor:'one',dstFactor:'one'};
 function pipe(f,layouts,v='vert',m=sh){
  const depth=f==='shadowVS';
  const descriptor={layout:D.createPipelineLayout({bindGroupLayouts:layouts}),vertex:{module:m,entryPoint:v,buffers:v==='full'?[]:vbuf},primitive:{topology:'triangle-list'}};
  if(f!=='main')descriptor.depthStencil={format:'depth24plus',depthWriteEnabled:!['sparkle','horizon'].includes(f),depthCompare:'less-equal',depthBias:depth?2:0,depthBiasSlopeScale:depth?1.65:0};
  if(!depth)descriptor.fragment={module:m,entryPoint:f,targets:[{format:f==='main'?fmt:'rgba8unorm',blend:f==='sparkle'?{color:blend,alpha:blend}:undefined}]};
  pipes[f]=D.createRenderPipeline(descriptor)
 }
 pipe('shadowVS',[dep],'shadowVS');pipe('scene',[worldLayout]);pipe('horizon',[worldLayout],'full');pipe('water',[worldLayout,refLayout]);pipe('sparkle',[worldLayout]);pipe('main',[refLayout],'full',ps);
 const shaderDelta=D.createShaderModule({code:`
 @group(0) @binding(0) var<storage,read> edits:array<vec2u>;
 @group(0) @binding(1) var<storage,read_write> destination:array<u32>;
 @compute @workgroup_size(64) fn applyChanges(@builtin(global_invocation_id) id:vec3u){
   if(id.x<arrayLength(&edits)){let update=edits[id.x];destination[update.x]=update.y;}
 }`});
 pipes.patch=D.createComputePipeline({layout:'auto',compute:{module:shaderDelta,entryPoint:'applyChanges'}});
 pipes.staging=buf(staging.byteLength,GPUBufferUsage.STORAGE);
 const err=await D.popErrorScope();if(err)throw err;
}
function resize(w){
 if(im)im.forEach(x=>{x.u.destroy();x.tex.destroy();x.dep.destroy()});
 const W=canvas.width=width=w,H=canvas.height=w*9/16;
 im=[.5,1].map((k,i)=>{
  const t=tex(W*k,H*k),dep=tex(W*k,H*k,true),cv=t.createView();
  return {tex:t,dep,cv,dv:dep.createView(),finish:bind(refLayout,cv,sam),w:W*k,h:H*k,u:buf(240,GPUBufferUsage.UNIFORM),flip:i?1:-1}
 });
 if(world)link()
}
function link(){for(const v of im)v.bg=bind(worldLayout,{buffer:v.u},{buffer:world.g},{buffer:world.l},shadow,cmp)}
const depth=view=>({view,depthLoadOp:'clear',depthClearValue:1,depthStoreOp:'store'});
function release(w){if(w)for(const a of [w.buf,w.g,w.l,w.depthTexture])a?.destroy()}
function install(w){
 const read=GPUBufferUsage.COPY_SRC;
 w.buf=buf(w.vertices,GPUBufferUsage.VERTEX|read);w.g=buf(w.field,GPUBufferUsage.STORAGE|read);w.l=buf(w.lamp,GPUBufferUsage.STORAGE|read);
 w.depthTexture=tex(2048,2048,true);w.shadow=w.depthTexture.createView();
 useWorld(w);castSun()
}
function useWorld(w){world=w;shadow=w.shadow;state.span=w.plan.span;state.mute=w.mute;link()}
function castSun(){
 const e=D.createCommandEncoder(),p=e.beginRenderPass({colorAttachments:[],depthStencilAttachment:depth(shadow)});
 p.setPipeline(pipes.shadowVS);p.setBindGroup(0,worldGroup);p.setVertexBuffer(0,world.buf);p.draw(world.worldCount);p.end();Q.submit([e.finish()]);
}
function commit(result){
 const t=clock(),{w,s,patch}=result;
 if(s.mode==='rebuild'){release(world);install(w)}
 if(patch){
  const {idx,aura,writes}=patch;
  Q.writeBuffer(w.buf,w.offset*40,w.vertices.subarray(w.offset*10,w.endOffset*10));
  Q.writeBuffer(w.buf,aura*40,w.vertices.subarray(aura*10,(aura+12)*10));
  Q.writeBuffer(w.l,idx*16,w.lamp.subarray(idx*4,idx*4+8));
  if(writes.length){
   Q.writeBuffer(pipes.staging,0,writes);
   const bg=bind(pipes.patch.getBindGroupLayout(0),{buffer:pipes.staging,size:writes.byteLength},{buffer:w.g});
   const e=D.createCommandEncoder(),p=e.beginComputePass();p.setPipeline(pipes.patch);p.setBindGroup(0,bg);
   p.dispatchWorkgroups(ceil(writes.length/128));p.end();Q.submit([e.finish()])
  }
  if(s.shadow)castSun()
 }
 state.mute=w.mute;s.issue=clock()-t;
 return s
}
function view(){
 const {half:h,z0:Z,top}=world.plan,{walk:t,zoom,yaw,pitch}=state;
 let [eye,look,fov]=[
 [[0,1.68,h+2.23],[0,3.64,Z],58],
 [[-6.5,.35,h*.53],[.45,1.54,-2.5],67],
 [[2.94,3.31,h+1.68],[-.58,2.53,-h-1.5],59],
 [[-.97,3.02,Z+5.62],[.31,3.99,Z],48],
 [[-4.2,11.4,h*.33],[0,.35,-1.9],68],
 [[.07,1.38,h+2],[0,2.68,Z],52]
 ][state.view];
 if(state.view===5){
  let z=mix(h+2.8,Z+2.8,t);
  const rise=clamp((-z-h)/3.1,0,1)*1.8;
  eye=[.14*sin(t*8),1.52+max(0,top(z))+rise,z];look=[0,2.86+.8*t,Z]
 }
 const dir=unit(sub(look,eye)),alt=Math.asin(dir[1]),a=Math.atan2(dir[0],-dir[2])+yaw,b=clamp(alt+pitch,-1.5,1.5);
 look=add(eye,[sin(a)*cos(b),sin(b),-cos(a)*cos(b)]);
 return {eye,look,fov:fov*zoom}
}
function render(read=null){
 const {eye,look,fov}=view(),{plan}=world;
 const enc=D.createCommandEncoder();
 for(const v of im){
  const rev=p=>v.flip===1?p:[p[0],2*river-p[1],p[2]],cam=perspective(rev(eye),rev(look),fov,v.w/v.h);
  Q.writeBuffer(v.u,0,new Float32Array([...cam.m,...shadowVP,...cam.eye,v.flip,...cam.r,cam.b,...cam.u,cam.a,...cam.f,0,state.t,state.mode,state.ring,0,state.mute?plan.middle:88,plan.bridge,plan.z0,plan.half,v.w,v.h,0,plan.floorLight]));
  const p=enc.beginRenderPass({colorAttachments:[{view:v.cv,loadOp:'clear',storeOp:'store'}],depthStencilAttachment:depth(v.dv)});
  p.setPipeline(pipes.horizon);p.setBindGroup(0,v.bg);p.draw(3);
  p.setVertexBuffer(0,world.buf);p.setPipeline(pipes.scene);p.draw(world.worldCount);
  if(v.flip===1){p.setPipeline(pipes.water);p.setBindGroup(1,im[0].finish);p.draw(6,1,world.worldCount)}
  p.setPipeline(pipes.sparkle);p.draw(world.count-world.fireStart,1,world.fireStart);p.end()
 }
 const output=ctx.getCurrentTexture(),p=enc.beginRenderPass({colorAttachments:[{view:output.createView(),loadOp:'clear',storeOp:'store'}]});
 p.setPipeline(pipes.main);p.setBindGroup(0,im[1].finish);p.draw(3);p.end();
 if(read)enc.copyTextureToBuffer({texture:output},{buffer:read,bytesPerRow:canvas.width*4},[canvas.width,canvas.height]);
 Q.submit([enc.finish()])
}

// End GPU source
 function close(){
  closed=true
  D?.destroy()
 }
 try{await init();resize(soft?640:1280)}catch(error){close();throw error}
 return {close,show(facts,tick,angle){
   const yaw=(angle-32)*Math.PI/180
   let mode='initiate'
   if(!world){
    const w=manifest(facts.span,facts.shift)
    w.mute=facts.mute
    install(w)
   }else{
    mode=commit(bifrost(world,{...facts,camera:yaw!==state.yaw,clock:tick!==state.t})).mode
   }
   state.yaw=yaw
   state.t=tick
   if(mode!=='hold')render()
   return mode
 }}
}

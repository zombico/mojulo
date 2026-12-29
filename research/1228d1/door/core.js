function shader(v,f){
 let p=gl.createProgram()
 for(let [s,k] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
 let a=gl.createShader(k);gl.shaderSource(a,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(a)
 if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))fail(gl.getShaderInfoLog(a));gl.attachShader(p,a)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))fail(gl.getProgramInfoLog(p));return p
}
const tex=()=>gl.createTexture(),U=(p,n)=>gl.getUniformLocation(p,n),bind=(p,s,i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(U(p,s),i)}
function mip(t){gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D)}
const noise=tex(),atlas=tex(),shadow=tex(),buf=gl.createBuffer()
gl.bindTexture(gl.TEXTURE_2D,noise);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:65536},()=>rand()*256));mip(noise)
function upload(t,c){gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);mip(t)}
function target(){return {fb:gl.createFramebuffer(),tex:tex(),depth:gl.createRenderbuffer()}}
let zScene=tex(),mirror=target(),scene=target(),W,H,lite=false
function resize(){
 let s=min(devicePixelRatio, (lite?900:2048)/innerWidth,(lite?570:1250)/innerHeight)
 W=$('c').width=max(4,floor(innerWidth*s));H=$('c').height=max(4,floor(innerHeight*s))
 for(let a of [mirror,scene]){
 let w=a.w=a===scene?W:W>>1,h=a.h=a===scene?H:H>>1
 gl.bindFramebuffer(gl.FRAMEBUFFER,a.fb);gl.bindTexture(gl.TEXTURE_2D,a.tex)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);mip(a.tex)
 gl.bindRenderbuffer(gl.RENDERBUFFER,a.depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,a.tex,0)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,a.depth)
 if(a==scene){
 gl.bindTexture(gl.TEXTURE_2D,zScene);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,zScene,0)
 }
 }}
resize();addEventListener('resize',resize)
const shadowSize=1024,solar=tex(),sunFB=gl.createFramebuffer()
gl.bindFramebuffer(gl.FRAMEBUFFER,sunFB);gl.bindTexture(gl.TEXTURE_2D,solar)
gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,shadowSize,shadowSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
for(let [p,v] of [[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,p,v)
gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,solar,0)
gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)fail('Depth buffer unavailable')
const film=shader(`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0,1);}`,`
in vec2 uv;out vec4 outColor;uniform sampler2D src,depthMap;uniform vec2 size,solarUV;uniform int phase;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float depth(vec2 u){return .06/(1.0008-texture(depthMap,clamp(u,.001,.999)).r);}
void main(){
 vec3 a=textureLod(src,uv,0.).rgb;
 vec3 halo=vec3(0.);
 float seed=hash(gl_FragCoord.xy),z=depth(uv),occ=0.;
 for(int i=0;i<10;i++){
 float t=(float(i)+seed)*2.39996;vec2 n=vec2(cos(t),sin(t));
 vec2 d=n/size;
 halo+=max(textureLod(src,uv+d*6.,2.74).rgb-.55,0.)*.053+max(textureLod(src,uv+d*22.,4.3).rgb-.445,0.)*.043;
 vec2 q=d*clamp(size.x*.21/z,3.,43.)*(.12+.09*float(i));
 float u=z-depth(uv+q),v=z-depth(uv-q);
 occ+=(smoothstep(.018,.135,u)*(1.-smoothstep(.28,1.2,u))+smoothstep(.018,.135,v)*(1.-smoothstep(.28,1.2,v)))*smoothstep(.005,.12,u+v);
 }
 a*=1.-min(.4,occ*.038);
 a+=halo;
 if(phase!=2&&solarUV.x>0.&&solarUV.x<1.&&solarUV.y>0.&&solarUV.y<1.){
 vec2 q=(uv-solarUV)*vec2(size.x/size.y,1.);
 float s=smoothstep(.88,.993,textureLod(src,solarUV,1.).r)*smoothstep(8.,14.,depth(solarUV));
 vec3 glow=phase==0?vec3(1.,.592,.267):vec3(.7,.87,1.);
 a+=s*glow*(.127*exp(-length(q)*5.)+.175*exp(-abs(q.y)*230.-abs(q.x)*4.)+.12*exp(-length(q)*29.));
 }
 a=pow(max(a-.009,vec3(0)),vec3(1.03))*1.026;
 a*=1.-dot(uv-.5,uv-.5)*.64;
 outColor=vec4(a+(seed-.5)*.011,1.);
}`)

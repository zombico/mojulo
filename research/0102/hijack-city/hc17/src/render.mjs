// A single vertex stream for the whole town. The shadow pass runs on edits only.
export function renderKit(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:false})
 if(!gl)throw Error('WebGL is unavailable. Enable hardware acceleration or try another browser.')
 const shared=`
 precision highp float;
 uniform vec3 eye,side,up,forward;
 uniform float aspect,scale,ortho,night,clock,blueprint;
 const vec3 sun=vec3(-.60,.70,.38);
 vec3 shadow(vec3 p){
   vec3 a=normalize(vec3(.38,0.,.60)),b=normalize(cross(sun,a));
   return vec3(dot(a,p)/62.,dot(b,p)/62.,-dot(sun,p)/120.);
 }
 `
 const vert=shared+`
 attribute vec3 pos,rgb;
 attribute float kind;
 varying vec3 tint,P;
 varying float mode;
 void main(){
   P=pos;mode=kind;tint=rgb;
   if(kind==5.)P.y+=sin(clock*1.5+pos.x*.1)*.13;
   if(blueprint>.5&&kind!=1.)P.y*=.26;
   vec3 q=P-eye;
   float d=dot(q,forward);
   float w=mix(d,1.,ortho);
   gl_Position=vec4(dot(q,side)/(scale*aspect),dot(q,up)/scale,mix(d*1.0003-.24,d/250.-1.,ortho),w);
 }`
 const frag=shared+`
 varying vec3 tint,P;
 varying float mode;
 uniform sampler2D depth;
 float wave(vec2 p){return sin(p.x*1.23+cos(p.y*.94+clock)+clock*.4)*sin(p.y*3.2+clock*1.8+p.x*.3);}
 float hash(vec2 c){return fract(sin(dot(c,vec2(42.74,30.81)))*421.517);}
 void main(){
   vec3 s=shadow(P)*.5+.5,c=tint;
   vec3 ray=normalize(P-eye);
   float dist=length(P-eye);
   float glow=pow(max(0.,dot(ray,normalize(vec3(-.4,.27,-.85)))),5.);
   float shadowed=0.;
   if(blueprint<.5&&mode<.5&&max(abs(s.x-.5),abs(s.y-.5))<.498){
     for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
       vec2 v=texture2D(depth,s.xy+vec2(float(i),float(j))*.00081).rg;
       shadowed+=step(v.x+v.y/255.+.0011,s.z)/9.;
     }
   }
   c*=mix(vec3(1.),vec3(.60,.69,.79),shadowed);
   if(abs(mode-1.)<.3){
     float u=wave(P.xz)+.4*wave(P.zx*.35);
     c=mix(vec3(.075,.46,.55),vec3(.31,.76,.79),.5+.25*u+.14*sin(P.z*.26+P.x*.08));
     float ed=max(abs(P.x)-45.,abs(P.z)-35.);
     c+=.12*exp(-.2*max(ed,0.));
     if(u>1.30||abs(ed-1.5-.4*u)<.11)c+=vec3(.39,.30,.24);
   }
   if(blueprint<.5){
    c=mix(c,c*vec3(.42,.49,.73)+vec3(.015,.016,.052),night);
    if(abs(mode-2.)<.3)c=mix(c,vec3(1.,.71,.30),night);
    if(abs(mode-3.)<.3)c=tint;
    vec3 haze=mix(vec3(1.,.88,.70),vec3(.83,.49,.54),night);
    c=mix(c,haze,smoothstep(44.+80.*step(50.,eye.y),300.,dist)*.81);
    c+=glow*vec3(.14,.08,.015);
   }
   c+=(hash(gl_FragCoord.xy)-.5)*.021;
   gl_FragColor=vec4(c,1.);
 }`
 const sky=shared+`
 varying vec2 v;
 void main(){
   vec3 ray=normalize(forward+scale*(up*v.y+side*v.x*aspect));
   float h=clamp(ray.y*1.85+.10,0.,1.);
   float d=distance(ray,normalize(vec3(-.4,.27,-.85)));
   vec3 low=mix(vec3(1.,.89,.70),vec3(1.,.52,.36),night);
   vec3 high=mix(vec3(.15,.62,.82),vec3(.08,.115,.29),night);
   vec3 c=mix(low,high,sqrt(h));
   c+=vec3(1.,.68,.34)*(.39*exp(-d*5.)+.68*(1.-smoothstep(.064,.068,d)));
   gl_FragColor=vec4(c,1.);
 }`
 function program(a,b){
  const p=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,a],[gl.FRAGMENT_SHADER,b]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(p,shader)
  }
  gl.bindAttribLocation(p,0,'pos');gl.bindAttribLocation(p,1,'rgb');gl.bindAttribLocation(p,2,'kind')
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  return {p,u:Object.fromEntries('eye side up forward aspect scale ortho night clock blueprint'.split(' ').map(k=>[k,gl.getUniformLocation(p,k)]))}
 }
 const world=program(vert,frag),skybox=program('attribute vec3 pos; varying vec2 v; void main(){v=pos.xy;gl_Position=vec4(pos,1.);}',sky)
 const light=program(shared+'attribute vec3 pos; void main(){gl_Position=vec4(shadow(pos),1.);}', 'precision highp float;void main(){float d=gl_FragCoord.z*255.;gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);}')
 const N=Math.min(1024,gl.getParameter(gl.MAX_TEXTURE_SIZE))
 const tex=gl.createTexture(),fb=gl.createFramebuffer(),db=gl.createRenderbuffer()
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST)
 for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE)
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.bindRenderbuffer(gl.RENDERBUFFER,db)
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,N,N)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,db)
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow buffer unavailable.')
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 const buffers={}
 function upload(key,data){
   const b=buffers[key]??={buf:gl.createBuffer()}
   gl.bindBuffer(gl.ARRAY_BUFFER,b.buf)
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),key==='live'?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);b.count=data.length/7
 }
 upload('sky',[-1,-1,1,0,0,0,0,3,-1,1,0,0,0,0,-1,3,1,0,0,0,0])
 function draw(key,prog,cam){
   const b=buffers[key],{p,u}=prog;gl.useProgram(p)
   gl.bindBuffer(gl.ARRAY_BUFFER,b.buf)
   for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,i*12)}
   if(cam)for(const [k,x] of Object.entries(u))if(x!==null){
     if(Array.isArray(cam[k]))gl.uniform3fv(x,cam[k]);else gl.uniform1f(x,cam[k])
   }
   gl.drawArrays(gl.TRIANGLES,0,b.count)
 }
 function rebuild(data){
   upload('world',data);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,N,N)
   gl.enable(gl.DEPTH_TEST);gl.clearColor(1,1,1,1);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
   draw('world',light);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 }
 function frame(cam,live){
   const dpi=Math.min(window.devicePixelRatio||1,1.65,1800/canvas.clientWidth)
   let w=Math.max(1,Math.round(canvas.clientWidth*dpi)),h=Math.max(1,Math.round(canvas.clientHeight*dpi))
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST)
   draw('sky',skybox,cam);gl.enable(gl.DEPTH_TEST)
   draw('world',world,cam);upload('live',live);draw('live',world,cam)
 }
 return {rebuild,frame}
}

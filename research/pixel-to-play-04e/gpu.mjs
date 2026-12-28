// Kurotani WebGL2 adapter. Gas buys optional contact shading, never visibility.
// A page here covers 16x16 screen samples, not a physical harbour patch.
export function pipeline(T,r,adaptiveGas){
 const raw=new T.WebGLRenderTarget(1,1,{type:r.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 raw.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
 const shade=new T.WebGLRenderTarget(1,1,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const U={cinema:{value:0},divider:{value:0},rgb:{value:raw.texture},depthTex:{value:raw.depthTexture},cache:{value:shade.texture},px:{value:new T.Vector2()},band:{value:new T.Vector2()},strength:{value:1}}
 const vert='varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const shared=`varying vec2 uv0;uniform sampler2D depthTex;uniform vec2 px;
 float Z(vec2 uv){return .08/(1.-texture2D(depthTex,uv).r*(1.-.08/550.));}
 `
 const contact=shared+`void main(){
 float d=Z(uv0),sum=0.;vec2 dir=vec2(.93,.36);
 for(int j=0;j<12;j++){dir=mat2(-.737,.676,-.676,-.737)*dir;
 float rad=(float(j)+1.)*clamp(7./d,.45,2.);
 float dz=d-Z(uv0+dir*rad*px);
 sum+=smoothstep(.005,.06,dz)*(1.-smoothstep(.06,.72,dz));}
 gl_FragColor=vec4(1.-.042*sum,fract(d*.07),0.,1.);}`
 // Downsample hot samples separately, retaining HDR luminance.
 const light=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:raw.texture.type})
 U.portrait={value:0};U.soft={value:light.texture};U.inv={value:new T.Vector2()};U.detail={value:1}
 const glowShader=shared+`uniform sampler2D rgb;
 void main(){
 vec3 a=texture2D(rgb,uv0+px*vec2(1.,1.)).rgb;
 a+=texture2D(rgb,uv0+px*vec2(-1.,1.)).rgb;
 a+=texture2D(rgb,uv0+px*vec2(1.,-1.)).rgb;
 a+=texture2D(rgb,uv0-px).rgb;
 a*=.25;
 float m=max(max(a.r,a.g),a.b);
 gl_FragColor=vec4(min(a,vec3(2.))*smoothstep(.35,1.25,m),1.);}`
 const composite=shared+`uniform sampler2D rgb,cache,soft;uniform vec2 band,inv;uniform float strength,detail,portrait,cinema,divider;
 float L(vec3 a){return dot(a,vec3(.21,.71,.08));}
 void main(){
 vec2 q=uv0;float film=cinema*step(divider,q.x);vec3 c=texture2D(rgb,q).rgb;
 if(strength>.0){
 // Filter only high-contrast edges, in their tangent direction.
 vec2 dx=vec2(px.x,0.),dy=vec2(0.,px.y);
 vec3 n=texture2D(rgb,q+dy).rgb,s=texture2D(rgb,q-dy).rgb;
 vec3 e=texture2D(rgb,q+dx).rgb,w=texture2D(rgb,q-dx).rgb;
 vec2 dir=vec2(L(s)-L(n),L(e)-L(w));float k=length(dir);
 if(k>.064&&detail>.25){
 vec2 v=px*.70*dir/k;
 c=mix(c,(texture2D(rgb,q+v).rgb+texture2D(rgb,q-v).rgb)*.5,.54);
 }
 vec3 local=(n+s+e+w)*.25;
 c=max(vec3(0.),c+clamp(c-local,-.028,.028)*.23);
 vec2 ao=texture2D(cache,q).rg;
 float d=Z(q);
 if(q.y>=band.x&&q.y<band.y&&abs(ao.g-fract(d*.07))<.008)c*=ao.r;
 else{
 // Cheap preview of the unrefined areas. Three of the twelve spiral samples.
 float sum=0.;
 vec2 dir=vec2(.93,.36);mat2 turn=mat2(-.737,.676,-.676,-.737);
 dir=turn*turn*dir;
 mat2 jump=turn*turn*turn*turn;
 for(int j=0;j<3;j++){
 float rad=(float(j)*4.+2.)*clamp(7./d,.45,2.);
 float dz=d-Z(q+dir*rad*px);
 sum+=smoothstep(.005,.06,dz)*(1.-smoothstep(.06,.72,dz));
 dir=jump*dir;
 }
 c*=1.-.168*sum;
 }
 // Near portrait lens, gather only distant surfaces to protect the brim.
 float coc=portrait*smoothstep(1.12,1.7,d);
 if(coc>.01){
  vec3 col=c;float mass=1.;
  vec2 p=vec2(.95,.32);
  for(int j=0;j<12;j++){
   vec2 at=q+p*vec2(px.x/px.y,1.)*.021*coc*sqrt((float(j)+.5)/12.);
   float wt=smoothstep(1.05,1.5,Z(at));
   col+=wt*texture2D(rgb,at).rgb;mass+=wt;
   p=mat2(-.737,.676,-.676,-.737)*p;
  }
  c=mix(c,col/mass,coc);
 }
 vec3 glow=texture2D(soft,q).rgb*.23;
 for(int j=0;j<4;j++){
 vec2 v=vec2(j<2?1.:-1.,j==0||j==2?1.:-1.);
 glow+=texture2D(soft,q+inv*v*1.1).rgb*.13;
 if(detail>.25)glow+=texture2D(soft,q+inv*v*3.6).rgb*.0625;
 }
 c+=glow*.27;
 if(film>0.){
  float bg=smoothstep(1.03,1.7,d);
  c*=mix(1.,.19+.27*q.x,bg*portrait);
  c*=1.-.68*dot(q-.5,q-.5);
  c=mix(c,vec3(dot(c,vec3(.22,.71,.07))),.135);
  c+=vec3(.002,.003,.005);
 }
 c*=1.-.32*dot(q-.5,q-.5);
 c*=vec3(1.037,1.018,1.042);
 c=mix(c,vec3(.68)+.32*(1.-exp(-max(vec3(0.),c-.68)/.42)),smoothstep(vec3(.58),vec3(.82),c));
 }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2))
 const mat=src=>new T.ShaderMaterial({uniforms:U,vertexShader:vert,fragmentShader:src,depthTest:false,depthWrite:false})
 const ao=mat(contact),grade=mat(composite),bloom=mat(glowShader)
 let w,h,cols,rows,paid=0,last='',anchor=null,cost=0
 function resize(x,y){
 w=x;h=y;cols=Math.ceil(w/16);rows=Math.ceil(h/16)
 light.setSize(Math.ceil(w/4),Math.ceil(h/4));U.inv.value.set(1/light.width,1/light.height);raw.setSize(w,h);shade.setSize(w,h);U.px.value.set(1/w,1/h);last='';anchor=null
 }
 function draw(scene,camera,on,detail=1,plan,mode="normal",out=null,mark=null){
 const id=camera.matrixWorld.elements.join(','),changed=id!==last
 const eye=camera.position.toArray(),lens={cameraPosition:eye,lookAt:camera.getWorldDirection(new T.Vector3()).add(camera.position).toArray(),horizontalFov:2*Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)*180/Math.PI}
 if(changed)paid=0;U.cinema.value=camera.userData.cinema||0;U.divider.value=camera.userData.divider||0;U.detail.value=detail;U.portrait.value=camera.userData.nearPortrait||0
 let budget=adaptiveGas({reuse:true,n:cols*rows},{reason:changed?'camera':'idle'},!last,anchor,w*h,lens)
 if(changed){if(!anchor||budget===512)anchor={camera:lens};budget=Math.min(detail<.35?160:1024,budget)}
 last=id
 r.info.reset();r.setRenderTarget(raw);if(plan)plan.render(camera,mode);else r.render(scene,camera);if(mark)mark(raw)
 const calls=r.info.render.calls,tri=r.info.render.triangles
 const before=paid
 if(!on)paid=0
 else if(paid<rows){
 paid=Math.min(rows,paid+Math.floor(budget/cols))
 const low=Math.floor((rows-paid)/2)*16,high=Math.min(h,low+paid*16)
 shade.scissor.set(0,low,w,high-low);shade.scissorTest=true
 r.setRenderTarget(shade);quad.material=ao;r.render(quad,cam)
 U.band.value.set(low/h,high/h)
 }
 cost=on&&before<rows?paid*cols:0
 U.strength.value=on?1:0
 if(on){r.setRenderTarget(light);quad.material=bloom;r.render(quad,cam)}
 r.setRenderTarget(out);quad.material=grade;r.render(quad,cam)
 return {calls,tri,cost,paid:paid*cols,total:rows*cols}
 }
 return {resize,draw,dispose(){for(const o of [raw,shade,light,grade,bloom,ao,quad.geometry])o.dispose()}}
}

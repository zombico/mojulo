// Kurotani WebGL2 adapter. Gas buys optional contact shading, never visibility.
// A page here covers 16x16 screen samples, not a physical harbour patch.
export function pipeline(T,r,adaptiveGas){
 const raw=new T.WebGLRenderTarget(1,1,{type:r.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 raw.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
 const shade=new T.WebGLRenderTarget(1,1,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const U={rgb:{value:raw.texture},depthTex:{value:raw.depthTexture},cache:{value:shade.texture},px:{value:new T.Vector2()},band:{value:new T.Vector2()},strength:{value:1}}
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
 const composite=shared+`uniform sampler2D rgb,cache;uniform vec2 band;uniform float strength;
 void main(){vec2 q=uv0;
 vec3 c=texture2D(rgb,q).rgb;vec2 ao=texture2D(cache,q).rg;
 if(q.y>=band.x&&q.y<band.y&&abs(ao.g-fract(Z(q)*.07))<.008)c*=mix(1.,ao.r,strength);
 vec3 glow=vec3(0.);vec2 v=vec2(.5,.866);
 for(int j=0;j<12;j++){v=mat2(-.737,.676,-.676,-.737)*v;
 vec3 a=texture2D(rgb,q+px*v*(1.+float(j)*1.45)).rgb;
 glow+=max(min(a,vec3(2.))-vec3(.48),vec3(0.));}
 c+=glow*.034*strength;
 c*=1.-strength*.33*dot(q-.5,q-.5);
 c=mix(c,c/(.88+.24*c),.42*strength);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2))
 const mat=src=>new T.ShaderMaterial({uniforms:U,vertexShader:vert,fragmentShader:src,depthTest:false,depthWrite:false})
 const ao=mat(contact),grade=mat(composite)
 let w,h,cols,rows,paid=0,last='',anchor=null,cost=0
 function resize(x,y){
 w=x;h=y;cols=Math.ceil(w/16);rows=Math.ceil(h/16)
 raw.setSize(w,h);shade.setSize(w,h);U.px.value.set(1/w,1/h);last='';anchor=null
 }
 function draw(scene,camera,on){
 const id=camera.matrixWorld.elements.join(','),changed=id!==last
 const eye=camera.position.toArray(),lens={cameraPosition:eye,lookAt:camera.getWorldDirection(new T.Vector3()).add(camera.position).toArray(),horizontalFov:2*Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)*180/Math.PI}
 if(changed)paid=0
 let budget=adaptiveGas({reuse:true,n:cols*rows},{reason:changed?'camera':'idle'},!last,anchor,w*h,lens)
 if(changed){if(!anchor||budget===512)anchor={camera:lens};budget=Math.min(1024,budget)}
 last=id
 r.info.reset();r.setRenderTarget(raw);r.render(scene,camera)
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
 r.setRenderTarget(null);quad.material=grade;r.render(quad,cam)
 return {calls,tri,cost,paid:paid*cols,total:rows*cols}
 }
 return {resize,draw}
}

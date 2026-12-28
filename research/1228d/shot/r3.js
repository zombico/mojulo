const r3=(()=>{
 const b=rhino.by.backR,origin=group(b.e),age={value:0}
 origin.position.copy(V(...rhino.mounts.backR.at).sub(b.rest))
 let seed=739,r=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const coords=[],data=[],velocity=[]
 for(let i=0;i<35;i++){
  const a=r()*tau,tilt=r()**2*1.36-.21,s=9+24*r(),d=.097*r()**2
  for(let k=0;k<2+5*r();k++){
   let u=a+.18*(r()-.5),v=tilt+.19*(r()-.5),w=s*(.62+.58*r())
   const start=d+.021*r(),life=.21+.94*r()**2,width=.47+.93*r()**2
   for(let [x,y] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
    coords.push(x,y,i)
    data.push(start,life,width)
    velocity.push(w*cos(u)*cos(v),w*sin(v),w*sin(u)*cos(v))
   }
  }
 }
 let g=buf(coords);attr(g,'launch',data);attr(g,'velocity',velocity)
 const sparks=mesh(g,shader(`
 attribute vec3 launch,velocity;
 varying vec2 uv0;
 varying float heat,weight;
 uniform float age;
 void main(){
  float t=max(0.,age-launch.x);
  float drag=exp(-4.36*t);
  vec3 dir=normalize(velocity);
  vec3 P=velocity*(1.-drag)/4.36+vec3(dir.x*.33,.08-2.35*t*t,dir.z*.33);
  vec3 v=velocity*drag-vec3(0.,4.7*t,0.);
  P.y+=.35*sin(3.14159*pow(min(1.,age/.46),.59));
  vec4 p=modelViewMatrix*vec4(P,1.);
  vec2 travel=(mat3(modelViewMatrix)*v).xy;
  float radius=.114*launch.z;
  vec2 axis=normalize(travel+vec2(.00001));
  float run=min(.026,t)*length(travel);
  p.xy+=axis*(radius*position.y+run*(.5*position.y-.5))+vec2(axis.y,-axis.x)*position.x*radius;
  uv0=position.xy;
  heat=clamp(1.-t/launch.y,0.,1.);
  weight=smoothstep(.0,.008,t)*smoothstep(.0,.41,heat)*(.96+.15*sin(t*36.+position.z));
  gl_Position=projectionMatrix*p;
 }`,`
 varying vec2 uv0;
 varying float heat,weight;
 void main(){
  float x=abs(uv0.x),y=.5+.5*uv0.y;
  float c=1.-smoothstep(.045,.32,x);
  float bloom=pow(1.-min(1.,x),3.);
  vec3 rgb=vec3(.98,.195,.022)*bloom*.54+c*vec3(1.85,.15+.84*heat,.04+.48*heat*heat);
  float tail=smoothstep(.0,.74,y)*(1.-smoothstep(.74,1.,y));
  gl_FragColor=vec4(rgb,weight*tail);
 }`,{transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{age}}),origin)
 sparks.material.forceSinglePass=true
 sparks.frustumCulled=false
 sparks.renderOrder=3
 let p=[],a=[]
 for(let j=0;j<4;j++)for(let i=0;i<=64;i++){
  p.push(-1,i/64,j,1,i/64,j)
  let k=p.length/3-2
  if(i)a.push(k-2,k-1,k,k,k-1,k+1)
 }
 const smoke=mesh(buf(p,a),shader(`
 uniform float age;
 varying vec3 st;
 void main(){
  float h=position.y,j=position.z,x=position.x;
  float r=.135+h*.54;
  float y=h*3.75;
  float f=j*2.61+4.65*y-age*8.5;
  vec3 P=vec3(.219*sin(j*2.47),.035+y,.193*cos(j*2.47));
  P.x+=h*(.52+.37*sin(f*.45)+.17*cos(f*1.43)+.17*j);
  P.z+=h*.53*sin(f*.83);
  vec4 point=modelViewMatrix*vec4(P,1.);
  point.x+=x*r;
  gl_Position=projectionMatrix*point;
  st=position;
 }`,`
 uniform float age;
 uniform sampler2D stone;
 varying vec3 st;
 void main(){
  float h=st.y;
  vec2 uv=vec2(st.x*.078,h*.82-age*.44)+st.z*.37;
  float n=texture2D(stone,uv).r;
  float f=texture2D(stone,uv*vec2(1.9,2.7)).r;
  float w=st.x+.41*(n-.5)+.36*(f-.5);
  float o=1.-smoothstep(.04,.94,abs(w));
  float d=age-h*1.4;
  o*=smoothstep(.08,.31,d)*(1.-smoothstep(.63,1.48,d));
  o*=smoothstep(.0,.06,h)*(1.-smoothstep(.12,1.,h));
  vec3 c=mix(vec3(.57,.56,.65),vec3(.95,.77,.56),n);
  c+=vec3(.86,.19,.013)*exp(-age*2.-h*14.);
  gl_FragColor=vec4(c,o*.42*smoothstep(.17,.75,n*.61+f*.39));
 }`,{transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{...shared,age}}),origin)
 smoke.material.forceSinglePass=true
 smoke.renderOrder=2
 smoke.frustumCulled=false
 return(t,p,q)=>{
  age.value=q;origin.visible=q>0;sparks.visible=q<1.28
 }
})()

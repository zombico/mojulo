const r4=(()=>{
 const b=rhino.by.backR,base=group(b.e),age={value:0}
 base.position.copy(V(...rhino.mounts.backR.at).sub(b.rest))
 let seed=19227,r=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const points=[],start=[],move=[],info=[]
 for(let j=0;j<24;j++){
  const a=j*tau/24,x=cos(a),z=sin(a)
  const speed=4+4*r(),delay=.041+r()*.038
  for(let k=0;k<7;k++){
   const d=.69+.21*r(),h=-2.15+.21*r(),f=a+.21*(r()-.5),s=speed*(.52+.52*r())
   const wait=delay+.075*r(),w=.39+.28*r(),lift=.73+1.84*r(),l=.52+.66*r()
   for(let [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
    points.push(u,v,j*7+k)
    start.push(x*d,h,z*d)
    move.push(cos(f)*s,lift,sin(f)*s)
    info.push(wait,w,l)
   }
  }
 }
 let g=buf(points)
 attr(g,'start',start);attr(g,'move',move);attr(g,'info',info)
 let dust=mesh(g,shader(`
 attribute vec3 start,move,info;
 uniform float age;
 varying vec3 A;
 varying vec3 B;
 void main(){
  float t=max(.0,age-info.x),s=t/info.z,h=position.z;
  float d=1.-exp(-4.1*t);
  vec3 P=start+move*vec3(d*.43,d*.27,d*.43);
  P.y+=.28*sin(3.14159*pow(min(1.,age/.46),.59))+t*t*.64;
  P.x+=t*.55;
  float radius=info.y*(.17+d*.74+t*.56);
  vec4 p=modelViewMatrix*vec4(P,1.);
  p.xy+=position.xy*radius;
  gl_Position=projectionMatrix*p;
  float a=6.*h+t*(2.6*sin(h));
  A=vec3(mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy,h);
  B=vec3(smoothstep(.0,.074,t)*(1.-smoothstep(.09,1.,s)),position.y,move.x*.1);
 }`,`
 varying vec3 A,B;
 uniform float age;
 uniform sampler2D stone;
 void main(){
  vec2 u=A.xy*.16+A.z*.3181;
  float n=texture2D(stone,u+age*.089).r;
  float f=texture2D(stone,u*2.31-age*.11).r;
  float o=1.-smoothstep(.09,1.,length(A.xy)+(.52-n)*.62);
  o*=B.x*.188*smoothstep(.17,.64,n*.65+f*.35);
  vec3 rgb=mix(vec3(.25,.226,.26),vec3(.86,.72,.575),clamp(.42+B.y*.32+B.z*.35+(n-.5)*.65,.0,1.));
  rgb+=vec3(.98,.46,.14)*exp(-age*8.);
  gl_FragColor=vec4(rgb,o);
 }`,{transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{...shared,age}}),base)
 dust.material.forceSinglePass=true
 dust.renderOrder=1
 dust.frustumCulled=false
 return(t,p,q)=>{
   base.visible=q>.04&&q<1.36
   age.value=q
 }
})()

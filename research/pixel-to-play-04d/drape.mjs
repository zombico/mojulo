// Scarf in metres in the spine's rest frame. One draw, including both tails.
export function drape(T,pivot,flint){
 const {sin:S,cos:C,PI}=Math,tau=2*PI
 const pos=[],normal=[],chart=[],idx=[]
 const V=(x,y,z)=>new T.Vector3(x,y,z)
 function patch(n,m,part,f){
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   let u=i/n,v=j/m,k=pos.length/3
   pos.push(...f(u,v).sub(pivot.o).toArray())
   let a=f(u+.0005,v).sub(f(u-.0005,v)),b=f(u,v+.0005).sub(f(u,v-.0005))
   normal.push(...a.cross(b).normalize().toArray())
   chart.push(u,v,part)
   if(j<m&&i<n)idx.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
  }
 }
 // Shoulder support widens below the neck. Sag deepest on the front span.
 patch(56,23,0,(u,v)=>{
  let a=tau*(u-.5),x=S(a),z=C(a),w=S(v*PI)
  let y=1.427+.144*v+.032*x+.033*x*x-.026*z+.025*x*(1-2*v)+.009*S(3*a+v*4)+.055*flint+v*(.018-.057*flint)
  let phase=v*2.65+.61*x*(1.5-v)+.21*C(a*2+v*6)+.105*S(3*a+4*v)+.09*C(5*a-3*v)+flint*.12
  let ridge=.014*S(tau*phase)+.004*S(2*tau*phase-.78)
  let r=.105+.09*(1-v)+.012*flint+.024*w+ridge*(.64+.32*z+.16*S(2*a))
  r+=.006*S(4*a+3*v)-.024*v**12-.012*(1-v)**10
  return V(x*(r+.021+.016*(1-v)-.019*flint),y,z*r+.006)
 })
 for(let j=0;j<2;j++)patch(32,11,1+j,(u,v)=>{
  let d=v-.5,t=u*(1-.12*j),width=.089+.079*S(PI*u)
  let tip=u**9*(.11*v+.016*S(18*v+2*j)+.012*S(37*v))
  return V(-.1-t*(flint?1.04:.96)+tip,1.501+.045*flint+.027*j-.065*S(6*t)-(.24-.19*j)*t*t+width*d+.016*S(9*t+4*v+j),-.021-.16*t-.055*j+.032*S(10*t+v+j)+.014*S(9*v+6*t))
 })
 const geo=new T.BufferGeometry()
 for(let [name,data] of Object.entries({position:pos,normal,chart}))geo.setAttribute(name,new T.Float32BufferAttribute(data,3))
 geo.setIndex(idx)
 const uniforms={clock:{value:0},wet:{value:1},flash:{value:0},pose:{value:0},dye:{value:flint?1:0}}
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader:`
 attribute vec3 chart;
 varying vec3 n,p,q;
 uniform float clock,wet,pose;
 void main(){
  q=chart;vec3 a=position;
  if(chart.z>.5){
   float u=q.x,t=clock*3.3-u*8.+q.z*.75+q.y*.45;
   float release=smoothstep(0.,.9,u)*(1.-wet*.38);
   a.y+=release*(.084*sin(t)+.018*sin(2.3*t+q.y*2.)-.096*wet-.043*pose);
   a.z+=release*(.093*cos(t*.92)+.018*sin(12.*q.y+2.*t));
  }
  n=mat3(modelMatrix)*normal;p=(modelMatrix*vec4(a,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,fragmentShader:`
 varying vec3 n,p,q;
 uniform float wet,flash,dye;
 float thread(float x){return sin(x*6.283185)*(1.-smoothstep(.16,.56,fwidth(x)));}
 void main(){
  vec3 V=normalize(cameraPosition-p),N=normalize(n);
  if(dot(N,V)<0.)N=-N;
  if(q.z>.5)N=normalize(mix(N,normalize(cross(dFdx(p),dFdy(p))),.32));
  float x=q.x,y=q.y,edge=min(y,1.-y);
  float a=6.283185*(x-.5);
  float phase=y*2.65+.61*sin(a)*(1.5-y)+.21*cos(a*2.+y*6.)+.105*sin(3.*a+4.*y)+.09*cos(5.*a-3.*y)+dye*.12;
  float valley=q.z<.5?pow(.5-.5*sin(phase*6.283185),3.):.16;
  float stitch=1.-smoothstep(.002,.008+fwidth(y),abs(edge-.034));
  float weave=thread(x*402.+.34*sin(y*12.))*thread(y*98.+.18*sin(a*4.));
  float crease=sin(a*12.+y*19.+2.*sin(6.*a+17.*y))*sin(phase*6.283+1.6);
  float grain=.42*thread(126.*x+3.*sin(y*4.))+.38*thread(56.*y+sin(31.*x));
  vec3 key=normalize(vec3(.65,.88,.51));
  float k=clamp(.48+.52*dot(N,key),0.,1.);
  float rim=pow(1.-abs(dot(N,V)),3.);
  float l=pow(max(0.,dot(N,normalize(vec3(-.9,.44,-.32)))),3.);
  float r=pow(max(0.,dot(N,normalize(vec3(.9,.48,-.2)))),3.);
  vec3 color=mix(vec3(.48,.018,.012),vec3(.61,.028,.009),dye);
  float ao=(1.-.72*valley)*(.83+.17*smoothstep(.0,.14,edge));
  color*=.165+1.22*k*k;
  color+=vec3(.04,.008,.007)*rim+vec3(.34,.104,.023)*r+vec3(.065,.115,.26)*l;
  color+=vec3(.13,.055,.026)*stitch*(.52+.48*thread(x*170.));
  color*=ao*(1.+.19*weave+.075*grain+.115*crease)*(1.-.24*wet);
  color+=vec3(.073,.038,.026)*wet*pow(max(0.,dot(N,normalize(V+key))),24.)+flash*.29;
  gl_FragColor=vec4(color,1.);
 }`})
 const mesh=new T.Mesh(geo,material);pivot.add(mesh)
 return(t,pose,flash,wet)=>{for(const [k,v] of Object.entries({clock:t,pose,flash,wet}))uniforms[k].value=v}
}

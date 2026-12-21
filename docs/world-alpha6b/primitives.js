// Metres east, height, north. GPU coordinates use negative Z for north.
const {sin,cos,abs,max,min,PI,sqrt,exp,hypot,floor,pow}=Math
const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1.5,.06,5000)
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(1536,1024);document.body.append(renderer.domElement)
let seed=5949
const rand=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),mix=(a,b,t)=>add(a,mul(sub(b,a),t)),unit=a=>mul(a,1/(hypot(...a)||1)),cross=([x,y,z],[X,Y,Z])=>[y*Z-z*Y,z*X-x*Z,x*Y-y*X],up=(p,h)=>[p[0],p[1]+h,p[2]]
const rgb=c=>Array.isArray(c)?c:[c>>16&255,c>>8&255,c&255],tone=(c,t)=>mul(rgb(c),t)
function curve(keys,x){
 for(let i=1;i<keys.length;i++){const [l,a]=keys[i-1],[r,b]=keys[i];if(x<=r||i===keys.length-1)return a+(b-a)*(x-l)/(r-l)}
}
let pos=[],cols=[],types=[],role=0
const tri=(a,b,c,col)=>{
 const [r,g,v]=rgb(col)
 for(const p of [a,b,c]){pos.push(p[0],p[1],-p[2]);cols.push(r/255,g/255,v/255);types.push(role)}
}
function quad(a,b,c,d,t){tri(a,b,c,t);tri(a,c,d,t)}
function band(p,q,c){
 for(let i=0;i<4;i++){const j=(i+1)%4;quad(p[i],p[j],q[j],q[i],tone(c,[.82,.63,1,.72][i]))}
 quad(...q,c);quad(...p,tone(c,.55))
}
function box([x,y,z],w,h,l,c,k=0){
 const r=b=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+(u*w+k*v*l)/2,y+b,z+v*l/2])
 band(r(-h/2),r(h/2),c)
}
function beam(a,b,w,c,h=w){
 const f=unit(sub(b,a)),r=mul(unit(cross(f,abs(f[1])>.98?[0,0,1]:[0,1,0])),w/2),v=mul(unit(cross(f,r)),h/2)
 const end=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>add(p,add(mul(r,i),mul(v,j))))
 band(end(a),end(b),c)
}
function cone(p,r,h,c,n=7){
 for(let i=0;i<n;i++){
  const foot=j=>add(p,[r*cos(j*PI*2/n),0,r*sin(j*PI*2/n)])
  tri(foot(i),foot(i+1),up(p,h),tone(c,.82+.2*sin(i*4)))
 }
}
const halos=[]
function glow(p,c,w,opacity=.6){halos.push([p,c,w,opacity])}
function fir(x,y,d,h,col){
 box([x,y+h*.33,d],h*.028,h*.7,h*.028,col)
 for(let j=0;j<8;j++){
  let f=j/8
  cone([x,y+h*(.16+f*.77),d],h*(1-f)*rand(.14,.23),h*(.3-f*.16),tone(col,rand(.85,1.14)))
 }
}
function finish(){
 const geo=new T.BufferGeometry()
 for(const [name,arr,n] of [['position',pos,3],['pigment',cols,3],['zone',types,1]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,n))
 const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
 attribute vec3 pigment;attribute float zone;varying vec3 v,p;varying float z;
 void main(){v=pigment;p=vec3(position.xy,-position.z);z=zone;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 varying vec3 v,p;varying float z;
 float hash(vec3 a){a=fract(a*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float n(vec3 a){vec3 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);vec2 b=vec2(0,1);
 return mix(mix(mix(hash(i),hash(i+b.yxx),f.x),mix(hash(i+b.xyx),hash(i+b.yyx),f.x),f.y),
 mix(mix(hash(i+b.xxy),hash(i+b.yxy),f.x),mix(hash(i+b.xyy),hash(i+b.yyy),f.x),f.y),f.z);}
 float pool(vec3 r){return exp(-dot(r,r));}
 void main(){
 vec3 c=v;
 if(z<.5){
 float grain=n(p*6.)*.38+n(p*31.)*.35+n(p*85.)*.27;
 c*=.52+.70*grain;
 if(p.y<.08)c*=1.-.65*pool((p-vec3(-4.,0.,9.))/vec3(.69,.4,1.69));
 float lit=1.21*pool((p-vec3(-3.35,.5,10.05))/vec3(1.46,1.25,1.99))+
 1.03*pool((p-vec3(-4.57,0.,19.1))/vec3(1.75,2.25,3.7))+
 1.12*pool((p-vec3(-5.36,2.21,11.))/vec3(.8,1.56,2.13))+.95*pool((p-vec3(-3.56,3.18,11.))/vec3(1.59,.97,1.35))+
 .85*pool((p-vec3(3.3,-.7,13.))/vec3(1.5,2.6,1.68));
 c+=vec3(1.02,.50,.123)*lit*(.48+grain)*(.06+1.68*c.r);
 c=mix(c,vec3(.26,.30,.43),smoothstep(14.,80.,length(p))*.57);
 }else if(z<1.5){
 float m=n(p*.11)*.32+n(p*vec3(.06,.23,.1))*.32+n(p*.032)*.36;
 c*=.74+.41*m;
 if(c.r<.58) c=mix(c,vec3(.30,.34,.52),.18);
 c+=vec3(.068,.065,.08)*smoothstep(.50,.72,n(p*vec3(.021,.15,.032)))*smoothstep(200.,420.,p.z);
 }else if(v.r>.75){
 c+=vec3(.18,.10,.025)*(n(p*12.)-.45);
 } gl_FragColor=vec4(c,1.);
 }`})
 scene.add(new T.Mesh(geo,mat));pos=[];cols=[];types=[]
 const tex=document.createElement('canvas');tex.width=tex.height=96
 const brush=tex.getContext('2d'),g=brush.createRadialGradient(48,48,0,48,48,48)
 for(const [r,a] of [[0,1],[.13,.68],[.39,.23],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
 brush.fillStyle=g;brush.fillRect(0,0,96,96)
 const map=new T.CanvasTexture(tex)
 for(const [[x,y,d],color,w,opacity] of halos){
  const obj=new T.Sprite(new T.SpriteMaterial({map,color,opacity,blending:T.AdditiveBlending,depthWrite:false}))
  obj.scale.set(w,w,1);obj.position.set(x,y,-d);scene.add(obj)
 }
}

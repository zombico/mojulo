// A small ring of cosmetic impressions in the metre field. Stamps are emitted
// on load, never for jets. A seek, a new run or a new browser clears this cache.
function makeTreads(){
 const cap=28,n=9,verts=n*n,idx=[]
 for(let i=0;i<cap;i++)for(let j=1;j<n;j++)for(let k=1;k<n;k++){
   const q=i*verts+j*n+k
   idx.push(q-n-1,q-1,q-n,q-n,q-1,q)
 }
 const pos=new Float32Array(cap*verts*3),chart=new Float32Array(pos.length)
 const geometry=buf(pos,idx);attr(geometry,'track',chart)
 const p=geometry.attributes.position,a=geometry.attributes.track
 const material=shader(`attribute vec3 track;varying vec3 trail;varying vec3 rock;
  void main(){rock=position;trail=track;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  `uniform sampler2D stone;uniform float clock;varying vec3 trail;varying vec3 rock;
  void main(){
    vec2 q=trail.xy;
    float r=texture2D(stone,rock.xz*.338).r-.51;
    float b=abs(q.x)-.721+.089*r;
    float tip=abs(q.y-.061)-1.195+.092*r;
    float edge=max(b,tip)+.037*max(0.,abs(q.y)*4.-3.1);
    float lip=(1.-smoothstep(.045,.15,abs(edge-.073)))*step(.0,edge);
    float ribs=abs(fract((q.y-.13*abs(q.x))/.267)-.5);
    float groove=(1.-smoothstep(.21,.35,ribs))*(.43+.57*smoothstep(.36,.54,abs(q.x)));
    float mark=(1.-smoothstep(-.075,.057,edge))*(.256+.43*groove);
    float faded=1.-smoothstep(5.,11.,clock-trail.z);
    float opacity=clamp((lip*.24+mark)*faded*(.812+.96*r),0.,.75);
    gl_FragColor=vec4(mix(vec3(.094,.052,.052),vec3(.88,.548,.267),lip),opacity);
  }`,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 material.name="track"
 const page=mesh(geometry,material);page.frustumCulled=false;page.renderOrder=-2
 let cursor=0,count=0,prior=-10,sequence=null
 const last=Array(6)
 function put(f,scale,t){
   const x=floor(f.x)-4,z=floor(f.z)-4
   const cs=cos(f.yaw)/scale,sn=sin(f.yaw)/scale
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const k=verts*cursor+n*i+j,X=x+j,Z=z+i
    p.setXYZ(k,X,ground(X,Z)+.005,Z)
    a.setXYZ(k,(X-f.x)*cs-(Z-f.z)*sn,-(X-f.x)*sn-(Z-f.z)*cs,t)
   }
   cursor=(cursor+1)%cap;count=min(cap,count+1)
   p.needsUpdate=a.needsUpdate=true
 }
 return function(t,cut,actors){
   const kind=typeof cut==='number'?'film':cut
   if(t<prior||t-prior>.38||kind!==sequence){count=cursor=0;last.fill(null)}
   sequence=kind;prior=t
   for(const m of actors){
    for(const [i,f] of m.state.soles.entries()){
     const slot=m.id*2+i,o=last[slot]
     if(f.weight<.82||m.state.blast>.04)continue
     if(f.x<-124||f.x>123||f.z<-220||f.z>315)continue
     if(!o||hypot(o.x-f.x,o.z-f.z)>.86*m.scale||m.state.brace>.98&&o.brace<.98){
       put(f,m.scale,t)
       last[slot]={...f,brace:m.state.brace}
     }
    }
   }
   geometry.setDrawRange(0,count*(n-1)*(n-1)*6);page.visible=count>0
   return count
 }
}
const footfalls=makeTreads()

// Small fragments occur in families on the same soil, at centimetre to decimetre
// scale. A local seed keeps the other scenery and flight deterministic.
function scatter(){
 let s=78657
 const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
 const stone=shader(`attribute vec3 tint;varying vec3 P,N,K;
  void main(){P=position;N=normal;K=tint;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
  haze+sun.library+`varying vec3 P,N,K;uniform sampler2D land;
   void main(){
    float key=clamp(dot(normalize(N),normalize(vec3(-1.,1.03,-.33))),0.,1.);
    vec3 directFraction=vec3(1.);
    vec3 c=texture2D(land,P.xz/3072.+.5).rgb*K*(vec3(.383,.427,.514)+vec3(.705,.58,.462)*key);
    if(lightMode>.5){
     vec3 n=normalize(N);
     vec3 base=mineral(texture2D(ore,P.xz/3072.+.5).rgb)*K;
     vec3 direct=keyRgb*ridgeSun(P,n)*max(dot(n,keyDir),0.);
     vec3 total=indirect(n,base)*.68+direct+workLights(P,n,1.);
     directFraction=direct/max(vec3(.001),total);
     c=base*total;
    }
    gl_FragColor=vec4(haze(c*grounded(P,N,directFraction),P),1.);
   }`)
 stone.name="gravel"
 const chips=[]
 for(let b=0;b<14;b++){
  const a=makeParts()
  for(let j=0;j<146;j++){
   const X=rand()*166-83,Z=b*36-177+rand()*36,k=.059+.212*rand()**4
   for(let i=0;i<7;i++){
    const x=X+sin(i*12.87)*rand()*i*.67,z=Z+cos(i*7.41)*rand()*i*.62
    const r=k*(.35+.68*rand())*(1-.086*i)
    const y=ground(x,z)
    a.add(peb,[x,y-.059*r,z],[r*1.51,r*(.39+.52*rand()),r],i%3?0xcdbcb0:0x90827d,[rand(),rand()*6,rand()*.42])
    if(r>.115)foot(x+.45*r,z+.19*r,1.44*r,1.29)
   }
  }
  const m=mesh(a.bake(),stone);m.geometry.computeBoundingBox()
  chips.push(m)
 }
 shadowMap.needsUpdate=true
 return function(){
  for(const m of chips)m.visible=m.geometry.boundingBox.distanceToPoint(cam.position)<72
 }
}
const nearSoil=scatter()

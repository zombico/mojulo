const r2=(()=>{
 const b=rhino.by.backR,root=group(b.e),bed=group(root)
 root.position.copy(V(...rhino.mounts.backR.at).sub(b.rest))
 const heat={value:0},mat=shader(`
 attribute vec3 paint;
 attribute float key;
 varying vec3 A,N,P,C;
 varying float K;
 void main(){
  A=position;C=paint;K=key;
  N=normalize(mat3(modelMatrix)*normal);
  P=(modelMatrix*vec4(A,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,`
 varying vec3 A,N,P,C;
 varying float K;
 uniform sampler2D stone;
 uniform float heat;
 uniform vec4 hotspot;
 uniform vec3 keyDir;
 void main(){
  vec3 e=normalize(cameraPosition-P),n=normalize(N);
  float u=atan(A.z,A.x),y=A.y;
  vec2 uv=vec2(u*.319,y);
  float f=texture2D(stone,uv*vec2(.75,4.)).r;
  float g=texture2D(stone,uv*vec2(2.,.35)).r;
  float d=max(0.,dot(n,e)),edge=pow(1.-d,3.);
  vec3 c=C;
  if(abs(K-1.)<.15&&fract(u*2.228+2.23*y)<.47)c=vec3(.047,.046,.059);
  c*=clamp(.3+.96*f+.6*g,.41,1.4);
  c=mix(c,vec3(.84,.78,.72),smoothstep(.68,.8,g*.67+f*.33));
  float warm=max(0.,dot(n,keyDir)),r=reflect(-e,n).y;
  vec3 sky=mix(vec3(.57,.31,.23),vec3(.53,.66,.91),smoothstep(-.4,.28,r));
  float shine=pow(abs(sin(u+.61)),24.);
  vec3 col=c*(vec3(.4,.41,.5)+vec3(.8,.58,.4)*warm);
  col+=sky*(.37*edge+.086*shine+pow(abs(r),12.)*.22)*min(1.,c.b*8.);
  col+=vec3(1.,.49,.21)*hotspot.w*(.82+max(0.,n.y));
  col+=heat*vec3(1.,.186,.028)*((K>1.5?1.56:.0)+exp(5.*y)*(.26+.55*f));
  gl_FragColor=vec4(col,1.);
 }`,{uniforms:{...shared,heat}})
 const iron=0x534f57,black=0x181620,nickel=0xc5c0b6,amber=0xf19927,red=0xa02c36
 let pos=[],paint=[],keys=[]
 function finish(o){
  const a=buf(pos)
  attr(a,'paint',paint);attr(a,'key',keys,1)
  a.computeVertexNormals()
  mesh(a,mat,o).layers.enable(4)
  pos=[];paint=[];keys=[]
 }
 function lathe(curve,x=0,z=0,n=24,start=0,span=tau){
  let prev
  for(let [y,r,c,k=0] of curve){
   let row=[]
   for(let j=0;j<=n;j++){
    let a=start+span*j/n
    row.push([x+r*cos(a),y,z+r*sin(a)])
    if(!j||!prev)continue
    for(let p of [prev[j-1],row[j-1],row[j],prev[j-1],row[j],prev[j]]){
     pos.push(...p);paint.push(...col(c).toArray());keys.push(k)
    }
   }
   prev=row
  }
 }
 lathe([[-1.43,.517],[-.68,.487,nickel],[-.64,.501,iron],[-.54,.522,black],[-.24,.522,black,2],[-.21,.56,nickel],[-.15,.56,iron],[-.117,.509,black,2],[-.098,.549,nickel],[-.033,.549,black],[-.005,.489,nickel],[.002,.371,iron,2]])
 for(let j=0;j<12;j++){
  const a=j*tau/12
  lathe([[-.6,.509],[-.572,.589,iron],[-.303,.589,iron],[-.274,.51,nickel]],0,0,2,a,a+.374)
 }
 lathe([[-.87,.478],[-.831,.51,black],[-.799,.509,black],[-.783,.471,nickel]])
 for(let i of [-1,1]){
  lathe([[-1.91,.072],[-.88,.072,nickel],[-.88,.129,black],[-.73,.129,red],[-.69,.094,nickel],[-.69,0,black]],i*.558,-.123,8)
 }
 finish(root)
 lathe([[-2.76,.62],[-1.89,.66,iron],[-1.85,.707,nickel],[-1.78,.707,black],[-1.74,.668,iron],[-1.54,.668,red],[-1.51,.681,black],[-1.27,.681,amber,1],[-1.245,.68,black],[-1.224,.625,nickel],[-1.18,.625,iron],[-1.18,.496,black]],0,0,16)
 for(let j=0;j<3;j++){
  const y=-2.4+j*.156
  lathe([[y,.653],[y+.027,.71,black],[y+.085,.71,iron],[y+.107,.643,nickel]],0,0,16)
 }
 for(let i of [-1,1]){
  lathe([[-2.66,.113],[-1.54,.162,iron],[-1.48,.169,nickel],[-1.42,.169,black],[-1.39,.113,iron],[-1.39,0,black]],i*.579,-.123,10)
 }
 finish(bed)
 return(t,p,q)=>{
  heat.value=q<0?0:1.48*exp(-q*2.6)
  bed.position.y=q<0?0:.301*sin(PI*clamp(q/.46)**.59)
 }
})()

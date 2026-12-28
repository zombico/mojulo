// A near pass for the Vanguard cab. Its projection is independent of
// the exterior field of view. Incoming sunlight stays in world space.
function vanguardCab(){
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(360/PI*Math.atan(.5),1,.08,8)
 const key={value:V()},splash={value:0},load={value:0}
 const finish=shader(`
  varying vec3 P,N,C;varying float M;
  attribute vec3 tint;attribute float mat;
  void main(){
   P=position;C=tint;M=mat;
   N=normalize(mat3(modelMatrix)*normal);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
  }`,daylight.library+`
  varying vec3 P,N,C;varying float M;
  uniform vec3 sunEye,cockpitAt;
  uniform float flood,power;
  uniform sampler2D stone;
  void main(){
   vec3 n=normalize(N),v=normalize(-P);
   vec2 uv=(P.xy+P.z*vec2(.538,.67));
   float grit=texture2D(stone,uv*1.73).r;
   float nick=smoothstep(.647,.81,texture2D(stone,uv*vec2(4.21,1.06)).r);
   float beam=ridgeSun(cockpitAt,vec3(0.,1.,0.));
   float face=beam*max(dot(n,sunEye),0.);
   float rim=pow(clamp(1.-dot(n,v),0.,1.),4.);
   float gap=clamp(1.8*abs(P.x)+P.y*1.2,0.,1.);
   float top=clamp(n.y*.5+.5,0.,1.);
   float light=face*(.42+.58*gap);
   vec3 colour=C*clamp(1.+(grit-.5)*2.04,.53,1.52);
   float alloy=1.-step(.4,abs(M-1.));
   colour=mix(colour,vec3(.356,.31,.26),nick*.52);
   vec3 c=colour*(vec3(.21,.28,.42)+vec3(.42,.56,.7)*top+vec3(1.03,.74,.49)*light);
   if(lightMode>.5)c=colour*(softRgb*(.41+top*.87)+keyRgb*light);
   float spec=beam*pow(max(dot(n,normalize(sunEye+v)),0.),36.);
   c+=(spec*.47+rim*.086)*vec3(1.,.821,.596);
   c+=alloy*(.06+.196*top)*vec3(.67,.74,.88);
   c+=.035*top*vec3(.512,.692,.989);
   c+=vec3(.18,.6,.963)*power*(.03+.064*top)*clamp(-P.y*2.,0.,1.);
   c+=flood*(vec3(.082,.358,.55)*top+vec3(.014,.041,.115))*clamp(-P.y*2.,0.,1.);
   if(abs(M-3.)<.4)c=C*1.25;
   gl_FragColor=vec4(c,1.);
  }`,{uniforms:{...daylight.u,stone:shared.stone,sunEye:key,cockpitAt:{value:cam.position},flood:splash,power:load}})
 finish.name="cockpit"
 let shell,A
 const metal=0x212937,rubber=0x080c13,ink=0x101826,ash=0x394556,titanium=0x8e908b
 const orange=0xd67618,ivory=0xc1b599,cyan=0x48cde1
 function fit(ratio){
  if(shell){scene.remove(shell);shell.geometry.dispose()}
  A=ratio;eye.aspect=A;eye.updateProjectionMatrix()
  const set=makeParts()
  // Supply positions on the windshield and actual depth in metres. Thickness
  // is perpendicular to the projected rail, even on the two sloping pillars.
  function point([x,y,d]){return V(x*d,(.5-y)*d,-d)}
  function rail(a,b,w,h,c,mat=0,round=false){
   const l=point(a),r=point(b),along=r.clone().sub(l),L=along.length()
   if(!L)return
   const vertical=along.normalize(),lateral=vertical.clone().cross(V(0,0,1)).normalize()
   const rot=new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(lateral,vertical,lateral.clone().cross(vertical)))
   set.add(round?cyl:box,l.lerp(r,.5).toArray(),[w,L,h],c,[rot.x,rot.y,rot.z],mat)
  }
  function tile(x,y,d,w,h,k,col,mat=0,roll=0,pitch=0){
   set.box(point([x,y,d]).toArray(),[w*d,h*d,k],col,[pitch,0,roll],mat)
  }
  function stud(x,y,d,r){
   const p=point([x,y,d])
   set.cyl(p.toArray(),[r*2.88,.013,r*2.88],rubber,[PI*.5,0,0])
   p.z+=.008
   set.cyl(p.toArray(),[r*1.92,.013,r*1.92],titanium,[PI*.5,0,0],1)
   p.z+=.007
   set.cyl(p.toArray(),[r*.88,.011,r*.88],ink,[PI*.5,0,0])
  }
  const W=A*.5
  for(const s of [-1,1]){
   // A small side window between the two hoops. Orange safety catches use
   // the same enamel as the Vanguard's forearm.
   function edge(m,y,d){return [s*(W-m),y,d]}
   function arc(start,end,w,depth,c,m=0){rail(edge(...start),edge(...end),w,depth,c,m)}
   arc([.010,.855,1.01],[.109,.152,1.395],.114,.115,rubber)
   arc([.013,.838,1.008],[.113,.131,1.364],.085,.096,metal)
   arc([.047,.838,1.05],[.144,.139,1.42],.014,.056,ash)
   arc([.035,.838,1.02],[.132,.143,1.358],.012,.026,ink)
   arc([-.097,.83,.721],[.025,.106,1.04],.078,.117,ink)
   arc([.092,.155,1.304],[.315,-.047,1.109],.116,.133,rubber)
   arc([.101,.156,1.27],[.328,-.046,1.062],.089,.101,metal)
   arc([.102,.198,1.264],[.346,-.017,1.101],.018,.032,ash)
   arc([.101,.158,1.214],[.316,-.032,1.059],.021,.036,rubber)
   arc([.13,.029,.921],[.003,.218,1.108],.068,.078,metal)
   for(let i=0;i<3;i++){
    const y=.265+i*.197,m=.096-(y-.25)*.14,d=1.236-i*.084
    tile(s*(W-m),y,d,.071,.048,.059,ink,0,s*.14)
    tile(s*(W-m),y-.001,d-.026,.048,.036,.027,i===0?orange:ash,0,s*.14)
    stud(s*(W-m),y,d-.05,.007)
   }
   arc([.073,.389,1.179],[.092,.24,1.212],.007,.016,orange)
   arc([.079,.356,1.177],[.087,.282,1.213],.005,.01,ivory,3)
   for(let j=0;j<2;j++){
    let m=.059+j*.013
    rail(edge(m,.23,1.26),edge(m-.044,.491,1.113),.013,.015,ink,0,true)
    rail(edge(m-.044,.491,1.113),edge(-.037,.729,.991),.012,.014,ash,0,true)
   }
   // Roof hinges and upper canopy edge.
   tile(s*(W-.122),.149,1.206,.112,.092,.114,metal,0,-s*.53)
   tile(s*(W-.119),.148,1.146,.086,.052,.046,rubber,0,-s*.53)
   tile(s*(W-.114),.148,1.112,.066,.031,.028,orange,0,-s*.53)
   stud(s*(W-.136),.132,1.093,.008)
   tile(s*(W-.122),.206,1.188,.037,.007,.013,cyan,3,s*.13)
   for(let i=0;i<4;i++){
    arc([.154+i*.019,.095-i*.016,1.194-i*.009],[.186+i*.019,.131-i*.016,1.19-i*.009],.009,.017,ash,1)
   }
   // Side sills, grip, spine and demister vents.
   arc([-.093,.629,.75],[.342,.912,1.226],.116,.192,metal)
   arc([-.059,.606,.782],[.358,.875,1.279],.034,.055,rubber)
   arc([-.037,.643,.763],[.278,.843,1.091],.031,.058,ash)
   arc([-.021,.74,.879],[.328,.944,1.137],.163,.134,ink)
   arc([.026,.689,.828],[.134,.757,.945],.057,.083,orange)
   for(let k=0;k<3;k++){
    arc([.046+.021*k,.684+.014*k,.817+.023*k],[.036+.021*k,.732+.013*k,.831+.023*k],.01,.035,ink)
   }
   for(let j=0;j<7;j++){
    let a=.148+j*.018,y=.791+j*.011,d=.956+j*.019
    tile(s*(W-a),y,d,.011,.034,.022,rubber,0,-s*.64)
   }
   tile(s*(W-.114),.891,.867,.369,.161,.127,metal,0,-s*.23)
   tile(s*(W-.155),.882,.796,.192,.126,.053,ink,0,-s*.23)
   for(let j=0;j<6;j++){
    tile(s*(W-.134+j*.014),.859-j*.0034,.758,.008,.061,.021,ash,0,-s*.24)
   }
   tile(s*(W-.158),.969,.777,.351,.131,.136,rubber)
  }
  tile(0,-.037,1.24,A+.33,.129,.215,ink)
  tile(0,.016,1.21,A-.53,.019,.112,metal)
  tile(0,.026,1.234,A-.654,.006,.055,ash)
  for(const s of [-1,1]){
   for(let i=0;i<5;i++)tile(s*(.229+i*.019),.019,1.122,.011,.011,.011,i===0?cyan:rubber,i===0?3:0)
   tile(s*.426,.008,1.062,.143,.044,.069,ink)
   stud(s*.381,.014,1.012,.006)
  }
  // Instrument binnacle. Meter faces are drawn in HUD space so that they
  // remain readable through the cab's very small amount of inertial travel.
  tile(0,1.037,.961,A+.37,.339,.176,rubber)
  tile(0,.928,1.094,1.157,.202,.223,metal,0,0,-.248)
  for(const s of [-1,1]){
   rail([.506*s,.836,1.196],[.706*s,.931,.791],.101,.12,metal)
   rail([.505*s,.805,1.245],[.7*s,.893,.854],.028,.101,ash)
   tile(s*.325,.935,1.075,.495,.228,.111,ink,0,0,-.22)
   tile(s*.318,.823,1.107,.464,.041,.157,metal,0,0,-.16)
   tile(s*.319,.807,1.128,.474,.006,.102,ash)
   for(let j=0;j<4;j++)tile(s*(.456-j*.022),.82,1.011,.014,.01,.015,j===0?orange:ash)
   tile(s*.311,.926,.901,.386,.18,.105,metal)
   tile(s*.311,.925,.843,.359,.161,.013,rubber)
   for(let j=0;j<2;j++)stud(s*.492,.861+j*.125,.831,.005)
   tile(s*.54,.925,.898,.074,.142,.142,ink)
   for(let j=0;j<3;j++){
    const y=.888+j*.037
    tile(s*.527,y,.816,.04,.028,.032,gunColor(j))
    tile(s*.527,y,.791,.024,.005,.012,j===0?orange:cyan,j?0:3)
   }
   rail([s*.113,.845,1.09],[s*.166,.936,.89],.058,.062,ash)
  }
  tile(0,.9,1.056,.261,.214,.141,ink)
  tile(0,.814,1.031,.264,.047,.147,metal)
  tile(0,.838,.939,.235,.061,.041,rubber)
  for(let i=0;i<4;i++){
   const r=[.256,.246,.227,.215][i],z=.912-i*.016
   set.cyl(point([0,.915,z]).toArray(),[z*r,.027,z*r],[rubber,ash,metal,ink][i],[PI*.5,0,0],i===1?1:0)
  }
  function gunColor(j){return [0x442915,0x25313a,0x323a49][j]}
  shell=mesh(set.bake(),finish,scene)
 }
 return function renderCab(s){
  if(cam.aspect!==A)fit(cam.aspect)
  key.value.copy(shared.keyDir.value).applyQuaternion(cam.quaternion.clone().invert())
  splash.value=s.shots.length?1:0;load.value=s.engine
  shell.rotation.z=.0023*clamp(s.v.x/19,-1,1)
  shell.position.y=.00095*sin(s.time*8)*min(1,s.v.length()/13)+.0022*s.engine
  const old=renderer.autoClear
  renderer.autoClear=false;renderer.clearDepth()
  renderer.render(scene,eye)
  renderer.autoClear=old
 }
}

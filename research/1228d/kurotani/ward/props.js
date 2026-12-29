import * as T from 'three'
import {spots} from 'chapter'
export function furnish({scene,world}){
 const {PI,sin,cos}=Math,group=(parent,x,y,z)=>{const a=new T.Group();parent.add(a);a.position.set(x,y,z);return a}
 const root=(id)=>{let [x,z]=spots[id];return group(scene,x,world.floor(x,z),z)}
 // Directional light, blue rim and warm bounce match the fighters' armour.
 const softLight=(col)=>new T.ShaderMaterial({uniforms:{pigment:{value:new T.Color(col)}},
 vertexShader:`varying vec3 n,pos;void main(){
 n=mat3(modelMatrix)*normal;
 pos=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
 fragmentShader:`varying vec3 n,pos;uniform vec3 pigment;
 void main(){
 vec3 N=normalize(n),V=normalize(cameraPosition-pos);
 float rim=pow(1.-abs(dot(N,V)),3.);
 float key=max(0.,dot(N,normalize(vec3(.59,.6,-.42))));
 float sky=max(0.,dot(N,normalize(vec3(-.2,.5,1.))));
 vec3 color=pigment*(vec3(.52,.43,.55)+vec3(1.31,.82,.52)*key+sky*vec3(.52,.84,1.43));
 color+=rim*vec3(.091,.113,.15)+vec3(.021,.012,.008)*key;
 gl_FragColor=vec4(color,1.);}`})
 const materials=new Map()
 function item(p,geo,c,x,y,z){
  if(!materials.has(c))materials.set(c,[0x63f4e3,0xffdd89,0xffbf43].includes(c)?new T.MeshBasicMaterial({color:c}):softLight(c))
  let a=new T.Mesh(geo,materials.get(c));p.add(a);a.position.set(x,y,z);return a
 }
 const box=(p,c,x,y,z,w,h,d)=>item(p,new T.BoxGeometry(w,h,d),c,x,y,z)
 const rod=(p,c,x,y,z,r,h,b=r)=>item(p,new T.CylinderGeometry(r,b,h,14),c,x,y,z)
 const oval=(p,c,x,y,z,w,h,d)=>{let a=item(p,new T.SphereGeometry(1,12,9),c,x,y,z);a.scale.set(w,h,d);return a}
 const wood=0x632721,black=0x15121c,brass=0xc98539,shine=0xffdd89,green=0x63f4e3
 const gate=root('gate')
 for(let n of [-1,1]){
  box(gate,wood,0,1.04,0,3.22,.12,.16).rotation.z=n*.59
  box(gate,brass,0,1.04,.085,3.16,.024,.012).rotation.z=n*.59
 }
 for(let j=-5;j<=5;j++){
  const a=box(gate,0xffdfaf,.225*j,1.64+.017*j*j,.115,.118,.32,.02)
  a.rotation.z=j*.09
  for(let k of [-1,0,1])box(a,0xaa3721,0,k*.066,.012,.044,.03,.01).rotation.z=.785
 }
 const bridge=group(scene,6.62,0,-6.5)
 for(let i=0;i<15;i++){
  let a=group(bridge,(i-7)*.247,0,0)
  box(a,i%2?0x513537:0x624438,0,.06,0,.233,.12,1.65)
  for(let j of [-1,1])box(a,green,0,.126,.74*j,.224,.013,.022)
 }
 const prayer=[]
 function bell(id,scale,c){
  const a=root(id);if(id==='tide')a.position.z-=.61;a.scale.setScalar(scale);a.rotation.y=id==='tide'?-1.57:0
  for(let side of [-1,1]){
   box(a,wood,.52*side,.88,0,.11,1.76,.13)
   box(a,black,.52*side,.12,0,.24,.24,.23)
   box(a,brass,.52*side,.29,0,.12,.06,.15)
  }
  box(a,wood,0,1.68,0,1.44,.15,.32)
  box(a,black,0,1.79,0,1.54,.092,.43)
  box(a,brass,0,1.753,.22,1.55,.02,.01)
  const b=group(a,0,1.61,0)
  rod(b,brass,0,-.118,0,.045,.25)
  oval(b,0x8f6237,0,-.37,0,.259,.193,.259)
  for(let i=0;i<9;i++)rod(b,[brass,0x836137,0x644630,0x664531,0x48322b,brass,0x5b4233,0x382923,brass][i],0,-.365-.052*i,0,.254+.003*i,.054,.258+.003*i)
  for(let j=0;j<14;j++)for(let k=0;k<2;k++)oval(b,brass,.259*sin(j*.449),-.43-k*.07,.259*cos(j*.449),.025,.025,.025)
  rod(b,c,0,-.811,0,.31,.039)
  rod(b,black,0,-.849,0,.3,.028)
  rod(b,0xeb6a34,0,-1.086,0,.019,.46)
  for(let j=-2;j<3;j++)rod(b,c,.023*j,-1.27,0,.009,.19,.014)
  prayer.push({a,b,id});return a
 }
 bell('reed',1,shine);bell('tide',.92,green);bell('bell',1.64,shine)
 const gift=root('gift'),note=root('letter')
 box(gift,wood,0,.27,0,.64,.48,.42)
 for(let j of [-1,1])box(gift,brass,.207*j,.27,0,.047,.495,.436)
 box(gift,shine,0,.38,0,.66,.024,.45)
 box(note,wood,0,.355,0,.39,.71,.4)
 box(note,shine,0,.728,0,.34,.022,.27)
 // Nao wears a plum-coloured winter coat. The head turns independently of the shoulders.
 const nao=group(scene,-7.32,.21,-4.56),head=group(nao,0,1.44,0)
 nao.rotation.y=1.08
 rod(nao,0x552742,0,.474,0,.18,.89,.297)
 rod(nao,0xe6a466,0,.135,0,.289,.026,.292)
 rod(nao,0x89374e,0,1.074,0,.221,.47,.174)
 rod(nao,brass,0,.919,0,.193,.181,.208)
 rod(nao,0xefc681,0,.914,0,.208,.043)
 for(let j of [-1,1]){
  box(nao,0xedb78d,j*.074,1.173,.17,.049,.326,.04).rotation.z=-.49*j
  const arm=rod(nao,j===1?0x9c4050:0x742d45,j*.244,1.06,.069,.101,.486,.141)
  arm.rotation.x=-.39;arm.rotation.z=.21*j
  oval(nao,0xe4a477,j*.147,.95,.248,.073,.052,.049)
 }
 oval(head,black,0,.051,-.04,.166,.196,.154)
 oval(head,0xe5986a,0,0,.02,.135,.171,.13)
 oval(head,black,0,.144,-.004,.154,.096,.146)
 oval(head,black,0,.227,-.093,.1,.091,.107)
 box(head,shine,.003,.215,-.078,.394,.013,.019).rotation.z=.2
 for(let j of [-1,1]){
  box(head,black,j*.053,.003,.141,.051,.012,.018).rotation.z=j*.07
  box(head,0x4e2823,j*.053,.033,.138,.067,.009,.018).rotation.z=j*.13
  oval(head,black,j*.126,.03,.051,.026,.116,.052)
  oval(head,brass,j*.138,-.053,.061,.016,.023,.016)
 }
 box(head,0x802735,0,-.063,.14,.047,.01,.009)
 for(let j of [-1,1]){
  oval(head,0xefe0c2,.054*j,-.003,.142,.03,.009,.006)
  oval(head,0x291323,.053*j,-.003,.147,.012,.012,.006)
  oval(head,shine,.053*j-.004,.001,.153,.003,.003,.003)
  for(let k=0;k<5;k++){
   let x=j*(.084+.011*k)
   oval(head,k%2?0x271824:black,x,.094-.012*k,.103-.009*k,.021,.082+.01*k,.019).rotation.z=j*.24
  }
  for(let k=0;k<3;k++){
   let o=rod(nao,k===1?0xe4ac6e:0x451934,j*.282,.85+.021*k,.151,.145,.013)
   o.rotation.x=-.39;o.rotation.z=j*.21
  }
  for(let k=0;k<7;k++)oval(nao,k%2?0xb96065:brass,.27*j+.037*cos(.898*k),1.118+.037*sin(.898*k),.16,.011,.02,.007).rotation.z=-.898*k
  for(let k=0;k<4;k++)oval(nao,0xd58d66,j*.128,.925+k*.018,.273,.051,.012,.022)
 }
 oval(head,0xdd916a,0,-.021,.148,.012,.028,.014)
 rod(nao,0x592337,0,.966,0,.206,.016)
 for(let i=0;i<11;i++){
  let x=(i-5)*.038
  oval(nao,i%2?0xcc7b55:0xb05658,x,.265+.041*sin(i*.86),Math.sqrt(.267**2-x*x),.012,.032,.009).rotation.z=sin(i)*.54
 }
 oval(nao,black,0,.002,0,.38,.012,.396)
 // The river landing stays in the same scene as the bridge.
 const boat=group(scene,6.68,-.25,-2.88)
 for(let k=-12;k<=12;k++){
  const u=k/12,w=1.48*(1-.76*u**4),h=.11+.22*u**4
  box(boat,k%2?0x854534:0x663628,0,h,k*.166,w,.32,.173)
  for(let j of [-1,1]){
   box(boat,black,j*w*.48,h+.156,k*.166,.092,.136,.18)
   box(boat,brass,j*w*.48,h+.212,k*.166,.11,.024,.17)
  }
 }
 for(let j of [-1,1]){
  for(let z of [-1.12,.4])rod(boat,wood,j*.572,.845,z,.042,1.22)
  box(boat,0xad3721,.57*j,1.3,-.36,.075,.19,1.67)
  for(let k=0;k<6;k++){
   const x=.142*k
   box(boat,k%2?0x242843:0x35344e,j*x,1.591-x*.27,-.36,.168,.087,1.89).rotation.z=-.27*j
  }
  for(let i of [-1,0,1]){
   let a=group(boat,j*.61,1.13,i*.56-.32)
   oval(a,0xffbf43,0,0,0,.116,.149,.116)
   for(let k of [-1,1])rod(a,black,0,.135*k,0,.068,.049)
  }
  oval(boat,0x1e3655,.24*j,.54,-.42,.202,.263,.206)
  oval(boat,black,.24*j,.844,-.42,.13,.155,.13)
 }
 rod(boat,0x26334b,0,.678,1.01,.176,.72,.244)
 rod(boat,brass,0,.72,1.01,.21,.072)
 oval(boat,black,0,1.127,1.01,.149,.156,.148)
 rod(boat,0xc18639,0,1.328,1.01,.018,.146,.352)
 for(let j of [-1,1])rod(boat,0x26334b,.226*j,.859,1.08,.097,.361,.094).rotation.z=.28*j
 for(let j of [-1,1]){
  rod(boat,j===1?0xb6623d:0x434d65,j*.24,1.009,-.42,.014,.121,.216)
  rod(boat,0x84371f,j*.24,.59,-.42,.186,.065,.209)
  for(let k of [-1,1]){
   rod(boat,0x2d3b59,j*.24+k*.159,.56,-.39,.077,.246,.065).rotation.z=.28*k
  }
  for(let k=0;k<7;k++){
   const x=.22*sin(k*.58)*j,z=.2*cos(k*.58)
   box(boat,k%2?0x324661:0x22293e,x,.525,z+1,.019,.35,.021)
  }
  oval(boat,0xa86549,.244*j,.671,1.11,.042,.064,.055)
 }
 rod(boat,0xb66339,0,1,1.01,.183,.09)
 rod(boat,0xffad48,0,1.268,1.01,.347,.014)
 rod(boat,0xac7553,.449,.882,1.04,.029,2.53).rotation.z=.364
 for(let k=0;k<5;k++)box(boat,shine,0,.618,1.19,.042,.042,.028).rotation.z=.785
 const pulse=item(scene,new T.RingGeometry(.95,1,64),green,0,0,0)
 pulse.rotation.x=-PI/2
 const lights=new T.InstancedMesh(new T.BoxGeometry(.105,.162,.105),new T.MeshBasicMaterial({color:0xffb853}),96)
 lights.frustumCulled=false;scene.add(lights)
 const dummy=new T.Object3D()
 return (g,t)=>{
  const {flags:f,s:{p}}=g
  boat.visible=!!f[4]
  boat.position.y=-.231+.031*sin(t*2)
  boat.rotation.z=sin(t*1.56)*.024
  boat.position.z=-2.64+Math.max(0,6-(g.clock-(g.land??g.clock))*.0175)
  gate.visible=!f.gate;note.visible=!f.letter;gift.visible=!f.gift
  head.rotation.y=Math.max(-.61,Math.min(.61,Math.atan2(p.x+7.32,p.z+4.56)-1.08))
  head.rotation.x=.04+sin(t*2)*.039
  for(let {a,b,id} of prayer){
   b.rotation.z=.037*sin(t*2)+(g.pulse/75)*sin(t*8)
   b.visible=!f[id]||id==='bell'
  }
  pulse.visible=g.pulse>0
  pulse.scale.setScalar(.015+(42-g.pulse)*.117)
  pulse.position.set(p.x,world.floor(p.x,p.z)+.053,p.z)
  for(let [i,a] of bridge.children.entries()){
   const active=f.tide||g.bridge>0
   a.position.y=active?g.bridge>0&&g.bridge<130?.049*sin(t*15+i):0:i<2||i>12?-.09:-.45
   a.rotation.z=active?0:sin(i*2.71)*.74
  }
  lights.visible=!!f.bell
  if(f.bell){
   for(let i=0;i<96;i++){
    dummy.position.set(5.87+1.53*sin(i*57+t*.28),.43+(i*3.87+t*.37)%15,12-30*((i*3.61)%1))
    dummy.rotation.y=i+t*.52;dummy.updateMatrix();lights.setMatrixAt(i,dummy.matrix)
   }
   lights.instanceMatrix.needsUpdate=true
  }
 }
}

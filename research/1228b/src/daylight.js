// Four art directions on the same observer and terrain. Coordinates are
// world space. Azimuth zero points up the route and +90 points east.
function solarRig(){
 const looks=[
  {name:'Original',sun:[-1,1.03,-.33],key:[1.18,.94,.71],fill:[.55,.67,.82],bounce:[.68,.53,.47],scale:1,practical:0},
  {name:'High Sun',az:-111,el:55,key:[1.01,1.045,1.123],fill:[.41,.49,.63],bounce:[.63,.52,.44],scale:.92,practical:.22},
  {name:'Copper Rim',az:37,el:30,key:[1.41,1.06,.695],fill:[.415,.57,.812],bounce:[.68,.484,.42],scale:1.02,practical:.45},
  {name:'Planetshine',az:-135,el:9,key:[1.55,1.01,.652],fill:[.35,.504,.78],bounce:[.503,.373,.419],scale:.99,practical:1}
 ]
 const unit=PI/180
 for(const l of looks){
  if(!l.sun)l.sun=[sin(l.az*unit)*cos(l.el*unit),sin(l.el*unit),-cos(l.az*unit)*cos(l.el*unit)]
 }
 const start=2
 let choice=-1
 const atlas=staticSun(T,renderer,{
  resolution:2048,range:3100,
  wide:{center:[0,-120,0],width:3880,height:3880,bias:1.94},
  near:{center:[0,15,47],width:604,height:902,bias:.49},
  casters(){
   // Cast the complete surface, even outside the current view.
   const fine=new Map(terrainPatches.map(p=>[p.object,p.fine]))
   return [...terrainGroup.children,...debris.children,...rigs.map(r=>r.station),...padBodies]
     .map(mesh=>({mesh,geometry:fine.get(mesh)??mesh.geometry}))
  }
 })
 const u={
  ...atlas.uniforms,lightMode:{value:0},keyRgb:{value:V()},softRgb:{value:V()},dustRgb:{value:V()},
  exposureScale:{value:1},workPower:{value:0},
  headUnit:{value:new T.Vector4()},pilotAxis:{value:new T.Vector2()},exhaust:{value:0},
  fixedLamps:{value:masts.map(([x,z,h])=>site(x,z,h*.52))},
  padsAt:{value:[site(-38,-164,2),site(49,-179,2)]}
 }
 function select(i){
  if(!Number.isInteger(i)||i<0||i>=looks.length)throw Error('Unknown Survey lighting')
  choice=i
  const l=looks[i]
  u.lightMode.value=i;u.keyDir.value.fromArray(l.sun).normalize()
  u.keyRgb.value.fromArray(l.key);u.softRgb.value.fromArray(l.fill);u.dustRgb.value.fromArray(l.bounce)
  u.exposureScale.value=l.scale;u.workPower.value=l.practical
 }
 select(start)
 function update(){
  if(choice===0)return
  atlas.update()
  const p=hero.base,angle=hero.parent.rotation.y
  u.headUnit.value.set(p.x,p.y+4.5,p.z,hero.parent.visible?1:0)
  u.pilotAxis.value.set(-sin(angle),-cos(angle))
  u.exhaust.value=hero.state.blast
 }
 // The perspective camera and the shadow camera must agree on the sign of
 // the light vector. Only direct illumination is lost behind a ridge.
 const library=atlas.library+`
 uniform float lightMode,workPower,exposureScale,exhaust;
 uniform vec3 keyRgb,softRgb,dustRgb,fixedLamps[3],padsAt[2];
 uniform vec4 headUnit;
 uniform vec2 pilotAxis;
 uniform sampler2D ore,slopeMap;
 const vec3 marsDir=vec3(-.27892,.40357,-.87163);
 float ridgeSun(vec3 p,vec3 n){
  if(lightMode<.5)return 1.;
  return sunVisibility(p,n);
 }
 // Local sources stay on their physical emitters. Looking around never
 // pivots the pilot's lamps. The blue spill follows thrust.
 vec3 workLights(vec3 p,vec3 n,float self){
  if(workPower<.01||abs(p.x)>168.||abs(p.z)>320.)return vec3(0.);
  vec3 lamps=vec3(0.);
  for(int j=0;j<3;j++){
   vec3 a=fixedLamps[j]-p;float d=dot(a,a);
   if(d<3400.)lamps+=(j==2?vec3(1.,.59,.26):vec3(.29,.748,1.))*
     (180./(d+92.))*(1.-smoothstep(400.,2600.,d))*(.16+.84*max(dot(n,a*inversesqrt(d+.1)),0.));
  }
  for(int j=0;j<2;j++){
   vec3 b=p-padsAt[j];float r=length(b.xz);
   float fall=max(0.,r-9.);
   lamps+=vec3(.82,.392,.114)*(45./(92.+fall*fall+b.y*b.y))*(1.-smoothstep(11.,36.,r));
  }
  vec3 delta=p-headUnit.xyz;
  float d=length(delta.xz);
  if(headUnit.w>.5&&d<81.){
   vec2 along=vec2(dot(delta.xz,pilotAxis),dot(delta.xz,vec2(-pilotAxis.y,pilotAxis.x)));
   float cone=1.-smoothstep(.19,.49,abs(along.y)/(max(along.x,0.)+3.));
   float face=max(0.,dot(n,-normalize(delta+vec3(0.,.001,0.))));
   float pool=cone*smoothstep(1.3,8.,along.x)*(1.-smoothstep(30.,73.,along.x));
   pool*=1.-smoothstep(2.,8.,abs(delta.y+.193*along.x));
   lamps+=vec3(.68,.83,1.)*pool*(.39+.71*face)*self;
   lamps+=vec3(.08,.49,1.)*exhaust*exp(-dot(along+vec2(2.,0.),along+vec2(2.,0.))*.047)*self;
  }
  return lamps*workPower;
 }
 vec3 mineral(vec3 c){
  float v=dot(c,vec3(.3,.59,.11));
  float sat=lightMode<1.5?.39:lightMode<2.5?.67:.31;
  return mix(vec3(v),c,sat);
 }
 vec3 indirect(vec3 n,vec3 soil){
  float up=smoothstep(-.87,.98,n.y);
  vec3 base=mix(dustRgb*(.77+.52*soil),softRgb,up);
  float facing=max(0.,dot(n,marsDir));
  vec3 mars=vec3(.54,.205,.084)*pow(facing,1.45)*(lightMode>2.5?1.:.24);
  return base+mars;
 }
 `
 return {u,library,update,select,looks,get index(){return choice}}
}

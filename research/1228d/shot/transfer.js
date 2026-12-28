// The 1228d / 03 range selector is imported verbatim in the build.
// Only untransformed, static world batches are eligible. The depth pass uses the full batch.
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const pages=makeRanges(16,.25)
const framePlane=new T.Frustum(),pv=new T.Matrix4()
function indexRanges(mesh){
 let g=mesh.geometry
 if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
 mesh.onBeforeRender=(_,s,c)=>{
  framePlane.setFromProjectionMatrix(pv.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
  const stats={blocks:0,planes:0,repeated:0}
  g.setDrawRange(...pages.query(g,framePlane.planes,stats))
 }
 mesh.onAfterRender=()=>g.setDrawRange(0,Infinity)
}
// Preserve one moving object per material and one independent mesh per layer.
// Merging only across static materials with the same shader and shadow contract.
function fuse(k){
 const group=groups[k],batches={}
 for(let m of [...group.children]){
 let tag=m.name.split('_')[1],code=tag.slice(6)
 if(!['','V','F','B','P','M'].includes(code))continue
 let b=batches[code]??={mat:m.material,all:[]}
 let g=m.geometry,colors=new Float32Array(g.attributes.position.count*3),c=m.material.color
 for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
 g.setAttribute('color',new T.BufferAttribute(colors,3));b.all.push(g);group.remove(m)
 if(m.material!=b.mat){if(m.material.map)m.material.map.dispose();m.material.dispose()}
 }
 for(let [code,b] of Object.entries(batches)){
 const g=mergeGeometries(b.all)
 b.mat.color.set(0xffffff);b.mat.vertexColors=true
 let m=new T.Mesh(g,b.mat);m.castShadow=k!='outside';m.receiveShadow=true
 if((id==0||id==3)&&(k=='base'||k=='outside'))indexRanges(m)
 group.add(m)
 }
}
const GLSL=`
varying vec3 loc,wp;
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
float hash2(vec2 v){vec3 p=fract(v.xyx*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec2 u){
 vec2 i=floor(u),a=fract(u);a=a*a*(3.-2.*a);
 return mix(mix(hash2(i),hash2(i+vec2(1,0)),a.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),a.x),a.y);
}
float band(float x,float r,float w){return 1.-smoothstep(w,w*1.45,abs(x-r));}
`
// Adapted from 04 A: anchored swell, short waves and a long sun reflection.
const sea=`
 vec2 p=wp.xz;float dist=length(cameraPosition-wp);
 vec3 dir=normalize(wp-cameraPosition);
 float sun=sat(1.-3.*sq(dir.x-.92));
 float swell=ns(p*vec2(.82,1.27))-.5;
 float wave=ns(p*vec2(1.9,6.)+2.*swell)+.57*ns(p*vec2(6.,12.)+4.*swell)+.31*ns(p*vec2(8.,28.))-.93;
 float glint=wave+.29*swell+.28*sun;
 vec3 deep=mix(vec3(.004,.28,.44),vec3(.006,.12,.43),smoothstep(9.,58.,dist));
 vec3 sky=mix(vec3(.01,.24,.45),vec3(.23,.82,1.),smoothstep(-.21,.54,wave+.49*swell));
 outgoingLight=mix(deep,sky,sat(.14+.38*wave+.24*smoothstep(40.,130.,dist)))+vec3(1.,.91,.77)*((.23+.91*sun)*smoothstep(.65,1.04,glint)*(1.-smoothstep(40.,170.,dist)));`
const lensGlass=`
 vec2 p=loc.xy-vec2(1.37,3.26);float r=length(p);
 vec3 eye=normalize(vViewPosition);float v=abs(dot(normal,eye));vec2 glow=normal.xy-eye.xy*.26;
 float ring=smoothstep(.58,.76,r)*(1.-smoothstep(1.44,1.62,r));
 vec3 gold=vec3(.54,.221,.065);
 float gl=exp(-9.*sq(length(glow-vec2(.26,-.31))));
 outgoingLight=outgoingLight*.23+vec3(.004,.007,.012)+ring*(gold*(.022+.22*gl)+vec3(.011,.01,.01));
 outgoingLight+=vec3(.051,.042,.077)*pow(v,9.)+gold*(.054*band(r,1.41,.012)+.063*band(r,.73,.018));
 outgoingLight+=vec3(.15,.26,.37)*exp(-120.*sq(length(glow-vec2(.58,.24))))+vec3(.45,.35,.28)*exp(-98.*sq(length(glow-vec2(.09,-.55))));
 outgoingLight+=vec3(.21,.13,.055)*pow(1.-v,2.);`
function enrich(m,hex,mode,k){
 let code='',chunk='opaque_fragment'
 if(mode=='W')code=sea
 if(mode=='V')code=`float speck=ns(wp.xz*9.+wp.y*4.);outgoingLight*=.58+.8*speck+.29*ns(wp.xz*3.);outgoingLight+=diffuseColor.rgb*.12;`
 if(mode=='B')code=`outgoingLight*=.73+.32*ns(wp.xy*1.3+wp.z)+.21*ns(wp.zy*16.);`
 if(mode=='R')code=`outgoingLight*=.64+.39*ns(wp.xz*24.)+.14*ns(wp.xz*3.);`
 if(mode=='G'&&id==0)code=`outgoingLight+=vec3(.055,.096,.14)*sat(.5+.45*normal.y+.46*normal.x)+vec3(.037)*band(loc.y,1.6,.03);`
 if(mode=='A')code=`outgoingLight*=.87+.18*normal.y+.12*normal.z;outgoingLight+=vec3(.48,.22,.067)*band(loc.y,.94,.017);`
 if(mode=='M')code=`outgoingLight*=.84+.31*sat(.5+.5*sin(3.2*loc.x+2.1*loc.y))+.055*hash2(floor(loc.xy*80.));outgoingLight+=vec3(.14,.153,.169)*pow(1.-sat(abs(dot(normal,normalize(vViewPosition)))),2.);`
 if(mode=='L')code=`float pebble=ns(vec2(loc.x+loc.z*.82,loc.y)*22.);outgoingLight*=.68+.29*pebble+.13*ns(vec2(loc.x+loc.z,loc.y)*34.);outgoingLight*=mix(.56,1.,smoothstep(2.94,3.6,length(loc.xy-vec2(1.37,3.26))));`
 if(hex=='241b27')code=lensGlass
 if(mode=='E')code=`float rim=pow(1.-sat(dot(normalize(vViewPosition),normal)),3.);outgoingLight=outgoingLight*vec3(1.18,1.09,1.16)+rim*vec3(.09,.19,.35);`
 if(mode=='K')code=`
 float r=length(loc);vec2 p=vec2(loc.x+loc.z*.6,loc.y+loc.z*.4);
 float grains=ns(p*33.)*.24+ns(p*88.)*.12+ns(p*12.)*.31;
 outgoingLight*=.56+grains;outgoingLight+=vec3(.28,.047,.001)*(1.-smoothstep(1.09,1.7,r));
 outgoingLight*=1.-.39*(band(r,.385,.008)+band(r,1.094,.009)+band(r,1.948,.008));
 outgoingLight+=vec3(.96,.58,.19)*(1.-smoothstep(.0,.39,r));`
 if(id==3&&k!='outside'){
 code+=`
 float edge=min(5.-abs(wp.x),4.-abs(wp.z));
 float ao=smoothstep(-.045,.4,edge)*smoothstep(-.095,.2,wp.y);
 outgoingLight*=mix(.59,1.,ao);
 float shelf=(1.-smoothstep(.18,.34,abs(wp.z+3.63)))*max(1.-smoothstep(1.56,1.63,abs(wp.x+2.71)),1.-smoothstep(.65,.74,abs(wp.x-.9)));
 outgoingLight*=1.-.48*shelf*(1.-smoothstep(.0,.24,abs(fract((wp.y-.03)/.453)-.5)-.26))*step(wp.y,2.84);
 outgoingLight+=vec3(1.,.71,.31)*max(0.,wp.x-1.2)*.012;
 `
 if(mode=='F')code+=`float glint=pow(1.-sat(dot(normalize(vViewPosition),normal)),3.);outgoingLight+=vec3(1.,.66,.25)*glint*smoothstep(.33,.85,outgoingLight.r)*.58;`
 }
 if(!code)return m
 m.customProgramCacheKey=()=>code
 m.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 loc,wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nloc=position;wp=(modelMatrix*vec4(position,1.)).xyz;')
 s.fragmentShader=GLSL+s.fragmentShader.replace('#include <opaque_fragment>',code+'\n#include <opaque_fragment>')
 }
 return m
}

import { regolith, faultMap } from '../../local-meru/regolith.js';
import { prospectSeam, SURVEY_CLIFFS } from '../../local-meru/prospect-seam.js';
import { mulberry32 } from '../../city/plan/dice.js';

// GeoCube keeps the collision triangles. Sample them once for loose gravel
// and dress the distant skyline outside the Survey mission square.
function surveyLand(THREE, scene, D, POS, regolith, prospectSeam, SURVEY_CLIFFS) {
const terrainCells=new Map()
for(const range of D.ranges){
 if(!D.layers.keys.includes(range.key))continue
 for(let i=range.start*3;i<(range.start+range.count)*3;i+=9){
  const ax=POS[i],ay=POS[i+1],bx=POS[i+3],by=POS[i+4],cx=POS[i+6],cy=POS[i+7]
  for(let u=Math.floor(Math.min(ax,bx,cx)/6);u<=Math.floor(Math.max(ax,bx,cx)/6);u++)
    for(let v=Math.floor(Math.min(ay,by,cy)/6);v<=Math.floor(Math.max(ay,by,cy)/6);v++){
      if(u< -25||u>1||v< -43||v> -18)continue
      const k=u*1000+v
      if(!terrainCells.has(k))terrainCells.set(k,[])
      terrainCells.get(k).push(i)
    }
 }
}
function seat(a,b){
 for(const i of terrainCells.get(Math.floor(a/6)*1000+Math.floor(b/6))||[]){
  const x=POS[i+6],y=POS[i+7],ax=POS[i]-x,ay=POS[i+1]-y,bx=POS[i+3]-x,by=POS[i+4]-y
  const delta=ax*by-bx*ay
  if(!delta)continue
  const u=((a-x)*by-(b-y)*bx)/delta,v=((b-y)*ax-(a-x)*ay)/delta
  if(Math.min(u,v,1-u-v)>=-1e-6)return u*POS[i+2]+v*POS[i+5]+(1-u-v)*POS[i+8]
 }
 return -75
}
const gravel=regolith(THREE,{x:-77,y:-182,size:130,ground:seat,seed:714,
 fissures:[{x:-131,y:-169,angle:.11,length:21,width:.102},{x:-42,y:-202,angle:.96,length:12,width:.11}],
 keep:(x,y,layer)=>{
  const d=Math.abs(y+199.4+.45*(x+24.8))
  const route=1-THREE.MathUtils.smoothstep(d,2,9)
  const pad=1-THREE.MathUtils.smoothstep(Math.hypot(x+118,y+166),2,6)
  const margin=THREE.MathUtils.smoothstep(d,15,48)
  return Math.max(pad,.24+.66*route,margin,layer==='Gravel'?.86:.12)
 }})
terrainCells.clear()
function dress(o){
 o.traverse(m=>{if(m.isMesh)m.raycast=()=>{}})
 scene.add(o)
}
dress(gravel.root)
const wall=prospectSeam(THREE,{cliffs:SURVEY_CLIFFS,richness:.74})
wall.surface(gravel.material)
for(const m of gravel.root.children){
 m.geometry.setAttribute('seamKind',new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.count),1))
}
// Projected skyline beyond the original +/-408 m mission square.
for(const [x,y,z,yaw,k,h] of [[-172,470,-42,0,2.7,3.9],[435,145,-46,-1.571,2.7,3.25],
 [480,-227,-52,-1.52,2.2,3.7],[-504,-72,-49,1.57,3.1,3.5],[-45,-492,-44,3.14,3.6,3.1]]){
 const mass=wall.root.clone()
 mass.position.set(x,y,z);mass.rotation.z=yaw;mass.scale.set(k,k,h)
 mass.children[0].castShadow=false;dress(mass)
}
 const fill=new THREE.DirectionalLight(0xc3d3ff,.49)
 fill.position.set(9,14,7)
 scene.add(fill)
 function coatGround(m,R){
      if(R.key==='rock'||R.key==='cliff'){
        // Existing rock triangles stay in the footing grid, including their relief.
        // Align the mineral field with the initial survey traverse.
        m.color.setRGB(.43,.39,.38)
        wall.surface(m)
        const coat=m.onBeforeCompile
        m.onBeforeCompile=function(sh,r){
          coat.call(this,sh,r)
          sh.vertexShader=sh.vertexShader.replace('vStone=position;','vStone=position-vec3(-87.,-179.,9.4);')
        }
        m.customProgramCacheKey=()=>'survey-exposed-rock'
      }else{
        m.color.setScalar(.62)
        wall.surface(m,true)
        gravel.surface(m)
      }
 }
 function seamKind(g, kind=0){
   g.setAttribute('seamKind',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(kind),1))
 }
 function seatSun(sunLight){
  // Keep the texel grid fixed to the ground as the subject moves.
  const sc=sunLight.shadow.camera, dir=new THREE.Vector3(...D.sun).normalize()
  Object.assign(sc,{left:-94,right:94,bottom:-94,top:94,near:.5,far:520})
  sc.updateProjectionMatrix()
  const right=new THREE.Vector3().crossVectors(sc.up,dir).normalize(), top=new THREE.Vector3().crossVectors(dir,right)
  const seat=p=>{
    const step=188/sunLight.shadow.mapSize.x, at=sunLight.target.position
    at.copy(p)
    for(const v of [right,top]){const d=v.dot(p);at.addScaledVector(v,Math.round(d/step)*step-d)}
    sunLight.shadow.needsUpdate=true;
    sunLight.position.copy(at).addScaledVector(dir,260)
  }
    seat(new THREE.Vector3(-77,-182,14))
    return seat
 }
 return {coatGround,seamKind,seatSun,wall}
}

export function surveyLandScript(){
  return `  const mulberry32 = ${mulberry32.toString()};
  const faultMap = ${faultMap.toString()};
  const survey = (${surveyLand.toString()})(THREE,scene,D,POS,${regolith.toString()},${prospectSeam.toString()},${JSON.stringify(SURVEY_CLIFFS)});
`;
}

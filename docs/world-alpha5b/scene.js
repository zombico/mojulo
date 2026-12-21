// Appended after the S19 geometry in the same module. S19 is east/up/south.
// The hoverbot API is east/north/up.
const scene = new T.Scene(), camera = new T.PerspectiveCamera(60,16/9,.045,170)
const renderer = new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(960,540)
document.body.append(renderer.domElement)
scene.background = new T.Color(0x9fadca)
scene.fog = new T.FogExp2(0x8c9fc1,.035)
const stone = {bridge:0xbc9167,market:0x9a847d,plaza:0xa98e79,arcade:0x874d32,roof:0x424663,
  river:0x297a92,maple:0xce5931,belfry:0xb88450,karst:0x64778b,cascade:0x95cddb,
  stock:0x9e6447,bank:0x6d856c,ascent:0x9e9085,trail:0x82967a}
const colors = new Float32Array(triangles.length)
const shade = new T.Color()
for(let i=0;i<tones.length;i++){
  const tag=tags[i],y=triangles[i*9+1]
  shade.set(tag==='maple'&&y<2.6?0x734331:stone[tag]??0x7a8794)
  shade.multiplyScalar(tones[i]*(.92+.08*sin(triangles[i*9]*36+y*18)))
  for(let j=0;j<3;j++)shade.toArray(colors,i*9+j*3)
}
const geo=new T.BufferGeometry()
geo.setAttribute('position',new T.Float32BufferAttribute(triangles,3))
geo.setAttribute('color',new T.BufferAttribute(colors,3))
geo.computeVertexNormals()
const town=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
const fillLight=new T.HemisphereLight(0xb9ceff,0xb8a0ac,1.28)
scene.add(town,fillLight)
const sun=new T.DirectionalLight(0xffd5ac,1.72)
sun.position.set(-8,11,4)
scene.add(sun)
const anchors={
  K:[-9.53,2.46,6.15],Q:[-9.53,2.46,3.25],D:[-9.53,2.46,-2.55],
  J:[-9.53,2.46,.35],X:[-6.15,1.38,3.22],B:[10.8,1.5,.25],N:[14.7,1.6,1.55],
  V:[20.42,1.65,-2.05],S:[12.4,1.36,6.0],P:[3.7,-3.04,6.2]
}
const bridge='WHLCR'
for(let i=0;i<5;i++){
  const x=(i-2)*L/2
  anchors[bridge[i]]=[x,crest(x)+1.55,i%2?-.855:.855]
}
const halo=document.createElement('canvas')
halo.width=halo.height=128
const brush=halo.getContext('2d'), gradient=brush.createRadialGradient(64,64,0,64,64,64)
for(const [r,a] of [[0,1],[.15,.68],[.4,.2],[1,0]])gradient.addColorStop(r,'rgba(255,255,255,'+a+')')
brush.fillStyle=gradient;brush.fillRect(0,0,128,128)
const soft=new T.CanvasTexture(halo)
const lamps={}
function part(shape,paint,p){
  const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({color:paint}))
  mesh.position.set(...p);scene.add(mesh);return mesh
}
for(const [id,p] of Object.entries(anchors)){
  let mount=bridge.includes(id)?.57:id==='P'?1.25:id==='X'?.65:'KQDJ'.includes(id)?0:1.31
  // 5D final presentation. Seat shafts on the railing, or extend to the floor.
  if(seatPosts){
    if(bridge.includes(id))mount='WR'.includes(id) ? .41 : .71
    else if(mount)mount=p[1]-.16-(groundAt(p[0],-p[2],p[1])?.z??0)+.015
    else part(new T.CylinderGeometry(.018,.018,.74,6),0x47322d,up(p,.53))
  }
  if(mount)part(new T.CylinderGeometry(.025,.04,mount,7),0x47322d,up(p,-.16-mount/2))
  const paper=part(new T.CylinderGeometry(.113,.105,.27,10),0xffffff,p)
  for(const h of [-.155,.155])part(new T.CylinderGeometry(.133,.14,.045,10),0x392c2d,up(p,h))
  const glow=new T.Sprite(new T.SpriteMaterial({map:soft,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
  glow.position.set(...p);scene.add(glow)
  const guide=part(new T.BoxGeometry(.22,.034,.18),0xe0ffff,up(p,-.34))
  lamps[id]={paper,glow,guide}
}
const ray=new T.Raycaster()
function visible(p){
  const v=new T.Vector3(...p), q=v.clone().project(camera)
  if(max(abs(q.x),abs(q.y),abs(q.z))>1)return false
  ray.far=v.distanceTo(camera.position)-.12
  ray.set(camera.position,v.sub(camera.position).normalize())
  return ray.intersectObject(town,false).length===0
}
function groundAt(x,north,from=Infinity){
  let best=null
  sample(x,-north,(z,walkable,group)=>{
    if(walkable&&z<=from&&(!best||z>best.z))best={z,group}
  })
  return best
}
function hover({at,pos,height=1.7,heading=0,pitch=-.07,look,vfov=58,from,render=true,beat=0,mode='show',probe=false,light={},live=false}){
  const floorHit=at?groundAt(...at,from):null
  if(!pos&&!floorHit)return {ground:null}
  const eye=pos??[...at,floorHit.z+height]
  camera.position.set(eye[0],eye[2],-eye[1])
  const aim=look??plus(eye,[cos(heading)*cos(pitch),sin(heading)*cos(pitch),sin(pitch)])
  camera.lookAt(aim[0],aim[2],-aim[1]);camera.fov=vfov
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  const result={eye,ground:floorHit}
  if(probe){
    result.visible=Object.keys(anchors).filter(id=>visible(anchors[id]))
    // Conservative bound on a nearby festival sprite, including its offscreen centre.
    result.fringe=Object.keys(anchors).filter(id=>{
      const p=new T.Vector3(...anchors[id]).applyMatrix4(camera.matrixWorldInverse)
      const half=-p.z*Math.tan(camera.fov*Math.PI/360)
      if(p.z>=-camera.near||p.length()>3)return false
      const edge=max(abs(p.y)-half,abs(p.x)-half*camera.aspect)
      return edge>0&&edge<.88
    })
  }
  if(!render)return result
  scene.background.set(light.sky??0x9fadca)
  scene.fog.color.set(light.sky??0x8c9fc1)
  fillLight.intensity=1.28*(light.ambient??1)
  sun.intensity=1.72*(light.sun??1)
  scene.fog.density=(beat===0?.055:.029)*(light.fog??1)
  for(const [id,[,path,a]] of Object.entries(ledger[mode][beat])){
    const {paper,glow,guide}=lamps[id]
    const paint=light.lamps?.[id+a]??{}
    const color=paint.color??palette[a]??'#312c37'
    paper.material.color.set(color).multiplyScalar(paint.gain??1)
    glow.material.color.set(color).multiplyScalar(paint.gain??1)
    glow.scale.setScalar((a==='F'?1.76:.98)*(paint.radius??1))
    glow.material.opacity=a==='F'?.98:a==='G'?.64:a==='T'?.45:0
    guide.visible=path==='required'
  }
  renderer.render(scene,camera)
  return {...result,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,
    jpg:live?null:renderer.domElement.toDataURL('image/jpeg',.89)}
}
window.__mojCapture={ready:true,ground:groundAt,hover,readLedger:()=>JSON.stringify(ledger)}

export function beamFX(THREE,scene,world,soft){
  const group=new THREE.Group(),axis=new THREE.Vector3(0,1,0),d=new THREE.Vector3(),a=new THREE.Vector3()
  scene.add(group)
  const mat=(color,opacity)=>new THREE.MeshBasicMaterial({color,opacity,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})
  const tubes=[[.075,0xffffff,1],[.19,0x37edff,.68],[.42,0x00afff,.21],[.72,0x008cff,.08]].map(([r,c,o])=>{
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,8),mat(c,o));group.add(m);return m
  })
  const flare=new THREE.Sprite(new THREE.SpriteMaterial({map:soft,color:0x65ffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}))
  group.add(flare);group.traverse(m=>{m.raycast=()=>{}});group.visible=false
  return p=>{
    const b=p?.rule.slots?.backR?.st?.beam
    group.visible=!!b&&!p.downed&&!p.gone&&!p.stagger&&!p.frHeld
    if(!group.visible)return
    a.fromArray(b.from);d.fromArray(b.to).sub(a)
    const length=d.length()
    for(const m of tubes){m.scale.y=length;m.position.copy(a).addScaledVector(d,.5)}
    d.normalize()
    for(const m of tubes)m.quaternion.setFromUnitVectors(axis,d)
    flare.visible=b.contact;flare.position.fromArray(b.to);flare.scale.setScalar(6+Math.sin(world.time*48))
}
}

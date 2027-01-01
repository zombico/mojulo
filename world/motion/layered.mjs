// A saved layered mesh carries its own rig. Matrices are row-major 3x4,
// in metres. The stage owns the depth test, lamps and turn clock.
function unpack(s,Type){
  return new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
}
export function streams(part,bones){
  const xyz=unpack(part.xyz,Float32Array),index=unpack(part.index,Uint32Array)
  const joints=unpack(part.joints,Uint8Array),weights=unpack(part.weights,Float32Array)
  const colors=unpack(part.colors,Uint8Array),n=xyz.length/3
  if(!Number.isInteger(n)||!n||n>500000||weights.length!==4*n||joints.length!==4*n||
    colors.length!==xyz.length||!index.length||index.length%3||index.some(i=>i>=n)||
    joints.some(j=>j>=bones)||!xyz.every(Number.isFinite))throw Error('Invalid layered mesh')
  for(let i=0;i<weights.length;i+=4){
    const sum=weights[i]+weights[i+1]+weights[i+2]+weights[i+3]
    if(!(Math.abs(sum-1)<.00001))throw Error('Invalid skin weights')
  }
  const shapes=(part.shapes??[]).map(({points,offsets,channel})=>{
    const ids=unpack(points,Uint32Array),delta=unpack(offsets,Float32Array)
    if(!Number.isInteger(channel)||channel<0||channel>=64||!ids.length||ids.some(i=>i>=n)||
        delta.length!==ids.length*3||!delta.every(Number.isFinite))throw Error('Invalid shape target')
    return {ids,delta,channel}
  })
  return {xyz,index,joints,weights,colors,shapes,rest:shapes.length?xyz.slice():xyz,positions:new Float32Array(xyz.length)}
}

export function deform({xyz:base,rest:xyz,shapes,positions,joints,weights},m,channels=[]){
  if(shapes.length)xyz.set(base)
  for(const {ids,delta,channel} of shapes){
    const w=channels[channel]??0
    if(!w)continue
    for(let k=0;k<ids.length;k++){
      const at=3*ids[k]
      for(let d=0;d<3;d++)xyz[at+d]+=w*delta[3*k+d]
    }
  }
  for(let i=0,j=0;i<xyz.length;i+=3,j+=4){
    let x=0,y=0,z=0
    const a=xyz[i],b=xyz[i+1],c=xyz[i+2]
    for(let k=j;k<j+4;k++){
      const w=weights[k]
      if(!w)continue
      const q=12*joints[k]
      x+=w*(m[q]*a+m[q+1]*b+m[q+2]*c+m[q+3])
      y+=w*(m[q+4]*a+m[q+5]*b+m[q+6]*c+m[q+7])
      z+=w*(m[q+8]*a+m[q+9]*b+m[q+10]*c+m[q+11])
    }
    positions[i]=x
    positions[i+1]=y
    positions[i+2]=z
  }
  return positions
}

export function layeredPlayer(THREE,scene,material,{id,body,frames}){
  const group=new THREE.Group()
  scene.add(group)
  const parts=body.parts.map(part=>{
    const data=streams(part,body.bones)
    const geo=new THREE.BufferGeometry()
    geo.setIndex(new THREE.BufferAttribute(data.index,1))
    geo.setAttribute('color',new THREE.BufferAttribute(data.colors,3,true))
    geo.setAttribute('position',new THREE.BufferAttribute(data.positions,3).setUsage(THREE.DynamicDrawUsage))
    const finish=part.metal?material.clone():material
    if(part.metal){
      finish.uniforms=material.uniforms
      finish.defines={...finish.defines,STAGE_METAL:1}
    }
    const object=new THREE.Mesh(geo,finish)
    object.userData={g:'actor:'+id,key:part.name}
    group.add(object)
    return {data,geo}
  })
  const shadows=['L','R'].map(()=>{
    const m=new THREE.Mesh(new THREE.CircleGeometry(1,24),
      new THREE.MeshBasicMaterial({transparent:true,opacity:.42,color:0x100d19,depthWrite:false}))
    m.scale.set(.083,.15,1)
    m.raycast=()=>{}
    group.add(m)
    return m
  })
  let last=-1
  return (index,visible)=>{
    group.visible=visible
    if(!visible)return
    const f=frames[index]
    let bytes=0
    if(last!==index){
      for(const {data,geo} of parts){
        const v=deform(data,f.matrix,f.channels)
        geo.attributes.position.needsUpdate=true
        geo.computeVertexNormals()
        geo.computeBoundingSphere()
        bytes+=v.byteLength*2
      }
      group.position.fromArray(f.at)
      group.rotation.z=-f.yaw
      for(const [i,s] of ['L','R'].entries()){
        const foot=f.feet[s]
        shadows[i].position.set(...foot.at,.004-f.at[2])
        shadows[i].visible=foot.down
      }
      last=index
    }
    return {id,ref:body.ref,build:body.name,index,at:f.at,feet:f.feet,bytes,wrists:f.wrists,
      equipment:body.equipment,action:f.action,tip:f.tip,expression:f.expression}
  }
}

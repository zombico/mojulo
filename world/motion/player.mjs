// Runs inside the stage. Mesh, material, index and vertex buffers live as
// long as the room. Only the active body streams move on a clock edge.
import {layeredPlayer} from './layered.mjs'
import {geometry,pose} from './mesh.mjs'
import {skin,ornaments} from './wardrobe.mjs'
import {mesh} from './trim.mjs'

export function mount(THREE,scene,actors,gate){
  const lamp={value:new THREE.Vector3()},color={value:new THREE.Color()}
  const second={value:new THREE.Vector3()},accent={value:new THREE.Color(0)}
  const material=new THREE.ShaderMaterial({
    uniforms:{lamp,lampTint:color,second,accent},side:THREE.DoubleSide,vertexColors:true,
    vertexShader:`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 surface, tint, n;
      void main(){
        surface=(modelMatrix*vec4(position,1.)).xyz;
        n=mat3(modelMatrix)*normal;
        tint=color;
        gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader:`
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform vec3 lamp,lampTint,second,accent;
      varying vec3 surface,tint,n;
      void main(){
        #include <logdepthbuf_fragment>
        vec3 N=normalize(n),V=normalize(cameraPosition-surface);
        if(dot(N,V)<0.)N=-N;
        vec3 L=lamp-surface;
        float rim=pow(1.-max(dot(N,V),0.),3.);
        vec3 sky=vec3(.42,.52,.70)*(.8+.2*N.z);
        vec3 key=lampTint*(.1+max(0.,dot(N,normalize(L))))*6./(2.+dot(L,L));
        if(dot(accent,accent)>0.){
          vec3 A=second-surface;
          key+=accent*(.1+max(0.,dot(N,normalize(A))))*6./(2.+dot(A,A));
        }
        vec3 fill=vec3(.9,.78,.69)*max(0.,dot(N,normalize(vec3(1.,-.4,.6))));
        gl_FragColor=vec4(pow(tint,vec3(2.))*(sky+key+fill)+.14*rim,1.);
        #ifdef STAGE_METAL
          float spec=pow(max(dot(N,normalize(normalize(L)+V)),0.),28.);
          vec3 env=mix(vec3(.10,.13,.19),vec3(.75,.83,.94),smoothstep(-.5,.8,reflect(-V,N).z));
          gl_FragColor.rgb+=.44*env+.85*spec*lampTint+.1*rim;
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  function surface(group,name,label,indices){
    let buffer,obj
    return v=>{
      const count=v.length/10
      if(!buffer){
        // Both the authored trim and body palette use rest-space coordinates.
        // Upload color once. Keep the two changing vectors interleaved.
        const geo=new THREE.BufferGeometry(),colors=new Float32Array(count*3)
        for(let k=0;k<count;k++)for(let j=0;j<3;j++)colors[k*3+j]=v[k*10+6+j]
        geo.setAttribute('color',new THREE.BufferAttribute(colors,3))
        buffer=new THREE.InterleavedBuffer(new Float32Array(count*6),6).setUsage(THREE.DynamicDrawUsage)
        for(const [key,start] of [['position',0],['normal',3]])
          geo.setAttribute(key,new THREE.InterleavedBufferAttribute(buffer,3,start))
        if(indices)geo.setIndex(new THREE.BufferAttribute(indices,1))
        obj=new THREE.Mesh(geo,material)
        obj.userData={g:'actor:'+name,key:label}
        group.add(obj)
      }
      if(count!==buffer.count)throw Error('Motion topology changed')
      for(let k=0;k<count;k++)for(let j=0;j<6;j++)buffer.array[k*6+j]=v[k*10+j]
      buffer.needsUpdate=true
      obj.geometry.computeBoundingSphere()
      return buffer.array.byteLength
    }
  }
  const cast=actors.map(({id,body,frames})=>{
    if(body.kind==='layered')return layeredPlayer(THREE,scene,material,{id,body,frames})
    const form=geometry(body,0),group=new THREE.Group()
    scene.add(group)
    const main=surface(group,id,'body',form.indices),dress=surface(group,id,'trim')
    const second=body.ref==='ferry-male-43-1'
    const shadows=['L','R'].map(()=>{
      const m=new THREE.Mesh(new THREE.CircleGeometry(1,24),
        new THREE.MeshBasicMaterial({transparent:true,opacity:.28,color:0x100d19,depthWrite:false}))
      m.scale.set(.17,.09,1)
      m.raycast=()=>{}
      scene.add(m)
      return m
    })
    let last=-1
    return (index,visible)=>{
      group.visible=visible
      for(const m of shadows)m.visible=visible
      if(!visible)return
      const f=frames[index]
      let bytes=0
      if(index!==last){
        const v=pose(form,body,f.pose)
        bytes+=main(skin(v,false,second))
        const trim=mesh()
        ornaments(trim,f.pose,false,index,second)
        bytes+=dress(trim.v)
        group.position.fromArray(f.at)
        group.rotation.z=-f.yaw
        for(const [i,s] of ['L','R'].entries()){
          const foot=f.feet[s]
          shadows[i].position.set(...foot.at,f.at[2]+.008)
          shadows[i].material.opacity=foot.down ? .36 : .12
        }
        last=index
      }
      return {id,ref:body.ref,build:body.name,index,at:f.at,feet:f.feet,bytes,
        wrists:[f.pose.wristL,f.pose.wristR]}
    }
  })
  let previous
  return async({index,visible,light,lights=[light]},draw)=>{
    light=lights[0]
    const other=lights[1]
    if(other){
      second.value.fromArray(other.at)
      accent.value.set(other.cast==='authored'?other.color:'#ffca91')
        .multiplyScalar((other.intensity??1)/Math.max(1,light.intensity??1))
    }else accent.value.set(0)
    lamp.value.fromArray(light.at)
    color.value.set(light.cast==='authored'?light.color:'#ffca91')
    const start=previous!==undefined&&index>previous?previous+1:index
    let current,bytes=0,shared=0
    const advance=i=>{
      current=cast.map((show,j)=>show(i,visible.includes(actors[j].id))).filter(Boolean)
      for(const a of current)bytes+=a.bytes
    }
    for(let i=start;i<=index;i++){
      // The first pose is immediate. Each later one has the same display
      // deadline as before. The live camera may already owe that draw.
      if(i!==start&&gate&&visible.length){
        if(await gate.next(()=>advance(i),draw))shared++
      }else{
        if(i!==start)await new Promise(requestAnimationFrame)
        advance(i)
        if(i===index||current.length)draw()
      }
    }
    previous=index
    return {actors:current,bytes,index,...(gate?{shared,samples:index-start+1}:{})}
  }
}

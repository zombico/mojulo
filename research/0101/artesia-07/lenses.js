 // A long view establishes the missing light. The reverse belongs to Artesia.
 const signalSkin=new T.MeshBasicMaterial({color:0xa6ffff})
 const lens=put(beam7,new T.OctahedronGeometry(.7),signalSkin,0,3.93,0)
 const facets9=lens.geometry.getAttribute('position')
 const facetsHue9=[]
 for(let j=0;j<facets9.count;j++){
  const t=[1,.69,.88,.74,.61,.94,.56,.84][Math.floor(j/3)%8]
  facetsHue9.push(t,t*t,t)
 }
 lens.geometry.setAttribute('color',new T.Float32BufferAttribute(facetsHue9,3))
 signalSkin.vertexColors=true
 const facetColors=lens.geometry.getAttribute('color')
 const plainColors=new T.Float32BufferAttribute(facetsHue9.map(()=>1),3)
 const rings9=[0,1,2].map(()=>put(beam7,new T.RingGeometry(1,1.039,56),new T.MeshBasicMaterial({color:0xadffff,transparent:true,side:T.DoubleSide,depthWrite:false}),0,3.93,0))
 function compose9(a,s,pos,target){
  const zoom=cap(1.28/camera.aspect,1,1.84),u=a.u
  const h=s.y
  function place(x,y,z,tx,ty,tz,fov){
   pos.set(x,y,z);target.set(tx,ty,tz)
   camera.fov=2*Math.atan(Math.tan(fov*Math.PI/360)*zoom)*180/Math.PI
  }
  if(a.id==='signal'){
   if(a.n===0)place(-8+u*3.1,15.3-u*1.6,-21-u*5,0,13.7,-42,40)
   if(a.n===1)place(.76-u*.42,h+1.55,37.37+u*.39,-.13,h+1.398,39,30)
   if(a.n===2)place(-.86-.8*u,h+1.55+u*.88,41.02+u*1.81,-.42,h+1.34,34,44+5*u)
  }else{
   if(a.n===0){
    const q=Math.atan2(s.x,s.z+42),r=Math.hypot(s.x,s.z+42)
    const side=(s.x<0?-1:1)*(-1.12+u*.21)
    place(Math.sin(q+side)*6.4,h+1.79+.43*u,-42+Math.cos(q+side)*6.4,s.x*.64,h+2.44,s.z-.34*r,53)
   }else place(10-6*u,13+5*u,-26-3*u,0,13,-42,48)
  }
 }
 function message9(a,s,clock){
  const sending=a?.id==='answer',q=a?.id==='signal'||sending?a.local:(clock+1.1)%6.2
  const p=a?.id==='signal'&&a.n>0?0:s.lit&&!sending?0:story9.pulse(q)
  const blue=!s.lit||sending&&a.n===1
  const paint=lighting9.enabled.value?facetColors:plainColors
  if(lens.geometry.getAttribute('color')!==paint)lens.geometry.setAttribute('color',paint)
  lens.visible=p>.002;lens.scale.setScalar(.22+p*.98)
  lens.rotation.y=clock;signalSkin.color.setHex(blue?0xa8ffff:0xffffca)
  fire.visible=!!s.lit
  if(!s.lit){shaft.material.opacity=.052+.21*p;flare.material.opacity=.12+p*.87}
  flare.material.color.setHex(blue?0x94faff:0xffffff)
  if(p>.001)flare.scale.setScalar((s.lit?10:6)+p*6)
  twilight(s,a,p,q,blue,clock)
  rings9.forEach((ring,i)=>{
   const t=(q-.85*i)/1.05
   ring.visible=t>0&&t<1&&(!s.lit||sending)&&!(a?.id==='signal'&&a.n>0)
   if(!ring.visible)return
   ring.quaternion.copy(camera.quaternion);ring.scale.setScalar(.64+t*4)
   ring.material.color.setHex(blue?0x76ffff:0xffefac)
   ring.material.opacity=.91*Math.sin(t*Math.PI)
  })
 }

// Shared intervention, separate from the reconstruction agents' first and final assets.
export function ascent(T,scene,index,cam){
 const x=index?-5.65:-6.54,z=index?-.08:-.34,height=7.22
 const geometry=new T.BoxGeometry(),wood=new T.MeshBasicMaterial({color:0x976249}),rails=new T.InstancedMesh(geometry,wood,26)
 let i=0
 function part(a,y,w,h){
 const mat=new T.Matrix4().makeScale(w,h,.085)
 mat.setPosition(x+a,y,z)
 rails.setMatrixAt(i++,mat)
 }
 part(-.34,3.96,.085,7.92);part(.34,3.96,.085,7.92)
 for(let k=1;k<=24;k++)part(0,k*.3,.65,.055)
 scene.add(rails)
 let motion=null,roof=false
 function near(){return Math.hypot(cam.position.x-x,cam.position.z-z)<1.12&&cam.position.y<2.6}
 function climb(){
 if(motion||(!roof&&!near()))return
 motion={up:!roof,elapsed:0,a:cam.position.clone(),rot:cam.quaternion.clone()}
 }
 function update(dt){
 if(!motion)return false
 const m=motion
 m.elapsed+=dt
 const u=Math.min(1,m.elapsed/2.7),v=m.up?u:1-u,p=cam.position
 if(v<.12)p.lerpVectors(m.up?m.a:new T.Vector3(x,1.65,z+.24),new T.Vector3(x,1.65,z+.24),v/.12)
 else p.set(x,1.65+height*Math.min(1,(v-.12)/.72),z+.24-Math.max(0,v-.84)*9)
 const goal=new T.Quaternion().setFromEuler(new T.Euler(m.up?-.48:0,m.up?-2.52:-1.57,0,'YXZ'))
 cam.quaternion.slerpQuaternions(m.rot,goal,Math.max(0,(u-.65)/.35))
 if(u===1){roof=m.up;motion=null}
 return true
 }
 return {near,climb,update,get rooftop(){return roof},reset(){motion=null;roof=false}}
}

finish()
function ground(x,d){
 if(stage===2){
  if(d>=0&&d<=27&&x>wall(d)+(d<10.6?1.61:.86)&&x<lip(d)-.32)return {z:0,group:"platform"}
  if(d>=6&&d<=22&&abs(x-lane(d))<.59)return {z:low(d),group:"descent"}
  return null
 }
 if(d< -7||d>74)return null
 if(x>=wall(d)&&x<=lip(d))return {z:0,group:'platform'}
 if(d<=25&&abs(x-lane(d))<1)return {z:low(d),group:'descent'}
 return null
}
const xyz=p=>[p[0],p[2],-p[1]]
function hover({at,pos,heading=PI/2,pitch=0,look,height=1.72,vfov=2*Math.atan(512/1120)*180/PI,render=true,live=false}={}){
 const g=at?ground(...at):null
 if(!pos&&!g)return {ground:null}
 const eye=pos??[...at,g.z+height]
 const aim=look??add(eye,[cos(heading)*cos(pitch),sin(heading)*cos(pitch),sin(pitch)])
 camera.position.set(...xyz(eye));camera.lookAt(...xyz(aim));camera.fov=vfov
 camera.setViewOffset(1536,1024,0,-72,1536,1024);camera.updateProjectionMatrix()
 if(!render)return {eye,ground:g}
 renderer.render(scene,camera)
 return {eye,ground:g,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,
 png:live?null:renderer.domElement.toDataURL('image/png')}
}
window.__mojCapture={ready:true,hover,ground}

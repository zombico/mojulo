// Independently intersect vertical lines with rendered triangles. Test a small
// cross around each foot position. This samples clearance, not swept collision.
window.checkMesh = samples => {
 const a=scene.children.find(m=>m.geometry?.attributes.pigment).geometry.attributes.position.array
 const bins=new Map()
 for(let i=0;i<a.length;i+=9){
  let lo=floor(min(-a[i+2],-a[i+5],-a[i+8])),hi=floor(max(-a[i+2],-a[i+5],-a[i+8]))
  if(min(a[i+1],a[i+4],a[i+7])>2||max(a[i+1],a[i+4],a[i+7])< -2)continue
  for(let d=max(-1,lo);d<=min(28,hi);d++){
   if(!bins.has(d))bins.set(d,[])
   bins.get(d).push(i)
  }
 }
 const fail=[]
 for(const {at,ground} of samples)for(const [dx,dd] of [[0,0],[.18,0],[-.18,0],[0,.18],[0,-.18]]){
  const x=at[0]+dx,d=at[1]+dd
  let top=-Infinity
  for(const i of bins.get(floor(d))||[]){
   const ax=a[i],az=-a[i+2],u=a[i+3]-ax,v=-a[i+5]-az,s=a[i+6]-ax,t=-a[i+8]-az
   const det=u*t-v*s
   if(abs(det)<1e-10)continue
   const b=((x-ax)*t-(d-az)*s)/det,c=(u*(d-az)-v*(x-ax))/det
   if(b<0||c<0||b+c>1)continue
   const h=a[i+1]*(1-b-c)+b*a[i+4]+c*a[i+7]
   if(h<=ground.z+1.85)top=max(top,h)
  }
  if(abs(top-ground.z)>.08)fail.push({x,d,top,expected:ground.z})
 }
 return {rays:samples.length*5,failures:fail.length,first:fail.slice(0,3)}
}

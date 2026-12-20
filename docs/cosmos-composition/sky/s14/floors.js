// Axis-aligned plans in metres. Rectangles use [west, north, width, depth].
function areaOf([x,z,w,d]){
 if(![x,z,w,d].every(Number.isFinite)||w<=0||d<=0)throw Error('A floor needs positive, finite dimensions')
 return w*d
}
function intersection(a,b){
 const x=Math.max(a[0],b[0]),z=Math.max(a[1],b[1])
 return Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-x)*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-z)
}
function checkClaims(bounds,claims){
 let available=areaOf(bounds)
 const ids=new Set()
 claims.forEach(({id,rect},i)=>{
  if(!id||ids.has(id))throw Error('Duplicate or empty claim ID')
  ids.add(id)
  const size=areaOf(rect)
  if(Math.abs(intersection(bounds,rect)-size)>1e-8)throw Error(id+' exceeds parent')
  for(let j=0;j<i;j++)if(intersection(claims[j].rect,rect)>1e-8)throw Error(id+' overlaps '+claims[j].id)
  available-=size
 })
 return Math.round(available*1e9)/1e9
}
function floorPlate(bounds,voids=[]){
 const area=checkClaims(bounds,voids)
 let panels=[bounds]
 for(const {rect:[a,b,w,d]} of voids)panels=panels.flatMap(([x,z,l,h])=>{
  const u=Math.max(a,x),v=Math.max(b,z),e=Math.min(a+w,x+l),f=Math.min(b+d,z+h)
  if(e<=u||f<=v)return [[x,z,l,h]]
  return [[x,z,l,v-z],[x,f,l,z+h-f],[x,v,u-x,f-v],[e,v,x+l-e,f-v]].filter(q=>q[2]>1e-8&&q[3]>1e-8)
 })
 if(Math.abs(checkClaims(bounds,panels.map((rect,i)=>({rect,id:'panel-'+i})))-(areaOf(bounds)-area))>1e-7)throw Error('Panel accounting failed')
 return {bounds,voids,area,panels}
}

// Local mesh library. Metres, Z up, facing -Y. Two triangles per quad.
// Use two-sided surfaces. Some members are open visual shells.
export const materials=Object.freeze('coal brass teak post yellow stone marble green dark blueGlass jade flare label text red oak granite zinc tile oxide'.split(' '))
export function instance(library,part,tier,{at=[0,0,0],scale=[1,1,1],yaw=0}={}){
 if(!Object.hasOwn(library,part)||![0,1,2].includes(tier))throw RangeError('Unknown construction')
 if(!Number.isFinite(yaw)||at.length!==3||scale.length!==3||!Array.from(at).every(Number.isFinite)||!Array.from(scale).every(x=>Number.isFinite(x)&&x>0))throw RangeError('Invalid placement')
 const {positions:p,slots}=library[part][tier]
 const positions=new Float32Array(p.length),indices=new Uint32Array(slots.length*6),material=new Uint8Array(slots.length*2)
 const c=Math.cos(yaw),s=Math.sin(yaw)
 for(let i=0;i<p.length;i+=3){
  const x=p[i]*scale[0],y=p[i+1]*scale[1]
  positions[i]=at[0]+x*c-y*s
  positions[i+1]=at[1]+x*s+y*c
  positions[i+2]=at[2]+p[i+2]*scale[2]
 }
 for(let i=0;i<slots.length;i++){
  const k=i*4
  indices.set([k,k+1,k+2,k,k+2,k+3],i*6)
  material[2*i]=material[2*i+1]=slots[i]
 }
 return {positions,indices,material}
}
export function offer(library,{id,part,loss,min=0}){
 if(!Object.hasOwn(library,part))throw RangeError('Unknown construction')
 return {id,min,loss,cost:library[part].map(m=>2*m.slots.length)}
}

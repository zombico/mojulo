import {bindJoints,articulate} from './articulation.mjs'
import {bindBridge,applyBridge} from './pelvic-bridge.mjs'
import {decode,poseVertices,mirror,matrices} from './skin.mjs'

export function geometry(model,style){
 const g=decode(model.views[style]),v=g.v
 const feet=[]
 for(let i=0;i<v.length;i+=10)if(v[i+7]===11||v[i+7]===14){
  const s=v[i+7]===11?'R':'L'
  // Seat the same boot vertices that were fitted during the support solve.
  if(v[i+2]*.25-model.rest['ankle'+s][2]<-18)v[i+8]=1024
  feet.push(i)
 }
 return {...g,feet,joints:bindJoints(g,model),bridge:bindBridge(g,model.bridge)}
}
export function pose(g,m,p,bridge=true,joints=true){
 const rest=m.bindRest??m.rest,ms=matrices(rest,p),v=poseVertices(g,rest,p,ms)
 if(joints)articulate(g,v,p)
 if(bridge)applyBridge(g,v,p,ms)
 return v
}
// Re-skin only the foot vertices in test runs. Uses exactly the renderer's matrices.
export function feetOnly(g){
 const v=new Int16Array(g.feet.length*10)
 g.feet.forEach((id,i)=>v.set(g.v.subarray(id,id+10),i*10))
 return {v}
}

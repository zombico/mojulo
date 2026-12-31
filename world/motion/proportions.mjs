// C11b. Lengths for the locomotion rig, independent of appearance.
// Design reference: Biomechanics of the Upper Limbs, Table 1.1.
import {sub,add,len,mul,unit} from './math.mjs'
const chain=['shoulder','elbow','wrist','fist']
export const reference={upper:.186,fore:.146}
function withLengths(p,upper,fore){
 const out={...p}
 for(const side of ['L','R'])for(let j=0;j<3;j++){
  const a=chain[j]+side,b=chain[j+1]+side,vector=sub(p[b],p[a])
  out[b]=add(out[a],j===2?vector:mul(unit(vector),j?fore:upper))
 }
 return out
}
export function bindProportions(model,useReference=true){
 model.bindRest??=model.rest
 const r=model.bindRest
 const upper=useReference?model.height*reference.upper:len(sub(r.elbowR,r.shoulderR))
 const fore=useReference?model.height*reference.fore:len(sub(r.wristR,r.elbowR))
 model.rest=useReference?withLengths(r,upper,fore):r
 model.arm=[upper,fore,len(sub(r.fistR,r.wristR))]
 model.adjusted=useReference
 return model
}
export function switchRig(g,useReference){
 const m=bindProportions(g.model,useReference)
 const joints=withLengths(g.p,...m.arm)
 if(!useReference)for(const s of ['R','L']){
  const p=g.p
  const upper=len(sub(m.rest['elbow'+s],m.rest['shoulder'+s]))
  const fore=len(sub(m.rest['wrist'+s],m.rest['elbow'+s]))
  const alt=withLengths(p,upper,fore)
  for(const k of chain.slice(1))joints[k+s]=alt[k+s]
 }
 g.p=joints
}

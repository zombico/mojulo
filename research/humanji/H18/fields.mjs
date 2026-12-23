import {bodyFrame,bodyField,limbField,crossing} from './control/lib/graph/polygonizer/body-relational-field.js'
import {physique,roundOut,cervicalNeck,flatBelly,throatLine} from './control/lib/graph/polygonizer/body-relational-builds.js'
import t from './iva.json' with {type:'json'}
export function make(dials){
const joints=structuredClone(t.rest)
for(let [s,id] of [[1,'R'],[-1,'L']]){
 for(let k of ['shoulder','elbow','wrist'])joints[k+id][0]=.18*s
 for(let k of ['hip','knee','ankle']){joints[k+id][0]=.093*s;joints[k+id][1]=0}
}
let B=physique('shalla',dials)
B=roundOut(throatLine(flatBelly(cervicalNeck(B,'shalla'),'shalla'),'shalla'))
const R={joints},F=bodyField(R,B)
function section(key,y,n=32){
 const o=key==='torso'?[0,0,y]:[joints[B.limbs[key].from][0],0,y]
 const sd=key==='torso'?F.sd:limbs[key].sd
 return Array.from({length:n},(_,i)=>{
 let a=Math.PI*2*i/n
 const dir=[Math.sin(a),Math.cos(a),0]
 let p=crossing(sd,o,dir,.45,.008)
 return p?Math.hypot(p[0]-o[0],p[1]):0
 })
}
const limbs=Object.fromEntries(['upperArm','foreArm','thigh','shank'].map(k=>[k,limbField(R,B,k)]))
return {B,F,limbs,section}
}

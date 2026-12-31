import {bindProportions} from './proportions.mjs'
import {geometry} from './mesh.mjs'
export function prepare(m){
 const g=m.forms=m.views.map((_,j)=>geometry(m,j))
 let sole=0
 for(const b of g)for(const i of b.feet)sole=Math.max(sole,m.rest.ankleR[2]-b.v[i+2]*.25)
 m.sole=sole
 m.rocker={}
 for(const s of ['L','R']){
  const ends=[]
  for(const b of g)for(const i of b.feet)if(b.v[i+7]===(s==='L'?14:11)&&Math.abs(b.v[i+2]*.25-m.rest['ankle'+s][2]+sole)<.01)ends.push(b.v[i+1]*.25-m.rest['ankle'+s][1])
  m.rocker[s]={front:Math.max(...ends),back:Math.min(...ends)}
 }
 return bindProportions(m)
}

import {page as parent,poses} from '../world-alpha6g/page.mjs'
import {readFileSync} from 'node:fs'
export const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
export function page(){
 const key='mode==="G"?observe()'
 const html=parent()
 if(html.split(key).length!==2)throw Error('6G changed')
 return html.replace(key,'mode==="G"?(observer.override??observe())')+'\n'
}
const angles=({pos,look})=>{
 if(!look)return [Math.PI/2,0]
 const [x,d,h]=look.map((x,i)=>x-pos[i])
 return [Math.atan2(d,x),Math.atan2(h,Math.hypot(x,d))]
}
export function route(reverse=false){
 const frames=[]
 function part(label,a,b,n,contact=null){
  const p=poses[a],q=poses[b],u=angles(p),v=angles(q)
  for(let j=1;j<=n;j++){
   const t=j/n,mix=(x,y)=>x+(y-x)*t
   frames.push({label,pos:p.pos.map((x,i)=>mix(x,q.pos[i])),
    heading:u[0]+t*Math.atan2(Math.sin(v[0]-u[0]),Math.cos(v[0]-u[0])),
    pitch:mix(u[1],v[1]),contact})
  }
 }
 if(reverse){
  part('At the seam',4,4,31)
  part('Withdraw',4,3,54)
  part('Turn',3,6,45)
  part('Return',6,3,39)
  part('Round bend',3,2,81)
  part('Platform',2,1,96)
  part('Stop',1,1,14)
 }else{
  part('Platform',1,1,78)
  part('Approach',1,2,174)
  part('Bend',2,3,114)
  part('Raking view',3,3,46)
  part('Turn away',5,5,39)
  part('Contact',5,5,37,[28.625,1.625])
  part('Release',5,5,34)
  part('Look back',6,6,39)
  part('Turn',6,3,60)
  part('Approach seam',3,4,66)
  part('At the seam',4,4,33)
 }
 return frames
}

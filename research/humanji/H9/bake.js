import {articulate,basePositions} from './vendor/graph/polygonizer/figure-vajra.js'
import {yyStrands,SEGMENTS} from './vendor/graph/polygonizer/vajra-body.js'
import {CANONICAL_MUSCULATURE} from './vendor/graph/polygonizer/figure-musculature.js'
import {writeFileSync} from 'node:fs'
const rest=basePositions(),scale=1.65/.93
const map=v=>[v.x*scale,v.y*scale,v.z*scale]
const ease=x=>{let y=Math.min(1,Math.max(0,x));return y**3*(10-15*y+6*y*y)}
let poses=[]
for(let i=0;i<=360;i++){
 const q=ease((i-24)/120)-ease((i-216)/120)
 const pose={shR:{pitch:14+27*q},elbowR:15+78*q,spine:{sagittal:-.055*q},shoulders:3*q}
 let p=articulate(pose,rest)
 const strands=SEGMENTS.filter(s=>s.b==='elbowR'||s.b==='wristR').flatMap(s=>yyStrands(p[s.a],null,p[s.b],s.tw,s.r).map(line=>line.pts.filter((_,i)=>i%4===0).map(map)))
 poses.push({q,j:Object.fromEntries(Object.keys(rest).map(k=>[k,map(p[k])])),strands})
}
const data={poses,ratio:CANONICAL_MUSCULATURE.ratios.upperArm}
writeFileSync('poses.json',JSON.stringify(data))

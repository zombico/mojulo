import {articulate,basePositions} from './vendor/graph/polygonizer/figure-vajra.js'
import {yyStrands,SEGMENTS} from './vendor/graph/polygonizer/vajra-body.js'
const p=basePositions()
console.log(p)
for(let pitch of [0,25,60]){
let a=articulate({shR:{pitch},elbowR:40});console.log(a.elbowR,a.wristR)}
console.log(yyStrands(p.shoulderR,null,p.elbowR,-.8,.0287)[0].pts.slice(0,2))

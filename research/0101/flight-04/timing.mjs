import {spec,formation,shapes} from './trial.mjs'
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const rows=['realm,shape,spacing,loss,start,mode,endError,closest,rejoinSeconds,complete']
for(const realm of ['earth','space'])for(const shape of shapes)
 for(const spacing of [32,56,90])for(const loss of ['left','right'])for(const start of [3,13,22]){
  for(const mode of ['pace','yield']){
   const {result:r}=formation.run(spec(realm,{shape,spacing,loss,start,mode,...(realm==='earth'?{wind:-9}:{})}))
   rows.push([realm,shape,spacing,loss,start,mode,r.endError,r.closest,r.rejoinSeconds,r.complete].join(','))
  }
 }
const text=rows.join('\n')+'\n',fixture=new URL('timing.csv',import.meta.url)
if(existsSync(fixture))assert.equal(text,readFileSync(fixture,'utf8'))
writeFileSync(process.argv[2]+'/timing.csv',text)
console.log(rows.length-1,'timing cases')

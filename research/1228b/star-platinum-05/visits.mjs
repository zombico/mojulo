import {readFileSync} from 'node:fs'
import {fly,gas} from '../star-platinum-04/course.mjs'
import {computer} from './computer.mjs'
import {csv} from './replay.mjs'
const reference=JSON.parse(readFileSync(new URL('../star-platinum-04/courses.json',import.meta.url)))
export function trace(c,path,w){
  const settled=[]
  let n=0
  for(const k of path){
    if(settled.at(-1)===6)break
    const bits=c.unresolved(fly(path.slice(0,++n)),w)
    settled.push(6-(bits.toString(2).split('1').length-1))
  }
  const full=settled.at(-1)===6
  if(!full&&n!==gas)throw Error('Premature stop')
  while(settled.length<gas)settled.push(6)
  return {path:path.slice(0,n),ticks:settled.join(''),full,total:settled.reduce((a,b)=>a+b,0)}
}
export function compare(visits){
  return visits.map(({id,d,world,path})=>{
    const c=computer(d)
    const r=trace(c,path,world),b=trace(c,reference[d].route,world)
    const better=r.full&&r.total>=b.total&&path.length<=b.path.length&&
      (r.total>b.total||path.length<b.path.length)
    return {id,d,world,path,settled:r.ticks,full:r.full,base:b.path,baseSettled:b.ticks,
      saved:b.path.length-path.length,progressDelta:(r.total-b.total)/6,better}
  })
}
if(import.meta.main)process.stdout.write(csv(compare(JSON.parse(readFileSync(new URL('visits.json',import.meta.url))))))

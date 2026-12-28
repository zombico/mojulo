// Uniform completions of every possible subset of the actual six positions.
// This is an exact baseline for blind filling, not a model of human reasoning.
import {catalogue,condition,describe,reveal} from './navigator.mjs'
import {targets,gas} from './course.mjs'
import {courses} from './launch.mjs'
import {csv} from './audit.mjs'

export function sweep(){
  const rows=[]
  for(const d of targets){
    const pool=catalogue(d)
    const {route,order}=courses[d]
    for(let bits=0;bits<1<<gas;bits++){
      const slots=[...route].flatMap((_,i)=>bits&(1<<i)?[i]:[])
      const shown=slots.length
      const pattern=reveal(route,slots)
      const options=condition(pool,pattern)
      const {n,full,mean}=describe(options)
      rows.push({d,shown,pattern,priority:pattern===reveal(route,order.slice(0,shown)),
        options:n,full,probability:full/n,mean,worst:options.reduce((a,b)=>Math.min(a,b.coverage),6)})
    }
  }
  return rows
}
if(import.meta.main)process.stdout.write(csv(sweep()))

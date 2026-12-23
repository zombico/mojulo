// Independent evaluator for short fictional schedules. Enumerate walks directly,
// including waiting. No host evaluator, checkpoint or maker functions.
import assert from 'node:assert/strict'
export function solve(site,levels,refuges,start){
  const heights=Object.fromEntries(site.points.map(p=>[p.id,p.z]))
  const dry=(x,t)=>heights[x]>levels[t]
  const options=[]
  function visit(path){
    const t=path.length-1,u=path[t]
    if(!dry(u,t))return
    if(refuges.includes(u)&&levels.slice(t).every(h=>heights[u]>h)){
      const moved=path.findIndex(x=>x!==start)
      if(moved>0)options.push({leave:moved-1,path})
      return
    }
    if(t===levels.length-1)return
    visit([...path,u])
    for(const [a,b,h] of site.paths){
      const v=a===u?b:b===u?a:null
      if(v&&h>levels[t]&&dry(v,t))visit([...path,v])
    }
  }
  if(levels.every(h=>heights[start]>h))return {state:'stay'}
  visit([start])
  if(!options.length)return {state:'blocked'}
  const latest=Math.max(...options.map(o=>o.leave))
  return {state:'leave',latest,paths:options.filter(o=>o.leave===latest).map(o=>o.path)}
}
export function check(site,levels,refuges,start,actual){
  const expected=solve(site,levels,refuges,start)
  assert.equal(actual.state,expected.state,start)
  if(expected.state!=='leave')return
  assert.equal(actual.latest,expected.latest,start)
  assert.ok(expected.paths.some(p=>p.length<=actual.path.length &&
    p.every((v,i)=>v===actual.path[i])&&actual.path.slice(p.length).every(x=>x===p.at(-1))),JSON.stringify(actual))
}

import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const data=Array.from({length:4},(_,i)=>JSON.parse(readFileSync(new URL('bay'+i+'.json',import.meta.url))))
const total=(xs,f)=>xs.reduce((s,x)=>s+f(x),0)
const sum=(xs,k)=>total(xs,x=>x[k])
const rcv=p=>p.slice(1,5)
const labels=['Room only','Linked','Selective','Full','Fixed sweep']
export const tool={
 revision:'door-1',source:'audit.js / bay0..3.json',frame:'352 by 198 before film. Initial frame plus 19 changes or holds.',
 units:{tiles:'64 by 64 shadow texels',n:'receiver pixel observations',over:'any channel differs by 8 or more',mae:'absolute levels per RGB channel'},
 assumptions:['The same light and depth proxy are used by the reference.','Four variants share one aperture.','Costs count shadow-map area only.'],
 observe({space,method}){
  assert([0,1,2,3].includes(space)&&[0,1,2,3,4].includes(method),'Invalid room or lighting method')
  const d=data[space],a=d.rows.filter(r=>r.mode===method),warm=a.slice(1),p=a.flatMap(r=>rcv(r.parts)),n=sum(p,'n')
  assert.equal(a.length,20);assert.equal(d.space,space)
  assert.equal(d.W*d.H*20,sum(a.flatMap(r=>r.parts),'n'))
  const peak=Math.max(...warm.map(r=>r.tiles))
  return {n,over:sum(p,'over'),different:sum(p,'diff'),mae:+(sum(p,'sum')/n/3).toFixed(6),cold:a[0].tiles,tiles:sum(warm,'tiles'),updates:warm.filter(r=>r.tiles).length,peak,staleFrames:warm.filter(r=>sum(rcv(r.parts),'over')).length,closed:sum(rcv(d.tests[method].lampShut),'diff'),restored:sum(d.tests[method].reopening,'diff')===0}
 }}
export {data,labels,rcv,sum}

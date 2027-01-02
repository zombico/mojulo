import assert from 'node:assert/strict'
import {read,advance,chapters,locations,lessons,outer} from './ceres.mjs'
let runs=0,blocked=0
const forks=new Set(), seen=new Set()
function visit(h){
 const s=read(h)
 assert.equal(s.gifts.includes('ward'),h.includes('ramba'))
 assert.equal(s.count,h.filter(i=>['storm',...outer].includes(i)).length)
 assert.equal(s.next.includes('crown'),s.count===4&&!h.includes('crown'))
 for(const place of Object.keys(locations))assert(s.changes[place])
 for(const id of chapters.filter(i=>!s.next.includes(i))){
  assert.throws(()=>advance(h,id));blocked++
 }
 for(const id of outer){
  const lesson=lessons[id]
  assert.equal(s.revisits.includes(lesson.returnTo),h.includes(id))
  if(s.shortcuts.includes(id))seen.add(id)
 }
 if(!s.next.length){
  assert.equal(h.at(-1),'crown')
  assert.equal(h.length,6)
  forks.add(h.slice(2,5).join('-'))
  runs++
 }
 for(const id of s.next){
  const after=advance(h,id)
  const snapshot=v=>({...v,state:Object.keys(locations).map(v.state)})
  assert.deepEqual(snapshot(read(after.slice(0,-1))),snapshot(s))
  if(lessons[id]){
   const k=lessons[id].returnTo
   assert.notEqual(read(after).changes[k],s.changes[k])
  }
  visit(after)
 }
}
visit([])
assert.equal(runs,6);assert.equal(forks.size,6);assert.equal(seen.size,3)
console.log({runs,blocked,shortcuts:[...seen]})

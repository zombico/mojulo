import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {seal,verifyFiction} from './core/fiction.mjs'
const iva=JSON.parse(readFileSync('Iva.json'))
verifyFiction(iva)
assert.equal(iva.sheet.length,30)
const visible={time:'Wednesday 19:47',location:'kitchen floor by running dryer',items:'open bag, goggles, mustard, phone in hand',screen:'weather, 26 tomorrow',jar:'in cupboard, leaks'}
const alternatives=[
 ['Could I swim before work on Thursdays?','winter weekday timetable','Thursday option'],
 ['How early can I get in this Saturday?','current Saturday timetable','Saturday start'],
 ['When is the last swim this Saturday?','current Saturday timetable','Saturday end'],
 ['Will it cool down tonight?', 'hourly forecast','overnight temperature']
]
const snapshots=alternatives.map(([question,lookup,target],i)=>({source:i<2?'portrait':'extra control',question,lookup,target}))
const views={
 room:()=>({visible}),
 withSheet:()=>({visible,sheet:iva.sheet}),
 withTopic:({target})=>({visible,sheet:iva.sheet,topic:target==='overnight temperature'?'weather':'swimming'}),
 withQuestion:({question})=>({visible,sheet:iva.sheet,question})
}
const results={}
for(const [name,view] of Object.entries(views)){
 const grouped=new Map()
 for(const s of snapshots){
  const key=JSON.stringify(view(s))
  if(!grouped.has(key))grouped.set(key,[])
  grouped.get(key).push(s.target)
 }
 results[name]=[...grouped.values()]
}
assert.deepEqual(Object.values(results).map(x=>x.length),[1,1,2,4])
const output=seal({visible,snapshots,results},iva.inhabitants)
verifyFiction(output)
writeFileSync('replay.json',JSON.stringify(output,null,2)+'\n')
console.log(results)

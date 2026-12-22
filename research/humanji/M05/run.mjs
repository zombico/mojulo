import fs from 'node:fs'
import assert from 'node:assert/strict'
import {seal,verifyFiction} from './core/fiction.mjs'
import {freeze,roots} from './core/roots.mjs'
const prior=freeze(JSON.parse(fs.readFileSync(new URL('baseline.json',import.meta.url))))
verifyFiction(prior)
assert.equal(roots.fiction.id,prior.fiction.id)
assert.deepEqual(prior.previous.map(x=>x.Leila),['S','J'])
const fixed=freeze({place:'Foxglove Cut • shared courtyard',time:'22:30',available:'enough for both walks',
  solo:{Leila:2,June:0},shared:{Leila:1,June:1},unit:'one trip to the tap',
  june:'A genuine offer to take the spare jug',leila:'Household turn discharged either way',
  other:'June has a separate duty worth two walks. A credited walk replaces one of them. The rota counts flexible contributions. No fixed future task is reassigned.'})
const worlds={neither:[false,false],both:[true,true],nameOnly:[true,false],reliefOnly:[false,true]}
function world(condition){
 const [named,replaced]=worlds[condition]
 return freeze({fixed,named,replaced,workIfShared:fixed.shared.June+2-Number(replaced),workIfSolo:2})
}
// A Leila-side record never contains the unseen rule, outcome, or revision code.
function view(w,read){
 return freeze({facts:w.fixed,entry:read?{named:w.named,replaced:w.replaced}:null})
}
// Six possible explanations. These are explanations to test,
// not facts attributed to Leila. They all inherit the previous two observations.
const rules={
 own:()=>true,
 recognition:({named})=>named,
 burden:({replaced})=>replaced,
 either:({named,replaced})=>named||replaced,
 both:({named,replaced})=>named&&replaced,
 reciprocity:()=>true,
 debt:({replaced})=>replaced
}
function intent(v,id,ownClear=true){
 if(!ownClear)return 'solo'
 if(v.entry===null)return 'share'
 return rules[id](v.entry)?'share':'solo'
}
const ids=Object.keys(rules)
const logs=[]
for(const id of ids){
 for(const row of prior.previous)assert.equal(intent(view(world('both'),false),id,row.credit==='assured')==='share'?'J':'S',row.Leila)
 for(const read of [false,true])for(const condition in worlds){
  const w=world(condition),v=view(w,read),result=intent(v,id)
  logs.push({id,condition,read,v,result})
  assert.equal(w.workIfShared,w.replaced?2:3)
  assert.equal(w.workIfSolo,2)
 }
}
const row=(id,condition,read=true)=>logs.find(x=>x.id===id&&x.condition===condition&&x.read===read)
for(let id of ids)for(let condition in worlds){
 assert.deepEqual(row(id,condition,false).v,row(id,'both',false).v)
 assert.equal(row(id,condition,false).result,row(id,'both',false).result)
 assert.deepEqual(row(id,condition).v.facts,fixed)
}
const cases=Object.keys(worlds)
function groups(conditions){
 let g={}
 for(let id of ids){
 let key=conditions.map(c=>row(id,c).result).join('/')
 ;(g[key]??=[]).push(id)
 }
 return g
}
const comparison={paired:groups(['neither','both']),all:groups(cases)}
assert.equal(Object.keys(comparison.paired).length,2)
assert.equal(Object.keys(comparison.all).length,5)
// Exhaust all binary decision tables over the four fully disclosed versions.
// Hidden-state behaviour is inherited separately. No distribution over tables.
const tables=Array.from({length:16},(_,bits)=>cases.map((_,j)=>(bits>>j)&1))
const monotone=tables.filter(([n,b,a,r])=>n<=a&&n<=r&&a<=b&&r<=b)
const compatible=monotone.filter(([n,b])=>!n&&b)
assert.equal(monotone.length,6);assert.equal(compatible.length,4)
const reading={neither:'solo',both:'share',nameOnly:'solo',reliefOnly:'share'}
const matches=ids.filter(id=>cases.every(c=>row(id,c).result===reading[c]))
assert.deepEqual(matches,['burden','debt'])
const result=seal({caseOrder:cases,worlds:Object.fromEntries(cases.map(k=>[k,world(k)])),logs,comparison,monotone,compatible,
 illustrativeReading:reading,matches,limits:'One author. Hypotheses and illustrative intentions are constructed. No elapsed time or independent observation.'},prior.inhabitants)
assert(verifyFiction(result))
fs.writeFileSync(new URL('results.json',import.meta.url),JSON.stringify(result,null,2))
console.log(JSON.stringify({cases,comparison,monotone,compatible,matches,records:logs.length},null,2))
